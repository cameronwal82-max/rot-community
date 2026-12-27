export type DesignReward = {
  id: string;
  name: string;
  movie?: string;
  month?: "2026-12" | "2027-01";
  need?: number;
  cardId: string;
  emblemId: string;
  cardSrc: string;
  emblemSrc: string;
};

const MOVIES: { id: string; name: string; movie: string }[] = [
  { id: "spice-emperor", name: "Spice Emperor", movie: "DUNE-PART-THREE" },
  { id: "moon-howl", name: "Moon Howl", movie: "WERWULF" },
  { id: "opening-night", name: "Opening Night", movie: "THE-DEBUT" },
  { id: "gear-walker", name: "Gear Walker", movie: "Essentials-MODERN-TIMES" },
  { id: "red-stapler", name: "Red Stapler", movie: "OK-Computer-OFFICE-SPACE" },
  { id: "last-sprout", name: "Last Sprout", movie: "OK-Computer-WALL-E" },
  { id: "planet-x", name: "Planet X", movie: "OK-Computer-FORBIDDEN-PLANET" },
  { id: "iron-giant", name: "Iron Giant", movie: "OK-Computer-THE-IRON-GIANT" },
  { id: "first-contact", name: "First Contact", movie: "OK-Computer-STAR-TREK-FIRST-CONTACT" },
  { id: "chrome-hunter", name: "Chrome Hunter", movie: "OK-Computer-THE-TERMINATOR" },
  { id: "prime-directive", name: "Prime Directive", movie: "OK-Computer-ROBOCOP" },
  { id: "network-king", name: "Network King", movie: "OK-Computer-THE-SOCIAL-NETWORK" },
  { id: "red-dance", name: "Red Dance", movie: "Phantom-Fest-SUSPIRIA-with-Live-Score" },
  { id: "time-warp", name: "Time Warp", movie: "ROCKY-HORROR-PICTURE-SHOW-with-The-Royal-Mystic-Order-of-CHAOS" },
  { id: "neon-rain", name: "Neon Rain", movie: "OK-Computer-BLADE-RUNNER-THE-FINAL-CUT-Presented-by-Bedrock-City-Comics-Co" },
  { id: "ghost-code", name: "Ghost Code", movie: "OK-Computer-GHOST-IN-THE-SHELL" },
  { id: "hack-the-planet", name: "Hack the Planet", movie: "OK-Computer-HACKERS" },
  { id: "big-hero", name: "Big Hero", movie: "OK-Computer-BIG-HERO-6" },
  { id: "wild-robot", name: "Wild Robot", movie: "OK-Computer-THE-WILD-ROBOT" },
  { id: "star-gate", name: "Star Gate", movie: "OK-Computer-2001-A-SPACE-ODYSSEY" },
];

function reward(item: { id: string; name: string; movie?: string; month?: "2026-12" | "2027-01"; need?: number }): DesignReward {
  return {
    ...item,
    cardId: `card-design-${item.id}`,
    emblemId: `emblem-design-${item.id}`,
    cardSrc: `/designs/cards/${item.id}.webp`,
    emblemSrc: `/designs/emblems/${item.id}.webp`,
  };
}

export const DESIGN_REWARDS: DesignReward[] = [
  ...MOVIES.map((item) => reward(item)),
  reward({ id: "winter-wonderland", name: "Winter Wonderland", month: "2026-12", need: 3 }),
  reward({ id: "ok-computer", name: "OK Computer", month: "2027-01", need: 3 }),
];

export const MONTH_REWARDS = DESIGN_REWARDS.filter((item) => item.month);

export function designKey(value?: string | null) {
  return (value || "").replace(/^card-/, "").replace(/^emblem-/, "").replace(/^design-/, "");
}

export function designForCard(card?: string | null) {
  const key = designKey(card);
  return DESIGN_REWARDS.find((item) => item.id === key) ?? null;
}

export function designForEmblem(emblem?: string | null) {
  const key = designKey(emblem);
  return DESIGN_REWARDS.find((item) => item.id === key) ?? null;
}

export function designProgressItems() {
  return DESIGN_REWARDS.flatMap((item) => [
    {
      id: item.cardId,
      slot: "card" as const,
      name: item.name,
      movie: item.movie,
      month: item.month,
      need: item.need,
    },
    {
      id: item.emblemId,
      slot: "emblem" as const,
      name: `${item.name} emblem`,
      movie: item.movie,
      month: item.month,
      need: item.need,
    },
  ]);
}

export function liveTagNeeded(tag: string | null | undefined, card?: string | null) {
  const text = tag?.trim();
  if (!text) return false;
  const design = designForCard(card);
  if (!design) return true;
  return text.toLowerCase() !== design.name.toLowerCase();
}

export function rewardMonth(showDate?: string | null, movieMonths: string[] = []) {
  if (showDate && /^\d{4}-\d{2}/.test(showDate)) return showDate.slice(0, 7);
  const unique = [...new Set(movieMonths.map((month) => month.slice(0, 7)).filter((month) => /^\d{4}-\d{2}$/.test(month)))];
  return unique.length === 1 ? unique[0] : null;
}

export function monthRewardLabel(month: string) {
  if (month === "2026-12") return "December 2026";
  if (month === "2027-01") return "January 2027";
  return month;
}
