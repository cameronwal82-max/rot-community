import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { sql } from "@/lib/db";
import { assertSameOrigin, bad, clientKey, isPagesOrigin, json, rateLimit } from "@/lib/http";
import { hashToken, newToken } from "@/lib/ids";
import { ensureSeeded } from "@/lib/seed";
import { pagesSessionPayload, profileCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  if (!rateLimit(`restore:${clientKey(request)}`, 10, 60 * 60_000)) return bad("Too many restore attempts", 429);
  const body = (await request.json().catch(() => null)) as { restoreCode?: string } | null;
  const code = body?.restoreCode?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(code)) return bad("That restore code is not valid");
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
    has_password: boolean;
  }>(
    "select id, display_name, first_name, nickname, tag_style, avatar_emoji, avatar_color, avatar_photo, bio, favorite_genre, letterboxd_username, cinema_savant, (password_hash is not null) as has_password from profiles where restore_hash = $1",
    [hashToken(code)],
  );
  const profile = rows[0];
  if (!profile) return bad("That restore code is not valid", 404);
  if (!profile.first_name) profile.first_name = profile.display_name;
  const token = newToken();
  const nextRestore = newToken(18);
  await sql("update profiles set token_hash = $1, restore_hash = $2, updated_at = now() where id = $3", [
    hashToken(token),
    hashToken(nextRestore),
    profile.id,
  ]);
  await addProfileToDefaultGroup(profile.id);
  const response = json(pagesSessionPayload(request, { profile, restoreCode: nextRestore }, token));
  response.headers.append("set-cookie", profileCookie(token, isPagesOrigin(request)));
  return response;
}
