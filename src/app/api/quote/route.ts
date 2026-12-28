import { canUseFeature } from "@/lib/features";
import { json } from "@/lib/http";
import { quoteState } from "@/lib/quoteGame";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const profile = await currentProfile();
  const canPlay = profile ? await canUseFeature(profile, "seen") : false;
  const state = await quoteState(canPlay && profile ? profile.id : null);
  return json({ ...state, signedIn: Boolean(profile), canEarn: canPlay });
}
