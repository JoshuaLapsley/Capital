// Types shared by the server and the browser.
import type { Board } from "./board";
import type { CardId } from "./cards";

/** Buildings with an action coded so far. Add more as rules are decided. */
export type BuildingAction = "bank";

// ---- Full game state: lives only on the server ----

export interface Player {
  id: string;
  name: string;
  connected: boolean;
  coins: number;
  food: number;
  power: number; // reach 10 to win
  hand: CardId[]; // secret: only the owner sees it
  deck: CardId[]; // secret: nobody sees the order, only how many
  discard: CardId[]; // public
  passed: boolean; // done for this year
}

export interface GameState {
  phase: "lobby" | "playing" | "finished";
  players: Player[];
  hostId: string | null; // first player to join; can start/reset
  turn: number; // index into players: whose turn it is
  firstPlayer: number; // index into players: who starts the current year
  year: number;
  buildingActions: Record<BuildingAction, number>; // actions left this year
  board: Board | null; // the map chosen in the lobby
  winnerId: string | null;
  log: string[];
}

// ---- What each browser receives: the state with secrets removed ----

export interface PlayerView extends Omit<Player, "hand" | "deck"> {
  hand: CardId[] | null; // your own hand; null for other players
  handCount: number;
  deckCount: number;
}

export interface GameView extends Omit<GameState, "players"> {
  players: PlayerView[];
}

// ---- Messages ----

// Browser -> server
export type ClientMessage =
  | { type: "join"; name: string; playerId?: string }
  | { type: "start" }
  | { type: "selectBoard"; name: string }
  | { type: "playCard"; index: number } // position in your hand
  | { type: "useBuilding"; building: BuildingAction }
  | { type: "pass" }
  | { type: "reset" };

// Server -> browser
export type ServerMessage =
  | { type: "welcome"; playerId: string }
  | { type: "state"; state: GameView }
  | { type: "error"; message: string };
