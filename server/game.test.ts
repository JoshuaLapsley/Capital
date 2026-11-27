// Tests for the game rules. Run with: npm test
// Each test sets up a small game, does something, and checks the result.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as game from "./game";
import { STARTING_DECK } from "../shared/cards";

/** A started game with two players, Alice (goes first) and Bob. */
function twoPlayerGame() {
  const state = game.newGame();
  state.players.push(game.newPlayer("a", "Alice"), game.newPlayer("b", "Bob"));
  game.startGame(state);
  const [alice, bob] = state.players;
  return { state, alice, bob };
}

/** Everyone passes until the year ends. */
function finishYear(state: ReturnType<typeof twoPlayerGame>["state"]) {
  const year = state.year;
  for (let i = 0; i < 10 && state.year === year; i++) game.pass(state, state.players[state.turn].id);
  assert.equal(state.year, year + 1, "the year should have ended");
}

// ---- Resources (RULES.md section 2) ----

test("players start with the starting coins, food and power", () => {
  const { alice } = twoPlayerGame();
  assert.equal(alice.coins, game.STARTING_RESOURCES.coins);
  assert.equal(alice.food, game.STARTING_RESOURCES.food);
  assert.equal(alice.power, game.STARTING_RESOURCES.power);
});

// ---- Cards (RULES.md section 8) ----

test("players start with a hand of 5, and the rest of their deck", () => {
  const { alice } = twoPlayerGame();
  assert.equal(alice.hand.length, game.HAND_SIZE);
  assert.equal(alice.deck.length, STARTING_DECK.length - game.HAND_SIZE);
  assert.equal(alice.discard.length, 0);
});

test("playing a card applies its effect and puts it in the discard pile", () => {
  const { state, alice } = twoPlayerGame();
  alice.hand = ["gold", "bread"];
  assert.equal(game.playCard(state, alice.id, 0), null); // play Gold
  assert.equal(alice.coins, game.STARTING_RESOURCES.coins + 2);
  assert.deepEqual(alice.hand, ["bread"]);
  assert.deepEqual(alice.discard, ["gold"]);
});

test("playing a card ends your turn", () => {
  const { state, alice } = twoPlayerGame();
  game.playCard(state, alice.id, 0);
  assert.equal(state.turn, 1);
});

test("you can't play a card you don't have", () => {
  const { state, alice } = twoPlayerGame();
  alice.hand = ["gold"];
  assert.equal(game.playCard(state, alice.id, 3), "You don't have that card.");
  assert.equal(state.turn, 0);
});

test("when the deck runs out, the discard pile is shuffled into a new deck", () => {
  const { alice } = twoPlayerGame();
  alice.hand = [];
  alice.deck = ["gold"];
  alice.discard = ["bread", "bread"];
  game.draw(alice, 3);
  assert.equal(alice.hand.length, 3);
  assert.equal(alice.deck.length, 0);
  assert.equal(alice.discard.length, 0);
});

test("drawing stops when there are no cards left anywhere", () => {
  const { alice } = twoPlayerGame();
  alice.hand = [];
  alice.deck = ["gold"];
  alice.discard = [];
  game.draw(alice, 5);
  assert.deepEqual(alice.hand, ["gold"]);
});

// ---- Years (RULES.md section 5) ----

test("the year ends when everyone has passed", () => {
  const { state, alice, bob } = twoPlayerGame();
  game.pass(state, alice.id);
  assert.equal(state.year, 0);
  game.pass(state, bob.id);
  assert.equal(state.year, 1);
});

test("a player who passed is skipped for the rest of the year", () => {
  const { state, alice, bob } = twoPlayerGame();
  game.pass(state, alice.id); // Alice is done
  game.playCard(state, bob.id, 0); // Bob plays...
  assert.equal(state.turn, 1); // ...and it's Bob's turn again, not Alice's
  assert.equal(game.playCard(state, alice.id, 0), "It's not your turn.");
});

