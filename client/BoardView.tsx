// Draws a board as an SVG, 1 unit = 1 tile. Used by both the game and the editor.
import type { PointerEvent, ReactNode } from "react";
import { type Board, BUILDING_SIZE, TILES, VILLAGE_SIZE, tileAt } from "../shared/board";

const COLORS = Object.fromEntries(TILES.map((t) => [t.char, t.colors]));

interface Props {
  board: Board;
  /** Called with the tile under the pointer. Only the editor uses these. */
  onTileDown?: (x: number, y: number) => void;
  onTileMove?: (x: number, y: number) => void;
  onLeave?: () => void;
  children?: ReactNode; // extra SVG drawn on top (e.g. the editor's placement preview)
}

export function BoardView({ board, onTileDown, onTileMove, onLeave, children }: Props) {
  // Convert a mouse position to a tile coordinate.
  function tileFromEvent(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * board.width);
    const y = Math.floor(((e.clientY - r.top) / r.height) * board.height);
    return x >= 0 && y >= 0 && x < board.width && y < board.height ? { x, y } : null;
  }

  return (
    <svg
      className="board-svg"
      viewBox={`0 0 ${board.width} ${board.height}`}
      shapeRendering="crispEdges"
      onPointerDown={(e) => {
        const t = tileFromEvent(e);
        if (t && onTileDown) {
          e.preventDefault();
          onTileDown(t.x, t.y);
        }
      }}
      onPointerMove={(e) => {
        const t = tileFromEvent(e);
        if (t && onTileMove) onTileMove(t.x, t.y);
      }}
      onPointerLeave={onLeave}
    >
      {/* Tiles, with a checker shade so individual squares are visible */}
      {board.tiles.map((row, y) =>
        [...row].map((_, x) => (
          <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={COLORS[tileAt(board, x, y)][(x + y) % 2]} />
        ))
      )}

      {board.buildings.map((b) => (
        <g key={b.id}>
          <rect x={b.x} y={b.y} width={BUILDING_SIZE} height={BUILDING_SIZE} fill={b.color} stroke="rgba(0,0,0,.35)" strokeWidth={0.06} />
          <text
            x={b.x + BUILDING_SIZE / 2}
            y={b.y + BUILDING_SIZE / 2}
            className="board-label"
            fontSize={0.55}
            fill={isLight(b.color) ? "#222" : "#fff"}
          >
            {b.name}
          </text>
        </g>
      ))}

      {board.villages.map((v) => (
        <g key={v.id}>
          <rect x={v.x} y={v.y} width={VILLAGE_SIZE} height={VILLAGE_SIZE} fill="#000" />
          <text x={v.x + 1} y={v.y + 0.75} className="board-label" fontSize={0.42} fill="#fff">
            Player {v.player}
          </text>
          <text x={v.x + 1} y={v.y + 1.3} className="board-label" fontSize={0.42} fill="#fff">
            Village
          </text>
        </g>
      ))}

      {children}
    </svg>
  );
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return r * 0.299 + g * 0.587 + b * 0.114 > 160;
}
