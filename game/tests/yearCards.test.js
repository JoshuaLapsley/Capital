// Tests: The year cards, and each card's special condition.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const settings = require("../core/settings");
const { viewFor } = require("../core/view");
const { playCard, useBuilding, pass } = require("../flow/turns");
const { getCard } = require("../cards/decks");
const { answerChoice } = require("../cards/choices");
const { newGame, startNextYearWithCard, finishYear } = require("./helpers");

// ---- Year cards ----

test("a year card is flipped at the start of year 1, and it's in the log", () => {
  const { game } = newGame({ yearCards: true });
  assert.ok(game.yearCard >= 1 && game.yearCard <= 25);
  assert.equal(game.yearCardDeck.length, 24);
  assert.ok(game.log.some((line) => line.startsWith(`Year card ${game.yearCard} `)));
});

test("a new year card is flipped each year, and no card comes up twice", () => {
  const { game } = newGame({ yearCards: true });
  const seen = [game.yearCard];
  for (let year = 1; year <= 3; year++) {
    finishYear(game);
    seen.push(game.yearCard);
  }
  assert.equal(new Set(seen).size, 4);
});

test("everyone can see this year's card", () => {
  const { game } = newGame({ yearCards: true });
  assert.equal(viewFor(game, "a").yearCard, game.yearCard);
  assert.equal(viewFor(game, null).yearCardsLeft, 24);
});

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

// Year card 2: You cannot use the Blacksmith or City Center action.

test("year card 2: the Blacksmith and the City Center are refused, and nothing is used up", () => {
  const { game } = newGame();
  game.yearCard = 2;
  assert.match(useBuilding(game, "a", "blackSmith", "draw1"), /Blacksmith can't be used/);
  assert.match(useBuilding(game, "a", "city_center", "power"), /City Center can't be used/);
  assert.equal(game.buildingActionsLeft.blackSmith, 2);
  assert.equal(game.buildingActionsLeft.city_center, 2);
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
  startNextYearWithCard(game, 3); // Bob goes first in year 2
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
  const { priceOf } = require("../buildings/prices");
  for (const cardId of Object.keys(game.supplies.stables)) assert.ok(priceOf(game, "stables", cardId) >= 0);
});

test("the Market isn't redealt after a year card 3 year where it was used (it had 3 actions, not 2)", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 3);
  game.buildingActionsLeft.market = 2; // used once, out of 3
  game.supplies.market = { pickaxe: 5 };
  finishYear(game);
  assert.deepEqual(game.supplies.market, { pickaxe: 5 });
});

// Year card 7: At the start of the year, +1 Card, and you may trash a card from hand.

test("year card 7: everyone draws 1 extra card (6 instead of 5)", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 7);
  for (const p of game.players) assert.equal(p.hand.length, settings.startingUnitsInVillage + 1);
});

test("year card 7: each player is asked to trash a card, in turn order, starting with the first player", () => {
  const { game } = newGame();
  startNextYearWithCard(game, 7); // Bob goes first in year 2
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
  assert.equal(bob.hand.length, settings.startingUnitsInVillage); // 6 cards, minus the one trashed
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
  startNextYearWithCard(game, 7); // Bob goes first in year 2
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
  startNextYearWithCard(game, 18); // Bob goes first in year 2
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
  startNextYearWithCard(game, 19); // Bob goes first in year 2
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
