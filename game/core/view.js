// What each player is allowed to see.
//
// The server keeps the whole game, but sends each player a copy with the secrets taken out:
//   - you see your own hand; for other players you only see how many cards they hold
//   - nobody sees the order of any deck, only how many cards are in it
// Everything else (coins, food, power, discard piles, cards in play, the draft) is public.

const { allPrices, allActionCosts } = require("../buildings/prices");
const { currentYearCard } = require("../yearCards/yearCards");
const { boardForScreen } = require("../board/board");
const { possibleMoves } = require("../board/movement");

/** The game as `viewerId` is allowed to see it. Pass null for someone who isn't playing. */
function viewFor(game, viewerId) {
  return {
    phase: game.phase,
    year: game.year,
    turn: game.turn,
    firstPlayer: game.firstPlayer,
    board: game.board && boardForScreen(game.board.name, game.board.map), // the board this game is on (null before it starts)
    units: game.units, // everyone's units on the board
    yearCard: game.yearCard, // the year card face up this year (its number), or null
    yearCardDetails: currentYearCard(game), // that card's details from data/yearCards.js (picture, special condition...), or null
    yearCardsLeft: game.yearCardDeck ? game.yearCardDeck.length : 0, // how many year cards are still face down
    winner: game.winner,
    draft: game.draft,
    lastConflict: game.lastConflict, // how the most recent battle ended, and what everyone got (see battles/battle.js)
    buildingActionsLeft: game.buildingActionsLeft,
    supplies: game.supplies,
    prices: allPrices(game), // what each card for sale costs this year (a year card can change it)
    actionCosts: allActionCosts(game), // what each building action costs this year (a year card can change it)
    // Who has to choose something, and what. (The card's remaining steps stay on the server.)
    pendingChoice: game.pendingChoice && {
      playerId: game.pendingChoice.playerId,
      kind: game.pendingChoice.kind,
      prompt: game.pendingChoice.prompt,
      details: detailsFor(game, viewerId),
    },
    trash: game.trash,
    log: game.log,
    yearDeckSizes: {
      "year 0-4": game.yearDecks["year 0-4"].length,
      "year 5-8": game.yearDecks["year 5-8"].length,
      "year 9+": game.yearDecks["year 9+"].length,
    },
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      coins: p.coins,
      food: p.food,
      power: p.power,
      strength: p.strength,
      hand: p.id === viewerId ? p.hand : null, // only your own hand
      handSize: p.hand.length,
      deckSize: p.deck.length,
      discard: p.discard,
      inPlay: p.inPlay,
      setAside: p.setAside,
      drafted: p.drafted,
      investments: p.investments,
      passed: p.passed,
      doneBattling: p.doneBattling,
    })),
  };
}

/**
 * What a player's screen needs to ask the question. When it's about moving units, the player who's
 * moving is also sent every move they can make, so their screen can light up those tiles.
 */
function detailsFor(game, viewerId) {
  const { kind, playerId, details } = game.pendingChoice;
  if (kind !== "moveUnits" || playerId !== viewerId) return details;
  const player = game.players.find((p) => p.id === playerId);
  return { ...details, moves: possibleMoves(game, player, details) };
}

module.exports = { viewFor };
