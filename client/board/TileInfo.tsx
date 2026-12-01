// A line above the board saying what the tile you clicked is, e.g. "Road at (23, 30)" or "Market at (17, 17)".

import type { BoardLayout, BoardTile, PlayerView } from "../types";

interface TileInfoProps {
  tile: BoardTile | null;
  board: BoardLayout;
  players: PlayerView[]; // in seat order
}

export function TileInfo({ tile, board, players }: TileInfoProps) {
  if (!tile) return <p className="muted small">Click a tile to see what it is.</p>;
  return (
    <p className="small">
      <strong>{describeTile(tile, board, players)}</strong> at ({tile.x}, {tile.y})
    </p>
  );
}

/** What a tile is, in words: "Wild", "Water", "Road", a building's name, or "Alice's village". */
function describeTile(tile: BoardTile, board: BoardLayout, players: PlayerView[]): string {
  if (tile.building) return board.buildings.find((b) => b.id === tile.building)?.name ?? tile.building;
  if (tile.village) return `${players[tile.village - 1]?.name ?? `Player ${tile.village}`}'s village`;
  return { wild: "Wild", water: "Water", road: "Road" }[tile.terrain as "wild" | "water" | "road"];
}
