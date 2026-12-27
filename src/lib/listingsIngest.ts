import { THEATER_SITE } from "./constants.ts";
import { showingId } from "./ids.ts";
import type { ParsedMovie, ParsedShowing } from "./parse.ts";
import { safePoster, safeTicket } from "./safe.ts";
import { chicagoToday } from "./time.ts";

const SLUG = /^[A-Za-z0-9._-]{2,160}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{1,2}:\d{2}\s*[AP]M$/i;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/\s+/g, " ").trim();
  if (!clean || clean.length > max || /[\u0000-\u001f]/.test(clean)) return null;
  return clean;
}

function optionalText(value: unknown, max: number): string | null {
  if (value == null || value === "") return null;
  return text(value, max);
}

function shiftDate(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function readShowing(value: unknown, slug: string, minDate: string, maxDate: string): ParsedShowing {
  if (!value || typeof value !== "object") throw new Error("Each showing needs a date and time");
  const row = value as Record<string, unknown>;
  const date = text(row.date, 10);
  const time = text(row.time, 16);
  if (!date || !DATE.test(date) || date < minDate || date > maxDate) throw new Error("Showing date is outside the listing window");
  if (!time || !TIME.test(time)) throw new Error("Showing time is invalid");
  const ticket = row.ticket == null || row.ticket === "" ? null : safeTicket(row.ticket);
  if (row.ticket && !ticket) throw new Error("Ticket links must stay on the River Oaks site");
  const start = text(row.start, 40);
  if (!start) throw new Error("Showing start is missing");
  const auditorium = optionalText(row.auditorium, 8);
  if (auditorium && !/^[123]$/.test(auditorium)) throw new Error("Auditorium must be 1, 2, or 3");
  const end = optionalText(row.end, 40);
  return {
    id: showingId({ ticket, slug, date, time }),
    date,
    time: time.toUpperCase().replace(/\s+/g, " "),
    auditorium,
    soldOut: Boolean(row.soldOut),
    ticket,
    start,
    end,
  };
}

export function readIngestMovies(body: unknown): ParsedMovie[] {
  if (!body || typeof body !== "object") throw new Error("Send the River Oaks listings");
  const movies = (body as { movies?: unknown }).movies;
  if (!Array.isArray(movies) || movies.length < 1 || movies.length > 200) {
    throw new Error("Send between 1 and 200 River Oaks movies");
  }
  const today = chicagoToday();
  const minDate = shiftDate(today, -1);
  const maxDate = shiftDate(today, 180);
  const out: ParsedMovie[] = [];
  let showingCount = 0;
  const seen = new Set<string>();
  for (const item of movies) {
    if (!item || typeof item !== "object") throw new Error("Each movie needs a River Oaks slug");
    const row = item as Record<string, unknown>;
    const slug = text(row.slug, 160);
    const title = text(row.title, 200);
    if (!slug || !SLUG.test(slug) || !title) throw new Error("Each movie needs a River Oaks slug and title");
    if (seen.has(slug)) throw new Error("Duplicate movie slug");
    seen.add(slug);
    const link = row.link == null || row.link === "" ? `${THEATER_SITE}/movie/RiverOaks/${slug}` : safeTicket(row.link) ?? (typeof row.link === "string" && row.link.startsWith(`${THEATER_SITE}/movie/`) ? row.link : null);
    if (row.link && !link) throw new Error("Movie links must stay on the River Oaks site");
    const showingsRaw = Array.isArray(row.showings) ? row.showings : [];
    if (showingsRaw.length > 400) throw new Error("Too many showtimes for one movie");
    const showings = showingsRaw.map((showing) => readShowing(showing, slug, minDate, maxDate));
    showingCount += showings.length;
    if (showingCount > 4000) throw new Error("Too many showtimes");
    const runtime = row.runtime == null || row.runtime === "" ? null : Number(row.runtime);
    if (runtime != null && (!Number.isInteger(runtime) || runtime < 1 || runtime > 600)) throw new Error("Runtime is invalid");
    out.push({
      slug,
      title,
      link,
      runtime,
      rating: optionalText(row.rating, 12),
      description: optionalText(row.description, 2000),
      posterUrl: row.posterUrl ? safePoster(row.posterUrl) : null,
      trailerIds: [],
      showings,
    });
  }
  if (showingCount < 1) throw new Error("Send at least one showtime");
  return out;
}
