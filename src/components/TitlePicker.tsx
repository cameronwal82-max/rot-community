"use client";

import { useMemo, useState } from "react";
import { PlayerCard } from "@/components/PlayerCard";
import { TitleBanner } from "@/components/TitleBanner";
import { unlockMovieName } from "@/lib/format";
import { prestigeFor } from "@/lib/ranks";
import { TITLE_THEMES, titleSets, titleUnlockHint, titleUnlocked, type TitleBanner as TitleItem, type TitleTheme } from "@/lib/titleCatalog";

export function TitlePicker({
  tag,
  username,
  emoji,
  photo,
  color,
  points = 0,
  seenCount = 0,
  seenMovies = [],
  movieUnlocks = [],
  onTag,
}: {
  tag: string;
  username: string;
  emoji: string;
  photo?: string;
  color: string;
  points?: number;
  seenCount?: number;
  seenMovies?: string[];
  movieUnlocks?: { slug: string; title: string; tag: string; motif: string }[];
  onTag: (value: string) => void;
}) {
  const [theme, setTheme] = useState<TitleTheme>("prestige");
  const [page, setPage] = useState(0);
  const movies = useMemo(() => new Set(seenMovies), [seenMovies]);
  const prestige = prestigeFor(seenCount);
  const extraJanuary = movieUnlocks
    .filter((item) => item.slug && item.tag)
    .map((item) => ({
      id: `january-${item.slug}`,
      name: item.tag,
      theme: "january" as const,
      art: item.motif || "ticket",
      movie: item.slug,
    }));
  const sets = titleSets(theme, theme === "january" ? extraJanuary.filter((item) => !["Opening Night", "Moon Howl", "Trash Compactor", "Gentle Giant", "Inbox Heart", "Time Warp Kid"].includes(item.name)) : []);
  const safePage = Math.min(page, Math.max(0, sets.length - 1));
  const current = sets[safePage] ?? [];
  const selected = tag.trim() || "Director";
  const selectedArt = [...TITLE_THEMES.flatMap((item) => titleSets(item.id).flat()), ...extraJanuary].find((item) => item.name === selected)?.art || "ticket";

  function movieName(slug?: string) {
    const title = movieUnlocks.find((item) => item.slug === slug)?.title;
    return title ? unlockMovieName(title) : undefined;
  }

  function choose(item: TitleItem) {
    if (!titleUnlocked(item, seenCount, movies, prestige.prestige)) return;
    onTag(item.name);
  }

  return (
    <div className="title-picker stack">
      <PlayerCard emblem="ticket" nickname={selected} firstName={username} card="ticket" seen={seenCount} />
      <TitleBanner name={selected} art={selectedArt} large />
      <div className="tag-cats">
        {TITLE_THEMES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={theme === item.id ? "on" : ""}
            onClick={() => {
              setTheme(item.id);
              setPage(0);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="title-pager">
        <button className="ghost" type="button" disabled={safePage === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} aria-label="Previous titles">
          ‹
        </button>
        <span className="title-pager-label">
          {safePage + 1} / {Math.max(1, sets.length)}
        </span>
        <button
          className="ghost"
          type="button"
          disabled={safePage >= sets.length - 1}
          onClick={() => setPage((value) => Math.min(sets.length - 1, value + 1))}
          aria-label="Next titles"
        >
          ›
        </button>
      </div>
      <div className="title-set">
        {current.map((item) => {
          const locked = !titleUnlocked(item, seenCount, movies, prestige.prestige);
          return (
            <button
              key={item.id}
              type="button"
              className={`title-choice ${tag === item.name ? "on" : ""} ${locked ? "locked" : ""}`}
              onClick={() => choose(item)}
            >
              <TitleBanner name={item.name} art={item.art} locked={locked} />
              <span className="muted">{locked ? titleUnlockHint(item, movieName(item.movie)) : tag === item.name ? "Equipped" : "Tap to equip"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
