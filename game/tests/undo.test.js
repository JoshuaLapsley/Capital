// Tests: Undo.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { createHistory, remember, takeBack } = require("../core/history");
const { playCard, useBuilding, pass } = require("../flow/turns");
const { newGame } = require("./helpers");

// ---- Undo (game/core/history.js) ----


test("undo goes back to exactly how the game was before the last action", () => {
  const { game, alice } = newGame();
  const history = createHistory();
  alice.hand = ["mine", "rake"];
  remember(history, game);
  playCard(game, "a", 0); // Mine: +2 coins, Bob's turn
  const before = takeBack(history);
  assert.equal(before.players[0].coins, 15);
  assert.deepEqual(before.players[0].hand, ["mine", "rake"]);
  assert.equal(before.turn, 0);
  assert.equal(game.players[0].coins, 17); // the saved copy didn't change when the game did
});

test("undo can go back several steps, and then there's nothing left to undo", () => {
  const { game } = newGame();
  const history = createHistory();
  remember(history, game);
  pass(game, "a");
  remember(history, game);
  pass(game, "b");
  assert.equal(takeBack(history).turn, 1); // before Bob passed
  assert.equal(takeBack(history).turn, 0); // before Alice passed
  assert.equal(takeBack(history), null);
});

test("the log names the building action without a doubled full stop", () => {
  const { game } = newGame();
  game.trash = ["rake"];
  useBuilding(game, "a", "midden", "gainFromTrash"); // label ends with "."
  assert.ok(game.log.includes("Alice used Midden: Gain a card from the trash for free."));
});
