// Tests: Units on the board: where they start, how they move, and the cards that use them.
// Run every test with:  npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { addPlayer, createGame } = require("../core/state");
const { viewFor } = require("../core/view");
const { startGame, playCard, useBuilding } = require("../flow/turns");
const { playBattleCard } = require("../battles/battle");
const { runEffects } = require("../cards/effects");
const { answerChoice } = require("../cards/choices");
const { getCard } = require("../cards/decks");
const { addUnit, countUnitsIn, unitsOf } = require("../board/units");
const { newGameWithStartingUnits, everyonePasses, finishYear, startNextYearWithCard } = require("./helpers");

// A small board to walk around on. Player 1's village is on the left, and the City Center on the right.
//   Along the top there's a road. Below it is the wild, then water, then a wall.
//   x:       0123456789
const SMALL = [
  "1=====CCCC", // y 0
  "1....=CCCC", // y 1
  "2....=CCCC", // y 2
  "2~~~~=CCCC", // y 3
  "3####=====", // y 4
  "3...4=MMMM", // y 5
  "....4=MMMM", // y 6
  ".....=MMMM", // y 7
  ".....=MMMM", // y 8
];
const CITY_CENTER = "building:city_center";

/** A game on the small board where Alice has just one unit, in this space. Nobody else has any. */
function aliceAlone(space) {
  const g = newGameWithStartingUnits();
  g.game.board = { name: "Small", map: SMALL };
  g.game.units = [];
  g.unit = addUnit(g.game, g.alice, space);
  return g;
}

/** Alice is asked to move, using one step written like a card's. */
function askAliceToMove(g, step) {
  return runEffects(g.game, g.alice, [step], {});
}

/** The moves Alice's screen is offered for a unit: { space: "spaces/food" }, e.g. { "1,0": "1/0" }. */
function movesOffered(game, unit) {
  const moves = viewFor(game, "a").pendingChoice?.details.moves[unit.id] ?? [];
  return Object.fromEntries(moves.map((m) => [m.space, `${m.spaces}/${m.food}`]));
}

const move = (game, unit, space) => answerChoice(game, "a", { unitId: unit.id, space });
const done = (game) => answerChoice(game, "a", { skip: true });

// ---- Starting ----

test("everyone starts with 5 units in their village and 1 in the City Center, and draws 5 cards", () => {
  const { game } = newGameWithStartingUnits();
  game.players.forEach((player, i) => {
    assert.equal(countUnitsIn(game, player, `village:${i + 1}`), 5);
    assert.equal(countUnitsIn(game, player, CITY_CENTER), 1);
    assert.equal(player.hand.length, 5);
  });
});

test("each year you draw 1 card for each unit in your village", () => {
  const { game, alice, bob } = newGameWithStartingUnits();
  unitsOf(game, alice).slice(0, 2).forEach((unit) => (unit.space = CITY_CENTER)); // 3 left in the village
  unitsOf(game, bob).forEach((unit) => (unit.space = CITY_CENTER)); // none left
  finishYear(game);
  assert.equal(alice.hand.length, 3);
  assert.equal(bob.hand.length, 0);
});

test("a game can't start on a board that's missing buildings", () => {
  const game = createGame();
  for (const id of ["a", "b", "c", "d"]) addPlayer(game, id, id);
  const error = startGame(game, { board: { name: "Small", map: SMALL } }); // only has the City Center and the Market
  assert.equal(error, "That board is missing: Midden, Stables, Blacksmith, Bank, Bakery, School, Barracks. Add them in the board editor.");
  assert.equal(game.phase, "lobby");
});

// ---- Where units can go ----

test("units walk up, down, left and right, but not diagonally", () => {
  const g = aliceAlone("5,5");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 1 });
  assert.deepEqual(movesOffered(g.game, g.unit), { "5,4": "1/0", "5,6": "1/0", "building:market": "1/0" });
});

test("units can't go onto walls or water, or into another player's village", () => {
  const g = aliceAlone("5,3");
  g.alice.food = 100;
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 50 });
  const offered = Object.keys(movesOffered(g.game, g.unit));
  assert.ok(!offered.includes("4,3")); // water
  assert.ok(!offered.includes("4,4")); // wall
  assert.deepEqual(offered.filter((space) => space.startsWith("village:")), ["village:1"]); // only her own
});

