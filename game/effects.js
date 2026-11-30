// Carrying out card effects: the `effects` lists in cards.js.
//
// Each kind of effect from the list at the top of cards.js gets a case below.
// Kinds that need things the game doesn't have yet (units, choices, battles...) are marked TODO:
// for now they only write a note in the log, so you can see they were skipped.

const { drawCards } = require("./decks");
const { log } = require("./state");

/**
 * Carry out a list of effects for a player, in order.
 * `info` holds extra details some effects need:
 *   cardId, cardName   the card whose effects these are (for "trashThis")
 *   inDraft            true while drafting (for "ifGainedInDraft")
 * Returns false if a step couldn't be done (e.g. not enough coins to pay), true otherwise.
 */
function runEffects(game, player, effects, info = {}) {
  for (const effect of effects) {
    const ok = runEffect(game, player, effect, info);
    if (!ok) return false;
  }
  return true;
}

function runEffect(game, player, effect, info) {
  switch (effect.type) {
    // ---- Resources and cards ----
    case "gain":
      player[effect.resource] += effect.amount;
      return true;

    case "pay":
      if (player[effect.resource] < effect.amount) return false; // can't afford it
      player[effect.resource] -= effect.amount;
      return true;

    case "draw":
      drawCards(player, effect.amount);
      return true;

    // ---- Conditions ----
    case "ifGainedInDraft":
      return runEffects(game, player, info.inDraft ? effect.then : effect.otherwise, info);

    case "forEach": {
      const times = count(game, player, effect.count);
      for (let i = 0; i < times; i++) runEffects(game, player, effect.effects, info);
      return true;
    }

    // ---- Not built yet ----
    case "strength": // TODO: needs battles
    case "moveTotal": // TODO: needs units on the board
    case "moveUnits": // TODO: needs units on the board
    case "sendUnit": // TODO: needs units on the board
    // ---- Trashing ----
    case "trashThis": {
      // Remove the card being played from the player's cards, and put it in the trash.
      // It's normally in play (cards go into play before their effects happen).
      const removed = removeOneCard(player, info.cardId);
      if (!removed) return false; // the card isn't there any more, so it can't be trashed
      game.trash.push(info.cardId);
      log(game, `${player.name} trashed ${info.cardName}.`);
      return true;
    }

    // ---- Not built yet ----
    case "trashFromHand": // TODO: needs the player to choose a card
    case "optional": // TODO: needs the player to choose yes or no
    case "playThis": // TODO
    case "setAside": // TODO
      log(game, `(Not built yet: "${effect.type}" effect was skipped.)`);
      return true;

    default:
      throw new Error(`Unknown effect type "${effect.type}". Add it to cards.js's list and to effects.js.`);
  }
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

module.exports = { runEffects };
