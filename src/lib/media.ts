import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "./db";
import {
  filmTitle,
  titlesMatch,
  trailerLooksOfficial,
  trailerMatches,
  youtubeId,
  youtubeSearchUrl,
  youtubeWatchUrl,
  yearsIn,
} from "./mediaMatch";
import { safeLetterboxd } from "./safe";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

type MovieMedia = {
  slug: string;
  title: string;
  link: string | null;
  letterboxd_url: string | null;
  release_year: number | null;
  trailer_url: string | null;
  trailer_title: string | null;
  trailer_search_url: string | null;
  rt_score: number | null;
  rt_url: string | null;
  lb_score: number | null;
  lb_url: string | null;
  trailer_checked_at: string | null;
  rt_checked_at: string | null;
  lb_checked_at: string | null;
};

let enriching: Promise<void> | null = null;

export async function prepareCatalogMedia(): Promise<void> {
  await fillSearchLinks();
  await applyTheaterTrailers();
}

export async function enrichMovieBySlug(slug: string): Promise<void> {
  const rows = await sql<MovieMedia>(
    `select slug, title, link, letterboxd_url, release_year, trailer_url, trailer_title, trailer_search_url,
            rt_score, rt_url, lb_score, lb_url,
            trailer_checked_at::text, rt_checked_at::text, lb_checked_at::text
     from movies where slug = $1`,
    [slug],
  );
  if (rows[0]) await enrichMovie(rows[0], true);
}

export function maybeEnrichMedia(): void {
  if (process.env.REFRESH_FIXTURE_DIR?.trim()) return;
  enriching ??= enrichCatalog(false).finally(() => {
    enriching = null;
  });
  void enriching;
}

export async function enrichCatalog(force: boolean): Promise<void> {
  const movies = await sql<MovieMedia>(
    `select slug, title, link, letterboxd_url, release_year, trailer_url, trailer_title, trailer_search_url,
            rt_score, rt_url, lb_score, lb_url,
            trailer_checked_at::text, rt_checked_at::text, lb_checked_at::text
     from movies
     where slug in (select movie_slug from showings where active = true)`,
  );
  const staleBefore = Date.now() - 6 * 24 * 60 * 60_000;
  const due = movies.filter((movie) => {
    if (force) return true;
    return !movie.trailer_checked_at || !movie.rt_checked_at || !movie.lb_checked_at;
  }).filter((movie) => {
    if (!force) return true;
    const checked = [movie.trailer_checked_at, movie.rt_checked_at, movie.lb_checked_at]
      .map((value) => (value ? Date.parse(value) : 0))
      .filter((value) => value > 0);
    return checked.length === 0 || Math.min(...checked) < staleBefore || true;
  });
  for (const movie of due) {
    try {
      await enrichMovie(movie, force);
    } catch {
      // Keep the previous trailer and scores when a source fails.
    }
  }
}

