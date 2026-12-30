// Conflict rewards: what each player gets for their place in the battle.
//
// After the battle is settled (see battle.js), each placed player gets the reward printed on this
// year's card for their place (conflictRewards in data/yearCards.js), e.g. year card 1:
//   1st: +5 Coins     2nd: -3 Coins
//
// Most rewards are just coins and food:
//   coins, food   how many (negative = you lose them, but never below 0: you lose what you have)
//   scales        true = multiplied by the year's multiplier: x1 in years 1-4, x2 in years 5-8, x3 from year 9
//
// A few are special (they "don't scale"), e.g. "Take a card from the Market for free". Each one has an
// entry in SPECIAL_REWARDS below: what it gives (in words), and the steps the player does, written like
// a card's effects. Special rewards can ask the player to choose something, so they're given one player
// at a time, in turn order, and the year only ends once they're all done:
//
//   giveRewards  ->  coins and food for everyone, then a list of the special rewards still to give
//   nextReward   ->  gives the next special reward; if it asks a question, waits for the answer
//                    (choices.js calls nextReward again once it's answered)
//                ->  when there are none left, the year ends
//
// While special rewards are being given, game.rewardsLeft = [{ playerId, steps }, ...].
//
// What everyone got is written in game.lastConflict.rewards, for the "Conflict results" popup:
//   [{ playerId, place, gained }]   e.g. { playerId: "a", place: 1, gained: "+10 Coins" }
//
// Who gets nothing:
//   - a player who isn't placed (both players in a tied duel)
//   - everyone, in an Accord: there's no conflict; instead, +1 Coin for each strength (year card 25)
//   - everyone, when playing without year cards

const { log } = require("../core/state");
const { runEffects, WAITING } = require("../cards/effects");
const { currentYearCard } = require("../yearCards/yearCards");
const { endYear } = require("../flow/years");
const yearCards = require("../data/yearCards");

/**
 * Give every placed player their reward for this year's battle, then end the year.
 * (If a special reward asks a player to choose something, the year ends once they've answered.)
 */
function giveRewards(game) {
  game.rewardsLeft = [];
  game.lastConflict.rewards = [];
  const yearCard = currentYearCard(game);

  if (yearCard && game.lastConflict.type === "peaceful") {
    giveAccordReward(game);
  } else if (yearCard) {
    const multiplier = rewardMultiplier(yearCard, game.year);
    for (const player of inTurnOrder(game)) {
      const place = game.lastConflict.placements[player.id];
      if (place === null || place === undefined) continue; // not placed (a tied duel): no reward
      const reward = yearCard.conflictRewards.find((r) => r.place === place);
      if (reward) giveReward(game, player, place, reward, multiplier);
    }
  }
  // (Without year cards there are no rewards.)

  nextReward(game);
}

/**
 * One player's reward: coins and food (multiplied if the reward scales), right away. A special reward
 * is added to game.rewardsLeft, to be given in turn (it may ask the player something).
 * e.g. { place: 1, text: "+5 Coins", coins: 5, food: 0, scales: true } in year 6 (x2) -> +10 coins
 */
function giveReward(game, player, place, reward, multiplier) {
  const times = reward.scales ? multiplier : 1;
  const gained = [];

  for (const resource of ["coins", "food"]) {
    const amount = (reward[resource] || 0) * times;
    if (amount !== 0) gained.push(changeResource(player, resource, amount));
  }

  if (reward.special) {
    const special = SPECIAL_REWARDS[reward.special];
    if (!special) throw new Error(`No special reward called "${reward.special}". Add it to SPECIAL_REWARDS in rewards.js.`);
    gained.push(special.gives(reward));
    game.rewardsLeft.push({ playerId: player.id, steps: special.steps(reward) });
  }

  recordReward(game, player, place, gained.length > 0 ? gained.join(", ") : "Nothing");
}

/**
 * Add (or take away) coins or food. Taking away never goes below 0: you lose what you have.
 * Returns what happened, in words, e.g. "+10 Coins", "-3 Food", or "-1 Coins (all they had)".
 */
function changeResource(player, resource, amount) {
  const name = resource === "coins" ? "Coins" : "Food";
  if (amount > 0) {
    player[resource] += amount;
    return `+${amount} ${name}`;
  }
  const lost = Math.min(-amount, player[resource]);
  player[resource] -= lost;
  return lost < -amount ? `-${lost} ${name} (all they had)` : `-${lost} ${name}`;
}

