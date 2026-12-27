import type { ShopItem } from "./shopCatalog.ts";

export function generatedBadge(slug: string, title: string): ShopItem {
  const name = title.replace(/\s+/g, " ").trim().slice(0, 24) || slug.slice(0, 24);
  return {
    id: `badge-film-${slug}`.slice(0, 180),
    slot: "badge",
    name,
    cost: 4,
    movie: slug,
  };
}
