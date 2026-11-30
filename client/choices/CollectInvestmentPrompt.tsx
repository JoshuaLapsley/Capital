// "Choose an investment to take the coins off" (the Bank).
// Shows your investments with the coins on each; click one that has coins to take them.

import type { Investment, Send } from "../types";
import { InvestmentCard } from "../cards/InvestmentCard";

interface CollectInvestmentPromptProps {
  prompt: string;
  investments: Investment[]; // your investments
  send: Send;
}

export function CollectInvestmentPrompt({ prompt, investments, send }: CollectInvestmentPromptProps) {
  return (
    <div className="choice mine buy">
      <strong>{prompt}</strong>
      <div className="cards">
        {investments.map((inv) => (
          <InvestmentCard
            key={inv.cardId}
            investment={inv}
            disabled={inv.coins === 0}
            onClick={() => send({ type: "choose", cardId: inv.cardId })}
          />
        ))}
      </div>
    </div>
  );
}
