import { sql } from "@/lib/db";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { cleanBody } from "@/lib/safe";
import { currentProfile } from "@/lib/session";
import { requireStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

async function loadRequest(id: string) {
  const rows = await sql<{ id: string; requester_id: string }>(
    "select id, requester_id from ticket_requests where id = $1",
    [id],
  );
  return rows[0] ?? null;
}

async function canRead(requestId: string, requesterId: string) {
  const staff = await requireStaff();
  if (staff?.role === "admin") return true;
  const profile = await currentProfile();
  return Boolean(profile?.ticket_guest && profile.id === requesterId && requestId);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ticket = await loadRequest(id);
  if (!ticket) return bad("Unknown request", 404);
  if (!(await canRead(ticket.id, ticket.requester_id))) return bad("Unknown request", 404);
  const messages = await sql<{
    id: string;
    sender_id: string;
    body: string;
    created_at: string;
    display_name: string;
    avatar_emoji: string | null;
    avatar_color: string;
  }>(
    `select m.id, m.sender_id, m.body, m.created_at::text, p.display_name, p.avatar_emoji, p.avatar_color
     from ticket_messages m join profiles p on p.id = m.sender_id
     where m.request_id = $1
     order by m.created_at
     limit 200`,
    [id],
  );
  return json({ requestId: id, messages });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  if (!rateLimit(`ticketmsg:${(await currentProfile())?.id ?? "staff"}`, 30, 60_000)) return bad("Slow down a little", 429);
  const { id } = await context.params;
  const ticket = await loadRequest(id);
  if (!ticket) return bad("Unknown request", 404);
  const staff = await requireStaff();
  const profile = await currentProfile();
  const admin = staff?.role === "admin";
  const guest = Boolean(profile?.ticket_guest && profile.id === ticket.requester_id);
  if (!admin && !guest) return bad("Unknown request", 404);
  const senderId = admin ? profile?.id : profile?.id;
  if (!senderId) return bad("Create a profile first", 401);
  const payload = (await request.json().catch(() => null)) as { body?: string } | null;
  const body = cleanBody(payload?.body);
  if (!body) return bad("Write a message");
  await sql("insert into ticket_messages (id, request_id, sender_id, body) values ($1,$2,$3,$4)", [
    newId("tm_"),
    id,
    senderId,
    body,
  ]);
  await sql("update ticket_requests set updated_at = now() where id = $1", [id]);
  return json({ ok: true });
}
