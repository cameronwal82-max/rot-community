import { canUseFeature } from "@/lib/features";
import { addShowingToGoogle } from "@/lib/google";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!(await canUseFeature(profile, "googleCalendar"))) return bad("Create an optional login to save and access Google Calendar", 403);
  const body = (await request.json().catch(() => null)) as { showingId?: string } | null;
  const showingId = body?.showingId ?? "";
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
  try {
    return json(await addShowingToGoogle(profile.id, showingId));
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not add the event", 400);
  }
}
