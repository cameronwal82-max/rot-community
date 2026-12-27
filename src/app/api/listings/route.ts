import { safeEqual } from "@/lib/ids";
import { bad, clientKey, json, rateLimit } from "@/lib/http";
import { readIngestMovies } from "@/lib/listingsIngest";
import { parseKinoListings } from "@/lib/kinoListings";
import { parseNowPlaying, type ParsedMovie } from "@/lib/parse";
import { applyIngestedListings } from "@/lib/refresh";

export const dynamic = "force-dynamic";

function ingestSecret(): string {
  return process.env.LISTINGS_INGEST_SECRET?.trim() || "";
}

function bearer(request: Request): string {
  const header = request.headers.get("authorization") || "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

export async function POST(request: Request) {
  const secret = ingestSecret();
  if (!secret) return bad("Listing upload is not configured", 503);
  if (!rateLimit(`listings:${clientKey(request)}`, 6, 60 * 60_000)) return bad("Listing upload is cooling down", 429);
  const token = bearer(request);
  if (!token || !safeEqual(token, secret)) return bad("Listing upload requires the weekly check token", 401);
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 12_000_000) return bad("Listing upload is too large", 413);
  const body = await request.json().catch(() => null);
  try {
    const movies = typeof (body as { kinoHtml?: unknown } | null)?.kinoHtml === "string"
      ? parseKinoListings((body as { kinoHtml: string }).kinoHtml)
      : Array.isArray((body as { pages?: unknown } | null)?.pages)
        ? moviesFromPages((body as { pages: unknown }).pages)
        : readIngestMovies(body);
    const weekly = Boolean(body && typeof body === "object" && (body as { weekly?: unknown }).weekly);
    const result = await applyIngestedListings(movies, { weekly });
    return json(result, result.ok ? 200 : 409);
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Could not save listings");
  }
}

function moviesFromPages(pages: unknown): ParsedMovie[] {
  if (!Array.isArray(pages) || pages.length < 1 || pages.length > 90) {
    throw new Error("Send the River Oaks listing pages");
  }
  const merged = new Map<string, ParsedMovie>();
  for (const page of pages) {
    if (!page || typeof page !== "object") throw new Error("Each listing page needs a date");
    const row = page as { date?: unknown; html?: unknown };
    const date = typeof row.date === "string" ? row.date : "";
    const html = typeof row.html === "string" ? row.html : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Listing date is invalid");
    if (html.length < 200 || html.length > 1_500_000) throw new Error("Listing page is empty or too large");
    for (const movie of parseNowPlaying(html, date)) {
      const current = merged.get(movie.slug);
      if (!current) merged.set(movie.slug, movie);
      else {
        current.showings.push(...movie.showings);
        if (!current.posterUrl && movie.posterUrl) current.posterUrl = movie.posterUrl;
        if (!current.runtime && movie.runtime) current.runtime = movie.runtime;
        if (!current.rating && movie.rating) current.rating = movie.rating;
        if (movie.title.length > current.title.length) current.title = movie.title;
      }
    }
  }
  const movies = [...merged.values()];
  if (!movies.some((movie) => movie.showings.length)) throw new Error("No showtimes parsed");
  return movies;
}
