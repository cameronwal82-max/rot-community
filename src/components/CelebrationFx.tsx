"use client";

import { useEffect } from "react";
import type { CelebrationKind } from "@/lib/celebration";

export type Celebration = {
  id: number;
  kind: CelebrationKind;
  label: string;
};

export function CelebrationFx({ celebration, onDismiss }: { celebration: Celebration | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(onDismiss, 1800);
    return () => window.clearTimeout(timer);
  }, [celebration, onDismiss]);

  if (!celebration) return null;
  return (
    <div className={`celebrate celebrate-${celebration.kind}`} role="status">
      {celebration.kind === "popcorn"
        ? Array.from({ length: 16 }, (_, index) => (
            <span key={`${celebration.id}-${index}`} className={`popcorn-bit popcorn-${index % 8}`}>
              🍿
            </span>
          ))
        : null}
      {celebration.kind === "spotlight" ? (
        <div className="spotlight-stage">
          <div className="spotlight-beam" />
          <svg className="spotlight-symbol" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="22" fill="none" stroke="#fff4dc" strokeWidth="3" />
            <circle cx="32" cy="32" r="6" fill="#fff4dc" />
            <circle cx="32" cy="16" r="3.2" fill="#fff4dc" />
            <circle cx="32" cy="48" r="3.2" fill="#fff4dc" />
            <circle cx="16" cy="32" r="3.2" fill="#fff4dc" />
            <circle cx="48" cy="32" r="3.2" fill="#fff4dc" />
            <rect x="8" y="28" width="8" height="8" rx="1" fill="#e4c27a" />
            <rect x="48" y="28" width="8" height="8" rx="1" fill="#e4c27a" />
          </svg>
        </div>
      ) : null}
      {celebration.kind === "star" ? (
        <div className="fame-star">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <path
              d="M60 8 L72 44 H110 L80 66 L92 104 L60 82 L28 104 L40 66 L10 44 H48 Z"
              fill="#c4a35a"
              stroke="#fff4dc"
              strokeWidth="3"
            />
          </svg>
          <strong>{celebration.label}</strong>
        </div>
      ) : null}
      <button className="celebrate-close" type="button" onClick={onDismiss}>
        Close
      </button>
    </div>
  );
}
