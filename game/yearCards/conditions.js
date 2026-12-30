// The special conditions on the year cards: how each one changes the rules for its year.
//
// Each year card number has an entry below. An entry can fill in any of these "hooks".
// The game calls a hook at the matching moment, but only for the year card that's face up.
// Leave a hook out and nothing changes at that moment.
//
//   atStartOfYear(game)
//       After everyone has drawn their new hand.
//
//   atEndOfYear(game)
//       After the last player passes, before the next year begins.
//
//   whyYouCantUseBuilding(game, player, buildingId, actionId)
//       Return a message to refuse the building action, or null to allow it.
//
//   whenUsingBuilding(game, player, buildingId, actionId)
//       Just before a building action happens (after it's been allowed).
//
//   whenPlayingActionCard(game, player, cardId)
//       Just before an action card's effects happen.
//
//   whenSpending(game, player, resource, amount)
//       Just after a player spends something, e.g. ("coins", 8): paying for an action, buying a card,
//       or the Bakery. (See spend() in effects.js.) Not called when nothing was spent.
//
//   actionsPerYear(game, buildingId)
//       How many actions a building has this year. Return undefined to keep the normal number.
//
//   changePrice(game, from, cardId, price)
//       What a card costs to buy at `from` (e.g. "stables") this year. `price` is the printed cost.
//       Return the new price, or undefined to keep it. (See prices.js; it never goes below 0.)
//
//   changeActionCost(game, buildingId, actionId, resource, amount)
//       What a building action costs this year, for each "pay" step in it (e.g. "coins", 10).
//       Return the new amount, or undefined to keep it. (See prices.js; it never goes below 0.)
//
//   foodToEnter(game, terrain)
//       What it costs in food to walk onto "wild" or "water" this year, coming from anywhere else.
//       Return undefined to keep it normal (wild costs 3; water can't be entered). (See board/movement.js.)
//
//   stepsBeforeActionCard(game), stepsBeforeBattleCard(game)
//       Extra steps the player does first when they play a card, written like a card's effects.
//
//   extraStepsForEach(game, what)
//       When a card says "for each ...", extra steps to do for each one, written like a card's effects.
//       `what` is the thing being counted, e.g. "yourUnitsInBarracks" (Trumpet).
//
//   eachPlayerAtStartOfYear(game)
//       Steps that every player does at the start of the year, one player at a time in turn order,
//       e.g. [{ type: "trashFromHand" }]. Written like a card's effects, so they can ask the player
//       to choose something. Runs after atStartOfYear. (See eachPlayer.js.)
//
// Some conditions need parts of the game that aren't built yet.
// Those are marked "Needs: ..." so it's clear what has to exist first.

const { log } = require("../core/state");
const { drawCards } = require("../cards/decks");
const { getYearCard, currentYearCard } = require("./yearCards");
const { unitsInsideBuildings } = require("../board/units");

