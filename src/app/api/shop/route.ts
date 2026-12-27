import { canUseFeature } from "@/lib/features";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";
import { buyItem, equipItem, equipUnlock, saveCustom, shopState, unequipSlot } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await currentProfile();
  if (!profile) return bad("Join first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access unlocks", 403);
  return json(await shopState(profile.id));
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Join first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access unlocks", 403);
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    itemId?: string;
    slot?: string;
    kind?: string;
    label?: string;
    color?: string;
    icon?: string;
  } | null;
  try {
    if (body?.action === "buy") await buyItem(profile.id, body.itemId ?? "");
    else if (body?.action === "equip") await equipItem(profile.id, body.itemId ?? "");
    else if (body?.action === "equip-unlock") await equipUnlock(profile.id, body.itemId ?? "");
    else if (body?.action === "unequip") await unequipSlot(profile.id, body.slot ?? "");
    else if (body?.action === "custom") await saveCustom(profile.id, body.kind ?? "", body.label ?? "", body.color ?? "", body.icon ?? "");
    else return bad("Unknown action");
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not update shop");
  }
  return json(await shopState(profile.id));
}
