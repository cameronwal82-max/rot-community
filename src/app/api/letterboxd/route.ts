import { sql } from "@/lib/db";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { cleanLetterboxdProfile, letterboxdProfileUrl } from "@/lib/letterboxd";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const body = (await request.json().catch(() => null)) as { profile?: string | null; username?: string | null } | null;
  const incoming = body?.profile ?? body?.username ?? null;
  if (incoming == null || incoming === "") {
    await sql("update profiles set letterboxd_username = null, updated_at = now() where id = $1", [profile.id]);
    return json({ letterboxdUsername: null, letterboxdProfile: null });
  }
  const username = cleanLetterboxdProfile(incoming);
  if (!username) return bad("Enter a Letterboxd profile link or username");
  await sql("update profiles set letterboxd_username = $1, updated_at = now() where id = $2", [username, profile.id]);
  return json({
    letterboxdUsername: username,
    letterboxdProfile: letterboxdProfileUrl(username),
  });
}
