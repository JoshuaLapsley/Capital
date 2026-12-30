// The Capital game server. Run with: node server.js   (or: npm start)
//
// It does three things:
//   1. Serves the web page (the built frontend in dist/) and the card images (in Cards/).
//   2. Holds the one game everyone plays in.
//   3. Talks to each browser over a WebSocket: browsers send actions ("I pick card 3"),
//      the server checks them with the rules in game/, and sends everyone the new state.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { WebSocketServer } = require("ws");

const cards = require("./game/data/cards");
const buildings = require("./game/buildings/buildings");
const { boardForScreen } = require("./game/board/board");
const savedBoards = require("./game/board/savedBoards");
const { createGame, addPlayer } = require("./game/core/state");
const { startGame, playCard, useBuilding, pass } = require("./game/flow/turns");
const { draftPick } = require("./game/flow/draft");
const { playBattleCard, doneBattling } = require("./game/battles/battle");
const { answerChoice } = require("./game/cards/choices");
const { viewFor } = require("./game/core/view");
const { createHistory, remember, takeBack } = require("./game/core/history");
const { log } = require("./game/core/state");
const { addBot, removeBot, botToPlay, playBotStep } = require("./game/bots/bot");

const PORT = Number(process.env.PORT) || 3000;

// ---------------------------------------------------------------------------------------------
// 1. Serving files
// ---------------------------------------------------------------------------------------------

const DIST = path.join(__dirname, "dist"); // the built frontend (npm run build)
const CARD_IMAGES = path.join(__dirname, "Cards");
const SAVED_BOARDS = path.join(__dirname, "saved-boards"); // boards made in the board editor (not in git)

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

/** Send a file from inside `folder`, or a 404. Refuses paths that try to leave the folder. */
function sendFile(res, folder, relativePath) {
  const file = path.join(folder, relativePath);
  if (!file.startsWith(folder + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end("Not found");
    return;
  }
  res.writeHead(200, {
    "Content-Type": CONTENT_TYPES[path.extname(file)] || "application/octet-stream",
    // The page itself must never be cached, so a refresh always gets the latest version.
    // (The files it loads from /assets/ have a new name every build, so they're safe to cache.)
    "Cache-Control": file.endsWith(".html") ? "no-cache" : "public, max-age=3600",
  });
  fs.createReadStream(file).pipe(res);
}

/**
 * Which build of the page is current. Each build gives the page's script a new file name
 * (e.g. assets/index-BlOuDy1u.js), so that name works as a version number.
 * Browsers compare it with the version they loaded, and reload if they're out of date.
 */
function currentVersion() {
  const indexHtml = path.join(DIST, "index.html");
  if (!fs.existsSync(indexHtml)) return "no build";
  const match = fs.readFileSync(indexHtml, "utf8").match(/assets\/index-[^"]+\.js/);
  return match ? match[0] : "unknown";
}
const VERSION = currentVersion();

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split("?")[0]);

  if (urlPath === "/api/cards") {
    // Every card's details, so the page can show names, text and images.
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(cards));
  } else if (urlPath === "/api/buildings") {
    // Every building and its actions, so the page can show the building buttons.
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(buildings));
  } else if (urlPath === "/api/boards" || urlPath.startsWith("/api/boards/")) {
    handleBoards(req, res, urlPath.slice("/api/boards/".length));
  } else if (urlPath.startsWith("/Cards/")) {
    sendFile(res, CARD_IMAGES, urlPath.slice("/Cards/".length));
  } else if (urlPath === "/") {
    sendFile(res, DIST, "index.html");
  } else {
    sendFile(res, DIST, urlPath.slice(1));
  }
});

/**
 * The board editor's requests:
 *   GET    /api/boards        every board: [{ id, name, width, height }]
 *   GET    /api/boards/<id>   one board, ready to draw: { id, name, map, legend }
 *   POST   /api/boards        save a board: { id?, name, map } (with the id of a saved board, it's replaced)
 *                             -> { id, name }, or 400 { problems: [...] } if it isn't valid
 *   DELETE /api/boards/<id>   delete a saved board
 */
