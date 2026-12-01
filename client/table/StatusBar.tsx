// The line at the top of the table: which year (or draft round) it is, whose turn it is,
// and how many cards are left in each year deck.

import type { GameView, PlayerView } from "../types";
import { isMyTurn, statusText } from "../gameHelpers";

interface StatusBarProps {
  game: GameView;
  me: PlayerView;
}

export function StatusBar({ game, me }: StatusBarProps) {
  const deckSizes = Object.entries(game.yearDeckSizes)
    .map(([deckName, size]) => `${deckName}: ${size}`)
    .join(" · ");

  return (
    <div className="status">
      <span className="badge">{badgeText(game)}</span>
      <strong className={isMyTurn(game, me) ? "mine" : ""}>{statusText(game, me)}</strong>
      <span className="muted">Decks: {deckSizes}</span>
    </div>
  );
}

/** The badge at the start of the line, e.g. "Draft, round 1 of 2", "Year 3", or "Year 3 · Battle". */
function badgeText(game: GameView): string {
  if (game.phase === "draft") return `Draft, round ${game.draft?.round} of 2`;
  if (game.phase === "battle") return `Year ${game.year} · Battle`;
  return `Year ${game.year}`;
}
