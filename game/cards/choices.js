// Answering a choice a card asked for.
//
// When an effect needs a player to decide something (e.g. Scraps: "Trash a card from your hand"),
// effects.js pauses the game and saves the question in game.pendingChoice. The player's screen
// shows the question, they click their answer, and the server calls answerChoice() below.
//
// answerChoice() then:
//   1. checks the answer is allowed
//   2. does what they chose (e.g. trashes the card)
//   3. carries on with the card's remaining steps (e.g. +2 Coins)
//   4. finishes the turn, unless another choice comes up along the way

const { log } = require("../core/state");
const { getCard } = require("./decks");
const { runEffects, spend, WAITING } = require("./effects");
const { finishTurn } = require("../flow/turns");
const { afterPurchase } = require("../buildings/market");
const { priceOf } = require("../buildings/prices");
const { askNextPlayer } = require("../flow/eachPlayer");
const { nextReward } = require("../battles/rewards");
const { boardOf } = require("../board/board");
const { spacesOf, describeSpace } = require("../board/spaces");
const { possibleMoves } = require("../board/movement");

/**
 * A player answers the pending choice. `answer` depends on the kind of choice:
 *   trashFromHand:  { handIndex }   the position in their hand of the card to trash
 *                   { skip: true }  don't trash anything (so the "if you did" steps don't happen)
 *   exchange:       { amount }      how many to spend, e.g. 3 coins at the Bakery
 *   yesNo:          { yes: true }   yes, do it ("You may..." on a card, e.g. Golden Sword)
 *                   { skip: true }  no
 *   buyCard:        { cardId }      which card to buy, e.g. "colt" at the Stables
 *                   { skip: true }  don't buy anything
 *   collectInvestment: { cardId }   which of your investments to take the coins off
 *   gainFromTrash:  { cardId }      which card to take from the trash
 *                   { skip: true }  don't take anything
 *   moveUnits:      { unitId, space }  move this unit to this space (asked again until there are no moves left)
 *                   { skip: true }     done moving
 * Returns an error message, or null if it worked.
 */
