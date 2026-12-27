import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { googleAuthUrl, googleConfigured } from "@/lib/google";
import { bad } from "@/lib/http";
import { newToken } from "@/lib/ids";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!googleConfigured()) return bad("Google Calendar connection is not configured yet", 503);
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!(await canUseFeature(profile, "googleCalendar"))) return bad("Create an optional login to save and access Google Calendar", 403);
  const state = newToken(18);
  await sql("delete from oauth_states where profile_id = $1 or created_at <= now() - interval '15 minutes'", [profile.id]);
  await sql("insert into oauth_states (state, profile_id) values ($1,$2)", [state, profile.id]);
  return Response.redirect(googleAuthUrl(request, state), 302);
}
