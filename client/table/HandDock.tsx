// Your hand, fixed to the bottom of the screen, with your deck and discard counts and the Pass button.
//
// Clicking a card in your hand does one of two things:
//   - normally, on your turn: plays it (action cards only; battle cards can't be played yet)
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
      </div>

      <div className="cards">
        {hand.length === 0 && <EmptyHandMessage inDraft={game.phase === "draft"} />}

        {hand.map((cardId, index) => {
          // Choosing: any card in your hand can be picked.
          if (choosing) {
            return <CardView key={index} cardId={cardId} onClick={() => send({ type: "choose", handIndex: index })} />;
          }

          // Playing: only action cards, only on your turn, and not while someone is choosing.
          const isBattle = getCard(cardId)?.type === "battle";
          return (
            <CardView
              key={index}
              cardId={cardId}
              note={isBattle ? "Battle" : undefined}
              disabled={!playing || !myTurn || isBattle || someoneIsChoosing}
              onClick={() => send({ type: "playCard", index })}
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
