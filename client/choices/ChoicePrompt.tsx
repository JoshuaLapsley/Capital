// When a card or building is waiting for a player to choose something, this shows the question.
//   - If it's your choice: the right controls for that kind of question.
//   - Otherwise: who is choosing.
//
// Each kind of question has its own component:
//   trashFromHand  -> TrashFromHandPrompt   (e.g. Scraps: pick a card from your hand)
//   exchange       -> ExchangePrompt        (e.g. the Bakery: how many coins to spend)
//   buyCard        -> BuyCardPrompt         (e.g. the Stables or Market: which card to buy)
//   gainFromTrash  -> GainFromTrashPrompt   (e.g. the Midden: which card to take from the trash)
//   collectInvestment -> CollectInvestmentPrompt (the Bank: which investment to take the coins off)
//   yesNo          -> YesNoPrompt           ("You may..." on a card, e.g. Golden Sword)
//   moveUnits      -> MoveUnitsPrompt       (e.g. Horse: move units on the board)

import type { BuyCardDetails, ExchangeDetails, GameView, MoveUnitsDetails, PlayerView, Send } from "../types";
import { chooser, isMyChoice } from "../gameHelpers";
import { TrashFromHandPrompt } from "./TrashFromHandPrompt";
import { ExchangePrompt } from "./ExchangePrompt";
import { BuyCardPrompt } from "./BuyCardPrompt";
import { GainFromTrashPrompt } from "./GainFromTrashPrompt";
import { CollectInvestmentPrompt } from "./CollectInvestmentPrompt";
import { YesNoPrompt } from "./YesNoPrompt";
import { MoveUnitsPrompt } from "./MoveUnitsPrompt";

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
    case "buyCard": {
      const { from, free = false } = choice.details as BuyCardDetails;
      return (
        <BuyCardPrompt
          prompt={choice.prompt}
          stock={game.supplies[from] ?? {}}
          prices={game.prices[from] ?? {}}
          free={free}
          me={me}
          send={send}
        />
      );
    }
    case "gainFromTrash":
      return <GainFromTrashPrompt prompt={choice.prompt} trash={game.trash} send={send} />;
    case "yesNo":
      return <YesNoPrompt prompt={choice.prompt} send={send} />;
    case "moveUnits":
      return <MoveUnitsPrompt prompt={choice.prompt} details={choice.details as MoveUnitsDetails} send={send} />;
    case "collectInvestment":
      return <CollectInvestmentPrompt prompt={choice.prompt} investments={me.investments} send={send} />;
  }
}
