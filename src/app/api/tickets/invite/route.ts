import { bad, json } from "@/lib/http";
import { validTicketInvite } from "@/lib/ticketInvite";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeeded();
  const token = new URL(request.url).searchParams.get("invite") ?? "";
  if (!(await validTicketInvite(token))) return bad("This ticket link is not valid", 404);
  return json({ ok: true });
}
