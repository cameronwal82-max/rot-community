import { googleCalendarUrl, icsFile, outlookCalendarUrl, outlookOfficeUrl, type CalendarShowing } from "@/lib/calendar";
import { sql } from "@/lib/db";
import { displayTitle } from "@/lib/format";
import { bad, json } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";
import { addMinutes } from "@/lib/time";

export const dynamic = "force-dynamic";

async function loadShowing(id: string): Promise<(CalendarShowing & { id: string }) | null> {
  await ensureSeeded();
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(id)) return null;
  const rows = await sql<{
    id: string;
    title: string;
    rating: string | null;
    runtime: number | null;
    auditorium: string | null;
    ticket_url: string | null;
    start_local: string;
    end_local: string | null;
  }>(
    `select s.id, m.title, m.rating, m.runtime, s.auditorium, s.ticket_url, s.start_local, s.end_local
     from showings s join movies m on m.slug = s.movie_slug
     where s.id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  const end = row.end_local || (row.runtime ? addMinutes(row.start_local, row.runtime) : addMinutes(row.start_local, 120));
  return {
    id: row.id,
    title: displayTitle(row.title),
    start: row.start_local,
    end,
    auditorium: row.auditorium,
    ticket: row.ticket_url,
    rating: row.rating,
    runtime: row.runtime,
  };
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const showing = await loadShowing(decodeURIComponent(id));
  if (!showing) return bad("Unknown showing", 404);
  const format = new URL(request.url).searchParams.get("format") ?? "json";
  if (format === "ics") {
    return new Response(icsFile(showing, showing.id), {
      headers: {
        "content-type": "text/calendar; charset=utf-8",
        "content-disposition": `inline; filename="river-oaks-${showing.id}.ics"`,
        "cache-control": "private, no-store",
      },
    });
  }
  return json({
    google: googleCalendarUrl(showing),
    outlook: outlookCalendarUrl(showing),
    outlookOffice: outlookOfficeUrl(showing),
    ics: `/api/calendar/${encodeURIComponent(showing.id)}?format=ics`,
    start: showing.start,
    end: showing.end,
  });
}
