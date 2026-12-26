import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { groupState } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const group = await addProfileToDefaultGroup(profile.id);
  return json(await groupState(group, profile));
}