function answerChoice(game, playerId, answer) {
  const choice = game.pendingChoice;
  if (!choice) return "There's nothing to choose right now.";
  if (choice.playerId !== playerId) return "It's not your choice.";
  const player = game.players.find((p) => p.id === playerId);

  // 1 + 2: check the answer and do it.
  let stepsNext;
  let infoNext = choice.info;
  switch (choice.kind) {
    case "trashFromHand": {
      if (answer.skip) {
        log(game, `${player.name} chose not to trash a card.`);
        stepsNext = choice.after; // nothing trashed, so the "if you did" steps are skipped
        break;
      }
      const cardId = player.hand[answer.handIndex];
      if (cardId === undefined) return "You don't have that card.";
      player.hand.splice(answer.handIndex, 1);
      game.trash.push(cardId);
      log(game, `${player.name} trashed ${getCard(cardId).name}.`);
      stepsNext = [...choice.ifChosen, ...choice.after]; // they did trash one, so the "if you did" steps happen
      break;
    }
    case "yesNo": {
      // "You may...": yes, the steps happen; no, they don't.
      if (answer.yes) {
        log(game, `${player.name} chose to do it.`);
        stepsNext = [...choice.ifChosen, ...choice.after];
      } else {
        log(game, `${player.name} chose not to.`);
        stepsNext = choice.after;
      }
      break;
    }
    case "exchange": {
      // e.g. the Bakery: spend `amount` coins, get `amount * 2` food.
      const { give, get, rate, min } = choice.details;
      const amount = answer.amount;
      if (!Number.isInteger(amount) || amount < min) return `Choose at least ${min}.`;
      if (amount > player[give]) return `You only have ${player[give]} ${give}.`;
      player[get] += amount * rate;
      log(game, `${player.name} spent ${amount} ${give} for ${amount * rate} ${get}.`);
      spend(game, player, give, amount); // after the log line, so a year card's bonus is written after it
      stepsNext = choice.after;
      break;
    }
    case "buyCard": {
      // e.g. the Stables or the Market: pay the card's cost, and it goes into your discard pile.
      // (details.free: a reward that gives the card for free, so there's nothing to pay.)
      const free = choice.details.free === true;
      if (answer.skip) {
        log(game, free ? `${player.name} chose not to take a card.` : `${player.name} chose not to buy anything.`);
        stepsNext = choice.after;
        break;
      }
      const supply = game.supplies[choice.details.from];
      const cardId = answer.cardId;
      if (!supply || !(cardId in supply)) return "That card isn't for sale here.";
      if (supply[cardId] <= 0) return "There are none of those left.";
      const card = getCard(cardId);
      const price = free ? 0 : priceOf(game, choice.details.from, cardId); // the year card can change it
      if (player.coins < price) return `${card.name} costs ${price} coins.`;

      supply[cardId]--; // one fewer left in the stock
      player.discard.push(cardId); // bought cards go into your discard pile
      if (free) {
        log(game, `${player.name} took ${card.name} from the ${choice.details.from} for free.`);
      } else {
        log(game, `${player.name} bought ${card.name} for ${price} coins.`);
        spend(game, player, "coins", price); // after the log line, so a year card's bonus is written after it
      }
      afterPurchase(game, choice.details.from); // the Market deals a replacement

      // Buying counts as gaining the card, so its "When gained" effect happens next, then anything left over.
      stepsNext = [...card.whenGained.effects, ...choice.after];
      infoNext = { ...choice.info, cardId, cardName: card.name, cardText: card.whenGained.text };
      break;
    }
    case "gainFromTrash": {
      // e.g. the Midden: take a card out of the trash for free; it goes into your discard pile.
      if (answer.skip) {
        log(game, `${player.name} chose not to take anything from the trash.`);
        stepsNext = choice.after;
        break;
      }
      const position = game.trash.indexOf(answer.cardId);
      if (position === -1) return "That card isn't in the trash.";
      game.trash.splice(position, 1);
      player.discard.push(answer.cardId);
      const card = getCard(answer.cardId);
      log(game, `${player.name} took ${card.name} from the trash.`);
      // Taking it counts as gaining the card, so its "When gained" effect happens next.
      stepsNext = [...card.whenGained.effects, ...choice.after];
      infoNext = { ...choice.info, cardId: answer.cardId, cardName: card.name, cardText: card.whenGained.text };
      break;
    }
    case "moveUnits": {
      // e.g. Horse: "Move a total of 5 spaces." The player makes one move at a time, until they're done.
      const { details } = choice;
      if (!answer.skip) {
        const error = moveUnit(game, player, details, answer);
        if (error) return error;
        const canMoveAgain = Object.keys(possibleMoves(game, player, details)).length > 0;
        if (canMoveAgain) return null; // the same question stays open for the next move
      }
      const moved = Object.keys(details.spacesUsed).length > 0;
      if (!moved) log(game, `${player.name} chose not to move a unit.`);
      stepsNext = moved ? choice.after : [...details.ifNotMoved, ...choice.after];
      break;
    }
    case "collectInvestment": {
      // e.g. the Bank: take all the coins off one of your investments. You keep the investment.
      const investment = player.investments.find((inv) => inv.cardId === answer.cardId);
      if (!investment) return "You don't have that investment.";
      if (investment.coins === 0) return "There are no coins on that investment.";
      player.coins += investment.coins;
      log(game, `${player.name} took ${investment.coins} coins off their ${getCard(investment.cardId).name}.`);
      investment.coins = 0;
      stepsNext = choice.after;
      break;
    }
    default:
      throw new Error(`Unknown kind of choice "${choice.kind}"`);
  }

  // 3: the question is answered; carry on with the card's remaining steps.
  game.pendingChoice = null;
  const result = runEffects(game, player, stepsNext, infoNext);
  if (result === WAITING) return null; // another choice came up; wait for that one too

  // 4: everything is done.
  if (choice.info.whenFinished === "endTurn") finishTurn(game);
  if (choice.info.whenFinished === "askNextPlayer") askNextPlayer(game); // e.g. year card 7 (see eachPlayer.js)
  if (choice.info.whenFinished === "nextReward") nextReward(game); // a battle reward (see battles/rewards.js)
  return null;
}

/** Move one unit, if that's one of the moves the card allows now. Returns an error message, or null if it worked. */
function moveUnit(game, player, details, { unitId, space }) {
  const unit = game.units.find((u) => u.id === unitId && u.playerId === player.id);
  if (!unit) return "That's not one of your units.";
  const move = (possibleMoves(game, player, details)[unit.id] || []).find((m) => m.space === space);
  if (!move) return "That unit can't go there.";

  unit.space = move.space;
  details.spacesUsed[unit.id] = (details.spacesUsed[unit.id] || 0) + move.spaces;

  const where = describeSpace(spacesOf(boardOf(game)).get(move.space));
  const howFar = move.spaces === 0 ? "" : ` (${move.spaces} ${move.spaces === 1 ? "space" : "spaces"})`;
  const cost = move.food === 0 ? "" : `, for ${move.food} food`;
  log(game, `${player.name} moved a unit to ${where}${howFar}${cost}.`);
  spend(game, player, "food", move.food);
  return null;
}

module.exports = { answerChoice };
