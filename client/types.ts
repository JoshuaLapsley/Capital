// The shapes of the data the server sends. These match game/view.js and cards.js.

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

export interface PlayerView {
  id: string;
  name: string;
  coins: number;
  food: number;
  power: number;
  hand: string[] | null; // your own hand; null for other players
  handSize: number;
  deckSize: number;
  discard: string[];
  inPlay: string[];
  setAside: string[];
  drafted: string[];
  passed: boolean;
}

export interface GameView {
  phase: "lobby" | "draft" | "playing" | "finished";
  year: number;
  turn: number;
  firstPlayer: number;
  winner: string | null;
  draft: { round: number; pool: string[]; picksLeft: number[] } | null;
  trash: string[];
  log: string[];
  yearDeckSizes: Record<string, number>;
  players: PlayerView[];
}

// Messages the browser sends to the server.
export type Action =
  | { type: "join"; name: string; playerId?: string }
  | { type: "leave" }
  | { type: "start" }
  | { type: "draftPick"; index: number }
  | { type: "playCard"; index: number }
  | { type: "pass" }
  | { type: "reset" };
