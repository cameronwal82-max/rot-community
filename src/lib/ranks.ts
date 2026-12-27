export type Rank = {
  title: string;
  emblem: "ticket" | "reel" | "clap" | "star" | "marquee";
  min: number;
};

export const RANKS: Rank[] = [
  { title: "Extra", emblem: "ticket", min: 0 },
  { title: "Director", emblem: "clap", min: 30 },
  { title: "Showstopper", emblem: "star", min: 80 },
  { title: "Oscar Winner", emblem: "marquee", min: 160 },
  { title: "Headliner", emblem: "reel", min: 280 },
  { title: "Marquee", emblem: "marquee", min: 500 },
];

export function rankPoints(seen: number, reviews: number, awards = 0, recommends = 0, together = 0): number {
  return Math.max(0, seen) * 8 + Math.max(0, reviews) * 5 + Math.max(0, awards) * 3 + Math.max(0, recommends) * 2 + Math.max(0, together) * 12;
}

export const PRESTIGE_STEP = 50;

export function prestigeLevel(seen: number): number {
  const movies = Math.max(0, Math.floor(seen));
  if (movies < PRESTIGE_STEP) return 0;
  return Math.floor(movies / PRESTIGE_STEP);
}

export function movieCountLabel(seen: number): string {
  const movies = Math.max(0, Math.floor(seen));
  return `${movies} ${movies === 1 ? "movie" : "movies"}`;
}

export function prestigeLabel(seen: number): string {
  const movies = Math.max(0, Math.floor(seen));
  const level = prestigeLevel(movies);
  return level ? `Prestige ${level} · ${movieCountLabel(movies)}` : movieCountLabel(movies);
}

export const PRESTIGE = [
  { level: 1, title: "Prestige 1", emblem: "star" as const, min: 50 },
  { level: 2, title: "Prestige 2", emblem: "reel" as const, min: 100 },
  { level: 3, title: "Prestige 3", emblem: "marquee" as const, min: 150 },
  { level: 4, title: "Prestige 4", emblem: "clap" as const, min: 200 },
  { level: 5, title: "Prestige 5", emblem: "marquee" as const, min: 250 },
];

export function rankFor(points: number): Rank & { points: number; next: Rank | null; progress: number } {
  points = Math.max(0, points);
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (points >= rank.min) current = rank;
  }
  const index = RANKS.findIndex((rank) => rank.title === current.title);
  const next = RANKS[index + 1] ?? null;
  const span = next ? next.min - current.min : 1;
  const progress = next ? Math.min(1, (points - current.min) / span) : 1;
  return { ...current, points, next, progress };
}

export function prestigeFor(seen: number): Rank & {
  points: number;
  next: Rank | null;
  progress: number;
  prestige: number;
  seen: number;
  label: string;
} {
  const movies = Math.max(0, Math.floor(seen));
  const prestige = prestigeLevel(movies);
  const nextMin = (prestige + 1) * PRESTIGE_STEP;
  const currentMin = prestige * PRESTIGE_STEP;
  const progress = Math.min(1, (movies - currentMin) / PRESTIGE_STEP);
  const emblem = prestige >= 5 ? "marquee" : prestige >= 3 ? "star" : prestige >= 1 ? "reel" : "ticket";
  return {
    title: prestige ? `Prestige ${prestige}` : "Extra",
    emblem,
    min: currentMin,
    points: movies,
    next: { title: `Prestige ${prestige + 1}`, emblem: "star", min: nextMin },
    progress: prestige ? progress : Math.min(1, movies / PRESTIGE_STEP),
    prestige,
    seen: movies,
    label: prestigeLabel(movies),
  };
}

export type CharacterTag = {
  tag: string;
  emoji: string;
  icon: string;
  category: "comics" | "comicmovies" | "movies" | "horror";
};

export const TITLE_TAGS = ["Director", "Showstopper", "Oscar Winner", "Headliner", "Marquee", "Premiere"];

export const CREATIVE_TAGS = [
  "Popcorn Phantom",
  "Midnight Projectionist",
  "Plot Twist Pilot",
  "Front Row Menace",
  "Credits Stayer",
  "Silver Screen Sleuth",
  "Reel Rebel",
  "ReelDeal",
  "GoldTicket",
  "FrontRow",
  "Matinee",
  "PopcornKid",
  "NightShow",
  "StarHopper",
  "PlotTwist",
  "FinalReel",
  "CueLight",
  "Balcony",
  "DoubleFeature",
  "SilverScreen",
  "EndCredits",
  "SceneStealer",
  "LobbyLight",
  "Drive-In Dreamer",
  "Ticket Stub Kid",
  "After Credits Club",
];

