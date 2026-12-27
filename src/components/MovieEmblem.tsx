import { assetUrl } from "@/lib/clientApi";
import { designForEmblem } from "@/lib/designCatalog";

export function MovieEmblem({ emblem, size = 56 }: { emblem: string; size?: number }) {
  const design = designForEmblem(emblem);
  if (design) {
    return (
      <img
        className={`movie-emblem design-emblem`}
        src={assetUrl(design.emblemSrc)}
        alt=""
        width={size}
        height={size}
      />
    );
  }
  const gold = "#e4c27a";
  const cream = "#fff4dc";
  const red = "#8b1e2d";
  const jewel = emblem.startsWith("jewel");
  const prestige = emblem.startsWith("prestige");
  const goldLook = emblem.startsWith("gold") || jewel || prestige;
  const fill = goldLook ? "#f0d48a" : gold;
  const ring = jewel ? "#f7e7b0" : prestige ? "#ffe7a8" : gold;
  const key = emblem.replace(/^(gold-|jewel-|prestige-)/, "");
  return (
    <svg className={`movie-emblem ${goldLook ? "gold" : ""} ${jewel ? "jewel" : ""} ${prestige ? "prestige" : ""}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={prestige ? "#4a1020" : "#2a1014"} stroke={ring} strokeWidth={jewel ? 3 : 2} />
      {jewel ? (
        <>
          <circle cx="32" cy="6" r="2.2" fill="#9ad7ff" />
          <circle cx="54" cy="22" r="2.2" fill="#ff8aa0" />
          <circle cx="50" cy="48" r="2.2" fill="#9ad7ff" />
          <circle cx="14" cy="48" r="2.2" fill="#ff8aa0" />
          <circle cx="10" cy="22" r="2.2" fill="#9ad7ff" />
        </>
      ) : null}
      {key === "popcorn" ? (
        <>
          <path d="M20 28 H44 L40 50 H24 Z" fill={fill} />
          <circle cx="24" cy="24" r="5" fill={cream} />
          <circle cx="32" cy="20" r="6" fill={cream} />
          <circle cx="40" cy="24" r="5" fill={cream} />
        </>
      ) : key === "reel" ? (
        <>
          <circle cx="32" cy="32" r="14" fill="none" stroke={fill} strokeWidth="3" />
          <circle cx="32" cy="32" r="4" fill={fill} />
          <circle cx="32" cy="20" r="2.4" fill={fill} />
          <circle cx="32" cy="44" r="2.4" fill={fill} />
          <circle cx="20" cy="32" r="2.4" fill={fill} />
          <circle cx="44" cy="32" r="2.4" fill={fill} />
        </>
      ) : key === "clap" ? (
        <>
          <rect x="16" y="28" width="32" height="18" rx="2" fill={fill} />
          <path d="M16 28 L22 18 H48 L42 28 Z" fill={cream} />
          <path d="M24 18 L28 28 M34 18 L38 28" stroke={red} strokeWidth="2" />
        </>
      ) : key === "star" ? (
        <path d="M32 14 L36.5 26 H49 L39 33.5 L43 46 L32 38.5 L21 46 L25 33.5 L15 26 H27.5 Z" fill={fill} />
      ) : key === "spotlight" ? (
        <>
          <path d="M26 16 H38 L46 48 H18 Z" fill={fill} opacity="0.9" />
          <circle cx="32" cy="16" r="5" fill={cream} />
        </>
      ) : key === "curtain" ? (
        <>
          <path d="M16 16 H48 V50 H16 Z" fill={red} />
          <path d="M16 16 C24 26 24 40 16 50 M48 16 C40 26 40 40 48 50" fill="none" stroke={fill} strokeWidth="2.4" />
        </>
      ) : key === "film" ? (
        <>
          <rect x="16" y="18" width="32" height="28" rx="2" fill="none" stroke={fill} strokeWidth="2.4" />
          <path d="M16 24 H48 M16 40 H48" stroke={fill} strokeWidth="2" />
          <path d="M22 18 V46 M42 18 V46" stroke={fill} strokeWidth="2" />
        </>
      ) : key === "marquee" ? (
        <>
          <rect x="14" y="22" width="36" height="22" rx="2" fill="none" stroke={fill} strokeWidth="2.4" />
          <path d="M20 33 H44" stroke={fill} strokeWidth="2.4" />
          <circle cx="22" cy="26" r="1.5" fill={fill} />
          <circle cx="32" cy="26" r="1.5" fill={fill} />
          <circle cx="42" cy="26" r="1.5" fill={fill} />
        </>
      ) : key === "award" || key === "encore" || key === "festival" || key === "legend" ? (
        <>
          <path d="M24 18 H40 V30 C40 38 24 38 24 30 Z" fill={fill} />
          <path d="M28 38 H36 V44 H28 Z" fill={fill} />
          <path d="M22 46 H42" stroke={fill} strokeWidth="3" />
          {key === "legend" ? <path d="M32 12 L34 17 H39 L35 20 L36.5 25 L32 22 L27.5 25 L29 20 L25 17 H30 Z" fill={cream} /> : null}
        </>
      ) : (
        <>
          <path d="M16 24 H48 V40 H16 Z" fill={fill} />
          <circle cx="16" cy="32" r="4" fill={red} />
          <circle cx="48" cy="32" r="4" fill={red} />
          <path d="M24 32 H40" stroke={red} strokeWidth="2.4" />
        </>
      )}
    </svg>
  );
}
