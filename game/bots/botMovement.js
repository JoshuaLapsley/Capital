// How bots move their units. Unlike the rest of what they do, this has a goal:
//
//   Get one unit into each building, so the bot has more buildings it can use.
//
//   - Each unit that's out on the board heads for the nearest building the bot isn't in yet
//     (and that none of its other units are already heading for).
//   - Units already on their way go first. Then new ones leave the village,
//     but some always stay home, because units at home are what draw cards.
//   - Every move has to bring the unit closer to its goal, so a bot never wanders back and forth.

const { boardOf } = require("../board/board");
const { spacesOf } = require("../board/spaces");
const { possibleMoves } = require("../board/movement");
const { unitsOf, villageOf } = require("../board/units");

const STAY_HOME = 3; // how many units a bot keeps in its village
const WILD_COUNTS_AS = 6; // walking into the wild costs food, so a bot counts it as this many extra spaces

/** The move a bot wants to make now, as an answer to the "moveUnits" question, or null if it's done moving. */
function chooseMove(game, bot, details) {
  const moves = possibleMoves(game, bot, details);
  const units = unitsToSend(game, bot);

  // "Move a unit to the Barracks" (Trumpet) and the like: there's only one place to go, so send any spare unit.
  if (details.how === "send") {
    const unit = units.find((u) => moves[u.id]);
    return unit ? { unitId: unit.id, space: moves[unit.id][0].space } : null;
  }

  const goals = emptyBuildings(game, bot);
  for (const unit of units) {
    const goal = nearest(game, unit, goals);
    if (!goal) return null;
    goals.splice(goals.indexOf(goal), 1); // its other units will head somewhere else

    const distance = distancesTo(game, goal);
    const best = (moves[unit.id] ?? []).reduce((a, b) => (far(distance, b.space) < far(distance, a?.space) ? b : a), null);
    if (best && far(distance, best.space) < far(distance, unit.space)) return { unitId: unit.id, space: best.space };
  }
  return null;
}

/** The units a bot is willing to move, in order: ones already on their way, then spare ones at home, then doubles in buildings. */
function unitsToSend(game, bot) {
  const units = unitsOf(game, bot);
  const atHome = units.filter((u) => u.space === villageOf(game, bot));
  const inBuildings = units.filter((u) => u.space.startsWith("building:"));
  const onTheirWay = units.filter((u) => !atHome.includes(u) && !inBuildings.includes(u));
  const doubles = inBuildings.filter((u, i) => inBuildings.findIndex((other) => other.space === u.space) !== i);
  return [...onTheirWay, ...atHome.slice(STAY_HOME), ...doubles];
}

/** The buildings the bot has no units in, as space ids. */
function emptyBuildings(game, bot) {
  const occupied = new Set(unitsOf(game, bot).map((u) => u.space));
  return [...spacesOf(boardOf(game)).values()].filter((s) => s.building && !occupied.has(s.id)).map((s) => s.id);
}

/** Which of these goals is closest to the unit (null if it can't get to any of them). */
function nearest(game, unit, goals) {
  const howFar = (goal) => far(distancesTo(game, goal), unit.space);
  const closest = goals.reduce((a, b) => (a === null || howFar(b) < howFar(a) ? b : a), null);
  return closest && howFar(closest) < Infinity ? closest : null;
}

function far(distances, space) {
  return distances.get(space) ?? Infinity;
}

/**
 * How far every space is from a goal: space id -> distance. Worked out by walking outwards from the goal,
 * looking at the closest spaces first. (Remembered, because the board doesn't change during a game.)
 */
const remembered = new WeakMap(); // board -> goal -> distances
function distancesTo(game, goal) {
  const board = boardOf(game);
  if (!remembered.has(board)) remembered.set(board, new Map());
  const forBoard = remembered.get(board);
  if (!forBoard.has(goal)) forBoard.set(goal, walkOutwards(spacesOf(board), goal));
  return forBoard.get(goal);
}

function walkOutwards(spaces, goal) {
  const distances = new Map();
  const toVisit = [[goal]]; // toVisit[distance] = the spaces that far away
  for (let distance = 0; distance < toVisit.length; distance++) {
    for (const id of toVisit[distance] ?? []) {
      if (distances.has(id)) continue;
      distances.set(id, distance);
      const here = spaces.get(id);
      if (here.village) continue; // units can start in a village, but not walk through one
      for (const beforeId of here.next) {
        const before = spaces.get(beforeId);
        if (before.terrain === "water") continue;
        const goesIntoWild = here.terrain === "wild" && before.terrain !== "wild";
        (toVisit[distance + 1 + (goesIntoWild ? WILD_COUNTS_AS : 0)] ??= []).push(beforeId);
      }
    }
  }
  return distances;
}

module.exports = { chooseMove };
