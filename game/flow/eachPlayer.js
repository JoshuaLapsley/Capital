// "Each player, in turn order, ..." at the start of a year.
//
// Some year cards ask every player to do something that needs a choice, e.g.
//   year card 7:  "you may trash a card from hand"
//   year card 13: "each person may buy a card from the Market"
//
// The game can only wait for one choice at a time, so players are asked one after another:
// the first player this year chooses, then the next, and so on around the table.
// Nobody can take a turn until everyone has answered (a pending choice blocks everything else).
//
// While this is going on, game.eachPlayer = {
//   playersLeft   the ids of the players still to be asked, in order
//   steps         what each player does, written like a card's effects, e.g. [{ type: "trashFromHand" }]
// }

const { runEffects, WAITING } = require("../cards/effects");

/** Every player, starting with this year's first player, does `steps`, one player at a time. */
function eachPlayerInTurn(game, steps) {
  const playersLeft = [];
  for (let i = 0; i < game.players.length; i++) {
    const position = (game.firstPlayer + i) % game.players.length;
    playersLeft.push(game.players[position].id);
  }
  game.eachPlayer = { playersLeft, steps };
  askNextPlayer(game);
}

/**
 * Give the next player in line their steps.
 * If they have to choose something, stop and wait: choices.js calls this again once they've answered.
 * If not (e.g. they have no cards to trash), carry straight on to the player after them.
 */
function askNextPlayer(game) {
  while (game.eachPlayer.playersLeft.length > 0) {
    const playerId = game.eachPlayer.playersLeft.shift();
    const player = game.players.find((p) => p.id === playerId);
    const result = runEffects(game, player, game.eachPlayer.steps, { whenFinished: "askNextPlayer" });
    if (result === WAITING) return;
  }
  game.eachPlayer = null; // everyone is done; the year carries on as normal
}

module.exports = { eachPlayerInTurn, askNextPlayer };
