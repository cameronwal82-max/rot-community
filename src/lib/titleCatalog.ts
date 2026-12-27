import { januaryUnlocks } from "./movieUnlocks.ts";

export type TitleTheme = "prestige" | "comedy" | "horror" | "comics" | "action" | "classics" | "january" | "creative";

export type TitleBanner = {
  id: string;
  name: string;
  theme: TitleTheme;
  art: string;
  seen?: number;
  movie?: string;
  prestige?: number;
};

export const TITLE_THEMES: { id: TitleTheme; label: string }[] = [
  { id: "prestige", label: "Prestige" },
  { id: "comedy", label: "Comedy" },
  { id: "horror", label: "Horror" },
  { id: "comics", label: "Comics" },
  { id: "action", label: "Action" },
  { id: "classics", label: "Classics" },
  { id: "january", label: "January" },
  { id: "creative", label: "Creative" },
];

export const TITLE_BANNERS: TitleBanner[] = [
  { id: "prestige-extra", name: "Extra", theme: "prestige", art: "ticket" },
  { id: "prestige-director", name: "Director", theme: "prestige", art: "clap", seen: 3 },
  { id: "prestige-showstopper", name: "Showstopper", theme: "prestige", art: "star", seen: 8 },
  { id: "prestige-oscar", name: "Oscar Winner", theme: "prestige", art: "marquee", seen: 16, prestige: 0 },
  { id: "prestige-headliner", name: "Headliner", theme: "prestige", art: "reel", seen: 28 },
  { id: "prestige-marquee", name: "Marquee", theme: "prestige", art: "curtain", seen: 50 },
  { id: "prestige-encore", name: "Encore", theme: "prestige", art: "gold", prestige: 1 },
  { id: "prestige-legend", name: "Cinema Legend", theme: "prestige", art: "gold", prestige: 5 },
  { id: "comedy-popcorn", name: "Popcorn Kid", theme: "comedy", art: "popcorn" },
  { id: "comedy-matinee", name: "Matinee", theme: "comedy", art: "ticket" },
  { id: "comedy-front", name: "Front Row Menace", theme: "comedy", art: "streaks" },
  { id: "comedy-mask", name: "The Mask", theme: "comedy", art: "mask" },
  { id: "comedy-drive", name: "Drive-In Dreamer", theme: "comedy", art: "car" },
  { id: "comedy-lobby", name: "Lobby Light", theme: "comedy", art: "marquee" },
  { id: "horror-midnight", name: "Midnight Projectionist", theme: "horror", art: "moon" },
  { id: "horror-credits", name: "Credits Stayer", theme: "horror", art: "curtain" },
  { id: "horror-phantom", name: "Popcorn Phantom", theme: "horror", art: "ghost" },
  { id: "horror-freddy", name: "Freddy Krueger", theme: "horror", art: "blades", seen: 5 },
  { id: "horror-jason", name: "Jason Voorhees", theme: "horror", art: "hockey", seen: 5 },
  { id: "horror-penny", name: "Pennywise", theme: "horror", art: "balloon", seen: 8 },
  { id: "comics-batman", name: "Batman", theme: "comics", art: "bat" },
  { id: "comics-spider", name: "Spider-Man", theme: "comics", art: "web" },
  { id: "comics-wonder", name: "Wonder Woman", theme: "comics", art: "star" },
  { id: "comics-panther", name: "Black Panther", theme: "comics", art: "claw", seen: 5 },
  { id: "comics-deadpool", name: "Deadpool", theme: "comics", art: "mask", seen: 5 },
  { id: "comics-hero", name: "Comic Hero", theme: "comics", art: "burst" },
  { id: "action-twist", name: "Plot Twist Pilot", theme: "action", art: "streaks" },
  { id: "action-rebel", name: "Reel Rebel", theme: "action", art: "hazard" },
  { id: "action-chrome", name: "Chrome Night", theme: "action", art: "visor", movie: "OK-Computer-THE-TERMINATOR" },
  { id: "action-warp", name: "Warp Hello", theme: "action", art: "warp", movie: "OK-Computer-STAR-TREK-FIRST-CONTACT" },
  { id: "action-steel", name: "Steel Visor", theme: "action", art: "visor", movie: "OK-Computer-ROBOCOP" },
  { id: "action-spice", name: "Spice Walker", theme: "action", art: "dune", movie: "DUNE-PART-THREE" },
  { id: "classics-sleuth", name: "Silver Screen Sleuth", theme: "classics", art: "reel" },
  { id: "classics-cue", name: "Cue Light", theme: "classics", art: "clap" },
  { id: "classics-gear", name: "Gear Walker", theme: "classics", art: "gears", movie: "Essentials-MODERN-TIMES" },
  { id: "classics-curtain", name: "Balcony", theme: "classics", art: "curtain" },
  { id: "classics-wave", name: "Silver Screen", theme: "classics", art: "wave" },
  { id: "classics-ticket", name: "Gold Ticket", theme: "classics", art: "ticket" },
  { id: "january-debut", name: "Opening Night", theme: "january", art: "curtain", movie: "THE-DEBUT" },
  { id: "january-wolf", name: "Moon Howl", theme: "january", art: "moon", movie: "WERWULF" },
  { id: "january-walle", name: "Trash Compactor", theme: "january", art: "robot", movie: "OK-Computer-WALL-E" },
  { id: "january-giant", name: "Gentle Giant", theme: "january", art: "robot", movie: "OK-Computer-THE-IRON-GIANT" },
  { id: "january-mail", name: "Inbox Heart", theme: "january", art: "mail", movie: "OK-Computer-YOUVE-GOT-MAIL" },
  { id: "january-rocky", name: "Time Warp Kid", theme: "january", art: "lips", movie: "ROCKY-HORROR-PICTURE-SHOW-with-The-Royal-Mystic-Order-of-CHAOS" },
  { id: "creative-sleuth", name: "Silver Screen Sleuth", theme: "creative", art: "reel" },
  { id: "creative-pilot", name: "Plot Twist Pilot", theme: "creative", art: "streaks" },
  { id: "creative-rebel", name: "Reel Rebel", theme: "creative", art: "hazard" },
  { id: "creative-stub", name: "Ticket Stub Kid", theme: "creative", art: "ticket" },
  { id: "creative-after", name: "After Credits Club", theme: "creative", art: "curtain" },
  { id: "creative-scene", name: "Scene Stealer", theme: "creative", art: "star" },
];