/** Write down what a player got (for the popup), and put it in the log, e.g. "Alice (1st): +5 Coins." */
function recordReward(game, player, place, gained) {
  game.lastConflict.rewards.push({ playerId: player.id, place, gained });
  log(game, `${player.name}${place ? ` (${ordinal(place)})` : ""}: ${gained}.`);
}

/**
 * Give the next special reward in the list. If it asks the player something, stop and wait:
 * choices.js calls this again once they've answered. When there are none left, the year ends.
 */
function nextReward(game) {
  while (game.rewardsLeft.length > 0) {
    const { playerId, steps } = game.rewardsLeft.shift();
    const player = game.players.find((p) => p.id === playerId);
    const result = runEffects(game, player, steps, { whenFinished: "nextReward" });
    if (result === WAITING) return;
  }
  game.rewardsLeft = null; // every reward has been given
  endYear(game);
}

/**
 * The special rewards, by the "special" text on the year card. Each has:
 *   gives(reward)  what the player gets, in words (for the popup and the log)
 *   steps(reward)  the steps the player does, written like a card's effects ([] = nothing)
 * Upgrading units isn't built yet (it will come with the School), so those rewards give the part that works.
 */
const SPECIAL_REWARDS = {
  // Year card 15, 1st place: choose any card in the Market; it goes into your discard pile, for free.
  // (If the Market is empty, there's nothing to take.)
  "Take a card from the Market for free": {
    gives: () => "A card from the Market, for free",
    steps: () => [{ type: "buyCard", from: "market", free: true }],
  },

  // Year card 16, 1st and 2nd place. Needs: upgrading units.
  "Upgrade a unit": {
    gives: () => "Upgrade a unit (not built yet)",
    steps: () => [],
  },

  // Year card 17, 1st place. Will be a choice between the two; until units can be upgraded, the free Stallion.
  "Upgrade a unit, or take a free Stallion": {
    gives: () => "A free Stallion (upgrading a unit isn't built yet)",
    steps: () => [{ type: "freeStallion" }],
  },

  // Year card 17, 2nd place: a Stallion from the Stables into your discard pile, for free (if there's one left).
  "Take a free Stallion": {
    gives: () => "A free Stallion",
    steps: () => [{ type: "freeStallion" }],
  },

  // Year card 24, 1st place: "Move a unit anywhere (doesn't scale) or +3 Coins" (reward.orCoins = 3).
  // They get the coins if they choose not to move a unit.
  "Move a unit anywhere": {
    gives: (reward) => `Move a unit anywhere, or +${reward.orCoins} Coins`,
    steps: (reward) => [
      {
        type: "moveAnywhere",
        units: 1,
        prompt: `Your reward: move a unit anywhere, or take ${reward.orCoins} Coins instead.`,
        ifNotMoved: [{ type: "gain", resource: "coins", amount: reward.orCoins }],
      },
    ],
  },
};

/**
 * Year card 25 (an Accord): "Instead of having a normal conflict, +1 Coin for each Strength you have."
 * Everyone gets it (nobody is placed). It doesn't scale with the year.
 */
function giveAccordReward(game) {
  for (const player of inTurnOrder(game)) {
    const gained = player.strength > 0 ? changeResource(player, "coins", player.strength) : "Nothing (no strength)";
    recordReward(game, player, null, gained);
  }
}

/**
 * How much rewards that scale are multiplied by this year, from the card's rewardMultiplier:
 *   { "year 1-4": 1, "year 5-8": 2, "year 9+": 3 }
 */
function rewardMultiplier(yearCard, year) {
  const multipliers = yearCard.rewardMultiplier;
  if (year >= 9) return multipliers["year 9+"];
  if (year >= 5) return multipliers["year 5-8"];
  return multipliers["year 1-4"];
}

/** The players in turn order, starting with this year's first player. */
function inTurnOrder(game) {
  const count = game.players.length;
  return game.players.map((_, i) => game.players[(game.firstPlayer + i) % count]);
}

/** 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th" */
function ordinal(place) {
  return { 1: "1st", 2: "2nd", 3: "3rd" }[place] ?? `${place}th`;
}

/** Every special reward on a year card must have an entry in SPECIAL_REWARDS. Checked once, when the game loads. */
function checkEverySpecialRewardHasAnEntry() {
  for (const card of yearCards) {
    for (const reward of card.conflictRewards) {
      if (reward.special && !SPECIAL_REWARDS[reward.special]) {
        throw new Error(`Year card ${card.number}'s reward "${reward.special}" has no entry in SPECIAL_REWARDS (rewards.js)`);
      }
    }
  }
}
checkEverySpecialRewardHasAnEntry();

module.exports = { giveRewards, nextReward, rewardMultiplier };
