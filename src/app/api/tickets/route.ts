import { sql } from "@/lib/db";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { isOwner } from "@/lib/owner";
import { cleanBody } from "@/lib/safe";
import { currentProfile } from "@/lib/session";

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
  const owner = await isOwner(profile.id);
  const rows = await sql<TicketRow>(
    owner
      ? `select r.id, r.requester_id, r.showing_id, r.note, r.created_at::text, p.display_name,
                m.title as movie_title, s.show_date::text, s.time_label
         from ticket_requests r
         join profiles p on p.id = r.requester_id
         left join showings s on s.id = r.showing_id
         left join movies m on m.slug = s.movie_slug
         order by r.updated_at desc
         limit 100`
      : `select r.id, r.requester_id, r.showing_id, r.note, r.created_at::text, p.display_name,
                m.title as movie_title, s.show_date::text, s.time_label
         from ticket_requests r
         join profiles p on p.id = r.requester_id
         left join showings s on s.id = r.showing_id
         left join movies m on m.slug = s.movie_slug
         where r.requester_id = $1
         order by r.updated_at desc
         limit 20`,
    owner ? [] : [profile.id],
  );
  return json({ requests: rows, isOwner: owner });
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  if (profile.cinema_savant !== false) return bad("Asking a member for a ticket is only for members who are not Cinema Savant users", 403);
  if (!rateLimit(`ticket:${profile.id}`, 6, 60 * 60_000)) return bad("Too many ticket asks", 429);
  const body = (await request.json().catch(() => null)) as { showingId?: string | null; note?: string | null } | null;
  const showingId = body?.showingId?.trim() || null;
  if (showingId) {
    if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
    const found = await sql("select 1 from showings where id = $1", [showingId]);
    if (!found.length) return bad("Unknown showing", 404);
  }
  const note = body?.note ? cleanBody(body.note) : null;
  if (body?.note && !note) return bad("Keep the note under 2000 characters");
  let showingLabel: string | null = null;
  if (showingId) {
    const showing = await sql<{ title: string; show_date: string; time_label: string; auditorium: string | null }>(
      `select m.title, s.show_date::text, s.time_label, s.auditorium
       from showings s join movies m on m.slug = s.movie_slug where s.id = $1`,
      [showingId],
    );
    const row = showing[0];
    if (row) {
      showingLabel = `${row.title} · ${row.show_date} · ${row.time_label}${row.auditorium ? ` · Theater ${row.auditorium}` : ""}`;
    }
  }
  const id = newId("t_");
  await sql(
    "insert into ticket_requests (id, requester_id, showing_id, note) values ($1,$2,$3,$4)",
    [id, profile.id, showingId, note],
  );
  const intro = ["Ask a member for a ticket", showingLabel, note].filter(Boolean).join("\n");
  await sql("insert into ticket_messages (id, request_id, sender_id, body) values ($1,$2,$3,$4)", [
    newId("tm_"),
    id,
    profile.id,
    intro,
  ]);
  return json({ id });
}
