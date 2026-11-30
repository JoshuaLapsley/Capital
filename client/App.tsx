// The whole page. Which screen you see depends on the game's phase:
//   lobby -> draft -> playing -> finished

import { useState } from "react";
import { useGame } from "./useGame";
import type { Action, Card, GameView, PlayerView } from "./types";

type Send = (action: Action) => void;
type Cards = Record<string, Card>;

export function App() {
  const { game, cards, me, connected, error, online, send } = useGame();
  const [preview, setPreview] = useState<string | null>(null); // card id being hovered

  if (!online || !game) return <main className="center">Connecting to the server…</main>;

  return (
    <main>
      <header>
        <h1>Capital</h1>
        {me && game.phase !== "lobby" && (
          <button className="quiet" onClick={() => send({ type: "reset" })}>New game</button>
        )}
      </header>
      {error && <p className="error">{error}</p>}

      {!me ? (
        <JoinScreen game={game} send={send} />
      ) : game.phase === "lobby" ? (
        <Lobby game={game} me={me} connected={connected} send={send} />
      ) : (
        <Table game={game} me={me} cards={cards} connected={connected} send={send} setPreview={setPreview} />
      )}

      {preview && cards[preview] && (
        <div className="preview">
          <img src={`/${cards[preview].image}`} alt={cards[preview].name} />
        </div>
      )}
    </main>
  );
}

// ---------- Joining ----------

