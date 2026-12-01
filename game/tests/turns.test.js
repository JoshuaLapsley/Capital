// Tests: Taking turns: playing cards, passing, and moving from one year to the next.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { playCard, pass } = require("../flow/turns");
const { newGame } = require("./helpers");

// ---- Playing cards ----

test("playing Mine gives +2 coins and puts it in play", () => {
  const { game, alice } = newGame();
  alice.hand = ["mine"];
  assert.equal(playCard(game, "a", 0), null);
  assert.equal(alice.coins, 17);
  assert.deepEqual(alice.inPlay, ["mine"]);
});

test("Hand Saw draws a card and gives +1 coin", () => {
  const { game, alice } = newGame();
  alice.hand = ["hand_saw"];
  alice.deck = ["rake"];
  playCard(game, "a", 0);
  assert.deepEqual(alice.hand, ["rake"]);
  assert.equal(alice.coins, 16);
});

test("battle cards can't be played on your turn", () => {
  const { game, alice } = newGame();
  alice.hand = ["sword"];
  assert.equal(playCard(game, "a", 0), "Only action cards can be played on your turn.");
});

// ---- Turns and years ----

test("you can't act when it's not your turn", () => {
  const { game } = newGame();
  assert.equal(playCard(game, "b", 0), "It's not your turn.");
  assert.equal(pass(game, "b"), "It's not your turn.");
});

test("turns go around the table: Alice, Bob, Cat, Dan, then Alice again", () => {
  const { game } = newGame();
  for (const p of game.players) p.hand = ["mine", "mine"];
  const order = [];
  for (let i = 0; i < 5; i++) {
    order.push(game.players[game.turn].name);
    playCard(game, game.players[game.turn].id, 0);
  }
  assert.deepEqual(order, ["Alice", "Bob", "Cat", "Dan", "Alice"]);
});

test("when all 4 players pass, the next year starts and the next player goes first", () => {
  const { game } = newGame();
  for (const id of ["a", "b", "c", "d"]) pass(game, id);
  assert.equal(game.year, 1);
  assert.equal(game.turn, 1); // Bob goes first in year 1
});
