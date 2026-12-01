// The board, drawn as a grid: one square for every tile, so each tile can be clicked on its own.
// Building names and the players' villages are drawn on top, over the tiles they cover.

import type { BoardLayout, BoardTile, PlayerView } from "../types";
import { Tile } from "./Tile";
import { AreaLabel } from "./AreaLabel";

interface BoardProps {
  board: BoardLayout;
  players: PlayerView[]; // in seat order, for the villages' names
  selected: BoardTile | null;
  onSelect: (tile: BoardTile) => void;
}

export function Board({ board, players, selected, onSelect }: BoardProps) {
  const buildingColors = Object.fromEntries(board.buildings.map((b) => [b.id, b.color]));

  return (
    <div className="board" style={{ gridTemplateColumns: `repeat(${board.width}, 1fr)`, gridTemplateRows: `repeat(${board.height}, 1fr)` }}>
      {board.tiles.map((tile) => (
        <Tile
          key={`${tile.x},${tile.y}`}
          tile={tile}
          color={tile.building ? buildingColors[tile.building] : undefined}
          selected={selected?.x === tile.x && selected?.y === tile.y}
          onClick={() => onSelect(tile)}
        />
      ))}

      {board.buildings.map((b) => (
        <AreaLabel key={b.id} area={b} text={b.name} />
      ))}
      {board.villages.map((v) => (
        <AreaLabel key={v.seat} area={v} text={players[v.seat - 1]?.name ?? `Player ${v.seat}`} kind="village" />
      ))}
    </div>
  );
}
