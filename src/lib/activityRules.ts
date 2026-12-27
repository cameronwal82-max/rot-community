import { addMinutes, chicagoNowLocal, toChicagoLocal } from "./time.ts";

export type ShowingClock = {
  id: string;
  movie_slug: string;
  start_local: string;
  end_local: string | null;
  runtime?: number | null;
};

export function showingEndLocal(showing: ShowingClock): string {
  if (showing.end_local) return showing.end_local.slice(0, 19);
  return addMinutes(showing.start_local, showing.runtime && showing.runtime > 0 ? showing.runtime : 120);
}

export function showingHasEnded(showing: ShowingClock, now = chicagoNowLocal()): boolean {
  return showingEndLocal(showing) <= now;
}

export function joinedBeforeStart(joinedAt: string | Date | null | undefined, startLocal: string): boolean {
  const joined = toChicagoLocal(joinedAt);
  return Boolean(joined && joined < startLocal.slice(0, 19));
}

export function showingsOverlap(a: ShowingClock, b: ShowingClock): boolean {
  const aStart = a.start_local.slice(0, 19);
  const bStart = b.start_local.slice(0, 19);
  return aStart < showingEndLocal(b) && bStart < showingEndLocal(a);
}

export function showDateOf(showing: ShowingClock): string {
  return showing.start_local.slice(0, 10);
}
