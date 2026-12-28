import { sql } from "./db";
import { newId } from "./ids";
import {
  joinedBeforeStart,
  showDateOf,
  showingHasEnded,
  showingsOverlap,
  type ShowingClock,
} from "./activityRules";

export { joinedBeforeStart, showDateOf, showingEndLocal, showingHasEnded, showingsOverlap } from "./activityRules";
export type { ShowingClock } from "./activityRules";

export const POINT = {
  seen: 8,
  review: 5,
  award: 3,
  recommend: 2,
  together: 12,
  quote: 3,
} as const;

export const TOGETHER_CAP = 3;

export type ActivityKind = keyof typeof POINT;
export type ExtraReason = "couples" | "full_price";

export type ActivityStats = {
  seen: number;
  reviews: number;
  awards: number;
  recommends: number;
  together: number;
  quotes: number;
  points: number;
};

export type MovieCreditResult = {
  credited: boolean;
  showingId: string | null;
  needsException: boolean;
  pending: boolean;
  reason: string;
};

export async function creditActivity(
  profileId: string,
  kind: ActivityKind,
  movieKey: string,
  options: { points?: number; showingId?: string } = {},
) {
  const key = movieKey.trim().slice(0, 160);
  if (!profileId || !key) return false;
  const existing = await sql<{ reversed_at: string | null }>(
    "select reversed_at from activity_credits where profile_id = $1 and kind = $2 and movie_key = $3",
    [profileId, kind, key],
  );
  if (existing[0]) return false;
  await sql(
    `insert into activity_credits (profile_id, kind, movie_key, points, showing_id, grandfathered)
     values ($1, $2, $3, $4, $5, false)
     on conflict do nothing`,
    [profileId, kind, key, options.points ?? POINT[kind], options.showingId ?? null],
  );
  return true;
}

export async function reverseActivity(profileId: string, kind: ActivityKind, movieKey: string) {
  await sql(
    `update activity_credits
     set reversed_at = now()
     where profile_id = $1 and kind = $2 and movie_key = $3 and reversed_at is null`,
    [profileId, kind, movieKey],
  );
}

export async function reverseMovieActivity(profileId: string, movieSlug: string) {
  await reverseActivity(profileId, "seen", movieSlug);
  await reverseActivity(profileId, "review", movieSlug);
  const rows = await sql<{ movie_key: string }>(
    "select movie_key from activity_credits where profile_id = $1 and kind = 'together' and reversed_at is null",
    [profileId],
  );
  for (const row of rows) {
    if (row.movie_key === movieSlug || row.movie_key.startsWith(`${movieSlug}|`)) {
      await reverseActivity(profileId, "together", row.movie_key);
    }
  }
  await sql(
    `update extra_movie_requests
     set status = 'cancelled', decided_at = now()
     where profile_id = $1 and movie_slug = $2 and status = 'pending'`,
    [profileId, movieSlug],
  );
}

export async function activityStats(profileId: string): Promise<ActivityStats> {
  const rows = await sql<{ kind: ActivityKind; n: number; points: number }>(
    `select kind, count(*) as n, coalesce(sum(points), 0) as points
     from activity_credits
     where profile_id = $1 and reversed_at is null
     group by kind`,
    [profileId],
  );
  const stats: ActivityStats = { seen: 0, reviews: 0, awards: 0, recommends: 0, together: 0, quotes: 0, points: 0 };
  for (const row of rows) {
    const count = Number(row.n);
    const points = Number(row.points);
    if (row.kind === "seen") stats.seen = count;
    if (row.kind === "review") stats.reviews = count;
    if (row.kind === "award") stats.awards = count;
    if (row.kind === "recommend") stats.recommends = count;
    if (row.kind === "together") stats.together = count;
    if (row.kind === "quote") stats.quotes = count;
    stats.points += points || count * (POINT[row.kind] ?? 0);
  }
  return stats;
}

export async function memberStats(profileIds: string[]): Promise<Record<string, ActivityStats>> {
  const stats: Record<string, ActivityStats> = {};
  for (const id of profileIds) stats[id] = await activityStats(id);
  return stats;
}

