import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { groupState } from "@/lib/groups";
import { bad, json } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const group = await addProfileToDefaultGroup(profile.id);
  return json(await groupState(group, profile));
}
