import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import type { ClientMessage, ServerMessage } from "../shared/types";
import * as game from "./game";
import { handleBoardsApi, loadBoard } from "./boards";

const PORT = Number(process.env.PORT ?? 3000);
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");

// ---------- 1. Web server: serves the built page from dist/ ----------
const TYPES: Record<string, string> = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
};

const httpServer = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (handleBoardsApi(req, res, urlPath)) return;
  let file = path.join(DIST, urlPath === "/" ? "index.html" : urlPath);
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, "index.html");
  if (!fs.existsSync(file)) { res.writeHead(404).end("Run `npm run build` first."); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

// ---------- 2. The one room ----------
const state = game.newGame();
state.board = loadBoard("original");
const sockets = new Map<WebSocket, string>(); // socket -> playerId

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

// Each player gets their own view of the game, so nobody receives other players' hands.
function broadcast() {
  for (const [ws, playerId] of sockets) send(ws, { type: "state", state: game.viewFor(state, playerId) });
}

function handle(ws: WebSocket, msg: ClientMessage) {
  // Joining (or rejoining after a refresh)
  if (msg.type === "join") {
    const existing = state.players.find((p) => p.id === msg.playerId);
    if (existing) {
      existing.connected = true;
      sockets.set(ws, existing.id);
      send(ws, { type: "welcome", playerId: existing.id });
      return broadcast();
    }
    if (state.phase !== "lobby") return send(ws, { type: "error", message: "Game already in progress." });
    const name = String(msg.name ?? "").trim().slice(0, 20);
    if (!name) return send(ws, { type: "error", message: "Enter a name." });

    const id = crypto.randomUUID();
    state.players.push(game.newPlayer(id, name));
    state.hostId ??= id;
    sockets.set(ws, id);
    send(ws, { type: "welcome", playerId: id });
    return broadcast();
  }

  // Everything else requires being a player
  const player = state.players.find((p) => p.id === sockets.get(ws));
  if (!player) return;

  switch (msg.type) {
    case "start":
      if (player.id !== state.hostId || state.phase !== "lobby") return;
      state.players = state.players.filter((p) => p.connected); // drop anyone who left the lobby
      if (state.players.length < 2) return send(ws, { type: "error", message: "Need at least 2 players." });
      game.startGame(state);
      break;

    case "selectBoard": {
      if (player.id !== state.hostId || state.phase !== "lobby") return;
      const board = loadBoard(msg.name);
      if (!board) return send(ws, { type: "error", message: "Board not found." });
      state.board = board;
      break;
    }

    // Game actions. The rules in game.ts refuse anything not allowed (e.g. not your turn)
    // and return a message explaining why.
    case "playCard":
    case "useBuilding":
    case "pass": {
      const error =
        msg.type === "playCard" ? game.playCard(state, player.id, msg.index)
        : msg.type === "useBuilding" ? game.useBuilding(state, player.id, msg.building)
        : game.pass(state, player.id);
      if (error) return send(ws, { type: "error", message: error });
      break;
    }

    case "reset":
      if (player.id !== state.hostId) return;
      state.phase = "lobby";
      state.players = state.players.filter((p) => p.connected);
      if (!state.players.some((p) => p.id === state.hostId)) state.hostId = state.players[0]?.id ?? null;
      state.log = [];
      break;

    default:
      return;
  }
  broadcast();
}

const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

wss.on("connection", (ws) => {
  send(ws, { type: "state", state: game.viewFor(state, null) });

  ws.on("message", (data) => {
    try {
      handle(ws, JSON.parse(String(data)));
    } catch (err) {
      console.error("Bad message:", err);
    }
  });

  ws.on("close", () => {
    const id = sockets.get(ws);
    sockets.delete(ws);
    const player = state.players.find((p) => p.id === id);
    if (!player) return;
    // Keep the seat so a page refresh rejoins as the same player.
    player.connected = false;
    broadcast();
  });
});

httpServer.listen(PORT, () => console.log(`Capital running on http://localhost:${PORT}`));
