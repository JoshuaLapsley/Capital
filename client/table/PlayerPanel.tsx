// One player's box: their name, resources, their hand, deck and discard pile (as piles of cards),
// their investments (with the coins on them), and the cards they've drafted (during the draft)
// or played this year.

import type { GameView, PlayerView } from "../types";
import { OnlineDot } from "../common/OnlineDot";
import { Resources } from "./Resources";
import { CardView } from "../cards/CardView";
import { InvestmentCard } from "../cards/InvestmentCard";
import { CardPile } from "../cards/CardPile";

interface PlayerPanelProps {
  player: PlayerView;
  seat: number; // 1 to 4: which player number they are (their village on the board has this number)
  phase: GameView["phase"];
  lastBattle: string | null; // where they placed in last year's battle, e.g. "1st" or "tied" (null: nothing to show)
  isMe: boolean;
  isTheirTurn: boolean;
  online: boolean;
}

export function PlayerPanel({ player, seat, phase, lastBattle, isMe, isTheirTurn, online }: PlayerPanelProps) {
  const inDraft = phase === "draft";
  const shownCards = inDraft ? player.drafted : player.inPlay;

  return (
    <div className={`panel player ${isTheirTurn ? "active" : ""}`}>
      <div className="row">
        <OnlineDot online={online} />
        <strong>{player.name}</strong>
        {isMe && <span className="muted">(you)</span>}
        <span className="tag seat-tag">
          <span className={`seat-dot seat-${seat}`} /> Player {seat}
        </span>
        {player.passed && phase === "playing" && <span className="tag">passed</span>}
        {player.doneBattling && phase === "battle" && <span className="tag">done</span>}
        {lastBattle && <span className="tag">last battle: {lastBattle}</span>}
      </div>

      <Resources coins={player.coins} food={player.food} power={player.power} strength={player.strength} />

      <div className="player-cards">
        <div className="piles">
          <CardPile count={player.handSize} label="Hand" size="small" />
          <CardPile count={player.deckSize} label="Deck" size="small" />
          <CardPile count={player.discard.length} label="Discard" size="small" topCardId={player.discard[player.discard.length - 1]} />
        </div>
        <div className="in-play">
          <div className="muted small">{inDraft ? "Drafted:" : "In play this year:"}</div>
          <div className="cards small">
            {shownCards.length === 0 && <span className="muted small">none</span>}
            {shownCards.map((cardId, i) => (
              <CardView key={i} cardId={cardId} size="thumb" />
            ))}
          </div>
        </div>
      </div>

      {player.investments.length > 0 && (
        <>
          <div className="muted small">Investments:</div>
          <div className="cards small">
            {player.investments.map((inv) => (
              <InvestmentCard key={inv.cardId} investment={inv} size="thumb" />
            ))}
          </div>
        </>
      )}

    </div>
  );
}
