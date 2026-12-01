// Carrying out card effects: the `effects` lists in cards.js.
//
// Each kind of effect from the list at the top of cards.js gets a case below.
// Kinds that need things the game doesn't have yet (units, battles...) are marked TODO:
// for now they only write a note in the log, so you can see they were skipped.
//
// Every effect finishes with one of three results:
//   DONE     it happened (or there was nothing to do), carry on with the next step
//   FAILED   it couldn't happen (e.g. not enough coins to pay), so stop: the steps after it don't happen
//   WAITING  a player has to choose something first (see "pendingChoice" below), so pause here

const { drawCards, getCard } = require("./decks");
const { log } = require("../core/state");
const { priceOf } = require("../buildings/prices");
const { runYearHook } = require("../yearCards/conditions");

const DONE = "done";
const FAILED = "failed";
const WAITING = "waiting";

/**
 * Carry out a list of effects for a player, in order. Returns DONE, FAILED or WAITING.
 *
 * `info` holds extra details some effects need:
 *   cardId, cardName   the card whose effects these are (for "trashThis")
 *   inDraft            true while drafting (for "ifGainedInDraft")
 *   whenFinished       what happens once all the effects are done:
 *                        "endTurn"        the turn moves on (playing a card, using a building)
 *                        "askNextPlayer"  the next player does the same steps (see eachPlayer.js)
 *
 * If a step has to wait for a choice, the steps after it are saved in game.pendingChoice.after,
 * so they can carry on once the player has chosen (see choices.js).
 */
function runEffects(game, player, effects, info = {}) {
  for (let i = 0; i < effects.length; i++) {
    const result = runEffect(game, player, effects[i], info);
    if (result === WAITING) {
      game.pendingChoice.after.push(...effects.slice(i + 1)); // remember what's left to do
      return WAITING;
    }
    if (result === FAILED) return FAILED;
  }
  return DONE;
}

function runEffect(game, player, effect, info) {
  switch (effect.type) {
    // ---- Resources and cards ----
    case "gain":
      player[effect.resource] += effect.amount;
      return DONE;

    case "pay":
      if (player[effect.resource] < effect.amount) return FAILED; // can't afford it
      spend(game, player, effect.resource, effect.amount);
      return DONE;

    case "draw":
      drawCards(player, effect.amount);
      return DONE;

    // ---- Conditions ----
    case "ifGainedInDraft":
      return runEffects(game, player, info.inDraft ? effect.then : effect.otherwise, info);

    case "forEach": {
      // Do the steps once per thing counted, e.g. 3 units -> the steps 3 times in a row.
      const times = count(game, player, effect.count);
      const steps = [];
      for (let i = 0; i < times; i++) steps.push(...effect.effects);
      return runEffects(game, player, steps, info);
    }

    // ---- Trashing ----
    case "trashThis": {
      // Remove the card being played from the player's cards, and put it in the trash.
      // It's normally in play (cards go into play before their effects happen).
      const removed = removeOneCard(player, info.cardId);
      if (!removed) return FAILED; // the card isn't there any more, so it can't be trashed
      game.trash.push(info.cardId);
      log(game, `${player.name} trashed ${info.cardName}.`);
      return DONE;
    }

    case "trashFromHand": {
      // The player chooses a card from their hand to trash. If they did, the "then" steps happen.
      if (player.hand.length === 0) {
        log(game, `${player.name} has no cards in hand to trash.`);
        return DONE; // nothing trashed, so the "then" steps are skipped
      }
      askChoice(game, player, {
        kind: "trashFromHand",
        prompt: "Choose a card from your hand to trash.",
        ifChosen: effect.then || [],
        info,
      });
      return WAITING;
    }

    // ---- Exchanging ----
    case "exchange": {
      // The player chooses how many of `give` to spend; for each one they get `rate` of `get`.
      // e.g. the Bakery: { give: "coins", get: "food", rate: 2 } -> spend 3 coins, get 6 food.
      const most = player[effect.give];
      if (most < 1) {
        log(game, `${player.name} has no ${effect.give} to spend.`);
        return DONE;
      }
      askChoice(game, player, {
        kind: "exchange",
        prompt: `How many ${effect.give} do you want to spend? Each one gives ${effect.rate} ${effect.get}.`,
        details: { give: effect.give, get: effect.get, rate: effect.rate, min: 1, max: most },
        info,
      });
      return WAITING;
    }

    // ---- Buying ----
    case "buyCard": {
      // The player chooses a card to buy from a stock (e.g. the Stables). See choices.js for the buying.
      if (cardsYouCanBuy(game, player, effect.from).length === 0) {
        log(game, `${player.name} can't afford anything at the ${effect.from}.`);
        return DONE;
      }
      askChoice(game, player, {
        kind: "buyCard",
        prompt: `Choose a card to buy from the ${effect.from}. It goes into your discard pile.`,
        details: { from: effect.from },
        info,
      });
      return WAITING;
    }

    case "gainFromTrash": {
      // The player chooses a card from the trash to gain for free. See choices.js.
      if (game.trash.length === 0) {
        log(game, "The trash is empty, so there's nothing to gain.");
        return DONE;
      }
      askChoice(game, player, {
        kind: "gainFromTrash",
        prompt: "Choose a card from the trash to gain for free. It goes into your discard pile.",
        info,
      });
      return WAITING;
    }

    // ---- Investments (the Bank) ----
    case "gainInvestment": {
      // Take an investment from the Bank and set it aside in front of the player for the rest of the game.
      // (useBuilding has already checked they don't have one, and that the Bank has one left.)
      game.supplies.bank[effect.card]--;
      player.investments.push({ cardId: effect.card, coins: 0 });
      log(game, `${player.name} now has a ${getCard(effect.card).name}.`);
      return DONE;
    }

    case "investment":
      // This is what an investment card does each year; it's paid out at the end of the year (see years.js).
      return DONE;

    case "collectInvestment": {
      // The player chooses one of their investments and takes the coins off it. See choices.js.
      if (!player.investments.some((inv) => inv.coins > 0)) {
        log(game, `None of ${player.name}'s investments have coins on them.`);
        return DONE;
      }
      askChoice(game, player, {
        kind: "collectInvestment",
        prompt: "Choose an investment to take the coins off.",
        info,
      });
      return WAITING;
    }

    // ---- Not built yet ----
    // (These cases share one block on purpose: each of them just writes a note in the log.)
    case "strength": // TODO: needs battles
    case "moveTotal": // TODO: needs units on the board
    case "moveUnits": // TODO: needs units on the board
    case "sendUnit": // TODO: needs units on the board
    case "moveAnywhere": // TODO: needs units on the board
    case "optional": // TODO: needs the player to choose yes or no
    case "playThis": // TODO
    case "setAside": // TODO
      log(game, `(Not built yet: "${effect.type}" effect was skipped.)`);
      return DONE;
    case "bakeryAction":
      if (player.coins === 0) {
        log(game, `${player.name} has no coins to spend at the Bakery.`);
        return DONE;
      }

      askChoice(game, player, {
        kind: "howManyCoinsToSpend",
        prompt: "How many coins do you want to spend?",
        ifChosen: effect.then || [],
        info,
      });

    default:
      throw new Error(`Unknown effect type "${effect.type}". Add it to cards.js's list and to effects.js.`);
  }
}

