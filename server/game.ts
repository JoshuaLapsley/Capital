// GAME RULES. This is the only file to change when designing the real game.
// Everything here is placeholder: roll a die, move around a loop, first to 3 laps wins.
import type { GameState, Player } from "../shared/types";

const BOARD_SIZE = 20;
const LAPS_TO_WIN = 3;

export function newGame(): GameState {
  return {
    phase: "lobby",
    players: [],
    hostId: null,
    turn: 0,
    boardSize: BOARD_SIZE,
    lastRoll: null,
    winnerId: null,
    log: [],
  };
}

export function startGame(state: GameState): void {
  for (const p of state.players) {
    p.position = 0;
    p.laps = 0;
  }
  state.phase = "playing";
  state.turn = 0;
  state.lastRoll = null;
  state.winnerId = null;
  state.log = ["Game started."];
}

export function roll(state: GameState, player: Player): void {
  const value = 1 + Math.floor(Math.random() * 6);
  state.lastRoll = value;

  const next = player.position + value;
  if (next >= state.boardSize) player.laps++;
  player.position = next % state.boardSize;
  addLog(state, `${player.name} rolled ${value}.`);

  if (player.laps >= LAPS_TO_WIN) {
    state.phase = "finished";
    state.winnerId = player.id;
    addLog(state, `${player.name} wins!`);
    return;
  }
  state.turn = (state.turn + 1) % state.players.length;
}

function addLog(state: GameState, line: string): void {
  state.log.push(line);
  if (state.log.length > 50) state.log.shift();
}
