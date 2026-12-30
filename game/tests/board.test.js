// Tests: The board: its tiles, buildings, villages, and the roads that join them.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { CLASSIC, buildBoard, boardOf } = require("../board/board");
const { problemsWithBoard } = require("../board/validate");
const savedBoards = require("../board/savedBoards");
const { newGameInDraft } = require("./helpers");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const board = buildBoard(CLASSIC.map); // the Classic board

/** Can you get from a tile to a goal tile by walking along road and through gates (and the village you start in)? Searches outwards, tile by tile. */
function roadConnects(start, isGoal) {
  const seen = new Set([start]);
  const toVisit = [start];
  while (toVisit.length > 0) {
    const tile = toVisit.shift();
    for (const next of board.neighbours(tile)) {
      if (isGoal(next)) return true;
      const walkable = next.terrain === "road" || next.terrain === "gate" || (next.village !== null && next.village === start.village);
      if (walkable && !seen.has(next)) {
        seen.add(next);
        toVisit.push(next);
      }
    }
  }
  return false;
}

test("the board is 50 x 50: the 30 x 30 picture, a city wall round it, and 9 tiles out to a village on each side", () => {
  assert.equal(board.width, 50);
  assert.equal(board.height, 50);
});

test("every tile can be looked up by where it is", () => {
  const tile = board.tileAt(24, 24);
  assert.deepEqual(tile, { x: 24, y: 24, terrain: "building", building: "city_center", village: null });
  assert.equal(board.tileAt(0, 0), null); // a corner: not part of the board
  assert.equal(board.tileAt(-1, 5), null); // off the edge
});

test("the board has wild, water and road tiles, as in the picture", () => {
  assert.equal(board.tileAt(10, 10).terrain, "wild"); // the picture's top-left corner
  assert.equal(board.tileAt(39, 10).terrain, "water"); // the picture's top-right corner
  assert.equal(board.tileAt(24, 31).terrain, "road"); // the road south of the City Center
});

test("there are 9 buildings, each a 4 x 4 block, and the City Center is in the middle", () => {
  assert.equal(board.buildings.length, 9);
  for (const b of board.buildings) {
    assert.equal(b.width, 4, b.name);
    assert.equal(b.height, 4, b.name);
    assert.equal(board.tiles.filter((t) => t.building === b.id).length, 16, b.name);
  }
  const cityCenter = board.buildings.find((b) => b.id === "city_center");
  assert.deepEqual([cityCenter.x, cityCenter.y], [23, 23]);
});

test("each player has a 2 x 2 village at the end of a road: 1 top, 2 bottom, 3 right, 4 left", () => {
  const where = Object.fromEntries(board.villages.map((v) => [v.seat, [v.x, v.y]]));
  assert.deepEqual(where, { 1: [24, 0], 2: [24, 48], 3: [48, 24], 4: [0, 24] });
  for (const v of board.villages) assert.equal(board.tiles.filter((t) => t.village === v.seat).length, 4);
});

test("outside each gate, the road carries on 7 tiles to the village", () => {
  for (let y = 2; y <= 8; y++) {
    assert.equal(board.tileAt(24, y).terrain, "road", `top road at y ${y}`);
    assert.equal(board.tileAt(25, y).terrain, "road", `top road at y ${y}`);
  }
  assert.equal(board.tileAt(24, 9).terrain, "gate"); // then the gate
  assert.equal(board.tileAt(24, 10).terrain, "road"); // and inside, the picture's road
  assert.equal(board.tileAt(23, 5), null); // the road out is only 2 tiles wide
});

