export function blockedRecommendation(value: string): boolean {
  return /\b(70\s*mm|imax)\b/i.test(value);
}
