export function RankEmblem({ emblem, size = 18 }: { emblem: string; size?: number }) {
  const gold = "#e4c27a";
  const red = "#8b1e2d";
  return (
    <svg className="rank-emblem" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill={red} stroke={gold} strokeWidth="1.5" />
      {emblem === "reel" ? (
        <>
          <circle cx="16" cy="16" r="8" fill="none" stroke={gold} strokeWidth="1.6" />
          <circle cx="16" cy="16" r="2.2" fill={gold} />
          <circle cx="16" cy="9.5" r="1.5" fill={gold} />
          <circle cx="16" cy="22.5" r="1.5" fill={gold} />
          <circle cx="9.5" cy="16" r="1.5" fill={gold} />
          <circle cx="22.5" cy="16" r="1.5" fill={gold} />
        </>
      ) : emblem === "clap" ? (
        <>
          <rect x="8" y="13" width="16" height="10" rx="1.5" fill={gold} />
          <path d="M8 13 L11 8 H24 L21 13 Z" fill="#fff4dc" />
          <path d="M12 8 L14.5 13 M17 8 L19.5 13" stroke={red} strokeWidth="1.2" />
        </>
      ) : emblem === "star" ? (
        <path d="M16 7.5 L18.2 13.2 H24.2 L19.4 16.7 L21.2 22.5 L16 19.1 L10.8 22.5 L12.6 16.7 L7.8 13.2 H13.8 Z" fill={gold} />
      ) : emblem === "marquee" ? (
        <>
          <rect x="7" y="10" width="18" height="12" rx="1.5" fill="none" stroke={gold} strokeWidth="1.6" />
          <path d="M10 16 H22" stroke={gold} strokeWidth="1.6" />
          <circle cx="11" cy="12.4" r="0.8" fill={gold} />
          <circle cx="16" cy="12.4" r="0.8" fill={gold} />
          <circle cx="21" cy="12.4" r="0.8" fill={gold} />
        </>
      ) : (
        <>
          <path d="M8 12 H24 V20 H8 Z" fill={gold} />
          <circle cx="8" cy="16" r="2" fill={red} />
          <circle cx="24" cy="16" r="2" fill={red} />
          <path d="M12 16 H20" stroke={red} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}
