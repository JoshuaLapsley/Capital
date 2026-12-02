// The "Board" tab: the board this game is played on, as big as the space allows, and what's on the
// tile you clicked.

import { useMemo, useState } from "react";
import type { BoardMap, BoardTile, PlayerView } from "../types";
import { Board } from "../board/Board";
import { TileInfo } from "../board/TileInfo";
import { layoutOf } from "../board/layout";

interface BoardTabProps {
  board: BoardMap | null; // null before the game starts
  players: PlayerView[]; // in seat order, for the villages' names
}

export function BoardTab({ board, players }: BoardTabProps) {
  const [selected, setSelected] = useState<BoardTile | null>(null); // the tile you last clicked
  const layout = useMemo(() => (board ? layoutOf(board) : null), [board]);

  if (!board || !layout) return <p className="muted">There's no board yet.</p>;

  return (
    <section className="panel board-tab">
      <TileInfo tile={selected} layout={layout} players={players} boardName={board.name} />
      {/* The board fills this box: as wide as it can be without being too tall, or the other way round. */}
      <div className="board-fit">
        <Board layout={layout} selected={selected} onTileDown={setSelected} />
      </div>
    </section>
  );
}
