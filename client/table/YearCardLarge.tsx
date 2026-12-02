// This year's year card, large (the picture shows its special condition and rewards).
// Hover over it to see it even larger. Before the first card is flipped (during the draft), an outline.

import { useState } from "react";
import type { YearCard } from "../types";

export function YearCardLarge({ card }: { card: YearCard | null }) {
  const [showLarger, setShowLarger] = useState(false);

  if (!card) {
    return <div className="year-card-large empty">The first year card is flipped when year 1 begins.</div>;
  }

  const description = `Year card ${card.number} (${card.type}): ${card.specialConditions}`;
  return (
    <>
      <img
        className="year-card-large"
        src={`/${card.image}`}
        alt={description}
        title={description}
        onMouseEnter={() => setShowLarger(true)}
        onMouseLeave={() => setShowLarger(false)}
      />
      {showLarger && (
        <div className="preview">
          <img src={`/${card.image}`} alt={description} />
        </div>
      )}
    </>
  );
}