async function showingClock(showingId: string): Promise<ShowingClock | null> {
  const rows = await sql<ShowingClock>(
    `select s.id, s.movie_slug, s.start_local, s.end_local, m.runtime
     from showings s join movies m on m.slug = s.movie_slug
     where s.id = $1`,
    [showingId],
  );
  return rows[0] ?? null;
}

export async function qualifyingShowing(profileId: string, groupId: string, movieSlug: string): Promise<ShowingClock | null> {
  const rows = await sql<ShowingClock & { joined_at: string | null }>(
    `select s.id, s.movie_slug, s.start_local, s.end_local, m.runtime, a.joined_at::text as joined_at
     from attendance a
     join showings s on s.id = a.showing_id
     join movies m on m.slug = s.movie_slug
     where a.group_id = $1 and a.profile_id = $2 and a.status = 'going' and s.movie_slug = $3
     order by s.start_local`,
    [groupId, profileId, movieSlug],
  );
  return rows.find((row) => joinedBeforeStart(row.joined_at, row.start_local) && showingHasEnded(row)) ?? null;
}

async function rewardedShowings(profileId: string): Promise<ShowingClock[]> {
  return sql<ShowingClock>(
    `select s.id, s.movie_slug, s.start_local, s.end_local, m.runtime
     from daily_reward_claims c
     join showings s on s.id = c.showing_id
     join movies m on m.slug = s.movie_slug
     where c.profile_id = $1`,
    [profileId],
  );
}

async function overlapsRewarded(profileId: string, showing: ShowingClock): Promise<boolean> {
  const claimed = await rewardedShowings(profileId);
  return claimed.some((row) => row.id !== showing.id && showingsOverlap(row, showing));
}

async function profileFlags(profileId: string) {
  const rows = await sql<{ cinema_savant: boolean | null; couples_pass: boolean | null }>(
    "select cinema_savant, couples_pass from profiles where id = $1",
    [profileId],
  );
  return {
    cinemaSavant: rows[0]?.cinema_savant === true,
    couplesPass: rows[0]?.couples_pass === true,
  };
}

async function existingSeenCredit(profileId: string, movieSlug: string) {
  const rows = await sql("select 1 from activity_credits where profile_id = $1 and kind = 'seen' and movie_key = $2", [
    profileId,
    movieSlug,
  ]);
  return rows.length > 0;
}

async function claimDay(profileId: string, showing: ShowingClock, kind: string) {
  await sql(
    `insert into daily_reward_claims (profile_id, show_date, movie_slug, showing_id, claim_kind)
     values ($1, $2, $3, $4, $5)
     on conflict do nothing`,
    [profileId, showDateOf(showing), showing.movie_slug, showing.id, kind],
  );
}

async function awardSeen(profileId: string, showing: ShowingClock) {
  return creditActivity(profileId, "seen", showing.movie_slug, { showingId: showing.id });
}

async function holdExtraMovie(profileId: string, groupId: string, showing: ShowingClock, reason: ExtraReason) {
  const existing = await sql<{ status: string }>(
    "select status from extra_movie_requests where profile_id = $1 and movie_slug = $2",
    [profileId, showing.movie_slug],
  );
  if (existing[0]?.status === "approved") return { pending: false, declined: false };
  if (existing[0]?.status === "declined") return { pending: false, declined: true };
  if (existing[0]?.status === "pending") return { pending: true, declined: false };
  await sql(
    `insert into extra_movie_requests (id, profile_id, group_id, movie_slug, showing_id, show_date, reason, status)
     values ($1, $2, $3, $4, $5, $6, $7, 'pending')
     on conflict do nothing`,
    [newId("xm_"), profileId, groupId, showing.movie_slug, showing.id, showDateOf(showing), reason],
  );
  return { pending: true, declined: false };
}

