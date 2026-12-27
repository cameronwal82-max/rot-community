import { readFile } from "node:fs/promises";
import path from "node:path";
import { THEATER_SITE } from "./constants";
import { sql } from "./db";
import { syncMovieExtras } from "./movieExtras";
import { KINO_RIVER_OAKS, parseKinoListings } from "./kinoListings";
import { parseAuditorium, parseDateLinks, parseMoviePage, parseNowPlaying, type ParsedMovie } from "./parse";
import { safeLetterboxd, safePoster } from "./safe";
import { enrichCatalog } from "./media";
import { ensureSeeded } from "./seed";
import {
  latestTuesdayNinePmChicago,
  msUntilNextTuesdayNinePm,
  nextTuesdayNinePmChicago,
  WEEKLY_REFRESH_LABEL,
} from "./schedule";
import { addMinutes, chicagoToday } from "./time";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

type Meta = { key: string; value: string };

let running: Promise<RefreshResult> | null = null;

export type RefreshResult = {
  ok: boolean;
  skipped?: boolean;
  movies: number;
  showings: number;
  newMovies: string[];
  newShowings: string[];
  error?: string;
  keptLastGood: boolean;
};

async function meta(key: string): Promise<string | null> {
  const rows = await sql<Meta>("select key, value from app_meta where key = $1", [key]);
  return rows[0]?.value ?? null;
}

