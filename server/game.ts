// GAME RULES. Each rule here should match a rule in RULES.md.
// The server calls these functions; they never deal with sockets or files, which keeps them easy to test.
import type { BuildingAction, GameState, GameView, Player } from "../shared/types";
import { CARDS, STARTING_DECK } from "../shared/cards";

// The numbers (costs, starting amounts, hand size...) live in shared/rules.ts.
import {
  BANK_COST, BANK_POWER, BUILDING_ACTIONS_PER_YEAR, HAND_SIZE, POWER_TO_WIN, STARTING_RESOURCES,
} from "../shared/rules";
export { BANK_COST, BANK_POWER, BUILDING_ACTIONS_PER_YEAR, HAND_SIZE, POWER_TO_WIN, STARTING_RESOURCES };

export type Resource = keyof typeof STARTING_RESOURCES;

/** A function returning a random number in [0, 1). Tests can pass a fixed one. */
export type Rng = () => number;

// ---- Setup ----

export function newGame(): GameState {
  return {
    phase: "lobby",
    players: [],
    hostId: null,
    turn: 0,
    firstPlayer: 0,
    year: 0,
    buildingActions: freshBuildingActions(),
    board: null,
    winnerId: null,
    log: [],
  };
}

export function newPlayer(id: string, name: string): Player {
  return { id, name, connected: true, ...STARTING_RESOURCES, hand: [], deck: [], discard: [], passed: false };
}

/** §4: everyone gets starting resources and a shuffled starting deck, then year 0 begins. */
export function startGame(state: GameState, rng: Rng = Math.random): void {
  for (const p of state.players) {
    Object.assign(p, STARTING_RESOURCES, { hand: [], discard: [], passed: false });
    p.deck = shuffle([...STARTING_DECK], rng);
  }
  state.phase = "playing";
  state.winnerId = null;
  state.year = 0;
  state.firstPlayer = 0;
  state.log = ["Game started."];
  beginYear(state, rng);
}

// ---- Years (§5) ----

/** Start of a year: buildings reset, everyone discards their hand and draws a new one. */
function beginYear(state: GameState, rng: Rng): void {
  state.buildingActions = freshBuildingActions();
  for (const p of state.players) {
    p.passed = false;
    p.discard.push(...p.hand);
    p.hand = [];
    draw(p, HAND_SIZE, rng);
  }
  state.turn = state.firstPlayer;
  addLog(state, `Year ${state.year} begins. ${state.players[state.turn].name} goes first.`);
}

/** End of a year: the next player clockwise goes first next year. */
function endYear(state: GameState, rng: Rng): void {
  state.year++;
  state.firstPlayer = (state.firstPlayer + 1) % state.players.length;
  beginYear(state, rng);
}

function freshBuildingActions(): Record<BuildingAction, number> {
  return { bank: BUILDING_ACTIONS_PER_YEAR };
}

// ---- Cards ----

/** Draw cards into the hand. If the deck runs out, shuffle the discard pile to make a new deck. */
export function draw(player: Player, count: number, rng: Rng = Math.random): void {
  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) {
      if (player.discard.length === 0) return; // no cards left anywhere
      player.deck = shuffle(player.discard, rng);
      player.discard = [];
    }
    player.hand.push(player.deck.pop()!);
  }
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// ---- Actions (§6): on your turn, play a card OR use a building OR pass ----

export function isPlayersTurn(state: GameState, playerId: string): boolean {
  return state.phase === "playing" && state.players[state.turn]?.id === playerId;
}

/** Play the card at `index` in your hand. Returns an error message, or null if it worked. */
export function playCard(state: GameState, playerId: string, index: number, rng: Rng = Math.random): string | null {
  if (!isPlayersTurn(state, playerId)) return "It's not your turn.";
  const player = state.players[state.turn];
  if (!Number.isInteger(index) || index < 0 || index >= player.hand.length) return "You don't have that card.";

  const [cardId] = player.hand.splice(index, 1);
  const card = CARDS[cardId];
  player.discard.push(cardId);
  addLog(state, `${player.name} played ${card.name} (${card.text}).`);
  for (const [resource, amount] of Object.entries(card.effect)) {
    changeResource(state, player, resource as Resource, amount);
  }

  endTurn(state, rng);
  return null;
}

/** Take a building action. Returns an error message, or null if it worked. */
export function useBuilding(state: GameState, playerId: string, building: BuildingAction, rng: Rng = Math.random): string | null {
  if (!isPlayersTurn(state, playerId)) return "It's not your turn.";
  const player = state.players[state.turn];
  if (!(building in state.buildingActions)) return "Unknown building.";
  if (state.buildingActions[building] <= 0) return "That building has no actions left this year.";

  switch (building) {
    case "bank":
      if (player.coins < BANK_COST) return `The Bank costs ${BANK_COST} coins.`;
      changeResource(state, player, "coins", -BANK_COST);
      addLog(state, `${player.name} used the Bank: ${BANK_COST} coins → ${BANK_POWER} power.`);
      changeResource(state, player, "power", BANK_POWER);
      break;
  }

  state.buildingActions[building]--;
  endTurn(state, rng);
  return null;
}

/** Pass: you're done for this year. When everyone has passed, the year ends. */
export function pass(state: GameState, playerId: string, rng: Rng = Math.random): string | null {
  if (!isPlayersTurn(state, playerId)) return "It's not your turn.";
  const player = state.players[state.turn];
  player.passed = true;
  addLog(state, `${player.name} passed for the year.`);
  endTurn(state, rng);
  return null;
}

/** Move to the next player who hasn't passed. If everyone has passed, start the next year. */
function endTurn(state: GameState, rng: Rng): void {
  if (state.phase !== "playing") return; // someone just won
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (state.turn + step) % n;
    if (!state.players[i].passed) {
      state.turn = i;
      return;
    }
  }
  endYear(state, rng);
}

// ---- Resources and winning ----

/**
 * Add (or subtract, with a negative amount) a resource. Every rule that changes
 * resources should go through here so the win check always runs.
 */
export function changeResource(state: GameState, player: Player, resource: Resource, amount: number): void {
  player[resource] += amount;
  checkWinner(state, player);
}

/** §7 (Draft): reaching POWER_TO_WIN ends the game immediately. */
function checkWinner(state: GameState, player: Player): void {
  if (state.phase === "playing" && player.power >= POWER_TO_WIN) {
    state.phase = "finished";
    state.winnerId = player.id;
    addLog(state, `${player.name} reached ${POWER_TO_WIN} power and wins!`);
  }
}

// ---- What each player is allowed to see ----

/** The game as seen by one player: their own hand is visible, other hands and all decks are hidden. */
export function viewFor(state: GameState, viewerId: string | null): GameView {
  return {
    ...state,
    players: state.players.map(({ hand, deck, ...p }) => ({
      ...p,
      hand: p.id === viewerId ? [...hand] : null,
      handCount: hand.length,
      deckCount: deck.length,
    })),
  };
}

function addLog(state: GameState, line: string): void {
  state.log.push(line);
  if (state.log.length > 50) state.log.shift();
}