export async function creditMovieSeen(
  profileId: string,
  groupId: string,
  movieSlug: string,
  exception?: ExtraReason | null,
): Promise<MovieCreditResult> {
  const empty = { credited: false, showingId: null, needsException: false, pending: false, reason: "" };
  if (await existingSeenCredit(profileId, movieSlug)) {
    return { ...empty, reason: "already-credited" };
  }
  const showing = await qualifyingShowing(profileId, groupId, movieSlug);
  if (!showing) {
    const credited = await creditActivity(profileId, "seen", movieSlug);
    return { ...empty, credited, reason: credited ? "awarded" : "already-credited" };
  }
  if (await overlapsRewarded(profileId, showing)) {
    return { ...empty, showingId: showing.id, reason: "overlap" };
  }

  const flags = await profileFlags(profileId);
  if (!flags.cinemaSavant) {
    await claimDay(profileId, showing, "open");
    const credited = await awardSeen(profileId, showing);
    return { credited, showingId: showing.id, needsException: false, pending: false, reason: credited ? "awarded" : "already-credited" };
  }

  const showDate = showDateOf(showing);
  const first = await sql<{ movie_slug: string }>(
    "select movie_slug from daily_reward_claims where profile_id = $1 and show_date = $2 and claim_kind = 'first'",
    [profileId, showDate],
  );
  if (!first[0]) {
    await claimDay(profileId, showing, "first");
    const claimed = await sql<{ movie_slug: string }>(
      "select movie_slug from daily_reward_claims where profile_id = $1 and show_date = $2 and claim_kind = 'first'",
      [profileId, showDate],
    );
    if (claimed[0]?.movie_slug === movieSlug) {
      const credited = await awardSeen(profileId, showing);
      return { credited, showingId: showing.id, needsException: false, pending: false, reason: "first" };
    }
  } else if (first[0].movie_slug === movieSlug) {
    const credited = await awardSeen(profileId, showing);
    return { credited, showingId: showing.id, needsException: false, pending: false, reason: "first" };
  }

  if (flags.couplesPass || exception === "couples") {
    if (exception === "couples") {
      await sql("update profiles set couples_pass = true, updated_at = now() where id = $1", [profileId]);
    }
    await claimDay(profileId, showing, "couples");
    const credited = await awardSeen(profileId, showing);
    return { credited, showingId: showing.id, needsException: false, pending: false, reason: "couples" };
  }

  if (exception === "full_price") {
    const held = await holdExtraMovie(profileId, groupId, showing, "full_price");
    return {
      credited: false,
      showingId: showing.id,
      needsException: false,
      pending: held.pending,
      reason: held.declined ? "declined" : "pending",
    };
  }

  const existing = await sql<{ status: string }>(
    "select status from extra_movie_requests where profile_id = $1 and movie_slug = $2",
    [profileId, movieSlug],
  );
  if (existing[0]?.status === "pending") {
    return { credited: false, showingId: showing.id, needsException: false, pending: true, reason: "pending" };
  }
  if (existing[0]?.status === "declined") {
    return { credited: false, showingId: showing.id, needsException: false, pending: false, reason: "declined" };
  }
  return { credited: false, showingId: showing.id, needsException: true, pending: false, reason: "needs-exception" };
}

export async function approveExtraMovie(requestId: string) {
  const rows = await sql<{
    id: string;
    profile_id: string;
    group_id: string;
    movie_slug: string;
    showing_id: string;
    status: string;
  }>("select id, profile_id, group_id, movie_slug, showing_id, status from extra_movie_requests where id = $1", [requestId]);
  const request = rows[0];
  if (!request) throw new Error("Unknown request");
  if (request.status === "approved") return { credited: false };
  if (request.status !== "pending") throw new Error("This request is no longer waiting");
  const seen = await sql("select 1 from watched where group_id = $1 and profile_id = $2 and movie_slug = $3", [
    request.group_id,
    request.profile_id,
    request.movie_slug,
  ]);
  if (!seen.length) throw new Error("The movie is no longer marked seen");
  const showing = await qualifyingShowing(request.profile_id, request.group_id, request.movie_slug);
  if (!showing) throw new Error("This showing is not eligible");
  if (await overlapsRewarded(request.profile_id, showing)) throw new Error("This showing overlaps another rewarded movie");
  if (await existingSeenCredit(request.profile_id, request.movie_slug)) {
    await sql("update extra_movie_requests set status = 'approved', decided_at = now() where id = $1", [requestId]);
    return { credited: false };
  }
  await claimDay(request.profile_id, showing, "approved");
  const credited = await awardSeen(request.profile_id, showing);
  if (credited) {
    const { creditSeen } = await import("./shop");
    await creditSeen(request.profile_id, request.movie_slug);
  }
  await sql("update extra_movie_requests set status = 'approved', decided_at = now() where id = $1 and status = 'pending'", [
    requestId,
  ]);
  return { credited, movieSlug: request.movie_slug, profileId: request.profile_id };
}

