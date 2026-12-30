// Small questions about the game, answered in one place so components stay simple.

import type { GameView, MoveUnitsDetails, PlayerView, UnitMove } from "./types";

/** The player whose turn (or draft pick) it is. */
export function currentPlayer(game: GameView): PlayerView {
  return game.players[game.turn];
}

/** Is it this player's turn (or pick) right now? */
export function isMyTurn(game: GameView, me: PlayerView): boolean {
  return game.phase !== "finished" && currentPlayer(game).id === me.id;
}

/** Is a card waiting for *me* to choose something? */
export function isMyChoice(game: GameView, me: PlayerView): boolean {
  return game.pendingChoice?.playerId === me.id;
}

/** Is a card waiting for *me* to move units on the board? */
export function amMovingUnits(game: GameView, me: PlayerView): boolean {
  return isMyChoice(game, me) && game.pendingChoice?.kind === "moveUnits";
}

/** Every move I can make on the board right now: unit id -> the places it can go. (Empty when I'm not moving.) */
export function myMoves(game: GameView, me: PlayerView): Record<string, UnitMove[]> {
  if (!amMovingUnits(game, me)) return {};
  return (game.pendingChoice!.details as MoveUnitsDetails).moves ?? {};
}

/** Does this player have a unit inside this building? (You need one to use it.) */
export function hasUnitInside(game: GameView, player: PlayerView, buildingId: string): boolean {
  return game.units.some((unit) => unit.playerId === player.id && unit.space === `building:${buildingId}`);
}

/** The player who has to choose something right now, if anyone. */
export function chooser(game: GameView): PlayerView | undefined {
  return game.players.find((p) => p.id === game.pendingChoice?.playerId);
}

/** 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th" */
export function ordinal(place: number): string {
  return { 1: "1st", 2: "2nd", 3: "3rd" }[place] ?? `${place}th`;
}

/**
 * Where a player placed in last year's battle, for their panel, e.g. "1st", "tied", or null if there's
 * nothing to show (no battle yet, an Accord, or the result is from before last year).
 */
export function lastBattlePlace(game: GameView, playerId: string): string | null {
  const conflict = game.lastConflict;
  if (!conflict || conflict.year !== game.year - 1 || !(playerId in conflict.placements)) return null;
  const place = conflict.placements[playerId];
  return place === null ? "tied" : ordinal(place);
}

/** The winning player, once the game is over. */
export function winner(game: GameView): PlayerView | undefined {
  return game.players.find((p) => p.id === game.winner);
}

/** The sentence shown at the top of the table, e.g. "Bob's turn". */
export function statusText(game: GameView, me: PlayerView): string {
  const current = currentPlayer(game);
  const mine = isMyTurn(game, me);
  if (game.phase === "finished") return `${winner(game)?.name} wins!`;
  if (game.pendingChoice) return isMyChoice(game, me) ? "Your choice" : `${chooser(game)?.name} is choosing…`;
  if (game.phase === "draft") return mine ? "Your pick: choose a card" : `${current.name} is picking…`;
  if (game.phase === "battle") return mine ? "Battle: play your battle cards, then click Done" : `Battle: ${current.name} is playing battle cards…`;
  return mine ? "Your turn: play an action card, use a building, or pass" : `${current.name}'s turn`;
}
