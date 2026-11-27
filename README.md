# Capital

A multiplayer board game in the browser. One Node.js server hosts a single game room.

## Layout

```
shared/types.ts    types used by both server and browser (state + messages)
shared/board.ts    board format + validation (tiles, buildings, villages)
server/server.ts   web server + the one room (joins, turn checks, broadcasting)
server/boards.ts   save/load boards as JSON in boards/ (/api/boards)
server/game.ts     GAME RULES (placeholder: roll and move, 3 laps wins)
client/            React + TSX frontend (built with Vite)
  BoardView.tsx    draws a board (SVG)
  Editor.tsx       board editor (open the "Board editor" tab, or /#editor)
boards/            saved boards; original.json is the starting map
```

## Boards

A board is a grid of tiles: `=` road, `.` wild, `~` water (one string per
row in the JSON file). On top of the tiles sit 4x4 buildings and 2x2
village connectors, where each player's village joins the roads.

In the editor you can paint tiles (click and drag), place or remove
buildings and villages, create a new blank board of any size, and save or
load boards. The host picks the board in the lobby.

The server holds the only copy of the game state. Browsers send actions
(`roll`, `start`, ...); the server checks them (e.g. "is it your turn?"),
applies the rules, and sends the full new state to everyone.

## Develop (on your PC)

Two terminals:

```
npm install
npm run server     # game server on :3000, restarts on save
npm run dev        # frontend on http://localhost:5173 with live reload
```

Open several browser tabs to play as several players. Use a private
window for each extra player, because tabs in the same window share the
saved player ID.

## Run for real (on the Linux server)

```
npm install
npm run build      # compiles the frontend into dist/
npm start          # serves everything on http://<server>:3000
```

Use `PORT=8080 npm start` to change the port.
