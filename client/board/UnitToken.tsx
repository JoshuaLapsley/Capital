// A player's units in one space: a round piece in their colour, with how many there are if it's more than one.
// When it can move, it pulses and can be clicked; otherwise clicks go through it to the tile underneath.

import type { UnitStack } from "./unitStacks";

interface UnitTokenProps {
  stack: UnitStack;
  canMove: boolean;
  selected: boolean;
  onClick: () => void;
}

export function UnitToken({ stack, canMove, selected, onClick }: UnitTokenProps) {
  const count = stack.units.length;
  const classes = ["unit", `seat-${stack.seat}`, canMove ? "can-move" : "", selected ? "selected" : ""].join(" ");

  return (
    <button className={classes} onClick={onClick} tabIndex={canMove ? 0 : -1} aria-label={`Player ${stack.seat}: ${count} ${count === 1 ? "unit" : "units"}`}>
      {count > 1 && count}
    </button>
  );
}
