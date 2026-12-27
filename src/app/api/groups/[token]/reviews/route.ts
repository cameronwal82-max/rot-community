import { creditActivity, reverseActivity } from "@/lib/activity";
import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

function cleanReview(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 160);
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access reviews", 403);
  const movie = new URL(request.url).searchParams.get("movie") ?? "";
  if (!/^[A-Za-z0-9._-]{2,160}$/.test(movie)) return bad("Unknown movie");
  const reviews = await sql<{
    profile_id: string;
    display_name: string;
    stars: number;
    body: string;
  }>(
    `select r.profile_id, p.display_name, r.stars, r.body
     from movie_reviews r join profiles p on p.id = r.profile_id
     where r.group_id = $1 and r.movie_slug = $2
     order by r.updated_at desc`,
    [group.id, movie],
  );
  return json({ reviews: reviews.map((row) => ({ ...row, stars: Number(row.stars) })) });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "seen"))) return bad("Create an optional login to save and access reviews", 403);
  if (!rateLimit(`review:${profile.id}`, 20, 60_000)) return bad("Slow down", 429);
  const body = (await request.json().catch(() => null)) as { movieSlug?: string; stars?: number; body?: string; remove?: boolean } | null;
  const movieSlug = body?.movieSlug ?? "";
  if (!/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Unknown movie");
  const movie = await sql("select slug from movies where slug = $1", [movieSlug]);
  if (!movie.length) return bad("Unknown movie", 404);
  if (body?.remove) {
    await sql("delete from movie_reviews where group_id = $1 and profile_id = $2 and movie_slug = $3", [group.id, profile.id, movieSlug]);
    await reverseActivity(profile.id, "review", movieSlug);
    return json({ ok: true });
  }
  const stars = Number(body?.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return bad("Choose 1 to 5");
  const text = cleanReview(body?.body);
  await sql(
    `insert into movie_reviews (group_id, profile_id, movie_slug, stars, body, updated_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (group_id, profile_id, movie_slug)
     do update set stars = excluded.stars, body = excluded.body, updated_at = now()`,
    [group.id, profile.id, movieSlug, stars, text],
  );
  await creditActivity(profile.id, "review", movieSlug);
  return json({ ok: true });
}
