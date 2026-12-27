import { creditActivity } from "@/lib/activity";
import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { cleanBio } from "@/lib/safe";
import { currentProfile } from "@/lib/session";
import { blockedRecommendation } from "@/lib/recommendRules";
import { chicagoMonth } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "recommendations"))) return bad("Create an optional login to save and access recommendations", 403);
  if (!rateLimit(`picks:${profile.id}`, 20, 60 * 60_000)) return bad("Too many recommendations", 429);
  const body = (await request.json().catch(() => null)) as {
    movieSlug?: string | null;
    title?: string;
    note?: string | null;
    removeId?: string;
    voteId?: string;
  } | null;

  if (body?.removeId) {
    const owned = await sql("select id from recommendations where id = $1 and group_id = $2 and profile_id = $3", [
      body.removeId,
      group.id,
      profile.id,
    ]);
    if (owned.length) {
      await sql("delete from recommendation_votes where recommendation_id = $1", [body.removeId]);
      await sql("delete from recommendations where id = $1 and group_id = $2 and profile_id = $3", [
        body.removeId,
        group.id,
        profile.id,
      ]);
    }
    return json(await groupState(group, profile));
  }

  const voteId = typeof body?.voteId === "string" ? body.voteId : "";
  if (voteId) {
    const pick = await sql<{ id: string }>("select id from recommendations where id = $1 and group_id = $2", [voteId, group.id]);
    if (!pick[0]) return bad("Unknown recommendation", 404);
    const month = chicagoMonth();
    const awarded = await sql("select 1 from monthly_awards where group_id = $1 and month = $2", [group.id, month]);
    if (awarded.length) return bad("This month's award is already set");
    const existing = await sql(
      "select 1 from recommendation_votes where recommendation_id = $1 and profile_id = $2 and month = $3",
      [voteId, profile.id, month],
    );
    if (existing.length) {
      await sql("delete from recommendation_votes where recommendation_id = $1 and profile_id = $2 and month = $3", [
        voteId,
        profile.id,
        month,
      ]);
    } else {
      await sql("insert into recommendation_votes (recommendation_id, profile_id, month) values ($1,$2,$3)", [
        voteId,
        profile.id,
        month,
      ]);
    }
    return json(await groupState(group, profile));
  }

  const movieSlug = body?.movieSlug?.trim() || "";
  if (!movieSlug || !/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Choose a River Oaks film");
  const movie = await sql<{ title: string }>("select title from movies where slug = $1", [movieSlug]);
  if (!movie[0]) return bad("Only River Oaks movies can be recommended", 404);
  const title = movie[0].title;
  const note = cleanBio(body?.note);
  if (blockedRecommendation(title) || (note && blockedRecommendation(note))) {
    return bad("Recommend the film itself");
  }
  await sql(
    `insert into recommendations (id, group_id, profile_id, movie_slug, title, note)
     values ($1,$2,$3,$4,$5,$6)`,
    [newId("r_"), group.id, profile.id, movieSlug, title, note],
  );
  await creditActivity(profile.id, "recommend", movieSlug);
  return json(await groupState(group, profile));
}
