// The small Undo and New game buttons, in the top right corner of the table.
//   Undo      - go back to how the game was before the last action (anyone can press it)
//   New game  - start again with the same players (asks first, because the current game is lost)

import type { Send } from "../types";

interface GameControlsProps {
  canUndo: boolean; // is there anything to undo?
  send: Send;
}

export function GameControls({ canUndo, send }: GameControlsProps) {
  function startNewGame() {
    const sure = window.confirm("Start a new game? The current game will be lost.");
    if (sure) send({ type: "reset" });
  }

  return (
    <div className="game-controls">
      <button className="quiet" onClick={() => send({ type: "undo" })} disabled={!canUndo}>
        ↶ Undo
      </button>
      <button className="quiet" onClick={startNewGame}>
        New game
      </button>
    </div>
  );
}
