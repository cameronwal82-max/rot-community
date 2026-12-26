import { canUseFeature } from "@/lib/features";
import { listGoogleCalendars } from "@/lib/google";
import { bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!(await canUseFeature(profile, "googleCalendar"))) return bad("Set a password to connect Google Calendar", 403);
  try {
    return json({ calendars: await listGoogleCalendars(profile.id) });
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not list calendars", 400);
  }
}