function JoinScreen({ game, send }: { game: GameView; send: Send }) {
  const [name, setName] = useState("");
  if (game.phase !== "lobby") return <p>A game is in progress. Wait for it to finish.</p>;
  if (game.players.length >= 4) return <p>The game is full (4 players).</p>;
  return (
    <form
      className="join"
      onSubmit={(e) => {
        e.preventDefault();
        send({ type: "join", name });
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={20} autoFocus />
      <button>Join</button>
    </form>
  );
}

function Lobby({ game, me, connected, send }: { game: GameView; me: PlayerView; connected: string[]; send: Send }) {
  const seats = [0, 1, 2, 3].map((i) => game.players[i]);
  return (
    <section className="panel lobby">
      <h2>Waiting for 4 players</h2>
      <ol>
        {seats.map((p, i) => (
          <li key={i}>
            {p ? (
              <>
                <Dot on={connected.includes(p.id)} /> {p.name} {p.id === me.id && "(you)"}
              </>
            ) : (
              <span className="muted">empty seat</span>
            )}
          </li>
        ))}
      </ol>
      <div className="row">
        <button onClick={() => send({ type: "start" })} disabled={game.players.length !== 4}>
          Start game
        </button>
        <button className="quiet" onClick={() => send({ type: "leave" })}>Leave</button>
      </div>
    </section>
  );
}

// ---------- The game table (draft, playing, finished) ----------

interface TableProps {
  game: GameView;
  me: PlayerView;
  cards: Cards;
  connected: string[];
  send: Send;
  setPreview: (id: string | null) => void;
}

function Table({ game, me, cards, connected, send, setPreview }: TableProps) {
  const current = game.players[game.turn];
  const myTurn = current.id === me.id && game.phase !== "finished";
  const winner = game.players.find((p) => p.id === game.winner);

  let status = "";
  if (game.phase === "finished") status = `${winner?.name} wins!`;
  else if (game.phase === "draft") status = myTurn ? "Your pick: choose a card" : `${current.name} is picking…`;
  else status = myTurn ? "Your turn: play an action card, or pass" : `${current.name}'s turn`;

  return (
    <div className="table">
      <div className="status">
        <span className="badge">{game.phase === "draft" ? `Draft, round ${game.draft?.round} of 2` : `Year ${game.year}`}</span>
        <strong className={myTurn ? "mine" : ""}>{status}</strong>
        <span className="muted">
          Decks: {Object.entries(game.yearDeckSizes).map(([name, n]) => `${name}: ${n}`).join(" · ")}
        </span>
      </div>

      {game.phase === "draft" && game.draft && (
        <section className="panel">
          <h2>Draft: cards out</h2>
          <div className="cards">
            {game.draft.pool.map((id, i) => (
              <CardView key={i} card={cards[id]} disabled={!myTurn} setPreview={setPreview}
                onClick={() => send({ type: "draftPick", index: i })} />
            ))}
          </div>
        </section>
      )}

      <Players game={game} me={me} cards={cards} connected={connected} setPreview={setPreview} />

      <section className="panel">
        <h2>Log</h2>
        <ul className="log">
          {[...game.log].reverse().slice(0, 30).map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </section>

      <Hand game={game} me={me} cards={cards} myTurn={myTurn} send={send} setPreview={setPreview} />
    </div>
  );
}

function Players({ game, me, cards, connected, setPreview }: Omit<TableProps, "send">) {
  return (
    <section className="players">
      {game.players.map((p, i) => {
        const shown = game.phase === "draft" ? p.drafted : p.inPlay;
        return (
          <div key={p.id} className={`panel player ${i === game.turn && game.phase !== "finished" ? "active" : ""}`}>
            <div className="row">
              <Dot on={connected.includes(p.id)} />
              <strong>{p.name}</strong>
              {p.id === me.id && <span className="muted">(you)</span>}
              {p.passed && game.phase === "playing" && <span className="tag">passed</span>}
            </div>
            <div>🪙 {p.coins} · 🍞 {p.food} · ⚡ {p.power}</div>
            <div className="muted">
              Hand {p.handSize} · Deck {p.deckSize} · Discard {p.discard.length}
            </div>
            <div className="muted small">{game.phase === "draft" ? "Drafted:" : "In play this year:"}</div>
            <div className="cards small">
              {shown.length === 0 && <span className="muted small">none</span>}
              {shown.map((id, j) => <CardView key={j} card={cards[id]} size="thumb" setPreview={setPreview} />)}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Hand({ game, me, cards, myTurn, send, setPreview }: Omit<TableProps, "connected"> & { myTurn: boolean }) {
  const playing = game.phase === "playing";
  return (
    <section className="hand">
      <div className="hand-info">
        <strong>Your hand</strong>
        <span>Deck {me.deckSize} · Discard {me.discard.length}</span>
        {playing && (
          <button onClick={() => send({ type: "pass" })} disabled={!myTurn}>Pass for the year</button>
        )}
      </div>
      <div className="cards">
        {(me.hand ?? []).length === 0 && (
          <span className="muted">{game.phase === "draft" ? "You'll draw your first hand after the draft." : "No cards in hand."}</span>
        )}
        {(me.hand ?? []).map((id, i) => {
          const card = cards[id];
          const isBattle = card?.type === "battle";
          return (
            <CardView key={i} card={card} setPreview={setPreview} note={isBattle ? "Battle" : undefined}
              disabled={!playing || !myTurn || isBattle} onClick={() => send({ type: "playCard", index: i })} />
          );
        })}
      </div>
    </section>
  );
}

// ---------- Small pieces ----------

interface CardViewProps {
  card: Card | undefined;
  size?: "normal" | "thumb";
  onClick?: () => void;
  disabled?: boolean;
  note?: string;
  setPreview: (id: string | null) => void;
}

/** One card's picture. Hover to see it large. Clickable if onClick is given. */
function CardView({ card, size = "normal", onClick, disabled, note, setPreview }: CardViewProps) {
  if (!card) return null;
  const picture = (
    <>
      <img src={`/${card.image}`} alt={`${card.name}: ${card.whenPlayed.text}`} draggable={false} />
      {note && <span className="note">{note}</span>}
    </>
  );
  const hover = { onMouseEnter: () => setPreview(card.id), onMouseLeave: () => setPreview(null) };
  if (!onClick) return <div className={`card ${size}`} {...hover}>{picture}</div>;
  return (
    <button className={`card ${size}`} disabled={disabled} {...hover}
      onClick={() => { setPreview(null); onClick(); }}>
      {picture}
    </button>
  );
}

function Dot({ on }: { on: boolean }) {
  return <span className={`dot ${on ? "on" : ""}`} title={on ? "online" : "offline"} />;
}
