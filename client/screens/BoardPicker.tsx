// "Board: [Classic ▾]" in the lobby: which board the game will be played on.
// The list comes from the server (the Classic board, plus every board made in the board editor).

import { useEffect, useState } from "react";
import type { BoardSummary } from "../types";

interface BoardPickerProps {
  boardId: string;
  onChange: (boardId: string) => void;
}

export function BoardPicker({ boardId, onChange }: BoardPickerProps) {
  const [boards, setBoards] = useState<BoardSummary[]>([]);

  useEffect(() => {
    fetch("/api/boards")
      .then((r) => r.json())
      .then(setBoards);
  }, []);

  return (
    <label className="row">
      Board:
      <select value={boardId} onChange={(e) => onChange(e.target.value)}>
        {boards.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} ({b.width} x {b.height})
          </option>
        ))}
      </select>
    </label>
  );
}
