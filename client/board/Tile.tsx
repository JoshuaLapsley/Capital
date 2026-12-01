// One tile on the board: a coloured square you can click (or, in the editor, drag across).
// Wild, water and road tiles alternate between two shades (like the board picture), so you can count them.

import type { BoardTile } from "../types";

interface TileProps {
  tile: BoardTile;
  color?: string; // a building tile's colour
  selected: boolean;
  onDown: () => void; // the mouse is pressed on this tile
  onEnter: () => void; // the mouse moves onto this tile
}

export function Tile({ tile, color, selected, onDown, onEnter }: TileProps) {
  const shade = (tile.x + tile.y) % 2 === 0 ? "light" : "dark";
  const classes = ["tile", `terrain-${tile.terrain}`, shade, selected ? "selected" : ""].join(" ");

  return (
    <div
      className={classes}
      style={{ gridColumn: tile.x + 1, gridRow: tile.y + 1, background: color }}
      onMouseDown={(e) => {
        e.preventDefault(); // don't start selecting text while dragging
        onDown();
      }}
      onMouseEnter={onEnter}
      title={`${tile.terrain} (${tile.x}, ${tile.y})`}
    />
  );
}
