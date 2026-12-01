// The top of the board editor: open a board, start a new one, name it, save it, or delete it.

import type { BoardSummary } from "../types";

interface BoardFileBarProps {
  boards: BoardSummary[];
  name: string;
  isSaved: boolean; // true: this is a saved board, so Save replaces it (and it can be deleted)
  onOpen: (id: string) => void;
  onNew: () => void;
  onRename: (name: string) => void;
  onSave: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function BoardFileBar({ boards, name, isSaved, onOpen, onNew, onRename, onSave, onDelete, onClose }: BoardFileBarProps) {
  return (
    <div className="row board-file-bar">
      <select value="" onChange={(e) => e.target.value && onOpen(e.target.value)}>
        <option value="">Open a board…</option>
        {boards.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} ({b.width} x {b.height})
          </option>
        ))}
      </select>
      <button className="quiet" onClick={onNew}>
        New board
      </button>

      <input value={name} onChange={(e) => onRename(e.target.value)} placeholder="Board name" maxLength={40} />
      <button onClick={onSave}>{isSaved ? "Save" : "Save as new board"}</button>
      {isSaved && (
        <button className="quiet" onClick={onDelete}>
          Delete
        </button>
      )}

      <button className="quiet close-editor" onClick={onClose}>
        Close editor
      </button>
    </div>
  );
}