export const CHARACTER_TAGS: CharacterTag[] = [
  { tag: "Batman", emoji: "🦇", icon: "bat", category: "comics" },
  { tag: "Superman", emoji: "🦸", icon: "cape", category: "comics" },
  { tag: "Wonder Woman", emoji: "⭐", icon: "star", category: "comics" },
  { tag: "Spider-Man", emoji: "🕷️", icon: "web", category: "comics" },
  { tag: "Black Panther", emoji: "🐆", icon: "claw", category: "comics" },
  { tag: "Wolverine", emoji: "🐺", icon: "claw", category: "comics" },
  { tag: "Deadpool", emoji: "🎭", icon: "mask", category: "comics" },
  { tag: "Captain America", emoji: "🛡️", icon: "shield", category: "comics" },
  { tag: "Iron Man", emoji: "🤖", icon: "helm", category: "comics" },
  { tag: "Thor", emoji: "⚡", icon: "bolt", category: "comics" },
  { tag: "Hulk", emoji: "💚", icon: "fist", category: "comics" },
  { tag: "Aquaman", emoji: "🌊", icon: "wave", category: "comics" },
  { tag: "The Flash", emoji: "⚡", icon: "bolt", category: "comics" },
  { tag: "Catwoman", emoji: "🐱", icon: "mask", category: "comics" },
  { tag: "Batman", emoji: "🦇", icon: "bat", category: "comicmovies" },
  { tag: "Spider-Man", emoji: "🕷️", icon: "web", category: "comicmovies" },
  { tag: "Wonder Woman", emoji: "⭐", icon: "star", category: "comicmovies" },
  { tag: "Black Panther", emoji: "🐆", icon: "claw", category: "comicmovies" },
  { tag: "Wolverine", emoji: "🐺", icon: "claw", category: "comicmovies" },
  { tag: "Deadpool", emoji: "🎭", icon: "mask", category: "comicmovies" },
  { tag: "Superman", emoji: "🦸", icon: "cape", category: "comicmovies" },
  { tag: "Iron Man", emoji: "🤖", icon: "helm", category: "comicmovies" },
  { tag: "Doctor Strange", emoji: "✨", icon: "spark", category: "comicmovies" },
  { tag: "Groot", emoji: "🌳", icon: "leaf", category: "comicmovies" },
  { tag: "Rocket", emoji: "🚀", icon: "rocket", category: "comicmovies" },
  { tag: "Loki", emoji: "🐍", icon: "horn", category: "comicmovies" },
  { tag: "Venom", emoji: "🖤", icon: "mask", category: "comicmovies" },
  { tag: "Harley Quinn", emoji: "🃏", icon: "spark", category: "comicmovies" },
  { tag: "Indiana Jones", emoji: "🎩", icon: "hat", category: "movies" },
  { tag: "Darth Vader", emoji: "🖤", icon: "helm", category: "movies" },
  { tag: "Princess Leia", emoji: "👑", icon: "spark", category: "movies" },
  { tag: "Ellen Ripley", emoji: "👽", icon: "rocket", category: "movies" },
  { tag: "The Terminator", emoji: "🤖", icon: "helm", category: "movies" },
  { tag: "Rocky Balboa", emoji: "🥊", icon: "fist", category: "movies" },
  { tag: "Neo", emoji: "🕶️", icon: "spark", category: "movies" },
  { tag: "Gandalf", emoji: "🧙", icon: "staff", category: "movies" },
  { tag: "Wednesday Addams", emoji: "🖤", icon: "spark", category: "movies" },
  { tag: "Marty McFly", emoji: "🎸", icon: "bolt", category: "movies" },
  { tag: "Dorothy Gale", emoji: "👠", icon: "star", category: "movies" },
  { tag: "Jack Sparrow", emoji: "🏴‍☠️", icon: "hat", category: "movies" },
  { tag: "Mary Poppins", emoji: "☂️", icon: "spark", category: "movies" },
  { tag: "E.T.", emoji: "👽", icon: "spark", category: "movies" },
  { tag: "The Mask", emoji: "😜", icon: "grin", category: "movies" },
  { tag: "Ferris Bueller", emoji: "😎", icon: "spark", category: "movies" },
  { tag: "Forrest Gump", emoji: "🏃", icon: "star", category: "movies" },
  { tag: "Freddy Krueger", emoji: "🧤", icon: "blades", category: "horror" },
  { tag: "Jason Voorhees", emoji: "🏒", icon: "hockey", category: "horror" },
  { tag: "Michael Myers", emoji: "🔪", icon: "blank", category: "horror" },
  { tag: "Ghostface", emoji: "👻", icon: "ghost", category: "horror" },
  { tag: "Chucky", emoji: "🧸", icon: "doll", category: "horror" },
  { tag: "Dracula", emoji: "🧛", icon: "fangs", category: "horror" },
  { tag: "Frankenstein's Monster", emoji: "🧟", icon: "bolts", category: "horror" },
  { tag: "Pennywise", emoji: "🤡", icon: "balloon", category: "horror" },
];

export const TAG_CATEGORIES = [
  { id: "titles", label: "Titles", tags: TITLE_TAGS },
  { id: "creative", label: "Creative", tags: CREATIVE_TAGS },
  { id: "comics", label: "Comic books", tags: CHARACTER_TAGS.filter((item) => item.category === "comics").map((item) => item.tag) },
  { id: "comicmovies", label: "Comic movies", tags: CHARACTER_TAGS.filter((item) => item.category === "comicmovies").map((item) => item.tag) },
  { id: "movies", label: "Movie characters", tags: CHARACTER_TAGS.filter((item) => item.category === "movies").map((item) => item.tag) },
  { id: "horror", label: "Horror", tags: CHARACTER_TAGS.filter((item) => item.category === "horror").map((item) => item.tag) },
] as const;

export const GAMER_TAGS = [...TITLE_TAGS, ...CREATIVE_TAGS];

export const DEFAULT_TAGS = ["Director", "Showstopper", "Oscar Winner"] as const;

export function characterForTag(tag?: string | null): CharacterTag | null {
  const text = tag?.trim();
  if (!text) return null;
  return CHARACTER_TAGS.find((item) => item.tag.toLowerCase() === text.toLowerCase()) ?? null;
}

export function shuffleTags(tags: string[] = GAMER_TAGS, count = 6): string[] {
  const copy = [...tags];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}
