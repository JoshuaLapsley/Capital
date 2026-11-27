// Board format, shared by the server (saving/loading) and the browser (drawing/editing).

// One character per tile, so saved boards stay readable:
//   "=" road   "." wild   "~" water
export type TileChar = "=" | "." | "~";

export const TILES: { char: TileChar; name: string; colors: [string, string] }[] = [
  { char: "=", name: "Road", colors: ["#c29e5f", "#a68651"] },
  { char: ".", name: "Wild", colors: ["#4d8332", "#3c6a28"] },
  { char: "~", name: "Water", colors: ["#29688f", "#1e4f72"] },
];

export const BUILDING_SIZE = 4; // buildings are 4x4 tiles
export const VILLAGE_SIZE = 2; // village road connectors are 2x2 tiles

export interface Building {
  id: string;
  name: string;
  color: string; // "#rrggbb"
  x: number; // top-left tile
  y: number;
}

export interface Village {
  id: string;
  player: number; // 1-8
  x: number; // top-left tile
  y: number;
}

export interface Board {
  name: string;
  width: number;
  height: number;
  tiles: string[]; // one string per row, one TileChar per tile
  buildings: Building[];
  villages: Village[];
}

export const MIN_SIZE = 4;
export const MAX_SIZE = 80;

export function blankBoard(name: string, width: number, height: number): Board {
  return { name, width, height, tiles: Array(height).fill(".".repeat(width)), buildings: [], villages: [] };
}

export function tileAt(board: Board, x: number, y: number): TileChar {
  return board.tiles[y][x] as TileChar;
}

/** Board names double as file names, so keep them simple. */
export function isValidBoardName(name: unknown): name is string {
  return typeof name === "string" && /^[A-Za-z0-9 _-]{1,40}$/.test(name);
}

type Rect = { x: number; y: number; w: number; h: number };

export function objectRects(board: Board): (Rect & { id: string })[] {
  return [
    ...board.buildings.map((b) => ({ id: b.id, x: b.x, y: b.y, w: BUILDING_SIZE, h: BUILDING_SIZE })),
    ...board.villages.map((v) => ({ id: v.id, x: v.x, y: v.y, w: VILLAGE_SIZE, h: VILLAGE_SIZE })),
  ];
}

/** Can a w*h object go at (x, y) without leaving the board or overlapping another object? */
export function canPlace(board: Board, r: Rect, ignoreId?: string): boolean {
  if (r.x < 0 || r.y < 0 || r.x + r.w > board.width || r.y + r.h > board.height) return false;
  return objectRects(board).every(
    (o) => o.id === ignoreId || r.x >= o.x + o.w || o.x >= r.x + r.w || r.y >= o.y + o.h || o.y >= r.y + r.h
  );
}

/** Returns an error message, or null if the board is well-formed. Used by the server before saving. */
export function validateBoard(b: any): string | null {
  if (!b || typeof b !== "object") return "Not a board.";
  if (!isValidBoardName(b.name)) return "Name may only use letters, numbers, spaces, - and _ (max 40).";
  const sizeOk = (n: unknown) => Number.isInteger(n) && (n as number) >= MIN_SIZE && (n as number) <= MAX_SIZE;
  if (!sizeOk(b.width) || !sizeOk(b.height)) return `Width and height must be ${MIN_SIZE}-${MAX_SIZE}.`;
  if (!Array.isArray(b.tiles) || b.tiles.length !== b.height) return "Wrong number of tile rows.";
  for (const row of b.tiles) {
    if (typeof row !== "string" || row.length !== b.width || !/^[=.~]*$/.test(row)) return "Bad tile row.";
  }
  if (!Array.isArray(b.buildings) || !Array.isArray(b.villages)) return "Missing buildings or villages.";

  const placed: Board = { ...b, buildings: [], villages: [] };
  for (const bl of b.buildings) {
    if (typeof bl?.id !== "string" || typeof bl.name !== "string" || bl.name.length > 30) return "Bad building.";
    if (typeof bl.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(bl.color)) return "Bad building color.";
    if (!Number.isInteger(bl.x) || !Number.isInteger(bl.y)) return "Bad building position.";
    if (!canPlace(placed, { x: bl.x, y: bl.y, w: BUILDING_SIZE, h: BUILDING_SIZE })) return `"${bl.name}" overlaps or is off the board.`;
    placed.buildings.push(bl);
  }
  for (const v of b.villages) {
    if (typeof v?.id !== "string" || !Number.isInteger(v.player) || v.player < 1 || v.player > 8) return "Bad village.";
    if (!Number.isInteger(v.x) || !Number.isInteger(v.y)) return "Bad village position.";
    if (!canPlace(placed, { x: v.x, y: v.y, w: VILLAGE_SIZE, h: VILLAGE_SIZE })) return `Player ${v.player} village overlaps or is off the board.`;
    placed.villages.push(v);
  }
  return null;
}
