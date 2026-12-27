import { pickMonthlyWinner } from "./awardPick";
import { chicagoMonth } from "./time";

export { pickMonthlyWinner };

async function db() {
  return import("./db");
}

export type AwardRow = {
  month: string;
  title: string;
  recommender_id: string | null;
  recommender_name: string;
  vote_count: number;
  movie_slug: string | null;
};

export async function settleMonthlyAwards(groupId: string): Promise<void> {
  const { sql } = await db();
  const current = chicagoMonth();
  const months = await sql<{ month: string }>(
    `select distinct v.month
     from recommendation_votes v
     join recommendations r on r.id = v.recommendation_id
     where r.group_id = $1 and v.month < $2
     order by v.month`,
    [groupId, current],
  );
  for (const row of months) {
    const existing = await sql("select 1 from monthly_awards where group_id = $1 and month = $2", [groupId, row.month]);
    if (existing.length) continue;
    const tallies = await sql<{
      id: string;
      movie_slug: string | null;
      title: string;
      profile_id: string;
      display_name: string;
      votes: number;
      created_at: string;
    }>(
      `select r.id, r.movie_slug, r.title, r.profile_id, p.display_name, count(v.profile_id) as votes, r.created_at
       from recommendations r
       join profiles p on p.id = r.profile_id
       left join recommendation_votes v on v.recommendation_id = r.id and v.month = $2
       where r.group_id = $1
       group by r.id, r.movie_slug, r.title, r.profile_id, p.display_name, r.created_at`,
      [groupId, row.month],
    );
    const winner = pickMonthlyWinner(
      tallies.map((item) => ({ ...item, votes: Number(item.votes) })),
    );
    if (!winner) continue;
    const { creditActivity } = await import("./activity");
    await sql(
      `insert into monthly_awards
        (group_id, month, recommendation_id, movie_slug, title, recommender_id, recommender_name, vote_count)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (group_id, month) do nothing`,
      [
        groupId,
        row.month,
        winner.id,
        winner.movie_slug,
        winner.title,
        winner.profile_id,
        winner.display_name,
        winner.votes,
      ],
    );
    await creditActivity(winner.profile_id, "award", row.month);
  }
}

export async function listMonthlyAwards(groupId: string): Promise<AwardRow[]> {
  const { sql } = await db();
  return sql<AwardRow>(
    `select month, title, recommender_id, recommender_name, vote_count, movie_slug
     from monthly_awards
     where group_id = $1
     order by month desc`,
    [groupId],
  );
}
