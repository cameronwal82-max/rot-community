import { assertSameOrigin, bad, clientKey, json, rateLimit } from "@/lib/http";
import { ADMIN_COOKIE, adminCodeConfigured, loginAdmin, staffCookie } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  if (!adminCodeConfigured()) return bad("Admin sign-in is not configured yet", 503);
  if (!rateLimit(`admin:${clientKey(request)}`, 8, 60 * 60_000)) return bad("Too many admin sign-in attempts", 429);
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  const token = await loginAdmin(body?.code ?? "");
  if (!token) return bad("Admin sign-in failed", 403);
  const response = json({ role: "admin" });
  response.headers.append("set-cookie", staffCookie(ADMIN_COOKIE, token));
  return response;
}
