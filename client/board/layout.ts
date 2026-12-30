// Working out a board's tiles from its map (the same rules as game/board/board.js on the server).

import type { BoardLayout, BoardMap, BoardTile } from "../types";

const TERRAIN: Record<string, BoardTile["terrain"]> = {
  ".": "wild",
  "~": "water",
  "=": "road",
  "#": "wall",
  "+": "gate",
  "1": "village",
  "2": "village",
  "3": "village",
  "4": "village",
  " ": "empty",
};

/**
 * The tiles, buildings and villages of a board.
 * With includeEmpty, places that aren't part of the board are tiles too (terrain "empty"), so the editor can paint them.
 */
export function layoutOf({ map, legend }: Pick<BoardMap, "map" | "legend">, includeEmpty = false): BoardLayout {
  const tiles: BoardTile[] = [];
  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const building = legend[char];
      const terrain = building ? "building" : TERRAIN[char];
      if (terrain === "empty" && !includeEmpty) return;
      tiles.push({ x, y, terrain, building: building?.id ?? null, village: terrain === "village" ? Number(char) : null });
    });
  });

  const buildings = Object.values(legend)
    .map((b) => ({ ...b, ...areaOf(tiles.filter((t) => t.building === b.id)) }))
    .filter((b) => b.width > 0);
  const villages = [1, 2, 3, 4]
    .map((seat) => ({ seat, ...areaOf(tiles.filter((t) => t.village === seat)) }))
    .filter((v) => v.width > 0);

  return { width: map[0]?.length ?? 0, height: map.length, tiles, buildings, villages };
}

/** The id of the space a tile is part of: a whole building or village is one space (see game/board/spaces.js). */
export function spaceOf(tile: BoardTile): string {
  if (tile.building) return `building:${tile.building}`;
  if (tile.village) return `village:${tile.village}`;
  return `${tile.x},${tile.y}`;
}

/** The smallest block that covers these tiles (width 0 if there are none). */
function areaOf(tiles: BoardTile[]) {
  if (tiles.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = tiles.map((t) => t.x);
  const ys = tiles.map((t) => t.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}
