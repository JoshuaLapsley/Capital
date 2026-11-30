// The large picture of a card, shown at the side of the screen while you hover over it.

import type { Card } from "../types";

export function CardPreview({ card }: { card: Card }) {
  return (
    <div className="preview">
      <img src={`/${card.image}`} alt={card.name} />
    </div>
  );
}
