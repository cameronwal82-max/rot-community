import { sql } from "./db";
import { decryptSecret, encryptSecret } from "./crypto";
import { addMinutes, chicagoOffset } from "./time";
import { THEATER_ADDRESS, THEATER_NAME } from "./constants";
import { displayTitle } from "./format";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
].join(" ");

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function googleRedirectUri(request: Request): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;
  const origin = request.headers.get("origin");
  if (origin) return `${origin}/api/google/callback`;
  return `${new URL(request.url).origin}/api/google/callback`;
}

export function publicOrigin(request: Request): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      /* fall through */
    }
  }
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

export function googleAuthUrl(request: Request, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: googleRedirectUri(request),
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "false",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
};

async function tokenRequest(body: URLSearchParams): Promise<TokenResponse> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = (await response.json()) as TokenResponse & { error?: string };
  if (!response.ok || !data.access_token) throw new Error(data.error || "Google token exchange failed");
  return data;
}

export async function exchangeGoogleCode(request: Request, code: string): Promise<TokenResponse> {
  return tokenRequest(
    new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: googleRedirectUri(request),
      grant_type: "authorization_code",
    }),
  );
}

export async function saveGoogleTokens(profileId: string, tokens: TokenResponse): Promise<void> {
  const access = await encryptSecret(tokens.access_token);
  const refresh = tokens.refresh_token ? await encryptSecret(tokens.refresh_token) : null;
  const expires = new Date(Date.now() + (tokens.expires_in ?? 3500) * 1000).toISOString();
  await sql(
    `insert into google_connections (profile_id, access_token_enc, refresh_token_enc, token_expires_at, updated_at)
     values ($1,$2,$3,$4,now())
     on conflict (profile_id) do update set
       access_token_enc = excluded.access_token_enc,
       refresh_token_enc = coalesce(excluded.refresh_token_enc, google_connections.refresh_token_enc),
       token_expires_at = excluded.token_expires_at,
       updated_at = now()`,
    [profileId, access, refresh, expires],
  );
}

async function accessTokenFor(profileId: string): Promise<string> {
  const rows = await sql<{
    access_token_enc: string;
    refresh_token_enc: string | null;
    token_expires_at: string | null;
  }>("select access_token_enc, refresh_token_enc, token_expires_at from google_connections where profile_id = $1", [
    profileId,
  ]);
  const row = rows[0];
  if (!row) throw new Error("Google Calendar is not connected");
  const expires = row.token_expires_at ? Date.parse(row.token_expires_at) : 0;
  if (expires > Date.now() + 60_000) return decryptSecret(row.access_token_enc);
  if (!row.refresh_token_enc) return decryptSecret(row.access_token_enc);
  const refreshed = await tokenRequest(
    new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      refresh_token: await decryptSecret(row.refresh_token_enc),
      grant_type: "refresh_token",
    }),
  );
  await saveGoogleTokens(profileId, refreshed);
  return refreshed.access_token;
}

export async function listGoogleCalendars(profileId: string): Promise<{ id: string; summary: string }[]> {
  const token = await accessTokenFor(profileId);
  const response = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList", {
    headers: { authorization: `Bearer ${token}` },
  });
  const data = (await response.json()) as { items?: { id: string; summary: string }[]; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || "Could not list calendars");
  return (data.items ?? []).map((item) => ({ id: item.id, summary: item.summary }));
}

export async function addShowingToGoogle(profileId: string, showingId: string) {
  const connection = await sql<{ calendar_id: string | null }>(
    "select calendar_id from google_connections where profile_id = $1",
    [profileId],
  );
  const calendarId = connection[0]?.calendar_id;
  if (!calendarId) throw new Error("Choose a Google calendar first");

  const existing = await sql<{ event_id: string }>(
    "select event_id from google_events where profile_id = $1 and showing_id = $2 and calendar_id = $3",
    [profileId, showingId, calendarId],
  );
  if (existing[0]) return { eventId: existing[0].event_id, duplicate: true };

  const showing = await sql<{
    title: string;
    start_local: string;
    end_local: string | null;
    runtime: number | null;
    auditorium: string | null;
    ticket_url: string | null;
  }>(
    `select m.title, s.start_local, s.end_local, m.runtime, s.auditorium, s.ticket_url
     from showings s join movies m on m.slug = s.movie_slug where s.id = $1`,
    [showingId],
  );
  const row = showing[0];
  if (!row) throw new Error("Unknown showing");
  const end = row.end_local || (row.runtime ? addMinutes(row.start_local, row.runtime) : addMinutes(row.start_local, 120));
  const token = await accessTokenFor(profileId);
  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        summary: `${displayTitle(row.title)} · River Oaks`,
        location: `${THEATER_NAME}, ${THEATER_ADDRESS}`,
        description: [
          row.auditorium ? `Theater ${row.auditorium}` : null,
          row.ticket_url ? `Tickets: ${row.ticket_url}` : null,
          "Added from ROT Community.",
        ]
          .filter(Boolean)
          .join("\n"),
        start: { dateTime: `${row.start_local}${chicagoOffset(row.start_local)}`, timeZone: "America/Chicago" },
        end: { dateTime: `${end}${chicagoOffset(end)}`, timeZone: "America/Chicago" },
      }),
    },
  );
  const data = (await response.json()) as { id?: string; error?: { message?: string } };
  if (!response.ok || !data.id) throw new Error(data.error?.message || "Could not add the event");
  await sql(
    `insert into google_events (profile_id, showing_id, calendar_id, event_id)
     values ($1,$2,$3,$4) on conflict do nothing`,
    [profileId, showingId, calendarId, data.id],
  );
  return { eventId: data.id, duplicate: false };
}

export async function disconnectGoogle(profileId: string): Promise<void> {
  const rows = await sql<{ refresh_token_enc: string | null; access_token_enc: string }>(
    "select refresh_token_enc, access_token_enc from google_connections where profile_id = $1",
    [profileId],
  );
  const token = rows[0]?.refresh_token_enc || rows[0]?.access_token_enc;
  if (token) {
    const plain = await decryptSecret(token).catch(() => "");
    if (plain) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(plain)}`, { method: "POST" }).catch(
        () => undefined,
      );
    }
  }
  await sql("delete from google_events where profile_id = $1", [profileId]);
  await sql("delete from google_connections where profile_id = $1", [profileId]);
}
