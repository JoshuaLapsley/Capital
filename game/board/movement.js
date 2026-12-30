// Movement: where units can go, and what it costs.
//
// The rules:
//   - A unit walks from space to space: up, down, left or right. A building or village is one space.
//   - Nothing can go through walls or water, or into another player's village.
//   - Units can walk THROUGH other units, but can't stop where there's no room (see units.js).
//   - Walking into the wild from anywhere else costs 3 food. Once in the wild, a unit can walk
//     around in it for nothing; leaving and coming back in costs another 3.
//   - Year cards can change what it costs to go somewhere (the foodToEnter hook), e.g. year card 5
//     lets units onto water. A unit left on water after that year can still walk off it.
//
// A card that moves units asks a "moveUnits" question (see choices.js), and the player makes as many
// moves as the card allows. What the card allows is kept in the question's details:
//   {
//     how          "walk"      step by step
//                  "anywhere"  straight to any space (Mustang)
//                  "send"      straight to one place (Trumpet)
//     units        how many different units can move (null = any number)
//     totalSpaces  spaces shared between all the units (null = not shared)
//     spacesEach   spaces for each unit (null = shared instead)
//     from         only units in "capital" (outside any village) can move, or null for any unit
//     to           for "send": the space to go to
//     spacesUsed   unit id -> spaces it has moved so far
//     ifNotMoved   steps that happen instead if the player doesn't move anything
//   }

const settings = require("../core/settings");
const { boardOf } = require("./board");
const { spacesOf, buildingSpace } = require("./spaces");
const { unitsOf, hasRoom, villageOf } = require("./units");
const { runYearHook } = require("../yearCards/conditions");

// ---------- What a card allows ----------

/** The details of a "moveUnits" question, from a card's step (see "Moving units" in data/cards.js). */
function moveDetails(effect) {
  const details = {
    how: "walk",
    units: effect.units ?? null,
    totalSpaces: null,
    spacesEach: null,
    from: null,
    to: null,
    spacesUsed: {},
    ifNotMoved: effect.ifNotMoved ?? [],
  };
  switch (effect.type) {
    case "moveTotal":
      return { ...details, totalSpaces: effect.totalSpaces };
    case "moveUnits":
      return { ...details, spacesEach: effect.spaces };
    case "moveAnywhere":
      return { ...details, how: "anywhere" };
    case "sendUnit":
      return { ...details, how: "send", units: 1, from: effect.from === "capital" ? "capital" : null, to: buildingSpace(effect.to) };
    default:
      throw new Error(`"${effect.type}" isn't a step that moves units.`);
  }
}

/** How many more spaces this unit can walk. */
function spacesLeftFor(details, unit) {
  if (details.totalSpaces !== null) {
    const used = Object.values(details.spacesUsed).reduce((total, spaces) => total + spaces, 0);
    return details.totalSpaces - used;
  }
  return details.spacesEach - (details.spacesUsed[unit.id] || 0);
}

/** Does the card let this unit move (again)? */
function unitMayMove(details, unit) {
  if (details.from === "capital" && unit.space.startsWith("village:")) return false;
  const alreadyMoved = unit.id in details.spacesUsed;
  if (details.how !== "walk" && alreadyMoved) return false;
  const unitsMoved = Object.keys(details.spacesUsed).length;
  return alreadyMoved || details.units === null || unitsMoved < details.units;
}

// ---------- Where units can go ----------

/**
 * Every move the player can make now: { unitId: [{ space, spaces, food }] }
 *   space   where it would end up
 *   spaces  how many spaces that uses
 *   food    what it costs
 * Units that can't move aren't listed.
 */
function possibleMoves(game, player, details) {
  const moves = {};
  for (const unit of unitsOf(game, player)) {
    if (!unitMayMove(details, unit)) continue;
    const places = details.how === "walk" ? walksFrom(game, player, unit, spacesLeftFor(details, unit)) : jumpsFrom(game, player, unit, details.to);
    if (places.length > 0) moves[unit.id] = places;
  }
  return moves;
}

/**
 * Everywhere a unit can walk to within `maxSpaces`. If there's more than one way to a space,
 * it's the one that costs the least food, and then the shortest.
 *
 * It searches outwards from the unit, looking at the cheapest ways first (0 food, then 3 food...),
 * and for each amount of food, the shortest first. So the first way it finds to a space is the best one.
 * A longer look at the same space only matters if it gets there in fewer spaces for more food.
 */
function walksFrom(game, player, unit, maxSpaces) {
  const spaces = spacesOf(boardOf(game));
  const found = new Map(); // space id -> the best way there
  const fewestSpaces = new Map(); // space id -> the fewest spaces it's been reached in so far
  const toVisit = [[[unit.space]]]; // toVisit[food][spaces] = the ids of spaces to look at

  for (let food = 0; food < toVisit.length; food++) {
    for (let walked = 0; walked < (toVisit[food]?.length ?? 0); walked++) {
      for (const id of toVisit[food][walked] ?? []) {
        if (walked >= (fewestSpaces.get(id) ?? Infinity)) continue; // already got here in as few spaces, for less food
        fewestSpaces.set(id, walked);
        if (!found.has(id)) found.set(id, { space: id, spaces: walked, food });
        if (walked === maxSpaces) continue;

        for (const nextId of spaces.get(id).next) {
          const cost = foodToEnter(game, player, spaces.get(id), spaces.get(nextId));
          if (cost === null || food + cost > player.food) continue;
          const sameFood = (toVisit[food + cost] ??= []);
          (sameFood[walked + 1] ??= []).push(nextId);
        }
      }
    }
  }

  found.delete(unit.space);
  return [...found.values()].filter((move) => hasRoom(game, spaces.get(move.space)));
}

/** Everywhere a unit can be put straight away: any space (Mustang), or just `onlyTo` (Trumpet). */
function jumpsFrom(game, player, unit, onlyTo) {
  const spaces = spacesOf(boardOf(game));
  const from = spaces.get(unit.space);
  const places = onlyTo ? [spaces.get(onlyTo)].filter(Boolean) : [...spaces.values()];
  return places
    .filter((space) => space.id !== unit.space && hasRoom(game, space))
    .map((space) => ({ space: space.id, spaces: 0, food: foodToEnter(game, player, from, space) }))
    .filter((move) => move.food !== null && move.food <= player.food);
}

/** What it costs in food to go from one space to another, or null if you can't. */
function foodToEnter(game, player, from, to) {
  if (to.village) return to.id === villageOf(game, player) ? 0 : null;
  if (to.terrain === "wild") {
    if (from.terrain === "wild") return 0;
    return runYearHook(game, "foodToEnter", "wild") ?? settings.foodToEnterWild;
  }
  if (to.terrain === "water") {
    if (from.terrain === "water") return 0; // already in the water, so it can swim out
    return runYearHook(game, "foodToEnter", "water") ?? null;
  }
  return 0;
}

module.exports = { moveDetails, possibleMoves };
