// "You may..." on a card (e.g. Golden Sword: "You may pay 2 Coins for +2 Strength and +2 Food.").
// Yes: it happens. No: nothing happens.

import type { Send } from "../types";

interface YesNoPromptProps {
  prompt: string; // the card's name and what it says, e.g. "Golden Sword: You may pay 2 Coins for..."
  send: Send;
}

export function YesNoPrompt({ prompt, send }: YesNoPromptProps) {
  return (
    <div className="choice mine">
      <strong>{prompt}</strong>
      <button onClick={() => send({ type: "choose", yes: true })}>Yes</button>
      <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
        No
      </button>
    </div>
  );
}