/**
 * Pause the game to ask a player something. Nothing else can happen until they answer (see choices.js).
 *
 * game.pendingChoice = {
 *   playerId   who has to choose
 *   kind       what kind of question, e.g. "trashFromHand"
 *   prompt     the sentence shown on their screen
 *   ifChosen   steps that happen only if they chose something (e.g. Scraps' "+2 Coins if you did")
 *   details    anything the screen needs to ask the question, e.g. for "exchange": { give, get, rate, min, max }
 *   after      steps that were still to come after this one; they always carry on
 *   info       the card's details, so the remaining steps can carry on as if nothing paused
 * }
 */
function askChoice(game, player, { kind, prompt, ifChosen = [], details = {}, info }) {
  game.pendingChoice = { playerId: player.id, kind, prompt, ifChosen, details, after: [], info };
}

/**
 * Remove one copy of a card from a player's cards. Looks in play first, then the deck,
 * then the other piles. Returns true if it found and removed it.
 */
function removeOneCard(player, cardId) {
  for (const pile of [player.inPlay, player.deck, player.setAside, player.hand, player.discard]) {
    const position = pile.indexOf(cardId);
    if (position !== -1) {
      pile.splice(position, 1);
      return true;
    }
  }
  return false;
}

/** The cards in a stock (e.g. "stables") that are still in stock and that the player can afford. */
function cardsYouCanBuy(game, player, from) {
  const supply = game.supplies[from] || {};
  return Object.keys(supply).filter((cardId) => supply[cardId] > 0 && priceOf(game, from, cardId) <= player.coins);
}

/** Count things for "forEach" effects. */
function count(game, player, what) {
  switch (what) {
    case "buildingsWithYourUnits": // TODO: needs units on the board
    case "yourUnitsInBarracks": // TODO: needs units on the board
      log(game, `(Not built yet: counting "${what}", counted as 0.)`);
      return 0;
    default:
      throw new Error(`Unknown thing to count: "${what}"`);
  }
}

/**
 * Take `amount` of a resource (e.g. "coins") from a player. Every kind of spending goes through here:
 * "pay" steps, buying a card, and exchanging at the Bakery. (So a year card that reacts to spending,
 * like year card 19, sees all of it.) Spending nothing doesn't count.
 */
function spend(game, player, resource, amount) {
  player[resource] -= amount;
  if (amount > 0) runYearHook(game, "whenSpending", player, resource, amount);
}

module.exports = { runEffects, spend, cardsYouCanBuy, DONE, FAILED, WAITING };
