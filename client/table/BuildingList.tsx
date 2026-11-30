// All the buildings, with the actions you can take at each one.
// On your turn, taking a building action is the alternative to playing a card.

import type { Building, GameView, PlayerView, Send } from "../types";
import { BuildingPanel } from "./BuildingPanel";

interface BuildingListProps {
  game: GameView;
  me: PlayerView;
  buildings: Building[];
  myTurn: boolean;
  send: Send;
}

export function BuildingList({ game, me, buildings, myTurn, send }: BuildingListProps) {
  // You can use a building on your turn, while nobody is in the middle of a choice.
  const canAct = myTurn && game.phase === "playing" && !game.pendingChoice;

  return (
    <section className="panel">
      <h2>Buildings</h2>
      <div className="buildings">
        {buildings.map((building) => (
          <BuildingPanel
            key={building.id}
            building={building}
            usesLeft={game.buildingActionsLeft[building.id] ?? 0}
            stock={building.sells ? game.supplies[building.sells] : undefined}
            me={me}
            canAct={canAct}
            send={send}
          />
        ))}
      </div>
    </section>
  );
}
