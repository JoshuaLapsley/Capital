# Capital

<!-- One or two lines on what this project is. -->
I have already made a board game, and I want to create a way to play with some friends.

## Rules

<!-- Things Claude should always or never do. One rule per bullet. -->
- Make everything you make human readable, and easy for a human to understand
- When creating front end components, Everything needs to be well organized, and files well structured
- Make components as small as possible


## Code style

<!-- Naming, formatting, patterns to follow or avoid. -->
-

## Project structure

<!-- Where things live, e.g. card data, client, server, game logic. -->
- `Cards/`: card images.
- `cards.js`, `yearCards.json`: card data.
- `game/`: game rules (turns, draft, market, buildings, etc.), with tests in `game/game.test.js`.
- `client/`: the React frontend (screens, table, cards, choices, common components).
- `server.js`: the game server; holds the game and talks to browsers over WebSocket.

## Commands

<!-- How to run, build, and test. -->
- `npm install`: install dependencies (first time only).
- `npm run build`: build the React frontend in `client/` into `dist/`.
- `npm start`: start the game server on http://localhost:3000. It serves the built page from `dist/`, so run `npm run build` first.
- `npm run dev`: for frontend work. Start `npm start` in one terminal, then run this in another. It serves the page on http://localhost:5173 with live reload and forwards game traffic to the server on :3000.
- `npm test`: run the game-rules tests (`game/game.test.js`).
- `npm run typecheck`: check the TypeScript in `client/` for type errors without building.
- To use a different port, set `PORT` (PowerShell: `$env:PORT=4000; npm start`).

## Deploy

The game runs on the home server: `ssh joshlapsley@homeserver`. To deploy:

1. Locally: `git add --all`, `git commit`, `git push`.
2. On the server (`ssh joshlapsley@homeserver`):
   - `cd Capital`
   - `git pull`
   - `npm install` (needed because `node_modules/` isn't in git; quick if nothing changed)
   - `npm run build` (needed because `dist/` isn't in git)
   - `systemctl --user restart capital` (the server runs as the `capital` systemd user service; restarting ends any game in progress)
   - Check it: `systemctl --user is-active capital`, and `journalctl --user -u capital -n 5` for its log.

Card images (`Cards/`) aren't in git; they're copied to the server separately.

## Git

<!-- Commit message style, branching, what not to commit. -->
-
