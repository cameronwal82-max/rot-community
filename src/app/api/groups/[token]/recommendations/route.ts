import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { cleanBio } from "@/lib/safe";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

function cleanTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const title = value.replace(/\s+/g, " ").trim();
  if (title.length < 1 || title.length > 120) return null;
  if (/[\u0000-\u001f]/.test(title)) return null;
  return title;
}

function blockedFormat(value: string): boolean {
  return /\b(70\s*mm|imax)\b/i.test(value);
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "recommendations"))) return bad("Set a password to use recommendations", 403);
  if (!rateLimit(`picks:${profile.id}`, 20, 60 * 60_000)) return bad("Too many recommendations", 429);
  const body = (await request.json().catch(() => null)) as {
    movieSlug?: string | null;
    title?: string;
    note?: string | null;
    removeId?: string;
  } | null;

  if (body?.removeId) {
    await sql("delete from recommendations where id = $1 and group_id = $2 and profile_id = $3", [
      body.removeId,
      group.id,
      profile.id,
    ]);
    return json(await groupState(group, profile));
  }

  let title = cleanTitle(body?.title);
  let movieSlug = body?.movieSlug?.trim() || null;
  if (movieSlug) {
    if (!/^[A-Za-z0-9._-]{2,160}$/.test(movieSlug)) return bad("Unknown movie");
    const movie = await sql<{ title: string }>("select title from movies where slug = $1", [movieSlug]);
    if (!movie[0]) return bad("Unknown movie", 404);
    title = movie[0].title;
  }
  if (!title) return bad("Name a film to recommend");
  const note = cleanBio(body?.note);
  if (blockedFormat(title) || (note && blockedFormat(note))) {
    return bad("Recommend the film itself");
  }
  await sql(
    `insert into recommendations (id, group_id, profile_id, movie_slug, title, note)
     values ($1,$2,$3,$4,$5,$6)`,
    [newId("r_"), group.id, profile.id, movieSlug, title, note],
  );
  return json(await groupState(group, profile));
}
