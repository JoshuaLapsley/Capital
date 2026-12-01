// Tests for the game rules. Run them with:  node --test
// Each test sets up a small game, does something, and checks the result.

const test = require("node:test");
const assert = require("node:assert/strict");
const settings = require("./settings");
const { createGame, addPlayer } = require("./state");
const { startGame, playCard, useBuilding, pass } = require("./turns");
const { draftPick } = require("./draft");
const { buildDeck, getCard } = require("./decks");
const { runEffects } = require("./effects");
const { answerChoice } = require("./choices");
const { viewFor } = require("./view");

/**
 * A game with the 4 players Alice, Bob, Cat and Dan, started, so it's in the draft.
 * Year cards are off unless you ask for them ({ yearCards: true }), so a random year card
 * can't change the rules in tests that aren't about year cards.
 */
function newGameInDraft({ yearCards = false } = {}) {
  const game = createGame();
  addPlayer(game, "a", "Alice");
  addPlayer(game, "b", "Bob");
  addPlayer(game, "c", "Cat");
  addPlayer(game, "d", "Dan");
  startGame(game, { yearCards });
  const [alice, bob, cat, dan] = game.players;
  return { game, alice, bob, cat, dan };
}

/** Whoever's pick it is takes the first card out, until the draft is over. Returns who picked, in order. */
function finishDraft(game) {
  const pickers = [];
  while (game.phase === "draft") {
    const picker = game.players[game.turn];
    pickers.push(picker.name);
    draftPick(game, picker.id, 0);
  }
  return pickers;
}

/**
 * A game past the draft, at the start of year 0 (Alice goes first).
 * Coins and food are reset to the starting amounts, because drafted cards can change them
 * (e.g. Potato) and the tests below need to know the exact numbers.
 */
function newGame(options) {
  const g = newGameInDraft(options);
  finishDraft(g.game);
  for (const p of g.game.players) {
    p.coins = settings.startingCoins;
    p.food = settings.startingFood;
  }
  return g;
}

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
  assert.equal(alice.hand.length, 0); // no hands until year 0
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

