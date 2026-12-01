// The "Board" tab: the board, and what's on the tile you clicked.

import { useState } from "react";
import type { BoardLayout, BoardTile, PlayerView } from "../types";
import { Board } from "../board/Board";
import { TileInfo } from "../board/TileInfo";

interface BoardTabProps {
  board: BoardLayout | null; // null until it has loaded
  players: PlayerView[]; // in seat order, for the villages' names
}

export function BoardTab({ board, players }: BoardTabProps) {
  const [selected, setSelected] = useState<BoardTile | null>(null); // the tile you last clicked

  if (!board) return <p className="muted">Loading the board…</p>;

  return (
    <section className="panel board-tab">
      <TileInfo tile={selected} board={board} players={players} />
      <Board board={board} players={players} selected={selected} onSelect={setSelected} />
    </section>
  );
}
