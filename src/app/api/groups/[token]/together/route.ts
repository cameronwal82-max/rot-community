import { confirmTogether, togetherOptions } from "@/lib/activity";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access seen-it tracking", 403);
  const body = (await request.json().catch(() => null)) as { showingId?: string; companionIds?: string[] } | null;
  const showingId = body?.showingId ?? "";
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
  const companionIds = Array.isArray(body?.companionIds) ? body.companionIds.filter((id) => typeof id === "string") : [];
  try {
    await confirmTogether(group.id, showingId, profile.id, companionIds);
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not confirm");
  }
  const state = await groupState(group, profile);
  return json({ ...state, together: await togetherOptions(group.id, profile.id) });
}