test("a building is one space: 1 to step in, and out again on any side", () => {
  const g = aliceAlone("5,0");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 2 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered[CITY_CENTER], "1/0");
  assert.equal(offered["9,4"], "2/0"); // straight through the City Center to its far corner
});

test("walking into the wild costs 3 food, once, however far you then go in it", () => {
  const g = aliceAlone("village:1");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 4 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered["1,1"], "1/3");
  assert.equal(offered["4,1"], "4/3");
  assert.equal(move(g.game, g.unit, "3,1"), null);
  assert.equal(g.alice.food, 12);
  assert.equal(movesOffered(g.game, g.unit)["4,1"], "1/0"); // already in the wild
});

test("leaving the wild is free, and going back in costs 3 food again", () => {
  const g = aliceAlone("4,1");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 5 });
  move(g.game, g.unit, "5,1");
  assert.equal(g.alice.food, 15);
  move(g.game, g.unit, "4,1");
  assert.equal(g.alice.food, 12);
});

test("without 3 food you can't walk into the wild", () => {
  const g = aliceAlone("village:1");
  g.alice.food = 2;
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 1 });
  assert.deepEqual(movesOffered(g.game, g.unit), { "1,0": "1/0" });
});

test("the cheapest way is used, even if a way through the wild is shorter", () => {
  const g = aliceAlone("village:1");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 7 });
  assert.equal(movesOffered(g.game, g.unit)["5,2"], "7/0"); // by road; through the wild is just as far, and costs 3
});

test("the wild is used when the free way is too far", () => {
  const g = aliceAlone("0,8"); // in the wild, at the bottom left
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 3 });
  assert.equal(movesOffered(g.game, g.unit)["2,7"], "3/0");
  assert.equal(movesOffered(g.game, g.unit)["5,8"], undefined); // 5 spaces away
});

test("units can walk through other units, but can't stop on them", () => {
  const g = aliceAlone("5,8");
  addUnit(g.game, g.bob, "5,7");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 2 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered["5,7"], undefined);
  assert.equal(offered["5,6"], "2/0");
  assert.equal(move(g.game, g.unit, "5,7"), "That unit can't go there.");
});

test("a building holds as many units as it has tiles (16), and you can still walk through a full one", () => {
  const g = aliceAlone("5,0");
  for (let i = 0; i < 16; i++) addUnit(g.game, g.bob, CITY_CENTER);
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 2 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered[CITY_CENTER], undefined);
  assert.equal(offered["9,4"], "2/0");
});

// ---- Cards that move units ----

test("Horse: 5 spaces shared between your units, stopping whenever you like, then your turn ends", () => {
  const { game, alice } = newGameWithStartingUnits();
  alice.hand = ["horse"];
  assert.equal(playCard(game, "a", 0), null);
  const [first, second] = unitsOf(game, alice);
  assert.equal(move(game, first, "24,4"), null); // 3 spaces down the road
  assert.equal(movesOffered(game, second)["24,3"], "2/0"); // 2 left, for any unit
  assert.equal(movesOffered(game, second)["24,5"], undefined);
  assert.equal(game.turn, 0); // still Alice's turn
  assert.equal(done(game), null);
  assert.equal(game.turn, 1);
  assert.ok(game.log.includes("Alice moved a unit to a road (3 spaces)."));
});

test("when the spaces are used up, the card finishes by itself", () => {
  const { game, alice } = newGameWithStartingUnits();
  alice.hand = ["horse"];
  playCard(game, "a", 0);
  move(game, unitsOf(game, alice)[0], "24,6"); // all 5
  assert.equal(game.pendingChoice, null);
  assert.equal(game.turn, 1);
});

test("Buggy: up to 2 units, each with their own 5 spaces", () => {
  const { game, alice } = newGameWithStartingUnits();
  alice.hand = ["buggy"];
  playCard(game, "a", 0);
  const [first, second, third] = unitsOf(game, alice);
  move(game, first, "24,4"); // 3 of its 5
  assert.equal(movesOffered(game, first)["24,6"], "2/0"); // 2 left
  move(game, second, "25,6"); // all 5 of its own
  assert.deepEqual(movesOffered(game, third), {}); // a third unit can't move
  assert.equal(move(game, third, "24,2"), "That unit can't go there.");
  assert.equal(movesOffered(game, first)["24,6"], "2/0"); // the first can still finish
});

