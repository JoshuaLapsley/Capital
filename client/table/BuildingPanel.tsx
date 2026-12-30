// One building: its name, how many uses it has left this year, a button for each of its actions
// (you need a unit inside to use them),
// and, depending on the building:
//   - the cards it sells (the Stables, the Market, the Bank's investments)
//   - a "View trash" button (the Midden), to look before choosing

import type { Building, BuildingAction, GameView, PlayerView, Send } from "../types";
import { SupplyCards } from "../cards/SupplyCards";
import { TrashViewer } from "./TrashViewer";
import { hasUnitInside } from "../gameHelpers";

interface BuildingPanelProps {
  building: Building;
  game: GameView;
  me: PlayerView;
  canAct: boolean; // is it your turn to act?
  send: Send;
}

export function BuildingPanel({ building, game, me, canAct, send }: BuildingPanelProps) {
  const usesLeft = game.buildingActionsLeft[building.id] ?? 0; // how many more times anyone can use it this year
  const inside = hasUnitInside(game, me, building.id); // you need a unit inside to use it
  const stock = building.sells ? game.supplies[building.sells] : undefined; // the cards for sale here

  return (
    <div className={`building ${usesLeft === 0 ? "used-up" : ""}`}>
      <div className="row">
        <strong>{building.name}</strong>
        <span className="muted small">{usesLeft} left this year</span>
      </div>

      {!inside && <span className="muted small">You need a unit inside to use this.</span>}
      {building.actions.length === 0 && <span className="muted small">Actions not built yet</span>}
      {stock && <SupplyCards stock={stock} />}
      {building.showsTrash && <TrashViewer trash={game.trash} />}

      {building.actions.map((action) => (
        <button
          key={action.id}
          disabled={!canAct || !inside || usesLeft === 0 || !canDo(building, action, game, me)}
          onClick={() => send({ type: "useBuilding", building: building.id, action: action.id })}
        >
          {action.label}
          {costThisYearNote(building, action, game)}
        </button>
      ))}
    </div>
  );
}

type PayStep = BuildingAction["effects"][number];

/** What a "pay" step costs this year. A year card can change it (e.g. year card 18: City Center costs 2 less). */
function costThisYear(game: GameView, building: Building, action: BuildingAction, step: PayStep): number {
  return game.actionCosts[building.id]?.[action.id]?.[step.resource!] ?? step.amount!;
}

/**
 * If a year card changed what this action costs, a note saying so, e.g. " (8 coins this year)".
 * The label is written with the normal cost, so without this it would show the wrong number.
 */
function costThisYearNote(building: Building, action: BuildingAction, game: GameView) {
  const changedCosts: string[] = [];
  for (const step of action.effects) {
    if (step.type !== "pay") continue;
    const amount = costThisYear(game, building, action, step);
    if (amount !== step.amount) changedCosts.push(`${amount} ${step.resource}`);
  }
  if (changedCosts.length === 0) return null;
  return <span className="small"> ({changedCosts.join(", ")} this year)</span>;
}

/**
 * Can the player do this action right now? Used to grey out buttons; the server checks again.
 *   "pay": do they have enough? (at this year's cost)
 *   "buyCard": is there a card in stock they can afford?
 *   "gainFromTrash": is there anything in the trash?
 *   "gainInvestment": they don't already have one, and the Bank has one left
 *   "collectInvestment": one of their investments has coins on it
 */
function canDo(building: Building, action: BuildingAction, game: GameView, me: PlayerView): boolean {
  const have: Record<string, number> = { coins: me.coins, food: me.food, power: me.power };
  return action.effects.every((step) => {
    switch (step.type) {
      case "pay":
        return have[step.resource!] >= costThisYear(game, building, action, step);
      case "buyCard": {
        const stock = game.supplies[step.from!] ?? {};
        const prices = game.prices[step.from!] ?? {}; // this year's prices (a year card can change them)
        return Object.entries(stock).some(([cardId, left]) => left > 0 && (prices[cardId] ?? Infinity) <= me.coins);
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
