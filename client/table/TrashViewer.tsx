// A "View trash" button. Click it to open a panel showing every card that's been trashed
// (with how many of each); click again, or "Close", to hide it.

import { useState } from "react";
import { SupplyCards } from "../cards/SupplyCards";

export function TrashViewer({ trash }: { trash: string[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="trash-viewer">
      <button className="quiet" onClick={() => setOpen(!open)}>
        {open ? "Hide trash" : `View trash (${trash.length})`}
      </button>

      {open && (
        <div className="trash-panel panel">
          <div className="row">
            <h2>Trash</h2>
            <button className="quiet" onClick={() => setOpen(false)}>Close</button>
          </div>
          {trash.length === 0 ? <p className="muted">Nothing has been trashed yet.</p> : <SupplyCards stock={countCards(trash)} />}
        </div>
      )}
    </div>
  );
}

/** ["rake", "mine", "rake"] -> { rake: 2, mine: 1 } */
export function countCards(cardIds: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of cardIds) counts[id] = (counts[id] ?? 0) + 1;
  return counts;
}
