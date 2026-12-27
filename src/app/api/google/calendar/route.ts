import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { listGoogleCalendars } from "@/lib/google";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!(await canUseFeature(profile, "googleCalendar"))) return bad("Create an optional login to save and access Google Calendar", 403);
  const body = (await request.json().catch(() => null)) as { calendarId?: string } | null;
  const calendarId = body?.calendarId?.trim() ?? "";
  if (!calendarId || calendarId.length > 200) return bad("Choose a calendar");
  const calendars = await listGoogleCalendars(profile.id);
  const match = calendars.find((item) => item.id === calendarId);
  if (!match) return bad("That calendar is not on your Google account", 403);
  await sql(
    "update google_connections set calendar_id = $1, calendar_summary = $2, updated_at = now() where profile_id = $3",
    [match.id, match.summary, profile.id],
  );
  return json({ calendarId: match.id, calendarSummary: match.summary });
}
