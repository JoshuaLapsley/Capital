// The title bar at the top of every screen, with a "New game" button once a game has started.

import type { Send } from "../types";

interface HeaderProps {
  showNewGame: boolean;
  send: Send;
}

export function Header({ showNewGame, send }: HeaderProps) {
  return (
    <header>
      <h1>Capital</h1>
      {showNewGame && (
        <button className="quiet" onClick={() => send({ type: "reset" })}>
          New game
        </button>
      )}
    </header>
  );
}
