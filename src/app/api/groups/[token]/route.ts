import { groupByToken, groupState, requireMember } from "@/lib/groups";
import { bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  await ensureSeeded();
  const { token } = await context.params;
  const group = await groupByToken(token);
  if (!group) return bad("This share link is not valid", 404);
  const profile = await currentProfile();
  const member = await requireMember(token, profile);
  if (!member || !profile) {
    return json({ needsJoin: true, groupName: group.name, profile });
  }
  return json(await groupState(group, profile));
}
