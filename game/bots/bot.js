// Bots: simple computer players, for play testing.
//
// A bot does random things it's allowed to do. It isn't trying to win.
//   In the draft:      picks a random card
//   On its turn:       plays a random action card or uses a random building; passes when it can't do either
//   In the battle:     plays all its battle cards, then says it's done
//   Asked a question:  gives a random answer
//   Moving units:      the one thing it does with a goal, see botMovement.js
//
// Bots use the same functions as real players, so they can't do anything a player couldn't.
// The server calls playBotStep() about once a second while it's a bot's go (see server.js).

const { addPlayer } = require("../core/state");
const { getCard } = require("../cards/decks");
const { cardsYouCanBuy } = require("../cards/effects");
const { answerChoice } = require("../cards/choices");
const { draftPick } = require("../flow/draft");
const { playCard, useBuilding, pass } = require("../flow/turns");
const { playBattleCard, doneBattling } = require("../battles/battle");
const buildings = require("../buildings/buildings");
const { chooseMove } = require("./botMovement");

const NAMES = ["Bot Ada", "Bot Ben", "Bot Cleo", "Bot Dex"];

/** Put a bot in an empty seat. Returns an error message, or null if it worked. */
function addBot(game, id) {
  const name = NAMES.find((n) => !game.players.some((p) => p.name === n)) ?? "Bot";
  return addPlayer(game, id, name, { isBot: true });
}

/** Take a bot out of its seat, before the game starts. Returns an error message, or null if it worked. */
function removeBot(game, id) {
  if (game.phase !== "lobby") return "You can only remove a bot before the game starts.";
  if (!game.players.some((p) => p.id === id && p.isBot)) return "That's not a bot.";
  game.players = game.players.filter((p) => p.id !== id);
  return null;
}

/** The bot the game is waiting for, or null if it's waiting for a real player (or nobody). */
function botToPlay(game) {
  if (!["draft", "playing", "battle"].includes(game.phase)) return null;
  const waitingFor = game.pendingChoice ? game.players.find((p) => p.id === game.pendingChoice.playerId) : game.players[game.turn];
  return waitingFor.isBot ? waitingFor : null;
}

/** The bot whose go it is does one thing. Does nothing if it isn't a bot's go. */
function playBotStep(game) {
  const bot = botToPlay(game);
  if (!bot) return;
  for (const tryIt of thingsToTry(game, bot)) {
    const error = tryIt();
    if (!error) return; // it worked (when something is refused, nothing has changed, so try the next)
  }
  throw new Error(`${bot.name} has nothing it can do (${game.phase}, ${game.pendingChoice?.kind ?? "no question"}).`);
}

/** What the bot could do now, in the order it will try them. */
function thingsToTry(game, bot) {
  if (game.pendingChoice) return answersToTry(game, bot).map((answer) => () => answerChoice(game, bot.id, answer));
  if (game.phase === "draft") return shuffled(game.draft.pool).map((cardId) => () => draftPick(game, bot.id, game.draft.pool.indexOf(cardId)));
  if (game.phase === "battle") {
    const battleCards = positionsInHand(bot, "battle").map((i) => () => playBattleCard(game, bot.id, i));
    return [...shuffled(battleCards), () => doneBattling(game, bot.id)];
  }

  const actionCards = positionsInHand(bot, "action").map((i) => () => playCard(game, bot.id, i));
  const buildingActions = buildings.flatMap((b) => b.actions.map((action) => () => useBuilding(game, bot.id, b.id, action.id)));
  return [...shuffled([...actionCards, ...buildingActions]), () => pass(game, bot.id)];
}

/** Answers to the question the bot is being asked, in the order it will try them. (See choices.js for each kind.) */
function answersToTry(game, bot) {
  const { kind, details } = game.pendingChoice;
  const no = { skip: true };
  switch (kind) {
    case "trashFromHand":
      return shuffled([{ handIndex: randomBelow(bot.hand.length) }, no]);
    case "yesNo":
      return shuffled([{ yes: true }, no]);
    case "exchange":
      return [{ amount: details.min + randomBelow(details.max - details.min + 1) }];
    case "buyCard": {
      const stock = game.supplies[details.from];
      const cards = details.free ? Object.keys(stock).filter((id) => stock[id] > 0) : cardsYouCanBuy(game, bot, details.from);
      return [...shuffled(cards).map((cardId) => ({ cardId })), no];
    }
    case "gainFromTrash":
      return [...shuffled(game.trash).map((cardId) => ({ cardId })), no];
    case "collectInvestment":
      return shuffled(bot.investments).map((investment) => ({ cardId: investment.cardId }));
    case "moveUnits":
      return [chooseMove(game, bot, details) ?? no, no];
    default:
      throw new Error(`Bots don't know how to answer "${kind}". Add it to answersToTry in bot.js.`);
  }
}

/** Where the cards of one type are in the bot's hand. */
function positionsInHand(bot, type) {
  return bot.hand.map((_, i) => i).filter((i) => getCard(bot.hand[i]).type === type);
}

function randomBelow(n) {
  return Math.floor(Math.random() * n);
}

/** A copy of a list, in a random order. */
function shuffled(list) {
  return list.map((item) => ({ item, sortBy: Math.random() })).sort((a, b) => a.sortBy - b.sortBy).map(({ item }) => item);
}

module.exports = { addBot, removeBot, botToPlay, playBotStep };
