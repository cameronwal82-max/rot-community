import { activityStats } from "./activity";
import { AVATAR_COLORS } from "./constants";
import { sql } from "./db";
import { generatedShopItems, listMovieUnlocks, syncMovieExtras } from "./movieExtras";
import { prestigeFor } from "./ranks";
import { movieProgressItems, progressItem, progressUnlocked, PROGRESS_ITEMS, type ProgressItem } from "./progression";
import { CUSTOM_ICONS, itemUnlocked, SHOP_ITEMS, shopItem, type ShopItem, type ShopSlot } from "./shopCatalog";

export type ShopLook = {
  frame: string;
  background: string;
  title: string;
  badge: string;
  emblem: string;
  card: string;
  customLabel: string;
  customColor: string;
  customIcon: string;
  customKind: string;
};

export type ShopState = {
  points: number;
  credits: number;
  movies: string[];
  owned: string[];
  equipped: Record<string, string>;
  custom: { kind: string; label: string; color: string; icon: string } | null;
  items: ShopItem[];
  progress: ProgressItem[];
  prestige: number;
};

const SLOTS = new Set<string>(["frame", "background", "title", "badge", "style", "emblem", "card"]);

export async function creditSeen(profileId: string, movieSlug: string) {
  await sql(
    `insert into seen_credits (profile_id, movie_slug) values ($1, $2)
     on conflict do nothing`,
    [profileId, movieSlug],
  );
}

async function creditRows(profileId: string) {
  return sql<{ movie_slug: string }>("select movie_slug from seen_credits where profile_id = $1", [profileId]);
}

async function allShopItems(): Promise<ShopItem[]> {
  await syncMovieExtras().catch(() => undefined);
  const generated = await generatedShopItems().catch(() => []);
  const seen = new Set(SHOP_ITEMS.map((item) => item.id));
  return [...SHOP_ITEMS, ...generated.filter((item) => !seen.has(item.id))];
}

async function findShopItem(id: string): Promise<ShopItem | undefined> {
  return (await allShopItems()).find((item) => item.id === id) ?? shopItem(id);
}

export async function shopState(profileId: string): Promise<ShopState> {
  const items = await allShopItems();
  const byId = new Map(items.map((item) => [item.id, item]));
  await sql(
    `insert into seen_credits (profile_id, movie_slug)
     select profile_id, movie_key from activity_credits
     where profile_id = $1 and kind = 'seen' and grandfathered = true
     on conflict do nothing`,
    [profileId],
  ).catch(() => undefined);
  const credits = await creditRows(profileId);
  const owned = await sql<{ item_id: string }>("select item_id from shop_owned where profile_id = $1", [profileId]);
  const equippedRows = await sql<{ slot: string; item_id: string }>(
    "select slot, item_id from shop_equipped where profile_id = $1",
    [profileId],
  );
  const customRows = await sql<{ kind: string; label: string; color: string; icon: string }>(
    "select kind, label, color, icon from shop_custom where profile_id = $1",
    [profileId],
  );
  const spent = owned.reduce((sum, row) => sum + (byId.get(row.item_id)?.cost ?? 0), 0);
  const stats = await activityStats(profileId);
  const earned = stats.points;
  const equipped: Record<string, string> = {};
  for (const row of equippedRows) equipped[row.slot] = row.item_id;
  return {
    points: Math.max(0, earned - spent),
    credits: credits.length,
    movies: credits.map((row) => row.movie_slug),
    owned: owned.map((row) => row.item_id),
    equipped,
    custom: customRows[0] ?? null,
    items,
    progress: [...PROGRESS_ITEMS, ...movieProgressItems(await listMovieUnlocks().catch(() => []))],
    prestige: prestigeFor(stats.seen).prestige,
  };
}

export async function memberLooks(profileIds: string[]): Promise<Record<string, ShopLook>> {
  const looks: Record<string, ShopLook> = {};
  for (const id of profileIds) {
    looks[id] = { frame: "", background: "", title: "", badge: "", emblem: "", card: "", customLabel: "", customColor: "", customIcon: "", customKind: "" };
  }
  if (!profileIds.length) return looks;
  const equipped = await sql<{ profile_id: string; slot: string; item_id: string }>("select profile_id, slot, item_id from shop_equipped");
  const custom = await sql<{ profile_id: string; kind: string; label: string; color: string; icon: string }>(
    "select profile_id, kind, label, color, icon from shop_custom",
  );
  for (const row of equipped) {
    const look = looks[row.profile_id];
    if (!look) continue;
    if (row.slot === "frame") look.frame = row.item_id;
    if (row.slot === "background") look.background = row.item_id;
    if (row.slot === "title") look.title = row.item_id === "custom" ? "custom" : (await findShopItem(row.item_id))?.name ?? progressItem(row.item_id)?.name ?? "";
    if (row.slot === "badge") look.badge = row.item_id;
    if (row.slot === "emblem") look.emblem = row.item_id.replace(/^emblem-/, "");
    if (row.slot === "card") look.card = row.item_id;
  }
  for (const row of custom) {
    const look = looks[row.profile_id];
    if (!look) continue;
    look.customLabel = row.label;
    look.customColor = row.color;
    look.customIcon = row.icon;
    look.customKind = row.kind;
    if (look.title === "custom" || look.badge === "custom") {
      if (row.kind === "title") look.title = row.label;
      if (row.kind === "badge") look.badge = "custom";
    }
  }
  return looks;
}