test("Mare: 20 spaces shared between at most 2 units", () => {
  const { game, alice } = newGameWithStartingUnits();
  alice.hand = ["mare"];
  playCard(game, "a", 0);
  const [first, second, third] = unitsOf(game, alice);
  move(game, first, "24,2");
  move(game, second, "25,2");
  assert.deepEqual(movesOffered(game, third), {});
  assert.equal(movesOffered(game, first)["24,20"], "18/0");
});

test("you can only move your own units", () => {
  const { game, alice, bob } = newGameWithStartingUnits();
  alice.hand = ["horse"];
  playCard(game, "a", 0);
  assert.equal(move(game, unitsOf(game, bob)[0], "24,47"), "That's not one of your units.");
});

test("only the player who's moving is sent the moves they can make", () => {
  const { game, alice } = newGameWithStartingUnits();
  alice.hand = ["horse"];
  playCard(game, "a", 0);
  assert.ok(viewFor(game, "a").pendingChoice.details.moves);
  assert.equal(viewFor(game, "b").pendingChoice.details.moves, undefined);
  assert.equal(viewFor(game, "b").units.length, 24); // but everyone sees all the units
});

test("Mustang: a unit goes anywhere, and still pays 3 food to go into the wild", () => {
  const g = aliceAlone("village:1");
  askAliceToMove(g, { type: "moveAnywhere", units: 1 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered["building:market"], "0/0");
  assert.equal(offered["0,8"], "0/3");
  assert.equal(offered["1,3"], undefined); // water
  assert.equal(offered["village:2"], undefined);
  move(g.game, g.unit, "0,8");
  assert.equal(g.alice.food, 12);
  assert.equal(g.game.pendingChoice, null); // one unit, one move
});

test("Guide: +1 Coin for each different building you have a unit in", () => {
  const { game, alice } = newGameWithStartingUnits(); // 1 in the City Center
  addUnit(game, alice, CITY_CENTER); // the same building, so it doesn't count again
  addUnit(game, alice, "building:market");
  alice.hand = ["guide"];
  playCard(game, "a", 0);
  assert.equal(alice.coins, 17);
});

test("Trumpet, when gained: pay 2 Coins to move a unit that's outside your village to the Barracks", () => {
  const { game, alice } = newGameWithStartingUnits();
  runEffects(game, alice, getCard("trumpet").whenGained.effects, { cardName: "Trumpet" });
  answerChoice(game, "a", { yes: true });
  assert.equal(alice.coins, 13);
  const inCityCenter = unitsOf(game, alice).find((unit) => unit.space === CITY_CENTER);
  assert.deepEqual(Object.keys(viewFor(game, "a").pendingChoice.details.moves), [inCityCenter.id]); // not the ones at home
  move(game, inCityCenter, "building:barracks");
  assert.equal(countUnitsIn(game, alice, "building:barracks"), 1);
});

test("Trumpet, when gained, with every unit at home: you aren't asked, and pay nothing", () => {
  const { game, alice } = newGameWithStartingUnits();
  unitsOf(game, alice).forEach((unit) => (unit.space = "village:1"));
  runEffects(game, alice, getCard("trumpet").whenGained.effects, { cardName: "Trumpet" });
  assert.equal(game.pendingChoice, null);
  assert.equal(alice.coins, 15);
});

test("buying a Trumpet asks its question by name", () => {
  const { game, alice } = newGameWithStartingUnits();
  addUnit(game, alice, "building:market");
  game.supplies.market = { trumpet: 1 };
  useBuilding(game, "a", "market", "buy");
  answerChoice(game, "a", { cardId: "trumpet" });
  assert.match(game.pendingChoice.prompt, /^Trumpet: You may pay 2 Coins/);
});

test("Trumpet, when played: +1 Strength and +1 Card for each of your units in the Barracks", () => {
  const { game, alice } = newGameWithStartingUnits();
  addUnit(game, alice, "building:barracks");
  addUnit(game, alice, "building:barracks");
  everyonePasses(game);
  alice.hand = ["trumpet"];
  playBattleCard(game, "a", 0);
  assert.equal(alice.strength, 2);
  assert.equal(alice.hand.length, 2);
});

test("year card 12: units in the Barracks give Trumpet 1 more Strength each (but no more cards)", () => {
  const { game, alice } = newGameWithStartingUnits();
  game.yearCard = 12;
  addUnit(game, alice, "building:barracks");
  addUnit(game, alice, "building:barracks");
  everyonePasses(game);
  alice.hand = ["trumpet"];
  playBattleCard(game, "a", 0);
  assert.equal(alice.strength, 4);
  assert.equal(alice.hand.length, 2);
});

// ---- Buildings ----

test("you need a unit inside a building to use it, and the unit stays there", () => {
  const { game, alice } = newGameWithStartingUnits();
  assert.equal(useBuilding(game, "a", "bakery", "bake"), "You need a unit inside the Bakery to use it.");
  assert.equal(game.buildingActionsLeft.bakery, 2);
  assert.equal(useBuilding(game, "a", "city_center", "power"), null); // everyone starts with one there
  assert.equal(countUnitsIn(game, alice, CITY_CENTER), 1);
});

test("a citizen you buy appears in your village", () => {
  const { game, alice } = newGameWithStartingUnits();
  useBuilding(game, "a", "city_center", "citizen");
  assert.equal(countUnitsIn(game, alice, "village:1"), 6);
  assert.equal(alice.coins, 11);
});

// ---- Year cards about units ----

test("year card 4: walking into the wild is free", () => {
  const g = aliceAlone("village:1");
  g.game.yearCard = 4;
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 1 });
  assert.equal(movesOffered(g.game, g.unit)["1,1"], "1/0");
});

