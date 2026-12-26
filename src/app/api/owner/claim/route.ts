import { assertSameOrigin, bad, clientKey, json, rateLimit } from "@/lib/http";
import { claimOwner, ownerClaimConfigured } from "@/lib/owner";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  if (!ownerClaimConfigured()) return bad("Owner setup is not available yet", 503);
  if (!rateLimit(`owner:${clientKey(request)}`, 8, 60 * 60_000)) return bad("Too many owner setup attempts", 429);
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  const ok = await claimOwner(profile.id, body?.code ?? "");
  if (!ok) return bad("That owner code is not valid", 403);
  return json({ isOwner: true });
}
