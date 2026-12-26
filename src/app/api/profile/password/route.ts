import { sql } from "@/lib/db";
import { assertSameOrigin, bad, clientKey, json, rateLimit } from "@/lib/http";
import { cleanPassword, hashPassword, loginKey } from "@/lib/password";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  if (!rateLimit(`password:${clientKey(request)}`, 10, 60 * 60_000)) return bad("Too many password attempts", 429);
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = cleanPassword(body?.password);
  if (!password) return bad("Use a password with at least 8 characters");
  const key = loginKey(profile.first_name || profile.display_name, profile.nickname);
  const taken = await sql<{ id: string }>(
    "select id from profiles where login_key = $1 and password_hash is not null and id <> $2",
    [key, profile.id],
  );
  if (taken[0]) return bad("That name already has a password. Add or change the nickname.");
  await sql("update profiles set password_hash = $1, login_key = $2, updated_at = now() where id = $3", [
    await hashPassword(password),
    key,
    profile.id,
  ]);
  return json({ ok: true, hasPassword: true });
}