export function titleUnlocked(
  title: TitleBanner,
  seen: number,
  movies: Set<string>,
  prestige = 0,
): boolean {
  if (title.seen && seen < title.seen) return false;
  if (title.movie && !movies.has(title.movie)) return false;
  if (title.prestige && prestige < title.prestige) return false;
  return true;
}

export function titleUnlockHint(title: TitleBanner, movieName?: string): string {
  if (title.movie) return `Watch ${movieName || "this movie"}`;
  if (title.prestige) return `Reach Prestige ${title.prestige}`;
  if (title.seen) return `See ${title.seen} movies`;
  return "Unlocked";
}

export function titleSets(theme: TitleTheme, extra: TitleBanner[] = []): TitleBanner[][] {
  const items = [...TITLE_BANNERS.filter((item) => item.theme === theme), ...extra];
  const sets: TitleBanner[][] = [];
  for (let i = 0; i < items.length; i += 3) sets.push(items.slice(i, i + 3));
  return sets;
}

const TITLE_ART = new Map<string, string>();
for (const item of TITLE_BANNERS) {
  if (!TITLE_ART.has(item.name)) TITLE_ART.set(item.name, item.art);
}
for (const item of januaryUnlocks()) {
  if (!TITLE_ART.has(item.tag)) TITLE_ART.set(item.tag, item.motif);
}

export function artForTitle(name: string, extra: { name: string; art: string }[] = []): string {
  const needle = name.trim();
  const extraMatch = extra.find((item) => item.name === needle);
  if (extraMatch?.art) return extraMatch.art;
  return TITLE_ART.get(needle) || "ticket";
}
