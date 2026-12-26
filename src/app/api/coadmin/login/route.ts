import { assertSameOrigin, bad, clientKey, isPagesOrigin, json, rateLimit } from "@/lib/http";
import { pagesSessionPayload } from "@/lib/session";
import { COADMIN_COOKIE, loginCoAdmin, staffCookie } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  if (!rateLimit(`coadmin:${clientKey(request)}`, 8, 60 * 60_000)) return bad("Too many co-admin sign-in attempts", 429);
  const body = (await request.json().catch(() => null)) as { invite?: string } | null;
  const token = await loginCoAdmin(body?.invite ?? "");
  if (!token) return bad("That invitation is not valid", 403);
  const pages = isPagesOrigin(request);
  const response = json(pagesSessionPayload(request, { role: "coadmin" }, token));
  response.headers.append("set-cookie", staffCookie(COADMIN_COOKIE, token, pages));
  return response;
}
