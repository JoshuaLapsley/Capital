// Tests: The battle at the end of each year, and who places where.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { playCard } = require("../flow/turns");
const { playBattleCard, doneBattling } = require("../battles/battle");
const { placeFreeForAll } = require("../battles/placements");
const { viewFor } = require("../core/view");
const { answerChoice } = require("../cards/choices");
const { runEffects } = require("../cards/effects");
const { getCard } = require("../cards/decks");
const { newGame, everyonePasses, finishYear } = require("./helpers");

/** Everyone is done in the battle, in turn order, without playing anything more. */
function everyoneIsDone(game) {
  for (let i = 0; i < 4; i++) doneBattling(game, game.players[game.turn].id);
}

/** Give the players these strengths (Alice, Bob, Cat, Dan), as if they'd played battle cards. */
function setStrengths(game, strengths) {
  game.players.forEach((player, i) => (player.strength = strengths[i]));
}

// ---- The battle phase ----

test("everyone starts with 0 strength", () => {
  const { game } = newGame();
  for (const p of game.players) assert.equal(p.strength, 0);
});

test("when everyone has passed, the battle begins with this year's first player", () => {
  const { game } = newGame();
  everyonePasses(game);
  assert.equal(game.phase, "battle");
  assert.equal(game.turn, 0); // Alice goes first in year 1
  assert.equal(game.year, 1); // still the same year
});

test("in the battle, you can play as many battle cards as you like, and each adds its strength", () => {
  const { game, alice } = newGame();
  everyonePasses(game);
  alice.hand = ["sword", "sword"]; // Sword: +1 Strength
  assert.equal(playBattleCard(game, "a", 0), null);
  assert.equal(playBattleCard(game, "a", 0), null);
  assert.equal(alice.strength, 2);
  assert.deepEqual(alice.inPlay, ["sword", "sword"]);
  assert.equal(game.turn, 0); // still Alice's turn
});

test("action cards can't be played in the battle, and battle cards can't be played during the year", () => {
  const { game, alice } = newGame();
  alice.hand = ["sword", "mine"];
  assert.equal(playCard(game, "a", 0), "Only action cards can be played on your turn.");
  everyonePasses(game);
  assert.equal(playBattleCard(game, "a", 1), "Only battle cards can be played in the battle.");
});

test("you can only play battle cards on your own turn in the battle", () => {
  const { game, bob } = newGame();
  everyonePasses(game);
  bob.hand = ["sword"];
  assert.equal(playBattleCard(game, "b", 0), "It's not your turn to play battle cards.");
  assert.equal(doneBattling(game, "b"), "It's not your turn to play battle cards.");
});

test("when you're done, the next player goes; after the last one, the next year begins", () => {
  const { game } = newGame();
  everyonePasses(game);
  doneBattling(game, "a");
  assert.equal(game.turn, 1); // Bob
  doneBattling(game, "b");
  doneBattling(game, "c");
  assert.equal(game.phase, "battle");
  doneBattling(game, "d");
  assert.equal(game.phase, "playing");
  assert.equal(game.year, 2);
});

test("strength goes back to 0 at the end of the year", () => {
  const { game, alice } = newGame();
  everyonePasses(game);
  alice.hand = ["sword"];
  playBattleCard(game, "a", 0);
  everyoneIsDone(game);
  assert.equal(alice.strength, 0);
  assert.equal(game.lastConflict.placements.a, 1); // but she still won last year's battle
});

test("everyone can see each player's strength and the last battle's result", () => {
  const { game } = newGame();
  everyonePasses(game);
  setStrengths(game, [3, 0, 0, 0]);
  assert.equal(viewFor(game, "b").players[0].strength, 3);
  everyoneIsDone(game);
  const seen = viewFor(game, "b").lastConflict;
  assert.deepEqual([seen.year, seen.type, seen.placements], [1, "free for all", { a: 1, b: 4, c: 4, d: 4 }]);
  assert.deepEqual(seen.strengths, { a: 3, b: 0, c: 0, d: 0 });
});

