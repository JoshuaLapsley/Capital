// Conflict rewards: what each player gets for their place in the battle.
//
// After the battle is settled (see battle.js), each placed player gets the reward printed on this
// year's card for their place (conflictRewards in data/yearCards.js), e.g. year card 1:
//   1st: +5 Coins     2nd: -3 Coins
//
// Most rewards are just coins and food:
//   coins, food   how many (negative = you lose them)
//   scales        true = multiplied by the year's multiplier (rewardMultiplier: x1, x2 or x3)
//
// A few are special (they "don't scale"), e.g. "Take a card from the Market for free". Each one has an
// entry in SPECIAL_REWARDS below: the steps the player does, written like a card's effects.
// Special rewards can ask the player to choose something, so they're given one player at a time,
// in turn order, and the year only ends once they're all done:
//
//   giveRewards  ->  coins and food for everyone, then a list of the special rewards still to give
//   nextReward   ->  gives the next special reward; if it asks a question, waits for the answer
//                    (choices.js calls nextReward again once it's answered)
//                ->  when there are none left, the year ends
//
// While special rewards are being given, game.rewardsLeft = [{ playerId, steps }, ...].
//
// Who gets nothing:
//   - a player who isn't placed (both players in a tied duel)
//   - everyone, in an Accord: there's no conflict (year card 25 has its own reward instead)
//   - everyone, when playing without year cards
//
// STATUS: "Take a card from the Market for free" and "Take a free Stallion" are done. Coins and food, the multiplier, the Accord
// and the other special rewards are still TODO.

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
  const yearCard = currentYearCard(game);

  if (yearCard && game.lastConflict.type === "peaceful") {
    giveAccordReward(game);
  } else if (yearCard) {
    const multiplier = rewardMultiplier(yearCard, game.year);
    for (const player of inTurnOrder(game)) {
      const place = game.lastConflict.placements[player.id];
      if (place === null || place === undefined) continue; // not placed (a tied duel): no reward
      const reward = yearCard.conflictRewards.find((r) => r.place === place);
      if (reward) giveReward(game, player, reward, multiplier);
    }
  }
  // (Without year cards there are no rewards.)

  nextReward(game);
}

/**
 * One player's reward: coins and food (multiplied if the reward scales). A special reward is
 * added to game.rewardsLeft, to be given in turn (it may ask the player something).
 * e.g. { place: 1, text: "+5 Coins", coins: 5, food: 0, scales: true } in year 6 (x2) -> +10 coins
 */
function giveReward(game, player, reward, multiplier) {
  const times = reward.scales ? multiplier : 1;

  // TODO: coins and food: player.coins += reward.coins * times (and the same for food).
  //       Decide: can a negative reward take you below 0? (e.g. -3 coins when you have 1)
  // TODO: write it in the log, e.g. "Alice (1st): +5 Coins."

  if (reward.special) {
    const stepsFor = SPECIAL_REWARDS[reward.special];
    if (!stepsFor) throw new Error(`No special reward called "${reward.special}". Add it to SPECIAL_REWARDS in rewards.js.`);
    log(game, `${player.name}'s reward: ${reward.special}.`);
    game.rewardsLeft.push({ playerId: player.id, steps: stepsFor(game, player, reward) });
  }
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
 * The special rewards, by the "special" text on the year card.
 * Each returns the steps the player does, written like a card's effects ([] = nothing yet).
 */
const SPECIAL_REWARDS = {
  // Year card 15, 1st place: choose any card in the Market; it goes into your discard pile, for free.
  // (If the Market is empty, there's nothing to take.)
  "Take a card from the Market for free": () => [{ type: "buyCard", from: "market", free: true }],

  // Year card 16, 1st and 2nd place.
  "Upgrade a unit": () => {
    // Needs: units.
    return [];
  },

  // Year card 17, 1st place.
  "Upgrade a unit, or take a free Stallion": () => {
    // TODO: a choice between the two. Until units exist, just the free Stallion?
    // Needs: units (for the upgrade).
    return [];
  },

  // Year card 17, 2nd place.
  "Take a free Stallion": () => {
    // A Stallion from the Stables into your discard pile, for free (if there's one left).
    return [{ type: "freeStallion" }];
  },

  // Year card 24, 1st place. "Move a unit anywhere (doesn't scale) or +3 Coins" (reward.orCoins = 3).
  "Move a unit anywhere": () => {
    // TODO: a choice: move a unit anywhere, or take reward.orCoins coins. Until units exist, just the coins?
    // Needs: units (for the move).
    return [];
  },
};

/**
 * Year card 25 (an Accord): "Instead of having a normal conflict, +1 Coin for each Strength you have."
 * TODO: every player gets 1 coin per strength. (Does this scale with the year?)
 */
function giveAccordReward(game) {
  // TODO
}

/**
 * How much rewards that scale are multiplied by this year, from the card's rewardMultiplier:
 *   { "year 1-4": 1, "year 5-8": 2, "year 9+": 3 }
 * TODO: pick the right one for `year`. Decide: which one does year 0 use? (Probably "year 1-4".)
 */
function rewardMultiplier(yearCard, year) {
  return 1; // TODO
}

/** The players in turn order, starting with this year's first player. */
function inTurnOrder(game) {
  const count = game.players.length;
  return game.players.map((_, i) => game.players[(game.firstPlayer + i) % count]);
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

module.exports = { giveRewards, nextReward };
