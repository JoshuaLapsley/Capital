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
- `Cards/`: card images (not in git; copied to the server separately).
- `game/`: the game rules, grouped by part of the game:
  - `core/`: the game object (`state.js`), the numbers (`settings.js`), undo (`history.js`), what each player sees (`view.js`).
  - `flow/`: how the game moves forward: the draft, years, turns, and "each player in turn" (`eachPlayer.js`).
  - `cards/`: decks and drawing, card effects (`effects.js`), and answering choices (`choices.js`).
  - `buildings/`: the buildings and their actions, the Market, and what things cost (`prices.js`).
  - `yearCards/`: flipping year cards (`yearCards.js`) and each card's special condition (`conditions.js`).
  - `battles/`: the battle at the end of each year (`battle.js`) and who places where (`placements.js`, including tie breakers).
  - `board/`: boards as tiles (`board.js`: `buildBoard(map)`, `boardOf(game)`, `tileAt`, `neighbours`), checking a board (`validate.js`), and boards saved from the editor (`savedBoards.js`). Units are here too: which places count as one space (`spaces.js`), everyone's units (`units.js`), and where they can go and what it costs (`movement.js`).
  - Each game's board is in `game.board = { name, map }`, chosen in the lobby (Classic if none).
  - `bots/`: simple computer players for play testing: random choices (`bot.js`), but units head for buildings (`botMovement.js`).
  - `data/`: the game's data: `cards.js` (player cards), `yearCards.js` (year cards), `board.js` (the Classic board as a text map, and the building letters).
  - `Boards/board6.png` (at the project root): the original board picture the map was read from.
  - `tests/`: the tests, one file per part of the game; shared setup in `helpers.js`.
- `client/`: the React frontend (screens, table, cards, choices, common components, `board/` for drawing boards, `editor/` for the board editor).
- `saved-boards/` (on the server only, not in git): boards made in the board editor, one JSON file each.
- `server.js`: the game server; holds the game and talks to browsers over WebSocket.

## Commands

<!-- How to run, build, and test. -->
- `npm install`: install dependencies (first time only).
- `npm run build`: build the React frontend in `client/` into `dist/`.
- `npm start`: start the game server on http://localhost:3000. It serves the built page from `dist/`, so run `npm run build` first.
- `npm run dev`: for frontend work. Start `npm start` in one terminal, then run this in another. It serves the page on http://localhost:5173 with live reload and forwards game traffic to the server on :3000.
- `npm test`: run the game-rules tests (every `*.test.js` file in `game/tests/`).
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
