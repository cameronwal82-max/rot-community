export function pickMonthlyWinner<T extends { votes: number; created_at: string }>(rows: T[]): T | null {
  const ranked = rows
    .filter((row) => row.votes > 0)
    .sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at));
  return ranked[0] ?? null;
}
