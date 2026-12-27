import { sql } from "./db";
import { ensureSeeded } from "./seed";
import { maybeEnrichMedia, prepareCatalogMedia } from "./media";
import { youtubeSearchUrl } from "./mediaMatch";
import { listMovieUnlocks, listTagSuggestions, syncMovieExtras } from "./movieExtras";
import { maybeRefresh } from "./refresh";
import { chicagoToday } from "./time";

export type MovieRow = {
  slug: string;
  title: string;
  link: string | null;
  runtime: number | null;
  rating: string | null;
  description: string | null;
  poster_url: string | null;
  letterboxd_url: string | null;
  release_year: number | null;
  trailer_url: string | null;
  trailer_title: string | null;
  trailer_search_url: string | null;
  rt_score: number | null;
  rt_url: string | null;
  lb_score: number | null;
  lb_url: string | null;
  baseline: boolean;
  first_seen_at: string;
};

export type ShowingRow = {
  id: string;
  movie_slug: string;
  show_date: string;
  time_label: string;
  auditorium: string | null;
  sold_out: boolean;
  ticket_url: string | null;
  start_local: string;
  end_local: string | null;
  baseline: boolean;
  first_seen_at: string;
};

export async function loadCatalog() {
  await ensureSeeded();
  void maybeRefresh();
  await prepareCatalogMedia();
  maybeEnrichMedia();
  await syncMovieExtras().catch(() => undefined);
  const movies = await sql<MovieRow>(
    `select slug, title, link, runtime, rating, description, poster_url, letterboxd_url,
            release_year, trailer_url, trailer_title, trailer_search_url,
            rt_score, rt_url, lb_score, lb_url, baseline, first_seen_at::text
     from movies order by title`,
  );
  const showings = await sql<ShowingRow>(
    `select id, movie_slug, show_date::text, time_label, auditorium, sold_out, ticket_url, start_local, end_local, baseline, first_seen_at::text
     from showings where active = true and show_date >= $1
     order by show_date, start_local`,
    [chicagoToday()],
  );
  const today = chicagoToday();
  const recent = Date.now() - 14 * 24 * 60 * 60_000;
  return {
    today,
    movies: movies.map((movie) => {
      const movieShowings = showings
        .filter((s) => s.movie_slug === movie.slug)
        .map((s) => ({ ...s, show_date: String(s.show_date).slice(0, 10) }))
        .sort((a, b) => {
          if (a.start_local !== b.start_local) return a.start_local.localeCompare(b.start_local);
          return Number(a.auditorium === "1" ? 0 : 1) - Number(b.auditorium === "1" ? 0 : 1);
        });
      const isNew = !movie.baseline && Date.parse(movie.first_seen_at) >= recent;
      return {
        ...movie,
        trailer_search_url: movie.trailer_search_url || youtubeSearchUrl(movie.title, movie.release_year),
        isNew,
        showings: movieShowings,
      };
    }).filter((movie) => movie.showings.length > 0),
    showings,
    tagSuggestions: await listTagSuggestions().catch(() => []),
    movieUnlocks: await listMovieUnlocks().catch(() => []),
  };
}
