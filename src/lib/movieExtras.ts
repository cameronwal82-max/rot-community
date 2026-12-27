import { sql } from "./db";
import { generatedBadge } from "./movieExtraRules";
import { movieUnlock } from "./movieUnlocks";
import type { ShopItem } from "./shopCatalog";

export { generatedBadge };

export async function syncMovieExtras(): Promise<void> {
  const movies = await sql<{ slug: string; title: string }>("select slug, title from movies");
  for (const movie of movies) {
    const item = generatedBadge(movie.slug, movie.title);
    await sql(
      `insert into shop_generated (id, slot, name, cost, movie_slug, seen_count)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (id) do update set name = excluded.name, movie_slug = excluded.movie_slug`,
      [item.id, item.slot, item.name, item.cost, movie.slug, null],
    );
    const unlock = movieUnlock(movie.slug, movie.title);
    await sql(
      `insert into movie_unlocks (slug, title, avatar_name, tag, motif, card_name)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (slug) do update set
         title = excluded.title,
         avatar_name = excluded.avatar_name,
         tag = excluded.tag,
         motif = excluded.motif,
         card_name = excluded.card_name,
         updated_at = now()`,
      [unlock.slug, unlock.title, unlock.avatarName, unlock.tag, unlock.motif, unlock.cardName],
    );
  }
}

export async function generatedShopItems(): Promise<ShopItem[]> {
  const rows = await sql<{
    id: string;
    slot: ShopItem["slot"];
    name: string;
    cost: number;
    movie_slug: string | null;
    seen_count: number | null;
  }>("select id, slot, name, cost, movie_slug, seen_count from shop_generated order by name");
  return rows.map((row) => ({
    id: row.id,
    slot: row.slot,
    name: row.name,
    cost: Number(row.cost),
    movie: row.movie_slug ?? undefined,
    seen: row.seen_count == null ? undefined : Number(row.seen_count),
  }));
}

export async function listMovieUnlocks(): Promise<
  { slug: string; title: string; avatarName: string; tag: string; motif: string; cardName: string }[]
> {
  await syncMovieExtras().catch(() => undefined);
  const rows = await sql<{
    slug: string;
    title: string;
    avatar_name: string;
    tag: string;
    motif: string;
    card_name: string;
  }>("select slug, title, avatar_name, tag, motif, card_name from movie_unlocks order by title");
  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    avatarName: row.avatar_name,
    tag: row.tag,
    motif: row.motif,
    cardName: row.card_name,
  }));
}

export async function listTagSuggestions(): Promise<string[]> {
  const unlocks = await listMovieUnlocks().catch(() => []);
  return unlocks.map((item) => item.tag);
}
