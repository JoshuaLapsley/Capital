// Tests: What cards do: trashing, and cards that ask you to choose something.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { viewFor } = require("../core/view");
const { playCard, pass } = require("../flow/turns");
const { runEffects } = require("../cards/effects");
const { answerChoice } = require("../cards/choices");
const { newGame } = require("./helpers");

// ---- Trashing ----

test("trashThis: the card leaves the player's play area and goes into the trash", () => {
  const { game, alice } = newGame();
  alice.inPlay = ["quiver", "mine"];
  const ok = runEffects(game, alice, [{ type: "trashThis" }], { cardId: "quiver", cardName: "Quiver" });
  assert.equal(ok, "done");
  assert.deepEqual(alice.inPlay, ["mine"]);
  assert.deepEqual(game.trash, ["quiver"]);
});

test("trashThis: if the card is in the deck instead, it's taken from the deck", () => {
  const { game, alice } = newGame();
  alice.inPlay = [];
  alice.deck = ["rake", "quiver"];
  runEffects(game, alice, [{ type: "trashThis" }], { cardId: "quiver", cardName: "Quiver" });
  assert.deepEqual(alice.deck, ["rake"]);
  assert.deepEqual(game.trash, ["quiver"]);
});

test("trashThis: only one copy is trashed", () => {
  const { game, alice } = newGame();
  alice.inPlay = ["mine", "mine"];
  runEffects(game, alice, [{ type: "trashThis" }], { cardId: "mine", cardName: "Mine" });
  assert.deepEqual(alice.inPlay, ["mine"]);
  assert.deepEqual(game.trash, ["mine"]);
});

test("trashThis: if the card isn't there, nothing is trashed and the step fails", () => {
  const { game, alice } = newGame();
  alice.inPlay = [];
  alice.deck = [];
  alice.hand = [];
  alice.discard = [];
  const ok = runEffects(game, alice, [{ type: "trashThis" }, { type: "gain", resource: "coins", amount: 5 }],
    { cardId: "quiver", cardName: "Quiver" });
  assert.equal(ok, "failed");
  assert.deepEqual(game.trash, []);
  assert.equal(alice.coins, 15); // the step after it didn't happen either
});

test("cards without 'trash this' are not trashed (Horse stays in play)", () => {
  const { game, alice } = newGame();
  alice.hand = ["horse"];
  playCard(game, "a", 0);
  assert.deepEqual(alice.inPlay, ["horse"]);
  assert.deepEqual(game.trash, []);
});

// ---- Choices: Scraps ("Trash a card from your hand, +2 Coins if you did.") ----

test("playing Scraps asks you to choose a card to trash, and your turn stays open", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps", "rake", "mine"];
  assert.equal(playCard(game, "a", 0), null);
  assert.equal(game.pendingChoice.playerId, "a");
  assert.equal(game.pendingChoice.kind, "trashFromHand");
  assert.equal(game.turn, 0); // still Alice's turn
  assert.equal(alice.coins, 15); // no coins yet
});

test("while Alice is choosing, nobody can do anything else", () => {
  const { game, alice, bob } = newGame();
  alice.hand = ["scraps", "rake"];
  bob.hand = ["mine"];
  playCard(game, "a", 0);
  assert.equal(playCard(game, "a", 0), "Waiting for Alice to choose.");
  assert.equal(pass(game, "b"), "Waiting for Alice to choose.");
  assert.equal(answerChoice(game, "b", { handIndex: 0 }), "It's not your choice.");
});

test("choosing a card trashes it, gives +2 Coins, and ends the turn", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps", "rake", "mine"];
  playCard(game, "a", 0); // hand is now [rake, mine]
  assert.equal(answerChoice(game, "a", { handIndex: 0 }), null); // trash the Rake
  assert.deepEqual(alice.hand, ["mine"]);
  assert.deepEqual(game.trash, ["rake"]);
  assert.deepEqual(alice.inPlay, ["scraps"]);
  assert.equal(alice.coins, 17);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 1); // Bob's turn now
});

test("choosing a card that isn't there is refused, and the choice stays open", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps", "rake"];
  playCard(game, "a", 0);
  assert.equal(answerChoice(game, "a", { handIndex: 5 }), "You don't have that card.");
  assert.notEqual(game.pendingChoice, null);
  assert.deepEqual(game.trash, []);
});

test("Scraps with no other cards in hand: nothing to trash, no coins, and the turn ends", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps"];
  playCard(game, "a", 0);
  assert.equal(game.pendingChoice, null);
  assert.equal(alice.coins, 15);
  assert.equal(game.turn, 1);
});

test("other players see who is choosing and what, but not the card's hidden steps", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps", "rake"];
  playCard(game, "a", 0);
  const bobsView = viewFor(game, "b");
  assert.equal(bobsView.pendingChoice.playerId, "a");
  for (const hidden of ["ifChosen", "after", "info"]) {
    assert.ok(!(hidden in bobsView.pendingChoice), `${hidden} should stay on the server`);
  }
});

test("you can choose not to trash a card: nothing is trashed, no coins, and the turn ends", () => {
  const { game, alice } = newGame();
  alice.hand = ["scraps", "rake", "mine"];
  playCard(game, "a", 0);
  assert.equal(answerChoice(game, "a", { skip: true }), null);
  assert.deepEqual(alice.hand, ["rake", "mine"]);
  assert.deepEqual(game.trash, []);
  assert.equal(alice.coins, 15);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 1);
});
