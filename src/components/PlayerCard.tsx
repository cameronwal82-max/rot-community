import { MovieEmblem } from "@/components/MovieEmblem";
import { RankEmblem } from "@/components/RankEmblem";
import { TitleBanner } from "@/components/TitleBanner";
import { GamerTicket } from "@/components/GamerTicket";
import { assetUrl } from "@/lib/clientApi";
import { designForCard, designForEmblem, designKey, liveTagNeeded } from "@/lib/designCatalog";
import { prestigeFor } from "@/lib/ranks";
import { artForTitle } from "@/lib/titleCatalog";

export function cardClass(card?: string | null) {
  const id = (card || "card-stub").replace(/^card-/, "");
  if (!id || id === "ticket" || id === "stub") return "card-stub";
  if (id.startsWith("film-") || id === "film") return "card-film";
  if (id.startsWith("design-")) return "card-design";
  return `card-${id}`;
}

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
  const tag = nickname?.trim() || "";
  const design = designForCard(card);
  const emblemDesign = designForEmblem(emblem);
  const showSeparateEmblem = Boolean(emblemDesign && (!design || designKey(emblem) !== design.id));

  if (design) {
    return (
      <div className="player-card calling-card illustrated">
        <img className="calling-card-image" src={assetUrl(design.cardSrc)} alt="" />
        {showSeparateEmblem ? <MovieEmblem emblem={emblem} size={56} /> : null}
        <strong className="player-card-name">{firstName}</strong>
        {liveTagNeeded(tag, card) ? <GamerTicket tag={tag} /> : null}
        <div className="player-card-stats">
          <RankEmblem emblem={prestige.emblem} size={32} />
          {prestige.prestige ? <span>Prestige {prestige.prestige}</span> : null}
          <span>{prestige.seen} {prestige.seen === 1 ? "movie" : "movies"}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`player-card calling-card ${cardClass(card)}`}>
      <MovieEmblem emblem={emblem || "ticket"} size={58} />
      <div className="player-card-mid">
        <TitleBanner name={tag || "Director"} art={artForTitle(tag || "Director")} />
        <strong className="player-card-name">{firstName}</strong>
      </div>
      <div className="player-card-stats">
        <RankEmblem emblem={prestige.emblem} size={32} />
        {prestige.prestige ? <span>Prestige {prestige.prestige}</span> : null}
        <span>{prestige.seen} {prestige.seen === 1 ? "movie" : "movies"}</span>
      </div>
    </div>
  );
}
