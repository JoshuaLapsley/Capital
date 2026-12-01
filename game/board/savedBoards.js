// The boards made in the board editor, saved as files on the server: one file per board,
// <folder>/<id>.json = { id, name, map }. (The server uses saved-boards/, which isn't in git,
// so deploying never touches them.)
//
// The Classic board (the one from the board picture) is always there too. It can't be changed or
// deleted, but you can load it in the editor and save a copy under a new name.

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { CLASSIC } = require("./board");
const { problemsWithBoard } = require("./validate");

const CLASSIC_ID = "classic";
const ID_PATTERN = /^[a-z0-9-]{1,40}$/; // ids are made here, so they're always like this (no "../" tricks)

/** Every board you can play on, Classic first: [{ id, name, width, height }]. */
function listBoards(folder) {
  const saved = savedIds(folder).map((id) => loadBoard(folder, id));
  saved.sort((a, b) => a.name.localeCompare(b.name));
  return [{ id: CLASSIC_ID, ...CLASSIC }, ...saved].map(({ id, name, map }) => ({ id, name, width: map[0].length, height: map.length }));
}

/** One board: { id, name, map }, or null if there's no board with that id. */
function loadBoard(folder, id) {
  if (id === CLASSIC_ID) return { id: CLASSIC_ID, ...CLASSIC };
  if (!ID_PATTERN.test(id)) return null;
  const file = path.join(folder, `${id}.json`);
  if (!fs.existsSync(file)) return null;
  const { name, map } = JSON.parse(fs.readFileSync(file, "utf8"));
  return { id, name, map };
}

/**
 * Save a board. With the id of a saved board, it's replaced; without one (or with Classic's),
 * it's saved as a new board. Returns { board } if it worked, or { problems: [...] } if it isn't valid.
 */
function saveBoard(folder, { id, name, map }) {
  const problems = problemsWithBoard({ name, map });
  if (problems.length > 0) return { problems };

  const isUpdate = id && id !== CLASSIC_ID && ID_PATTERN.test(id) && fs.existsSync(path.join(folder, `${id}.json`));
  const boardId = isUpdate ? id : newId(name);
  const board = { id: boardId, name: name.trim(), map };
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, `${boardId}.json`), JSON.stringify(board, null, 2));
  return { board };
}

/** Delete a saved board. Returns an error message, or null if it worked. */
function deleteBoard(folder, id) {
  if (id === CLASSIC_ID) return "The Classic board can't be deleted.";
  if (!ID_PATTERN.test(id)) return "There's no board like that.";
  const file = path.join(folder, `${id}.json`);
  if (!fs.existsSync(file)) return "There's no board like that.";
  fs.unlinkSync(file);
  return null;
}

/** The ids of the saved boards (the file names, without .json). */
function savedIds(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -".json".length))
    .filter((id) => ID_PATTERN.test(id));
}

/** A new id from the name, e.g. "Small islands" -> "small-islands-3f9a". */
function newId(name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "board";
  return `${slug}-${crypto.randomBytes(2).toString("hex")}`;
}

module.exports = { listBoards, loadBoard, saveBoard, deleteBoard, CLASSIC_ID };
