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
  avatar_emoji: string | null;
  avatar_color: string;
  bio: string | null;
  favorite_genre: string | null;
  letterboxd_username?: string | null;
  cinema_savant?: boolean | null;
  has_password?: boolean;
};

export async function readProfileToken(): Promise<string | null> {
  const jar = await cookies();
  const cookie = jar.get(PROFILE_COOKIE)?.value;
  if (cookie) return cookie;
  const header = (await headers()).get("authorization") ?? "";
  const match = header.match(/^Bearer\s+([A-Za-z0-9_-]{16,200})$/);
  return match?.[1] ?? null;
}

export async function currentProfile(): Promise<Profile | null> {
  const token = await readProfileToken();
  if (!token) return null;
  const rows = await sql<Profile>(
    "select id, display_name, first_name, nickname, avatar_emoji, avatar_color, bio, favorite_genre, letterboxd_username, cinema_savant, (password_hash is not null) as has_password from profiles where token_hash = $1",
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
