// The battle at the end of each year.
//
// When everyone has passed, the battle begins (game.phase = "battle"):
//   1. Starting with this year's first player, each player in turn plays as many battle cards
//      as they like from their hand, then says they're done. Battle cards add to their strength.
//   2. Once everyone is done, players are placed by strength, according to the year card's kind of
//      battle: a Duel, a Melee (free for all), or an Accord (no conflict). See placements.js.
//      Without year cards, every battle is a free for all.
//   3. Each placed player gets their reward (see rewards.js).
//   4. Then the year ends (see years.js), and everyone's strength goes back to 0.
//
// The result is kept in game.lastConflict, for the screen ("Conflict results" popup) and the rewards:
//   { year, yearCard, type, placements, strengths, rewards }
//     yearCard     the year card's number (null without year cards)
//     placements   player id -> place (null = not placed, in a tied duel)
//     strengths    player id -> their strength in the battle
//     rewards      what each player got (filled in by rewards.js)
//
// Every action function returns an error message if the action isn't allowed, or null if it worked.

const { log, waitingForChoice } = require("../core/state");
const { getCard } = require("../cards/decks");
const { runEffects } = require("../cards/effects");
const { currentYearCard } = require("../yearCards/yearCards");
const { placeFreeForAll, placeDuels } = require("./placements");
const { giveRewards } = require("./rewards");
const { runYearHook } = require("../yearCards/conditions");

/** Everyone has passed: the battle begins with this year's first player. */
function startBattle(game) {
  game.phase = "battle";
  game.turn = game.firstPlayer;
  for (const player of game.players) player.doneBattling = false;
  log(game, `Everyone has passed. The battle begins: ${game.players[game.turn].name} plays battle cards first.`);
}

function isTheirBattleTurn(game, playerId) {
  return game.phase === "battle" && game.players[game.turn].id === playerId;
}

/** Play the battle card at position `handIndex` in your hand. You can play as many as you like. */
function playBattleCard(game, playerId, handIndex) {
  if (waitingForChoice(game)) return waitingForChoice(game);
  if (!isTheirBattleTurn(game, playerId)) return "It's not your turn to play battle cards.";
  const player = game.players[game.turn];
  const cardId = player.hand[handIndex];
  if (cardId === undefined) return "You don't have that card.";
  const card = getCard(cardId);
  if (card.type !== "battle") return "Only battle cards can be played in the battle.";

  // Move the card from your hand into play, then do what it says. It stays your turn afterwards.
  player.hand.splice(handIndex, 1);
  player.inPlay.push(cardId);
  log(game, `${player.name} played ${card.name}: ${card.whenPlayed.text}`);
  const yearCardSteps = runYearHook(game, "stepsBeforeBattleCard") ?? []; // e.g. year card 23: you may first move a unit
  runEffects(game, player, [...yearCardSteps, ...card.whenPlayed.effects], {
    cardId,
    cardName: card.name,
    cardText: card.whenPlayed.text,
    whenFinished: "keepBattling",
  });
  return null;
}

/** You're done playing battle cards. The next player goes; after the last one, the battle is settled. */
function doneBattling(game, playerId) {
  if (waitingForChoice(game)) return waitingForChoice(game);
  if (!isTheirBattleTurn(game, playerId)) return "It's not your turn to play battle cards.";
  const player = game.players[game.turn];
  player.doneBattling = true;
  log(game, `${player.name} is done, with ${player.strength} strength.`);

  const next = nextPlayerStillBattling(game);
  if (next !== null) {
    game.turn = next;
    return null;
  }
  settleBattle(game);
  giveRewards(game); // then the year ends (once any reward that asks a question has been answered)
  return null;
}

/** The position of the next player (in turn order) who isn't done yet, or null if everyone is. */
function nextPlayerStillBattling(game) {
  for (let step = 1; step <= game.players.length; step++) {
    const position = (game.turn + step) % game.players.length;
    if (!game.players[position].doneBattling) return position;
  }
  return null;
}

/** Everyone is done: place the players by strength, and write the result in the log. */
function settleBattle(game) {
  const yearCard = currentYearCard(game);
  const type = yearCard ? yearCard.battle : "free for all"; // without year cards, it's always a free for all

  let placements = {};
  if (type === "free for all") placements = placeFreeForAll(game, game.players);
  if (type === "duel") placements = placeDuels(game, yearCard.matchups);
  // "peaceful" (an Accord): no conflict, so nobody is placed.

  const strengths = Object.fromEntries(game.players.map((p) => [p.id, p.strength]));
  game.lastConflict = { year: game.year, yearCard: yearCard ? yearCard.number : null, type, placements, strengths, rewards: [] };
  logResult(game, type, placements, yearCard);
}

function logResult(game, type, placements, yearCard) {
  const strength = (player) => `${player.name} (${player.strength})`;

  if (type === "peaceful") {
    log(game, "This year is an Accord: there's no conflict.");
  } else if (type === "free for all") {
    const byPlace = [...game.players].sort((a, b) => placements[a.id] - placements[b.id]);
    log(game, `Battle result: ${byPlace.map((p) => `${ordinal(placements[p.id])} ${strength(p)}`).join(", ")}.`);
  } else if (type === "duel") {
    for (const [seatA, seatB] of yearCard.matchups) {
      const a = game.players[seatA - 1];
      const b = game.players[seatB - 1];
      if (placements[a.id] === null) {
        log(game, `Duel: ${strength(a)} and ${strength(b)} tie, so neither of them is placed.`);
      } else {
        const [winner, loser] = placements[a.id] === 1 ? [a, b] : [b, a];
        log(game, `Duel: ${strength(winner)} beats ${strength(loser)}.`);
      }
    }
  }
}

/** 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th" */
function ordinal(place) {
  return { 1: "1st", 2: "2nd", 3: "3rd" }[place] ?? `${place}th`;
}

module.exports = { startBattle, playBattleCard, doneBattling };
