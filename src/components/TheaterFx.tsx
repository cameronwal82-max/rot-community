"use client";

import { themeParticles, type MovieTheme } from "@/lib/movieTheme";

export type FxBurst = {
  id: number;
  theme: MovieTheme;
  kind: "tickets" | "calendar" | "going";
};

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function TheaterFx({ burst }: { burst: FxBurst | null }) {
  if (!burst) return null;
  const particles = themeParticles(burst.theme);
  return (
    <div className={`theater-fx theme-${burst.theme}`} aria-hidden="true">
      {burst.kind === "tickets" ? (
        <div className="ticket-machine">
          <div className="machine-top">ROT</div>
          <div className="machine-slot" />
          <div className="printed-ticket">
            <span>Admit one</span>
            <strong>ROT</strong>
          </div>
        </div>
      ) : null}
      {Array.from({ length: burst.kind === "tickets" ? 7 : 4 }, (_, index) => (
        <span key={`ticket-${burst.id}-${index}`} className={`fly-ticket fly-${index}`}>
          🎟️
        </span>
      ))}
      {particles.map((particle, index) => (
        <span key={`bit-${burst.id}-${index}`} className={`fx-particle particle-${index}`}>
          {particle}
        </span>
      ))}
      <span className="fx-popcorn">🍿</span>
      <span className="fx-reel">🎞️</span>
    </div>
  );
}
