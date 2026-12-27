import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { sql } from "@/lib/db";
import { assertSameOrigin, bad, clientKey, isPagesOrigin, json, rateLimit } from "@/lib/http";
import { hashToken, newToken } from "@/lib/ids";
import { cleanPassword, loginKey, verifyPassword } from "@/lib/password";
import { cleanName } from "@/lib/safe";
import { ensureSeeded } from "@/lib/seed";
import { pagesSessionPayload, profileCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  if (!rateLimit(`signin:${clientKey(request)}`, 12, 60 * 60_000)) return bad("Too many sign-in attempts", 429);
  const body = (await request.json().catch(() => null)) as {
    firstName?: string;
    nickname?: string;
    password?: string;
  } | null;
  const firstName = cleanName(body?.firstName);
  const nickname = body?.nickname ? cleanName(body.nickname) : null;
  const password = cleanPassword(body?.password);
  if (!firstName || !password) return bad("Sign-in failed", 403);
  const rows = await sql<{
    id: string;
    display_name: string;
    first_name: string | null;
    nickname: string | null;
    tag_style: string | null;
    avatar_emoji: string | null;
    avatar_color: string;
    bio: string | null;
    favorite_genre: string | null;
    letterboxd_username: string | null;
    cinema_savant: boolean | null;
    password_hash: string | null;
  }>(
    `select id, display_name, first_name, nickname, tag_style, avatar_emoji, avatar_color, avatar_photo, bio, favorite_genre,
            letterboxd_username, cinema_savant, password_hash
     from profiles where login_key = $1 and password_hash is not null`,
    [loginKey(firstName, nickname)],
  );
  const profile = rows[0];
  if (!profile?.password_hash || !(await verifyPassword(password, profile.password_hash))) {
    return bad("Sign-in failed", 403);
  }
  const token = newToken();
  await sql("update profiles set token_hash = $1, updated_at = now() where id = $2", [hashToken(token), profile.id]);
  await addProfileToDefaultGroup(profile.id);
  const { password_hash: _hash, ...safe } = profile;
  const response = json(pagesSessionPayload(request, { profile: { ...safe, has_password: true } }, token));
  response.headers.append("set-cookie", profileCookie(token, isPagesOrigin(request)));
  return response;
}
