import { sql } from "@/lib/db";
import { featureGates } from "@/lib/features";
import { bad, json } from "@/lib/http";
import { refreshStatus } from "@/lib/refresh";
import { requireStaff } from "@/lib/staff";
import { ticketInviteToken } from "@/lib/ticketInvite";
import { extraMovieRequests, pointHistory } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) return bad("Admin sign-in required", 401);

  const members = await sql<{
    id: string;
    display_name: string;
    created_at: string;
    groups: string;
  }>(
    `select p.id, p.display_name, p.created_at::text,
            coalesce(string_agg(g.name, ', '), '') as groups
     from profiles p
     left join group_members m on m.profile_id = p.id
     left join groups g on g.id = m.group_id
     group by p.id
     order by p.created_at`,
  );

  const groups = await sql<{ id: string; name: string; share_token: string; members: string }>(
    `select g.id, g.name, g.share_token, count(m.profile_id)::text as members
     from groups g
     left join group_members m on m.group_id = g.id
     group by g.id
     order by g.created_at`,
  );
  const defaultGroup = await sql<{ value: string }>("select value from app_meta where key = $1", ["default_group_id"]);
  const defaultGroupId = defaultGroup[0]?.value ?? "";
  const labeledGroups = groups.map((group) => ({ ...group, isDefault: group.id === defaultGroupId }));

  const messages = await sql<{
    id: string;
    group_name: string;
    display_name: string;
    body: string;
    created_at: string;
  }>(
    `select m.id, g.name as group_name, p.display_name, m.body, m.created_at::text
     from messages m
     join groups g on g.id = m.group_id
     join profiles p on p.id = m.sender_id
     where m.recipient_id is null
     order by m.created_at desc
     limit 100`,
  );

  const recommendations = await sql<{
    id: string;
    group_name: string;
    display_name: string;
    title: string;
    note: string | null;
  }>(
    `select r.id, g.name as group_name, p.display_name, r.title, r.note
     from recommendations r
     join groups g on g.id = r.group_id
     join profiles p on p.id = r.profile_id
     order by r.created_at desc
     limit 100`,
  );

  const tickets =
    staff.role === "admin"
      ? await sql<{
          id: string;
          display_name: string;
          note: string | null;
          movie_title: string | null;
          show_date: string | null;
          time_label: string | null;
          created_at: string;
          unread: boolean;
        }>(
          `select r.id, p.display_name, r.note, m.title as movie_title, s.show_date::text, s.time_label, r.created_at::text,
                  (r.admin_seen_at is null) as unread
           from ticket_requests r
           join profiles p on p.id = r.requester_id
           left join showings s on s.id = r.showing_id
           left join movies m on m.slug = s.movie_slug
           order by r.updated_at desc
           limit 100`,
        )
      : [];
  const ticketUnread = staff.role === "admin" ? tickets.filter((ticket) => ticket.unread).length : 0;
  const ticketInvite = staff.role === "admin" ? await ticketInviteToken() : undefined;
  const extraMovies = staff.role === "admin" ? await extraMovieRequests().catch(() => []) : [];
  const points = staff.role === "admin" ? await pointHistory().catch(() => []) : [];

  const coAdmins =
    staff.role === "admin"
      ? await sql<{ id: string; label: string; created_at: string; revoked_at: string | null }>(
          "select id, label, created_at::text, revoked_at::text from co_admins order by created_at desc",
        )
      : [];

  return json({
    role: staff.role,
    members,
    groups: staff.role === "admin" ? labeledGroups : labeledGroups.map(({ share_token, ...rest }) => rest),
    messages,
    recommendations,
    tickets,
    ticketUnread,
    ticketInvite,
    extraMovies,
    extraMovieUnread: extraMovies.length,
    pointHistory: points,
    coAdmins,
    refresh: await refreshStatus(),
    featureGates: staff.role === "admin" ? await featureGates() : undefined,
  });
}
