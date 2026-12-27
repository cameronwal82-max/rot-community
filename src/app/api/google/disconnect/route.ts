import { canUseFeature } from "@/lib/features";
import { disconnectGoogle } from "@/lib/google";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!(await canUseFeature(profile, "googleCalendar"))) return bad("Create an optional login to save and access Google Calendar", 403);
  await disconnectGoogle(profile.id);
  return json({ disconnected: true });
}
