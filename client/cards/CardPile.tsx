// A pile of cards (a deck, a discard pile, a hand, the year cards...), drawn as a stack of card backs
// with how many there are on top, and what it is underneath, e.g.  [ 12 ]  Deck
//
// A discard pile is face up, so give it topCardId to show its top card instead of a back.
// An empty pile is a dashed outline.

import { CardBack } from "./CardBack";
import { CardView } from "./CardView";

interface CardPileProps {
  count: number;
  label: string;
  size?: "small" | "medium" | "large";
  topCardId?: string; // face up: the card on top (e.g. the last card discarded)
}

export function CardPile({ count, label, size = "medium", topCardId }: CardPileProps) {
  return (
    <div className={`pile ${size}`} title={`${label}: ${count}`}>
      <div className={`pile-stack ${count > 1 ? "stacked" : ""}`}>
        {count === 0 ? <div className="pile-empty" /> : topCardId ? <CardView cardId={topCardId} size="thumb" /> : <CardBack />}
        <span className="pile-count">{count}</span>
      </div>
      <span className="pile-label">{label}</span>
    </div>
  );
}
