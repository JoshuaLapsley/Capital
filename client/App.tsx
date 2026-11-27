import { useEffect, useState } from "react";
import type { ClientMessage, GameView, PlayerView } from "../shared/types";
import { useGame } from "./useGame";
import { BoardView } from "./BoardView";
import { Editor } from "./Editor";
import { BANK_COST, BANK_POWER, BUILDING_ACTIONS_PER_YEAR, HAND_SIZE, POWER_TO_WIN } from "../shared/rules";
import { CARDS } from "../shared/cards";

// Two pages, switched by the URL hash: "#editor" for the board editor, anything else for the game.
export function App() {
  const [page, setPage] = useState(location.hash);
  useEffect(() => {
    const onHash = () => setPage(location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const editor = page === "#editor";

  return (
    <main className={editor ? "wide" : ""}>
      <header>
        <h1>Capital</h1>
        <nav>
          <a href="#" className={editor ? "" : "current"}>Play</a>
          <a href="#editor" className={editor ? "current" : ""}>Board editor</a>
        </nav>
      </header>
      {editor ? <Editor /> : <Play />}
    </main>
  );
}

function Play() {
  const { state, me, error, online, send } = useGame();

  if (!online || !state) return <p>Connecting…</p>;

  return (
    <>
      {error && <p className="error">{error}</p>}
      {!me ? (
        <JoinForm canJoin={state.phase === "lobby"} onJoin={(name) => send({ type: "join", name })} />
      ) : state.phase === "lobby" ? (
        <Lobby state={state} me={me} send={send} />
      ) : (
        <Game state={state} me={me} send={send} />
      )}
    </>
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

function Lobby({ state, me, send }: { state: GameView; me: PlayerView; send: (m: ClientMessage) => void }) {
  const isHost = me.id === state.hostId;
  const [boards, setBoards] = useState<string[]>([]);
  useEffect(() => {
    if (isHost) fetch("/api/boards").then((r) => r.json()).then(setBoards).catch(() => {});
  }, [isHost]);

  return (
    <section>
      <h2>Lobby</h2>
      <PlayerList state={state} me={me} />
      <div className="controls">
        {isHost ? (
          <>
            <label>
              Board{" "}
              <select value={state.board?.name ?? ""} onChange={(e) => send({ type: "selectBoard", name: e.target.value })}>
                {!state.board && <option value="">Choose…</option>}
                {boards.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <button onClick={() => send({ type: "start" })} disabled={state.players.filter((p) => p.connected).length < 2}>
              Start game
            </button>
          </>
        ) : (
          <p>Waiting for the host to start… {state.board && <>Board: <b>{state.board.name}</b></>}</p>
        )}
      </div>
      {state.board && <BoardView board={state.board} />}
    </section>
  );
}

function Game({ state, me, send }: { state: GameView; me: PlayerView; send: (m: ClientMessage) => void }) {
  const current = state.players[state.turn];
  const myTurn = state.phase === "playing" && current.id === me.id;
  const winner = state.players.find((p) => p.id === state.winnerId);
  const bankLeft = state.buildingActions.bank;

  return (
    <section>
      <div className="controls">
        <span className="year">Year {state.year}</span>
        {state.phase === "finished" ? (
          <p className="status">{winner?.name} wins!</p>
        ) : (
          <p className="status">{myTurn ? "Your turn: play a card or use a building" : `${current.name}'s turn`}</p>
        )}
        {me.id === state.hostId && (
          <button className="secondary push-right" onClick={() => send({ type: "reset" })}>Back to lobby</button>
        )}
      </div>

      <div className="controls">
        {/* Disabled when it's not your turn. The server also refuses out-of-turn actions. */}
        <button
          onClick={() => send({ type: "useBuilding", building: "bank" })}
          disabled={!myTurn || me.coins < BANK_COST || bankLeft <= 0}
        >
          Bank: {BANK_COST} coins → {BANK_POWER} power ({bankLeft}/{BUILDING_ACTIONS_PER_YEAR} left)
        </button>
        <button className="secondary" onClick={() => send({ type: "pass" })} disabled={!myTurn}>
          Pass for the year
        </button>
      </div>

      <h3 className="hand-title">
        Your hand <span className="pile-counts">Deck {me.deckCount} · Discard {me.discard.length}</span>
      </h3>
      <div className="hand">
        {me.hand?.length ? (
          me.hand.map((id, i) => (
            <button key={i} className="card" disabled={!myTurn} onClick={() => send({ type: "playCard", index: i })}>
              <span className="card-name">{CARDS[id].name}</span>
              <span className="card-text">{CARDS[id].text}</span>
            </button>
          ))
        ) : (
          <p className="hint">No cards in hand. You'll draw {HAND_SIZE} next year.</p>
        )}
      </div>

      <PlayerList state={state} me={me} />
      {state.board && <BoardView board={state.board} />}
      <ul className="log">
        {[...state.log].reverse().map((line, i) => <li key={i}>{line}</li>)}
      </ul>
    </section>
  );
}

const COLORS = ["#e63946", "#2a9d8f", "#e9c46a", "#457b9d", "#f4a261", "#8338ec"];

function PlayerList({ state, me }: { state: GameView; me: PlayerView }) {
  return (
    <ul className="players">
      {state.players.map((p, i) => (
        <li key={p.id} className={state.phase === "playing" && i === state.turn ? "active" : ""}>
          <span className="token" style={{ background: COLORS[i % COLORS.length] }} />
          {p.name}
          {p.id === me.id && " (you)"}
          {p.id === state.hostId && " ★"}
          {state.phase !== "lobby" && (
            <span className="resources">
              🪙 {p.coins} · 🍞 {p.food} · ⚡ {p.power}/{POWER_TO_WIN} · 🂠 {p.handCount} in hand
            </span>
          )}
          {state.phase === "playing" && p.passed && " · passed"}
          {!p.connected && " · offline"}
        </li>
      ))}
    </ul>
  );
}
