import { sql } from "@/lib/db";
import { exchangeGoogleCode, googleConfigured, publicOrigin, saveGoogleTokens } from "@/lib/google";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const origin = publicOrigin(request);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const fail = new URL("/", origin);
  fail.searchParams.set("google", "error");
  if (!googleConfigured() || !code || !state) return Response.redirect(fail, 302);

  const profile = await currentProfile();
  if (!profile) return Response.redirect(fail, 302);

  const rows = await sql<{ profile_id: string }>(
    `delete from oauth_states
     where state = $1 and created_at > now() - interval '15 minutes'
     returning profile_id`,
    [state],
  );
  if (!rows[0] || rows[0].profile_id !== profile.id) return Response.redirect(fail, 302);

  try {
    const tokens = await exchangeGoogleCode(request, code);
    await saveGoogleTokens(profile.id, tokens);
    const ok = new URL("/", origin);
    ok.searchParams.set("google", "connected");
    return Response.redirect(ok, 302);
  } catch {
    return Response.redirect(fail, 302);
  }
}