async function setMeta(key: string, value: string): Promise<void> {
  await sql(
    `insert into app_meta (key, value) values ($1,$2)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, value],
  );
}

function theaterError(error: unknown): Error {
  if (error instanceof Error && (error.name === "AbortError" || /aborted/i.test(error.message))) {
    return new Error("Theater fetch timed out");
  }
  return error instanceof Error ? error : new Error("Theater fetch failed");
}

async function fetchHtml(url: string): Promise<string> {
  const fixtureDir = process.env.REFRESH_FIXTURE_DIR?.trim();
  if (fixtureDir) {
    const name = url.includes("/movies/RiverOaks/")
      ? "ticket.html"
      : url.includes("/movie/RiverOaks/")
        ? "movie.html"
        : url.includes("date=")
          ? "nowplaying.html"
          : "index.html";
    return readFile(path.join(fixtureDir, name), "utf8");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9",
      },
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow",
    });
    const text = await response.text();
    if (!response.ok || /request has been blocked/i.test(text)) {
      throw new Error(`Theater fetch failed (${response.status})`);
    }
    return text;
  } catch (error) {
    throw theaterError(error);
  } finally {
    clearTimeout(timer);
  }
}

function dateParam(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${m}/${d}/${y}`;
}

function upcomingDates(from: string, days: number): string[] {
  const [y, m, d] = from.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}

async function letterboxdMap(): Promise<Record<string, string>> {
  return JSON.parse(await readFile(path.join(process.cwd(), "data/letterboxd.json"), "utf8")) as Record<string, string>;
}

function mergeMovie(merged: Map<string, ParsedMovie>, movie: ParsedMovie) {
  const current = merged.get(movie.slug);
  if (!current) {
    merged.set(movie.slug, movie);
    return;
  }
  current.showings.push(...movie.showings);
  if (!current.posterUrl && movie.posterUrl) current.posterUrl = movie.posterUrl;
  if (!current.runtime && movie.runtime) current.runtime = movie.runtime;
  if (!current.rating && movie.rating) current.rating = movie.rating;
  if (movie.title.length > current.title.length) current.title = movie.title;
}

export async function refreshListings(options: { force?: boolean; weekly?: boolean } = {}): Promise<RefreshResult> {
  await ensureSeeded();
  if (running) return running;
  running = doRefresh(options).finally(() => {
    running = null;
  });
  return running;
}

export async function applyIngestedListings(
  movies: ParsedMovie[],
  options: { weekly?: boolean } = {},
): Promise<RefreshResult> {
  await ensureSeeded();
  if (running) return running;
  running = saveMerged(movies, {
    weekly: options.weekly,
    fetchDetails: false,
    dates: [...new Set(movies.flatMap((movie) => movie.showings.map((showing) => showing.date)))].sort(),
    pagesOk: 1,
    expectedPages: 1,
  }).finally(() => {
    running = null;
  });
  return running;
}

async function doRefresh(options: { force?: boolean; weekly?: boolean }): Promise<RefreshResult> {
  const last = await meta("last_refresh_ok");
  if (!options.force && !options.weekly && last && Date.now() - Date.parse(last) < 10 * 60_000) {
    const counts = await countsNow();
    return { ok: true, skipped: true, ...counts, newMovies: [], newShowings: [], keptLastGood: false };
  }

  try {
    const today = chicagoToday();
    const indexHtml = await fetchHtml(`${THEATER_SITE}/movies`);
    let dates = parseDateLinks(indexHtml).filter((d) => d >= today);
    if (dates.length === 0) dates = upcomingDates(today, 21);

    const merged = new Map<string, ParsedMovie>();
    let pagesOk = 0;
    const window = dates.slice(0, 90);
    for (const date of window) {
      const html = await fetchHtml(
        `${THEATER_SITE}/theater/nowplaying?locationKey=RiverOaks&date=${dateParam(date)}`,
      );
      const movies = parseNowPlaying(html, date);
      pagesOk += 1;
      for (const movie of movies) mergeMovie(merged, movie);
    }
    if (pagesOk === 0 || merged.size === 0) throw new Error("No showtimes parsed");
    return await saveMerged([...merged.values()], {
      weekly: options.weekly,
      fetchDetails: true,
      dates: window,
      pagesOk,
      expectedPages: window.length,
    });
  } catch (error) {
    if (process.env.REFRESH_FIXTURE_DIR?.trim()) return failRefresh(error);
    try {
      const movies = parseKinoListings(await fetchHtml(KINO_RIVER_OAKS));
      const dates = [...new Set(movies.flatMap((movie) => movie.showings.map((showing) => showing.date)))].sort();
      return await saveMerged(movies, {
        weekly: options.weekly,
        fetchDetails: false,
        dates,
        pagesOk: 1,
        expectedPages: 1,
      });
    } catch {
      return failRefresh(error);
    }
  }
}

async function saveMerged(
  movies: ParsedMovie[],
  options: { weekly?: boolean; fetchDetails: boolean; dates: string[]; pagesOk: number; expectedPages: number },
): Promise<RefreshResult> {
  try {
    const today = chicagoToday();
    const merged = new Map(movies.map((movie) => [movie.slug, movie]));
    if (merged.size === 0) throw new Error("No showtimes parsed");
    const before = await countsNow();

    const knownMovies = new Set((await sql<{ slug: string }>("select slug from movies")).map((r) => r.slug));
    const knownShowings = new Map(
      (await sql<{ id: string; auditorium: string | null; ticket_url: string | null }>(
        "select id, auditorium, ticket_url from showings",
      )).map((r) => [r.id, r]),
    );
    const verified = await letterboxdMap();
    const newMovies: string[] = [];
    const newShowings: string[] = [];

    for (const movie of merged.values()) {
      const needsDetails = !knownMovies.has(movie.slug) || !movie.runtime || !movie.posterUrl;
      if (options.fetchDetails && needsDetails && movie.link) {
        try {
          const page = parseMoviePage(await fetchHtml(movie.link), movie.slug);
          movie.title = page.title || movie.title;
          movie.runtime = movie.runtime ?? page.runtime ?? null;
          movie.rating = movie.rating ?? page.rating ?? null;
          movie.description = page.description ?? movie.description;
          movie.posterUrl = movie.posterUrl ?? page.posterUrl ?? null;
        } catch {
          // Keep whatever the listings page already provided.
        }
      }

      if (!knownMovies.has(movie.slug)) newMovies.push(movie.slug);
      await sql(
        `insert into movies (slug, title, link, runtime, rating, description, poster_url, letterboxd_url, baseline, first_seen_at, details_fetched_at, updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,false,now(),now(),now())
         on conflict (slug) do update set
           title = excluded.title,
           link = coalesce(excluded.link, movies.link),
           runtime = coalesce(excluded.runtime, movies.runtime),
           rating = coalesce(excluded.rating, movies.rating),
           description = coalesce(excluded.description, movies.description),
           poster_url = coalesce(excluded.poster_url, movies.poster_url),
           letterboxd_url = coalesce(movies.letterboxd_url, excluded.letterboxd_url),
           details_fetched_at = now(),
           updated_at = now()`,
        [
          movie.slug,
          movie.title,
          movie.link,
          movie.runtime,
          movie.rating,
          movie.description,
          safePoster(movie.posterUrl),
          safeLetterboxd(verified[movie.slug] ?? null),
        ],
      );

      for (const showing of movie.showings) {
        const prior = knownShowings.get(showing.id);
        let auditorium = showing.auditorium ?? prior?.auditorium ?? null;
        if (options.fetchDetails && !auditorium && showing.ticket) {
          try {
            auditorium = parseAuditorium(await fetchHtml(showing.ticket));
          } catch {
            auditorium = prior?.auditorium ?? null;
          }
        }
        const end = showing.end ?? (movie.runtime ? addMinutes(showing.start, movie.runtime) : null);
        if (!prior) newShowings.push(showing.id);
        await sql(
          `insert into showings (id, movie_slug, show_date, time_label, auditorium, sold_out, ticket_url, start_local, end_local, baseline, first_seen_at, active, updated_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,false,now(),true,now())
           on conflict (id) do update set
             movie_slug = excluded.movie_slug,
             show_date = excluded.show_date,
             time_label = excluded.time_label,
             auditorium = coalesce(excluded.auditorium, showings.auditorium),
             sold_out = excluded.sold_out,
             ticket_url = coalesce(excluded.ticket_url, showings.ticket_url),
             start_local = excluded.start_local,
             end_local = coalesce(excluded.end_local, showings.end_local),
             active = true,
             updated_at = now()`,
          [
            showing.id,
            movie.slug,
            showing.date,
            showing.time,
            auditorium,
            showing.soldOut,
            showing.ticket,
            showing.start,
            end,
          ],
        );
      }
    }

    const seenIds = [...merged.values()].flatMap((m) => m.showings.map((s) => s.id));
    const complete =
      options.pagesOk === options.expectedPages && seenIds.length >= Math.max(1, Math.floor(before.showings * 0.7));
    if (complete && seenIds.length && options.dates.length) {
      await sql(
        `update showings set active = false, updated_at = now()
         where show_date >= $1 and show_date = any($3::date[]) and active = true and not (id = any($2::text[]))`,
        [today, seenIds, options.dates],
      );
    }

    await syncMovieExtras();
    await setMeta("last_refresh_ok", new Date().toISOString());
    await setMeta("last_refresh_error", "");
    await setMeta("last_refresh_attempt", new Date().toISOString());
    await setMeta("last_new_movies", JSON.stringify(newMovies));
    await setMeta("last_new_showings", JSON.stringify(newShowings.slice(0, 50)));
    if (options.weekly) await setMeta("last_weekly_slot", latestTuesdayNinePmChicago().slot);
    if (options.fetchDetails) await enrichCatalog(Boolean(options.weekly)).catch(() => undefined);
    const counts = await countsNow();
    return { ok: true, ...counts, newMovies, newShowings, keptLastGood: false };
  } catch (error) {
    return failRefresh(error);
  }
}

async function failRefresh(error: unknown): Promise<RefreshResult> {
  const message = error instanceof Error ? error.message : "Refresh failed";
  await setMeta("last_refresh_error", message);
  await setMeta("last_refresh_attempt", new Date().toISOString());
  const counts = await countsNow();
  return { ok: false, ...counts, newMovies: [], newShowings: [], error: message, keptLastGood: true };
}

async function countsNow(): Promise<{ movies: number; showings: number }> {
  const movies = await sql<{ n: string }>("select count(*)::text as n from movies");
  const showings = await sql<{ n: string }>("select count(*)::text as n from showings where active = true");
  return { movies: Number(movies[0]?.n ?? 0), showings: Number(showings[0]?.n ?? 0) };
}

export async function refreshStatus() {
  await ensureSeeded();
  return {
    lastOk: await meta("last_refresh_ok"),
    lastError: (await meta("last_refresh_error")) || null,
    lastAttempt: await meta("last_refresh_attempt"),
    weeklySchedule: WEEKLY_REFRESH_LABEL,
    lastWeeklySlot: await meta("last_weekly_slot"),
    nextWeeklyRefresh: nextTuesdayNinePmChicago().toISOString(),
    ingestConfigured: Boolean(process.env.LISTINGS_INGEST_SECRET?.trim()),
    ...(await countsNow()),
  };
}

export async function weeklyRefreshDue(): Promise<boolean> {
  const due = latestTuesdayNinePmChicago();
  if (due.at.getTime() > Date.now()) return false;
  const done = await meta("last_weekly_slot");
  return done !== due.slot;
}

export async function maybeRefresh(): Promise<void> {
  const attempt = await meta("last_refresh_attempt");
  const recentFail = attempt && Date.now() - Date.parse(attempt) < 10 * 60_000;
  if (recentFail) return;
  if (await weeklyRefreshDue()) {
    void refreshListings({ force: true, weekly: true });
  }
}

export function startWeeklyRefresh(): void {
  const globalState = globalThis as unknown as { rotWeeklyRefresh?: boolean };
  if (globalState.rotWeeklyRefresh) return;
  globalState.rotWeeklyRefresh = true;
  const tick = () => {
    void maybeRefresh().finally(() => {
      setTimeout(tick, Math.min(msUntilNextTuesdayNinePm(), 15 * 60_000));
    });
  };
  tick();
}
