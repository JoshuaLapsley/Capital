// This year's year card, at the top of the table: a small picture of the card, and its special condition.
// Hover over the picture to see the card large. (Nothing shows during the draft, before the first card is flipped.)

import { useState } from "react";
import type { YearCard } from "../types";

export function YearCardTile({ card }: { card: YearCard | null }) {
  const [showLarge, setShowLarge] = useState(false);
  if (!card) return null;

  return (
    <div className="year-card">
      <img
        className="year-card-picture"
        src={`/${card.image}`}
        alt={`Year card ${card.number}`}
        onMouseEnter={() => setShowLarge(true)}
        onMouseLeave={() => setShowLarge(false)}
      />
      <div className="year-card-text">
        <span className="small muted">
          Year card {card.number} · {card.type}
        </span>
        <span className="year-card-rule">{card.specialConditions}</span>
      </div>

      {showLarge && (
        <div className="preview">
          <img src={`/${card.image}`} alt={`Year card ${card.number}`} />
        </div>
      )}
    </div>
  );
}
