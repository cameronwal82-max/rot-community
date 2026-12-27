import { movieUnlock } from "@/lib/movieUnlocks";

const BACKGROUNDS: Record<string, string> = {
  dune: "#c9842a",
  wallbot: "#d8c27a",
  forestbot: "#3f7a45",
  hero: "#d23b4a",
  giant: "#5b7ea6",
  wolf: "#3a2a55",
  bulldog: "#8a5a32",
  mail: "#d76b8a",
  lenses: "#3d6f9a",
  planet: "#2f6f8f",
  ocean: "#1f6f8a",
  hole: "#1a1028",
  warp: "#245a9a",
  monolith: "#2a2a32",
  curtain: "#8b1e2d",
  stage: "#6b2438",
  dance: "#7a1848",
  tutu: "#d76b9a",
  slipper: "#7eb6d9",
  sneaker: "#3d6f4a",
  tiki: "#c46a2a",
  gears: "#8a6a32",
  circuit: "#1f6a62",
  chip: "#2f4f8a",
  terminal: "#1d3d32",
  grid: "#3d5a2a",
  shell: "#3a4f7a",
  lips: "#a12448",
  tear: "#3d6f9a",
  star: "#8b1e2d",
  spotlight: "#c4a35a",
  moon: "#2a2450",
  bug: "#6a8a2a",
  door: "#5a2a6a",
  rain: "#243858",
  origami: "#d8d0c4",
  twins: "#6a3a6a",
  static: "#3a3a42",
  stapler: "#c43b3b",
  puzzle: "#3d6f8a",
  visor: "#4a5560",
  chrome: "#6a7380",
  network: "#2f5a8a",
  stone: "#6a6258",
  mirror: "#4a6a8a",
  double: "#8b3a2d",
  remote: "#3a5a4a",
  aria: "#7a2a48",
  circle: "#8a5a32",
  braid: "#8a4a32",
  tangle: "#6a3a48",
  cave: "#3a3228",
  clap: "#c4a35a",
  mist: "#6a7a8a",
  road: "#5a4a32",
  fist: "#8b1e2d",
  pillar: "#c4a35a",
  megaphone: "#d23b4a",
  train: "#3d5a6a",
};

