// One tile on the board: a coloured square you can click.
// Wild, water and road tiles alternate between two shades (like the board picture), so you can count them.

import type { BoardTile } from "../types";

interface TileProps {
  tile: BoardTile;
  color?: string; // a building tile's colour
  selected: boolean;
  onClick: () => void;
}

export function Tile({ tile, color, selected, onClick }: TileProps) {
  const shade = (tile.x + tile.y) % 2 === 0 ? "light" : "dark";
  const classes = ["tile", `terrain-${tile.terrain}`, shade, selected ? "selected" : ""].join(" ");

  return (
    <div
      className={classes}
      style={{ gridColumn: tile.x + 1, gridRow: tile.y + 1, background: color }}
      onClick={onClick}
      title={`${tile.terrain} (${tile.x}, ${tile.y})`}
    />
  );
}
