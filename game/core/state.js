// What a game looks like. The whole game is one plain object, so it's easy to print and inspect.
//
// Cards are stored by their id ("mine", "pickaxe", ...). Look up the full card with getCard(id) in decks.js.

const settings = require("./settings");

/** A new, empty game, waiting for players to join. */
function createGame() {
  return {
    phase: "lobby", // "lobby" -> "draft" -> then each year: "playing" -> "battle" -> ... -> "finished"
    year: 1, // the first year played is year 1
    players: [],
    turn: 0, // which player's turn it is (their position in the players list)
    firstPlayer: 0, // who goes first this year
    yearDecks: {
      // the shared decks, shuffled at the start of the game
      "year 0-4": [],
      "year 5-8": [],
      "year 9+": [],
    },
    board: null, // the board this game is played on: { name, map } (chosen when the game starts; see board/board.js)
    units: [], // everyone's units on the board: [{ id, playerId, kind, space }] (see board/units.js)
    yearCardDeck: [], // the year cards still to come (their numbers), shuffled; see yearCards/yearCards.js
    yearCard: null, // the year card face up this year (its number); its special condition applies all year
    draft: null, // during the draft: { round, pool (the cards out), picksLeft (who picks next, in order) }
    buildingActionsThisYear: {}, // how many actions each building started the year with (a year card can change it)
    buildingActionsLeft: {}, // e.g. { city_center: 2, bank: 1, ... }; refilled at the start of each year
    eachPlayer: null, // while every player is doing something in turn at the start of a year (see eachPlayer.js)
    rewardsLeft: null, // while battle rewards are being given, the special ones still to give (see battles/rewards.js)
    lastConflict: null, // how the most recent battle ended, and what everyone got (see battles/battle.js)
    pendingChoice: null, // when a card asks a player to choose something; nothing else happens until they do
    supplies: {}, // face-up stocks to buy from, e.g. { stables: { colt: 5, mare: 3, ... } }
    trash: [], // cards removed from the game
    winner: null, // the id of the winning player, once someone wins
    log: [], // a written history of what happened, newest last
  };
}

/** A new player. */
function createPlayer(id, name, { isBot = false } = {}) {
  return {
    id,
    name,
    isBot, // true for a computer player (see bots/bot.js)

    // Resources
    coins: settings.startingCoins,
    food: settings.startingFood,
    power: settings.startingPower,
    strength: 0, // from battle cards played this year; goes back to 0 at the end of each year

    // Cards
    deck: [], // face down; nobody sees the order
    hand: [], // only this player sees these
    discard: [], // face up
    inPlay: [], // cards played this year; they go to the discard pile at the end of the year
    setAside: [], // cards set aside by effects like Express Pass, until the end of the year
    drafted: [], // cards picked in the opening draft; they join the deck when the draft ends
    investments: [], // investments bought at the Bank, for the rest of the game: [{ cardId, coins }]

    passed: false, // true once the player has passed for the rest of the year
    doneBattling: false, // true once the player has finished playing battle cards in this year's battle
  };
}

/** Add a player to a game that hasn't started yet. Returns an error message, or null if it worked. */
function addPlayer(game, id, name, { isBot = false } = {}) {
  if (game.phase !== "lobby") return "The game has already started.";
  if (game.players.length >= settings.players) return "The game is full.";
  game.players.push(createPlayer(id, name, { isBot }));
  return null;
}

/** If someone is in the middle of a choice, the message to show anyone trying to do something else. */
function waitingForChoice(game) {
  if (!game.pendingChoice) return null;
  const chooser = game.players.find((p) => p.id === game.pendingChoice.playerId);
  return `Waiting for ${chooser.name} to choose.`;
}

/** Write a line to the game's log. */
function log(game, message) {
  game.log.push(message);
}

module.exports = { createGame, createPlayer, addPlayer, waitingForChoice, log };
