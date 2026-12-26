import { THEATER_TZ } from "./constants";
import { chicagoOffset } from "./time";

const WEEKDAY: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export const WEEKLY_REFRESH_LABEL = "Tuesdays at 9:00 PM America/Chicago";

type ChicagoParts = {
  weekday: string;
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
};

export function chicagoParts(date = new Date()): ChicagoParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: THEATER_TZ,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    weekday: get("weekday"),
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function chicagoLocalToUtc(localIso: string): Date {
  return new Date(`${localIso}${chicagoOffset(localIso)}`);
}

export function latestTuesdayNinePmChicago(now = new Date()): { slot: string; at: Date } {
  const parts = chicagoParts(now);
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const dow = WEEKDAY[parts.weekday] ?? 0;
  let tuesday = today;
  if (dow !== 2) {
    tuesday = addDays(today, -((dow + 5) % 7));
  } else if (parts.hour < 21) {
    tuesday = addDays(today, -7);
  }
  const slot = `${tuesday}T21:00:00`;
  return { slot, at: chicagoLocalToUtc(slot) };
}

export function nextTuesdayNinePmChicago(now = new Date()): Date {
  const latest = latestTuesdayNinePmChicago(now);
  if (latest.at.getTime() > now.getTime()) return latest.at;
  const nextDate = addDays(latest.slot.slice(0, 10), 7);
  return chicagoLocalToUtc(`${nextDate}T21:00:00`);
}

export function msUntilNextTuesdayNinePm(now = new Date()): number {
  return Math.max(1_000, nextTuesdayNinePmChicago(now).getTime() - now.getTime());
}
