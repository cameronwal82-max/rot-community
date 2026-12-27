import { MovieAvatar } from "@/components/MovieAvatar";
import { slugFromAvatar } from "@/lib/movieUnlocks";

export function CharacterMark({ icon, size = 14 }: { icon: string; size?: number }) {
  const gold = "#e4c27a";
  return (
    <svg className="character-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {icon === "bat" ? (
        <path d="M4 18 C8 10 12 14 16 12 C20 14 24 10 28 18 C24 16 22 20 16 22 C10 20 8 16 4 18 Z" fill={gold} />
      ) : icon === "web" ? (
        <>
          <circle cx="16" cy="16" r="10" fill="none" stroke={gold} strokeWidth="1.6" />
          <path d="M16 6 V26 M6 16 H26 M9 9 L23 23 M23 9 L9 23" stroke={gold} strokeWidth="1.2" />
        </>
      ) : icon === "cape" ? (
        <path d="M10 8 H22 L26 24 H6 Z" fill={gold} />
      ) : icon === "star" ? (
        <path d="M16 5 L19 13 H27 L21 18 L23 26 L16 21 L9 26 L11 18 L5 13 H13 Z" fill={gold} />
      ) : icon === "claw" ? (
        <path d="M8 24 L12 8 L16 22 L20 8 L24 24" fill="none" stroke={gold} strokeWidth="2" />
      ) : icon === "mask" ? (
        <path d="M6 14 C10 8 22 8 26 14 C24 22 8 22 6 14 Z" fill="none" stroke={gold} strokeWidth="1.8" />
      ) : icon === "shield" ? (
        <path d="M16 5 L26 9 V16 C26 22 16 27 16 27 C16 27 6 22 6 16 V9 Z" fill="none" stroke={gold} strokeWidth="1.8" />
      ) : icon === "helm" ? (
        <path d="M8 18 C8 10 24 10 24 18 V23 H8 Z" fill="none" stroke={gold} strokeWidth="1.8" />
      ) : icon === "bolt" ? (
        <path d="M18 4 L10 17 H16 L14 28 L24 13 H17 Z" fill={gold} />
      ) : icon === "fist" ? (
        <rect x="9" y="12" width="14" height="12" rx="3" fill={gold} />
      ) : icon === "wave" ? (
        <path d="M5 18 C9 12 13 22 17 16 C21 10 25 20 28 14" fill="none" stroke={gold} strokeWidth="2" />
      ) : icon === "spark" ? (
        <path d="M16 4 L18 13 L27 16 L18 19 L16 28 L14 19 L5 16 L14 13 Z" fill={gold} />
      ) : icon === "leaf" ? (
        <path d="M8 22 C8 10 24 8 24 8 C24 8 22 24 10 24 Z" fill={gold} />
      ) : icon === "rocket" ? (
        <path d="M16 4 L22 16 L16 28 L10 16 Z" fill={gold} />
      ) : icon === "horn" ? (
        <path d="M8 22 L12 8 L16 18 L20 8 L24 22" fill="none" stroke={gold} strokeWidth="2" />
      ) : icon === "hat" ? (
        <path d="M6 20 H26 L22 12 H10 Z M12 12 V8 H20 V12" fill={gold} />
      ) : icon === "staff" ? (
        <path d="M16 4 V28 M10 10 H22" stroke={gold} strokeWidth="2" />
      ) : icon === "grin" ? (
        <>
          <circle cx="16" cy="16" r="11" fill="none" stroke={gold} strokeWidth="1.8" />
          <circle cx="12" cy="13" r="1.5" fill={gold} />
          <circle cx="20" cy="13" r="1.5" fill={gold} />
          <path d="M10 18 C13 23 19 23 22 18" fill="none" stroke={gold} strokeWidth="1.8" />
        </>
      ) : icon === "blades" ? (
        <path d="M8 24 L11 8 M14 24 L16 7 M20 24 L21 8 M25 23 L26 10" stroke={gold} strokeWidth="1.8" />
      ) : icon === "hockey" ? (
        <>
          <path d="M8 10 H24 V20 C24 25 8 25 8 20 Z" fill="none" stroke={gold} strokeWidth="1.8" />
          <circle cx="13" cy="15" r="1.3" fill={gold} />
          <circle cx="19" cy="15" r="1.3" fill={gold} />
        </>
      ) : icon === "blank" ? (
        <path d="M9 9 H23 V22 C23 26 9 26 9 22 Z" fill="none" stroke={gold} strokeWidth="1.8" />
      ) : icon === "ghost" ? (
        <path d="M8 24 V14 C8 8 24 8 24 14 V24 L20 21 L16 24 L12 21 Z" fill="none" stroke={gold} strokeWidth="1.8" />
      ) : icon === "doll" ? (
        <>
          <circle cx="16" cy="12" r="6" fill="none" stroke={gold} strokeWidth="1.8" />
          <path d="M10 20 H22 V27 H10 Z" fill="none" stroke={gold} strokeWidth="1.8" />
        </>
      ) : icon === "fangs" ? (
        <path d="M7 12 H25 L22 24 L19 16 L16 24 L13 16 L10 24 Z" fill={gold} />
      ) : icon === "bolts" ? (
        <>
          <rect x="9" y="10" width="14" height="14" rx="2" fill="none" stroke={gold} strokeWidth="1.8" />
          <path d="M6 14 H9 M23 14 H26 M6 20 H9 M23 20 H26" stroke={gold} strokeWidth="1.8" />
        </>
      ) : icon === "balloon" ? (
        <>
          <circle cx="16" cy="12" r="7" fill="none" stroke={gold} strokeWidth="1.8" />
          <path d="M16 19 V28" stroke={gold} strokeWidth="1.6" />
        </>
      ) : (
        <circle cx="16" cy="16" r="6" fill={gold} />
      )}
    </svg>
  );
}

export function AvatarFace({
  emoji,
  name,
  size = 28,
}: {
  emoji?: string | null;
  name: string;
  size?: number;
}) {
  const movieSlug = slugFromAvatar(emoji);
  if (movieSlug) return <MovieAvatar slug={movieSlug} size={Math.max(18, Math.round(size * 0.86))} />;
  if (emoji?.startsWith("icon:")) return <CharacterMark icon={emoji.slice(5)} size={Math.max(14, Math.round(size * 0.62))} />;
  return <>{emoji || name.slice(0, 1).toUpperCase()}</>;
}
