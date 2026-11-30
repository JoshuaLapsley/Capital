// When a card is waiting for a player to choose something, this banner says so.
//   - If it's your choice: the question, e.g. "Choose a card from your hand to trash."
//   - Otherwise: who is choosing.

import type { GameView, PlayerView } from "../types";
import { chooser, isMyChoice } from "../gameHelpers";

interface ChoicePromptProps {
  game: GameView;
  me: PlayerView;
}

export function ChoicePrompt({ game, me }: ChoicePromptProps) {
  if (!game.pendingChoice) return null;

  if (isMyChoice(game, me)) {
    return (
      <div className="choice mine">
        <strong>{game.pendingChoice.prompt}</strong>
        <span>Click a card in your hand below.</span>
      </div>
    );
  }

  return <div className="choice">{chooser(game)?.name} is choosing…</div>;
}
