import { useState } from "react";
import type { GameState, Player } from "../shared/types";
import { useGame } from "./useGame";

export function App() {
  const { state, me, error, online, send } = useGame();

  if (!online || !state) return <main><p>Connecting…</p></main>;

  return (
    <main>
      <h1>Capital</h1>
      {error && <p className="error">{error}</p>}
      {!me ? (
        <JoinForm canJoin={state.phase === "lobby"} onJoin={(name) => send({ type: "join", name })} />
      ) : state.phase === "lobby" ? (
        <Lobby state={state} me={me} onStart={() => send({ type: "start" })} />
      ) : (
        <Game state={state} me={me} onRoll={() => send({ type: "roll" })} onReset={() => send({ type: "reset" })} />
      )}
    </main>
  );
}

function JoinForm({ canJoin, onJoin }: { canJoin: boolean; onJoin: (name: string) => void }) {
  const [name, setName] = useState(localStorage.getItem("name") ?? "");
  if (!canJoin) return <p>A game is in progress. Wait for it to finish.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) onJoin(name.trim()); }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={20} autoFocus />
      <button type="submit">Join</button>
    </form>
  );
}

function Lobby({ state, me, onStart }: { state: GameState; me: Player; onStart: () => void }) {
  const isHost = me.id === state.hostId;
  return (
    <section>
      <h2>Lobby</h2>
      <PlayerList state={state} me={me} />
      {isHost ? (
        <button onClick={onStart} disabled={state.players.filter((p) => p.connected).length < 2}>
          Start game
        </button>
      ) : (
        <p>Waiting for the host to start…</p>
      )}
    </section>
  );
}

function Game({ state, me, onRoll, onReset }: { state: GameState; me: Player; onRoll: () => void; onReset: () => void }) {
  const current = state.players[state.turn];
  const myTurn = state.phase === "playing" && current.id === me.id;
  const winner = state.players.find((p) => p.id === state.winnerId);

  return (
    <section>
      <Board state={state} />
      <div className="controls">
        {state.phase === "finished" ? (
          <p className="status">{winner?.name} wins!</p>
        ) : (
          <p className="status">{myTurn ? "Your turn" : `${current.name}'s turn`}</p>
        )}
        {/* Hidden when it's not your turn. The server also ignores out-of-turn rolls. */}
        {myTurn && <button onClick={onRoll}>Roll</button>}
        {state.lastRoll !== null && <span className="die">🎲 {state.lastRoll}</span>}
        {me.id === state.hostId && <button className="secondary" onClick={onReset}>Back to lobby</button>}
      </div>
      <PlayerList state={state} me={me} />
      <ul className="log">
        {[...state.log].reverse().map((line, i) => <li key={i}>{line}</li>)}
      </ul>
    </section>
  );
}

const COLORS = ["#e63946", "#2a9d8f", "#e9c46a", "#457b9d", "#f4a261", "#8338ec"];

function Board({ state }: { state: GameState }) {
  return (
    <div className="board">
      {Array.from({ length: state.boardSize }, (_, i) => (
        <div key={i} className="square">
          <span className="index">{i === 0 ? "GO" : i}</span>
          <div className="tokens">
            {state.players.map((p, pi) =>
              p.position === i ? (
                <span key={p.id} className="token" style={{ background: COLORS[pi % COLORS.length] }} title={p.name} />
              ) : null
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function PlayerList({ state, me }: { state: GameState; me: Player }) {
  return (
    <ul className="players">
      {state.players.map((p, i) => (
        <li key={p.id} className={state.phase === "playing" && i === state.turn ? "active" : ""}>
          <span className="token" style={{ background: COLORS[i % COLORS.length] }} />
          {p.name}
          {p.id === me.id && " (you)"}
          {p.id === state.hostId && " ★"}
          {state.phase !== "lobby" && ` · lap ${p.laps}`}
          {!p.connected && " · offline"}
        </li>
      ))}
    </ul>
  );
}
