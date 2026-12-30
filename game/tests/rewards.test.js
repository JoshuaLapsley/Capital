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
  assert.equal(game.year, 1); // not over yet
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
  assert.equal(game.year, 2);
  assert.equal(game.phase, "playing");
});

test("year card 15: you can choose not to take a card, and the year ends", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  everyoneIsDone(game);
  answerChoice(game, "a", { skip: true });
  assert.equal(game.year, 2);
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
  assert.equal(game.year, 2);
});

test("year card 15: with an empty Market there's nothing to take, and the year ends", () => {
  const { game } = battleWith(15, [9, 5, 3, 1]);
  game.supplies.market = {};
  everyoneIsDone(game);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.year, 2);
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
  assert.equal(game.year, 2);
});

// ---- Year card 17, 2nd place: "Take a free Stallion" ----

test("year card 17: 2nd place gets a free Stallion from the Stables, and the year ends", () => {
  const { game, bob } = battleWith(17, [9, 5, 3, 1]); // Bob is 2nd
  const coinsBefore = bob.coins;
  everyoneIsDone(game);
  assert.ok([...bob.discard, ...bob.hand, ...bob.deck].includes("stallion")); // (a new year has begun, so it may have been drawn)
  assert.equal(game.supplies.stables.stallion, 3); // one for Bob, and one for Alice (1st place takes a Stallion until units exist)
  assert.equal(bob.coins, coinsBefore);
  assert.ok(game.log.includes("Bob took a Stallion from the Stables for free."));
  assert.equal(game.year, 2);
});

test("year card 17: with no Stallions left, 2nd place gets nothing, and the year still ends", () => {
  const { game, bob } = battleWith(17, [9, 5, 3, 1]);
  game.supplies.stables.stallion = 0;
  everyoneIsDone(game);
  assert.ok(![...bob.discard, ...bob.hand, ...bob.deck].includes("stallion"));
  assert.ok(game.log.includes("There are no Stallions left in the Stables for Bob to take."));
  assert.equal(game.year, 2);
});

// ---- Coins and food ----

/** What each player got, by name: { Alice: "+5 Coins", ... } (from the record the popup shows). */
function gainedByName(game) {
  return Object.fromEntries(game.lastConflict.rewards.map((r) => [game.players.find((p) => p.id === r.playerId).name, r.gained]));
}

test("year card 1 (duel, year 1): winners get +5 Coins, losers lose 3", () => {
  const { game, alice, bob, cat, dan } = battleWith(1, [4, 2, 1, 5]); // Alice beats Bob, Dan beats Cat
  everyoneIsDone(game);
  assert.deepEqual([alice.coins, bob.coins, cat.coins, dan.coins], [20, 12, 12, 20]);
  assert.deepEqual(gainedByName(game), { Alice: "+5 Coins", Bob: "-3 Coins", Cat: "-3 Coins", Dan: "+5 Coins" });
});

test("rewards are x2 in years 5-8 and x3 from year 9", () => {
  const year6 = battleWith(1, [4, 2, 1, 5]);
  year6.game.year = 6;
  everyoneIsDone(year6.game);
  assert.deepEqual([year6.alice.coins, year6.bob.coins], [25, 9]); // +10, -6

  const year9 = battleWith(1, [4, 2, 1, 5]);
  year9.game.year = 9;
  everyoneIsDone(year9.game);
  assert.deepEqual([year9.alice.coins, year9.bob.coins], [30, 6]); // +15, -9
});

test("losing coins never takes you below 0: you lose what you have", () => {
  const { game, bob } = battleWith(1, [4, 2, 1, 5]);
  bob.coins = 1;
  everyoneIsDone(game);
  assert.equal(bob.coins, 0);
  assert.equal(gainedByName(game).Bob, "-1 Coins (all they had)");
});

test("a tied duel: neither player gets anything", () => {
  const { game, cat, dan } = battleWith(1, [4, 2, 3, 3]);
  everyoneIsDone(game);
  assert.deepEqual([cat.coins, dan.coins], [15, 15]);
  assert.deepEqual(Object.keys(gainedByName(game)).sort(), ["Alice", "Bob"]);
});

test("free for all (year card 13): 1st +5, 2nd +3, 3rd -1, 4th -3 Coins; ties share the lower place's reward", () => {
  const { game, alice, bob, cat, dan } = battleWith(13, [10, 5, 5, 3]); // 1st, 3rd, 3rd, 4th
  everyoneIsDone(game);
  assert.deepEqual([alice.coins, bob.coins, cat.coins, dan.coins], [20, 14, 14, 12]);
});

test("food rewards (year card 4): 1st +5 Food, 2nd -3 Food", () => {
  const { game, alice, bob } = battleWith(4, [4, 2, 1, 5]);
  everyoneIsDone(game);
  assert.deepEqual([alice.food, bob.food], [20, 12]);
});

test("an Accord (year card 25): everyone gets +1 Coin for each strength, nobody is placed", () => {
  const { game, alice, bob, cat, dan } = battleWith(25, [4, 0, 1, 7]);
  everyoneIsDone(game);
  assert.deepEqual([alice.coins, bob.coins, cat.coins, dan.coins], [19, 15, 16, 22]);
  assert.equal(gainedByName(game).Bob, "Nothing (no strength)");
});

test("year card 24, 1st place: move a unit anywhere...", () => {
  const { game, alice } = battleWith(24, [9, 5, 3, 1]);
  everyoneIsDone(game);
  assert.equal(gainedByName(game).Alice, "Move a unit anywhere, or +3 Coins");
  assert.equal(game.year, 1); // the year waits for her
  const unit = game.units.find((u) => u.playerId === "a" && u.space === "village:1");
  assert.equal(answerChoice(game, "a", { unitId: unit.id, space: "building:school" }), null);
  assert.equal(unit.space, "building:school");
  assert.equal(alice.coins, 15);
  assert.equal(game.year, 2);
});

test("year card 24, 1st place: ...or +3 Coins, if you don't move one", () => {
  const { game, alice } = battleWith(24, [9, 5, 3, 1]);
  everyoneIsDone(game);
  answerChoice(game, "a", { skip: true });
  assert.equal(alice.coins, 18);
  assert.equal(game.year, 2);
});

test("the result records each player's strength and the year card, for the popup", () => {
  const { game } = battleWith(1, [4, 2, 1, 5]);
  everyoneIsDone(game);
  assert.deepEqual(game.lastConflict.strengths, { a: 4, b: 2, c: 1, d: 5 });
  assert.equal(game.lastConflict.yearCard, 1);
  assert.equal(game.lastConflict.year, 1);
  assert.ok(game.log.includes("Alice (1st): +5 Coins."));
});
