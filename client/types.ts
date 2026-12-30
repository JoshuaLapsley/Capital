// The shapes of the data the server sends. These match game/core/view.js and game/data/cards.js.

export interface Card {
  id: string;
  name: string;
  deck: string;
  type: "action" | "battle";
  cost: number | null;
  copies: number;
  whenGained: { text: string };
  whenPlayed: { text: string };
  image: string; // e.g. "Cards/0-4/Buggy.png"
}

/** A year card (from game/data/yearCards.js). One is face up each year, and its special condition changes the rules. */
export interface YearCard {
  number: number;
  type: string; // "Duel", "Melee" or "Accord"
  specialConditions: string; // the rule for this year, as written on the card
  image: string; // e.g. "Cards/YearCards/year-card-7.png"
}

/** One tile on the board (from game/board/board.js). x goes across from the left, y down from the top. */
export interface BoardTile {
  x: number;
  y: number;
  terrain: "wild" | "water" | "road" | "wall" | "gate" | "building" | "village" | "empty"; // "empty": not part of the board (only shown in the editor)
  building: string | null; // a building tile: the building's id, e.g. "city_center"
  village: number | null; // a village tile: whose village, by seat (1 to 4)
}

/**
 * A board, as the server sends it: its map (one string per row, one character per tile; see
 * game/data/board.js) and which building each letter stands for. client/board/layout.ts makes the tiles.
 */
export interface BoardMap {
  name: string;
  map: string[];
  legend: Record<string, { id: string; name: string; color: string }>; // letter -> building
}

/** A saved board, in the list of boards to choose from (GET /api/boards). */
export interface BoardSummary {
  id: string;
  name: string;
  width: number;
  height: number;
}

