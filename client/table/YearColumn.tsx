// The right-hand column: this year's year card, large, and the piles of cards still to come:
// the year cards, and the three decks the Market and the draft deal from.

import type { GameView } from "../types";
import { CardPile } from "../cards/CardPile";
import { YearCardLarge } from "./YearCardLarge";

/** The decks' names as the game knows them -> how they're shown here. */
const DECK_LABELS: Record<string, string> = { "year 0-4": "Year 0-4", "year 5-8": "Year 5-8", "year 9+": "Year 9+" };

export function YearColumn({ game }: { game: GameView }) {
  return (
    <aside className="year-column">
      <YearCardLarge card={game.yearCardDetails} />

      <div className="piles">
        <CardPile count={game.yearCardsLeft} label="Year cards" />
      </div>
      <div className="piles">
        {Object.entries(game.yearDeckSizes).map(([deckName, size]) => (
          <CardPile key={deckName} count={size} label={DECK_LABELS[deckName] ?? deckName} size="small" />
        ))}
      </div>
    </aside>
  );
}
