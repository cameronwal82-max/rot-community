import { readFile } from "node:fs/promises";
import path from "node:path";
import { ensureDefaultGroup } from "./defaultGroup";
import { sql } from "./db";
import { showingId } from "./ids";
import { safeLetterboxd, safePoster, safeTicket } from "./safe";

type SeedShowing = {
  date: string;
  time: string;
  aud: string | null;
  sold_out: boolean;
  ticket: string | null;
  start: string;
  end: string;
};

type SeedMovie = {
  slug: string;
  title: string;
  link: string;
  runtime: number | null;
  rating: string | null;
  description: string | null;
  poster_url: string | null;
  showings: SeedShowing[];
};

let seeding: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  seeding ??= seedOnce().catch((error) => {
    seeding = null;
    throw error;
  });
  await seeding;
  await ensureDefaultGroup();
}

async function seedOnce(): Promise<void> {
  const seed = JSON.parse(await readFile(path.join(process.cwd(), "data/seed.json"), "utf8")) as {
    movies: SeedMovie[];
  };
  const seedShowings = seed.movies.reduce((count, movie) => count + movie.showings.length, 0);
  const present = await sql<{ movies: string; showings: string }>(
    `select
       (select count(*)::text from movies) as movies,
       (select count(*)::text from showings where active = true) as showings`,
  );
  if (Number(present[0]?.movies ?? 0) >= seed.movies.length && Number(present[0]?.showings ?? 0) >= seedShowings) return;
  const letterboxd = JSON.parse(await readFile(path.join(process.cwd(), "data/letterboxd.json"), "utf8")) as Record<
    string,
    string
  >;

  for (const movie of seed.movies) {
    await sql(
      `insert into movies (slug, title, link, runtime, rating, description, poster_url, letterboxd_url, baseline, first_seen_at, details_fetched_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,true,now(),now())
       on conflict (slug) do nothing`,
      [
        movie.slug,
        movie.title,
        movie.link,
        movie.runtime,
        movie.rating,
        movie.description,
        safePoster(movie.poster_url),
        safeLetterboxd(letterboxd[movie.slug] ?? null),
      ],
    );
    for (const showing of movie.showings) {
      const id = showingId({
        ticket: showing.ticket,
        slug: movie.slug,
        date: showing.date,
        time: showing.time,
      });
      await sql(
        `insert into showings (id, movie_slug, show_date, time_label, auditorium, sold_out, ticket_url, start_local, end_local, baseline, first_seen_at, active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,now(),true)
         on conflict (id) do update set active = true`,
        [
          id,
          movie.slug,
          showing.date,
          showing.time,
          showing.aud,
          showing.sold_out,
          safeTicket(showing.ticket),
          showing.start,
          showing.end,
        ],
      );
    }
  }

  await sql(
    `insert into app_meta (key, value) values ('seeded_at', $1)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [new Date().toISOString()],
  );
}
