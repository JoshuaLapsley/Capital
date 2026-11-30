// "Choose a card from your hand to trash" (e.g. Scraps).
// The answer is given by clicking a card in your hand (see HandDock), or this button to trash nothing.

import type { Send } from "../types";

interface TrashFromHandPromptProps {
  prompt: string;
  send: Send;
}

export function TrashFromHandPrompt({ prompt, send }: TrashFromHandPromptProps) {
  return (
    <div className="choice mine">
      <strong>{prompt}</strong>
      <span>Click a card in your hand below, or</span>
      <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
        Don't trash a card
      </button>
    </div>
  );
}
