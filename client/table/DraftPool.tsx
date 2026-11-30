// During the draft: the cards that are out. On your pick, click one to take it.

import type { GameView, Send } from "../types";
import { CardView } from "../cards/CardView";

interface DraftPoolProps {
  game: GameView;
  myPick: boolean; // is it your turn to pick?
  send: Send;
}

export function DraftPool({ game, myPick, send }: DraftPoolProps) {
  if (!game.draft) return null;

  return (
    <section className="panel">
      <h2>Draft: cards out</h2>
      <div className="cards">
        {game.draft.pool.map((cardId, index) => (
          <CardView
            key={index}
            cardId={cardId}
            disabled={!myPick}
            onClick={() => send({ type: "draftPick", index })}
          />
        ))}
      </div>
    </section>
  );
}
