// Waiting for 4 players. Shows the 4 seats, which board to play on, and the Start buttons once the seats are filled:
//   "Start game"                                  -> the opening draft first
//   "Start game with random starting cards."      -> skip the draft; everyone gets 4 random Year 0-4 cards

import { useState } from "react";
import type { GameView, PlayerView, Send } from "../types";
import { OnlineDot } from "../common/OnlineDot";
import { BoardPicker } from "./BoardPicker";

interface LobbyScreenProps {
  game: GameView;
  me: PlayerView;
  connected: string[]; // ids of players who are online
  send: Send;
}

export function LobbyScreen({ game, me, connected, send }: LobbyScreenProps) {
  const seats = [0, 1, 2, 3].map((i) => game.players[i]); // undefined = empty seat
  const full = game.players.length === 4;
  const [boardId, setBoardId] = useState("classic"); // which board to play on

  return (
    <section className="panel lobby">
      <h2>Waiting for 4 players</h2>

      <ol>
        {seats.map((player, i) => (
          <li key={i}>
            {player ? (
              <>
                <OnlineDot online={connected.includes(player.id)} /> {player.name} {player.id === me.id && "(you)"}
              </>
            ) : (
              <span className="muted">empty seat</span>
            )}
          </li>
        ))}
      </ol>

      <BoardPicker boardId={boardId} onChange={setBoardId} />

      <div className="row">
        <button onClick={() => send({ type: "start", boardId })} disabled={!full}>
          Start game
        </button>
        <button onClick={() => send({ type: "startRandom", boardId })} disabled={!full}>
          Start game with random starting cards.
        </button>
        <button className="quiet" onClick={() => send({ type: "leave" })}>
          Leave
        </button>
      </div>
    </section>
  );
}