function handleBoards(req, res, id) {
  const reply = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };

  if (req.method === "GET" && !id) return reply(200, savedBoards.listBoards(SAVED_BOARDS));
  if (req.method === "GET") {
    const board = savedBoards.loadBoard(SAVED_BOARDS, id);
    return board ? reply(200, { id: board.id, ...boardForScreen(board.name, board.map) }) : reply(404, { problems: ["There's no board like that."] });
  }
  if (req.method === "DELETE" && id) {
    const error = savedBoards.deleteBoard(SAVED_BOARDS, id);
    return error ? reply(400, { problems: [error] }) : reply(200, {});
  }
  if (req.method === "POST" && !id) {
    readJson(req, (body) => {
      if (!body) return reply(400, { problems: ["That isn't a board."] });
      const result = savedBoards.saveBoard(SAVED_BOARDS, { id: body.id, name: body.name, map: body.map });
      if (result.problems) return reply(400, { problems: result.problems });
      return reply(200, { id: result.board.id, name: result.board.name });
    });
    return;
  }
  reply(404, { problems: ["Not found."] });
}

/** Read a request's body as JSON (up to 200 KB; a 50 x 50 board is about 3 KB). Calls back with null if it isn't. */
function readJson(req, callback) {
  let text = "";
  let tooBig = false;
  req.on("data", (chunk) => {
    text += chunk;
    if (text.length > 200_000) {
      tooBig = true;
      req.destroy();
    }
  });
  req.on("end", () => {
    if (tooBig) return callback(null);
    try {
      callback(JSON.parse(text));
    } catch {
      callback(null);
    }
  });
}

// ---------------------------------------------------------------------------------------------
// 2. The one game
// ---------------------------------------------------------------------------------------------

let game = createGame();
const history = createHistory(); // earlier copies of the game, for Undo (see game/core/history.js)

/** Start over: a new game in the lobby, with the same players. Undo can't go back past this. */
function resetGame() {
  const players = game.players;
  game = createGame();
  for (const p of players) addPlayer(game, p.id, p.name, { isBot: p.isBot });
  history.length = 0;
}

/**
 * Run a game action. If it worked, save how the game was just before it, so Undo can go back.
 * (If it was refused, nothing changed, so there's nothing to save.)
 */
function undoable(action) {
  const before = structuredClone(game);
  const error = action();
  if (!error) remember(history, before);
  return error;
}

/** Undo: go back to how the game was before the last thing a real player did (and everything bots did since). */
function undo(playerId) {
  const previous = takeBack(history);
  if (!previous) return "There's nothing to undo.";
  const who = game.players.find((p) => p.id === playerId)?.name ?? "Someone";
  game = previous;
  log(game, `${who} pressed Undo.`);
  return null;
}

const BOT_PAUSE = 1000; // how long a bot waits before each thing it does, so people can follow along (in ms)
let botTimer = null;

/**
 * If the game is waiting for a bot, it does one thing after a short pause, and so on until it's a real player's go.
 * Called after anything changes. What bots do isn't saved for Undo, so Undo goes back to the last thing a real player did.
 */
function letBotsPlay() {
  clearTimeout(botTimer);
  if (!botToPlay(game)) return;
  botTimer = setTimeout(() => {
    const before = structuredClone(game);
    try {
      playBotStep(game);
    } catch (err) {
      // A bug: put the game back as it was, and say so. Bots try again after the next thing a player does (e.g. Undo).
      console.error("A bot got stuck:", err);
      game = before;
      log(game, `${botToPlay(game).name} got stuck. Press Undo to try again.`);
      broadcast();
      return;
    }
    broadcast();
    letBotsPlay();
  }, BOT_PAUSE);
}

// ---------------------------------------------------------------------------------------------
// 3. Messages from browsers
// ---------------------------------------------------------------------------------------------
//
// Browser -> server:
//   { type: "join", name, playerId? }   join the game (or rejoin with your id after a refresh)
//   { type: "leave" }                   leave, while still in the lobby
//   { type: "addBot" }                  put a bot in an empty seat, while still in the lobby
//   { type: "removeBot", botId }        take a bot out again
//   { type: "start", boardId }          start the game (needs 4 players), on that board (see /api/boards)
//   { type: "startRandom", boardId }    the same, but skipping the draft: everyone gets 4 random Year 0-4 cards
//   { type: "draftPick", index }        pick a card from the draft
//   { type: "playCard", index }         play a card from your hand
//   { type: "useBuilding", building, action }   take an action at a building, e.g. "city_center", "power"
//   { type: "pass" }                    pass for the rest of the year
//   { type: "playBattleCard", index }   in the battle: play a battle card from your hand
//   { type: "doneBattling" }            in the battle: you're done playing battle cards
//   { type: "choose", handIndex }       answer a card's question, e.g. which card to trash
//   { type: "choose", skip: true }      answer by choosing nothing, e.g. don't trash a card
//   { type: "choose", amount }          answer with a number, e.g. how many coins to spend at the Bakery
//   { type: "choose", cardId }          answer with a card, e.g. which horse to buy at the Stables
//   { type: "choose", unitId, space }   answer by moving a unit to a space on the board
//   { type: "undo" }                    go back to how the game was before the last action
//   { type: "reset" }                   start a new game with the same players
//
// Server -> browser:
//   { type: "version", version }        which build of the page is current (sent when you connect)
//   { type: "welcome", playerId }       you're in; remember this id to rejoin
//   { type: "state", game, connected, canUndo }  the game as you're allowed to see it, who's online,
//                                       and whether there's anything to undo
//   { type: "error", message }          what you tried isn't allowed, and why