export async function equipUnlock(profileId: string, itemId: string) {
  const state = await shopState(profileId);
  const item = state.progress.find((row) => row.id === itemId) ?? progressItem(itemId);
  if (!item) throw new Error("Unknown unlock");
  if (!progressUnlocked(item, state.credits, new Set(state.movies), state.prestige)) throw new Error("Locked");
  await sql(
    `insert into shop_equipped (profile_id, slot, item_id) values ($1, $2, $3)
     on conflict (profile_id, slot) do update set item_id = excluded.item_id`,
    [profileId, item.slot, item.id],
  );
}

export async function buyItem(profileId: string, itemId: string) {
  const item = await findShopItem(itemId);
  if (!item) throw new Error("Unknown item");
  const state = await shopState(profileId);
  if (state.owned.includes(itemId)) throw new Error("Already owned");
  if (!itemUnlocked(item, state.credits, new Set(state.movies))) throw new Error("Locked");
  if (state.points < item.cost) throw new Error("Not enough points");
  await sql("insert into shop_owned (profile_id, item_id) values ($1, $2)", [profileId, itemId]);
}

export async function equipItem(profileId: string, itemId: string) {
  const state = await shopState(profileId);
  const slot = itemId === "custom" ? state.custom?.kind : (await findShopItem(itemId))?.slot;
  if (!slot || !SLOTS.has(slot)) throw new Error("Unknown item");
  if (itemId === "custom") {
    if (!state.custom) throw new Error("No custom item");
  } else if (!state.owned.includes(itemId)) {
    throw new Error("Buy it first");
  }
  await sql(
    `insert into shop_equipped (profile_id, slot, item_id) values ($1, $2, $3)
     on conflict (profile_id, slot) do update set item_id = excluded.item_id`,
    [profileId, slot, itemId],
  );
  if (slot === "style" && itemId.startsWith("style-")) {
    await sql("update profiles set tag_style = $2, updated_at = now() where id = $1", [profileId, itemId.slice(6)]);
  }
}

export async function unequipSlot(profileId: string, slot: string) {
  if (!SLOTS.has(slot)) throw new Error("Unknown slot");
  await sql("delete from shop_equipped where profile_id = $1 and slot = $2", [profileId, slot]);
  if (slot === "style") {
    await sql("update profiles set tag_style = $2, updated_at = now() where id = $1", [profileId, "ticket"]);
  }
}

export async function saveCustom(profileId: string, kind: string, label: string, color: string, icon: string) {
  const state = await shopState(profileId);
  if (state.credits < 100) throw new Error("See 100 movies first");
  if (kind !== "badge" && kind !== "title") throw new Error("Choose badge or title");
  const clean = label.trim().replace(/\s+/g, " ");
  if (!/^[A-Za-z0-9 '&.-]{1,16}$/.test(clean)) throw new Error("Use a short title");
  if (!AVATAR_COLORS.includes(color)) throw new Error("Choose a color");
  if (!CUSTOM_ICONS.includes(icon as (typeof CUSTOM_ICONS)[number])) throw new Error("Choose an icon");
  await sql(
    `insert into shop_custom (profile_id, kind, label, color, icon, updated_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (profile_id) do update set kind = excluded.kind, label = excluded.label, color = excluded.color, icon = excluded.icon, updated_at = now()`,
    [profileId, kind, clean, color, icon],
  );
}

export async function resetCustom(profileId: string) {
  await sql("delete from shop_custom where profile_id = $1", [profileId]);
  await sql("delete from shop_equipped where profile_id = $1 and item_id = 'custom'", [profileId]);
}

export async function deleteShopData(profileId: string) {
  await sql("delete from shop_equipped where profile_id = $1", [profileId]);
  await sql("delete from shop_owned where profile_id = $1", [profileId]);
  await sql("delete from shop_custom where profile_id = $1", [profileId]);
  await sql("delete from seen_credits where profile_id = $1", [profileId]);
}
