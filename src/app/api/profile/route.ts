import { AVATAR_COLORS, AVATAR_EMOJI, GENRES } from "@/lib/constants";
import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { sql } from "@/lib/db";
import { assertSameOrigin, bad, clientKey, isPagesOrigin, json, rateLimit } from "@/lib/http";
import { hashToken, newId, newToken } from "@/lib/ids";
import { formatMemberName } from "@/lib/format";
import { loginKey } from "@/lib/password";
import { cleanBio, cleanName } from "@/lib/safe";
import { currentProfile, pagesSessionPayload, profileCookie } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

function cleanEmoji(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  return AVATAR_EMOJI.includes(value) ? value : null;
}

function cleanColor(value: unknown): string {
  return typeof value === "string" && AVATAR_COLORS.includes(value) ? value : AVATAR_COLORS[0];
}

function cleanGenre(value: unknown): string | null {
  if (value == null || value === "") return null;
  return typeof value === "string" && GENRES.includes(value) ? value : null;
}

function cleanCinemaSavant(value: unknown): boolean | null {
  if (value === true || value === "yes" || value === "Yes") return true;
  if (value === false || value === "no" || value === "No") return false;
  return null;
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  if (!rateLimit(`profile:${clientKey(request)}`, 20, 60 * 60_000)) return bad("Too many profile attempts", 429);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const firstName = cleanName(body?.firstName) ?? cleanName(body?.displayName);
  if (!firstName) return bad("Enter a first name");
  const nicknameRaw = typeof body?.nickname === "string" ? body.nickname.trim() : "";
  const nickname = nicknameRaw ? cleanName(nicknameRaw) : null;
  if (nicknameRaw && !nickname) return bad("Keep the nickname under 40 characters");
  const name = formatMemberName(firstName, nickname);
  const emoji = cleanEmoji(body?.avatarEmoji);
  const color = cleanColor(body?.avatarColor);
  const bio = cleanBio(body?.bio);
  const genre = cleanGenre(body?.favoriteGenre);
  const cinemaSavant = cleanCinemaSavant(body?.cinemaSavant);

  const existing = await currentProfile();
  if (existing) {
    const nextSavant = cinemaSavant ?? existing.cinema_savant ?? null;
    const key = loginKey(firstName, nickname);
    if (existing.has_password) {
      const taken = await sql<{ id: string }>(
        "select id from profiles where login_key = $1 and password_hash is not null and id <> $2",
        [key, existing.id],
      );
      if (taken[0]) return bad("That name already has a password. Add or change the nickname.");
    }
    await sql(
      `update profiles
       set display_name = $1, first_name = $2, nickname = $3, avatar_emoji = $4, avatar_color = $5, bio = $6, favorite_genre = $7,
           cinema_savant = $8, login_key = case when password_hash is null then login_key else $9 end, updated_at = now()
       where id = $10`,
      [name, firstName, nickname, emoji, color, bio, genre, nextSavant, key, existing.id],
    );
    await addProfileToDefaultGroup(existing.id);
    return json({
      profile: {
        ...existing,
        display_name: name,
        first_name: firstName,
        nickname,
        avatar_emoji: emoji,
        avatar_color: color,
        bio,
        favorite_genre: genre,
        cinema_savant: nextSavant,
      },
    });
  }

  if (cinemaSavant == null) return bad("Answer whether you are a Cinema Savant user");

  const id = newId("p_");
  const token = newToken();
  const restore = newToken(18);
  await sql(
    `insert into profiles (id, display_name, first_name, nickname, avatar_emoji, avatar_color, bio, favorite_genre, cinema_savant, token_hash, restore_hash)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, name, firstName, nickname, emoji, color, bio, genre, cinemaSavant, hashToken(token), hashToken(restore)],
  );
  await addProfileToDefaultGroup(id);
  const response = json(
    pagesSessionPayload(
      request,
      {
        profile: {
          id,
          display_name: name,
          first_name: firstName,
          nickname,
          avatar_emoji: emoji,
          avatar_color: color,
          bio,
          favorite_genre: genre,
          cinema_savant: cinemaSavant,
        },
        restoreCode: restore,
      },
      token,
    ),
  );
  response.headers.append("set-cookie", profileCookie(token, isPagesOrigin(request)));
  return response;
}