test("after the draft: everyone has 10 cards, 2 unused cards went back again, and year 0 begins", () => {
  const { game } = newGameInDraft();
  finishDraft(game);
  for (const player of game.players) {
    assert.equal(player.hand.length + player.deck.length, 10); // 6 starting + 4 drafted
    assert.equal(player.hand.length, 5);
    assert.deepEqual(player.drafted, []);
  }
  assert.equal(game.yearDecks["year 0-4"].length, 50 - 16 - 5); // the 16 picked cards, and 5 dealt to the Market
  assert.equal(game.phase, "playing");
  assert.equal(game.year, 0);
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

// ---- Starting year 0 ----

test("everyone starts with 15 coins and 15 food", () => {
  const { game } = newGameInDraft();
  for (const player of game.players) {
    assert.equal(player.coins, 15);
    assert.equal(player.food, 15);
  }
});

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

// ---- Building actions ----

test("at the start of each year, every building has 2 actions", () => {
  const { game } = newGame();
  for (const building of require("./buildings")) {
    assert.equal(game.buildingActionsLeft[building.id], 2, building.name);
  }
});

test("City Center: pay 10 coins for 1 power, and the turn moves on", () => {
  const { game, alice } = newGame();
  assert.equal(useBuilding(game, "a", "city_center", "power"), null);
  assert.equal(alice.coins, 5);
  assert.equal(alice.power, 1);
  assert.equal(game.buildingActionsLeft.city_center, 1);
  assert.equal(game.turn, 1); // Bob's turn
});

test("City Center: pay 4 coins for a citizen (for now, nothing else happens)", () => {
  const { game, alice } = newGame();
  assert.equal(useBuilding(game, "a", "city_center", "citizen"), null);
  assert.equal(alice.coins, 11);
  assert.equal(alice.power, 0);
});

test("you can't use a building action you can't afford, and nothing is used up", () => {
  const { game, alice } = newGame();
  alice.coins = 9;
  assert.equal(useBuilding(game, "a", "city_center", "power"), "You can't afford that.");
  assert.equal(alice.coins, 9);
  assert.equal(game.buildingActionsLeft.city_center, 2);
  assert.equal(game.turn, 0); // still Alice's turn
});

test("a building can only be used twice a year, by anyone", () => {
  const { game } = newGame();
  useBuilding(game, "a", "city_center", "citizen");
  useBuilding(game, "b", "city_center", "citizen");
  assert.equal(useBuilding(game, "c", "city_center", "power"), "City Center has no actions left this year.");
  assert.equal(game.turn, 2); // still Cat's turn
});

test("building actions are refilled at the start of the next year", () => {
  const { game } = newGame();
  useBuilding(game, "a", "city_center", "citizen");
  useBuilding(game, "b", "city_center", "citizen");
  for (const id of ["c", "d", "a", "b"]) pass(game, id);
  assert.equal(game.year, 1);
  assert.equal(game.buildingActionsLeft.city_center, 2);
});

test("you can't use a building when it's not your turn", () => {
  const { game } = newGame();
  assert.equal(useBuilding(game, "b", "city_center", "power"), "It's not your turn.");
});

test("buildings whose actions aren't built yet can't be used", () => {
  const { game } = newGame();
  assert.equal(useBuilding(game, "a", "bank", "anything"), "Bank doesn't have that action.");
  assert.equal(useBuilding(game, "a", "castle", "power"), "There's no such building.");
});

test("buying your 10th power at the City Center wins the game", () => {
  const { game, alice } = newGame();
  alice.power = 9;
  useBuilding(game, "a", "city_center", "power");
  assert.equal(game.phase, "finished");
  assert.equal(game.winner, "a");
});

// ---- The Bakery: spend coins, get 2 food for each ----

test("the Bakery asks how many coins to spend (from 1 up to all your coins)", () => {
  const { game } = newGame();
  assert.equal(useBuilding(game, "a", "bakery", "bake"), null);
  assert.equal(game.pendingChoice.kind, "exchange");
  assert.equal(game.pendingChoice.details.min, 1);
  assert.equal(game.pendingChoice.details.max, 15);
  assert.equal(game.turn, 0); // still Alice's turn while she decides
});

test("spending 3 coins at the Bakery gives 6 food, and the turn moves on", () => {
  const { game, alice } = newGame();
  useBuilding(game, "a", "bakery", "bake");
  assert.equal(answerChoice(game, "a", { amount: 3 }), null);
  assert.equal(alice.coins, 12);
  assert.equal(alice.food, 21);
  assert.equal(game.buildingActionsLeft.bakery, 1);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 1);
});

test("you can spend all your coins at the Bakery", () => {
  const { game, alice } = newGame();
  useBuilding(game, "a", "bakery", "bake");
  answerChoice(game, "a", { amount: 15 });
  assert.equal(alice.coins, 0);
  assert.equal(alice.food, 45);
});

test("the Bakery refuses 0, more coins than you have, and part-coins", () => {
  const { game, alice } = newGame();
  useBuilding(game, "a", "bakery", "bake");
  assert.equal(answerChoice(game, "a", { amount: 0 }), "Choose at least 1.");
  assert.equal(answerChoice(game, "a", { amount: 16 }), "You only have 15 coins.");
  assert.equal(answerChoice(game, "a", { amount: 1.5 }), "Choose at least 1.");
  assert.equal(alice.coins, 15); // nothing changed
  assert.notEqual(game.pendingChoice, null); // still waiting for a good answer
});

test("with no coins, you can't use the Bakery (so you don't waste it)", () => {
  const { game, alice } = newGame();
  alice.coins = 0;
  assert.equal(useBuilding(game, "a", "bakery", "bake"), "You can't afford that.");
  assert.equal(game.buildingActionsLeft.bakery, 2);
  assert.equal(game.turn, 0);
});

test("everyone sees what Alice is deciding at the Bakery", () => {
  const { game } = newGame();
  useBuilding(game, "a", "bakery", "bake");
  const bobsView = viewFor(game, "b");
  assert.deepEqual(bobsView.pendingChoice.details, { give: "coins", get: "food", rate: 2, min: 1, max: 15 });
});

// ---- Quick start: random starting cards instead of the draft ----

function newGameWithRandomCards() {
  const game = createGame();
  for (const [id, name] of [["a", "Alice"], ["b", "Bob"], ["c", "Cat"], ["d", "Dan"]]) addPlayer(game, id, name);
  assert.equal(startGame(game, { randomCards: true, yearCards: false }), null);
  return game;
}

test("random starting cards: no draft, year 0 starts straight away", () => {
  const game = newGameWithRandomCards();
  assert.equal(game.phase, "playing");
  assert.equal(game.year, 0);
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

// ---- The Stables: buy a horse; it goes into your discard pile ----

test("the Stables start with 5 of each of its 5 cards", () => {
  const { game } = newGame();
  assert.deepEqual(game.supplies.stables, { colt: 5, stallion: 5, clydesdale: 5, mare: 5, mustang: 5 });
});

test("using the Stables asks which card to buy, and nobody else can act meanwhile", () => {
  const { game } = newGame();
  assert.equal(useBuilding(game, "a", "stables", "buy"), null);
  assert.equal(game.pendingChoice.kind, "buyCard");
  assert.equal(game.pendingChoice.details.from, "stables");
  assert.equal(pass(game, "b"), "Waiting for Alice to choose.");
});

test("buying a Colt: pay 3 coins, it goes into your discard pile, and the Stables have one fewer", () => {
  const { game, alice } = newGame();
  alice.discard = [];
  useBuilding(game, "a", "stables", "buy");
  assert.equal(answerChoice(game, "a", { cardId: "colt" }), null);
  assert.equal(alice.coins, 12);
  assert.deepEqual(alice.discard, ["colt"]);
  assert.equal(game.supplies.stables.colt, 4);
  assert.equal(game.buildingActionsLeft.stables, 1);
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 1); // Bob's turn
});

test("you can't buy a card you can't afford; the choice stays open", () => {
  const { game, alice } = newGame();
  alice.coins = 9;
  useBuilding(game, "a", "stables", "buy");
  assert.equal(answerChoice(game, "a", { cardId: "mustang" }), "Mustang costs 10 coins.");
  assert.equal(alice.coins, 9);
  assert.equal(game.supplies.stables.mustang, 5);
  assert.notEqual(game.pendingChoice, null);
});

test("you can't buy a card that's sold out, or one the Stables don't sell", () => {
  const { game } = newGame();
  game.supplies.stables.colt = 0;
  useBuilding(game, "a", "stables", "buy");
  assert.equal(answerChoice(game, "a", { cardId: "colt" }), "There are none of those left.");
  assert.equal(answerChoice(game, "a", { cardId: "pickaxe" }), "That card isn't for sale here.");
});

test("you can choose not to buy anything: no coins spent, and the turn moves on", () => {
  const { game, alice } = newGame();
  useBuilding(game, "a", "stables", "buy");
  assert.equal(answerChoice(game, "a", { skip: true }), null);
  assert.equal(alice.coins, 15);
  assert.equal(game.turn, 1);
});

test("with fewer coins than the cheapest horse, you can't use the Stables (so you don't waste it)", () => {
  const { game, alice } = newGame();
  alice.coins = 2; // the Colt costs 3
  assert.equal(useBuilding(game, "a", "stables", "buy"), "You can't afford that.");
  assert.equal(game.buildingActionsLeft.stables, 2);
  assert.equal(game.turn, 0);
});

test("a bought horse can be drawn and played later (its movement isn't built yet)", () => {
  const { game, alice } = newGame();
  alice.hand = ["stallion"];
  assert.equal(playCard(game, "a", 0), null);
  assert.deepEqual(alice.inPlay, ["stallion"]);
});

// ---- The Market: 5 cards from the Year 0-4 deck, replaced when bought ----

const cardsOut = (market) => Object.values(market).reduce((a, b) => a + b, 0);

test("when year 0 begins, 5 cards from the Year 0-4 deck are dealt to the Market", () => {
  const { game } = newGame();
  assert.equal(cardsOut(game.supplies.market), 5);
  for (const cardId of Object.keys(game.supplies.market)) assert.equal(require("./decks").getCard(cardId).deck, "year 0-4");
});

test("buying from the Market works like the Stables, and a new card replaces it", () => {
  const { game, alice } = newGame();
  alice.coins = 100;
  alice.discard = [];
  const cardId = Object.keys(game.supplies.market)[0];
  const deckBefore = game.yearDecks["year 0-4"].length;
  useBuilding(game, "a", "market", "buy");
  assert.equal(answerChoice(game, "a", { cardId }), null);
  assert.deepEqual(alice.discard, [cardId]);
  assert.equal(cardsOut(game.supplies.market), 5); // still 5 out
  assert.equal(game.yearDecks["year 0-4"].length, deckBefore - 1); // the replacement came from the deck
});

test("if nobody uses the Market in a year, it's shuffled away and 5 new cards are dealt", () => {
  const { game } = newGame();
  game.supplies.market = { pickaxe: 5 }; // a Market we'll recognise
  for (const id of ["a", "b", "c", "d"]) pass(game, id); // a year with no Market actions
  assert.equal(game.year, 1);
  assert.equal(cardsOut(game.supplies.market), 5);
  assert.notDeepEqual(game.supplies.market, { pickaxe: 5 }); // redealt (5 Pickaxes again is practically impossible)
});

test("if someone used the Market in a year, it stays as it is", () => {
  const { game, alice } = newGame();
  alice.coins = 100;
  useBuilding(game, "a", "market", "buy");
  answerChoice(game, "a", { skip: true }); // used the Market, bought nothing
  const marketBefore = { ...game.supplies.market };
  for (const id of ["b", "c", "d", "a"]) pass(game, id);
  assert.equal(game.year, 1);
  assert.deepEqual(game.supplies.market, marketBefore);
});

// ---- The Midden: gain a card from the trash for free ----

test("you can't use 'gain from the trash' while the trash is empty", () => {
  const { game } = newGame();
  assert.equal(useBuilding(game, "a", "midden", "gainFromTrash"), "The trash is empty.");
  assert.equal(game.buildingActionsLeft.midden, 2);
});

test("gaining from the trash: the card leaves the trash and goes into your discard pile, for free", () => {
  const { game, alice } = newGame();
  game.trash = ["pickaxe", "rake"];
  alice.discard = [];
  useBuilding(game, "a", "midden", "gainFromTrash");
  assert.equal(game.pendingChoice.kind, "gainFromTrash");
  assert.equal(answerChoice(game, "a", { cardId: "pickaxe" }), null);
  assert.deepEqual(game.trash, ["rake"]);
  assert.deepEqual(alice.discard, ["pickaxe"]);
  assert.equal(alice.coins, 15); // free
  assert.equal(game.turn, 1);
});

test("you can only take a card that's actually in the trash", () => {
  const { game } = newGame();
  game.trash = ["rake"];
  useBuilding(game, "a", "midden", "gainFromTrash");
  assert.equal(answerChoice(game, "a", { cardId: "mustang" }), "That card isn't in the trash.");
  assert.notEqual(game.pendingChoice, null);
});

test("taking a card from the trash counts as gaining it (Potato: +12 Food)", () => {
  const { game, alice } = newGame();
  game.trash = ["potato"];
  useBuilding(game, "a", "midden", "gainFromTrash");
  answerChoice(game, "a", { cardId: "potato" });
  assert.equal(alice.food, 15 + 12);
});

// ---- Undo (game/history.js) ----

const { createHistory, remember, takeBack } = require("./history");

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

// ---- The Bank: investments ----

test("the Bank has 4 of each investment", () => {
  const { game } = newGame();
  assert.deepEqual(game.supplies.bank, { small_investment: 4, large_investment: 4 });
});

test("buying a large investment: pay 15, it's set aside in front of you (not your discard pile)", () => {
  const { game, alice } = newGame();
  alice.coins = 20;
  alice.discard = [];
  assert.equal(useBuilding(game, "a", "bank", "largeInvestment"), null);
  assert.equal(alice.coins, 5);
  assert.deepEqual(alice.investments, [{ cardId: "large_investment", coins: 0 }]);
  assert.deepEqual(alice.discard, []);
  assert.equal(game.supplies.bank.large_investment, 3);
  assert.equal(game.turn, 1);
});

test("you can only have one of each investment", () => {
  const { game, alice } = newGame();
  alice.coins = 100;
  alice.investments = [{ cardId: "small_investment", coins: 0 }];
  assert.equal(useBuilding(game, "a", "bank", "smallInvestment"), "You already have a Small Investment.");
  assert.equal(alice.coins, 100);
  assert.equal(useBuilding(game, "a", "bank", "largeInvestment"), null); // a different one is fine
  assert.equal(alice.investments.length, 2);
});

test("you can't buy an investment you can't afford, or one the Bank has run out of", () => {
  const { game, alice } = newGame();
  alice.coins = 7;
  assert.equal(useBuilding(game, "a", "bank", "smallInvestment"), "You can't afford that.");
  alice.coins = 100;
  game.supplies.bank.small_investment = 0;
  assert.equal(useBuilding(game, "a", "bank", "smallInvestment"), "The Bank has no Small Investments left.");
});

test("at the end of each year: +3 coins on a small investment, +5 on a large one", () => {
  const { game, alice } = newGame();
  alice.investments = [{ cardId: "small_investment", coins: 0 }, { cardId: "large_investment", coins: 0 }];
  for (const id of ["a", "b", "c", "d"]) pass(game, id);
  assert.deepEqual(alice.investments, [{ cardId: "small_investment", coins: 3 }, { cardId: "large_investment", coins: 5 }]);
  for (const id of ["b", "c", "d", "a"]) pass(game, id);
  assert.deepEqual(alice.investments.map((i) => i.coins), [6, 10]);
  assert.equal(alice.coins, 15); // the coins stay on the cards until you take them off
});

test("taking the coins off an investment: you get them, and you keep the investment", () => {
  const { game, alice } = newGame();
  alice.investments = [{ cardId: "small_investment", coins: 6 }, { cardId: "large_investment", coins: 10 }];
  assert.equal(useBuilding(game, "a", "bank", "collect"), null);
  assert.equal(game.pendingChoice.kind, "collectInvestment");
  assert.equal(answerChoice(game, "a", { cardId: "large_investment" }), null);
  assert.equal(alice.coins, 25);
  assert.deepEqual(alice.investments, [{ cardId: "small_investment", coins: 6 }, { cardId: "large_investment", coins: 0 }]);
  assert.equal(game.turn, 1);
});

test("you can't take coins off when none of your investments have any", () => {
  const { game, alice } = newGame();
  assert.equal(useBuilding(game, "a", "bank", "collect"), "None of your investments have coins on them.");
  alice.investments = [{ cardId: "small_investment", coins: 0 }];
  assert.equal(useBuilding(game, "a", "bank", "collect"), "None of your investments have coins on them.");
});

test("everyone can see each player's investments and the coins on them", () => {
  const { game, alice } = newGame();
  alice.investments = [{ cardId: "large_investment", coins: 5 }];
  assert.deepEqual(viewFor(game, "b").players[0].investments, [{ cardId: "large_investment", coins: 5 }]);
});

// ---- Year cards ----

test("a year card is flipped at the start of year 0, and it's in the log", () => {
  const { game } = newGame({ yearCards: true });
  assert.ok(game.yearCard >= 1 && game.yearCard <= 25);
  assert.equal(game.yearCardDeck.length, 24);
  assert.ok(game.log.some((line) => line.startsWith(`Year card ${game.yearCard} `)));
});

test("a new year card is flipped each year, and no card comes up twice", () => {
  const { game } = newGame({ yearCards: true });
  const seen = [game.yearCard];
  for (let year = 1; year <= 3; year++) {
    everyonePasses(game);
    seen.push(game.yearCard);
  }
  assert.equal(new Set(seen).size, 4);
});

test("everyone can see this year's card", () => {
  const { game } = newGame({ yearCards: true });
  assert.equal(viewFor(game, "a").yearCard, game.yearCard);
  assert.equal(viewFor(game, null).yearCardsLeft, 24);
});

/**
 * Everyone passes, in turn order, so the next year begins.
 * If a year card is asking players to choose something first (e.g. year card 7), they all say no.
 */
function everyonePasses(game) {
  while (game.pendingChoice) answerChoice(game, game.pendingChoice.playerId, { skip: true });
  for (let i = 0; i < 4; i++) pass(game, game.players[game.turn].id);
}

/** Make `number` the year card for next year, then start that year. (Works with year cards off, too.) */
function startNextYearWithCard(game, number) {
  game.yearCardDeck = [number, ...(game.yearCardDeck || [])];
  everyonePasses(game);
}

// Year card 1: You cannot use Midden or Bank Action.

test("year card 1: the Midden and the Bank are refused, and nothing is used up", () => {
  const { game } = newGame();
  game.yearCard = 1;
  assert.match(useBuilding(game, "a", "midden", "middenTrash"), /Midden can't be used/);
  assert.match(useBuilding(game, "a", "bank", "smallInvestment"), /Bank can't be used/);
  assert.equal(game.buildingActionsLeft.midden, 2);
  assert.equal(game.buildingActionsLeft.bank, 2);
  assert.equal(game.turn, 0); // still Alice's turn
});

test("year card 1: other buildings still work", () => {
  const { game } = newGame();
  game.yearCard = 1;
  assert.equal(useBuilding(game, "a", "city_center", "power"), null);
});

// Year card 3: Cards cost 2 less in The Stables and The Market. Those buildings have 3 available actions.

test("year card 3: the Stables and the Market have 3 actions; other buildings still have 2", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 3);
  assert.equal(game.buildingActionsLeft.stables, 3);
  assert.equal(game.buildingActionsLeft.market, 3);
  assert.equal(game.buildingActionsLeft.bakery, 2);
});

test("year card 3: buying at the Stables costs 2 less", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 3); // Bob goes first in year 1
  bob.coins = 20;
  const colt = getCard("colt");
  useBuilding(game, "b", "stables", "buy");
  answerChoice(game, "b", { cardId: "colt" });
  assert.equal(bob.coins, 20 - (colt.cost - 2));
});

