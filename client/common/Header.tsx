// The title bar at the top of every screen. Once a game has started it has:
//   Undo      - go back to how the game was before the last action (anyone can press it)
//   New game  - start again with the same players

import type { Send } from "../types";

interface HeaderProps {
  inGame: boolean; // show the game buttons?
  canUndo: boolean; // is there anything to undo?
  send: Send;
}

export function Header({ inGame, canUndo, send }: HeaderProps) {
  return (
    <header>
      <h1>Capital</h1>
      {inGame && (
        <div className="header-buttons">
          <button className="quiet" onClick={() => send({ type: "undo" })} disabled={!canUndo}>
            ↶ Undo
          </button>
          <button className="quiet" onClick={() => send({ type: "reset" })}>
            New game
          </button>
        </div>
      )}
    </header>
  );
}
