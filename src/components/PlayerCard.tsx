import { MovieEmblem } from "@/components/MovieEmblem";
import { RankEmblem } from "@/components/RankEmblem";
import { prestigeFor } from "@/lib/ranks";

export function PlayerCard({
  emblem = "ticket",
  nickname,
  firstName,
  card = "ticket",
  seen = 0,
}: {
  emblem?: string;
  nickname?: string | null;
  firstName: string;
  card?: string;
  seen?: number;
}) {
  const prestige = prestigeFor(seen);
  const tag = nickname?.trim() || "Director";
  const cardKey = card.startsWith("card-film-") ? "film" : card.replace(/^card-/, "") || "ticket";
  return (
    <div className="player-card">
      <MovieEmblem emblem={emblem || "ticket"} size={46} />
      <div className="player-card-mid">
        <div className={`calling-card-art card-${cardKey}`}>
          <span className="calling-card-mark" aria-hidden="true" />
          <span className="calling-card-nick">{tag}</span>
        </div>
        <strong className="player-card-name">{firstName}</strong>
      </div>
      <div className="player-card-stats">
        <RankEmblem emblem={prestige.emblem} size={26} />
        {prestige.prestige ? <span>Prestige {prestige.prestige}</span> : null}
        <span>{prestige.seen} {prestige.seen === 1 ? "movie" : "movies"}</span>
      </div>
    </div>
  );
}
