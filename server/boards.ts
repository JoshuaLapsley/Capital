// Saving and loading boards as JSON files in the boards/ folder, plus the HTTP API the editor uses:
//   GET  /api/boards         -> ["original", ...]
//   GET  /api/boards/:name   -> Board
//   PUT  /api/boards/:name   -> save Board (body is the board JSON)
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { type Board, isValidBoardName, validateBoard } from "../shared/board";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../boards");
fs.mkdirSync(DIR, { recursive: true });

const fileFor = (name: string) => path.join(DIR, `${name}.json`);

export function listBoards(): string[] {
  return fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
}

export function loadBoard(name: string): Board | null {
  if (!isValidBoardName(name) || !fs.existsSync(fileFor(name))) return null;
  try {
    const board = JSON.parse(fs.readFileSync(fileFor(name), "utf8"));
    return validateBoard(board) ? null : board;
  } catch {
    return null;
  }
}

function json(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

/** Handles /api/boards requests. Returns false if the URL isn't ours. */
export function handleBoardsApi(req: http.IncomingMessage, res: http.ServerResponse, urlPath: string): boolean {
  if (urlPath === "/api/boards" && req.method === "GET") {
    json(res, 200, listBoards());
    return true;
  }
  const m = urlPath.match(/^\/api\/boards\/([^/]+)$/);
  if (!m) return false;
  const name = m[1];
  if (!isValidBoardName(name)) return json(res, 400, { error: "Bad board name." }), true;

  if (req.method === "GET") {
    const board = loadBoard(name);
    board ? json(res, 200, board) : json(res, 404, { error: "No such board." });
    return true;
  }

  if (req.method === "PUT") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) req.destroy(); // boards are small; refuse anything huge
    });
    req.on("end", () => {
      let board: Board;
      try {
        board = JSON.parse(body);
      } catch {
        return json(res, 400, { error: "Invalid JSON." });
      }
      board.name = name;
      const error = validateBoard(board);
      if (error) return json(res, 400, { error });
      fs.writeFileSync(fileFor(name), JSON.stringify(board, null, 2));
      json(res, 200, { ok: true });
    });
    return true;
  }

  json(res, 405, { error: "Method not allowed." });
  return true;
}
