// "Choose a card to buy from the Stables" (or another stock).
// Shows every card for sale with its cost and how many are left. Click one you can afford to buy it,
// or "Don't buy". The server checks the cost and stock again, so this only has to be helpful.

import type { PlayerView, Send } from "../types";
import { CardView } from "../cards/CardView";
import { useCards } from "../cards/CardLibrary";

interface BuyCardPromptProps {
  prompt: string;
  stock: Record<string, number>; // card id -> how many are left
  me: PlayerView;
  send: Send;
}

export function BuyCardPrompt({ prompt, stock, me, send }: BuyCardPromptProps) {
  const { getCard } = useCards();

  return (
    <div className="choice mine buy">
      <div className="row">
        <strong>{prompt}</strong>
        <span>You have {me.coins} coins.</span>
        <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
          Don't buy
        </button>
      </div>

      <div className="cards">
        {Object.entries(stock).map(([cardId, left]) => {
          const cost = getCard(cardId)?.cost ?? 0;
          const canBuy = left > 0 && cost <= me.coins;
          return (
            <div key={cardId} className="for-sale">
              <CardView cardId={cardId} disabled={!canBuy} onClick={() => send({ type: "choose", cardId })} />
              <span className="small">
                {cost} coins · {left} left
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
