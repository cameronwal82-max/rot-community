import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "attendance"))) return bad("Create an optional login to save and access who's going", 403);
  const body = (await request.json().catch(() => null)) as {
    movieSlug?: string;
    interested?: boolean;
    profileId?: string;
  } | null;
  if (body?.profileId && body.profileId !== profile.id) {
    return bad("You can only change your own plans", 403);
  }
  const movieSlug = body?.movieSlug ?? "";
  if (!/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Unknown movie");
  const movie = await sql("select slug from movies where slug = $1", [movieSlug]);
  if (!movie.length) return bad("Unknown movie", 404);
  if (body?.interested) {
    await sql(
      `insert into movie_interest (group_id, profile_id, movie_slug, updated_at)
       values ($1,$2,$3,now())
       on conflict (group_id, profile_id, movie_slug) do update set updated_at = now()`,
      [group.id, profile.id, movieSlug],
    );
  } else {
    await sql("delete from movie_interest where group_id = $1 and profile_id = $2 and movie_slug = $3", [
      group.id,
      profile.id,
      movieSlug,
    ]);
  }
  return json(await groupState(group, profile));
}
