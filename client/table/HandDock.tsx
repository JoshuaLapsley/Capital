// Your hand, at the bottom of the middle column: your deck and discard piles, a button, and your cards.
//   during the year: "Pass for the year"
//   in the battle:   "Done battling"
//
// A "Hide hand" tab sits on top of it. Hiding the hand leaves just the tab at the bottom of the column
// ("Show hand"), so the board has more room. If a card asks you to pick a card from your hand while
// it's hidden, the tab lights up.

import type { GameView, PlayerView, Send } from "../types";
import { isMyChoice } from "../gameHelpers";
import { CardPile } from "../cards/CardPile";
import { HandCards } from "./HandCards";

interface HandDockProps {
  game: GameView;
  me: PlayerView;
  myTurn: boolean;
  hidden: boolean;
  onToggle: () => void;
  send: Send;
}

export function HandDock({ game, me, myTurn, hidden, onToggle, send }: HandDockProps) {
  const choosing = isMyChoice(game, me) && game.pendingChoice?.kind === "trashFromHand";
  const someoneIsChoosing = !!game.pendingChoice;
  const hand = me.hand ?? [];

  return (
    <section className={`hand ${hidden ? "hidden" : ""} ${choosing ? "choosing" : ""}`}>
      <button className={`hand-toggle ${hidden && choosing ? "attention" : ""}`} onClick={onToggle}>
        {hidden ? `▴ Show hand (${hand.length})` : "▾ Hide hand"}
      </button>

      {!hidden && (
        <div className="hand-body">
          <div className="hand-info">
            <strong>{choosing ? "Choose a card" : "Your hand"}</strong>
            <div className="piles">
              <CardPile count={me.deckSize} label="Deck" size="small" />
              <CardPile count={me.discard.length} label="Discard" size="small" topCardId={me.discard[me.discard.length - 1]} />
            </div>
            {game.phase === "playing" && (
              <button onClick={() => send({ type: "pass" })} disabled={!myTurn || someoneIsChoosing}>
                Pass for the year
              </button>
            )}
            {game.phase === "battle" && (
              <button onClick={() => send({ type: "doneBattling" })} disabled={!myTurn || someoneIsChoosing}>
                Done battling ({me.strength} strength)
              </button>
            )}
          </div>

          <HandCards game={game} hand={hand} myTurn={myTurn} choosing={choosing} send={send} />
        </div>
      )}
    </section>
  );
}
