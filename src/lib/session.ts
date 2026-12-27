import { cookies, headers } from "next/headers";
import { PROFILE_COOKIE } from "./constants";
import { sql } from "./db";
import { hashToken } from "./ids";
import { isPagesOrigin } from "./http";
import { profileCookie } from "./sessionCookie";

export type Profile = {
  id: string;
  display_name: string;
  first_name?: string | null;
  nickname?: string | null;
  tag_style?: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  avatar_photo?: string | null;
  bio: string | null;
  favorite_genre: string | null;
  letterboxd_username?: string | null;
  cinema_savant?: boolean | null;
  ticket_guest?: boolean | null;
  couples_pass?: boolean | null;
  has_password?: boolean;
};

export async function readProfileToken(): Promise<string | null> {
  const header = (await headers()).get("authorization") ?? "";
  const match = header.match(/^Bearer\s+([A-Za-z0-9_-]{16,200})$/);
  if (match?.[1]) return match[1];
  const jar = await cookies();
  return jar.get(PROFILE_COOKIE)?.value ?? null;
}

export async function currentProfile(): Promise<Profile | null> {
  const token = await readProfileToken();
  if (!token) return null;
  const rows = await sql<Profile>(
    "select id, display_name, first_name, nickname, tag_style, avatar_emoji, avatar_color, avatar_photo, bio, favorite_genre, letterboxd_username, cinema_savant, ticket_guest, couples_pass, (password_hash is not null) as has_password from profiles where token_hash = $1",
    [hashToken(token)],
  );
  const profile = rows[0] ?? null;
  if (profile && !profile.first_name) profile.first_name = profile.display_name;
  return profile;
}

export { profileCookie };

export function pagesSessionPayload<T extends object>(request: Request, body: T, token: string): T & { sessionToken?: string } {
  return isPagesOrigin(request) ? { ...body, sessionToken: token } : body;
}
