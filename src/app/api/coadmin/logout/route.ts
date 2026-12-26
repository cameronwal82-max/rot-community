import { assertSameOrigin, isPagesOrigin, json } from "@/lib/http";
import { COADMIN_COOKIE, clearStaffCookie, logoutStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await logoutStaff("coadmin");
  const response = json({ ok: true });
  response.headers.append("set-cookie", clearStaffCookie(COADMIN_COOKIE, isPagesOrigin(request)));
  return response;
}
