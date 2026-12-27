"use client";

import { useState } from "react";
import { MovieEmblem } from "@/components/MovieEmblem";
import { PlayerCard } from "@/components/PlayerCard";
import { prestigeFor } from "@/lib/ranks";
import { emblemKey, progressHint, progressUnlocked, type ProgressItem } from "@/lib/progression";
import { assetUrl } from "@/lib/clientApi";
import { designForEmblem } from "@/lib/designCatalog";

export function EmblemPicker({
  username,
  title,
  titleArt = "ticket",
  emblem = "ticket",
  points = 0,
  seen = 0,
  reviews = 0,
  movies = [],
  months = {},
  card = "ticket",
  items,
  equippedId,
  onEquip,
}: {
  username: string;
  title: string;
  titleArt?: string;
  emblem?: string;
  points?: number;
  seen?: number;
  reviews?: number;
  movies?: string[];
  months?: Record<string, number>;
  card?: string;
  items: ProgressItem[];
  equippedId?: string;
  onEquip: (itemId: string) => void;
}) {
  const [hint, setHint] = useState("");
  const prestige = prestigeFor(seen);
  const emblems = items.filter((item) => item.slot === "emblem");
  const seenMovies = new Set(movies);

  function choose(item: ProgressItem) {
    if (!progressUnlocked(item, seen, seenMovies, prestige.prestige, months)) {
      setHint(progressHint(item));
      return;
    }
    setHint("");
    onEquip(item.id);
  }

  return (
    <div className="emblem-picker stack">
      <PlayerCard emblem={emblem || "ticket"} nickname={title || "Director"} firstName={username} card={card || "ticket"} seen={seen} />
      <div className="emblem-grid">
        {emblems.map((item) => {
          const locked = !progressUnlocked(item, seen, seenMovies, prestige.prestige, months);
          const on = equippedId === item.id;
          const design = designForEmblem(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`emblem-cell ${on ? "on" : ""} ${locked ? "locked" : ""}`}
              onClick={() => choose(item)}
              aria-label={locked ? `${item.name}, locked` : item.name}
            >
              {design ? <img className="movie-emblem design-emblem" src={assetUrl(design.emblemSrc)} alt="" width={58} height={58} /> : <MovieEmblem emblem={emblemKey(item.id)} size={58} />}
              {locked ? <span className="emblem-lock" aria-hidden="true">🔒</span> : null}
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>
      {hint ? <p className="hint">{hint}</p> : <p className="hint">Tap a locked emblem to see how to unlock it.</p>}
      <p className="hint">Custom avatar unlocks at 50 movies. Custom title unlocks at 100 movies.</p>
    </div>
  );
}
