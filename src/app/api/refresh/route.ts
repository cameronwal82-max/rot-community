import { assertSameOrigin, bad, clientKey, json, rateLimit } from "@/lib/http";
import { refreshListings } from "@/lib/refresh";
import { requireStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return bad("Admin sign-in required", 401);
  if (!rateLimit(`refresh:${clientKey(request)}`, 4, 10 * 60_000)) {
    return bad("Refresh is cooling down", 429);
  }
  const result = await refreshListings({ force: true });
  return json(result, result.ok ? 200 : 200);
}
