// When a card is waiting for a player to choose something, this banner says so.
//   - If it's your choice: the question, e.g. "Choose a card from your hand to trash.",
//     and a button to choose nothing instead.
//   - Otherwise: who is choosing.

import type { GameView, PlayerView, Send } from "../types";
import { chooser, isMyChoice } from "../gameHelpers";

interface ChoicePromptProps {
  game: GameView;
  me: PlayerView;
  send: Send;
}

export function ChoicePrompt({ game, me, send }: ChoicePromptProps) {
  if (!game.pendingChoice) return null;

  if (isMyChoice(game, me)) {
    return (
      <div className="choice mine">
        <strong>{game.pendingChoice.prompt}</strong>
        <span>Click a card in your hand below, or</span>
        <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
          Don't trash a card
        </button>
      </div>
    );
  }

  return <div className="choice">{chooser(game)?.name} is choosing…</div>;
}
