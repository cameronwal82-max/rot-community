function BannerMark({ art }: { art: string }) {
  const cream = "#fff4dc";
  const gold = "#f0d48a";
  const ink = "#2a1014";
  if (art === "popcorn") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M18 28 H46 L42 52 H22 Z" fill="#c43b3b" />
        <path d="M22 28 H26 V52 H22 Z M30 28 H34 V52 H30 Z M38 28 H42 V52 H38 Z" fill={cream} />
        <circle cx="24" cy="24" r="6" fill={gold} />
        <circle cx="33" cy="18" r="7" fill="#ffe7a8" />
        <circle cx="42" cy="24" r="6" fill={gold} />
      </svg>
    );
  }
  if (art === "clap") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="12" y="28" width="40" height="22" rx="3" fill={gold} />
        <path d="M12 28 L20 14 H52 L44 28 Z" fill={cream} />
        <path d="M22 14 L28 28 M34 14 L40 28" stroke="#8b1e2d" strokeWidth="3" />
      </svg>
    );
  }
  if (art === "star") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 10 L37 24 H52 L40 33 L45 48 L32 39 L19 48 L24 33 L12 24 H27 Z" fill={gold} />
        <circle cx="32" cy="30" r="4" fill="#8b1e2d" />
      </svg>
    );
  }
  if (art === "marquee") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="18" width="44" height="28" rx="3" fill="#3a1018" stroke={gold} strokeWidth="3" />
        <circle cx="18" cy="24" r="2" fill={gold} />
        <circle cx="32" cy="24" r="2" fill={gold} />
        <circle cx="46" cy="24" r="2" fill={gold} />
        <path d="M18 36 H46" stroke={cream} strokeWidth="3" />
      </svg>
    );
  }
  if (art === "reel") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="18" fill="none" stroke={gold} strokeWidth="4" />
        <circle cx="32" cy="32" r="5" fill={gold} />
        <circle cx="32" cy="18" r="3" fill={cream} />
        <circle cx="32" cy="46" r="3" fill={cream} />
        <circle cx="18" cy="32" r="3" fill={cream} />
        <circle cx="46" cy="32" r="3" fill={cream} />
      </svg>
    );
  }
  if (art === "curtain") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="10" width="44" height="44" fill="#8b1e2d" />
        <path d="M10 10 C22 24 22 40 10 54 M54 10 C42 24 42 40 54 54" fill="none" stroke={gold} strokeWidth="3" />
        <path d="M28 18 H36 V46 H28 Z" fill="#5c1520" />
      </svg>
    );
  }
  if (art === "gold") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M20 16 H44 V30 C44 40 20 40 20 30 Z" fill={gold} />
        <path d="M28 40 H36 V46 H28 Z" fill={gold} />
        <path d="M18 48 H46" stroke={cream} strokeWidth="4" />
        <path d="M32 8 L34 13 H40 L35 16 L37 22 L32 18 L27 22 L29 16 L24 13 H30 Z" fill={cream} />
      </svg>
    );
  }
  if (art === "mask") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 28 C18 14 46 14 52 28 C48 46 16 46 12 28 Z" fill="#3d8f4a" />
        <ellipse cx="24" cy="28" rx="5" ry="6" fill={ink} />
        <ellipse cx="40" cy="28" rx="5" ry="6" fill={ink} />
        <path d="M24 38 C30 44 36 44 42 38" fill="none" stroke={cream} strokeWidth="3" />
      </svg>
    );
  }
  if (art === "car") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 36 L18 24 H40 L50 36 H54 V44 H10 V36 Z" fill="#e4c27a" />
        <circle cx="20" cy="44" r="5" fill={ink} />
        <circle cx="44" cy="44" r="5" fill={ink} />
        <rect x="22" y="26" width="14" height="8" fill="#7eb6d9" />
      </svg>
    );
  }
  if (art === "moon") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="34" cy="30" r="14" fill={cream} />
        <circle cx="40" cy="26" r="12" fill="#1a0c18" />
        <circle cx="18" cy="18" r="2" fill={gold} />
        <circle cx="48" cy="46" r="1.6" fill={gold} />
      </svg>
    );
  }
  if (art === "ghost") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M18 46 V28 C18 16 46 16 46 28 V46 L40 40 L34 46 L28 40 L22 46 Z" fill={cream} />
        <circle cx="26" cy="30" r="3" fill={ink} />
        <circle cx="38" cy="30" r="3" fill={ink} />
      </svg>
    );
  }
  if (art === "blades") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M18 46 L28 14 L32 46 Z" fill="#c9c2b2" />
        <path d="M30 46 L40 12 L44 46 Z" fill="#efe6d2" />
        <path d="M42 46 L50 18 L54 46 Z" fill="#c9c2b2" />
        <rect x="16" y="44" width="36" height="6" rx="2" fill="#6b3a22" />
      </svg>
    );
  }
  if (art === "hockey") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 18 H48 V40 C48 50 16 50 16 40 Z" fill="#f4efe4" />
        <path d="M22 28 H28 M36 28 H42" stroke={ink} strokeWidth="3" />
        <path d="M24 38 H40" stroke="#8b1e2d" strokeWidth="3" />
      </svg>
    );
  }
  if (art === "balloon") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="32" cy="26" rx="12" ry="15" fill="#d23b4a" />
        <path d="M32 41 V54" stroke={cream} strokeWidth="2" />
        <circle cx="28" cy="22" r="2" fill={cream} />
      </svg>
    );
  }
  if (art === "bat") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 34 C16 18 24 28 32 22 C40 28 48 18 56 34 C48 30 44 40 32 44 C20 40 16 30 8 34 Z" fill={gold} />
      </svg>
    );
  }
  if (art === "web") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="18" fill="none" stroke={cream} strokeWidth="2" />
        <path d="M32 12 V52 M12 32 H52 M18 18 L46 46 M46 18 L18 46" stroke={gold} strokeWidth="2" />
      </svg>
    );
  }
  if (art === "claw") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 48 L24 14 L32 44 L40 14 L48 48" fill="none" stroke={gold} strokeWidth="4" />
      </svg>
    );
  }
  if (art === "burst") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 8 L36 24 L52 16 L42 30 L58 34 L42 38 L52 52 L36 42 L32 58 L28 42 L12 52 L22 38 L6 34 L22 30 L12 16 L28 24 Z" fill={gold} />
      </svg>
    );
  }
  if (art === "visor" || art === "robot") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="14" y="18" width="36" height="28" rx="6" fill="#8aa0b5" />
        <rect x="18" y="26" width="28" height="8" rx="2" fill="#d23b4a" />
        <circle cx="24" cy="40" r="2" fill={ink} />
        <circle cx="40" cy="40" r="2" fill={ink} />
      </svg>
    );
  }
  if (art === "warp") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 10 L38 26 H54 L42 36 L46 52 L32 42 L18 52 L22 36 L10 26 H26 Z" fill="#7eb6d9" />
        <circle cx="32" cy="32" r="5" fill={cream} />
      </svg>
    );
  }
  if (art === "dune") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M6 46 C18 28 28 38 40 24 C48 34 54 40 58 46 Z" fill="#e0b15a" />
        <circle cx="46" cy="18" r="6" fill="#ffe7a8" />
      </svg>
    );
  }
  if (art === "gears") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="10" fill="none" stroke={gold} strokeWidth="4" />
        <path d="M32 10 V18 M32 46 V54 M10 32 H18 M46 32 H54 M16 16 L22 22 M42 42 L48 48 M48 16 L42 22 M22 42 L16 48" stroke={cream} strokeWidth="3" />
      </svg>
    );
  }
  if (art === "mail") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="18" width="44" height="28" rx="3" fill={cream} />
        <path d="M10 20 L32 36 L54 20" fill="none" stroke="#8b1e2d" strokeWidth="3" />
      </svg>
    );
  }
  if (art === "lips") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 32 C20 20 28 24 32 28 C36 24 44 20 52 32 C44 42 20 42 12 32 Z" fill="#d23b4a" />
        <path d="M18 32 H46" stroke="#7a1524" strokeWidth="2" />
      </svg>
    );
  }
  if (art === "hazard") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 10 L56 50 H8 Z" fill={gold} />
        <path d="M32 24 V36" stroke={ink} strokeWidth="4" />
        <circle cx="32" cy="42" r="2.4" fill={ink} />
      </svg>
    );
  }
  if (art === "wave") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 36 C16 24 24 24 32 36 C40 48 48 48 56 36" fill="none" stroke={gold} strokeWidth="4" />
        <path d="M8 46 C16 34 24 34 32 46 C40 58 48 58 56 46" fill="none" stroke={cream} strokeWidth="3" />
      </svg>
    );
  }
  if (art === "streaks") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 44 L28 16 H36 L18 44 Z" fill={gold} />
        <path d="M24 48 L42 18 H50 L32 48 Z" fill="#d23b4a" />
        <path d="M38 50 L52 28 H58 L46 50 Z" fill={cream} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 24 H54 V42 H10 Z" fill={gold} />
      <circle cx="10" cy="33" r="5" fill="#8b1e2d" />
      <circle cx="54" cy="33" r="5" fill="#8b1e2d" />
      <path d="M22 33 H42" stroke="#8b1e2d" strokeWidth="3" />
    </svg>
  );
}

export function TitleBanner({
  name,
  art,
  large = false,
  compact = false,
  locked = false,
}: {
  name: string;
  art: string;
  large?: boolean;
  compact?: boolean;
  locked?: boolean;
}) {
  return (
    <span className={`title-banner art-${art} ${large ? "large" : ""} ${compact ? "compact" : ""} ${locked ? "locked" : ""}`}>
      <span className="title-banner-art" aria-hidden="true">
        <BannerMark art={art} />
      </span>
      <span className="title-banner-text">{name}</span>
      {locked ? <span className="title-banner-lock" aria-hidden="true">🔒</span> : null}
    </span>
  );
}
