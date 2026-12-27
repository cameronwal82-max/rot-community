export const CELEBRATIONS = ["popcorn", "spotlight", "star"] as const;
export type CelebrationKind = (typeof CELEBRATIONS)[number];

export function nextCelebration(previous?: string | null): CelebrationKind {
  const index = CELEBRATIONS.indexOf(previous as CelebrationKind);
  return CELEBRATIONS[(index + 1) % CELEBRATIONS.length];
}
