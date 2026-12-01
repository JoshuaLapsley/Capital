// What things cost right now: cards for sale, and building actions.
//
// Normally that's the cost printed on the card (in cards.js) or the building (in buildings.js).
// But a year card can change it, e.g.
//   year card 3:  "Cards cost 2 less in The Stables and The Market."
//   year card 18: "City Center actions cost 2 less."
// So anything that needs a cost asks here, instead of reading it directly.

const { getCard } = require("../cards/decks");
const buildings = require("./buildings");
const { runYearHook } = require("../yearCards/conditions");

// ---------- Cards for sale ----------

/** What `cardId` costs at `from` (e.g. "stables") this year. Never less than 0. */
function priceOf(game, from, cardId) {
  const printedPrice = getCard(cardId).cost;
  const yearCardPrice = runYearHook(game, "changePrice", from, cardId, printedPrice);
  return Math.max(0, yearCardPrice ?? printedPrice);
}

/**
 * The price of every card in every stock, for players' screens.
 * e.g. { stables: { colt: 3, mare: 5, ... }, market: { pickaxe: 4, ... }, ... }
 */
function allPrices(game) {
  const prices = {};
  for (const [from, stock] of Object.entries(game.supplies)) {
    prices[from] = {};
    for (const cardId of Object.keys(stock)) prices[from][cardId] = priceOf(game, from, cardId);
  }
  return prices;
}

// ---------- Building actions ----------

/**
 * A building action's steps as they are this year: the same as in buildings.js,
 * except that each "pay" step's amount may be changed by the year card. Never less than 0.
 * e.g. City Center power with year card 18: [pay 8 coins, gain 1 power] instead of [pay 10 coins, gain 1 power]
 */
function actionStepsThisYear(game, buildingId, action) {
  return action.effects.map((step) => {
    if (step.type !== "pay") return step;
    const yearCardAmount = runYearHook(game, "changeActionCost", buildingId, action.id, step.resource, step.amount);
    return { ...step, amount: Math.max(0, yearCardAmount ?? step.amount) };
  });
}

/**
 * What every building action costs this year, for players' screens.
 * e.g. { city_center: { power: { coins: 10 }, citizen: { coins: 4 } }, blackSmith: { draw1: { coins: 2 }, ... } }
 * (Actions that don't cost anything aren't listed.)
 */
function allActionCosts(game) {
  const costs = {};
  for (const building of buildings) {
    for (const action of building.actions) {
      for (const step of actionStepsThisYear(game, building.id, action)) {
        if (step.type !== "pay") continue;
        costs[building.id] ??= {};
        costs[building.id][action.id] ??= {};
        costs[building.id][action.id][step.resource] = step.amount;
      }
    }
  }
  return costs;
}

module.exports = { priceOf, allPrices, actionStepsThisYear, allActionCosts };
