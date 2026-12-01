// The line at the top of the table: which year (or draft round) it is, and whose turn it is.
// (The decks are in the right-hand column; see YearColumn.)

import type { GameView, PlayerView } from "../types";
import { isMyTurn, statusText } from "../gameHelpers";

interface StatusBarProps {
  game: GameView;
  me: PlayerView;
}

export function StatusBar({ game, me }: StatusBarProps) {

  return (
    <div className="status">
      <span className="badge">{badgeText(game)}</span>
      <strong className={isMyTurn(game, me) ? "mine" : ""}>{statusText(game, me)}</strong>
    </div>
  );
}

/** The badge at the start of the line, e.g. "Draft, round 1 of 2", "Year 3", or "Year 3 · Battle". */
function badgeText(game: GameView): string {
  if (game.phase === "draft") return `Draft, round ${game.draft?.round} of 2`;
  if (game.phase === "battle") return `Year ${game.year} · Battle`;
  return `Year ${game.year}`;
}