test("year card 3: players see the lower prices", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 3);
  assert.equal(viewFor(game, "a").prices.stables.colt, Math.max(0, getCard("colt").cost - 2));
});

test("year card 3: a card never costs less than 0", () => {
  const { game } = newGame();
  game.yearCard = 3;
  const { priceOf } = require("./prices");
  for (const cardId of Object.keys(game.supplies.stables)) assert.ok(priceOf(game, "stables", cardId) >= 0);
});

test("the Market isn't redealt after a year card 3 year where it was used (it had 3 actions, not 2)", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 3);
  game.buildingActionsLeft.market = 2; // used once, out of 3
  game.supplies.market = { pickaxe: 5 };
  everyonePasses(game);
  assert.deepEqual(game.supplies.market, { pickaxe: 5 });
});

// Year card 7: At the start of the year, +1 Card, and you may trash a card from hand.

test("year card 7: everyone draws 1 extra card (6 instead of 5)", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 7);
  for (const p of game.players) assert.equal(p.hand.length, settings.handSize + 1);
});

test("year card 7: each player is asked to trash a card, in turn order, starting with the first player", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 7); // Bob goes first in year 1
  const askedInOrder = [];
  while (game.pendingChoice) {
    askedInOrder.push(game.pendingChoice.playerId);
    assert.equal(game.pendingChoice.kind, "trashFromHand");
    answerChoice(game, game.pendingChoice.playerId, { skip: true });
  }
  assert.deepEqual(askedInOrder, ["b", "c", "d", "a"]);
  assert.equal(game.eachPlayer, null);
});

