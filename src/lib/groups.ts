import { listMonthlyAwards, settleMonthlyAwards } from "./awards";
import { sql } from "./db";
import { featureAccess } from "./features";
import { safeShareToken } from "./safe";
import type { Profile } from "./session";
import { creditMissingSeen, memberStats, togetherOptions } from "./activity";
import { memberLooks, shopState } from "./shop";
import { chicagoMonth } from "./time";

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
    `select p.id, p.display_name, p.first_name, p.nickname, p.tag_style, p.avatar_emoji, p.avatar_color, p.avatar_photo, p.bio, p.favorite_genre, p.letterboxd_username, m.joined_at::text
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
    has_ticket: boolean;
  }>(
    `select a.showing_id, a.profile_id, a.status, a.seat, a.has_ticket, p.display_name
     from attendance a join profiles p on p.id = a.profile_id
     where a.group_id = $1`,
    [group.id],
  );
  const movieInterests = await sql<{
    movie_slug: string;
    profile_id: string;
    display_name: string;
  }>(
    `select i.movie_slug, i.profile_id, p.display_name
     from movie_interest i join profiles p on p.id = i.profile_id
     where i.group_id = $1`,
    [group.id],
  );
  const watched = await sql<{
    movie_slug: string;
    profile_id: string;
    display_name: string;
    seen_year: number | null;
    title: string | null;
  }>(
    `select w.movie_slug, w.profile_id, p.display_name, w.seen_year, m.title
     from watched w join profiles p on p.id = w.profile_id
     left join movies m on m.slug = w.movie_slug
     where w.group_id = $1`,
    [group.id],
  );
  const month = chicagoMonth();
  if ((await featureAccess(profile)).recommendations) await settleMonthlyAwards(group.id);
  const recommendations = await sql<{
    id: string;
    profile_id: string;
    display_name: string;
    movie_slug: string | null;
    title: string;
    note: string | null;
    poster_url: string | null;
    vote_count: number;
    voted: number;
  }>(
    `select r.id, r.profile_id, p.display_name, r.movie_slug, r.title, r.note, m.poster_url,
            (select count(*) from recommendation_votes v where v.recommendation_id = r.id and v.month = $2) as vote_count,
            (select count(*) from recommendation_votes v where v.recommendation_id = r.id and v.month = $2 and v.profile_id = $3) as voted
     from recommendations r
     join profiles p on p.id = r.profile_id
     left join movies m on m.slug = r.movie_slug
     where r.group_id = $1
     order by r.created_at desc`,
    [group.id, month, profile.id],
  );
  const access = await featureAccess(profile);
  const defaultGroup = await sql<{ value: string }>("select value from app_meta where key = $1", ["default_group_id"]);
  const awards = access.recommendations ? await listMonthlyAwards(group.id) : [];
  if (access.seen) await creditMissingSeen(profile.id, group.id).catch(() => undefined);
  const looks = access.seen ? await memberLooks(members.map((member) => member.id)) : {};
  const shop = access.seen ? await shopState(profile.id) : null;
  const stats = access.seen ? await memberStats(members.map((member) => member.id)) : {};
  const together = access.seen ? await togetherOptions(group.id, profile.id).catch(() => []) : [];
  return {
    group: {
      id: group.id,
      name: group.name,
      shareToken: group.share_token,
      isDefault: defaultGroup[0]?.value === group.id,
    },
    me: profile,
    members,
    attendance: access.attendance ? attendance : [],
    movieInterests: access.attendance ? movieInterests : [],
    watched: access.seen ? watched.map((row) => ({ ...row, seen_year: row.seen_year == null ? null : Number(row.seen_year) })) : [],
    recommendations: access.recommendations
      ? recommendations.map((row) => ({ ...row, vote_count: Number(row.vote_count), voted: Number(row.voted) > 0 }))
      : [],
    awards,
    awardMonth: month,
    looks,
    shop,
    stats,
    together,
    featureAccess: access,
  };
}
