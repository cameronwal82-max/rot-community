import { movieTheme } from "./movieTheme.ts";

export type MovieUnlock = {
  slug: string;
  title: string;
  avatarName: string;
  tag: string;
  motif: string;
  cardName: string;
};

const JANUARY: Record<string, Omit<MovieUnlock, "slug" | "title">> = {
  "ALL-OF-A-SUDDEN": { avatarName: "Sudden Spotlight", tag: "Sudden Spotlight", motif: "spotlight", cardName: "Sudden stub" },
  ARTIFICIAL: { avatarName: "Circuit Dreamer", tag: "Circuit Dreamer", motif: "circuit", cardName: "Circuit stub" },
  "Advance-Screening-TANGLES---Presented-by-the-Queer-Movie-Club": { avatarName: "Knot Keeper", tag: "Knot Keeper", motif: "tangle", cardName: "Tangle stub" },
  "CABALI-AND-THE-TIKI-MUG-OBSESSION-with-Filmmaker-QA": { avatarName: "Tiki Mug Club", tag: "Tiki Mug Club", motif: "tiki", cardName: "Tiki stub" },
  "CAMERON-WINTER-AT-CARNEGIE-HALL": { avatarName: "Hall Lights", tag: "Hall Lights", motif: "stage", cardName: "Hall stub" },
  "Cinema-Spelunking--18": { avatarName: "Cave Reel", tag: "Cave Reel", motif: "cave", cardName: "Cave stub" },
  "Cozy-Cinema-EVER-AFTER-A-CINDERELLA-STORY": { avatarName: "Glass Slipper", tag: "Glass Slipper", motif: "slipper", cardName: "Slipper stub" },
  "DUNE-PART-THREE": { avatarName: "Spice Walker", tag: "Spice Walker", motif: "dune", cardName: "Spice stub" },
  "EDIE-ARNOLD-IS-A-LOSER-with-Filmmaker-QA": { avatarName: "Underdog Star", tag: "Underdog Star", motif: "star", cardName: "Underdog stub" },
  "Essentials-MODERN-TIMES": { avatarName: "Gear Walker", tag: "Gear Walker", motif: "gears", cardName: "Gear stub" },
  "FILMMAKER-SHOWCASE-0127": { avatarName: "Showcase Host", tag: "Showcase Host", motif: "clap", cardName: "Showcase stub" },
  "French-Premiere-Presents-CLAUDE-MR-MISTIF": { avatarName: "Mistif Smile", tag: "Mistif Smile", motif: "mist", cardName: "Mistif stub" },
  "ISHIDA-Dance-Company-Presents-PARIS-TEXAS": { avatarName: "Desert Road", tag: "Desert Road", motif: "road", cardName: "Road stub" },
  "JANE-ELLIOT-AGAINST-THE-WORLD": { avatarName: "Against the Odds", tag: "Against the Odds", motif: "fist", cardName: "Odds stub" },
  "LIGHT-PILLAR": { avatarName: "Pillar Glow", tag: "Pillar Glow", motif: "pillar", cardName: "Pillar stub" },
  "LOVE-LENSES---World-Premiere--Cast-and-Crew-QA": { avatarName: "Lens Heart", tag: "Lens Heart", motif: "lenses", cardName: "Lens stub" },
  "New-Restoration-CECIL-B-DEMENTED": { avatarName: "Megaphone Reel", tag: "Megaphone Reel", motif: "megaphone", cardName: "Rebel stub" },
  "New-Restoration-GOODBYE-SOUTH-GOODBYE": { avatarName: "Southbound", tag: "Southbound", motif: "train", cardName: "South stub" },
  "OK-Computer-2001-A-SPACE-ODYSSEY": { avatarName: "Star Gate Kid", tag: "Star Gate Kid", motif: "monolith", cardName: "Star gate stub" },
  "OK-Computer-BIG-HERO-6": { avatarName: "Soft Armor", tag: "Soft Armor", motif: "hero", cardName: "Armor stub" },
  "OK-Computer-BLADE-RUNNER-2049-Presented-by-Bedrock-City-Comics-Co": { avatarName: "Neon Rain", tag: "Neon Rain", motif: "rain", cardName: "Neon stub" },
  "OK-Computer-BLADE-RUNNER-THE-FINAL-CUT-Presented-by-Bedrock-City-Comics-Co": { avatarName: "Origami Dream", tag: "Origami Dream", motif: "origami", cardName: "Origami stub" },
  "OK-Computer-DIRE-DUPLICITY": { avatarName: "Double Take", tag: "Double Take", motif: "twins", cardName: "Double stub" },
  "OK-Computer-EVILSPEAK": { avatarName: "Static Sermon", tag: "Static Sermon", motif: "static", cardName: "Static stub" },
  "OK-Computer-FORBIDDEN-PLANET": { avatarName: "Planet Rover", tag: "Planet Rover", motif: "planet", cardName: "Planet stub" },
  "OK-Computer-GHOST-IN-THE-SHELL": { avatarName: "Shell Signal", tag: "Shell Signal", motif: "shell", cardName: "Shell stub" },
  "OK-Computer-HACKERS": { avatarName: "Night Terminal", tag: "Night Terminal", motif: "terminal", cardName: "Terminal stub" },
  "OK-Computer-JOHNNY-MNEMONIC-IN-BLACK-AND-WHITE": { avatarName: "Memory Courier", tag: "Memory Courier", motif: "chip", cardName: "Memory stub" },
  "OK-Computer-OFFICE-SPACE": { avatarName: "Red Stapler Club", tag: "Red Stapler Club", motif: "stapler", cardName: "Office stub" },
  "OK-Computer-PROBLEMISTA": { avatarName: "Puzzle Solver", tag: "Puzzle Solver", motif: "puzzle", cardName: "Puzzle stub" },
  "OK-Computer-ROBOCOP": { avatarName: "Steel Visor", tag: "Steel Visor", motif: "visor", cardName: "Visor stub" },
  "OK-Computer-SNEAKERS": { avatarName: "Quiet Hack", tag: "Quiet Hack", motif: "sneaker", cardName: "Sneaker stub" },
  "OK-Computer-SOLARIS": { avatarName: "Ocean Mind", tag: "Ocean Mind", motif: "ocean", cardName: "Ocean stub" },
  "OK-Computer-STAR-TREK-FIRST-CONTACT": { avatarName: "Warp Hello", tag: "Warp Hello", motif: "warp", cardName: "Warp stub" },
  "OK-Computer-THE-BLACK-HOLE": { avatarName: "Event Horizon", tag: "Event Horizon", motif: "hole", cardName: "Horizon stub" },
  "OK-Computer-THE-IRON-GIANT": { avatarName: "Gentle Giant", tag: "Gentle Giant", motif: "giant", cardName: "Giant stub" },
  "OK-Computer-THE-LAWNMOWER-MAN": { avatarName: "Grid Gardener", tag: "Grid Gardener", motif: "grid", cardName: "Grid stub" },
  "OK-Computer-THE-SOCIAL-NETWORK": { avatarName: "Like Storm", tag: "Like Storm", motif: "network", cardName: "Network stub" },
  "OK-Computer-THE-TERMINATOR": { avatarName: "Chrome Night", tag: "Chrome Night", motif: "chrome", cardName: "Chrome stub" },
  "OK-Computer-THE-WILD-ROBOT": { avatarName: "Forest Bot", tag: "Forest Bot", motif: "forestbot", cardName: "Forest stub" },
  "OK-Computer-WALL-E": { avatarName: "Trash Compactor", tag: "Trash Compactor", motif: "wallbot", cardName: "Compactor stub" },
  "OK-Computer-YOUVE-GOT-MAIL": { avatarName: "Inbox Heart", tag: "Inbox Heart", motif: "mail", cardName: "Mail stub" },
  "OK-Computer-ZARDOZ": { avatarName: "Stone Head", tag: "Stone Head", motif: "stone", cardName: "Stone stub" },
  "PHANTOM-FEST-Enter-the-Woo-niverse-A-FACEOFF-30th-Anniversary-Screening--Blowout": { avatarName: "Mirror Switch", tag: "Mirror Switch", motif: "mirror", cardName: "Mirror stub" },
  "Phantom-Fest-AMOGHA-NA-Premiere---YOU-ARE-THE-FILM-Texas-Premiere-Double-Feature": { avatarName: "Double Reel", tag: "Double Reel", motif: "double", cardName: "Double feature stub" },
  "Phantom-Fest-INSECTASY": { avatarName: "Bug Lantern", tag: "Bug Lantern", motif: "bug", cardName: "Bug stub" },
  "Phantom-Fest-REMOTE-Houston-Premiere--QA-with-director-Steven-DeGennaro": { avatarName: "Far Signal", tag: "Far Signal", motif: "remote", cardName: "Remote stub" },
  "Phantom-Fest-SUSPIRIA-with-Live-Score": { avatarName: "Dance of Sighs", tag: "Dance of Sighs", motif: "dance", cardName: "Sigh stub" },
  "Phantom-Fest-YOU-ARE-NOW-ENTERING-THE-CRITTER-DIMENSION": { avatarName: "Critter Door", tag: "Critter Door", motif: "door", cardName: "Critter stub" },
  "Poison-Girl-Presents-DIVA": { avatarName: "Aria Night", tag: "Aria Night", motif: "aria", cardName: "Aria stub" },
  "ROCKY-HORROR-PICTURE-SHOW-with-The-Royal-Mystic-Order-of-CHAOS": { avatarName: "Time Warp Kid", tag: "Time Warp Kid", motif: "lips", cardName: "Warp stub" },
  "STRAIGHT-CIRCLE": { avatarName: "Desert Line", tag: "Desert Line", motif: "circle", cardName: "Circle stub" },
  TANGLES: { avatarName: "Hairpin Hero", tag: "Hairpin Hero", motif: "braid", cardName: "Braid stub" },
  "THE-BULLDOGS-with-Filmmaker-QA": { avatarName: "Pack Leader", tag: "Pack Leader", motif: "bulldog", cardName: "Pack stub" },
  "THE-DEBUT": { avatarName: "Opening Night", tag: "Opening Night", motif: "curtain", cardName: "Debut stub" },
  TUTU: { avatarName: "Tutu Twirl", tag: "Tutu Twirl", motif: "tutu", cardName: "Tutu stub" },
  "UGLY-CRY": { avatarName: "Tearjerker", tag: "Tearjerker", motif: "tear", cardName: "Tear stub" },
  WERWULF: { avatarName: "Moon Howl", tag: "Moon Howl", motif: "wolf", cardName: "Moon stub" },
};

