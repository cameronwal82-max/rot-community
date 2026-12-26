import { sql } from "./db";
import { featureAccess } from "./features";
import { safeShareToken } from "./safe";
import type { Profile } from "./session";

export type GroupRow = { id: string; name: string; share_token: string };

export async function groupByToken(token: string): Promise<GroupRow | null> {
  const clean = safeShareToken(token);
  if (!clean) return null;
  const rows = await sql<GroupRow>("select id, name, share_token from groups where share_token = $1", [clean]);
  return rows[0] ?? null;
}

export async function requireMember(token: string, profile: Profile | null): Promise<GroupRow | null> {
  if (!profile) return null;
  const group = await groupByToken(token);
  if (!group) return null;
  const rows = await sql(
    "select 1 from group_members where group_id = $1 and profile_id = $2",
    [group.id, profile.id],
  );
  return rows.length ? group : null;
}

export async function groupState(group: GroupRow, profile: Profile) {
  const members = await sql<Profile & { joined_at: string }>(
    `select p.id, p.display_name, p.first_name, p.nickname, p.avatar_emoji, p.avatar_color, p.bio, p.favorite_genre, p.letterboxd_username, m.joined_at::text
     from group_members m join profiles p on p.id = m.profile_id
     where m.group_id = $1
     order by m.joined_at`,
    [group.id],
  );
  const attendance = await sql<{
    showing_id: string;
    profile_id: string;
    status: "going" | "interested";
    display_name: string;
    seat: string | null;
  }>(
    `select a.showing_id, a.profile_id, a.status, a.seat, p.display_name
     from attendance a join profiles p on p.id = a.profile_id
     where a.group_id = $1`,
    [group.id],
  );
  const watched = await sql<{
    movie_slug: string;
    profile_id: string;
    display_name: string;
  }>(
    `select w.movie_slug, w.profile_id, p.display_name
     from watched w join profiles p on p.id = w.profile_id
     where w.group_id = $1`,
    [group.id],
  );
  const recommendations = await sql<{
    id: string;
    profile_id: string;
    display_name: string;
    movie_slug: string | null;
    title: string;
    note: string | null;
    poster_url: string | null;
  }>(
    `select r.id, r.profile_id, p.display_name, r.movie_slug, r.title, r.note, m.poster_url
     from recommendations r
     join profiles p on p.id = r.profile_id
     left join movies m on m.slug = r.movie_slug
     where r.group_id = $1
     order by r.created_at desc`,
    [group.id],
  );
  const access = await featureAccess(profile);
  return {
    group: { id: group.id, name: group.name, shareToken: group.share_token },
    me: profile,
    members,
    attendance: access.attendance ? attendance : [],
    watched: access.seen ? watched : [],
    recommendations: access.recommendations ? recommendations : [],
    featureAccess: access,
  };
}
