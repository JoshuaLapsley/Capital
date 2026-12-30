// Shared helpers for the tests: setting up a game, finishing the draft, passing a year, choosing the year card.

const settings = require("../core/settings");
const { createGame, addPlayer } = require("../core/state");
const { startGame, pass } = require("../flow/turns");
const { doneBattling } = require("../battles/battle");
const { draftPick } = require("../flow/draft");
const { answerChoice } = require("../cards/choices");
const { addUnit } = require("../board/units");
const buildings = require("../buildings/buildings");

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
 * A game past the draft, at the start of year 1 (Alice goes first).
 * Coins and food are reset to the starting amounts, because drafted cards can change them
 * (e.g. Potato) and the tests below need to know the exact numbers.
 * The units are where they start: 5 in each village, and 1 each in the City Center.
 */
function newGameWithStartingUnits(options) {
  const g = newGameInDraft(options);
  finishDraft(g.game);
  for (const p of g.game.players) {
    p.coins = settings.startingCoins;
    p.food = settings.startingFood;
  }
  return g;
}

/** The same, but everyone also has a unit in every building, so tests can use buildings without walking there first. */
function newGame(options) {
  const g = newGameWithStartingUnits(options);
  for (const player of g.game.players) {
    for (const building of buildings) addUnit(g.game, player, `building:${building.id}`);
  }
  return g;
}

/**
 * Everyone passes, in turn order, so the battle begins.
 * If a year card is asking players to choose something first (e.g. year card 7), they all say no.
 */
function everyonePasses(game) {
  while (game.pendingChoice) answerChoice(game, game.pendingChoice.playerId, { skip: true });
  for (let i = 0; i < 4; i++) pass(game, game.players[game.turn].id);
}

/** Everyone passes, then everyone is done in the battle without playing anything, so the next year begins. */
function finishYear(game) {
  everyonePasses(game);
  for (let i = 0; i < 4; i++) doneBattling(game, game.players[game.turn].id);
}

/** Make `number` the year card for next year, then start that year. (Works with year cards off, too.) */
function startNextYearWithCard(game, number) {
  game.yearCardDeck = [number, ...(game.yearCardDeck || [])];
  finishYear(game);
}

module.exports = { newGameInDraft, finishDraft, newGame, newGameWithStartingUnits, everyonePasses, finishYear, startNextYearWithCard };
