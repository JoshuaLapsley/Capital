// Talking to the server about saved boards (see handleBoards in server.js).

import type { BoardMap, BoardSummary } from "../types";

/** Every board: Classic first, then the saved ones. */
export async function listBoards(): Promise<BoardSummary[]> {
  return (await fetch("/api/boards")).json();
}

/** One board: its name, map, and which building each letter is. */
export async function loadBoard(id: string): Promise<BoardMap & { id: string }> {
  return (await fetch(`/api/boards/${encodeURIComponent(id)}`)).json();
}

/**
 * Save a board. With the id of a saved board it's replaced; without one, it's saved as a new board.
 * Returns { id } if it worked, or { problems } (what's wrong with it) if it didn't.
 */
export async function saveBoard(board: { id: string | null; name: string; map: string[] }): Promise<{ id?: string; problems?: string[] }> {
  const response = await fetch("/api/boards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(board),
  });
  return response.json();
}

/** Delete a saved board. Returns what went wrong, or [] if it worked. */
export async function deleteBoard(id: string): Promise<string[]> {
  const response = await fetch(`/api/boards/${encodeURIComponent(id)}`, { method: "DELETE" });
  return (await response.json()).problems ?? [];
}
