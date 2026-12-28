import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";
import { creditMovieSeen, reverseMovieActivity, togetherOptions, type ExtraReason } from "@/lib/activity";
import { creditSeen } from "@/lib/shop";
import { requireSolvedFact } from "@/lib/seenFacts";
import { chicagoYear } from "@/lib/time";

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
    seen?: boolean;
    year?: number;
    profileId?: string;
    exception?: string;
    challengeId?: string;
  } | null;
  if (body?.profileId && body.profileId !== profile.id) {
    return bad("You can only change your own watched list", 403);
  }
  const movieSlug = body?.movieSlug ?? "";
  if (!/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Unknown movie");
  const movie = await sql("select slug from movies where slug = $1", [movieSlug]);
  if (!movie.length) return bad("Unknown movie", 404);
  if (body?.seen) {
    const year = Number(body.year ?? chicagoYear());
    const current = chicagoYear();
    if (!Number.isInteger(year) || year < 1900 || year > current) return bad("Choose a year");
    const already = await sql("select 1 from watched where group_id = $1 and profile_id = $2 and movie_slug = $3", [
      group.id,
      profile.id,
      movieSlug,
    ]);
    if (!already.length) {
      try {
        await requireSolvedFact(profile.id, movieSlug, body.challengeId ?? "");
      } catch (error) {
        return bad(error instanceof Error ? error.message : "Answer a fact about this movie first.");
      }
    }
    await sql(
      `insert into watched (group_id, profile_id, movie_slug, seen_year) values ($1,$2,$3,$4)
       on conflict (group_id, profile_id, movie_slug) do update set seen_year = excluded.seen_year`,
      [group.id, profile.id, movieSlug, year],
    );
    const exception = body?.exception === "couples" || body?.exception === "full_price" ? (body.exception as ExtraReason) : null;
    const award = await creditMovieSeen(profile.id, group.id, movieSlug, exception);
    if (award.credited) await creditSeen(profile.id, movieSlug);
    const state = await groupState(group, profile);
    return json({
      ...state,
      reward: award,
      together: await togetherOptions(group.id, profile.id),
    });
  }
  await sql("delete from watched where group_id = $1 and profile_id = $2 and movie_slug = $3", [
    group.id,
    profile.id,
    movieSlug,
  ]);
  await reverseMovieActivity(profile.id, movieSlug);
  const stillSeen = await sql("select 1 from watched where profile_id = $1 and movie_slug = $2", [profile.id, movieSlug]);
  if (!stillSeen.length) {
    await sql("delete from seen_credits where profile_id = $1 and movie_slug = $2", [profile.id, movieSlug]);
  }
  const state = await groupState(group, profile);
  return json({
    ...state,
    together: await togetherOptions(group.id, profile.id),
  });
}
