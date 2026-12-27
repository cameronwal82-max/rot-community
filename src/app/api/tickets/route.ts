import { sql } from "@/lib/db";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { cleanBody } from "@/lib/safe";
import { currentProfile } from "@/lib/session";
import { markTicketGuest, validTicketInvite } from "@/lib/ticketInvite";

export const dynamic = "force-dynamic";

type TicketRow = {
  id: string;
  requester_id: string;
  showing_id: string | null;
  note: string | null;
  created_at: string;
  display_name: string;
  movie_title: string | null;
  show_date: string | null;
  time_label: string | null;
};

export async function GET() {
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (!profile.ticket_guest) return json({ requests: [] });
  const rows = await sql<TicketRow>(
    `select r.id, r.requester_id, r.showing_id, r.note, r.created_at::text, p.display_name,
            m.title as movie_title, s.show_date::text, s.time_label
     from ticket_requests r
     join profiles p on p.id = r.requester_id
     left join showings s on s.id = r.showing_id
     left join movies m on m.slug = s.movie_slug
     where r.requester_id = $1
     order by r.updated_at desc
     limit 20`,
    [profile.id],
  );
  return json({ requests: rows });
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const body = (await request.json().catch(() => null)) as {
    showingId?: string | null;
    note?: string | null;
    invite?: string | null;
  } | null;
  const invited = await validTicketInvite(body?.invite);
  if (!profile.ticket_guest && !invited) return bad("Ticket requests use the special invite link", 403);
  if (invited) await markTicketGuest(profile.id);
  if (!rateLimit(`ticket:${profile.id}`, 6, 60 * 60_000)) return bad("Too many ticket requests", 429);
  const showingId = body?.showingId?.trim() || null;
  if (!showingId) return bad("Choose a movie and showing");
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
  const found = await sql("select 1 from showings where id = $1", [showingId]);
  if (!found.length) return bad("Unknown showing", 404);
  const note = body?.note ? cleanBody(body.note) : null;
  if (body?.note && !note) return bad("Keep the note under 2000 characters");
  const showing = await sql<{ title: string; show_date: string; time_label: string; auditorium: string | null }>(
    `select m.title, s.show_date::text, s.time_label, s.auditorium
     from showings s join movies m on m.slug = s.movie_slug where s.id = $1`,
    [showingId],
  );
  const row = showing[0];
  const showingLabel = row
    ? `${row.title} · ${row.show_date} · ${row.time_label}${row.auditorium ? ` · Theater ${row.auditorium}` : ""}`
    : null;
  const id = newId("t_");
  await sql("insert into ticket_requests (id, requester_id, showing_id, note) values ($1,$2,$3,$4)", [
    id,
    profile.id,
    showingId,
    note,
  ]);
  const intro = ["Ticket request", showingLabel, note].filter(Boolean).join("\n");
  await sql("insert into ticket_messages (id, request_id, sender_id, body) values ($1,$2,$3,$4)", [
    newId("tm_"),
    id,
    profile.id,
    intro,
  ]);
  return json({ id });
}
