// A board, drawn as a grid: one square for every tile, so each tile can be clicked on its own.
// Building names and the players' villages ("Player 1's village") are drawn on top, over the tiles they cover.
//
// Used in the game's Board tab, and in the board editor (which also shows the empty places, to paint them).

import type { ReactNode } from "react";
import type { BoardLayout, BoardTile, UnitMove } from "../types";
import { spaceOf } from "./layout";
import { Tile } from "./Tile";
import { AreaLabel } from "./AreaLabel";

interface BoardProps {
  layout: BoardLayout; // see layout.ts
  targets?: Map<string, UnitMove>; // the spaces the unit you picked up can go to; their tiles light up
  onTileDown: (tile: BoardTile) => void; // the mouse is pressed on a tile
  onTileEnter?: (tile: BoardTile) => void; // the mouse moves onto a tile (the editor paints while dragging)
  children?: ReactNode; // drawn on top of the board (the units)
}

export function Board({ layout, targets, onTileDown, onTileEnter, children }: BoardProps) {
  const buildingColors = Object.fromEntries(layout.buildings.map((b) => [b.id, b.color]));

  return (
    <div
      className="board"
      style={{
        gridTemplateColumns: `repeat(${layout.width}, 1fr)`,
        gridTemplateRows: `repeat(${layout.height}, 1fr)`,
        aspectRatio: `${layout.width} / ${layout.height}`,
        ["--board-aspect" as string]: layout.width / layout.height, // used to fit the board in its space (styles.css)
      }}
    >
      {layout.tiles.map((tile) => (
        <Tile
          key={`${tile.x},${tile.y}`}
          tile={tile}
          color={tile.building ? buildingColors[tile.building] : undefined}
          target={targets?.get(spaceOf(tile))}
          onDown={() => onTileDown(tile)}
          onEnter={() => onTileEnter?.(tile)}
        />
      ))}

      {layout.buildings.map((b) => (
        <AreaLabel key={b.id} area={b} text={b.name} />
      ))}
      {layout.villages.map((v) => (
        <AreaLabel key={v.seat} area={v} text={`Player ${v.seat}'s village`} kind="village" />
      ))}
      {children}
    </div>
  );
}