test("the capital has a city wall all the way round it, with a 2-tile gate on each side", () => {
  const ring = board.tiles.filter((t) => (t.x === 9 || t.x === 40 || t.y === 9 || t.y === 40) && t.x >= 9 && t.x <= 40 && t.y >= 9 && t.y <= 40);
  assert.equal(ring.length, 4 * 31); // the ring round the 30 x 30 capital (32 x 32 on the outside)
  assert.ok(ring.every((t) => t.terrain === "wall" || t.terrain === "gate"));
  const gates = ring.filter((t) => t.terrain === "gate").map((t) => [t.x, t.y]);
  assert.deepEqual(gates.sort(), [[24, 9], [24, 40], [25, 9], [25, 40], [40, 24], [40, 25], [9, 24], [9, 25]].sort());
});

test("the only ways out of the capital are through the gates", () => {
  // Walk from the City Center over anything except walls and gates: you never get outside the wall.
  const start = board.tileAt(24, 24);
  const seen = new Set([start]);
  const toVisit = [start];
  while (toVisit.length > 0) {
    for (const next of board.neighbours(toVisit.shift())) {
      if (next.terrain === "wall" || next.terrain === "gate" || seen.has(next)) continue;
      seen.add(next);
      toVisit.push(next);
    }
  }
  assert.ok([...seen].every((t) => t.x > 9 && t.x < 40 && t.y > 9 && t.y < 40));
});

test("every village is joined to the City Center by road, through a gate", () => {
  for (const v of board.villages) {
    const start = board.tileAt(v.x, v.y);
    assert.ok(roadConnects(start, (t) => t.building === "city_center"), `village ${v.seat}`);
  }
});

// ---- Checking a board (before it's saved) ----

/** A small valid board, 12 x 20: 4 villages round the City Center at the top, and the other 8 buildings below. */
const fourRows = (row) => [row, row, row, row];
const SMALL = [
  "11....22....",
  "1......2....",
  ...fourRows("..CCCC......"),
  "3......4....",
  "33....44....",
  ...fourRows("DDDDSSSSMMMM"),
  ...fourRows("KKKKBBBBYYYY"),
  ...fourRows("HHHHRRRR...."),
];

test("a small board with 4 villages and every building is valid", () => {
  assert.deepEqual(problemsWithBoard({ name: "Small", map: SMALL }), []);
  assert.deepEqual(problemsWithBoard({ name: "Classic", map: CLASSIC.map }), []);
});

test("a board needs a name", () => {
  assert.deepEqual(problemsWithBoard({ name: "  ", map: SMALL }), ["Give the board a name."]);
});

test("a board must be between 5 x 5 and 50 x 50, with every row the same length", () => {
  assert.match(problemsWithBoard({ name: "x", map: ["1234"] })[0], /between 5 x 5 and 50 x 50/);
  assert.match(problemsWithBoard({ name: "x", map: Array(51).fill(".".repeat(10)) })[0], /between 5 x 5 and 50 x 50/);
  assert.match(problemsWithBoard({ name: "x", map: [...SMALL.slice(0, -1), "HHHHRRRR"] })[0], /same length/);
});

test("walls and gates are allowed tiles", () => {
  const walled = SMALL.map((row, y) => (y === 1 ? "1#+...#2...." : row));
  assert.deepEqual(problemsWithBoard({ name: "x", map: walled }), []);
  assert.equal(buildBoard(walled).tileAt(1, 1).terrain, "wall");
  assert.equal(buildBoard(walled).tileAt(2, 1).terrain, "gate");
});

test("a board can only use known tiles", () => {
  assert.match(problemsWithBoard({ name: "x", map: [...SMALL.slice(0, -1), "HHHHRRRR..X."] })[0], /Unknown tiles: "X"/);
});

test("each building must be one 4 x 4 block", () => {
  const broken = SMALL.map((row, y) => (y === 2 ? "..CCC......." : row)); // one tile missing
  assert.deepEqual(problemsWithBoard({ name: "x", map: broken }), ["The City Center must be one 4 x 4 block (and can only be on the board once)."]);
});

