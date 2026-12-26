import { sql } from "@/lib/db";
import { googleConfigured } from "@/lib/google";
import { json } from "@/lib/http";
import { letterboxdProfileUrl } from "@/lib/letterboxd";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await currentProfile();
  if (!profile) return json({ profile: null, googleConfigured: googleConfigured() });
  const google = await sql<{ calendar_id: string | null; calendar_summary: string | null }>(
    "select calendar_id, calendar_summary from google_connections where profile_id = $1",
    [profile.id],
  );
  const letterboxd = await sql<{ letterboxd_username: string | null }>(
    "select letterboxd_username from profiles where id = $1",
    [profile.id],
  );
  const username = letterboxd[0]?.letterboxd_username ?? null;
  return json({
    googleConfigured: googleConfigured(),
    googleConnected: Boolean(google[0]),
    calendarId: google[0]?.calendar_id ?? null,
    calendarSummary: google[0]?.calendar_summary ?? null,
    letterboxdUsername: username,
    letterboxdProfile: username ? letterboxdProfileUrl(username) : null,
  });
}
