// The Market: a rotating stock of 5 face-up cards that players can buy, like the Stables.
//
//   - The cards come from the Year 0-4 deck (for now).
//   - When someone buys one, a new card is dealt from that deck to replace it.
//   - If nobody used the Market during a year, at the start of the next year all 5 cards are
//     shuffled back into the deck and 5 new ones are dealt.
//
// The Market is kept in game.supplies.market, the same way as the Stables: card id -> how many are out.
// (So two Pickaxes in the Market look like { pickaxe: 2 }.)

const { log } = require("../core/state");
const { shuffle } = require("../cards/decks");

const MARKET_SIZE = 5; // cards out at once
const MARKET_DECK = "year 0-4"; // where the Market's cards come from (for now)

/** Deal cards from the deck into the Market until it has 5 (or the deck runs out). */
function fillMarket(game) {
  const market = game.supplies.market;
  const deck = game.yearDecks[MARKET_DECK];
  while (cardsInMarket(market) < MARKET_SIZE && deck.length > 0) {
    const cardId = deck.shift();
    market[cardId] = (market[cardId] || 0) + 1;
  }
}

/** Shuffle every Market card back into the deck, and deal 5 new ones. */
function redealMarket(game) {
  const deck = game.yearDecks[MARKET_DECK];
  for (const [cardId, count] of Object.entries(game.supplies.market)) {
    for (let i = 0; i < count; i++) deck.push(cardId);
  }
  game.supplies.market = {};
  shuffle(deck);
  fillMarket(game);
}

/**
 * Called at the start of each year, before the buildings' actions are refilled:
 *   - the first year: deal the Market
 *   - later years: if nobody used the Market last year, redeal it
 */
function updateMarketForNewYear(game) {
  if (cardsInMarket(game.supplies.market) === 0) {
    fillMarket(game);
    return;
  }
  // Nothing used = it still has as many actions left as it started last year with.
  // (Not always 2: a year card can change it, e.g. year card 3 gives the Market 3.)
  const unusedLastYear = game.buildingActionsLeft.market === game.buildingActionsThisYear.market;
  if (unusedLastYear) {
    redealMarket(game);
    log(game, "Nobody used the Market last year, so it was shuffled away and 5 new cards were dealt.");
  }
}

/**
 * After a card is bought from a stock: the Market drops empty entries and deals a replacement.
 * (The Stables keep their 0s, so you can see a horse is sold out.)
 */
function afterPurchase(game, from) {
  if (from !== "market") return;
  const market = game.supplies.market;
  for (const cardId of Object.keys(market)) {
    if (market[cardId] === 0) delete market[cardId];
  }
  fillMarket(game);
}

function cardsInMarket(market) {
  return Object.values(market).reduce((total, count) => total + count, 0);
}

module.exports = { updateMarketForNewYear, afterPurchase, fillMarket, MARKET_SIZE };
