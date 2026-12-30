// Units: the pieces players move around the board.
//
// All units are in one list, game.units:
//   { id, playerId, kind, space }
//     kind    what sort of unit it is. Everyone only has "citizen" for now.
//             (Later the School will upgrade units: give them another kind here.)
//     space   where it is, e.g. "24,31", "building:market" or "village:1" (see spaces.js)
//
// How many units fit in a space:
//   a tile       1
//   a building   as many as it has tiles (16), counting everyone's units
//   a village    any number, but only its owner's units

const settings = require("../core/settings");
const { buildingSpace, villageSpace } = require("./spaces");

/** Give a player a new unit in a space. */
function addUnit(game, player, space, kind = "citizen") {
  const unit = { id: `unit-${game.units.length + 1}`, playerId: player.id, kind, space };
  game.units.push(unit);
  return unit;
}

/** The start of the game: 5 units in each player's village, and 1 in the City Center. */
function placeStartingUnits(game) {
  for (const player of game.players) {
    for (let i = 0; i < settings.startingUnitsInVillage; i++) addUnit(game, player, villageOf(game, player));
    for (let i = 0; i < settings.startingUnitsInCityCenter; i++) addUnit(game, player, buildingSpace("city_center"));
  }
}

/** The space of a player's own village. Player 1 has village 1, and so on. */
function villageOf(game, player) {
  return villageSpace(game.players.indexOf(player) + 1);
}

function unitsOf(game, player) {
  return game.units.filter((unit) => unit.playerId === player.id);
}

/** How many of a player's units are in a space. */
function countUnitsIn(game, player, space) {
  return unitsOf(game, player).filter((unit) => unit.space === space).length;
}

function hasUnitInBuilding(game, player, buildingId) {
  return countUnitsIn(game, player, buildingSpace(buildingId)) > 0;
}

/** A player's units that are inside buildings (any building). */
function unitsInsideBuildings(game, player) {
  return unitsOf(game, player).filter((unit) => unit.space.startsWith("building:"));
}

/** Is there room for one more unit in this space? */
function hasRoom(game, space) {
  if (space.village) return true;
  return game.units.filter((unit) => unit.space === space.id).length < space.size;
}

module.exports = {
  addUnit,
  placeStartingUnits,
  villageOf,
  unitsOf,
  countUnitsIn,
  hasUnitInBuilding,
  unitsInsideBuildings,
  hasRoom,
};
