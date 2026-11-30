// "Choose a card from the trash to gain for free" (e.g. the Midden).
// Shows every card in the trash; click one to take it, or "Don't take anything".

import type { Send } from "../types";
import { CardView } from "../cards/CardView";
import { countCards } from "../table/TrashViewer";

interface GainFromTrashPromptProps {
  prompt: string;
  trash: string[];
  send: Send;
}

export function GainFromTrashPrompt({ prompt, trash, send }: GainFromTrashPromptProps) {
  return (
    <div className="choice mine buy">
      <div className="row">
        <strong>{prompt}</strong>
        <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
          Don't take anything
        </button>
      </div>

      <div className="cards">
        {Object.entries(countCards(trash)).map(([cardId, count]) => (
          <div key={cardId} className="for-sale">
            <CardView cardId={cardId} onClick={() => send({ type: "choose", cardId })} />
            <span className="small">{count} in the trash</span>
          </div>
        ))}
      </div>
    </div>
  );
}
