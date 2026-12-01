// A name drawn over a block of tiles on the board: a building (e.g. "Market") or a player's village.
// Clicks go through it to the tile underneath.

interface AreaLabelProps {
  area: { x: number; y: number; width: number; height: number }; // the top-left tile, and the size in tiles
  text: string;
  kind?: "building" | "village";
}

export function AreaLabel({ area, text, kind = "building" }: AreaLabelProps) {
  return (
    <div
      className={`area-label area-${kind}`}
      style={{ gridColumn: `${area.x + 1} / span ${area.width}`, gridRow: `${area.y + 1} / span ${area.height}` }}
    >
      {text}
    </div>
  );
}
