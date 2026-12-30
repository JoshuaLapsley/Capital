// The "Board" tab: the board this game is played on, as big as the space allows, with everyone's units on it.
// (Hover over a tile to see what it is and where.)
//
// When a card lets you move units:
//   1. Your units that can move pulse. Click one to pick it up.
//   2. The tiles it can reach light up (orange ones cost food). Click one to move there.
//   3. Keep going until you're out of moves, or click "Done moving" above the board.

import { useMemo, useState } from "react";
import type { BoardTile, GameView, PlayerView, Send } from "../types";
import { myMoves } from "../gameHelpers";
import { Board } from "../board/Board";
import { Units } from "../board/Units";
import { layoutOf, spaceOf } from "../board/layout";
import { occupiedSpaces, type UnitStack } from "../board/unitStacks";

interface BoardTabProps {
  game: GameView;
  me: PlayerView;
  send: Send;
}

export function BoardTab({ game, me, send }: BoardTabProps) {
  const [pickedUp, setPickedUp] = useState<string | null>(null); // the id of the unit you clicked
  const { board } = game;
  const layout = useMemo(() => (board ? layoutOf(board) : null), [board?.map.join("\n")]);
  if (!layout) return <p className="muted">There's no board yet.</p>;

  const moves = myMoves(game, me);
  const movableUnitIds = new Set(Object.keys(moves));
  const selectedUnitId = pickedUp && movableUnitIds.has(pickedUp) ? pickedUp : null;
  const targets = new Map((selectedUnitId ? moves[selectedUnitId] : []).map((move) => [move.space, move]));

  function pickUp(stack: UnitStack) {
    const unit = stack.units.find((u) => movableUnitIds.has(u.id));
    if (unit) setPickedUp(unit.id);
  }
  function moveTo(tile: BoardTile) {
    const space = spaceOf(tile);
    if (selectedUnitId && targets.has(space)) send({ type: "choose", unitId: selectedUnitId, space });
  }

  return (
    // The board fills this box: as wide as it can be without being too tall, or the other way round.
    <div className="board-fit">
      <Board layout={layout} targets={targets} onTileDown={moveTo}>
        <Units
          occupied={occupiedSpaces(game.units, game.players, layout)}
          selectedUnitId={selectedUnitId}
          movableUnitIds={movableUnitIds}
          onSelect={pickUp}
        />
      </Board>
    </div>
  );
}
