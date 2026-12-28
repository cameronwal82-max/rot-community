import { canUseFeature } from "@/lib/features";
import { assertSameOrigin, bad, clientKey, json, rateLimit } from "@/lib/http";
import { answerQuote } from "@/lib/quoteGame";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  if (!rateLimit(`quote:${clientKey(request)}`, 30, 60 * 60_000)) return bad("Too many quote guesses", 429);
  const profile = await currentProfile();
  if (!profile) return bad("Sign in to save today's quote points", 401);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to earn quote points", 403);
  const body = (await request.json().catch(() => null)) as { choiceId?: string } | null;
  const choiceId = typeof body?.choiceId === "string" ? body.choiceId : "";
  if (!/^q[1-4]$/.test(choiceId)) return bad("Choose one of today's movies");
  try {
    return json({ ...(await answerQuote(profile.id, choiceId)), signedIn: true, canEarn: true });
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not check that guess");
  }
}
