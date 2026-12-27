import { THEATER_ADDRESS, THEATER_NAME, THEATER_TZ } from "./constants.ts";
import { chicagoOffset, compactStamp } from "./time.ts";

export type CalendarShowing = {
  title: string;
  start: string;
  end: string;
  auditorium: string | null;
  ticket: string | null;
  rating: string | null;
  runtime: number | null;
};

function details(show: CalendarShowing): string {
  const bits = [
    `${show.title} at ${THEATER_NAME}`,
    show.auditorium ? `Theater ${show.auditorium}${show.auditorium === "1" ? " (big theater)" : ""}` : null,
    show.rating ? `Rated ${show.rating}` : null,
    show.runtime ? `${show.runtime} min` : null,
    show.ticket ? `Tickets: ${show.ticket}` : null,
    "Times are Central Time.",
  ].filter(Boolean);
  return bits.join("\n");
}

export function googleCalendarUrl(show: CalendarShowing): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${show.title} · River Oaks`,
    dates: `${compactStamp(show.start)}/${compactStamp(show.end)}`,
    ctz: THEATER_TZ,
    details: details(show),
    location: `${THEATER_NAME}, ${THEATER_ADDRESS}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function outlookCalendarUrl(show: CalendarShowing): string {
  const start = `${show.start}${chicagoOffset(show.start)}`;
  const end = `${show.end}${chicagoOffset(show.end)}`;
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: `${show.title} · River Oaks`,
    startdt: start,
    enddt: end,
    location: `${THEATER_NAME}, ${THEATER_ADDRESS}`,
    body: details(show),
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function outlookOfficeUrl(show: CalendarShowing): string {
  return outlookCalendarUrl(show).replace("https://outlook.live.com", "https://outlook.office.com");
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function icsFile(show: CalendarShowing, uid: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ROT Community//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-TIMEZONE:America/Chicago",
    "BEGIN:VTIMEZONE",
    "TZID:America/Chicago",
    "BEGIN:STANDARD",
    "DTSTART:19701101T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
    "TZOFFSETFROM:-0500",
    "TZOFFSETTO:-0600",
    "TZNAME:CST",
    "END:STANDARD",
    "BEGIN:DAYLIGHT",
    "DTSTART:19700308T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
    "TZOFFSETFROM:-0600",
    "TZOFFSETTO:-0500",
    "TZNAME:CDT",
    "END:DAYLIGHT",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${uid}@river-oaks-community`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=America/Chicago:${compactStamp(show.start)}`,
    `DTEND;TZID=America/Chicago:${compactStamp(show.end)}`,
    `SUMMARY:${icsEscape(show.title)}`,
    `LOCATION:${icsEscape(`${THEATER_NAME}, ${THEATER_ADDRESS}`)}`,
    `DESCRIPTION:${icsEscape(details(show))}`,
    show.ticket ? `URL:${show.ticket}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .filter((line) => line !== null)
    .join("\r\n");
}
