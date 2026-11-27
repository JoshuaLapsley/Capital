# Capital

A multiplayer board game in the browser. One Node.js server hosts a single game room.

## Layout

```
shared/types.ts    types used by both server and browser (state + messages)
server/server.ts   web server + the one room (joins, turn checks, broadcasting)
server/game.ts     GAME RULES (placeholder: roll and move, 3 laps wins)
client/            React + TSX frontend (built with Vite)
```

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
