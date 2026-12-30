// The flow of the game: starting it, turns, and the actions a player can take.
//
// Every action function returns an error message if the action isn't allowed, or null if it worked.
// The server will call these when a player clicks something.

const settings = require("../core/settings");
const { log, waitingForChoice } = require("../core/state");
const { getCard, buildDeck, buildSupply, shuffle } = require("../cards/decks");
const { runEffects, cardsYouCanBuy, WAITING } = require("../cards/effects");
const { startDraft, dealRandomCards } = require("./draft");
const buildings = require("../buildings/buildings");
const { buildYearCardDeck } = require("../yearCards/yearCards");
const { runYearHook } = require("../yearCards/conditions");
const { actionStepsThisYear } = require("../buildings/prices");
const { startBattle } = require("../battles/battle");
const { CLASSIC } = require("../board/board");
const { missingBuildings } = require("../board/validate");
const { hasUnitInBuilding } = require("../board/units");

// ---------- Starting the game ----------

/**
 * Start the game. Normally the opening draft comes first.
 * With { randomCards: true }, each player gets 4 random Year 0-4 cards instead, and year 1 starts straight away.
 * With { yearCards: false }, no year cards are flipped, so every year has the normal rules.
 * With { board: { name, map } }, the game is played on that board (otherwise the Classic board).
 */
function startGame(game, { randomCards = false, yearCards = true, board = CLASSIC } = {}) {
  if (game.phase !== "lobby") return "The game has already started.";
  if (game.players.length !== settings.players) return `The game needs exactly ${settings.players} players.`;

  const missing = missingBuildings(board.map); // (a board saved before a rule changed might not be valid any more)
  if (missing.length > 0) return `That board is missing: ${missing.join(", ")}. Add them in the board editor.`;

  game.board = { name: board.name, map: board.map };

  // Shuffle the shared year decks.
  for (const deckName of Object.keys(game.yearDecks)) {
    game.yearDecks[deckName] = shuffle(buildDeck(deckName));
  }

  // Shuffle the year cards. One is flipped at the start of each year (see yearCards/yearCards.js).
  game.yearCardDeck = yearCards ? buildYearCardDeck() : null;

  // Fill the Stables (5 of each horse) and the Bank (4 of each investment).
  // The Market is dealt when year 1 begins (see market.js).
  game.supplies = { stables: buildSupply("stables"), bank: buildSupply("bank"), market: {} };

  // Everyone gets their own shuffled starting deck.
  for (const player of game.players) {
    player.deck = shuffle(buildDeck("starting"));
  }

  log(game, "The game has started.");

  // The opening draft comes first (or random cards instead). Year 1 begins when it's over (see draft.js).
  if (randomCards) dealRandomCards(game);
  else startDraft(game);
  return null;
}

// ---------- Turns ----------

function isTheirTurn(game, playerId) {
  return game.phase === "playing" && game.players[game.turn].id === playerId;
}

/** Move to the next player who hasn't passed. If everyone has passed, the year's battle begins. */
function nextTurn(game) {
  if (game.phase !== "playing") return; // e.g. someone just won
  for (let step = 1; step <= game.players.length; step++) {
    const next = (game.turn + step) % game.players.length;
    if (!game.players[next].passed) {
      game.turn = next;
      return;
    }
  }
  startBattle(game);
}

// ---------- Actions a player can take on their turn ----------

/** Play the card at position `handIndex` in your hand. */
function playCard(game, playerId, handIndex) {
  if (waitingForChoice(game)) return waitingForChoice(game);
  if (!isTheirTurn(game, playerId)) return "It's not your turn.";
  const player = game.players[game.turn];
  const cardId = player.hand[handIndex];
  if (cardId === undefined) return "You don't have that card.";
  const card = getCard(cardId);
  if (card.type !== "action") return "Only action cards can be played on your turn.";

  // Move the card from your hand into play, then do what it says.
  player.hand.splice(handIndex, 1);
  player.inPlay.push(cardId);
  log(game, `${player.name} played ${card.name}: ${card.whenPlayed.text}`);
  runYearHook(game, "whenPlayingActionCard", player, cardId);
  const yearCardSteps = runYearHook(game, "stepsBeforeActionCard") ?? []; // e.g. year card 22: you may first move a unit
  const result = runEffects(game, player, [...yearCardSteps, ...card.whenPlayed.effects], {
    cardId,
    cardName: card.name,
    cardText: card.whenPlayed.text,
    whenFinished: "endTurn",
  });

  // If the card asked the player to choose something, the turn stays open until they do.
  // choices.js finishes the turn once they've chosen.
  if (result === WAITING) return null;

  finishTurn(game);
  return null;
}