/** A building on the board, and the tiles it covers (its top-left tile, and its size in tiles). */
export interface BoardBuilding {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A player's village on the board, by seat (1 is the first player to join). */
export interface BoardVillage {
  seat: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A board worked out into tiles (see client/board/layout.ts). */
export interface BoardLayout {
  width: number;
  height: number;
  tiles: BoardTile[];
  buildings: BoardBuilding[];
  villages: BoardVillage[];
}

/** A unit on the board (from game/board/units.js). */
export interface Unit {
  id: string;
  playerId: string;
  kind: string; // "citizen" for now; upgraded units will have other kinds
  space: string; // where it is: "24,31" (a tile), "building:market" or "village:1"
}

/** A building and the actions you can take there (from game/buildings/buildings.js). */
export interface Building {
  id: string;
  name: string;
  actions: BuildingAction[]; // empty = not built yet
  sells?: string; // the stock of cards for sale here, e.g. "stables"
  showsTrash?: boolean; // a "View trash" button on the building (the Midden)
}

export interface BuildingAction {
  id: string;
  label: string; // e.g. "Pay 10 coins for 1 power"
  effects: { type: string; resource?: string; amount?: number; from?: string; card?: string }[];
}

export interface PlayerView {
  id: string;
  name: string;
  isBot: boolean; // a computer player
  coins: number;
  food: number;
  power: number;
  strength: number; // from battle cards played this year; back to 0 at the end of the year
  hand: string[] | null; // your own hand; null for other players
  handSize: number;
  deckSize: number;
  discard: string[];
  inPlay: string[];
  setAside: string[];
  drafted: string[];
  investments: Investment[]; // bought at the Bank; in front of the player for the rest of the game
  passed: boolean;
  doneBattling: boolean; // finished playing battle cards in this year's battle
}

/**
 * How a battle ended. placements: player id -> place (1 = 1st), or null for "not placed" (a tied duel).
 * An Accord ("peaceful") places nobody, so its placements are empty.
 */
export interface Conflict {
  year: number;
  yearCard: number | null; // the year card it was fought under (null without year cards)
  type: "free for all" | "duel" | "peaceful";
  placements: Record<string, number | null>;
  strengths: Record<string, number>; // player id -> their strength in the battle
  rewards: { playerId: string; place: number | null; gained: string }[]; // what each player got, e.g. "+5 Coins"
}

/** An investment in front of a player, and the coins built up on it. */
export interface Investment {
  cardId: string; // "small_investment" or "large_investment"
  coins: number;
}

export interface GameView {
  phase: "lobby" | "draft" | "playing" | "battle" | "finished";
  board: BoardMap | null; // the board this game is played on (null before the game starts)
  units: Unit[]; // everyone's units on the board
  lastConflict: Conflict | null; // how the most recent battle ended
  year: number;
  turn: number;
  firstPlayer: number;
  yearCard: number | null; // the year card face up this year (its number in game/data/yearCards.js), or null
  yearCardDetails: YearCard | null; // that card's details, or null
  yearCardsLeft: number; // how many year cards are still face down
  winner: string | null;
  draft: { round: number; pool: string[]; picksLeft: number[] } | null;
  buildingActionsLeft: Record<string, number>; // building id -> uses left this year
  supplies: Record<string, Record<string, number>>; // e.g. { stables: { colt: 5, mare: 3 } }: cards for sale, and how many are left
  prices: Record<string, Record<string, number>>; // e.g. { stables: { colt: 3 } }: what each card for sale costs this year
  actionCosts: Record<string, Record<string, Record<string, number>>>; // e.g. { city_center: { power: { coins: 10 } } }: what each building action costs this year
  pendingChoice: PendingChoice | null; // a card is waiting for a player to choose something
  trash: string[];
  log: string[];
  yearDeckSizes: Record<string, number>;
  players: PlayerView[];
}

/** A question a card is asking a player, e.g. Scraps: "Choose a card from your hand to trash." */
export interface PendingChoice {
  playerId: string; // who has to choose
  kind: "trashFromHand" | "exchange" | "buyCard" | "gainFromTrash" | "collectInvestment" | "yesNo" | "moveUnits";
  prompt: string; // the question, as shown on screen
  details: ExchangeDetails | BuyCardDetails | MoveUnitsDetails | Record<string, never>; // extra info for some kinds of question
}

/** For "exchange" questions, e.g. the Bakery: spend between min and max coins, get `rate` food for each. */
export interface ExchangeDetails {
  give: string; // e.g. "coins"
  get: string; // e.g. "food"
  rate: number; // how many you get for each one you give
  min: number;
  max: number;
}

/** For "buyCard" questions, e.g. the Stables: which stock you're buying from. */
export interface BuyCardDetails {
  from: string; // e.g. "stables"
  free?: boolean; // true: take a card without paying (e.g. a battle reward)
}

/** For "moveUnits" questions, e.g. Horse: how far units can move, and where to (see game/board/movement.js). */
export interface MoveUnitsDetails {
  totalSpaces: number | null; // spaces shared between all the units (null = not shared)
  spacesEach: number | null; // spaces for each unit (null = not each)
  spacesUsed: Record<string, number>; // unit id -> spaces it has moved so far
  moves?: Record<string, UnitMove[]>; // unit id -> everywhere it can go now (only sent to the player who's moving)
}

/** Somewhere a unit can go: the space, how many spaces that uses, and what it costs in food. */
export interface UnitMove {
  space: string;
  spaces: number;
  food: number;
}

// Messages the browser sends to the server.
export type Action =
  | { type: "join"; name: string; playerId?: string }
  | { type: "leave" }
  | { type: "addBot" }
  | { type: "removeBot"; botId: string }
  | { type: "start"; boardId: string }
  | { type: "startRandom"; boardId: string }
  | { type: "draftPick"; index: number }
  | { type: "playCard"; index: number }
  | { type: "useBuilding"; building: string; action: string }
  | { type: "pass" }
  | { type: "playBattleCard"; index: number }
  | { type: "doneBattling" }
  | { type: "choose"; handIndex: number }
  | { type: "choose"; skip: true }
  | { type: "choose"; yes: true }
  | { type: "choose"; amount: number }
  | { type: "choose"; cardId: string }
  | { type: "choose"; unitId: string; space: string }
  | { type: "undo" }
  | { type: "reset" };

/** The function components use to send an action to the server. */
export type Send = (action: Action) => void;
