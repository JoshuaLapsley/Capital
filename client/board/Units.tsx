// Everyone's units, drawn on top of the board.

import type { OccupiedSpace, UnitStack } from "./unitStacks";
import { UnitToken } from "./UnitToken";

interface UnitsProps {
  occupied: OccupiedSpace[];
  selectedUnitId: string | null;
  movableUnitIds: Set<string>; // your units that can move right now
  onSelect: (stack: UnitStack) => void;
}

export function Units({ occupied, selectedUnitId, movableUnitIds, onSelect }: UnitsProps) {
  return (
    <>
      {occupied.map(({ space, area, stacks }) => (
        <div
          key={space}
          className={`units ${area.width > 1 || area.height > 1 ? "in-area" : ""}`}
          style={{ gridColumn: `${area.x + 1} / span ${area.width}`, gridRow: `${area.y + 1} / span ${area.height}` }}
        >
          {stacks.map((stack) => (
            <UnitToken
              key={stack.seat}
              stack={stack}
              canMove={stack.units.some((u) => movableUnitIds.has(u.id))}
              selected={stack.units.some((u) => u.id === selectedUnitId)}
              onClick={() => onSelect(stack)}
            />
          ))}
        </div>
      ))}
    </>
  );
}
