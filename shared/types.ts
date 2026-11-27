// Types shared by the server and the browser.

export interface Player {
  id: string;
  name: string;
  connected: boolean;
  position: number; // square index on the board
  laps: number;
}

export interface GameState {
  phase: "lobby" | "playing" | "finished";
  players: Player[];
  hostId: string | null; // first player to join; can start/reset
  turn: number; // index into players
  boardSize: number;
  lastRoll: number | null;
  winnerId: string | null;
  log: string[];
}

// Browser -> server
export type ClientMessage =
  | { type: "join"; name: string; playerId?: string }
  | { type: "start" }
  | { type: "roll" }
  | { type: "reset" };

// Server -> browser
export type ServerMessage =
  | { type: "welcome"; playerId: string }
  | { type: "state"; state: GameState }
  | { type: "error"; message: string };
