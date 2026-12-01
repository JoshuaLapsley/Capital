// Changing a board's map in the editor. Each function returns a new map (the old one isn't changed).
// A map is a list of rows, one character per tile (see game/data/board.js):
//   "." wild   "~" water   "=" road   "#" city wall   "+" gate   "1"-"4" a player's village   " " not part of the board
//   a capital letter: a building (each one is a 4 x 4 block, and can only be on the board once)

export type BoardMapRows = string[];
type Legend = Record<string, unknown>; // the building letters

export const MIN_SIZE = 5;
export const MAX_SIZE = 50;

/** A new board of wild tiles. */
export function blankMap(width: number, height: number): BoardMapRows {
  return Array.from({ length: height }, () => ".".repeat(width));
}

/**
 * Paint one tile (e.g. with water). Painting over a building removes the whole building,
 * so there's never part of a building left behind (its other tiles become wild).
 */
export function paintTile(map: BoardMapRows, x: number, y: number, char: string, legend: Legend): BoardMapRows {
  const current = map[y][x];
  const withoutBuilding = current in legend ? removeBuilding(map, current) : map;
  return setTile(withoutBuilding, x, y, char);
}

/**
 * Put a building down as a 4 x 4 block, with its top-left corner on x, y.
 * If it's already somewhere else on the board, it moves here. Any building it covers is removed.
 * Returns the map unchanged if it doesn't fit.
 */
export function placeBuilding(map: BoardMapRows, x: number, y: number, letter: string, legend: Legend): BoardMapRows {
  const width = map[0].length;
  if (x + 4 > width || y + 4 > map.length) return map;

  let next = removeBuilding(map, letter);
  for (let dy = 0; dy < 4; dy++) {
    for (let dx = 0; dx < 4; dx++) {
      const covered = next[y + dy][x + dx];
      if (covered in legend) next = removeBuilding(next, covered);
    }
  }
  for (let dy = 0; dy < 4; dy++) {
    for (let dx = 0; dx < 4; dx++) next = setTile(next, x + dx, y + dy, letter);
  }
  return next;
}

/**
 * Change the board's size, keeping the top-left. New tiles are wild.
 * A building that no longer fits whole is removed.
 */
export function resizeMap(map: BoardMapRows, width: number, height: number, legend: Legend): BoardMapRows {
  let next = Array.from({ length: height }, (_, y) => (map[y] ?? "").slice(0, width).padEnd(width, "."));
  for (const letter of Object.keys(legend)) {
    const count = next.join("").split(letter).length - 1;
    if (count > 0 && count !== 16) next = removeBuilding(next, letter);
  }
  return next;
}

/** Every tile of this building becomes wild. */
function removeBuilding(map: BoardMapRows, letter: string): BoardMapRows {
  return map.map((row) => row.split(letter).join("."));
}

/** The map with one tile changed. */
function setTile(map: BoardMapRows, x: number, y: number, char: string): BoardMapRows {
  return map.map((row, rowY) => (rowY === y ? row.slice(0, x) + char + row.slice(x + 1) : row));
}
