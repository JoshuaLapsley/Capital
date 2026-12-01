// Tests: The buildings: their actions, the Bakery, the Stables, the Market, the Midden and the Bank.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { viewFor } = require("../core/view");
const { playCard, useBuilding, pass } = require("../flow/turns");
const { getCard } = require("../cards/decks");
const { answerChoice } = require("../cards/choices");
const { newGame } = require("./helpers");

// ---- Building actions ----

test("at the start of each year, every building has 2 actions", () => {
  const { game } = newGame();
  for (const building of require("../buildings/buildings")) {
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
  for (const cardId of Object.keys(game.supplies.market)) assert.equal(require("../cards/decks").getCard(cardId).deck, "year 0-4");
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