export async function declineExtraMovie(requestId: string) {
  await sql(
    "update extra_movie_requests set status = 'declined', decided_at = now() where id = $1 and status = 'pending'",
    [requestId],
  );
}

export async function extraMovieRequests() {
  return sql<{
    id: string;
    profile_id: string;
    display_name: string;
    movie_slug: string;
    title: string | null;
    show_date: string;
    reason: string;
    created_at: string;
  }>(
    `select r.id, r.profile_id, p.display_name, r.movie_slug, m.title, r.show_date, r.reason, r.created_at::text
     from extra_movie_requests r
     join profiles p on p.id = r.profile_id
     left join movies m on m.slug = r.movie_slug
     where r.status = 'pending'
     order by r.created_at`,
  );
}

export async function togetherCompanions(groupId: string, showingId: string, profileId: string) {
  const showing = await showingClock(showingId);
  if (!showing || !showingHasEnded(showing)) return [];
  const rewarded = await sql(
    "select 1 from activity_credits where profile_id = $1 and kind = 'seen' and movie_key = $2 and reversed_at is null",
    [profileId, showing.movie_slug],
  );
  if (!rewarded.length) return [];
  const mine = await sql<{ joined_at: string | null }>(
    "select joined_at::text as joined_at from attendance where group_id = $1 and showing_id = $2 and profile_id = $3 and status = 'going'",
    [groupId, showingId, profileId],
  );
  if (!joinedBeforeStart(mine[0]?.joined_at, showing.start_local)) return [];
  const others = await sql<{ profile_id: string; display_name: string; joined_at: string | null }>(
    `select a.profile_id, p.display_name, a.joined_at::text as joined_at
     from attendance a join profiles p on p.id = a.profile_id
     where a.group_id = $1 and a.showing_id = $2 and a.status = 'going' and a.profile_id <> $3`,
    [groupId, showingId, profileId],
  );
  return others
    .filter((row) => joinedBeforeStart(row.joined_at, showing.start_local))
    .map((row) => ({ id: row.profile_id, name: row.display_name }));
}

export async function confirmTogether(groupId: string, showingId: string, profileId: string, companionIds: string[]) {
  const showing = await showingClock(showingId);
  if (!showing || !showingHasEnded(showing)) throw new Error("Confirm after the showing ends");
  const rewarded = await sql(
    "select 1 from activity_credits where profile_id = $1 and kind = 'seen' and movie_key = $2 and reversed_at is null",
    [profileId, showing.movie_slug],
  );
  if (!rewarded.length) throw new Error("This movie has not earned credit yet");
  const seen = await sql("select 1 from watched where group_id = $1 and profile_id = $2 and movie_slug = $3", [
    groupId,
    profileId,
    showing.movie_slug,
  ]);
  if (!seen.length) throw new Error("Mark the movie seen first");
  const allowed = new Set((await togetherCompanions(groupId, showingId, profileId)).map((row) => row.id));
  const chosen = [...new Set(companionIds)].filter((id) => allowed.has(id)).slice(0, TOGETHER_CAP);
  await sql("delete from together_confirms where group_id = $1 and showing_id = $2 and profile_id = $3", [
    groupId,
    showingId,
    profileId,
  ]);
  for (const companionId of chosen) {
    await sql(
      `insert into together_confirms (group_id, showing_id, profile_id, companion_id)
       values ($1,$2,$3,$4) on conflict do nothing`,
      [groupId, showingId, profileId, companionId],
    );
  }
  const awarded: string[] = [];
  for (const companionId of chosen) {
    const mutual = await sql(
      `select 1 from together_confirms
       where group_id = $1 and showing_id = $2 and profile_id = $3 and companion_id = $4`,
      [groupId, showingId, companionId, profileId],
    );
    if (!mutual.length) continue;
    const theirReward = await sql(
      "select 1 from activity_credits where profile_id = $1 and kind = 'seen' and movie_key = $2 and reversed_at is null",
      [companionId, showing.movie_slug],
    );
    if (!theirReward.length) continue;
    const mineCount = await sql<{ n: number }>(
      `select count(*) as n from activity_credits
       where profile_id = $1 and kind = 'together' and showing_id = $2 and reversed_at is null`,
      [profileId, showingId],
    );
    const theirsCount = await sql<{ n: number }>(
      `select count(*) as n from activity_credits
       where profile_id = $1 and kind = 'together' and showing_id = $2 and reversed_at is null`,
      [companionId, showingId],
    );
    if (Number(mineCount[0]?.n ?? 0) < TOGETHER_CAP) {
      await creditActivity(profileId, "together", `${showing.movie_slug}|${showingId}|${companionId}`, {
        showingId,
      });
    }
    if (Number(theirsCount[0]?.n ?? 0) < TOGETHER_CAP) {
      await creditActivity(companionId, "together", `${showing.movie_slug}|${showingId}|${profileId}`, {
        showingId,
      });
    }
    awarded.push(companionId);
  }
  return awarded;
}

