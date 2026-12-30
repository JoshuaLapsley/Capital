// The opening draft, at the start of the game.
//
// For the final 4 cards of everyone's deck, a draft happens with the Year 0-4 cards:
//   1. Put out 10 cards.
//   2. Snake draft starting with player 1.
//   3. Shuffle the 2 unused cards into the deck.
//   4. Put out 10 more cards.
//   5. Snake draft starting with player 4.
//   6. Shuffle the 2 unused cards into the deck.
//
// Drafting a card counts as gaining it, so its "When gained" effect happens (e.g. Potato: +12 Food).
// When the draft is over, each player's drafted cards are shuffled into their deck and year 1 begins.

const settings = require("../core/settings");
const { log } = require("../core/state");
const { getCard, shuffle } = require("../cards/decks");
const { runEffects } = require("../cards/effects");
const { beginYear } = require("./years");
const { placeStartingUnits } = require("../board/units");

// Who picks, in order, in each round. Players are numbered from 0, so "0" is player 1 and "3" is player 4.
const PICK_ORDER = [
  [0, 1, 2, 3, 3, 2, 1, 0], // round 1: snake starting with player 1
  [3, 2, 1, 0, 0, 1, 2, 3], // round 2: snake starting with player 4
];

/** Begin the draft: round 1. */
function startDraft(game) {
  game.phase = "draft";
  startRound(game, 1);
}

/** How many cards each player ends up with from the draft (4). */
const CARDS_PER_PLAYER = PICK_ORDER.flat().length / settings.players;

/**
 * A quicker start, instead of the draft: each player gets 4 random cards from the Year 0-4 deck.
 * Like drafting, getting a card counts as gaining it (e.g. Potato: +12 Food). Then year 1 begins.
 */
function dealRandomCards(game) {
  const deck = game.yearDecks["year 0-4"]; // already shuffled, so the top cards are random
  for (const player of game.players) {
    for (let i = 0; i < CARDS_PER_PLAYER; i++) {
      const cardId = deck.shift();
      const card = getCard(cardId);
      player.drafted.push(cardId);
      runEffects(game, player, card.whenGained.effects, { cardId, cardName: card.name, inDraft: true });
    }
    log(game, `${player.name} got ${player.drafted.map((id) => getCard(id).name).join(", ")}.`);
  }
  endDraft(game); // shuffles each player's 4 cards into their deck and begins year 1
}

/** Put out 10 cards from the Year 0-4 deck, and set who picks in what order. */
function startRound(game, round) {
  const deck = game.yearDecks["year 0-4"];
  game.draft = {
    round,
    pool: deck.splice(0, settings.draftCardsPerRound), // take 10 cards off the top of the deck
    picksLeft: [...PICK_ORDER[round - 1]], // who picks next, in order
  };
  game.turn = game.draft.picksLeft[0];
  log(game, `Draft round ${round}: 10 cards are out. ${game.players[game.turn].name} picks first.`);
}

/** A player takes the card at position `poolIndex` from the cards that are out. */
function draftPick(game, playerId, poolIndex) {
  if (game.phase !== "draft") return "There's no draft happening.";
  const player = game.players[game.turn];
  if (player.id !== playerId) return "It's not your pick.";
  const cardId = game.draft.pool[poolIndex];
  if (cardId === undefined) return "That card isn't there.";

  // Take the card. It joins your deck when the draft ends.
  game.draft.pool.splice(poolIndex, 1);
  player.drafted.push(cardId);
  const card = getCard(cardId);
  log(game, `${player.name} drafted ${card.name}.`);

  // Drafting counts as gaining the card.
  runEffects(game, player, card.whenGained.effects, { cardId, cardName: card.name, inDraft: true });

  // Next pick, or the end of the round.
  game.draft.picksLeft.shift();
  if (game.draft.picksLeft.length > 0) {
    game.turn = game.draft.picksLeft[0];
  } else {
    endRound(game);
  }
  return null;
}

/** Shuffle the 2 unused cards back into the deck, then start round 2 or finish the draft. */
function endRound(game) {
  const deck = game.yearDecks["year 0-4"];
  deck.push(...game.draft.pool);
  shuffle(deck);
  log(game, `The ${game.draft.pool.length} unused cards are shuffled back into the Year 0-4 deck.`);

  if (game.draft.round < PICK_ORDER.length) {
    startRound(game, game.draft.round + 1);
  } else {
    endDraft(game);
  }
}

/** Everyone shuffles their drafted cards into their deck, the units go on the board, and year 1 begins. */
function endDraft(game) {
  for (const player of game.players) {
    player.deck = shuffle([...player.deck, ...player.drafted]);
    player.drafted = [];
  }
  game.draft = null;
  log(game, "The draft is over.");
  placeStartingUnits(game); // before the year begins, because units in your village decide how many cards you draw
  beginYear(game);
}

module.exports = { startDraft, dealRandomCards, draftPick };
