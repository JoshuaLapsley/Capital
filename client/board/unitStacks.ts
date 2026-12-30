// Grouping units for drawing: a player's units in the same space are drawn as one piece with a number on it.

import type { BoardLayout, PlayerView, Unit } from "../types";
import { spaceOf } from "./layout";

/** The tiles something covers: its top-left tile, and its size in tiles. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UnitStack {
  space: string;
  seat: number; // whose units they are, 1 to 4
  units: Unit[];
}

export interface OccupiedSpace {
  space: string;
  area: Area;
  stacks: UnitStack[]; // one for each player with units there
}

/** Every space with units in it, where it is on the board, and each player's stack there. */
export function occupiedSpaces(units: Unit[], players: PlayerView[], layout: BoardLayout): OccupiedSpace[] {
  const found = new Map<string, OccupiedSpace>();
  for (const unit of units) {
    const area = areaOfSpace(unit.space, layout);
    if (!area) continue;
    if (!found.has(unit.space)) found.set(unit.space, { space: unit.space, area, stacks: [] });

    const { stacks } = found.get(unit.space)!;
    const seat = players.findIndex((p) => p.id === unit.playerId) + 1;
    const stack = stacks.find((s) => s.seat === seat);
    if (stack) stack.units.push(unit);
    else stacks.push({ space: unit.space, seat, units: [unit] });
  }
  return [...found.values()];
}

/** Where a space is on the board: a whole building or village, or a single tile. */
function areaOfSpace(space: string, layout: BoardLayout): Area | undefined {
  const [kind, name] = space.split(":");
  if (kind === "building") return layout.buildings.find((b) => b.id === name);
  if (kind === "village") return layout.villages.find((v) => String(v.seat) === name);
  const tile = layout.tiles.find((t) => spaceOf(t) === space);
  return tile && { x: tile.x, y: tile.y, width: 1, height: 1 };
}
