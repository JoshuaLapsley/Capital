// A line above the board: the board's name, and what the tile you clicked is,
// e.g. "Road at (23, 30)" or "Market at (17, 17)".

import type { BoardLayout, BoardTile, PlayerView } from "../types";

interface TileInfoProps {
  tile: BoardTile | null;
  layout: BoardLayout;
  players: PlayerView[]; // in seat order
  boardName: string;
}

export function TileInfo({ tile, layout, players, boardName }: TileInfoProps) {
  return (
    <p className="small">
      <span className="muted">{boardName} board · </span>
      {tile ? (
        <>
          <strong>{describeTile(tile, layout, players)}</strong> at ({tile.x}, {tile.y})
        </>
      ) : (
        <span className="muted">Click a tile to see what it is.</span>
      )}
    </p>
  );
}

/** What a tile is, in words: "Wild", "Road", "City wall", a building's name, or "Player 1's village (Alice)". */
function describeTile(tile: BoardTile, layout: BoardLayout, players: PlayerView[]): string {
  if (tile.building) return layout.buildings.find((b) => b.id === tile.building)?.name ?? tile.building;
  if (tile.village) {
    const owner = players[tile.village - 1];
    return `Player ${tile.village}'s village${owner ? ` (${owner.name})` : ""}`;
  }
  const names = { wild: "Wild", water: "Water", road: "Road", wall: "City wall", gate: "Gate", empty: "Not part of the board" };
  return names[tile.terrain as keyof typeof names];
}
