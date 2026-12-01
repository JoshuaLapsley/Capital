// Boards, as tiles. A board is built from a text map (see data/board.js for what each character means).
//
// Every tile is its own object, so the game can look one up, ask what's on it, and later put units on it:
//   { x, y, terrain, building, village }
//     x, y       where it is: x across (0 = left), y down (0 = top)
//     terrain    "wild", "water", "road", "wall", "gate", "building" or "village"
//     building   for a building tile: the building's id, e.g. "city_center" (otherwise null)
//     village    for a village tile: whose village it is, by seat (1 to 4) (otherwise null)
//
// A space in the map isn't part of the board: tileAt() gives null there.
//
// Each game is played on one board. Its map is kept in the game (game.board = { name, map }),
// so it's saved with the game, and boardOf(game) turns it into tiles.

const { MAP, BUILDINGS } = require("../data/board");

const TERRAIN = {
  ".": "wild",
  "~": "water",
  "=": "road",
  "#": "wall",
  "+": "gate",
  1: "village",
  2: "village",
  3: "village",
  4: "village",
};

/** The board you get if you don't choose one. */
const CLASSIC = { name: "Classic", map: MAP };

/**
 * Build a board from a text map (an array of strings, one per row, all the same length).
 * Returns { width, height, tiles, tileAt, neighbours, buildings, villages }.
 * (Check a map with validate.js first: this assumes it's valid.)
 */
function buildBoard(map) {
  const height = map.length;
  const width = map[0].length;
  const tiles = [];
  const tilesByPosition = new Map(); // "x,y" -> tile

  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === " ") return; // not part of the board
      const building = BUILDINGS[char];
      const tile = {
        x,
        y,
        terrain: building ? "building" : TERRAIN[char],
        building: building ? building.id : null,
        village: TERRAIN[char] === "village" ? Number(char) : null,
      };
      tiles.push(tile);
      tilesByPosition.set(`${x},${y}`, tile);
    });
  });

  /** The tile at x, y, or null if that isn't part of the board. */
  function tileAt(x, y) {
    return tilesByPosition.get(`${x},${y}`) || null;
  }

  /** The tiles next to a tile: up, down, left and right (not diagonally), that are part of the board. */
  function neighbours(tile) {
    return [tileAt(tile.x, tile.y - 1), tileAt(tile.x, tile.y + 1), tileAt(tile.x - 1, tile.y), tileAt(tile.x + 1, tile.y)].filter(Boolean);
  }

  // The buildings on this board (not every board has every building), and the 4 villages,
  // each with the block of tiles it covers: its top-left tile, and its size in tiles.
  const buildings = Object.values(BUILDINGS)
    .map((info) => ({ ...info, ...area(tiles.filter((t) => t.building === info.id)) }))
    .filter((b) => b.width > 0);
  const villages = [1, 2, 3, 4]
    .map((seat) => ({ seat, ...area(tiles.filter((t) => t.village === seat)) }))
    .filter((v) => v.width > 0);

  return { width, height, tiles, tileAt, neighbours, buildings, villages };
}

/** The smallest block that covers these tiles: { x, y, width, height } (width 0 if there are no tiles). */
function area(tiles) {
  if (tiles.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = tiles.map((t) => t.x);
  const ys = tiles.map((t) => t.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}

/** The board this game is played on, as tiles. (Built once per map, then remembered.) */
const built = new Map(); // the map's rows joined together -> the built board
function boardOf(game) {
  const map = (game.board || CLASSIC).map;
  const key = map.join("\n");
  if (!built.has(key)) built.set(key, buildBoard(map));
  return built.get(key);
}

/**
 * What a player's screen needs to draw a board: its name, its map, and which building each letter is.
 * (The screen works out the tiles from the map itself; see client/board/layout.ts.)
 */
function boardForScreen(name, map) {
  return { name, map, legend: BUILDINGS };
}

module.exports = { CLASSIC, buildBoard, boardOf, boardForScreen };
