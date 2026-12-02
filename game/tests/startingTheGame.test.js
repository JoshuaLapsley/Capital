// Tests: Starting the game: the decks, players joining, the opening draft, and the quick start.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { createGame, addPlayer } = require("../core/state");
const { startGame, playCard, pass } = require("../flow/turns");
const { draftPick } = require("../flow/draft");
const { buildDeck } = require("../cards/decks");
const { newGameInDraft, finishDraft } = require("./helpers");

// ---- Decks ----

test("the starting deck has 6 cards: 3 Horses, a Mine, a Rake and a Sword", () => {
  assert.deepEqual(buildDeck("starting").sort(), ["horse", "horse", "horse", "mine", "rake", "sword"]);
});

test("the Year 0-4 deck has 50 cards", () => {
  assert.equal(buildDeck("year 0-4").length, 50);
});

// ---- Players ----

test("a game can't start with fewer than 4 players", () => {
  const game = createGame();
  addPlayer(game, "a", "Alice");
  addPlayer(game, "b", "Bob");
  addPlayer(game, "c", "Cat");
  assert.equal(startGame(game), "The game needs exactly 4 players.");
  assert.equal(game.phase, "lobby");
});

test("a 5th player can't join", () => {
  const game = createGame();
  for (const name of ["Alice", "Bob", "Cat", "Dan"]) addPlayer(game, name, name);
  assert.equal(addPlayer(game, "e", "Eve"), "The game is full.");
});

// ---- The opening draft ----

test("starting the game begins the draft: 10 cards are put out from the Year 0-4 deck", () => {
  const { game, alice } = newGameInDraft();
  assert.equal(game.phase, "draft");
  assert.equal(game.draft.round, 1);
  assert.equal(game.draft.pool.length, 10);
  assert.equal(game.yearDecks["year 0-4"].length, 40);
  assert.equal(alice.deck.length, 6); // just the starting cards so far
  assert.equal(alice.hand.length, 0); // no hands until year 1
});

test("round 1 snakes from player 1, round 2 snakes from player 4", () => {
  const { game } = newGameInDraft();
  assert.deepEqual(finishDraft(game), [
    "Alice", "Bob", "Cat", "Dan", "Dan", "Cat", "Bob", "Alice", // round 1
    "Dan", "Cat", "Bob", "Alice", "Alice", "Bob", "Cat", "Dan", // round 2
  ]);
});

test("a picked card leaves the cards that are out and goes to the player", () => {
  const { game, alice } = newGameInDraft();
  const card = game.draft.pool[3];
  assert.equal(draftPick(game, "a", 3), null);
  assert.deepEqual(alice.drafted, [card]);
  assert.equal(game.draft.pool.length, 9);
});

test("you can't pick when it's not your pick, or a card that isn't there", () => {
  const { game } = newGameInDraft();
  assert.equal(draftPick(game, "b", 0), "It's not your pick.");
  assert.equal(draftPick(game, "a", 10), "That card isn't there.");
  assert.equal(game.draft.pool.length, 10);
});

test("after round 1, the 2 unused cards go back in the deck and 10 more are put out", () => {
  const { game } = newGameInDraft();
  for (let i = 0; i < 8; i++) draftPick(game, game.players[game.turn].id, 0);
  assert.equal(game.draft.round, 2);
  assert.equal(game.draft.pool.length, 10);
  assert.equal(game.yearDecks["year 0-4"].length, 50 - 8 - 10); // 8 picked, 10 out now
});

test("after the draft: everyone has 10 cards, 2 unused cards went back again, and year 1 begins", () => {
  const { game } = newGameInDraft();
  finishDraft(game);
  for (const player of game.players) {
    assert.equal(player.hand.length + player.deck.length, 10); // 6 starting + 4 drafted
    assert.equal(player.hand.length, 5);
    assert.deepEqual(player.drafted, []);
  }
  assert.equal(game.yearDecks["year 0-4"].length, 50 - 16 - 5); // the 16 picked cards, and 5 dealt to the Market
  assert.equal(game.phase, "playing");
  assert.equal(game.year, 1);
  assert.equal(game.turn, 0); // Alice goes first
});

test("drafting counts as gaining: Potato gives +12 Food", () => {
  const { game, alice } = newGameInDraft();
  game.draft.pool[0] = "potato";
  draftPick(game, "a", 0);
  assert.equal(alice.food, 15 + 12);
});

test("Dungeon gives +5 Coins when gained in the draft (not +2 Cards)", () => {
  const { game, alice } = newGameInDraft();
  game.draft.pool[0] = "dungeon";
  draftPick(game, "a", 0);
  assert.equal(alice.coins, 15 + 5);
  assert.equal(alice.hand.length, 0);
});

test("you can't play cards or pass during the draft", () => {
  const { game } = newGameInDraft();
  assert.equal(playCard(game, "a", 0), "It's not your turn.");
  assert.equal(pass(game, "a"), "It's not your turn.");
});

// ---- Starting year 1 ----

test("everyone starts with 15 coins and 15 food", () => {
  const { game } = newGameInDraft();
  for (const player of game.players) {
    assert.equal(player.coins, 15);
    assert.equal(player.food, 15);
  }
});

// ---- Quick start: random starting cards instead of the draft ----

function newGameWithRandomCards() {
  const game = createGame();
  for (const [id, name] of [["a", "Alice"], ["b", "Bob"], ["c", "Cat"], ["d", "Dan"]]) addPlayer(game, id, name);
  assert.equal(startGame(game, { randomCards: true, yearCards: false }), null);
  return game;
}

test("random starting cards: no draft, year 1 starts straight away", () => {
  const game = newGameWithRandomCards();
  assert.equal(game.phase, "playing");
  assert.equal(game.year, 1);
  assert.equal(game.draft, null);
  assert.equal(game.turn, 0);
});

test("random starting cards: everyone has 10 cards (6 starting + 4 from Year 0-4), and draws 5", () => {
  const game = newGameWithRandomCards();
  for (const player of game.players) {
    const all = [...player.hand, ...player.deck];
    assert.equal(all.length, 10);
    assert.equal(player.hand.length, 5);
    const yearCards = all.filter((id) => !["horse", "mine", "rake", "sword"].includes(id));
    assert.equal(yearCards.length, 4);
  }
  assert.equal(game.yearDecks["year 0-4"].length, 50 - 16 - 5); // 4 cards each, and 5 dealt to the Market
});