test("year card 7: a trashed card goes to the trash, and it's still the first player's turn afterwards", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 7);
  const trashed = bob.hand[0];
  answerChoice(game, "b", { handIndex: 0 });
  assert.deepEqual(game.trash, [trashed]);
  assert.equal(bob.hand.length, settings.handSize); // 6 cards, minus the one trashed
  for (const id of ["c", "d", "a"]) answerChoice(game, id, { skip: true });
  assert.equal(game.players[game.turn].id, "b"); // the year starts as normal
  assert.equal(playCard(game, "b", 0) === "Waiting for Bob to choose.", false);
});

test("year card 7: nobody can take a turn until everyone has answered", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 7);
  assert.equal(pass(game, "b"), "Waiting for Bob to choose.");
});

test("year card 7: a player with no cards in hand is skipped", () => {
  const { game, cat } = newGame();
  // Cat has no cards anywhere, so she'll draw nothing next year. Everyone else has plenty.
  for (const p of game.players) {
    p.hand = [];
    p.discard = [];
    p.deck = p === cat ? [] : ["mine", "mine", "mine", "mine", "mine", "mine"];
  }
  startNextYearWithCard(game, 7); // Bob goes first in year 1
  const askedInOrder = [];
  while (game.pendingChoice) {
    askedInOrder.push(game.pendingChoice.playerId);
    answerChoice(game, game.pendingChoice.playerId, { skip: true });
  }
  assert.deepEqual(askedInOrder, ["b", "d", "a"]); // Cat had nothing to trash
});

