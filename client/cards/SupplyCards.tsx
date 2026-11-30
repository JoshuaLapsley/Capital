// A stock of cards for sale (e.g. the Stables), each with how many are left.
// Hover a card to see it large.

import { CardView } from "./CardView";

interface SupplyCardsProps {
  stock: Record<string, number>; // card id -> how many are left
}

export function SupplyCards({ stock }: SupplyCardsProps) {
  return (
    <div className="supply">
      {Object.entries(stock).map(([cardId, left]) => (
        <div key={cardId} className={`supply-card ${left === 0 ? "sold-out" : ""}`}>
          <CardView cardId={cardId} size="thumb" />
          <span className="small">×{left}</span>
        </div>
      ))}
    </div>
  );
}
