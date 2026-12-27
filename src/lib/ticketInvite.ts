import { sql } from "./db";
import { newToken, safeEqual } from "./ids";

const META_KEY = "ticket_invite_token";

export async function ticketInviteToken(): Promise<string> {
  const rows = await sql<{ value: string }>("select value from app_meta where key = $1", [META_KEY]);
  if (rows[0]?.value) return rows[0].value;
  const token = newToken(24);
  await sql(
    `insert into app_meta (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [META_KEY, token],
  );
  return token;
}

export async function rotateTicketInvite(): Promise<string> {
  const token = newToken(24);
  await sql(
    `insert into app_meta (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [META_KEY, token],
  );
  return token;
}

export async function validTicketInvite(token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{16,80}$/.test(token)) return false;
  const current = await ticketInviteToken();
  return safeEqual(token, current);
}

export async function markTicketGuest(profileId: string): Promise<void> {
  await sql("update profiles set ticket_guest = true, cinema_savant = false, updated_at = now() where id = $1", [profileId]);
}
