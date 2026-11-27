// Board editor: paint tiles, place buildings and village connectors, and save/load boards on the server.
import { useEffect, useRef, useState } from "react";
import {
  type Board, type TileChar, BUILDING_SIZE, MAX_SIZE, MIN_SIZE, TILES, VILLAGE_SIZE,
  blankBoard, canPlace, isValidBoardName,
} from "../shared/board";
import { BoardView } from "./BoardView";

type Tool = TileChar | "building" | "village" | "erase";

export function Editor() {
  const [board, setBoard] = useState<Board | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool>("=");
  const [buildingName, setBuildingName] = useState("New Building");
  const [buildingColor, setBuildingColor] = useState("#8b2a92");
  const [villagePlayer, setVillagePlayer] = useState(1);
  const [newSize, setNewSize] = useState({ width: 30, height: 30 });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const painting = useRef(false);

  // Load the list of saved boards, and open "original" to start.
  useEffect(() => {
    refreshList();
    load("original");
    const stop = () => (painting.current = false);
    window.addEventListener("pointerup", stop);
    return () => window.removeEventListener("pointerup", stop);
  }, []);

  async function refreshList() {
    const res = await fetch("/api/boards");
    if (res.ok) setSaved(await res.json());
  }

  async function load(name: string) {
    const res = await fetch(`/api/boards/${encodeURIComponent(name)}`);
    if (res.ok) {
      setBoard(await res.json());
      setMessage(null);
    } else {
      setBoard(blankBoard("my-board", 30, 30));
    }
  }

  async function save() {
    if (!board) return;
    if (!isValidBoardName(board.name)) return setMessage("Name may only use letters, numbers, spaces, - and _.");
    if (saved.includes(board.name) && !window.confirm(`Overwrite "${board.name}"?`)) return;
    const res = await fetch(`/api/boards/${encodeURIComponent(board.name)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(board),
    });
    const body = await res.json();
    setMessage(res.ok ? `Saved "${board.name}".` : body.error);
    refreshList();
  }

  if (!board) return <p>Loading…</p>;

  const size = tool === "building" ? BUILDING_SIZE : tool === "village" ? VILLAGE_SIZE : 1;
  const placing = tool === "building" || tool === "village";
  const preview = hover && placing ? { x: hover.x, y: hover.y, w: size, h: size } : null;
  const previewOk = preview ? canPlace(board, preview) : false;

  function paint(x: number, y: number, char: TileChar) {
    setBoard((b) => {
      if (!b || b.tiles[y][x] === char) return b;
      const tiles = [...b.tiles];
      tiles[y] = tiles[y].slice(0, x) + char + tiles[y].slice(x + 1);
      return { ...b, tiles };
    });
  }

  function onTileDown(x: number, y: number) {
    if (!board) return;
    if (tool === "=" || tool === "." || tool === "~") {
      painting.current = true;
      paint(x, y, tool);
    } else if (tool === "building") {
      if (!canPlace(board, { x, y, w: BUILDING_SIZE, h: BUILDING_SIZE })) return;
      const name = buildingName.trim().slice(0, 30) || "Building";
      setBoard({ ...board, buildings: [...board.buildings, { id: newId(), name, color: buildingColor, x, y }] });
    } else if (tool === "village") {
      if (!canPlace(board, { x, y, w: VILLAGE_SIZE, h: VILLAGE_SIZE })) return;
      setBoard({ ...board, villages: [...board.villages, { id: newId(), player: villagePlayer, x, y }] });
      setVillagePlayer((p) => Math.min(8, p + 1));
    } else if (tool === "erase") {
      // Remove whichever building or village covers this tile.
      const inside = (o: { x: number; y: number }, s: number) => x >= o.x && x < o.x + s && y >= o.y && y < o.y + s;
      setBoard({
        ...board,
        buildings: board.buildings.filter((b) => !inside(b, BUILDING_SIZE)),
        villages: board.villages.filter((v) => !inside(v, VILLAGE_SIZE)),
      });
    }
  }

  function onTileMove(x: number, y: number) {
    setHover((h) => (h?.x === x && h?.y === y ? h : { x, y }));
    if (painting.current && (tool === "=" || tool === "." || tool === "~")) paint(x, y, tool);
  }

  return (
    <div className="editor">
      <aside className="editor-panel">
        <h3>File</h3>
        <label>
          Name
          <input value={board.name} onChange={(e) => setBoard({ ...board, name: e.target.value })} maxLength={40} />
        </label>
        <button onClick={save}>Save</button>
        <label>
          Load
          <select value="" onChange={(e) => e.target.value && load(e.target.value)}>
            <option value="">Choose a board…</option>
            {saved.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        {message && <p className="editor-message">{message}</p>}

        <h3>New board</h3>
        <div className="row">
          <input type="number" min={MIN_SIZE} max={MAX_SIZE} value={newSize.width}
            onChange={(e) => setNewSize({ ...newSize, width: Number(e.target.value) })} aria-label="Width" />
          ×
          <input type="number" min={MIN_SIZE} max={MAX_SIZE} value={newSize.height}
            onChange={(e) => setNewSize({ ...newSize, height: Number(e.target.value) })} aria-label="Height" />
        </div>
        <button
          className="secondary"
          onClick={() => {
            const clamp = (n: number) => Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(n) || 30));
            if (window.confirm("Start a new blank board? Unsaved changes will be lost.")) {
              setBoard(blankBoard("my-board", clamp(newSize.width), clamp(newSize.height)));
              setMessage(null);
            }
          }}
        >
          Create
        </button>

        <h3>Paint tiles</h3>
        <div className="tools">
          {TILES.map((t) => (
            <button key={t.char} className={tool === t.char ? "tool active" : "tool"} onClick={() => setTool(t.char)}>
              <span className="swatch" style={{ background: t.colors[0] }} /> {t.name}
            </button>
          ))}
        </div>

        <h3>Place</h3>
        <div className="tools">
          <button className={tool === "building" ? "tool active" : "tool"} onClick={() => setTool("building")}>Building (4×4)</button>
          <button className={tool === "village" ? "tool active" : "tool"} onClick={() => setTool("village")}>Village (2×2)</button>
          <button className={tool === "erase" ? "tool active" : "tool"} onClick={() => setTool("erase")}>Remove</button>
        </div>
        {tool === "building" && (
          <div className="row">
            <input value={buildingName} onChange={(e) => setBuildingName(e.target.value)} maxLength={30} aria-label="Building name" />
            <input type="color" value={buildingColor} onChange={(e) => setBuildingColor(e.target.value)} aria-label="Building color" />
          </div>
        )}
        {tool === "village" && (
          <label>
            Player
            <select value={villagePlayer} onChange={(e) => setVillagePlayer(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        )}
        <p className="hint">
          {placing ? "Click a tile to place (top-left corner)." : tool === "erase" ? "Click a building or village to remove it." : "Click and drag to paint."}
        </p>
      </aside>

      <div className="editor-board">
        <BoardView board={board} onTileDown={onTileDown} onTileMove={onTileMove} onLeave={() => setHover(null)}>
          {preview && (
            <rect x={preview.x} y={preview.y} width={preview.w} height={preview.h} fill={previewOk ? "rgba(255,255,255,.3)" : "rgba(255,0,0,.35)"}
              stroke={previewOk ? "#fff" : "#f00"} strokeWidth={0.08} pointerEvents="none" />
          )}
          {hover && !placing && (
            <rect x={hover.x} y={hover.y} width={1} height={1} fill="none" stroke="#fff" strokeWidth={0.08} pointerEvents="none" />
          )}
        </BoardView>
      </div>
    </div>
  );
}

function newId() {
  return Math.random().toString(36).slice(2, 10);
}