// Year card 18: City Center actions cost 2 less, and it has 4 actions available.

test("year card 18: the City Center has 4 actions; other buildings still have 2", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 18);
  assert.equal(game.buildingActionsLeft.city_center, 4);
  assert.equal(game.buildingActionsLeft.bakery, 2);
});

test("year card 18: power costs 8 instead of 10", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 18); // Bob goes first in year 1
  bob.coins = 8;
  assert.equal(useBuilding(game, "b", "city_center", "power"), null);
  assert.equal(bob.coins, 0);
  assert.equal(bob.power, 1);
});

test("year card 18: a citizen costs 2 instead of 4", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 18);
  bob.coins = 2;
  assert.equal(useBuilding(game, "b", "city_center", "citizen"), null);
  assert.equal(bob.coins, 0);
});

test("year card 18: other buildings cost the same (Blacksmith: 2 coins for 1 card)", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 18);
  bob.coins = 2;
  useBuilding(game, "b", "blackSmith", "draw1");
  assert.equal(bob.coins, 0);
});

test("year card 18: players see this year's City Center costs", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 18);
  const { actionCosts } = viewFor(game, "a");
  assert.deepEqual(actionCosts.city_center, { power: { coins: 8 }, citizen: { coins: 2 } });
  assert.deepEqual(actionCosts.blackSmith.draw1, { coins: 2 });
});

