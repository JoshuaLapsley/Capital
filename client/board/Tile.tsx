// One tile on the board: a coloured square you can click (or, in the editor, drag across).
// Wild, water and road tiles alternate between two shades (like the board picture), so you can count them.

import type { BoardTile, UnitMove } from "../types";

interface TileProps {
  tile: BoardTile;
  color?: string; // a building tile's colour
  target?: UnitMove; // the unit you picked up can move here
  onDown: () => void; // the mouse is pressed on this tile
  onEnter: () => void; // the mouse moves onto this tile
}

export function Tile({ tile, color, target, onDown, onEnter }: TileProps) {
  const shade = (tile.x + tile.y) % 2 === 0 ? "light" : "dark";
  const classes = ["tile", `terrain-${tile.terrain}`, shade, targetClass(target)].join(" ");

  return (
    <div
      className={classes}
      style={{ gridColumn: tile.x + 1, gridRow: tile.y + 1, background: color }}
      onMouseDown={(e) => {
        e.preventDefault(); // don't start selecting text while dragging
        onDown();
      }}
      onMouseEnter={onEnter}
      title={`${tile.terrain} (${tile.x}, ${tile.y})${target ? moveText(target) : ""}`}
    />
  );
}

/** Lit up when the unit can move here; a different colour when it costs food. */
function targetClass(target?: UnitMove): string {
  if (!target) return "";
  return target.food > 0 ? "target costs-food" : "target";
}

/** What moving here takes, e.g. ": 4 spaces, 3 food". */
function moveText({ spaces, food }: UnitMove): string {
  const parts = [];
  if (spaces > 0) parts.push(`${spaces} ${spaces === 1 ? "space" : "spaces"}`);
  if (food > 0) parts.push(`${food} food`);
  return parts.length > 0 ? `: ${parts.join(", ")}` : "";
}
