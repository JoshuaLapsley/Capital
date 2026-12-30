// Tests: Bots, the simple computer players for play testing.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { createGame, addPlayer } = require("../core/state");
const { startGame } = require("../flow/turns");
const { runEffects } = require("../cards/effects");
const { addBot, removeBot, botToPlay, playBotStep } = require("../bots/bot");
const { countUnitsIn, unitsOf } = require("../board/units");

/** A game in the lobby with 4 bots. */
function fourBots() {
  const game = createGame();
  for (const id of ["a", "b", "c", "d"]) assert.equal(addBot(game, id), null);
  return game;
}

test("bots fill empty seats, each with a different name, and can be removed before the game starts", () => {
  const game = createGame();
  addPlayer(game, "me", "Josh");
  addBot(game, "x");
  addBot(game, "y");
  assert.equal(new Set(game.players.map((p) => p.name)).size, 3);
  assert.equal(removeBot(game, "me"), "That's not a bot.");
  assert.equal(removeBot(game, "x"), null);
  assert.deepEqual(game.players.map((p) => p.id), ["me", "y"]);
});

test("the game only waits for a bot when it's a bot's go", () => {
  const game = createGame();
  addPlayer(game, "me", "Josh");
  for (const id of ["x", "y", "z"]) addBot(game, id);
  assert.equal(botToPlay(game), null); // still in the lobby
  startGame(game, { randomCards: true, yearCards: false });
  assert.equal(botToPlay(game), null); // Josh goes first
  game.turn = 1;
  assert.equal(botToPlay(game).id, "x");
});

test("4 bots can play a whole game, or 12 years of one, without getting stuck", () => {
  for (let round = 0; round < 4; round++) {
    const game = fourBots();
    startGame(game, { randomCards: round % 2 === 0 }); // half of them with the draft
    let steps = 0;
    while (game.phase !== "finished" && game.year <= 12) {
      playBotStep(game);
      assert.ok(++steps < 10000, "the game never moves on");
    }
    for (const player of game.players) {
      assert.ok(player.coins >= 0 && player.food >= 0, `${player.name} has ${player.coins} coins and ${player.food} food`);
    }
  }
});

test("bots walk their units to buildings, and keep 3 at home", () => {
  const game = fourBots();
  startGame(game, { randomCards: true, yearCards: false });
  const bot = game.players[0];
  for (let i = 0; i < 6; i++) {
    runEffects(game, bot, [{ type: "moveTotal", totalSpaces: 15 }], {});
    while (game.pendingChoice) playBotStep(game);
  }
  assert.equal(countUnitsIn(game, bot, "village:1"), 3);
  const buildings = new Set(unitsOf(game, bot).map((u) => u.space).filter((space) => space.startsWith("building:")));
  assert.equal(buildings.size, 3); // the City Center, where one started, and two more
});
