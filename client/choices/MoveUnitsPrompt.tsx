// Moving units (e.g. Horse: "Move a total of 5 spaces."): what the card says, how far you can still go,
// and a button to stop. The moving itself is done by clicking on the board (see BoardTab).
// It's kept small because it sits on the same row as the tabs, so the board doesn't lose any room.

import type { MoveUnitsDetails, Send } from "../types";

interface MoveUnitsPromptProps {
  prompt: string;
  details: MoveUnitsDetails;
  send: Send;
}

export function MoveUnitsPrompt({ prompt, details, send }: MoveUnitsPromptProps) {
  const hasMoved = Object.keys(details.spacesUsed).length > 0;

  return (
    <div className="choice mine moving">
      <strong>{prompt}</strong>
      <span>{whatsLeft(details)}Click a unit, then a lit-up tile (orange costs food).</span>
      <button className="quiet" onClick={() => send({ type: "choose", skip: true })}>
        {hasMoved ? "Done moving" : "Don't move"}
      </button>
    </div>
  );
}

/** How far you can still move, e.g. "3 spaces left. " (Nothing for cards that put a unit straight somewhere.) */
function whatsLeft(details: MoveUnitsDetails): string {
  if (details.totalSpaces !== null) {
    const used = Object.values(details.spacesUsed).reduce((total, spaces) => total + spaces, 0);
    const left = details.totalSpaces - used;
    return `${left} ${left === 1 ? "space" : "spaces"} left. `;
  }
  if (details.spacesEach !== null) return `Up to ${details.spacesEach} spaces each. `;
  return "";
}
