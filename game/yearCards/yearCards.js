// The year cards (from yearCards.json): one is flipped face up at the start of every year.
//
// The flipped card stays face up for the whole year. Its special condition changes the rules
// for that year (see conditions.js for what each card does).
//
// The year card deck is kept in game.yearCardDeck (card numbers, shuffled),
// and the card face up this year is game.yearCard (a card number, or null before the first year).
// If the game is played without year cards, game.yearCardDeck is null and game.yearCard stays null.

const yearCards = require("../data/yearCards.json");
const { log } = require("../core/state");
const { shuffle } = require("../cards/decks");

/** Look up a year card by its number, e.g. getYearCard(7). */
function getYearCard(number) {
  const card = yearCards.find((c) => c.number === number);
  if (!card) throw new Error(`No year card with number ${number}`);
  return card;
}

/** All 25 year card numbers, shuffled. */
function buildYearCardDeck() {
  return shuffle(yearCards.map((c) => c.number));
}

/**
 * Flip the top year card face up for this year.
 * If the deck has run out, every year card is shuffled into a new deck first.
 */
function flipYearCard(game) {
  if (game.yearCardDeck === null) return; // playing without year cards
  if (game.yearCardDeck.length === 0) game.yearCardDeck = buildYearCardDeck();
  game.yearCard = game.yearCardDeck.shift();
  const card = getYearCard(game.yearCard);
  log(game, `Year card ${card.number} (${card.type}): ${card.specialConditions}`);
}

/** The year card face up this year, or null if there isn't one yet. */
function currentYearCard(game) {
  return game.yearCard === null ? null : getYearCard(game.yearCard);
}

module.exports = { getYearCard, buildYearCardDeck, flipYearCard, currentYearCard };