const GENERATED_TAGS = [
  "Fresh Marquee",
  "New Reel Guest",
  "Lobby Premiere",
  "First Showing",
  "Ticket Window",
  "Balcony Debut",
  "Cue Light Kid",
  "Poster Fresh",
];

const GENERATED_MOTIFS = ["spotlight", "reel", "star", "ticket", "clap", "moon", "popcorn", "curtain"];

function hashText(value: string): number {
  let hash = 0;
  for (const char of value) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function movieUnlock(slug: string, title: string): MovieUnlock {
  const known = JANUARY[slug];
  if (known) return { slug, title, ...known };
  const hash = hashText(`${slug}|${title}`);
  const theme = movieTheme({ slug, title });
  const motif = theme === "horror" ? "moon" : theme === "scifi" ? "circuit" : theme === "romance" ? "mail" : GENERATED_MOTIFS[hash % GENERATED_MOTIFS.length];
  const tag = GENERATED_TAGS[hash % GENERATED_TAGS.length];
  return {
    slug,
    title,
    avatarName: `${tag} avatar`,
    tag,
    motif,
    cardName: `${tag} stub`,
  };
}

export function januaryUnlocks(): MovieUnlock[] {
  return Object.entries(JANUARY).map(([slug, item]) => ({ slug, title: slug, ...item }));
}

export function movieAvatarValue(slug: string): string {
  return `movie:${slug}`;
}

export function slugFromAvatar(value?: string | null): string | null {
  if (!value?.startsWith("movie:")) return null;
  const slug = value.slice(6);
  return /^[A-Za-z0-9._-]{2,160}$/.test(slug) ? slug : null;
}
