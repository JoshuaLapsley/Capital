// The board, as tiles. Built once from the text map in data/board.js.
//
// Every tile is its own object, so the game can look one up, ask what's on it, and later put units on it:
//   { x, y, terrain, building, village }
//     x, y       where it is: x across (0 = left), y down (0 = top)
//     terrain    "wild", "water", "road", "building" or "village"
//     building   for a building tile: the building's id, e.g. "city_center" (otherwise null)
//     village    for a village tile: whose village it is, by seat (1 to 4) (otherwise null)
//
// Places that aren't part of the board (the empty corners around the roads out to the villages)
// have no tile: tileAt() gives null there.

const { MAP, BUILDINGS } = require("../data/board");

const TERRAIN = {
  ".": "wild",
  "~": "water",
  "=": "road",
  1: "village",
  2: "village",
  3: "village",
  4: "village",
};

const height = MAP.length;
const width = MAP[0].length;

/** Every tile on the board, row by row. */
const tiles = [];
/** "x,y" -> tile, for looking tiles up quickly. */
const tilesByPosition = new Map();

MAP.forEach((row, y) => {
  if (row.length !== width) throw new Error(`Board row ${y} is ${row.length} tiles wide; every row must be ${width}.`);
  [...row].forEach((char, x) => {
    if (char === " ") return; // not part of the board
    const building = BUILDINGS[char];
    const terrain = building ? "building" : TERRAIN[char];
    if (!terrain) throw new Error(`Unknown character "${char}" on the board at x ${x}, y ${y}. See data/board.js.`);
    const tile = {
      x,
      y,
      terrain,
      building: building ? building.id : null,
      village: terrain === "village" ? Number(char) : null,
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
  return [
    tileAt(tile.x, tile.y - 1),
    tileAt(tile.x, tile.y + 1),
    tileAt(tile.x - 1, tile.y),
    tileAt(tile.x + 1, tile.y),
  ].filter(Boolean);
}

/** The buildings on the board, each with where it is: { id, name, color, x, y, width, height }. */
const buildings = Object.values(BUILDINGS).map((info) => {
  const own = tiles.filter((t) => t.building === info.id);
  const xs = own.map((t) => t.x);
  const ys = own.map((t) => t.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { ...info, x: left, y: top, width: Math.max(...xs) - left + 1, height: Math.max(...ys) - top + 1 };
});

/** The villages, by seat, each with where it is: { seat, x, y, width, height }. */
const villages = [1, 2, 3, 4].map((seat) => {
  const own = tiles.filter((t) => t.village === seat);
  const left = Math.min(...own.map((t) => t.x));
  const top = Math.min(...own.map((t) => t.y));
  return { seat, x: left, y: top, width: 2, height: 2 };
});

/** Everything a player's screen needs to draw the board. */
function boardForScreen() {
  return { width, height, tiles, buildings, villages };
}

module.exports = { width, height, tiles, tileAt, neighbours, buildings, villages, boardForScreen };
