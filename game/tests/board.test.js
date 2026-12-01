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

// ---- Checking a board (before it's saved) ----

/** A small valid 8 x 8 board: villages in the corners, the City Center in the middle. */
const SMALL = ["11....22", "1......2", "..CCCC..", "..CCCC..", "..CCCC..", "..CCCC..", "3......4", "33....44"];

test("a small board with 4 villages and one 4 x 4 building is valid", () => {
  assert.deepEqual(problemsWithBoard({ name: "Small", map: SMALL }), []);
  assert.deepEqual(problemsWithBoard({ name: "Classic", map: CLASSIC.map }), []);
});

test("a board needs a name", () => {
  assert.deepEqual(problemsWithBoard({ name: "  ", map: SMALL }), ["Give the board a name."]);
});

test("a board must be between 5 x 5 and 50 x 50, with every row the same length", () => {
  assert.match(problemsWithBoard({ name: "x", map: ["1234"] })[0], /between 5 x 5 and 50 x 50/);
  assert.match(problemsWithBoard({ name: "x", map: Array(51).fill(".".repeat(10)) })[0], /between 5 x 5 and 50 x 50/);
  assert.match(problemsWithBoard({ name: "x", map: [...SMALL.slice(0, 7), "33...44"] })[0], /same length/);
});

test("a board can only use known tiles", () => {
  assert.match(problemsWithBoard({ name: "x", map: [...SMALL.slice(0, 7), "33..X.44"] })[0], /Unknown tiles: "X"/);
});

test("each building must be one 4 x 4 block", () => {
  const broken = SMALL.map((row, y) => (y === 2 ? "..CCC..." : row)); // one tile missing
  assert.deepEqual(problemsWithBoard({ name: "x", map: broken }), ["The City Center must be one 4 x 4 block (and can only be on the board once)."]);
});

test("every player needs a village", () => {
  const noFour = SMALL.map((row) => row.replace(/4/g, "."));
  assert.deepEqual(problemsWithBoard({ name: "x", map: noFour }), ["Player 4 needs a village."]);
});

test("a village can be any shape, and its area is the block around it", () => {
  const small = buildBoard(SMALL);
  assert.deepEqual(small.villages.find((v) => v.seat === 1), { seat: 1, x: 0, y: 0, width: 2, height: 2 });
  assert.equal(small.tiles.filter((t) => t.village === 1).length, 3); // an L shape
  assert.deepEqual(small.buildings.map((b) => b.id), ["city_center"]); // only the buildings that are on it
});

// ---- Saving boards ----

/** An empty folder to save boards in, just for one test. */
function tempFolder() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "capital-boards-"));
}

test("the Classic board is always there, first", () => {
  const folder = tempFolder();
  assert.deepEqual(savedBoards.listBoards(folder), [{ id: "classic", name: "Classic", width: 48, height: 48 }]);
  assert.equal(savedBoards.loadBoard(folder, "classic").map, CLASSIC.map);
});

test("saving a board gives it an id; it can be loaded, listed, replaced and deleted", () => {
  const folder = tempFolder();
  const { board } = savedBoards.saveBoard(folder, { name: "Small islands", map: SMALL });
  assert.match(board.id, /^small-islands-[0-9a-f]{4}$/);
  assert.deepEqual(savedBoards.loadBoard(folder, board.id), { id: board.id, name: "Small islands", map: SMALL });
  assert.deepEqual(savedBoards.listBoards(folder)[1], { id: board.id, name: "Small islands", width: 8, height: 8 });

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
  assert.equal(boardOf(game).width, 48);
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