async function enrichMovie(movie: MovieMedia, force: boolean): Promise<void> {
  const letterboxd = await resolveLetterboxd(movie);
  const year = letterboxd.year ?? movie.release_year ?? yearsIn(movie.title)[0] ?? null;
  const trailerDue = force || !movie.trailer_checked_at;
  const rtDue = force || !movie.rt_checked_at;
  const lbDue = force || !movie.lb_checked_at;

  let trailerUrl = movie.trailer_url;
  let trailerTitle = movie.trailer_title;
  let trailerSearch = movie.trailer_search_url ?? youtubeSearchUrl(movie.title, year);
  let trailerChecked = false;
  if (trailerDue) {
    try {
      const found = await findTrailer(movie, year);
      trailerUrl = found.url;
      trailerTitle = found.title;
      trailerSearch = found.searchUrl;
      trailerChecked = true;
    } catch {
      trailerChecked = false;
    }
  }

  let rtScore = movie.rt_score;
  let rtUrl = movie.rt_url;
  let rtChecked = false;
  if (rtDue) {
    try {
      const found = await findRottenTomatoes(movie.title, year);
      if (found) {
        rtScore = found.score;
        rtUrl = found.url;
      } else if (movie.rt_score == null) {
        rtScore = null;
        rtUrl = foundUrlOrSearch(movie.title);
      }
      rtChecked = true;
    } catch {
      rtChecked = false;
    }
  }

  let lbScore = movie.lb_score;
  let lbUrl = movie.lb_url ?? letterboxd.url;
  let lbChecked = false;
  if (lbDue) {
    try {
      if (letterboxd.url) {
        const found = await readLetterboxdScore(letterboxd.url, movie.title, year);
        if (found.matched) {
          lbScore = found.score;
          lbUrl = letterboxd.url;
          lbChecked = true;
        }
      } else if (movie.lb_score == null) {
        lbChecked = true;
      }
    } catch {
      lbChecked = false;
    }
  }

  await sql(
    `update movies set
       release_year = coalesce($2, release_year),
       letterboxd_url = coalesce(letterboxd_url, $3),
       trailer_url = case when $4 then $5 else trailer_url end,
       trailer_title = case when $4 then $6 else trailer_title end,
       trailer_search_url = case when $4 then $7 else trailer_search_url end,
       trailer_checked_at = case when $4 then now() else trailer_checked_at end,
       rt_score = case when $8 then $9 else rt_score end,
       rt_url = case when $8 then $10 else rt_url end,
       rt_checked_at = case when $8 then now() else rt_checked_at end,
       lb_score = case when $11 then $12 else lb_score end,
       lb_url = case when $11 then $13 else lb_url end,
       lb_checked_at = case when $11 then now() else lb_checked_at end,
       updated_at = now()
     where slug = $1`,
    [
      movie.slug,
      year,
      letterboxd.url,
      trailerChecked,
      trailerUrl,
      trailerTitle,
      trailerSearch,
      rtChecked,
      rtScore,
      rtUrl,
      lbChecked,
      lbScore,
      lbUrl,
    ],
  );
}

function foundUrlOrSearch(title: string): string {
  return `https://www.rottentomatoes.com/search?search=${encodeURIComponent(filmTitle(title))}`;
}

async function resolveLetterboxd(movie: MovieMedia): Promise<{ url: string | null; year: number | null }> {
  const existing = safeLetterboxd(movie.letterboxd_url);
  if (existing) {
    const page = await readLetterboxdPage(existing);
    if (page && titlesMatch(movie.title, page.title)) return { url: existing, year: page.year };
  }
  const slug = filmTitle(movie.title)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) return { url: null, year: null };
  const candidates = [`https://letterboxd.com/film/${slug}/`];
  const yearHint = movie.release_year ?? yearsIn(movie.title)[0] ?? null;
  if (yearHint) candidates.push(`https://letterboxd.com/film/${slug}-${yearHint}/`);
  const matches: { url: string; year: number | null }[] = [];
  for (const url of candidates) {
    const page = await readLetterboxdPage(url).catch(() => null);
    if (!page || !titlesMatch(movie.title, page.title)) continue;
    if (yearHint && page.year && page.year !== yearHint) continue;
    matches.push({ url, year: page.year });
  }
  if (matches.length === 1) return matches[0];
  if (yearHint) {
    const exact = matches.filter((match) => match.year === yearHint);
    if (exact.length === 1) return exact[0];
  }
  return { url: null, year: yearHint };
}