/** Handle one message. Returns an error message, or null if it worked. */
function handle(socket, msg) {
  if (msg.type === "join") {
    // Rejoining after a refresh: same id, same seat.
    if (game.players.some((p) => p.id === msg.playerId)) {
      socket.playerId = msg.playerId;
      send(socket, { type: "welcome", playerId: msg.playerId });
      return null;
    }
    const name = String(msg.name || "").trim().slice(0, 20);
    if (!name) return "Enter a name.";
    const id = crypto.randomUUID();
    const error = addPlayer(game, id, name);
    if (error) return error;
    socket.playerId = id;
    send(socket, { type: "welcome", playerId: id });
    return null;
  }

  // Everything else needs you to be in the game.
  const playerId = socket.playerId;
  if (!game.players.some((p) => p.id === playerId)) return "Join the game first.";

  switch (msg.type) {
    case "leave":
      if (game.phase !== "lobby") return "You can only leave before the game starts.";
      game.players = game.players.filter((p) => p.id !== playerId);
      socket.playerId = null;
      return null;
    case "addBot":
      return addBot(game, crypto.randomUUID());
    case "removeBot":
      return removeBot(game, msg.botId);
    // Game actions: each one can be undone.
    case "start":
    case "startRandom": {
      const board = savedBoards.loadBoard(SAVED_BOARDS, msg.boardId || savedBoards.CLASSIC_ID);
      if (!board) return "That board doesn't exist any more. Choose another.";
      return undoable(() => startGame(game, { board, randomCards: msg.type === "startRandom" }));
    }
    case "draftPick":
      return undoable(() => draftPick(game, playerId, msg.index));
    case "playCard":
      return undoable(() => playCard(game, playerId, msg.index));
    case "useBuilding":
      return undoable(() => useBuilding(game, playerId, msg.building, msg.action));
    case "pass":
      return undoable(() => pass(game, playerId));
    case "playBattleCard":
      return undoable(() => playBattleCard(game, playerId, msg.index));
    case "doneBattling":
      return undoable(() => doneBattling(game, playerId));
    case "choose":
      return undoable(() =>
        answerChoice(game, playerId, {
          handIndex: msg.handIndex,
          skip: msg.skip === true,
          yes: msg.yes === true,
          amount: msg.amount,
          cardId: msg.cardId,
          unitId: msg.unitId,
          space: msg.space,
        }),
      );
    case "undo":
      return undo(playerId);
    case "reset":
      resetGame();
      return null;
    default:
      return "Unknown action.";
  }
}

// ---------------------------------------------------------------------------------------------
// 4. Connections
// ---------------------------------------------------------------------------------------------

const wss = new WebSocketServer({ server, path: "/ws" });

function send(socket, msg) {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(msg));
}

/** Send everyone their own view of the game. */
function broadcast() {
  const connected = [...wss.clients].map((s) => s.playerId).filter(Boolean);
  for (const socket of wss.clients) {
    send(socket, { type: "state", game: viewFor(game, socket.playerId), connected, canUndo: history.length > 0 });
  }
}

wss.on("connection", (socket) => {
  socket.playerId = null;
  send(socket, { type: "version", version: VERSION }); // lets an out-of-date page reload itself
  broadcast();

  socket.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }
    let error;
    try {
      error = handle(socket, msg);
    } catch (err) {
      // A bug in the rules shouldn't crash the server for everyone.
      console.error("Error handling", msg, err);
      error = "Something went wrong on the server.";
    }
    if (error) send(socket, { type: "error", message: error });
    broadcast();
    if (!error && msg.type !== "join") letBotsPlay();
  });

  socket.on("close", broadcast);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Capital server running on port ${PORT}`);
});
