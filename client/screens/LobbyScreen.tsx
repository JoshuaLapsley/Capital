// Waiting for 4 players. Shows the 4 seats, and a Start button once they're all filled.

import type { GameView, PlayerView, Send } from "../types";
import { OnlineDot } from "../common/OnlineDot";

interface LobbyScreenProps {
  game: GameView;
  me: PlayerView;
  connected: string[]; // ids of players who are online
  send: Send;
}

export function LobbyScreen({ game, me, connected, send }: LobbyScreenProps) {
  const seats = [0, 1, 2, 3].map((i) => game.players[i]); // undefined = empty seat
  const full = game.players.length === 4;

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

      <div className="row">
        <button onClick={() => send({ type: "start" })} disabled={!full}>
          Start game
        </button>
        <button className="quiet" onClick={() => send({ type: "leave" })}>
          Leave
        </button>
      </div>
    </section>
  );
}
