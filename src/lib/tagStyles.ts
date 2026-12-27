export const TAG_STYLES = [
  { id: "ticket", label: "Ticket", category: "classic", seen: 0, shop: "" },
  { id: "film", label: "Film strip", category: "classic", seen: 0, shop: "" },
  { id: "marquee", label: "Marquee", category: "classic", seen: 0, shop: "" },
  { id: "clap", label: "Clapperboard", category: "classic", seen: 0, shop: "" },
  { id: "poster", label: "Vintage poster", category: "classic", seen: 0, shop: "" },
  { id: "vhs", label: "VHS label", category: "classic", seen: 0, shop: "" },
  { id: "drivein", label: "Drive-in sign", category: "night", seen: 0, shop: "" },
  { id: "neon", label: "Neon marquee", category: "night", seen: 8, shop: "style-neon" },
  { id: "noir", label: "Film noir", category: "night", seen: 6, shop: "style-noir" },
  { id: "drama", label: "Drama", category: "genre", seen: 0, shop: "" },
  { id: "comedy", label: "Comedy", category: "genre", seen: 0, shop: "" },
  { id: "horror", label: "Horror", category: "genre", seen: 0, shop: "" },
  { id: "scifi", label: "Sci-fi", category: "genre", seen: 0, shop: "" },
  { id: "romance", label: "Romance", category: "genre", seen: 0, shop: "" },
  { id: "animation", label: "Animation", category: "genre", seen: 0, shop: "" },
  { id: "thriller", label: "Thriller", category: "genre", seen: 0, shop: "" },
  { id: "doc", label: "Doc", category: "genre", seen: 0, shop: "" },
  { id: "award", label: "Golden award ticket", category: "special", seen: 12, shop: "style-award" },
  { id: "comic", label: "Comic book", category: "special", seen: 5, shop: "style-comic" },
] as const;

export const STYLE_CATEGORIES = [
  { id: "classic", label: "Classic" },
  { id: "night", label: "Night" },
  { id: "genre", label: "Genre" },
  { id: "special", label: "Special" },
] as const;

export type TagStyle = (typeof TAG_STYLES)[number]["id"];

const STYLE_IDS = new Set<string>(TAG_STYLES.map((style) => style.id));

export function cleanTagStyle(value: unknown): TagStyle {
  return typeof value === "string" && STYLE_IDS.has(value) ? (value as TagStyle) : "ticket";
}

export function styleUnlocked(styleId: string, seen: number, owned: string[] = []): boolean {
  const style = TAG_STYLES.find((item) => item.id === styleId);
  if (!style) return false;
  if (!style.seen && !style.shop) return true;
  if (style.shop && owned.includes(style.shop)) return true;
  return seen >= style.seen;
}