function art(motif: string) {
  const cream = "#fff4dc";
  const ink = "#2a1014";
  if (motif === "dune") {
    return (
      <>
        <path d="M2 24 C8 16 14 20 20 14 C24 18 28 22 30 24 Z" fill="#f0d48a" />
        <circle cx="23" cy="9" r="3.2" fill="#ffe7a8" />
        <path d="M12 24 L14 18 L16 24" fill="#8a5a22" />
      </>
    );
  }
  if (motif === "wallbot") {
    return (
      <>
        <rect x="8" y="10" width="16" height="12" rx="2" fill="#efe6c8" />
        <rect x="11" y="13" width="4" height="4" fill="#3d6f9a" />
        <rect x="17" y="13" width="4" height="4" fill="#3d6f9a" />
        <rect x="10" y="22" width="4" height="4" fill="#8a6a32" />
        <rect x="18" y="22" width="4" height="4" fill="#8a6a32" />
      </>
    );
  }
  if (motif === "forestbot") {
    return (
      <>
        <circle cx="16" cy="17" r="7" fill="#efe6c8" />
        <circle cx="13.5" cy="16" r="1.4" fill={ink} />
        <circle cx="18.5" cy="16" r="1.4" fill={ink} />
        <path d="M16 6 L19 11 H13 Z" fill="#d8f0c8" />
        <path d="M10 24 C12 20 20 20 22 24" fill="none" stroke="#d8f0c8" strokeWidth="1.4" />
      </>
    );
  }
  if (motif === "hero") {
    return (
      <>
        <circle cx="16" cy="17" r="7.5" fill="#f4efe4" />
        <circle cx="13.2" cy="16" r="1.5" fill={ink} />
        <circle cx="18.8" cy="16" r="1.5" fill={ink} />
        <path d="M13 20.5 Q16 22.5 19 20.5" fill="none" stroke="#8b1e2d" strokeWidth="1.3" />
        <path d="M9 12 Q16 7 23 12" fill="none" stroke="#d23b4a" strokeWidth="2" />
      </>
    );
  }
  if (motif === "giant") {
    return (
      <>
        <rect x="10" y="8" width="12" height="14" rx="3" fill="#d5dee8" />
        <circle cx="13.5" cy="13" r="1.3" fill={ink} />
        <circle cx="18.5" cy="13" r="1.3" fill={ink} />
        <path d="M13 18 H19" stroke="#3d6f9a" strokeWidth="1.4" />
        <rect x="8" y="22" width="16" height="4" rx="1" fill="#8aa0b5" />
      </>
    );
  }
  if (motif === "wolf") {
    return (
      <>
        <path d="M7 20 L10 9 L16 14 L22 9 L25 20 L16 25 Z" fill="#d8c8a0" />
        <circle cx="13" cy="17" r="1.2" fill={ink} />
        <circle cx="19" cy="17" r="1.2" fill={ink} />
        <circle cx="24" cy="8" r="3" fill="#fff4dc" />
      </>
    );
  }
  if (motif === "bulldog") {
    return (
      <>
        <ellipse cx="16" cy="17" rx="8" ry="7" fill="#e0b15a" />
        <ellipse cx="10" cy="14" rx="3" ry="4" fill="#c4893a" />
        <ellipse cx="22" cy="14" rx="3" ry="4" fill="#c4893a" />
        <circle cx="13" cy="16" r="1.2" fill={ink} />
        <circle cx="19" cy="16" r="1.2" fill={ink} />
        <ellipse cx="16" cy="20" rx="2.4" ry="1.6" fill="#8b1e2d" />
      </>
    );
  }
  if (motif === "mail") {
    return (
      <>
        <rect x="6" y="10" width="20" height="13" rx="2" fill={cream} />
        <path d="M6 11 L16 18 L26 11" fill="none" stroke="#8b1e2d" strokeWidth="1.5" />
        <path d="M20 8 C22 6 25 8 23 11 C21 8 18 6 20 8" fill="#d23b4a" />
      </>
    );
  }
  if (motif === "lenses") {
    return (
      <>
        <circle cx="11" cy="16" r="5" fill="none" stroke={cream} strokeWidth="1.8" />
        <circle cx="21" cy="16" r="5" fill="none" stroke={cream} strokeWidth="1.8" />
        <path d="M16 16 H16.2" stroke={cream} strokeWidth="2" />
        <path d="M6 16 H4 M28 16 H26" stroke={cream} strokeWidth="1.6" />
      </>
    );
  }
  if (motif === "planet") {
    return (
      <>
        <circle cx="16" cy="16" r="7" fill="#7ec8e0" />
        <ellipse cx="16" cy="16" rx="11" ry="3.2" fill="none" stroke="#f0d48a" strokeWidth="1.5" />
      </>
    );
  }
  if (motif === "ocean") {
    return (
      <>
        <circle cx="16" cy="15" r="7" fill="#7ec8e0" />
        <path d="M6 22 C10 19 14 25 18 22 C22 19 26 25 28 22" fill="none" stroke={cream} strokeWidth="1.5" />
      </>
    );
  }
  if (motif === "hole") {
    return (
      <>
        <circle cx="16" cy="16" r="8" fill="#050308" />
        <circle cx="16" cy="16" r="8" fill="none" stroke="#f0d48a" strokeWidth="1.6" />
        <circle cx="16" cy="16" r="3" fill="#1a1028" />
      </>
    );
  }
  if (motif === "warp") {
    return (
      <>
        <path d="M16 6 L18.5 13 H26 L20 17.5 L22.5 25 L16 20.5 L9.5 25 L12 17.5 L6 13 H13.5 Z" fill="#9ad0f0" />
        <circle cx="16" cy="16" r="2.2" fill={cream} />
      </>
    );
  }
  if (motif === "monolith") {
    return (
      <>
        <rect x="12" y="6" width="8" height="20" fill="#111114" />
        <rect x="13.2" y="7.2" width="5.6" height="17.6" fill="none" stroke="#f0d48a" strokeWidth="0.8" />
        <circle cx="24" cy="10" r="2" fill={cream} />
      </>
    );
  }
  if (motif === "curtain" || motif === "stage") {
    return (
      <>
        <rect x="6" y="7" width="20" height="18" fill="#6b1524" />
        <path d="M6 7 C12 13 12 19 6 25 M26 7 C20 13 20 19 26 25" fill="none" stroke="#f0d48a" strokeWidth="1.5" />
        {motif === "stage" ? <circle cx="16" cy="16" r="2.4" fill="#ffe7a8" /> : null}
      </>
    );
  }
  if (motif === "dance") {
    return (
      <>
        <circle cx="16" cy="10" r="3" fill={cream} />
        <path d="M16 13 V20 L11 26 M16 20 L22 25 M12 17 H21" fill="none" stroke="#f0d48a" strokeWidth="1.6" />
      </>
    );
  }
  if (motif === "tutu") {
    return (
      <>
        <circle cx="16" cy="9" r="2.6" fill={cream} />
        <path d="M16 12 V16" stroke={cream} strokeWidth="1.5" />
        <path d="M8 20 C12 15 20 15 24 20 L22 24 H10 Z" fill="#f4c4dc" />
      </>
    );
  }
  if (motif === "slipper") {
    return (
      <>
        <path d="M8 20 H20 L24 16 H14 L12 11 H8 Z" fill="#e8f4ff" />
        <path d="M10 20 V23 H18" fill="none" stroke="#f0d48a" strokeWidth="1.3" />
      </>
    );
  }
  if (motif === "sneaker") {
    return (
      <>
        <path d="M7 20 H21 L25 16 H15 L13 12 H8 Z" fill="#f0d48a" />
        <path d="M10 16 H18" stroke="#3d6f4a" strokeWidth="1.3" />
        <circle cx="22" cy="18" r="1.2" fill={cream} />
      </>
    );
  }
  if (motif === "tiki") {
    return (
      <>
        <rect x="9" y="8" width="14" height="17" rx="4" fill="#e0a04a" />
        <circle cx="13" cy="14" r="1.4" fill={ink} />
        <circle cx="19" cy="14" r="1.4" fill={ink} />
        <path d="M12 20 H20" stroke="#8b1e2d" strokeWidth="1.5" />
        <path d="M11 8 L16 4 L21 8" fill="#3f7a45" />
      </>
    );
  }
  if (motif === "gears") {
    return (
      <>
        <circle cx="16" cy="16" r="5" fill="none" stroke="#f0d48a" strokeWidth="2.2" />
        <path d="M16 6 V9 M16 23 V26 M6 16 H9 M23 16 H26 M9 9 L11 11 M21 21 L23 23 M23 9 L21 11 M11 21 L9 23" stroke={cream} strokeWidth="1.6" />
      </>
    );
  }
  if (motif === "circuit") {
    return (
      <>
        <path d="M8 10 H16 V16 H24 V22" fill="none" stroke="#9ef0d8" strokeWidth="1.6" />
        <circle cx="8" cy="10" r="1.6" fill="#f0d48a" />
        <circle cx="24" cy="22" r="1.6" fill="#f0d48a" />
        <rect x="13" y="13" width="6" height="6" fill="#d8fff4" />
      </>
    );
  }
  if (motif === "chip") {
    return (
      <>
        <rect x="10" y="10" width="12" height="12" rx="1" fill="#d5dee8" />
        <path d="M10 13 H7 M10 16 H7 M10 19 H7 M22 13 H25 M22 16 H25 M22 19 H25 M13 10 V7 M16 10 V7 M19 10 V7 M13 22 V25 M16 22 V25 M19 22 V25" stroke="#f0d48a" strokeWidth="1.2" />
      </>
    );
  }
  if (motif === "terminal") {
    return (
      <>
        <rect x="6" y="8" width="20" height="14" rx="2" fill="#0f241c" stroke="#7dcea0" strokeWidth="1.3" />
        <path d="M9 13 H14 M9 17 H18" stroke="#7dcea0" strokeWidth="1.3" />
        <rect x="12" y="23" width="8" height="2" fill="#7dcea0" />
      </>
    );
  }
  if (motif === "grid") {
    return (
      <>
        <path d="M8 8 H24 V24 H8 Z" fill="none" stroke="#d8f0a8" strokeWidth="1.3" />
        <path d="M8 13 H24 M8 18 H24 M13 8 V24 M18 8 V24" stroke="#d8f0a8" strokeWidth="1.1" />
      </>
    );
  }
  if (motif === "shell") {
    return (
      <>
        <circle cx="16" cy="16" r="8" fill="#d5dee8" />
        <path d="M10 14 H22" stroke="#3d6f9a" strokeWidth="2.2" />
        <circle cx="13" cy="18" r="1.2" fill="#2a1014" />
        <circle cx="19" cy="18" r="1.2" fill="#2a1014" />
      </>
    );
  }
  if (motif === "lips") {
    return <path d="M7 16 C11 10 15 13 16 15 C17 13 21 10 25 16 C21 22 11 22 7 16 Z" fill="#ff8aa0" />;
  }
  if (motif === "tear") {
    return (
      <>
        <circle cx="16" cy="13" r="5" fill={cream} />
        <path d="M16 18 C16 18 12 23 16 26 C20 23 16 18 16 18" fill="#9ad0f0" />
      </>
    );
  }
  if (motif === "star") {
    return <path d="M16 6 L18.4 12.5 H25 L19.8 16.4 L21.8 23 L16 19.2 L10.2 23 L12.2 16.4 L7 12.5 H13.6 Z" fill="#f0d48a" />;
  }
  if (motif === "spotlight") {
    return (
      <>
        <path d="M12 8 H20 L26 24 H6 Z" fill="#ffe7a8" opacity="0.9" />
        <circle cx="16" cy="8" r="3" fill={cream} />
      </>
    );
  }
  if (motif === "moon") {
    return (
      <>
        <circle cx="18" cy="15" r="7" fill={cream} />
        <circle cx="21" cy="13" r="6" fill="#2a2450" />
      </>
    );
  }
  if (motif === "bug") {
    return (
      <>
        <ellipse cx="16" cy="17" rx="6" ry="7" fill="#d8e070" />
        <circle cx="16" cy="10" r="3" fill="#f0d48a" />
        <path d="M10 14 L6 11 M22 14 L26 11 M10 20 L6 23 M22 20 L26 23" stroke={cream} strokeWidth="1.3" />
      </>
    );
  }
  if (motif === "door") {
    return (
      <>
        <rect x="10" y="7" width="12" height="18" rx="1" fill="#c9a0e0" />
        <circle cx="19" cy="16" r="1.2" fill="#f0d48a" />
        <path d="M8 25 H24" stroke={cream} strokeWidth="1.4" />
      </>
    );
  }
  if (motif === "rain") {
    return (
      <>
        <path d="M8 12 H24 L22 16 H10 Z" fill="#9ad0f0" />
        <path d="M11 18 V24 M16 18 V25 M21 18 V23" stroke="#9ad0f0" strokeWidth="1.5" />
      </>
    );
  }
  if (motif === "origami") {
    return (
      <>
        <path d="M6 20 L16 8 L26 20 L16 16 Z" fill="#f4efe4" />
        <path d="M16 8 L16 24" stroke="#8b1e2d" strokeWidth="1.2" />
        <circle cx="13" cy="15" r="1" fill="#2a1014" />
        <circle cx="19" cy="15" r="1" fill="#2a1014" />
      </>
    );
  }
  if (motif === "twins") {
    return (
      <>
        <circle cx="12" cy="15" r="4.5" fill={cream} />
        <circle cx="20" cy="15" r="4.5" fill="#f0d48a" />
        <circle cx="11" cy="14.5" r="1" fill={ink} />
        <circle cx="19" cy="14.5" r="1" fill={ink} />
      </>
    );
  }
  if (motif === "static") {
    return (
      <>
        <rect x="7" y="8" width="18" height="14" rx="1" fill="#d5dee8" />
        <circle cx="13" cy="14" r="1.3" fill="#2a1014" />
        <circle cx="19" cy="14" r="1.3" fill="#2a1014" />
        <path d="M12 18 H20" stroke="#8b1e2d" strokeWidth="1.3" />
        <path d="M16 22 V25" stroke="#f0d48a" strokeWidth="1.4" />
      </>
    );
  }
  if (motif === "stapler") {
    return (
      <>
        <rect x="7" y="14" width="18" height="6" rx="1" fill="#f0d48a" />
        <path d="M8 14 L10 10 H22 L24 14" fill="#ffe7a8" />
      </>
    );
  }
  if (motif === "puzzle") {
    return (
      <>
        <path d="M8 10 H15 V13 C17 13 17 16 15 16 V22 H8 Z" fill="#f0d48a" />
        <path d="M16 10 H24 V22 H17 V16 C19 16 19 13 17 13 Z" fill={cream} />
      </>
    );
  }
  if (motif === "visor" || motif === "chrome") {
    return (
      <>
        <rect x="8" y="10" width="16" height="13" rx="3" fill={motif === "chrome" ? "#e8eef4" : "#c5d0da"} />
        <rect x="10" y="14" width="12" height="4" rx="1" fill="#d23b4a" />
      </>
    );
  }
  if (motif === "network") {
    return (
      <>
        <circle cx="10" cy="12" r="2.4" fill="#f0d48a" />
        <circle cx="22" cy="11" r="2.4" fill={cream} />
        <circle cx="16" cy="22" r="2.4" fill="#9ad0f0" />
        <path d="M12 13 L20 12 M11 14 L15 20 M21 13 L17 20" stroke={cream} strokeWidth="1.2" />
      </>
    );
  }
  if (motif === "stone") {
    return (
      <>
        <ellipse cx="16" cy="16" rx="8" ry="9" fill="#cfc6b8" />
        <circle cx="13" cy="15" r="1.3" fill={ink} />
        <circle cx="19" cy="15" r="1.3" fill={ink} />
        <path d="M13 20 H19" stroke="#6a6258" strokeWidth="1.3" />
      </>
    );
  }
  if (motif === "mirror") {
    return (
      <>
        <ellipse cx="16" cy="16" rx="7" ry="9" fill="#d5e4f0" stroke="#f0d48a" strokeWidth="1.4" />
        <path d="M13 12 C15 14 15 18 13 20" fill="none" stroke="#fff" strokeWidth="1.2" />
      </>
    );
  }
  if (motif === "double") {
    return (
      <>
        <rect x="6" y="9" width="12" height="14" rx="1" fill="#f0d48a" />
        <rect x="14" y="11" width="12" height="14" rx="1" fill={cream} />
      </>
    );
  }
  if (motif === "remote") {
    return (
      <>
        <rect x="12" y="6" width="8" height="20" rx="2" fill="#d5dee8" />
        <circle cx="16" cy="11" r="1.5" fill="#d23b4a" />
        <circle cx="16" cy="16" r="1.3" fill="#3d6f9a" />
        <circle cx="16" cy="21" r="1.3" fill="#3d6f9a" />
      </>
    );
  }
  if (motif === "aria") {
    return (
      <>
        <path d="M12 22 V12 C12 8 20 8 20 12 V16" fill="none" stroke="#f0d48a" strokeWidth="1.8" />
        <circle cx="11" cy="22" r="2.4" fill={cream} />
        <circle cx="20" cy="18" r="2.2" fill={cream} />
      </>
    );
  }
  if (motif === "circle") {
    return <circle cx="16" cy="16" r="8" fill="none" stroke="#f0d48a" strokeWidth="2.4" />;
  }
  if (motif === "braid" || motif === "tangle") {
    return (
      <>
        <path d="M10 8 C16 12 16 20 10 24" fill="none" stroke="#f0d48a" strokeWidth="2" />
        <path d="M16 8 C22 12 22 20 16 24" fill="none" stroke={cream} strokeWidth="2" />
        <path d="M22 8 C16 12 16 20 22 24" fill="none" stroke="#e0b15a" strokeWidth="2" />
      </>
    );
  }
  if (motif === "cave") {
    return (
      <>
        <path d="M5 24 C8 10 24 10 27 24 Z" fill="#2a241c" />
        <path d="M12 24 C13 18 19 18 20 24" fill="#f0d48a" />
      </>
    );
  }
  if (motif === "clap") {
    return (
      <>
        <rect x="7" y="14" width="18" height="10" rx="1" fill="#f0d48a" />
        <path d="M7 14 L11 8 H25 L21 14 Z" fill={cream} />
      </>
    );
  }
  if (motif === "mist") {
    return (
      <>
        <circle cx="16" cy="14" r="5" fill={cream} />
        <path d="M8 22 C12 19 14 24 18 21 C21 19 24 23 26 21" fill="none" stroke="#e8f0f4" strokeWidth="1.6" />
      </>
    );
  }
  if (motif === "road") {
    return (
      <>
        <path d="M12 26 L15 8 H17 L20 26 Z" fill="#3a3228" />
        <path d="M16 10 V24" stroke="#f0d48a" strokeWidth="1.2" strokeDasharray="2 2" />
      </>
    );
  }
  if (motif === "fist") {
    return <rect x="9" y="11" width="14" height="12" rx="3" fill="#f0d48a" />;
  }
  if (motif === "pillar") {
    return (
      <>
        <rect x="12" y="8" width="8" height="16" fill="#ffe7a8" />
        <rect x="10" y="6" width="12" height="3" fill="#f0d48a" />
        <rect x="10" y="23" width="12" height="3" fill="#f0d48a" />
      </>
    );
  }
  if (motif === "megaphone") {
    return (
      <>
        <path d="M8 14 H14 L24 9 V23 L14 18 H8 Z" fill="#f0d48a" />
        <rect x="6" y="14" width="3" height="4" fill={cream} />
      </>
    );
  }
  if (motif === "train") {
    return (
      <>
        <rect x="7" y="11" width="18" height="10" rx="2" fill="#f0d48a" />
        <rect x="10" y="13" width="5" height="4" fill="#3d6f9a" />
        <circle cx="11" cy="23" r="2" fill={ink} />
        <circle cx="21" cy="23" r="2" fill={ink} />
      </>
    );
  }
  if (motif === "reel") {
    return (
      <>
        <circle cx="16" cy="16" r="8" fill="none" stroke="#f0d48a" strokeWidth="2" />
        <circle cx="16" cy="16" r="2.2" fill="#f0d48a" />
      </>
    );
  }
  if (motif === "popcorn") {
    return (
      <>
        <path d="M10 15 H22 L20 25 H12 Z" fill="#d23b4a" />
        <circle cx="12" cy="13" r="2.4" fill="#ffe7a8" />
        <circle cx="16" cy="11" r="2.8" fill="#f0d48a" />
        <circle cx="20" cy="13" r="2.4" fill="#ffe7a8" />
      </>
    );
  }
  return (
    <>
      <path d="M7 13 H25 V20 H7 Z" fill="#f0d48a" />
      <circle cx="7" cy="16.5" r="2" fill="#8b1e2d" />
      <circle cx="25" cy="16.5" r="2" fill="#8b1e2d" />
    </>
  );
}

export function MovieAvatar({ slug, title = "", size = 28 }: { slug: string; title?: string; size?: number }) {
  const unlock = movieUnlock(slug, title || slug);
  const motif = unlock.motif;
  const fill = BACKGROUNDS[motif] || "#8b1e2d";
  const clipId = `movie-avatar-${slug.replace(/[^A-Za-z0-9_-]/g, "")}`;
  return (
    <svg className="movie-avatar" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="15" />
        </clipPath>
      </defs>
      <circle cx="16" cy="16" r="15" fill={fill} />
      <g clipPath={`url(#${clipId})`}>{art(motif)}</g>
      <circle cx="16" cy="16" r="15" fill="none" stroke="#f0d48a" strokeWidth="1.4" />
    </svg>
  );
}
