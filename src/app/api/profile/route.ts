import { AVATAR_COLORS, AVATAR_EMOJI, AVATAR_ICONS, GENRES } from "@/lib/constants";
import { slugFromAvatar } from "@/lib/movieUnlocks";
import { addProfileToDefaultGroup } from "@/lib/defaultGroup";
import { sql } from "@/lib/db";
import { assertSameOrigin, bad, clientKey, isPagesOrigin, json, rateLimit } from "@/lib/http";
import { hashToken, newId, newToken } from "@/lib/ids";
import { formatMemberName } from "@/lib/format";
import { cleanPassword, hashPassword, loginKey } from "@/lib/password";
import { cleanBio, cleanName } from "@/lib/safe";
import { shopState } from "@/lib/shop";
import { cleanTagStyle, styleUnlocked } from "@/lib/tagStyles";
import { currentProfile, pagesSessionPayload, profileCookie } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";
import { markTicketGuest, validTicketInvite } from "@/lib/ticketInvite";

export const dynamic = "force-dynamic";

function cleanEmoji(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  if (value.startsWith("icon:") && (AVATAR_ICONS as readonly string[]).includes(value.slice(5))) return value;
  return AVATAR_EMOJI.includes(value) ? value : null;
}

async function cleanAvatar(value: unknown, profileId?: string): Promise<string | null> {
  const emoji = cleanEmoji(value);
  if (emoji) return emoji;
  const slug = typeof value === "string" ? slugFromAvatar(value) : null;
  if (!slug || !profileId) return null;
  const seen = await sql("select 1 from seen_credits where profile_id = $1 and movie_slug = $2", [profileId, slug]);
  return seen.length ? `movie:${slug}` : null;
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
  const existing = await currentProfile();
  const emoji = await cleanAvatar(body?.avatarEmoji, existing?.id);
  const color = cleanColor(body?.avatarColor);
  const bio = cleanBio(body?.bio);
  const genre = cleanGenre(body?.favoriteGenre);
  const cinemaSavant = cleanCinemaSavant(body?.cinemaSavant);
  const couplesPass = body?.couplesPass === true ? true : body?.couplesPass === false ? false : null;
  const invited = await validTicketInvite(body?.ticketInvite);
  const requestedStyle = cleanTagStyle(body?.tagStyle);

  if (existing) {
    if (invited) await markTicketGuest(existing.id);
    const nextSavant = invited ? false : cinemaSavant ?? existing.cinema_savant ?? null;
    const nextCouples = couplesPass ?? existing.couples_pass ?? false;
    const wantedStyle = body?.tagStyle == null || body?.tagStyle === "" ? cleanTagStyle(existing.tag_style) : requestedStyle;
    const shop = await shopState(existing.id).catch(() => null);
    const nextStyle = styleUnlocked(wantedStyle, shop?.credits ?? 0, shop?.owned ?? [])
      ? wantedStyle
      : cleanTagStyle(existing.tag_style);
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
           cinema_savant = $8, login_key = case when password_hash is null then login_key else $9 end, tag_style = $10, couples_pass = $12, updated_at = now()
       where id = $11`,
      [name, firstName, nickname, emoji, color, bio, genre, nextSavant, key, nextStyle, existing.id, nextCouples],
    );
    await addProfileToDefaultGroup(existing.id);
    return json({
      profile: {
        ...existing,
        display_name: name,
        first_name: firstName,
        nickname,
        tag_style: nextStyle,
        avatar_emoji: emoji,
        avatar_color: color,
        bio,
        favorite_genre: genre,
        cinema_savant: nextSavant,
        couples_pass: nextCouples,
      },
    });
  }

  if (!invited && cinemaSavant !== true) return bad("Confirm that you are a Cinema Savant member");
  const nextSavant = invited ? false : true;

  const tagStyle = styleUnlocked(requestedStyle, 0, []) ? requestedStyle : "ticket";
  const id = newId("p_");
  const token = newToken();
  const restore = newToken(18);
  const password = body?.password == null || body.password === "" ? null : cleanPassword(body.password);
  if (body?.password && !password) return bad("Use a password with at least 8 characters");
  if (password) {
    const key = loginKey(firstName, nickname);
    const taken = await sql<{ id: string }>(
      "select id from profiles where login_key = $1 and password_hash is not null",
      [key],
    );
    if (taken[0]) return bad("That name already has a password. Add or change the nickname.");
  }
  await sql(
    `insert into profiles (id, display_name, first_name, nickname, tag_style, avatar_emoji, avatar_color, bio, favorite_genre, cinema_savant, ticket_guest, couples_pass, token_hash, restore_hash)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [id, name, firstName, nickname, tagStyle, emoji, color, bio, genre, nextSavant, invited, couplesPass === true, hashToken(token), hashToken(restore)],
  );
  if (password) {
    await sql("update profiles set password_hash = $1, login_key = $2, updated_at = now() where id = $3", [
      await hashPassword(password),
      loginKey(firstName, nickname),
      id,
    ]);
  }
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
          tag_style: tagStyle,
          avatar_emoji: emoji,
          avatar_color: color,
          bio,
          favorite_genre: genre,
          cinema_savant: nextSavant,
          ticket_guest: invited,
          couples_pass: couplesPass === true,
          has_password: Boolean(password),
        },
        restoreCode: restore,
      },
      token,
    ),
  );
  response.headers.append("set-cookie", profileCookie(token, isPagesOrigin(request)));
  return response;
}
