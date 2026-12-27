import * as cheerio from "cheerio";
import { THEATER_SITE } from "./constants.ts";
import { showingId } from "./ids.ts";
import type { ParsedMovie } from "./parse.ts";
import { safePoster, safeTicket } from "./safe.ts";
import { addMinutes, parseClock } from "./time.ts";

export const KINO_RIVER_OAKS = "https://kinocalendar.com/houston/theaters/river-oaks-theatre";

function slugFromTicket(href: string): string | null {
  const match = href.match(/\/movies\/RiverOaks\/([^/?#]+)\//i);
  return match ? decodeURIComponent(match[1]) : null;
}

function posterFrom(style: string | undefined, path: string | undefined): string | null {
  const fromStyle = style?.match(/url\(['"]?(https:[^'")]+)['"]?\)/i)?.[1];
  if (fromStyle) return safePoster(fromStyle);
  if (path?.startsWith("/")) return safePoster(`https://image.tmdb.org/t/p/w500${path}`);
  return null;
}

export function parseKinoListings(html: string): ParsedMovie[] {
  if (html.length < 200) throw new Error("Kino listings page was empty");
  const $ = cheerio.load(html);
  const movies = new Map<string, ParsedMovie>();

  $(".theater-date-section").each((_, section) => {
    const date = $(section).attr("data-date") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    $(section)
      .find(".theater-movie-col")
      .each((__, col) => {
        const root = $(col);
        const ticket = root.find('a[href*="/movies/RiverOaks/"]').first().attr("href") || "";
        const slug = slugFromTicket(ticket);
        if (!slug) return;
        const title = (root.attr("data-st-title") || root.find(".movie-tile-title a").first().text() || slug).replace(/\s+/g, " ").trim();
        const runtime = Number(root.attr("data-st-runtime") || "") || null;
        const description = root.attr("data-st-description") || null;
        const posterUrl = posterFrom(root.find(".movie-tile").attr("style"), root.attr("data-st-poster-path"));
        const existing = movies.get(slug) ?? {
          slug,
          title,
          link: `${THEATER_SITE}/movie/RiverOaks/${slug}`,
          runtime,
          rating: null,
          description,
          posterUrl,
          trailerIds: [],
          showings: [],
        };
        if (title.length > existing.title.length) existing.title = title;
        if (!existing.runtime && runtime) existing.runtime = runtime;
        if (!existing.description && description) existing.description = description;
        if (!existing.posterUrl && posterUrl) existing.posterUrl = posterUrl;

        root.find("a.showtime").each((___, anchor) => {
          const a = $(anchor);
          const href = a.attr("href") || "";
          const ticketUrl = safeTicket(href);
          const time = a.find(".showtime-line").text().replace(/\s+/g, " ").trim().toUpperCase().replace(/(\d)(AM|PM)/, "$1 $2");
          if (!/^\d{1,2}:\d{2}\s*[AP]M$/.test(time)) return;
          const start = parseClock(date, time);
          const id = showingId({ ticket: ticketUrl, slug, date, time });
          if (existing.showings.some((showing) => showing.id === id)) return;
          existing.showings.push({
            id,
            date,
            time,
            auditorium: null,
            soldOut: /sold\s*out/i.test(a.text()),
            ticket: ticketUrl,
            start,
            end: existing.runtime ? addMinutes(start, existing.runtime) : null,
          });
        });
        if (existing.showings.length) movies.set(slug, existing);
      });
  });

  const list = [...movies.values()];
  if (!list.some((movie) => movie.showings.length)) throw new Error("No Kino showtimes parsed");
  return list;
}
