import { MovieEmblem } from "@/components/MovieEmblem";
import { RankEmblem } from "@/components/RankEmblem";
import { TitleBanner } from "@/components/TitleBanner";
import { prestigeFor } from "@/lib/ranks";
import { artForTitle } from "@/lib/titleCatalog";

export function PlayerCard({
  emblem = "ticket",
  nickname,
  firstName,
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
  return (
    <div className="player-card">
      <MovieEmblem emblem={emblem || "ticket"} size={46} />
      <div className="player-card-mid">
        <TitleBanner name={tag} art={artForTitle(tag)} />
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
