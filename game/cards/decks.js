// Building decks from cards.js, shuffling, and drawing.

const cards = require("../data/cards");

/** Look up a card by its id, e.g. getCard("mine"). */
function getCard(id) {
  const card = cards.find((c) => c.id === id);
  if (!card) throw new Error(`No card with id "${id}"`);
  return card;
}

/** All the cards in one deck, as a list of ids, with each card repeated `copies` times. Not shuffled. */
function buildDeck(deckName) {
  const list = [];
  for (const card of cards) {
    if (card.deck !== deckName) continue;
    for (let i = 0; i < card.copies; i++) list.push(card.id);
  }
  return list;
}

/**
 * A face-up stock of cards that players can buy from, as card id -> how many are left.
 * e.g. buildSupply("stables") -> { colt: 5, stallion: 5, clydesdale: 5, mare: 5, mustang: 5 }
 */
function buildSupply(deckName) {
  const supply = {};
  for (const card of cards) {
    if (card.deck === deckName) supply[card.id] = card.copies;
  }
  return supply;
}

/** Shuffle a list into a random order (in place), and return it. */
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Draw cards from a player's deck into their hand.
 * If the deck runs out, the discard pile is shuffled to make a new deck.
 * Returns how many cards were actually drawn (fewer if there were none left anywhere).
 */
function drawCards(player, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) {
      if (player.discard.length === 0) break; // nothing left to draw
      player.deck = shuffle(player.discard);
      player.discard = [];
    }
    player.hand.push(player.deck.pop());
    drawn++;
  }
  return drawn;
}

module.exports = { getCard, buildDeck, buildSupply, shuffle, drawCards };