// ---- Free for all (Melee): ties take the lowest place they share ----

test("free for all: 10, 5, 5, 3 -> 1st, 3rd, 3rd, 4th", () => {
  const { game } = newGame();
  setStrengths(game, [10, 5, 5, 3]);
  assert.deepEqual(placeFreeForAll(game, game.players), { a: 1, b: 3, c: 3, d: 4 });
});

test("free for all: everyone tied -> everyone is 4th", () => {
  const { game } = newGame();
  setStrengths(game, [2, 2, 2, 2]);
  assert.deepEqual(placeFreeForAll(game, game.players), { a: 4, b: 4, c: 4, d: 4 });
});

test("free for all: no ties -> 1st to 4th by strength", () => {
  const { game } = newGame();
  setStrengths(game, [1, 7, 3, 5]);
  assert.deepEqual(placeFreeForAll(game, game.players), { a: 4, b: 1, c: 3, d: 2 });
});

test("free for all: a tie for 1st -> both are 2nd", () => {
  const { game } = newGame();
  setStrengths(game, [6, 6, 1, 0]);
  assert.deepEqual(placeFreeForAll(game, game.players), { a: 2, b: 2, c: 3, d: 4 });
});

test("a Melee year card is a free for all (year card 13)", () => {
  const { game } = newGame();
  game.yearCard = 13;
  everyonePasses(game);
  setStrengths(game, [10, 5, 5, 3]);
  everyoneIsDone(game);
  assert.deepEqual([game.lastConflict.type, game.lastConflict.placements], ["free for all", { a: 1, b: 3, c: 3, d: 4 }]);
});

// ---- Duels: pairs of seats from the year card; a tie places nobody ----

test("duel (year card 1: seats 1 v 2, 3 v 4): the stronger player in each pair is 1st", () => {
  const { game } = newGame();
  game.yearCard = 1;
  everyonePasses(game);
  setStrengths(game, [4, 2, 1, 5]);
  everyoneIsDone(game);
  assert.deepEqual([game.lastConflict.type, game.lastConflict.placements], ["duel", { a: 1, b: 2, c: 2, d: 1 }]);
});

test("duel: a tie means neither player in that duel is placed", () => {
  const { game } = newGame();
  game.yearCard = 1;
  everyonePasses(game);
  setStrengths(game, [4, 2, 3, 3]);
  everyoneIsDone(game);
  assert.deepEqual(game.lastConflict.placements, { a: 1, b: 2, c: null, d: null });
  assert.ok(game.log.some((line) => line.includes("Cat (3) and Dan (3) tie")));
});

test("duel matchups are seats: year card 2 is seats 1 v 3 and 2 v 4", () => {
  const { game } = newGame();
  game.yearCard = 2;
  everyonePasses(game);
  setStrengths(game, [1, 9, 2, 0]);
  everyoneIsDone(game);
  assert.deepEqual(game.lastConflict.placements, { a: 2, c: 1, b: 1, d: 2 });
});

// ---- Accord: no conflict ----

test("an Accord (year card 25) has no conflict: nobody is placed", () => {
  const { game } = newGame();
  game.yearCard = 25;
  everyonePasses(game);
  setStrengths(game, [4, 2, 1, 5]);
  everyoneIsDone(game);
  assert.deepEqual([game.lastConflict.type, game.lastConflict.placements], ["peaceful", {}]);
  assert.equal(game.year, 2); // the year still ends as normal
});

test("finishing a year still works the same way from the helpers", () => {
  const { game } = newGame();
  finishYear(game);
  assert.equal(game.year, 2);
  assert.equal(game.phase, "playing");
});

// ---- Battle cards with "You may..." ----

