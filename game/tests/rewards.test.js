// Tests: Battle rewards (what each place gets from the year card).
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { doneBattling } = require("../battles/battle");
const { answerChoice } = require("../cards/choices");
const { useBuilding } = require("../flow/turns");
const { viewFor } = require("../core/view");
const { newGame, everyonePasses } = require("./helpers");

/** Into this year's battle with this year card, with these strengths (Alice, Bob, Cat, Dan). */
function battleWith(yearCard, strengths) {
  const g = newGame();
  g.game.yearCard = yearCard;
  everyonePasses(g.game);
  g.game.players.forEach((p, i) => (p.strength = strengths[i]));
  return g;
}

/** Everyone is done in the battle, in turn order. */
function everyoneIsDone(game) {
  for (let i = 0; i < 4; i++) doneBattling(game, game.players[game.turn].id);
}

// ---- Year card 15, 1st place: "Take a card from the Market for free" ----

test("year card 15: 1st place is asked to take a card from the Market for free, and the year waits", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  everyoneIsDone(game);
  assert.equal(game.pendingChoice.playerId, "a");
  assert.equal(game.pendingChoice.kind, "buyCard");
  assert.deepEqual(game.pendingChoice.details, { from: "market", free: true });
  assert.equal(game.year, 0); // not over yet
  assert.equal(game.phase, "battle");
});

test("year card 15: the card goes into your discard pile, it costs nothing, the Market deals a new one, and the year ends", () => {
  const { game, alice } = battleWith(15, [9, 5, 3, 1]);
  game.supplies.market = { quiver: 1 }; // a card that gives nothing when gained (some give coins)
  everyoneIsDone(game);
  const cardId = "quiver";
  const coinsBefore = alice.coins;
  assert.equal(answerChoice(game, "a", { cardId }), null);
  assert.ok(alice.discard.includes(cardId) || alice.hand.includes(cardId) || alice.deck.includes(cardId)); // (a new year has begun, so it may have been drawn)
  assert.equal(alice.coins, coinsBefore);
  assert.equal(Object.values(game.supplies.market).reduce((a, b) => a + b, 0), 5);
  assert.ok(game.log.some((line) => line.includes("for free")));
  assert.equal(game.year, 1);
  assert.equal(game.phase, "playing");
});

test("year card 15: you can choose not to take a card, and the year ends", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  everyoneIsDone(game);
  answerChoice(game, "a", { skip: true });
  assert.equal(game.year, 1);
  assert.equal(game.pendingChoice, null);
});

test("year card 15: you can take a card you couldn't afford", () => {
  const { game, alice } = battleWith(15, [9, 5, 3, 1]);
  game.supplies.market = { quiver: 1 }; // costs 3, and gives nothing when gained (some cards give coins)
  everyoneIsDone(game);
  alice.coins = 0;
  assert.equal(answerChoice(game, "a", { cardId: "quiver" }), null);
  assert.equal(alice.coins, 0);
});

test("year card 15: a tie for 1st means nobody is 1st, so nobody is asked", () => {
  const { game } = battleWith(15, [9, 9, 3, 1]); // Alice and Bob are both 2nd
  everyoneIsDone(game);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.year, 1);
});

test("year card 15: with an empty Market there's nothing to take, and the year ends", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  game.supplies.market = {};
  everyoneIsDone(game);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.year, 1);
});

test("while 1st place is choosing their reward, nobody can do anything else", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  everyoneIsDone(game);
  assert.equal(useBuilding(game, "b", "bakery", "bake"), "Waiting for Alice to choose.");
  assert.equal(viewFor(game, "b").pendingChoice.playerId, "a");
});

// ---- No rewards ----

test("without year cards, the year ends straight after the battle", () => {
  const { game } = newGame();
  everyonePasses(game);
  everyoneIsDone(game);
  assert.equal(game.year, 1);
});

// ---- Year card 17, 2nd place: "Take a free Stallion" ----

test("year card 17: 2nd place gets a free Stallion from the Stables, and the year ends", () => {
  const { game, bob } = battleWith(17, [9, 5, 3, 1]); // Bob is 2nd
  const coinsBefore = bob.coins;
  everyoneIsDone(game);
  assert.ok([...bob.discard, ...bob.hand, ...bob.deck].includes("stallion")); // (a new year has begun, so it may have been drawn)
  assert.equal(game.supplies.stables.stallion, 4);
  assert.equal(bob.coins, coinsBefore);
  assert.ok(game.log.includes("Bob took a Stallion from the Stables for free."));
  assert.equal(game.year, 1);
});

test("year card 17: with no Stallions left, 2nd place gets nothing, and the year still ends", () => {
  const { game, bob } = battleWith(17, [9, 5, 3, 1]);
  game.supplies.stables.stallion = 0;
  everyoneIsDone(game);
  assert.ok(![...bob.discard, ...bob.hand, ...bob.deck].includes("stallion"));
  assert.ok(game.log.includes("There are no Stallions left in the Stables for Bob to take."));
  assert.equal(game.year, 1);
});
