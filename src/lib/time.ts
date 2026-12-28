import { THEATER_TZ } from "./constants.ts";

type ClockValue = string | Date | null | undefined;

function chicagoClock(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: THEATER_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  const hour = pick("hour") === "24" ? "00" : pick("hour");
  return `${pick("year")}-${pick("month")}-${pick("day")}T${hour}:${pick("minute")}:${pick("second")}`;
}

function hasZone(value: string): boolean {
  return /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(value);
}

function normalizeInstant(raw: string): string {
  return raw
    .trim()
    .replace(" ", "T")
    .replace(/([+-]\d{2})$/, "$1:00")
    .replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
}

function parseInstant(value: ClockValue): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim();
  // Showtimes are stored as Chicago wall time: 2026-12-26T19:00:00
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw) && !hasZone(raw)) return null;
  const normalized = normalizeInstant(raw);
  // SQLite datetime('now') is UTC and has no zone suffix.
  const instant = new Date(hasZone(normalized) ? normalized : `${normalized}Z`);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

export function chicagoNow(): Date {
  return new Date();
}

export function chicagoToday(now = new Date()): string {
  return chicagoClock(now).slice(0, 10);
}

export function chicagoMonth(now = new Date()): string {
  return chicagoToday(now).slice(0, 7);
}

export function chicagoYear(now = new Date()): number {
  return Number(chicagoToday(now).slice(0, 4));
}

export function chicagoDateOf(value: ClockValue): string | null {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return value.trim();
  const local = toChicagoLocal(value);
  return local ? local.slice(0, 10) : null;
}

export function chicagoNowLocal(now = new Date()): string {
  return chicagoClock(now);
}

export function toChicagoLocal(value: ClockValue): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const raw = value.trim();
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw) && !hasZone(raw)) {
      return raw.length >= 19 ? raw.slice(0, 19) : `${raw.slice(0, 16)}:00`;
    }
  }
  const instant = parseInstant(value);
  return instant ? chicagoClock(instant) : null;
}

export function formatChicagoStamp(value: ClockValue): string {
  const local = toChicagoLocal(value);
  if (!local) return "";
  const hour = Number(local.slice(11, 13));
  const minute = local.slice(14, 16);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${formatDay(local.slice(0, 10))} · ${hour12}:${minute} ${suffix} CT`;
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

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function shortDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatWeek(weekStart: string, month = weekStart.slice(0, 7)): string {
  const monthStart = `${month}-01`;
  const monthLast = monthDays(month).at(-1) ?? monthStart;
  const start = weekStart < monthStart ? monthStart : weekStart;
  const weekEnd = addDays(weekStart, 6);
  const end = weekEnd > monthLast ? monthLast : weekEnd;
  if (start > end) return shortDay(start);
  return start === end ? shortDay(start) : `${shortDay(start)} – ${shortDay(end)}`;
}

export function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

export function compactStamp(localIso: string): string {
  return localIso.replace(/[-:]/g, "").slice(0, 15);
}

function offsetAt(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: THEATER_TZ,
    timeZoneName: "shortOffset",
    hour: "2-digit",
  }).formatToParts(instant);
  const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT-6";
  const match = name.match(/GMT([+-]\d{1,2})(?::?(\d{2}))?/);
  if (!match) return "-06:00";
  const hours = Number(match[1]);
  const mins = match[2] ?? "00";
  const sign = hours <= 0 ? "-" : "+";
  return `${sign}${String(Math.abs(hours)).padStart(2, "0")}:${mins}`;
}

export function chicagoOffset(localIso: string): string {
  const wall = localIso.slice(0, 19);
  let offset = "-06:00";
  for (let i = 0; i < 3; i += 1) {
    const next = offsetAt(new Date(`${wall}${offset}`));
    if (next === offset) return offset;
    offset = next;
  }
  return offset;
}
