// One building: its name, how many uses it has left this year, a button for each of its actions,
// and, depending on the building:
//   - the cards it sells (the Stables, the Market, the Bank's investments)
//   - a "View trash" button (the Midden), to look before choosing

import type { Building, BuildingAction, Card, GameView, PlayerView, Send } from "../types";
import { SupplyCards } from "../cards/SupplyCards";
import { useCards } from "../cards/CardLibrary";
import { TrashViewer } from "./TrashViewer";

interface BuildingPanelProps {
  building: Building;
  game: GameView;
  me: PlayerView;
  canAct: boolean; // is it your turn to act?
  send: Send;
}

export function BuildingPanel({ building, game, me, canAct, send }: BuildingPanelProps) {
  const { getCard } = useCards();
  const usesLeft = game.buildingActionsLeft[building.id] ?? 0; // how many more times anyone can use it this year
  const stock = building.sells ? game.supplies[building.sells] : undefined; // the cards for sale here

  return (
    <div className={`building ${usesLeft === 0 ? "used-up" : ""}`}>
      <div className="row">
        <strong>{building.name}</strong>
        <span className="muted small">{usesLeft} left this year</span>
      </div>

      {building.actions.length === 0 && <span className="muted small">Actions not built yet</span>}
      {stock && <SupplyCards stock={stock} />}
      {building.showsTrash && <TrashViewer trash={game.trash} />}

      {building.actions.map((action) => (
        <button
          key={action.id}
          disabled={!canAct || usesLeft === 0 || !canDo(action, game, me, getCard)}
          onClick={() => send({ type: "useBuilding", building: building.id, action: action.id })}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Can the player do this action right now? Used to grey out buttons; the server checks again.
 *   "pay": do they have enough?
 *   "buyCard": is there a card in stock they can afford?
 *   "gainFromTrash": is there anything in the trash?
 *   "gainInvestment": they don't already have one, and the Bank has one left
 *   "collectInvestment": one of their investments has coins on it
 */
function canDo(action: BuildingAction, game: GameView, me: PlayerView, getCard: (id: string) => Card | undefined): boolean {
  const have: Record<string, number> = { coins: me.coins, food: me.food, power: me.power };
  return action.effects.every((step) => {
    switch (step.type) {
      case "pay":
        return have[step.resource!] >= step.amount!;
      case "buyCard": {
        const stock = game.supplies[step.from!] ?? {};
        return Object.entries(stock).some(([cardId, left]) => left > 0 && (getCard(cardId)?.cost ?? Infinity) <= me.coins);
      }
      case "gainFromTrash":
        return game.trash.length > 0;
      case "gainInvestment":
        return !me.investments.some((inv) => inv.cardId === step.card) && (game.supplies.bank?.[step.card!] ?? 0) > 0;
      case "collectInvestment":
        return me.investments.some((inv) => inv.coins > 0);
      default:
        return true;
    }
  });
}
