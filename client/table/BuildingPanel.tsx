// One building: its name, how many uses it has left this year, and a button for each of its actions.

import type { Building, BuildingAction, PlayerView, Send } from "../types";

interface BuildingPanelProps {
  building: Building;
  usesLeft: number; // how many more times anyone can use this building this year
  me: PlayerView;
  canAct: boolean; // is it your turn to act?
  send: Send;
}

export function BuildingPanel({ building, usesLeft, me, canAct, send }: BuildingPanelProps) {
  return (
    <div className={`building ${usesLeft === 0 ? "used-up" : ""}`}>
      <div className="row">
        <strong>{building.name}</strong>
        <span className="muted small">{usesLeft} left this year</span>
      </div>

      {building.actions.length === 0 && <span className="muted small">Actions not built yet</span>}

      {building.actions.map((action) => (
        <button
          key={action.id}
          disabled={!canAct || usesLeft === 0 || !canAfford(me, action)}
          onClick={() => send({ type: "useBuilding", building: building.id, action: action.id })}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

/** Does the player have enough for every "pay" step in this action? (The server checks too.) */
function canAfford(me: PlayerView, action: BuildingAction): boolean {
  const have: Record<string, number> = { coins: me.coins, food: me.food, power: me.power };
  return action.effects.every((step) => {
    if (step.type !== "pay" || !step.resource || !step.amount) return true; // not a payment
    return have[step.resource] >= step.amount;
  });
}
