// When a card or building is waiting for a player to choose something, this shows the question.
//   - If it's your choice: the right controls for that kind of question.
//   - Otherwise: who is choosing.
//
// Each kind of question has its own component:
//   trashFromHand  -> TrashFromHandPrompt   (e.g. Scraps: pick a card from your hand)
//   exchange       -> ExchangePrompt        (e.g. the Bakery: how many coins to spend)

import type { ExchangeDetails, GameView, PlayerView, Send } from "../types";
import { chooser, isMyChoice } from "../gameHelpers";
import { TrashFromHandPrompt } from "./TrashFromHandPrompt";
import { ExchangePrompt } from "./ExchangePrompt";

interface ChoicePromptProps {
  game: GameView;
  me: PlayerView;
  send: Send;
}

export function ChoicePrompt({ game, me, send }: ChoicePromptProps) {
  const choice = game.pendingChoice;
  if (!choice) return null;

  if (!isMyChoice(game, me)) {
    return <div className="choice">{chooser(game)?.name} is choosing…</div>;
  }

  switch (choice.kind) {
    case "trashFromHand":
      return <TrashFromHandPrompt prompt={choice.prompt} send={send} />;
    case "exchange":
      return <ExchangePrompt prompt={choice.prompt} details={choice.details as ExchangeDetails} send={send} />;
  }
}
