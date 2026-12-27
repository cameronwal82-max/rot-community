export type CounterStatus = "going" | "interested";

export function planNeedsTicket(hasTicket: boolean | null | undefined): boolean {
  return !hasTicket;
}

export function counterRank(status: CounterStatus, hasTicket: boolean): number {
  return (status === "going" ? 0 : 2) + (hasTicket ? 1 : 0);
}

export function compareCounterItems(
  a: { status: CounterStatus; hasTicket: boolean; start: string },
  b: { status: CounterStatus; hasTicket: boolean; start: string },
): number {
  return counterRank(a.status, a.hasTicket) - counterRank(b.status, b.hasTicket) || a.start.localeCompare(b.start);
}