test("year card 5: the wild is free, and units can go onto water for 2 food", () => {
  const g = aliceAlone("5,3");
  g.game.yearCard = 5;
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 3 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered["4,3"], "1/2");
  assert.equal(offered["2,3"], "3/2"); // once in the water, moving in it is free
  assert.equal(offered["4,2"], "2/0"); // the wild
});

test("a unit left on water can still get out in a later year", () => {
  const g = aliceAlone("2,3");
  askAliceToMove(g, { type: "moveTotal", totalSpaces: 3 });
  const offered = movesOffered(g.game, g.unit);
  assert.equal(offered["3,3"], "1/0"); // through the water
  assert.equal(offered["5,3"], "3/0"); // onto the road
  assert.equal(offered["2,2"], "1/3"); // into the wild costs the normal 3
});

test("year card 21: at the end of the year, -2 Coins for each unit inside a building, never below 0", () => {
  const { game, alice, bob } = newGameWithStartingUnits();
  addUnit(game, alice, "building:market"); // 2 inside buildings
  bob.coins = 1; // 1 inside a building
  game.yearCard = 21;
  finishYear(game); // everyone ties for 4th, and this card gives 4th place nothing
  assert.equal(alice.coins, 11); // 15 - 4
  assert.equal(bob.coins, 0);
});

test("year card 22: before an action card, you may first move a unit 5 spaces", () => {
  const { game, alice } = newGameWithStartingUnits();
  game.yearCard = 22;
  alice.hand = ["mine"];
  playCard(game, "a", 0);
  assert.equal(game.pendingChoice.prompt, "Year card 22: you may first move a unit 5 spaces.");
  assert.equal(alice.coins, 15); // the card hasn't happened yet
  done(game);
  assert.equal(alice.coins, 17); // Mine: +2 Coins
  assert.equal(game.turn, 1);
});

test("year card 23: before a battle card, you may first move a unit 10 spaces", () => {
  const { game, alice } = newGameWithStartingUnits();
  game.yearCard = 23;
  everyonePasses(game);
  alice.hand = ["sword"];
  playBattleCard(game, "a", 0);
  move(game, unitsOf(game, alice)[0], "24,11"); // all 10
  assert.equal(alice.strength, 1);
  assert.equal(game.turn, 0); // still battling
});

test("year card 24: at the start of the year, each player may move a unit to the City Center", () => {
  const { game, alice } = newGameWithStartingUnits();
  startNextYearWithCard(game, 24); // Bob goes first in year 2
  const asked = [];
  while (game.pendingChoice) {
    const id = game.pendingChoice.playerId;
    asked.push(id);
    if (id === "a") move(game, unitsOf(game, alice)[0], CITY_CENTER);
    else answerChoice(game, id, { skip: true });
  }
  assert.deepEqual(asked, ["b", "c", "d", "a"]);
  assert.equal(countUnitsIn(game, alice, CITY_CENTER), 2);
});