const yearConditions = {
  1: {
    // You cannot use Midden or Bank Action.
    whyYouCantUseBuilding(game, player, buildingId) {
      if (buildingId === "midden") return "Year card 1: the Midden can't be used this year.";
      if (buildingId === "bank") return "Year card 1: the Bank can't be used this year.";
      return null;
    },
  },

  2: {
    // You cannot use the Blacksmith or City Center action.
     whyYouCantUseBuilding(game, player, buildingId) {
      if (buildingId === "blackSmith") return "Year card 2: the Blacksmith can't be used this year.";
      if (buildingId === "city_center") return "Year card 2: the City Center can't be used this year.";
      return null;
    },
  },

  3: {
    // Cards cost 2 less in The Stables and The Market. Those buildings have 3 available actions.
    actionsPerYear(game, buildingId) {
      if (buildingId === "stables" || buildingId === "market") return 3;
      return undefined;
    },
    changePrice(game, from, cardId, price) {
      if (from === "stables" || from === "market") return price - 2;
      return undefined;
    },
  },

  4: {
    // Moving onto a wild tile is free.
    foodToEnter(game, terrain) {
      return terrain === "wild" ? 0 : undefined;
    },
  },

  5: {
    // Moving onto a wild tile is free, and you are able to move onto a water tile for 2 Food.
    // (Like the wild: you pay when you go in, then moving around in the water is free.)
    foodToEnter(game, terrain) {
      return terrain === "wild" ? 0 : 2;
    },
  },

  6: {
    // When you use a building action, +1 Coin.
     whenUsingBuilding(game, player) {
      player.coins++;
      log(game, `${player.name} gained 1 coin from Year card 6.`);
    },
  },

  7: {
    // At the start of the year, +1 Card, and you may trash a card from hand.
    atStartOfYear(game) {
      for (const player of game.players) {
        drawCards(player, 1);
      }
      log(game, "Year card 7: everyone draws 1 extra card.");
    },
    eachPlayerAtStartOfYear(game) {
      log(game, "Year card 7: each player may trash a card from their hand.");
      return [{ type: "trashFromHand" }]; // the player can also choose not to trash anything
    },
  },

  8: {
    // When you play an Action Card, +1 Coin.
    whenPlayingActionCard(game, player) {
      player.coins++;
      log(game, `${player.name} gained 1 coin from Year card 8.`);
    },
    // TODO: whenPlayingActionCard: +1 coin.
  },

  9: {
    // You may play Cattle Cards as Action Cards that give +1 Card, +2 Coins.
    // TODO: let Cattle cards be played on your turn. Needs: a way to know which cards are Cattle cards.
  },

  10: {
    // You may only play 2 Battle Cards.
    // Needs: battles.
  },

  11: {
    // You may play action cards as Battle Cards that give +1 Strength.
    // Needs: battles.
  },

  12: {
    // Units in the Barracks give an additional +1 Strength.
    // (On top of Trumpet's +1 Strength for each unit in the Barracks, so they give +2 each.)
    extraStepsForEach(game, what) {
      return what === "yourUnitsInBarracks" ? [{ type: "strength", amount: 1 }] : [];
    },
  },

  13: {
    // At the start of the round, going by playing order, each person may buy a card from the Market.
    // You cannot use Market Action.
    whyYouCantUseBuilding(game, player, buildingId) {
      if (buildingId === "market") return "Year card 13: the Market can't be used this year.";
      return null;
    },
    eachPlayerAtStartOfYear(game) {
      log(game, "Year card 13: each player may buy a card from the Market.");
      return [{ type: "buyCard", from: "market" }];
    },
  },

  14: {
    // At the start of the round, going by playing order, each person may buy a card from the Stables.
    // You cannot use Stables Action.
    whyYouCantUseBuilding(game, player, buildingId) {
      if (buildingId === "stables") return "Year card 14: the Stables can't be used this year.";
      return null;
    },
    eachPlayerAtStartOfYear(game) {
      log(game, "Year card 14: each player may buy a card from the Stables.");
      return [{ type: "buyCard", from: "stables" }];
    },
  },

  15: {
    // At the start of the year, draw an extra card.
    atStartOfYear(game) {
      for (const player of game.players) {
        drawCards(player, 1);
      }
      log(game, "Year card 15: everyone draws 1 extra card.");
    },
  },

  16: {
    // You may use any building action as +1 Card, instead of its normal effect.
    // TODO: give every building an extra "+1 Card" action this year. Needs: a way for a year card to add actions.
  },

  17: {
    // The Bakery ratio is 1 Coin for 3 Food.
    // TODO: the Bakery gives 3 food per coin. Needs: a way for a year card to change an action's rate.
  },

  18: {
    // City Center action only costs 3 and it has 4 actions available.
    // (Played as: every City Center action costs 2 coins less, so power is 8 and a citizen is 2.)
    actionsPerYear(game, buildingId) {
      if (buildingId === "city_center") return 4;
      return undefined;
    },
    changeActionCost(game, buildingId, actionId, resource, amount) {
      if (buildingId === "city_center" && resource === "coins") return amount - 2;
      return undefined;
    },
  },

  19: {
    // When you spend money, +1 Coin, +1 Food.
    // (Once each time you spend coins, however many you spend.)
    whenSpending(game, player, resource) {
      if (resource !== "coins") return; // only money counts
      player.coins++;
      player.food++;
      log(game, `Year card 19: ${player.name} gets +1 Coin, +1 Food.`);
    },
  },

  20: {
    // This year the Bakery is also buying Food: you may sell food at a rate of 2 Food for 1 Coin.
    // The Bakery has unlimited actions.
    // TODO: actionsPerYear: Infinity for "bakery".
    // TODO: an extra Bakery action, 2 food -> 1 coin. Needs: a way for a year card to add actions.
  },

  21: {
    // At the end of the year, -2 Coins for each unit you have inside of a building.
    // (Never below 0: you lose what you have, like battle rewards.)
    atEndOfYear(game) {
      for (const player of game.players) {
        const units = unitsInsideBuildings(game, player).length;
        const lost = Math.min(units * 2, player.coins);
        player.coins -= lost;
        log(game, `Year card 21: ${player.name} loses ${lost} Coins (units inside buildings: ${units}).`);
      }
    },
  },

  22: {
    // When you play an Action Card, you may first move a unit 5 spaces.
    stepsBeforeActionCard() {
      return [{ type: "moveUnits", units: 1, spaces: 5, prompt: "Year card 22: you may first move a unit 5 spaces." }];
    },
  },

  23: {
    // When you play a Battle Card, you may first move a unit 10 spaces.
    stepsBeforeBattleCard() {
      return [{ type: "moveUnits", units: 1, spaces: 10, prompt: "Year card 23: you may first move a unit 10 spaces." }];
    },
  },

  24: {
    // At the start of the year, you may move a unit to the City Center.
    eachPlayerAtStartOfYear(game) {
      log(game, "Year card 24: each player may move a unit to the City Center.");
      return [{ type: "sendUnit", from: "anywhere", to: "city_center", prompt: "Year card 24: you may move a unit to the City Center." }];
    },
  },

  25: {
    // Instead of having a normal conflict, +1 Coin for each Strength you have.
    // Needs: battles (and Strength).
  },
};

/**
 * Run a hook for this year's card, e.g. runYearHook(game, "whenUsingBuilding", player, "bank", "collect").
 * The hook is called with the game first, then the rest: hook(game, player, "bank", "collect").
 * Returns whatever the hook returns, or undefined if there's no year card or it doesn't have that hook.
 */
function runYearHook(game, hookName, ...rest) {
  const card = currentYearCard(game);
  if (!card) return undefined;
  const hook = yearConditions[card.number][hookName];
  return hook ? hook(game, ...rest) : undefined;
}

/** Every year card in data/yearCards.js must have an entry here. Checked once, when the game loads. */
function checkEveryYearCardHasAnEntry() {
  for (let number = 1; number <= 25; number++) {
    getYearCard(number); // throws if the card is missing from data/yearCards.js
    if (!yearConditions[number]) throw new Error(`Year card ${number} has no entry in yearCards/conditions.js`);
  }
}
checkEveryYearCardHasAnEntry();

module.exports = { yearConditions, runYearHook };
