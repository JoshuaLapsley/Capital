// Spaces: the places a unit can be, and which spaces are next to each other.
//
// Most tiles are one space each. But a whole building is ONE space, and so is a whole village:
// stepping in takes 1 move, whichever side you come from, and you can step out on any side.
//
// Every space has an id:
//   "24,31"                  a single tile (x,y)
//   "building:city_center"   a building
//   "village:1"              a player's village, by seat
//
// A space looks like this:
//   { id, terrain, building, village, size, next }
//     size   how many tiles it covers (a building is 16)
//     next   the ids of the spaces beside it (up, down, left and right; never diagonal)
//
// Walls aren't spaces, because nothing can ever stand on them. Water is, because of year card 5.

const { BUILDINGS } = require("../data/board");

const buildingNames = Object.fromEntries(Object.values(BUILDINGS).map((b) => [b.id, b.name]));

const buildingSpace = (buildingId) => `building:${buildingId}`;
const villageSpace = (seat) => `village:${seat}`;

/** The id of the space a tile is part of. */
function spaceIdOf(tile) {
  if (tile.building) return buildingSpace(tile.building);
  if (tile.village) return villageSpace(tile.village);
  return `${tile.x},${tile.y}`;
}

/** Every space on a board: id -> space. (Worked out once per board, then remembered.) */
const remembered = new WeakMap();
function spacesOf(board) {
  if (!remembered.has(board)) remembered.set(board, buildSpaces(board));
  return remembered.get(board);
}

function buildSpaces(board) {
  const spaces = new Map();
  const standable = board.tiles.filter((tile) => tile.terrain !== "wall");

  for (const tile of standable) {
    const id = spaceIdOf(tile);
    if (!spaces.has(id)) {
      spaces.set(id, { id, terrain: tile.terrain, building: tile.building, village: tile.village, size: 0, next: new Set() });
    }
    spaces.get(id).size++;
  }

  for (const tile of standable) {
    const space = spaces.get(spaceIdOf(tile));
    for (const neighbour of board.neighbours(tile)) {
      const nextId = spaceIdOf(neighbour);
      if (neighbour.terrain !== "wall" && nextId !== space.id) space.next.add(nextId);
    }
  }
  return spaces;
}

/** A space in words, for the log, e.g. "the City Center", "their village" or "a road". */
function describeSpace(space) {
  if (space.building) return `the ${buildingNames[space.building]}`;
  if (space.village) return "their village";
  return { wild: "the wild", water: "the water", road: "a road", gate: "a gate" }[space.terrain];
}

module.exports = { spacesOf, spaceIdOf, buildingSpace, villageSpace, describeSpace };
