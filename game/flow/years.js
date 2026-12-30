// Years: what happens at the start and end of each year.
// (In their own file because both the draft and the turns need them.)

const settings = require("../core/settings");
const { log } = require("../core/state");
const { drawCards, getCard } = require("../cards/decks");
const buildings = require("../buildings/buildings");
const { updateMarketForNewYear } = require("../buildings/market");
const { flipYearCard } = require("../yearCards/yearCards");
const { runYearHook } = require("../yearCards/conditions");
const { eachPlayerInTurn } = require("./eachPlayer");
const { countUnitsIn, villageOf } = require("../board/units");

/**
 * Start of a year: a new year card is flipped, the Market is dealt (or redealt if nobody used it),
 * every building's actions are refilled, everyone clears their cards and draws a new hand
 * (1 card for each unit in their village),
 * and then the year card's start-of-year condition happens.
 */
function beginYear(game) {
  game.phase = "playing";
  flipYearCard(game); // first, so this year's card can change how many actions each building gets
  updateMarketForNewYear(game); // must come before the actions are refilled
  for (const building of buildings) {
    const actions = runYearHook(game, "actionsPerYear", building.id) ?? settings.buildingActionsPerYear;
    game.buildingActionsThisYear[building.id] = actions;
    game.buildingActionsLeft[building.id] = actions;
  }
  for (const player of game.players) {
    player.discard.push(...player.hand, ...player.inPlay, ...player.setAside);
    player.hand = [];
    player.inPlay = [];
    player.setAside = [];
    player.passed = false;
    drawCards(player, countUnitsIn(game, player, villageOf(game, player)));
  }
  game.turn = game.firstPlayer;
  log(game, `Year ${game.year} begins. ${game.players[game.turn].name} goes first.`);
  runYearHook(game, "atStartOfYear");

  // Some year cards have every player do something in turn, e.g. year card 7: "you may trash a card".
  const stepsForEachPlayer = runYearHook(game, "eachPlayerAtStartOfYear");
  if (stepsForEachPlayer) eachPlayerInTurn(game, stepsForEachPlayer);
}

/**
 * End of a year (after the battle, see battles/battle.js): the year card's end-of-year condition happens,
 * coins go onto investments, everyone's strength goes back to 0, then it's the next year,
 * and the next player goes first.
 */
function endYear(game) {
  runYearHook(game, "atEndOfYear");
  payInvestments(game);
  for (const player of game.players) player.strength = 0; // strength only lasts for one year's battle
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