test("a new year: discard your hand and draw 5 new cards", () => {
  const { state, alice } = twoPlayerGame();
  alice.hand = ["bread"];
  alice.deck = ["gold", "gold", "gold", "gold", "gold"];
  alice.discard = [];
  finishYear(state);
  assert.deepEqual(alice.hand, ["gold", "gold", "gold", "gold", "gold"]);
  assert.deepEqual(alice.discard, ["bread"]);
});

test("the first player moves clockwise each year", () => {
  const { state } = twoPlayerGame();
  assert.equal(state.turn, 0); // year 0: Alice first
  finishYear(state);
  assert.equal(state.turn, 1); // year 1: Bob first
  finishYear(state);
  assert.equal(state.turn, 0); // year 2: Alice first
});

// ---- Buildings (RULES.md section 6) ----

test("the Bank turns 10 coins into 1 power", () => {
  const { state, alice } = twoPlayerGame();
  alice.coins = 25;
  assert.equal(game.useBuilding(state, alice.id, "bank"), null);
  assert.equal(alice.coins, 15);
  assert.equal(alice.power, 1);
});

test("the Bank is refused with fewer than 10 coins, and nothing changes", () => {
  const { state, alice } = twoPlayerGame();
  alice.coins = 9;
  assert.equal(game.useBuilding(state, alice.id, "bank"), "The Bank costs 10 coins.");
  assert.equal(alice.coins, 9);
  assert.equal(alice.power, 0);
  assert.equal(state.turn, 0); // still Alice's turn, so she can do something else
});

test("a building has only 2 actions per year, shared by all players", () => {
  const { state, alice, bob } = twoPlayerGame();
  alice.coins = bob.coins = 100;
  game.useBuilding(state, alice.id, "bank");
  game.useBuilding(state, bob.id, "bank");
  assert.equal(game.useBuilding(state, alice.id, "bank"), "That building has no actions left this year.");
  assert.equal(alice.power, 1);
});

test("building actions come back at the start of the next year", () => {
  const { state, alice, bob } = twoPlayerGame();
  alice.coins = bob.coins = 100;
  game.useBuilding(state, alice.id, "bank");
  game.useBuilding(state, bob.id, "bank");
  finishYear(state);
  assert.equal(state.buildingActions.bank, 2);
});

// ---- Winning (RULES.md section 7) ----

test("reaching 10 power wins the game", () => {
  const { state, alice } = twoPlayerGame();
  game.changeResource(state, alice, "power", 10);
  assert.equal(state.phase, "finished");
  assert.equal(state.winnerId, alice.id);
});

test("9 power is not enough to win", () => {
  const { state, alice } = twoPlayerGame();
  game.changeResource(state, alice, "power", 9);
  assert.equal(state.phase, "playing");
});

test("buying your 10th power at the Bank wins the game", () => {
  const { state, alice } = twoPlayerGame();
  alice.power = 9;
  game.useBuilding(state, alice.id, "bank");
  assert.equal(state.winnerId, alice.id);
});

test("nobody can act after the game is over", () => {
  const { state, alice, bob } = twoPlayerGame();
  game.changeResource(state, alice, "power", 10);
  assert.equal(game.useBuilding(state, alice.id, "bank"), "It's not your turn.");
  assert.equal(game.pass(state, bob.id), "It's not your turn.");
});

// ---- Turns ----

test("you can't act when it's not your turn", () => {
  const { state, bob } = twoPlayerGame();
  assert.equal(game.useBuilding(state, bob.id, "bank"), "It's not your turn.");
  assert.equal(game.playCard(state, bob.id, 0), "It's not your turn.");
  assert.equal(game.pass(state, bob.id), "It's not your turn.");
});

// ---- Secrets ----

test("players see their own hand but not other players' hands or decks", () => {
  const { state, alice } = twoPlayerGame();
  const view = game.viewFor(state, alice.id);
  const [aliceView, bobView] = view.players;
  assert.deepEqual(aliceView.hand, alice.hand);
  assert.equal(bobView.hand, null);
  assert.equal(bobView.handCount, 5);
  assert.ok(!("deck" in bobView) && !("deck" in aliceView));
});
