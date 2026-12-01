// Your hand, fixed to the bottom of the screen, with your deck and discard counts, and a button:
//   during the year: "Pass for the year"
//   in the battle:   "Done battling"
//
// Clicking a card in your hand does one of three things:
//   - during the year, on your turn: plays it (action cards only)
//   - in the battle, on your turn: plays it (battle cards only); you can play as many as you like
//   - when a card has asked you to choose a card from your hand (e.g. Scraps): chooses it

import type { GameView, PlayerView, Send } from "../types";
import { CardView } from "../cards/CardView";
import { useCards } from "../cards/CardLibrary";
import { isMyChoice } from "../gameHelpers";

interface HandDockProps {
  game: GameView;
  me: PlayerView;
  myTurn: boolean;
  send: Send;
}

export function HandDock({ game, me, myTurn, send }: HandDockProps) {
  const { getCard } = useCards();
  const playing = game.phase === "playing";
  const battling = game.phase === "battle";
  const choosing = isMyChoice(game, me) && game.pendingChoice?.kind === "trashFromHand";
  const someoneIsChoosing = !!game.pendingChoice;
  const hand = me.hand ?? [];

  return (
    <section className={`hand ${choosing ? "choosing" : ""}`}>
      <div className="hand-info">
        <strong>{choosing ? "Choose a card" : "Your hand"}</strong>
        <span>Deck {me.deckSize} · Discard {me.discard.length}</span>
        {playing && (
          <button onClick={() => send({ type: "pass" })} disabled={!myTurn || someoneIsChoosing}>
            Pass for the year
          </button>
        )}
        {battling && (
          <button onClick={() => send({ type: "doneBattling" })} disabled={!myTurn || someoneIsChoosing}>
            Done battling ({me.strength} strength)
          </button>
        )}
      </div>

      <div className="cards">
        {hand.length === 0 && <EmptyHandMessage inDraft={game.phase === "draft"} />}

        {hand.map((cardId, index) => {
          // Choosing: any card in your hand can be picked.
          if (choosing) {
            return <CardView key={index} cardId={cardId} onClick={() => send({ type: "choose", handIndex: index })} />;
          }

          // Playing: on your turn, and not while someone is choosing.
          // Action cards during the year; battle cards in the battle.
          const isBattle = getCard(cardId)?.type === "battle";
          const rightKind = (playing && !isBattle) || (battling && isBattle);
          return (
            <CardView
              key={index}
              cardId={cardId}
              note={isBattle ? "Battle" : undefined}
              disabled={!myTurn || !rightKind || someoneIsChoosing}
              onClick={() => send(battling ? { type: "playBattleCard", index } : { type: "playCard", index })}
            />
          );
        })}
      </div>
    </section>
  );
}

function EmptyHandMessage({ inDraft }: { inDraft: boolean }) {
  return (
    <span className="muted">
      {inDraft ? "You'll draw your first hand after the draft." : "No cards in hand."}
    </span>
  );
}
