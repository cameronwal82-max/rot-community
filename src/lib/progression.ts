export type ProgressSlot = "title" | "emblem" | "card";

export type ProgressItem = {
  id: string;
  slot: ProgressSlot;
  name: string;
  seen?: number;
  movie?: string;
  prestige?: number;
  month?: string;
  need?: number;
};

export const PROGRESS_ITEMS: ProgressItem[] = [
  { id: "title-extra", slot: "title", name: "Extra" },
  { id: "title-director", slot: "title", name: "Director", seen: 3 },
  { id: "title-showstopper", slot: "title", name: "Showstopper", seen: 8 },
  { id: "title-oscar", slot: "title", name: "Oscar Winner", seen: 16 },
  { id: "title-headliner", slot: "title", name: "Headliner", seen: 28 },
  { id: "title-marquee", slot: "title", name: "Marquee", seen: 50 },
  { id: "title-encore", slot: "title", name: "Encore", prestige: 1 },
  { id: "title-legend", slot: "title", name: "Cinema Legend", prestige: 5 },
  { id: "emblem-ticket", slot: "emblem", name: "Ticket" },
  { id: "emblem-popcorn", slot: "emblem", name: "Popcorn" },
  { id: "emblem-reel", slot: "emblem", name: "Film reel" },
  { id: "emblem-clap", slot: "emblem", name: "Clapperboard" },
  { id: "emblem-star", slot: "emblem", name: "Star" },
  { id: "emblem-spotlight", slot: "emblem", name: "Spotlight", seen: 5 },
  { id: "emblem-curtain", slot: "emblem", name: "Curtain", seen: 8 },
  { id: "emblem-film", slot: "emblem", name: "Film strip", seen: 10 },
  { id: "emblem-marquee", slot: "emblem", name: "Marquee", seen: 16 },
  { id: "emblem-award", slot: "emblem", name: "Award", seen: 20 },
  { id: "emblem-gold-ticket", slot: "emblem", name: "Gold ticket", seen: 50 },
  { id: "emblem-gold-reel", slot: "emblem", name: "Gold reel", seen: 50 },
  { id: "emblem-gold-star", slot: "emblem", name: "Gold star", seen: 50 },
  { id: "emblem-gold-clap", slot: "emblem", name: "Gold clapper", seen: 50 },
  { id: "emblem-gold-popcorn", slot: "emblem", name: "Gold popcorn", seen: 50 },
  { id: "emblem-jewel-star", slot: "emblem", name: "Jeweled star", seen: 100 },
  { id: "emblem-jewel-reel", slot: "emblem", name: "Jeweled reel", seen: 100 },
  { id: "emblem-jewel-award", slot: "emblem", name: "Jeweled award", seen: 100 },
  { id: "emblem-prestige-encore", slot: "emblem", name: "Encore badge", prestige: 1 },
  { id: "emblem-prestige-festival", slot: "emblem", name: "Festival badge", prestige: 3 },
  { id: "emblem-prestige-legend", slot: "emblem", name: "Legend badge", prestige: 5 },
  { id: "card-stub", slot: "card", name: "Classic ticket stub" },
  { id: "card-gold", slot: "card", name: "Gold ticket stub", seen: 5 },
  { id: "card-night", slot: "card", name: "Night ticket stub", seen: 10 },
  { id: "card-premiere", slot: "card", name: "Premiere ticket stub", seen: 20 },
  { id: "card-marquee", slot: "card", name: "Marquee ticket stub", seen: 35 },
];

export function progressItem(id: string): ProgressItem | undefined {
  return PROGRESS_ITEMS.find((item) => item.id === id);
}

export function progressUnlocked(
  item: ProgressItem,
  seen: number,
  movies: Set<string>,
  prestige = 0,
  months: Record<string, number> = {},
): boolean {
  if (item.month) return (months[item.month] ?? 0) >= (item.need ?? 3);
  if (item.seen && seen < item.seen) return false;
  if (item.movie && !movies.has(item.movie)) return false;
  if (item.prestige && prestige < item.prestige) return false;
  return true;
}

export function progressHint(item: ProgressItem, movieName?: string): string {
  if (item.month === "2026-12") return `See ${item.need ?? 3} movies in December 2026`;
  if (item.month === "2027-01") return `See ${item.need ?? 3} movies in January 2027`;
  if (item.month) return `See ${item.need ?? 3} movies in ${item.month}`;
  if (item.movie) return `Watch ${movieName || "this movie"}`;
  if (item.prestige) return `Reach Prestige ${item.prestige}`;
  if (item.seen === 50) return "See 50 movies";
  if (item.seen === 100) return "See 100 movies";
  if (item.seen) return `See ${item.seen} movies`;
  return "Unlocked";
}

export function emblemKey(id: string): string {
  return id.replace(/^emblem-/, "");
}

export function movieProgressItems(unlocks: { slug: string; title: string; cardName: string }[]): ProgressItem[] {
  return unlocks.map((unlock) => ({
    id: `card-film-${unlock.slug}`.slice(0, 180),
    slot: "card" as const,
    name: unlock.cardName,
    movie: unlock.slug,
  }));
}
