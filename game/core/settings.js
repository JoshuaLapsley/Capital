// The numbers the rules use, in one place. Change a number here and the whole game follows.

module.exports = {
  startingCoins: 15,
  startingFood: 15,
  startingPower: 0,

  startingUnitsInVillage: 5, // at the start of each year you draw 1 card for each unit in your village
  startingUnitsInCityCenter: 1,

  foodToEnterWild: 3, // walking into the wild from anywhere else; moving around inside the wild is free

  draftCardsPerRound: 10, // cards put out in each round of the opening draft

  powerToWin: 10, // the first player to reach this much power wins

  buildingActionsPerYear: 2, // how many times each building can be used per year, shared by all players

  players: 4, // the game is always played with exactly 4 players
};