async function readLetterboxdPage(url: string): Promise<{ title: string; year: number | null; score: number | null } | null> {
  const html = await fetchText(url);
  if (!html || /just a moment/i.test(html)) return null;
  const titleTag = html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "";
  const title = decode(titleTag).replace(/^\u200e/, "").split(" directed by ")[0]?.replace(/\s*[•|].*$/, "").trim() ?? "";
  const year = yearsIn(title)[0] ?? null;
  const rating = html.match(/twitter:data2" content="([0-9.]+) out of 5"/i)?.[1];
  const score = rating ? Number(rating) : null;
  return { title: title.replace(/\(\d{4}\)/, "").trim(), year, score: Number.isFinite(score) ? score : null };
}

async function readLetterboxdScore(
  url: string,
  movieTitle: string,
  year: number | null,
): Promise<{ matched: boolean; score: number | null }> {
  const page = await readLetterboxdPage(url);
  if (!page || !titlesMatch(movieTitle, page.title)) return { matched: false, score: null };
  if (year && page.year && page.year !== year) return { matched: false, score: null };
  return { matched: true, score: page.score };
}

async function findRottenTomatoes(
  title: string,
  year: number | null,
): Promise<{ score: number | null; url: string } | null> {
  const html = await fetchText(`https://www.rottentomatoes.com/search?search=${encodeURIComponent(filmTitle(title))}`);
  if (!html) throw new Error("Rotten Tomatoes search failed");
  const rows = [...html.matchAll(/<search-page-media-row\b([^>]*)>([\s\S]*?)<\/search-page-media-row>/gi)];
  const matches: { title: string; year: number | null; score: number | null; url: string }[] = [];
  for (const row of rows) {
    const attrs = row[1];
    const body = row[2];
    const name = decode(body.match(/data-qa="info-name"[^>]*>\s*([^<]+)/i)?.[1] ?? "").trim();
    const rawHref = body.match(/href="((?:https:\/\/www\.rottentomatoes\.com)?\/m\/[^"]+)"/i)?.[1] ?? "";
    const href = rawHref.startsWith("http") ? rawHref : rawHref ? `https://www.rottentomatoes.com${rawHref}` : "";
    const release = attrs.match(/release-year="(\d{4})"/i)?.[1];
    const scoreText = attrs.match(/tomatometer-score="(\d{1,3})"/i)?.[1];
    if (!name || !href || !titlesMatch(title, name)) continue;
    const releaseYear = release ? Number(release) : null;
    if (year && releaseYear && releaseYear !== year) continue;
    matches.push({
      title: name,
      year: releaseYear,
      score: scoreText ? Number(scoreText) : null,
      url: href,
    });
  }
  const chosen = pickYearMatch(matches, year);
  if (!chosen) return null;
  return { score: chosen.score, url: chosen.url };
}

function pickYearMatch<T extends { year: number | null }>(matches: T[], year: number | null): T | null {
  if (matches.length === 0) return null;
  if (year) {
    const exact = matches.filter((match) => match.year === year);
    return exact.length === 1 ? exact[0] : exact[0] ?? null;
  }
  const years = new Set(matches.map((match) => match.year).filter((value) => value != null));
  if (matches.length === 1 || years.size <= 1) return matches[0];
  return null;
}

async function fillSearchLinks(): Promise<void> {
  const movies = await sql<{ slug: string; title: string; release_year: number | null }>(
    "select slug, title, release_year from movies where trailer_search_url is null",
  );
  for (const movie of movies) {
    await sql("update movies set trailer_search_url = $2 where slug = $1 and trailer_search_url is null", [
      movie.slug,
      youtubeSearchUrl(movie.title, movie.release_year),
    ]);
  }
}

async function applyTheaterTrailers(): Promise<void> {
  const known = await theaterTrailerMap();
  const movies = await sql<{ slug: string; title: string; release_year: number | null; trailer_url: string | null }>(
    "select slug, title, release_year, trailer_url from movies where trailer_url is null",
  );
  const pending = movies.filter((movie) => known[movie.slug]);
  for (let index = 0; index < pending.length; index += 8) {
    await Promise.all(pending.slice(index, index + 8).map((movie) => applyOneTheaterTrailer(movie, known[movie.slug])));
  }
}