/** After an action is completely done: check whether someone won, then move to the next player. */
function finishTurn(game) {
  checkForWinner(game);
  nextTurn(game);
}

/** Pass: you're done for the rest of this year. */
function pass(game, playerId) {
  if (waitingForChoice(game)) return waitingForChoice(game);
  if (!isTheirTurn(game, playerId)) return "It's not your turn.";
  const player = game.players[game.turn];
  player.passed = true;
  log(game, `${player.name} passed.`);
  nextTurn(game);
  return null;
}

/**
 * Take an action at a building, e.g. useBuilding(game, "a", "city_center", "power").
 * You need one of your units inside the building. (The unit stays there afterwards.)
 * Each building can only be used a limited number of times per year (see buildings.js).
 */
function useBuilding(game, playerId, buildingId, actionId) {
  if (waitingForChoice(game)) return waitingForChoice(game);
  if (!isTheirTurn(game, playerId)) return "It's not your turn.";
  const player = game.players[game.turn];

  const building = buildings.find((b) => b.id === buildingId);
  if (!building) return "There's no such building.";
  const action = building.actions.find((a) => a.id === actionId);
  if (!action) return `${building.name} doesn't have that action.`;
  if (!hasUnitInBuilding(game, player, building.id)) return `You need a unit inside the ${building.name} to use it.`;
  if (game.buildingActionsLeft[building.id] <= 0) return `${building.name} has no actions left this year.`;
  const yearCardSaysNo = runYearHook(game, "whyYouCantUseBuilding", player, building.id, action.id);
  if (yearCardSaysNo) return yearCardSaysNo;
  const steps = actionStepsThisYear(game, building.id, action); // the year card can change what it costs
  const reason = whyYouCant(game, player, steps);
  if (reason) return reason;

  // Use up one of the building's actions for this year, then do what the action says.
  game.buildingActionsLeft[building.id]--;
  log(game, `${player.name} used ${building.name}: ${action.label.replace(/\.$/, "")}.`); // (labels may already end with a full stop)
  runYearHook(game, "whenUsingBuilding", player, building.id, action.id);
  const result = runEffects(game, player, steps, { whenFinished: "endTurn" });

  if (result === WAITING) return null; // a choice came up; choices.js finishes the turn
  finishTurn(game);
  return null;
}

/**
 * Can the player do these effects right now? Returns the reason they can't, or null if they can.
 * (Checked before anything happens, so a refused action changes nothing and uses up nothing.)
 *   "pay" steps: do they have enough?
 *   "exchange" steps (like the Bakery): they need at least 1 of what they give.
 *   "buyCard" steps (like the Stables): is there a card in stock they can afford?
 *   "gainFromTrash" steps (like the Midden): is there anything in the trash?
 *   "gainInvestment" steps (the Bank): only one of each investment, and the Bank must have one left.
 *   "collectInvestment" steps (the Bank): one of their investments must have coins on it.
 */
function whyYouCant(game, player, effects) {
  const cost = {};
  for (const effect of effects) {
    if (effect.type === "pay") cost[effect.resource] = (cost[effect.resource] || 0) + effect.amount;
    if (effect.type === "exchange") cost[effect.give] = (cost[effect.give] || 0) + 1;
    if (effect.type === "buyCard" && cardsYouCanBuy(game, player, effect.from).length === 0) {
      return "You can't afford that.";
    }
    if (effect.type === "gainFromTrash" && game.trash.length === 0) return "The trash is empty.";
    if (effect.type === "gainInvestment") {
      const name = getCard(effect.card).name;
      if (player.investments.some((inv) => inv.cardId === effect.card)) return `You already have a ${name}.`;
      if (!(game.supplies.bank[effect.card] > 0)) return `The Bank has no ${name}s left.`;
    }
    if (effect.type === "collectInvestment" && !player.investments.some((inv) => inv.coins > 0)) {
      return "None of your investments have coins on them.";
    }
  }
  const affordable = Object.entries(cost).every(([resource, amount]) => player[resource] >= amount);
  return affordable ? null : "You can't afford that.";
}

// ---------- Winning ----------

function checkForWinner(game) {
  const winner = game.players.find((p) => p.power >= settings.powerToWin);
  if (winner) {
    game.phase = "finished";
    game.winner = winner.id;
    log(game, `${winner.name} reached ${settings.powerToWin} power and wins!`);
  }
}

module.exports = { startGame, playCard, useBuilding, pass, isTheirTurn, finishTurn, waitingForChoice };