test("without year card 18, power still costs 10", () => {
  const { game, alice } = newGame();
  alice.coins = 9;
  assert.equal(useBuilding(game, "a", "city_center", "power"), "You can't afford that.");
});

// Year card 19: When you spend money, +1 Coin, +1 Food.

test("year card 19: paying for a building action gives +1 Coin, +1 Food afterwards", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 19); // Bob goes first in year 1
  bob.coins = 10;
  bob.food = 0;
  useBuilding(game, "b", "city_center", "power");
  assert.equal(bob.coins, 1); // 10 - 10 + 1
  assert.equal(bob.food, 1);
});

test("year card 19: the bonus comes after paying, so it can't help you afford something", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 19);
  bob.coins = 9;
  assert.equal(useBuilding(game, "b", "city_center", "power"), "You can't afford that.");
  assert.equal(bob.coins, 9);
});

test("year card 19: buying a card counts as spending", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 19);
  bob.coins = 20;
  bob.food = 0;
  useBuilding(game, "b", "stables", "buy");
  answerChoice(game, "b", { cardId: "colt" });
  assert.equal(bob.coins, 20 - getCard("colt").cost + 1);
  assert.equal(bob.food, 1);
});

test("year card 19: the Bakery counts as spending, once however many coins you spend", () => {
  const { game, bob } = newGame();
  startNextYearWithCard(game, 19);
  bob.coins = 5;
  bob.food = 0;
  useBuilding(game, "b", "bakery", "bake");
  answerChoice(game, "b", { amount: 3 });
  assert.equal(bob.coins, 5 - 3 + 1);
  assert.equal(bob.food, 3 * 2 + 1);
});

test("without year card 19, spending gives nothing extra", () => {
  const { game, alice } = newGame();
  alice.coins = 10;
  useBuilding(game, "a", "city_center", "power");
  assert.equal(alice.coins, 0);
});
