// Who places where in a battle, by strength. (Rewards for each place aren't built yet.)
//
// There are three kinds of battle, set by the year card's "battle":
//
//   "free for all"  (Melee)  Everyone against everyone. Highest strength is 1st.
//                            Ties are settled "Dune style": everyone tied takes the LOWEST place they share.
//                            e.g. strengths 10, 5, 5, 3  ->  places 1st, 3rd, 3rd, 4th
//
//   "duel"          (Duel)   Two pairs, from the year card's matchups, e.g. [[1, 2], [3, 4]].
//                            The numbers are seats: 1 is the first player to join, 2 the second, and so on.
//                            In each pair the stronger player is 1st and the other is 2nd.
//                            A tie: neither is placed (null), so nobody in that duel gets a reward.
//
//   "peaceful"      (Accord) No conflict, so nobody is placed.
//
// Placements are written as { playerId: place }, e.g. { a: 1, b: 3, c: 3, d: 4 }.
// A place of null means "not placed": no reward.

/**
 * Tie breakers: NOT DECIDED YET.
 *
 * Given players who are tied on strength, return them split into groups, best first.
 * Players left in the same group are still tied.
 *   e.g. [[cat], [bob]]   Cat wins the tie, Bob is next
 *        [[bob, cat]]     still tied
 *
 * For now nobody is split: they all stay tied. When there are tie breaker rules
 * (e.g. most power, or the year card's own rule), they go here, and both kinds of battle use them.
 */
function breakTies(game, tiedPlayers) {
  return [tiedPlayers];
}

/** Free for all: everyone placed by strength, highest first; ties take the lowest place they share. */
function placeFreeForAll(game, players) {
  const placements = {};
  let placedSoFar = 0;
  for (const sameStrength of groupByStrength(players)) {
    for (const stillTied of breakTies(game, sameStrength)) {
      placedSoFar += stillTied.length;
      for (const player of stillTied) placements[player.id] = placedSoFar; // the lowest place in the group
    }
  }
  return placements;
}

/** Duels: in each pair of seats, the stronger player is 1st and the other is 2nd. A tie: both null. */
function placeDuels(game, matchups) {
  const placements = {};
  for (const [seatA, seatB] of matchups) {
    const pair = [game.players[seatA - 1], game.players[seatB - 1]];
    const [first, second] = duelOrder(game, pair);
    placements[pair[0].id] = null;
    placements[pair[1].id] = null;
    if (first) {
      placements[first.id] = 1;
      placements[second.id] = 2;
    }
  }
  return placements;
}

/** The winner and loser of one duel, or [] if it's a tie that the tie breakers don't settle. */
function duelOrder(game, [a, b]) {
  if (a.strength > b.strength) return [a, b];
  if (b.strength > a.strength) return [b, a];
  const groups = breakTies(game, [a, b]);
  if (groups.length === 2) return [groups[0][0], groups[1][0]];
  return []; // still tied
}

/** Players grouped by strength, strongest first. e.g. 10, 5, 5, 3 -> [[10], [5, 5], [3]] */
function groupByStrength(players) {
  const strongestFirst = [...players].sort((a, b) => b.strength - a.strength);
  const groups = [];
  for (const player of strongestFirst) {
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup[0].strength === player.strength) lastGroup.push(player);
    else groups.push([player]);
  }
  return groups;
}

module.exports = { placeFreeForAll, placeDuels, breakTies };
