// Tests: The board: its tiles, buildings, villages, and the roads that join them.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const board = require("../board/board");

/** Can you get from a tile to a goal tile by walking along road (and the village you start in)? Searches outwards, tile by tile. */
function roadConnects(start, isGoal) {
  const seen = new Set([start]);
  const toVisit = [start];
  while (toVisit.length > 0) {
    const tile = toVisit.shift();
    for (const next of board.neighbours(tile)) {
      if (isGoal(next)) return true;
      const walkable = next.terrain === "road" || (next.village !== null && next.village === start.village);
      if (walkable && !seen.has(next)) {
        seen.add(next);
        toVisit.push(next);
      }
    }
  }
  return false;
}

test("the board is 48 x 48: the 30 x 30 picture, plus 9 tiles out to a village on each side", () => {
  assert.equal(board.width, 48);
  assert.equal(board.height, 48);
});

test("every tile can be looked up by where it is", () => {
  const tile = board.tileAt(23, 23);
  assert.deepEqual(tile, { x: 23, y: 23, terrain: "building", building: "city_center", village: null });
  assert.equal(board.tileAt(0, 0), null); // a corner: not part of the board
  assert.equal(board.tileAt(-1, 5), null); // off the edge
});

test("the board has wild, water and road tiles, as in the picture", () => {
  assert.equal(board.tileAt(9, 9).terrain, "wild"); // the picture's top-left corner
  assert.equal(board.tileAt(38, 9).terrain, "water"); // the picture's top-right corner
  assert.equal(board.tileAt(23, 30).terrain, "road"); // the road south of the City Center
});

test("there are 9 buildings, each a 4 x 4 block, and the City Center is in the middle", () => {
  assert.equal(board.buildings.length, 9);
  for (const b of board.buildings) {
    assert.equal(b.width, 4, b.name);
    assert.equal(b.height, 4, b.name);
    assert.equal(board.tiles.filter((t) => t.building === b.id).length, 16, b.name);
  }
  const cityCenter = board.buildings.find((b) => b.id === "city_center");
  assert.deepEqual([cityCenter.x, cityCenter.y], [22, 22]);
});

test("each player has a 2 x 2 village at the end of a road: 1 top, 2 bottom, 3 right, 4 left", () => {
  const where = Object.fromEntries(board.villages.map((v) => [v.seat, [v.x, v.y]]));
  assert.deepEqual(where, { 1: [23, 0], 2: [23, 46], 3: [46, 23], 4: [0, 23] });
  for (const v of board.villages) assert.equal(board.tiles.filter((t) => t.village === v.seat).length, 4);
});

test("the road out to each village is 9 tiles long (the 2 black tiles in the picture, plus 7 more)", () => {
  for (let y = 2; y <= 10; y++) {
    assert.equal(board.tileAt(23, y).terrain, "road", `top road at y ${y}`);
    assert.equal(board.tileAt(24, y).terrain, "road", `top road at y ${y}`);
  }
  assert.equal(board.tileAt(23, 11).terrain, "road"); // and it carries on into the picture's road
  assert.equal(board.tileAt(22, 5), null); // the road out is only 2 tiles wide
});

test("every village is joined to the City Center by road", () => {
  for (const v of board.villages) {
    const start = board.tileAt(v.x, v.y);
    assert.ok(roadConnects(start, (t) => t.building === "city_center"), `village ${v.seat}`);
  }
});
