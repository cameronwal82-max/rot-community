import { featureAccess, featureGates } from "@/lib/features";
import { json } from "@/lib/http";
import { isOwner, ownerClaimConfigured, ownerProfileId } from "@/lib/owner";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const profile = await currentProfile();
  const ownerId = await ownerProfileId();
  return json({
    profile,
    isOwner: profile ? await isOwner(profile.id) : false,
    ownerReady: Boolean(ownerId),
    ownerClaimConfigured: ownerClaimConfigured(),
    featureGates: await featureGates(),
    featureAccess: await featureAccess(profile),
  });
}
