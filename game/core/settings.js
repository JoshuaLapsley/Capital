// The numbers the rules use, in one place. Change a number here and the whole game follows.

module.exports = {
  startingCoins: 15,
  startingFood: 15,
  startingPower: 0,

  handSize: 5, // cards drawn at the start of each year

  draftCardsPerRound: 10, // cards put out in each round of the opening draft

  powerToWin: 10, // the first player to reach this much power wins

  buildingActionsPerYear: 2, // how many times each building can be used per year, shared by all players

  players: 4, // the game is always played with exactly 4 players
};
