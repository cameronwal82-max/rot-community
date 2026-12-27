export type ShopSlot = "frame" | "background" | "title" | "badge" | "style";

export type ShopItem = {
  id: string;
  slot: ShopSlot;
  name: string;
  cost: number;
  seen?: number;
  movie?: string;
};

export const SHOP_ITEMS: ShopItem[] = [
  { id: "frame-ticket", slot: "frame", name: "Ticket frame", cost: 2 },
  { id: "frame-reel", slot: "frame", name: "Reel frame", cost: 5, seen: 5 },
  { id: "frame-marquee", slot: "frame", name: "Marquee frame", cost: 10, seen: 20 },
  { id: "bg-gold", slot: "background", name: "Gold tag", cost: 3 },
  { id: "bg-curtain", slot: "background", name: "Curtain tag", cost: 6, seen: 8 },
  { id: "title-extra", slot: "title", name: "Extra", cost: 1 },
  { id: "title-director", slot: "title", name: "Director", cost: 3, seen: 3 },
  { id: "title-oscar", slot: "title", name: "Oscar Winner", cost: 8, seen: 12 },
  { id: "style-neon", slot: "style", name: "Neon marquee style", cost: 6, seen: 8 },
  { id: "style-noir", slot: "style", name: "Film noir style", cost: 4, seen: 6 },
  { id: "style-award", slot: "style", name: "Golden award ticket style", cost: 8, seen: 12 },
  { id: "style-comic", slot: "style", name: "Comic book style", cost: 5, seen: 5 },
  { id: "badge-popcorn", slot: "badge", name: "Popcorn", cost: 2 },
  { id: "badge-dune", slot: "badge", name: "Dune", cost: 4, movie: "DUNE-PART-THREE" },
  { id: "badge-odyssey", slot: "badge", name: "Odyssey", cost: 4, movie: "OK-Computer-2001-A-SPACE-ODYSSEY" },
  { id: "badge-giant", slot: "badge", name: "Iron Giant", cost: 4, movie: "OK-Computer-THE-IRON-GIANT" },
];

export const CUSTOM_ICONS = ["ticket", "reel", "clap", "star", "marquee"] as const;

export function shopItem(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}

export function itemUnlocked(item: ShopItem, credits: number, movies: Set<string>): boolean {
  if (item.seen && credits < item.seen) return false;
  if (item.movie && !movies.has(item.movie)) return false;
  return true;
}
