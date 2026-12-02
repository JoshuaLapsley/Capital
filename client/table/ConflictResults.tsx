// The "Conflict results" popup: shown on everyone's screen when a battle ends, until they click OK.
// For each player: where they placed, their strength, and what they got.
//
// It shows once per battle: this browser remembers which battle you've already closed.

import { useEffect, useState } from "react";
import type { Conflict, GameView } from "../types";
import { ordinal } from "../gameHelpers";

const SEEN_KEY = "capital.conflictSeen"; // the battle you last closed, e.g. "3" (its year)

const TYPE_NAMES: Record<Conflict["type"], string> = { duel: "Duel", "free for all": "Melee", peaceful: "Accord" };

export function ConflictResults({ game }: { game: GameView }) {
  const conflict = game.lastConflict;
  const [seenYear, setSeenYear] = useState(() => readSeen());

  // A new game has no battle yet: forget the old one, so year 1's battle shows again.
  useEffect(() => {
    if (!conflict) {
      saveSeen(null);
      setSeenYear(null);
    }
  }, [conflict]);

  if (!conflict || String(conflict.year) === seenYear) return null;

  function close() {
    saveSeen(String(conflict!.year));
    setSeenYear(String(conflict!.year));
  }

  const rows = resultRows(game, conflict);

  return (
    <div className="popup-backdrop" onClick={close}>
      <div className="popup panel" onClick={(e) => e.stopPropagation()}>
        <h2>
          Year {conflict.year} conflict results
          <span className="muted small"> · {TYPE_NAMES[conflict.type]}{conflict.yearCard ? ` (year card ${conflict.yearCard})` : ""}</span>
        </h2>
        {conflict.type === "peaceful" && <p className="muted small">No conflict this year: +1 Coin for each strength.</p>}

        <table className="results">
          <thead>
            <tr>
              <th>Place</th>
              <th>Player</th>
              <th>Strength</th>
              <th>Reward</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>{row.place}</td>
                <td>{row.name}</td>
                <td>⚔️ {row.strength}</td>
                <td>{row.gained}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <button onClick={close}>OK</button>
      </div>
    </div>
  );
}

/** One row per player, best place first: { place, name, strength, gained }. */
function resultRows(game: GameView, conflict: Conflict) {
  const rows = game.players.map((player) => {
    const place = conflict.placements[player.id];
    const reward = conflict.rewards.find((r) => r.playerId === player.id);
    return {
      sortBy: place ?? 99,
      place: placeText(conflict.type, place),
      name: player.name,
      strength: conflict.strengths[player.id] ?? 0,
      gained: reward?.gained ?? "Nothing",
    };
  });
  return rows.sort((a, b) => a.sortBy - b.sortBy || b.strength - a.strength);
}

/** "1st", "3rd" (a melee), "Won" / "Lost" / "Tied" (a duel), or "—" (an Accord). */
function placeText(type: Conflict["type"], place: number | null | undefined): string {
  if (type === "peaceful" || place === undefined) return "—";
  if (type === "duel") {
    if (place === 1) return "Won duel";
    if (place === 2) return "Lost duel";
    return "Tied duel";
  }
  return place === null ? "—" : ordinal(place);
}

// Browser storage can be switched off (e.g. in a private window), so these never fail.
function readSeen(): string | null {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}
function saveSeen(year: string | null) {
  try {
    if (year === null) localStorage.removeItem(SEEN_KEY);
    else localStorage.setItem(SEEN_KEY, year);
  } catch {
    // not remembered; it may show again after a refresh
  }
}
