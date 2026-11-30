// One building: its name, how many uses it has left this year, a button for each of its actions,
// and, if it sells cards (like the Stables), the cards for sale.

import type { Building, BuildingAction, Card, PlayerView, Send } from "../types";
import { SupplyCards } from "../cards/SupplyCards";
import { useCards } from "../cards/CardLibrary";

interface BuildingPanelProps {
  building: Building;
  usesLeft: number; // how many more times anyone can use this building this year
  stock?: Record<string, number>; // the cards for sale here, if it sells any
  me: PlayerView;
  canAct: boolean; // is it your turn to act?
  send: Send;
}

export function BuildingPanel({ building, usesLeft, stock, me, canAct, send }: BuildingPanelProps) {
  const { getCard } = useCards();
  return (
    <div className={`building ${usesLeft === 0 ? "used-up" : ""}`}>
      <div className="row">
        <strong>{building.name}</strong>
        <span className="muted small">{usesLeft} left this year</span>
      </div>

      {building.actions.length === 0 && <span className="muted small">Actions not built yet</span>}
      {stock && <SupplyCards stock={stock} />}

      {building.actions.map((action) => (
        <button
          key={action.id}
          disabled={!canAct || usesLeft === 0 || !canAfford(me, action, stock, getCard)}
          onClick={() => send({ type: "useBuilding", building: building.id, action: action.id })}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Can the player afford this action? (The server checks too.)
 *   "pay" steps: do they have enough?
 *   "buyCard" steps: is there a card in stock they can afford?
 */
function canAfford(
  me: PlayerView,
  action: BuildingAction,
  stock: Record<string, number> | undefined,
  getCard: (id: string) => Card | undefined,
): boolean {
  const have: Record<string, number> = { coins: me.coins, food: me.food, power: me.power };
  return action.effects.every((step) => {
    if (step.type === "pay" && step.resource && step.amount) return have[step.resource] >= step.amount;
    if (step.type === "buyCard") {
      return Object.entries(stock ?? {}).some(([cardId, left]) => left > 0 && (getCard(cardId)?.cost ?? Infinity) <= me.coins);
    }
    return true; // not a payment
  });
}