export async function togetherOptions(groupId: string, profileId: string) {
  const rows = await sql<{ showing_id: string; movie_slug: string; title: string | null; start_local: string }>(
    `select a.showing_id, s.movie_slug, m.title, s.start_local
     from attendance a
     join showings s on s.id = a.showing_id
     join movies m on m.slug = s.movie_slug
     join watched w on w.group_id = a.group_id and w.profile_id = a.profile_id and w.movie_slug = s.movie_slug
     where a.group_id = $1 and a.profile_id = $2 and a.status = 'going'
     order by s.start_local desc`,
    [groupId, profileId],
  );
  const options = [];
  for (const row of rows) {
    const companions = await togetherCompanions(groupId, row.showing_id, profileId);
    if (!companions.length) continue;
    const confirmed = await sql<{ companion_id: string }>(
      "select companion_id from together_confirms where group_id = $1 and showing_id = $2 and profile_id = $3",
      [groupId, row.showing_id, profileId],
    );
    options.push({
      showingId: row.showing_id,
      movieSlug: row.movie_slug,
      title: row.title,
      companions,
      confirmed: confirmed.map((item) => item.companion_id),
    });
  }
  return options;
}

export async function pointHistory(limit = 80) {
  return sql<{
    profile_id: string;
    display_name: string;
    kind: string;
    movie_key: string;
    points: number;
    showing_id: string | null;
    grandfathered: boolean;
    reversed_at: string | null;
    created_at: string;
  }>(
    `select c.profile_id, p.display_name, c.kind, c.movie_key, coalesce(c.points, 0) as points,
            c.showing_id, c.grandfathered, c.reversed_at::text, c.created_at::text
     from activity_credits c join profiles p on p.id = c.profile_id
     order by c.created_at desc
     limit $1`,
    [limit],
  );
}

export async function creditTogether(_groupId: string, _showingId: string) {
  // Group bonus waits for the showing to end and mutual confirmation.
}

export async function creditMissingSeen(profileId: string, groupId: string) {
  const rows = await sql<{ movie_slug: string; created_at: string | null }>(
    `select movie_slug, created_at::text as created_at from watched where group_id = $1 and profile_id = $2`,
    [groupId, profileId],
  );
  const { creditSeen } = await import("./shop");
  for (const row of rows) {
    const existing = await sql<{ reversed_at: string | null }>(
      "select reversed_at from activity_credits where profile_id = $1 and kind = 'seen' and movie_key = $2",
      [profileId, row.movie_slug],
    );
    if (!existing[0]) {
      const credited = await creditActivity(profileId, "seen", row.movie_slug);
      if (credited && row.created_at) {
        await sql(
          `update activity_credits set created_at = $3
           where profile_id = $1 and kind = 'seen' and movie_key = $2 and showing_id is null`,
          [profileId, row.movie_slug, row.created_at],
        );
      }
    }
    if (!existing[0] || !existing[0].reversed_at) await creditSeen(profileId, row.movie_slug);
  }
}

export async function deleteActivity(profileId: string) {
  await sql("delete from movie_reviews where profile_id = $1", [profileId]);
  await sql("delete from together_confirms where profile_id = $1 or companion_id = $1", [profileId]);
  await sql("delete from extra_movie_requests where profile_id = $1", [profileId]);
  await sql("delete from daily_reward_claims where profile_id = $1", [profileId]);
  await sql("delete from quote_daily where profile_id = $1", [profileId]).catch(() => undefined);
  await sql("delete from activity_credits where profile_id = $1", [profileId]);
}
