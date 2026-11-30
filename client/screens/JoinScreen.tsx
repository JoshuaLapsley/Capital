// The first screen: type your name to take a seat.

import { useState } from "react";
import type { GameView, Send } from "../types";

interface JoinScreenProps {
  game: GameView;
  send: Send;
}

export function JoinScreen({ game, send }: JoinScreenProps) {
  const [name, setName] = useState("");

  if (game.phase !== "lobby") {
    return <p>A game is in progress. Wait for it to finish.</p>;
  }
  if (game.players.length >= 4) {
    return <p>The game is full (4 players).</p>;
  }

  function join(event: React.FormEvent) {
    event.preventDefault(); // stop the browser reloading the page
    send({ type: "join", name });
  }

  return (
    <form className="join" onSubmit={join}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        maxLength={20}
        autoFocus
      />
      <button>Join</button>
    </form>
  );
}
