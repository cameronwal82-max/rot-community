import { THEATER_TZ } from "./constants";

export function chicagoNow(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: THEATER_TZ }));
}

export function chicagoToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: THEATER_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function chicagoMonth(): string {
  return chicagoToday().slice(0, 7);
}

export function parseClock(date: string, timeLabel: string): string {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) throw new Error(`Bad time ${timeLabel}`);
  let hour = Number(match[1]);
  const minute = match[2];
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour !== 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return `${date}T${String(hour).padStart(2, "0")}:${minute}:00`;
}

export function addMinutes(localIso: string, minutes: number): string {
  const [date, time] = localIso.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const utc = Date.UTC(y, m - 1, d, hh, mm) + minutes * 60_000;
  const next = new Date(utc);
  const yyyy = next.getUTCFullYear();
  const mo = String(next.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(next.getUTCDate()).padStart(2, "0");
  const HH = String(next.getUTCHours()).padStart(2, "0");
  const MM = String(next.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mo}-${dd}T${HH}:${MM}:00`;
}

export function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1, 12)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function weekStartSunday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - dt.getUTCDay());
  return dt.toISOString().slice(0, 10);
}

export function formatWeek(weekStart: string): string {
  const [y, m, d] = weekStart.split("-").map(Number);
  const label = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return `Week of ${label}`;
}

export function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

export function compactStamp(localIso: string): string {
  return localIso.replace(/[-:]/g, "").slice(0, 15);
}

export function chicagoOffset(localIso: string): string {
  const guess = new Date(`${localIso}-06:00`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: THEATER_TZ,
    timeZoneName: "shortOffset",
    hour: "2-digit",
  }).formatToParts(guess);
  const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-6";
  const match = name.match(/GMT([+-]\d{1,2})(?::?(\d{2}))?/);
  if (!match) return "-06:00";
  const hours = Number(match[1]);
  const mins = match[2] ?? "00";
  const sign = hours <= 0 ? "-" : "+";
  return `${sign}${String(Math.abs(hours)).padStart(2, "0")}:${mins}`;
}
