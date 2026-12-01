// The cards in your hand. Clicking one does one of three things:
//   - during the year, on your turn: plays it (action cards only)
//   - in the battle, on your turn: plays it (battle cards only); you can play as many as you like
//   - when a card has asked you to choose a card from your hand (e.g. Scraps): chooses it

import type { GameView, Send } from "../types";
import { CardView } from "../cards/CardView";
import { useCards } from "../cards/CardLibrary";

interface HandCardsProps {
  game: GameView;
  hand: string[];
  myTurn: boolean;
  choosing: boolean; // a card is asking you to pick a card from your hand
  send: Send;
}

export function HandCards({ game, hand, myTurn, choosing, send }: HandCardsProps) {
  const { getCard } = useCards();
  const playing = game.phase === "playing";
  const battling = game.phase === "battle";
  const someoneIsChoosing = !!game.pendingChoice;

  if (hand.length === 0) {
    return <span className="muted">{game.phase === "draft" ? "You'll draw your first hand after the draft." : "No cards in hand."}</span>;
  }

  return (
    <div className="cards">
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
  );
}
