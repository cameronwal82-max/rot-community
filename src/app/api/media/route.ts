import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { bad, json } from "@/lib/http";
import { enrichMovieBySlug } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (!/^[A-Za-z0-9|_.:-]{1,180}$/.test(slug)) return bad("Unknown movie");
  const found = await sql("select slug from movies where slug = $1", [slug]);
  if (!found.length) return bad("Unknown movie", 404);
  await enrichMovieBySlug(slug);
  const rows = await sql<{
    slug: string;
    trailer_url: string | null;
    trailer_title: string | null;
    trailer_search_url: string | null;
    rt_score: number | null;
    rt_url: string | null;
    lb_score: number | null;
    lb_url: string | null;
    letterboxd_url: string | null;
    release_year: number | null;
  }>(
    `select slug, trailer_url, trailer_title, trailer_search_url, rt_score, rt_url, lb_score, lb_url, letterboxd_url, release_year
     from movies where slug = $1`,
    [slug],
  );
  return json(rows[0] ?? {});
}
