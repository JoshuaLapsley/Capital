// Undo: a list of earlier copies of the game.
//
// Before every game action (playing a card, using a building, passing, picking, choosing...),
// the server saves a full copy of the game here. Undo takes the most recent copy back out,
// so the game goes back exactly to how it was before that action. Press it again to go back further.
//
// Joining, leaving and "New game" aren't saved, and "New game" clears the history.

const MOST_SAVED = 200; // the oldest copies are dropped after this many, so memory doesn't grow forever

function createHistory() {
  return [];
}

/** Save a copy of the game as it is now. */
function remember(history, game) {
  history.push(structuredClone(game)); // a deep copy, so later changes to the game don't change it
  if (history.length > MOST_SAVED) history.shift();
}

/** The game as it was before the last action, or null if there's nothing to undo. */
function takeBack(history) {
  return history.pop() ?? null;
}

module.exports = { createHistory, remember, takeBack };