/** Into the battle, with Alice holding these cards and these coins. */
function aliceBattlesWith(hand, coins = 15) {
  const g = newGame();
  everyonePasses(g.game);
  g.alice.hand = hand;
  g.alice.coins = coins;
  g.alice.food = 0;
  return g;
}

test("Golden Sword asks yes or no, with the card's text", () => {
  const { game } = aliceBattlesWith(["golden_sword"]);
  playBattleCard(game, "a", 0);
  assert.equal(game.pendingChoice.kind, "yesNo");
  assert.equal(game.pendingChoice.prompt, "Golden Sword: You may pay 2 Coins for +2 Strength and +2 Food.");
});

test("Golden Sword, yes: pay 2 coins, +2 strength, +2 food, and it's still your turn to battle", () => {
  const { game, alice } = aliceBattlesWith(["golden_sword"]);
  playBattleCard(game, "a", 0);
  assert.equal(answerChoice(game, "a", { yes: true }), null);
  assert.deepEqual([alice.coins, alice.strength, alice.food], [13, 2, 2]);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 0);
});

test("Golden Sword, no: nothing happens", () => {
  const { game, alice } = aliceBattlesWith(["golden_sword"]);
  playBattleCard(game, "a", 0);
  answerChoice(game, "a", { skip: true });
  assert.deepEqual([alice.coins, alice.strength, alice.food], [15, 0, 0]);
});

test("Golden Sword with fewer than 2 coins: you aren't asked, and nothing happens", () => {
  const { game, alice } = aliceBattlesWith(["golden_sword"], 1);
  playBattleCard(game, "a", 0);
  assert.equal(game.pendingChoice, null);
  assert.deepEqual([alice.coins, alice.strength], [1, 0]);
});

test("Rusty Sword asks straight away which card to trash (no yes/no first)", () => {
  const { game } = aliceBattlesWith(["rusty_sword", "mine"]);
  playBattleCard(game, "a", 0);
  assert.equal(game.pendingChoice.kind, "trashFromHand");
  assert.equal(game.pendingChoice.prompt, "Rusty Sword: You may trash a card from your hand for +1 Strength.");
});

test("Rusty Sword: trash a card for +1 strength", () => {
  const { game, alice } = aliceBattlesWith(["rusty_sword", "mine"]);
  playBattleCard(game, "a", 0);
  answerChoice(game, "a", { handIndex: 0 });
  assert.deepEqual(game.trash, ["mine"]);
  assert.equal(alice.strength, 1);
});

test("Rusty Sword: don't trash anything, no strength", () => {
  const { game, alice } = aliceBattlesWith(["rusty_sword", "mine"]);
  playBattleCard(game, "a", 0);
  answerChoice(game, "a", { skip: true });
  assert.deepEqual(game.trash, []);
  assert.equal(alice.strength, 0);
});

test("Rusty Sword with no other cards in hand: you aren't asked", () => {
  const { game, alice } = aliceBattlesWith(["rusty_sword"]);
  playBattleCard(game, "a", 0);
  assert.equal(game.pendingChoice, null);
  assert.equal(alice.strength, 0);
});

test("Quiver: +2 cards, then yes trashes the Quiver for +2 strength", () => {
  const { game, alice } = aliceBattlesWith(["quiver"]);
  alice.deck = ["mine", "mine"];
  playBattleCard(game, "a", 0);
  assert.equal(alice.hand.length, 2);
  answerChoice(game, "a", { yes: true });
  assert.equal(alice.strength, 2);
  assert.deepEqual(game.trash, ["quiver"]);
  assert.deepEqual(alice.inPlay, []);
});

test("Trumpet's 'you may' (pay 2, move a unit) is skipped until units exist: no question, no coins paid", () => {
  const { game, alice } = newGame();
  alice.coins = 15;
  runEffects(game, alice, getCard("trumpet").whenGained.effects, { cardName: "Trumpet" });
  assert.equal(game.pendingChoice, null);
  assert.equal(alice.coins, 15);
});
