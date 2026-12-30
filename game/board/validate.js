// Checking a board before it's saved (e.g. from the board editor).
//
// A board is valid when:
//   - it has a name (up to 40 characters)
//   - its map is between 5 x 5 and 50 x 50 tiles, every row the same length
//   - it only uses the characters in data/board.js (wild, water, road, wall, gate, villages, buildings, and spaces)
//   - it has every building in data/board.js, each exactly once, as one 4 x 4 block
//   - each of the 4 players has a village (an area of any shape, of their number 1 to 4)

const { BUILDINGS } = require("../data/board");

const MIN_SIZE = 5;
const MAX_SIZE = 50;
const ALLOWED = new Set([" ", ".", "~", "=", "#", "+", "1", "2", "3", "4", ...Object.keys(BUILDINGS)]);

/** Everything wrong with a board, as a list of messages. An empty list means it's fine. */
function problemsWithBoard({ name, map }) {
  const problems = [];

  if (typeof name !== "string" || name.trim() === "") problems.push("Give the board a name.");
  else if (name.length > 40) problems.push("The name can be at most 40 characters.");

  if (!Array.isArray(map) || map.length === 0 || !map.every((row) => typeof row === "string")) {
    problems.push("The board has no tiles.");
    return problems;
  }
  const width = map[0].length;
  if (map.length < MIN_SIZE || map.length > MAX_SIZE || width < MIN_SIZE || width > MAX_SIZE) {
    problems.push(`The board must be between ${MIN_SIZE} x ${MIN_SIZE} and ${MAX_SIZE} x ${MAX_SIZE} tiles.`);
    return problems;
  }
  if (map.some((row) => row.length !== width)) {
    problems.push("Every row of the board must be the same length.");
    return problems;
  }
  const badChars = new Set(map.join("").split("").filter((c) => !ALLOWED.has(c)));
  if (badChars.size > 0) {
    problems.push(`Unknown tiles: ${[...badChars].map((c) => JSON.stringify(c)).join(", ")}.`);
    return problems;
  }

  // Every building has to be there...
  const missing = missingBuildings(map);
  if (missing.length > 0) problems.push(`The board needs every building. Missing: ${missing.join(", ")}.`);

  // ...as exactly one 4 x 4 block.
  for (const [letter, building] of Object.entries(BUILDINGS)) {
    const where = positionsOf(map, letter);
    if (where.length === 0) continue;
    const xs = where.map((p) => p.x);
    const ys = where.map((p) => p.y);
    const isOneBlock = where.length === 16 && Math.max(...xs) - Math.min(...xs) === 3 && Math.max(...ys) - Math.min(...ys) === 3;
    if (!isOneBlock) problems.push(`The ${building.name} must be one 4 x 4 block (and can only be on the board once).`);
  }

  // Every player needs a village.
  for (const seat of ["1", "2", "3", "4"]) {
    if (positionsOf(map, seat).length === 0) problems.push(`Player ${seat} needs a village.`);
  }

  return problems;
}

/** The names of the buildings that aren't on this map. (To let boards leave some out, change this.) */
function missingBuildings(map) {
  return Object.entries(BUILDINGS)
    .filter(([letter]) => positionsOf(map, letter).length === 0)
    .map(([, building]) => building.name);
}

/** Every { x, y } where this character is on the map. */
function positionsOf(map, char) {
  const where = [];
  map.forEach((row, y) => [...row].forEach((c, x) => c === char && where.push({ x, y })));
  return where;
}

module.exports = { problemsWithBoard, missingBuildings, MIN_SIZE, MAX_SIZE };
