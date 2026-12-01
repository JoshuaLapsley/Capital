// The tools in the board editor: the kinds of tile, the 4 villages, and the buildings.
// Click one, then click (or drag across) the board to paint with it.
// Buildings are put down as a 4 x 4 block from the tile you click (its top-left corner).

import type { BoardMap } from "../types";

export interface Tool {
  char: string; // the character it paints in the map
  label: string;
  kind: "tile" | "village" | "building";
  color?: string; // a building's colour
}

export const TILE_TOOLS: Tool[] = [
  { char: ".", label: "Wild", kind: "tile" },
  { char: "~", label: "Water", kind: "tile" },
  { char: "=", label: "Road", kind: "tile" },
  { char: "#", label: "City wall", kind: "tile" },
  { char: "+", label: "Gate", kind: "tile" },
  { char: " ", label: "Empty", kind: "tile" },
];

export const VILLAGE_TOOLS: Tool[] = [1, 2, 3, 4].map((seat) => ({ char: String(seat), label: `Player ${seat}`, kind: "village" }));

interface PaletteProps {
  legend: BoardMap["legend"];
  tool: Tool;
  onChoose: (tool: Tool) => void;
  placed: Set<string>; // the building letters already on the board
}

export function Palette({ legend, tool, onChoose, placed }: PaletteProps) {
  const buildingTools: Tool[] = Object.entries(legend).map(([char, b]) => ({ char, label: b.name, kind: "building", color: b.color }));

  return (
    <div className="palette">
      <PaletteGroup title="Tiles" tools={TILE_TOOLS} current={tool} onChoose={onChoose} />
      <PaletteGroup title="Villages" tools={VILLAGE_TOOLS} current={tool} onChoose={onChoose} />
      <PaletteGroup title="Buildings (4 x 4, one of each)" tools={buildingTools} current={tool} onChoose={onChoose} placed={placed} />
    </div>
  );
}

interface PaletteGroupProps {
  title: string;
  tools: Tool[];
  current: Tool;
  onChoose: (tool: Tool) => void;
  placed?: Set<string>;
}

function PaletteGroup({ title, tools, current, onChoose, placed }: PaletteGroupProps) {
  return (
    <div className="palette-group">
      <span className="small muted">{title}</span>
      {tools.map((t) => (
        <button
          key={t.char}
          className={`palette-tool ${t.char === current.char ? "current" : ""}`}
          onClick={() => onChoose(t)}
          title={placed?.has(t.char) ? `${t.label} is on the board; putting it down again moves it` : undefined}
        >
          <span className={`swatch tool-${t.kind} tool-char-${toolClass(t.char)}`} style={t.color ? { background: t.color } : undefined} />
          {t.label}
          {placed?.has(t.char) && " ✓"}
        </button>
      ))}
    </div>
  );
}

/** A class-name-safe name for each tile character, for its swatch colour. */
function toolClass(char: string): string {
  return { ".": "wild", "~": "water", "=": "road", "#": "wall", "+": "gate", " ": "empty" }[char] ?? "other";
}