test("a board needs every building, and says which are missing", () => {
  const map = SMALL.map((row) => row.replace(/[HM]/g, "."));
  assert.deepEqual(problemsWithBoard({ name: "x", map }), ["The board needs every building. Missing: Market, School."]);
});

test("every player needs a village", () => {
  const noFour = SMALL.map((row) => row.replace(/4/g, "."));
  assert.deepEqual(problemsWithBoard({ name: "x", map: noFour }), ["Player 4 needs a village."]);
});

test("a village can be any shape, and its area is the block around it", () => {
  const small = buildBoard(SMALL);
  assert.deepEqual(small.villages.find((v) => v.seat === 1), { seat: 1, x: 0, y: 0, width: 2, height: 2 });
  assert.equal(small.tiles.filter((t) => t.village === 1).length, 3); // an L shape
});

// ---- Saving boards ----

/** An empty folder to save boards in, just for one test. */
function tempFolder() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "capital-boards-"));
}

test("the Classic board is always there, first", () => {
  const folder = tempFolder();
  assert.deepEqual(savedBoards.listBoards(folder), [{ id: "classic", name: "Classic", width: 50, height: 50 }]);
  assert.equal(savedBoards.loadBoard(folder, "classic").map, CLASSIC.map);
});

test("saving a board gives it an id; it can be loaded, listed, replaced and deleted", () => {
  const folder = tempFolder();
  const { board } = savedBoards.saveBoard(folder, { name: "Small islands", map: SMALL });
  assert.match(board.id, /^small-islands-[0-9a-f]{4}$/);
  assert.deepEqual(savedBoards.loadBoard(folder, board.id), { id: board.id, name: "Small islands", map: SMALL });
  assert.deepEqual(savedBoards.listBoards(folder)[1], { id: board.id, name: "Small islands", width: 12, height: 20 });

  savedBoards.saveBoard(folder, { id: board.id, name: "Renamed", map: SMALL }); // same id: replaced
  assert.equal(savedBoards.listBoards(folder).length, 2);
  assert.equal(savedBoards.loadBoard(folder, board.id).name, "Renamed");

  assert.equal(savedBoards.deleteBoard(folder, board.id), null);
  assert.equal(savedBoards.loadBoard(folder, board.id), null);
});

test("a board that isn't valid isn't saved", () => {
  const folder = tempFolder();
  const result = savedBoards.saveBoard(folder, { name: "", map: SMALL });
  assert.deepEqual(result, { problems: ["Give the board a name."] });
  assert.equal(savedBoards.listBoards(folder).length, 1);
});

test("the Classic board can't be replaced or deleted: saving it makes a new board", () => {
  const folder = tempFolder();
  const { board } = savedBoards.saveBoard(folder, { id: "classic", name: "My classic", map: CLASSIC.map });
  assert.notEqual(board.id, "classic");
  assert.equal(savedBoards.loadBoard(folder, "classic").name, "Classic");
  assert.equal(savedBoards.deleteBoard(folder, "classic"), "The Classic board can't be deleted.");
});

test("board ids can't reach outside the folder", () => {
  const folder = tempFolder();
  assert.equal(savedBoards.loadBoard(folder, "../package"), null);
  assert.equal(savedBoards.deleteBoard(folder, "../package"), "There's no board like that.");
});

// ---- Playing on a board ----

test("a game is played on the Classic board unless another is chosen", () => {
  const { game } = newGameInDraft();
  assert.equal(game.board.name, "Classic");
  assert.equal(boardOf(game).width, 50);
});

test("a game can be started on a chosen board", () => {
  const { createGame, addPlayer } = require("../core/state");
  const { startGame } = require("../flow/turns");
  const game = createGame();
  for (const id of ["a", "b", "c", "d"]) addPlayer(game, id, id);
  startGame(game, { board: { name: "Small", map: SMALL } });
  assert.deepEqual(game.board, { name: "Small", map: SMALL });
  assert.equal(boardOf(game).tileAt(0, 0).village, 1);
});
