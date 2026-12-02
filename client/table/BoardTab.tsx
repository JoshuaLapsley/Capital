// The "Board" tab: the board this game is played on, as big as the space allows.
// (Hover over a tile to see what it is and where.)

import { useMemo, useState } from "react";
import type { BoardMap, BoardTile } from "../types";
import { Board } from "../board/Board";
import { layoutOf } from "../board/layout";

interface BoardTabProps {
  board: BoardMap | null; // null before the game starts
}

export function BoardTab({ board }: BoardTabProps) {
  const [selected, setSelected] = useState<BoardTile | null>(null); // the tile you last clicked
  const layout = useMemo(() => (board ? layoutOf(board) : null), [board]);

  if (!board || !layout) return <p className="muted">There's no board yet.</p>;

  return (
    // The board fills this box: as wide as it can be without being too tall, or the other way round.
    <div className="board-fit">
      <Board layout={layout} selected={selected} onTileDown={setSelected} />
    </div>
  );
}