async function applyOneTheaterTrailer(
  movie: { slug: string; title: string; release_year: number | null },
  videoId: string,
): Promise<void> {
  const searchUrl = youtubeSearchUrl(movie.title, movie.release_year);
  try {
    const meta = await youtubeMeta(videoId);
    if (!meta || !theaterTrailerOk(movie.title, movie.release_year, meta.title)) {
      await sql(
        `update movies set trailer_search_url = coalesce(trailer_search_url, $2), trailer_checked_at = now()
         where slug = $1 and trailer_url is null`,
        [movie.slug, searchUrl],
      );
      return;
    }
    await sql(
      `update movies set trailer_url = $2, trailer_title = $3, trailer_search_url = $4, trailer_checked_at = now(), updated_at = now()
       where slug = $1 and trailer_url is null`,
      [movie.slug, youtubeWatchUrl(videoId), meta.title, searchUrl],
    );
  } catch {
    await sql("update movies set trailer_search_url = coalesce(trailer_search_url, $2) where slug = $1", [movie.slug, searchUrl]);
  }
}

function theaterTrailerOk(movieTitle: string, year: number | null, videoTitle: string): boolean {
  if (year != null && yearsIn(videoTitle).length > 0 && !yearsIn(videoTitle).includes(year)) return false;
  const movie = filmTitle(movieTitle).toLowerCase();
  const video = videoTitle.toLowerCase();
  const words = movie.split(/[^a-z0-9]+/).filter((word) => word.length > 3);
  return words.some((word) => video.includes(word)) || trailerMatches(movieTitle, year, videoTitle);
}

async function theaterTrailerMap(): Promise<Record<string, string>> {
  const rows = JSON.parse(await readFile(path.join(process.cwd(), "data/theater-trailers.json"), "utf8")) as {
    slug: string;
    video_id: string;
  }[];
  return Object.fromEntries(rows.map((row) => [row.slug, row.video_id]));
}

async function findTrailer(
  movie: MovieMedia,
  year: number | null,
): Promise<{ url: string | null; title: string | null; searchUrl: string }> {
  const searchUrl = youtubeSearchUrl(movie.title, year);
  const known = (await theaterTrailerMap())[movie.slug];
  if (known) {
    const meta = await youtubeMeta(known);
    if (meta && theaterTrailerOk(movie.title, year, meta.title)) {
      return { url: youtubeWatchUrl(known), title: meta.title, searchUrl };
    }
  }
  const pageIds: string[] = [];
  if (movie.link) {
    const html = await fetchText(movie.link).catch(() => "");
    for (const match of html.matchAll(/https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/gi)) {
      if (!pageIds.includes(match[1])) pageIds.push(match[1]);
    }
  }
  const searchHtml = await fetchText(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${filmTitle(movie.title)} ${year ?? ""} official trailer`)}`,
  );
  const searched = [...searchHtml.matchAll(/"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"\}\]/g)].map(
    (match) => ({ id: match[1], title: decode(match[2]) }),
  );
  const ordered = [
    ...pageIds.map((id) => ({ id, title: "" })),
    ...searched,
  ];
  const verified: { id: string; title: string; official: boolean; fromPage: boolean }[] = [];
  const seen = new Set<string>();
  for (const candidate of ordered.slice(0, 8)) {
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    const meta = await youtubeMeta(candidate.id);
    if (!meta) continue;
    if (!trailerMatches(movie.title, year, meta.title)) continue;
    verified.push({
      id: candidate.id,
      title: meta.title,
      official: trailerLooksOfficial(meta.title, meta.author),
      fromPage: pageIds.includes(candidate.id),
    });
  }
  verified.sort((a, b) => Number(b.fromPage) - Number(a.fromPage) || Number(b.official) - Number(a.official));
  const best = verified[0];
  if (!best) return { url: null, title: null, searchUrl };
  return { url: youtubeWatchUrl(best.id), title: best.title, searchUrl };
}

async function youtubeMeta(id: string): Promise<{ title: string; author: string } | null> {
  if (!youtubeId(youtubeWatchUrl(id))) return null;
  const text = await fetchText(`https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeWatchUrl(id))}&format=json`);
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { title?: string; author_name?: string };
    if (!data.title) return null;
    return { title: data.title, author: data.author_name ?? "" };
  } catch {
    return null;
  }
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/json", "accept-language": "en-US,en;q=0.9" },
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow",
    });
    if (!response.ok) throw new Error(`fetch ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function decode(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lrm;/g, "")
    .replace(/&bull;/g, "•");
}
