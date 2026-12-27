import * as cheerio from "cheerio";
import { THEATER_SITE } from "./constants.ts";
import { safePoster, safeTicket } from "./safe.ts";
import { addMinutes, parseClock } from "./time.ts";
import { showingId } from "./ids.ts";

export type ParsedShowing = {
  id: string;
  date: string;
  time: string;
  auditorium: string | null;
  soldOut: boolean;
  ticket: string | null;
  start: string;
  end: string | null;
};

export type ParsedMovie = {
  slug: string;
  title: string;
  link: string | null;
  runtime: number | null;
  rating: string | null;
  description: string | null;
  posterUrl: string | null;
  trailerIds: string[];
  showings: ParsedShowing[];
};

const TIME_RE = /\b(\d{1,2}:\d{2}\s*[AP]M)\b/i;

function absUrl(href: string | undefined): string | null {
  if (!href) return null;
  try {
    return new URL(href, THEATER_SITE).toString();
  } catch {
    return null;
  }
}

function slugFromHref(href: string): string | null {
  const movie = href.match(/\/movie\/(?:RiverOaks\/)?([^/?#]+)/i);
  if (movie) return decodeURIComponent(movie[1]);
  const ticket = href.match(/\/movies\/RiverOaks\/([^/?#]+)\//i);
  if (ticket) return decodeURIComponent(ticket[1]);
  return null;
}

function runtimeFrom(text: string): number | null {
  const match = text.match(/(\d+)\s*min/i);
  return match ? Number(match[1]) : null;
}

function ratingFrom(text: string): string | null {
  const match = text.match(/\b(G|PG-13|PG13|PG|R|NC-17|NR)\b/);
  return match ? match[1].replace("PG13", "PG-13") : null;
}

function addListedDate(dates: Set<string>, raw: string) {
  let value = raw.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    // Keep the raw value when it is not encoded.
  }
  const us = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const month = Number(us[1]);
    const day = Number(us[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      dates.add(`${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`);
    }
    return;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) dates.add(value);
}

export function parseDateLinks(html: string): string[] {
  const dates = new Set<string>();
  const linkRe = /[?&]date=([^"'&\s]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html))) addListedDate(dates, match[1]);
  const dataRe = /data-date\s*=\s*["']([^"']+)["']/gi;
  while ((match = dataRe.exec(html))) addListedDate(dates, match[1]);
  return [...dates].sort();
}

export function endOfUpcomingMonth(today: string): string {
  const [year, month] = today.split("-").map(Number);
  return new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
}

export function datesThrough(from: string, to: string): string[] {
  const dates: string[] = [];
  const [year, month, day] = from.split("-").map(Number);
  const cursor = new Date(Date.UTC(year, month - 1, day));
  while (cursor.toISOString().slice(0, 10) <= to) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

export function listingDates(html: string, today: string): string[] {
  const listed = parseDateLinks(html).filter((date) => date >= today);
  const end = endOfUpcomingMonth(today);
  if (listed.length === 0 || listed[listed.length - 1] < end) {
    return [...new Set([...listed, ...datesThrough(today, end)])].sort();
  }
  return listed;
}

export function parseAuditorium(html: string): string | null {
  const $ = cheerio.load(html);
  const node = $(".movieInfoBanner__col--auditorium").first();
  const text = (node.text() || "").replace(/\s+/g, " ").trim();
  const fromClass = text.match(/\b([123])\b/);
  if (fromClass) return fromClass[1];
  const banner = $(".movieInfoBanner").text().replace(/\s+/g, " ");
  const labeled = banner.match(/auditorium\s*([123])/i) || html.match(/movieInfoBanner__col--auditorium[^>]*>\s*([123])/i);
  return labeled ? labeled[1] : null;
}

export function parseNowPlaying(html: string, date: string): ParsedMovie[] {
  if (/request has been blocked/i.test(html) || html.length < 200) {
    throw new Error("Theater listings page was blocked or empty");
  }
  const $ = cheerio.load(html);
  const movies = new Map<string, ParsedMovie>();

  const blocks = $("article, .movie, .feature, .nowPlaying__movie, .movieList__item, li, section").toArray();
  const candidates = blocks.length ? blocks : [$("body").get(0)].filter(Boolean);

  for (const el of candidates) {
    const root = $(el);
    const ticketLinks = root.find('a[href*="/movies/RiverOaks/"], a[href*="/movies/riveroaks/"]').toArray();
    const movieLink = root.find('a[href*="/movie/"]').first().attr("href") || ticketLinks[0] && $(ticketLinks[0]).attr("href");
    const href = absUrl(movieLink || undefined);
    const slug = href ? slugFromHref(href) : null;
    if (!slug) continue;
    const title =
      root.find("h2, h3, .movie__title, .feature__title").first().text().replace(/\s+/g, " ").trim() ||
      slug.replace(/-/g, " ");
    const text = root.text().replace(/\s+/g, " ");
    const poster = safePoster(absUrl(root.find("img").first().attr("src") || root.find("img").first().attr("data-src") || undefined));
    const existing = movies.get(slug) ?? {
      slug,
      title,
      link: `${THEATER_SITE}/movie/RiverOaks/${slug}`,
      runtime: runtimeFrom(text),
      rating: ratingFrom(text),
      description: null,
      posterUrl: poster,
      trailerIds: [],
      showings: [],
    };
    if (title.length > existing.title.length) existing.title = title;
    if (!existing.posterUrl && poster) existing.posterUrl = poster;
    if (!existing.runtime) existing.runtime = runtimeFrom(text);
    if (!existing.rating) existing.rating = ratingFrom(text);

    const anchors = ticketLinks.length ? ticketLinks : root.find("a").toArray();
    for (const anchor of anchors) {
      const a = $(anchor);
      const label = a.text().replace(/\s+/g, " ").trim();
      const timeMatch = label.match(TIME_RE) || a.attr("aria-label")?.match(TIME_RE);
      if (!timeMatch) continue;
      const time = timeMatch[1].replace(/\s+/g, " ").toUpperCase().replace("AM", " AM").replace("PM", " PM").replace(/\s+/g, " ");
      const normalized = time.replace(/(\d)(AM|PM)/, "$1 $2");
      const ticket = safeTicket(absUrl(a.attr("href") || undefined));
      const soldOut = /sold\s*out/i.test(label) || /sold\s*out/i.test(a.parent().text());
      const start = parseClock(date, normalized);
      const id = showingId({ ticket, slug, date, time: normalized });
      if (!existing.showings.some((s) => s.id === id || (s.date === date && s.time === normalized))) {
        existing.showings.push({
          id,
          date,
          time: normalized,
          auditorium: null,
          soldOut,
          ticket,
          start,
          end: existing.runtime ? addMinutes(start, existing.runtime) : null,
        });
      }
    }
    if (existing.showings.length) movies.set(slug, existing);
  }

  if (movies.size === 0) {
    // Fallback: pair ticket links anywhere on the page with nearby times.
    $('a[href*="/movies/RiverOaks/"]').each((_, anchor) => {
      const a = $(anchor);
      const href = absUrl(a.attr("href") || undefined);
      const ticket = safeTicket(href);
      const slug = href ? slugFromHref(href) : null;
      const label = a.text().replace(/\s+/g, " ").trim();
      const timeMatch = label.match(TIME_RE);
      if (!slug || !timeMatch) return;
      const time = timeMatch[1].replace(/\s+/g, " ").toUpperCase();
      const normalized = time.replace(/(\d)(AM|PM)/, "$1 $2");
      const start = parseClock(date, normalized);
      const movie = movies.get(slug) ?? {
        slug,
        title: slug.replace(/-/g, " "),
        link: `${THEATER_SITE}/movie/RiverOaks/${slug}`,
        runtime: null,
        rating: null,
        description: null,
        posterUrl: null,
        trailerIds: [],
        showings: [],
      };
      const id = showingId({ ticket, slug, date, time: normalized });
      if (!movie.showings.some((s) => s.id === id)) {
        movie.showings.push({
          id,
          date,
          time: normalized,
          auditorium: null,
          soldOut: /sold\s*out/i.test(label),
          ticket,
          start,
          end: null,
        });
      }
      movies.set(slug, movie);
    });
  }

  return [...movies.values()];
}

export function parseMoviePage(html: string, slug: string): Partial<ParsedMovie> {
  const $ = cheerio.load(html);
  const title = $("h1").first().text().replace(/\s+/g, " ").trim() || null;
  const text = $("body").text().replace(/\s+/g, " ");
  const description =
    $("h1").first().parent().find("p").first().text().replace(/\s+/g, " ").trim() ||
    $(".movie__description, .synopsis, .feature__synopsis").first().text().replace(/\s+/g, " ").trim() ||
    null;
  const poster =
    safePoster(absUrl($('meta[property="og:image"]').attr("content") || undefined)) ||
    safePoster(absUrl($("img").first().attr("src") || undefined));
  const trailerIds = [...html.matchAll(/https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/gi)]
    .map((match) => match[1])
    .filter((id, index, all) => all.indexOf(id) === index);
  return {
    slug,
    title: title ?? undefined,
    runtime: runtimeFrom(text),
    rating: ratingFrom(text),
    description,
    posterUrl: poster,
    trailerIds,
    link: `${THEATER_SITE}/movie/RiverOaks/${slug}`,
  };
}
