// The Classic board: a 48 x 48 grid of tiles, drawn as text, one character per tile.
// (More boards can be made in the board editor; they're saved on the server, see board/savedBoards.js.
// They use the same characters.)
//
// It's the board from Boards/board6.png (a 30 x 30 grid of tiles) in the middle, plus a road out of
// each side: where the picture has a black "Player Road" tile, the road carries on for 7 more tiles,
// to that player's 2 x 2 village. (Player 1 is at the top, 2 at the bottom, 3 on the right, 4 on the left.)
//
// Tiles are counted from the top left: x goes across (0 to 47), y goes down (0 to 47).
// To change the Classic board, change the map below; game/board/board.js turns it into tiles.
//
// What each character means:
//   .        wild (grass)
//   ~        water
//   =        road
//   1 2 3 4  a player's village (by seat: 1 is the first player to join)
//   (space)  not part of the board
//   a letter a building (see BUILDINGS below); each building is a 4 x 4 block of its letter

const MAP = [
  "                       11                       ",
  "                       11                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "         ..............==..~~~~~~~~~~~~         ",
  "         ..............==..~~~~~DDDD~~~         ",
  "         ..............=========DDDD~~~         ",
  "         ..............=========DDDD~~~         ",
  "         ~~KKKK........==...~~..DDDD~~~         ",
  "         ~~KKKK==========.~~~~~..===~~~         ",
  "         ~~KKKK==========..~~~~~..==~~~         ",
  "         ~~KKKK........==.~~~~~~.SSSS~~         ",
  "         ~~~~....MMMM..==.~~~~~~.SSSS~~         ",
  "         ..~~~~..MMMM..==.~~~~~~.SSSS~~         ",
  "         ..~~~~..MMMM..==.~~~~~~.SSSS~~         ",
  "         ........MMMM..==..~~~~~~.==~~~         ",
  "         .........==...==...~~~~..==...         ",
  "         .........==..CCCC........==...         ",
  "44====================CCCC====================33",
  "44====================CCCC====================33",
  "         .....==......CCCC.......==....         ",
  "         .....==.......==........==~~..         ",
  "         ....BBBB......==..YYYY..==~~..         ",
  "         ....BBBB==========YYYY..==~~..         ",
  "         ....BBBB==========YYYY..==.~~.         ",
  "         ....BBBB......==..YYYY..==..~~         ",
  "         ..=====.......==.......RRRR..~         ",
  "         ..=====.......==.......RRRR..~         ",
  "         .HHHH.........==.......RRRR.~~         ",
  "         .HHHH.....~~~.==.......RRRR.~~         ",
  "         .HHHH.....~~~.==...........~~~         ",
  "         .HHHH...~~~~~~==...........~~~         ",
  "         ........~~~~~.==...........~~~         ",
  "         .........~~~..==...........~~~         ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       ==                       ",
  "                       22                       ",
  "                       22                       ",
];

/**
 * The buildings on the board, by their letter in the map.
 *   id     the building's id in game/buildings/buildings.js (School and the Barracks aren't built there yet)
 *   color  its colour on the board (from the picture)
 */
const BUILDINGS = {
  D: { id: "midden", name: "Midden", color: "#ff0000" },
  S: { id: "stables", name: "Stables", color: "#e71399" },
  M: { id: "market", name: "Market", color: "#1d26aa" },
  K: { id: "blackSmith", name: "Blacksmith", color: "#8b2a92" },
  C: { id: "city_center", name: "City Center", color: "#6b3a1f" },
  B: { id: "bank", name: "Bank", color: "#e17209" },
  Y: { id: "bakery", name: "Bakery", color: "#c0a89b" },
  H: { id: "school", name: "School", color: "#725397" },
  R: { id: "barracks", name: "Barracks", color: "#41073f" },
};

module.exports = { MAP, BUILDINGS };
