// The line at the top of the table: which year (or draft round) it is, whose turn it is,
// how many cards are left in each year deck, and a button to look at the trash.

import type { GameView, PlayerView } from "../types";
import { isMyTurn, statusText } from "../gameHelpers";
import { TrashViewer } from "./TrashViewer";

interface StatusBarProps {
  game: GameView;
  me: PlayerView;
}

export function StatusBar({ game, me }: StatusBarProps) {
  const badge = game.phase === "draft" ? `Draft, round ${game.draft?.round} of 2` : `Year ${game.year}`;
  const deckSizes = Object.entries(game.yearDeckSizes)
    .map(([deckName, size]) => `${deckName}: ${size}`)
    .join(" · ");

  return (
    <div className="status">
      <span className="badge">{badge}</span>
      <strong className={isMyTurn(game, me) ? "mine" : ""}>{statusText(game, me)}</strong>
      <span className="muted">Decks: {deckSizes}</span>
      <TrashViewer trash={game.trash} />
    </div>
  );
}
