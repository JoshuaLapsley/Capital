// Years: what happens at the start and end of each year.
// (In their own file because both the draft and the turns need them.)

const settings = require("./settings");
const { log } = require("./state");
const { drawCards, getCard } = require("./decks");
const buildings = require("./buildings");
const { updateMarketForNewYear } = require("./market");

/**
 * Start of a year: the Market is dealt (or redealt if nobody used it), every building's actions are refilled,
 * and everyone clears their cards and draws a new hand.
 */
function beginYear(game) {
  game.phase = "playing";
  updateMarketForNewYear(game); // must come before the actions are refilled
  for (const building of buildings) {
    game.buildingActionsLeft[building.id] = settings.buildingActionsPerYear;
  }
  for (const player of game.players) {
    player.discard.push(...player.hand, ...player.inPlay, ...player.setAside);
    player.hand = [];
    player.inPlay = [];
    player.setAside = [];
    player.passed = false;
    drawCards(player, settings.handSize);
  }
  game.turn = game.firstPlayer;
  log(game, `Year ${game.year} begins. ${game.players[game.turn].name} goes first.`);
}

/** End of a year: coins go onto investments, then it's the next year, and the next player goes first. */
function endYear(game) {
  payInvestments(game);
  game.year++;
  game.firstPlayer = (game.firstPlayer + 1) % game.players.length;
  beginYear(game);
}

/** Every investment gets its coins for the year (e.g. Small Investment: +3 coins on the card). */
function payInvestments(game) {
  for (const player of game.players) {
    for (const investment of player.investments) {
      const card = getCard(investment.cardId);
      const { coinsPerYear } = card.whenPlayed.effects.find((e) => e.type === "investment");
      investment.coins += coinsPerYear;
      log(game, `${player.name}'s ${card.name} grew by ${coinsPerYear} coins (now ${investment.coins}).`);
    }
  }
}

module.exports = { beginYear, endYear };
