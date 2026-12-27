import { canUseFeature } from "@/lib/features";
import { requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { answerFactChallenge, issueFactChallenge } from "@/lib/seenFacts";
import { currentProfile } from "@/lib/session";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access seen-it tracking", 403);
  const body = (await request.json().catch(() => null)) as {
    movieSlug?: string;
    challengeId?: string;
    choiceId?: string;
  } | null;
  const movieSlug = body?.movieSlug ?? "";
  if (!/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Unknown movie");
  const movie = await sql("select slug from movies where slug = $1", [movieSlug]);
  if (!movie.length) return bad("Unknown movie", 404);
  try {
    if (body?.challengeId && body.choiceId) {
      const result = await answerFactChallenge(profile.id, movieSlug, body.challengeId, body.choiceId);
      if (!result.correct) {
        const payload: { correct: false; error: string; hint?: string } = {
          correct: false,
          error: result.error ?? "Not quite. Try again.",
        };
        if (result.hint) payload.hint = result.hint;
        return json(payload, result.error?.startsWith("Wait") ? 429 : 200);
      }
      return json({ correct: true, challengeId: body.challengeId });
    }
    return json(await issueFactChallenge(profile.id, movieSlug));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the question";
    return bad(message, message.startsWith("Wait") ? 429 : 400);
  }
}
