// The board editor: make a board, or change one, and save it on the server. Saved boards can be
// chosen in the lobby before a game starts.
//
//   - Choose a tool (a kind of tile, a player's village, or a building), then click or drag on the board.
//   - Buildings are 4 x 4, and each can only be on the board once (putting one down again moves it).
//   - Every player needs a village: an area of their number, any shape.
//   - The server checks the board when you save, and says what's wrong if anything is.
//
// The Classic board can't be changed, but you can open it and save it as a new board.

import { useEffect, useMemo, useRef, useState } from "react";
import type { BoardMap, BoardSummary, BoardTile } from "../types";
import { Board } from "../board/Board";
import { layoutOf } from "../board/layout";
import { BoardFileBar } from "./BoardFileBar";
import { SizeControls } from "./SizeControls";
import { Palette, TILE_TOOLS, type Tool } from "./Palette";
import { blankMap, paintTile, placeBuilding, resizeMap } from "./editMap";
import * as api from "./boardApi";

const NEW_BOARD_SIZE = 20;

/** The board being edited. id: the saved board it is, or null if it hasn't been saved yet. */
interface Draft {
  id: string | null;
  name: string;
  map: string[];
}

export function BoardEditorScreen({ onClose }: { onClose: () => void }) {
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [legend, setLegend] = useState<BoardMap["legend"] | null>(null); // which building each letter is
  const [draft, setDraft] = useState<Draft>({ id: null, name: "", map: blankMap(NEW_BOARD_SIZE, NEW_BOARD_SIZE) });
  const [tool, setTool] = useState<Tool>(TILE_TOOLS[2]); // road
  const [messages, setMessages] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const painting = useRef(false); // is the mouse held down, painting?

  // Load the list of boards, and the building legend (it comes with any board).
  useEffect(() => {
    api.listBoards().then(setBoards);
    api.loadBoard("classic").then((classic) => setLegend(classic.legend));
  }, []);
  // Stop painting when the mouse is let go, wherever it is.
  useEffect(() => {
    const stop = () => (painting.current = false);
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, []);

  const layout = useMemo(() => (legend ? layoutOf({ map: draft.map, legend }, true) : null), [draft.map, legend]);
  if (!legend || !layout) return <main className="muted">Loading the board editor…</main>;

  const setMap = (map: string[]) => setDraft((d) => ({ ...d, map }));
  const placed = new Set(Object.keys(legend).filter((letter) => draft.map.some((row) => row.includes(letter))));

  function paint(tile: BoardTile) {
    setDraft((d) => ({ ...d, map: paintTile(d.map, tile.x, tile.y, tool.char, legend!) }));
  }
  function onTileDown(tile: BoardTile) {
    if (tool.kind === "building") {
      setMap(placeBuilding(draft.map, tile.x, tile.y, tool.char, legend!));
      return;
    }
    painting.current = true;
    paint(tile);
  }
  function onTileEnter(tile: BoardTile) {
    if (painting.current && tool.kind !== "building") paint(tile);
  }

  async function open(id: string) {
    const board = await api.loadBoard(id);
    const isClassic = id === "classic";
    setDraft({ id: isClassic ? null : board.id, name: isClassic ? "Classic copy" : board.name, map: board.map });
    setMessages(isClassic ? { ok: true, lines: ["The Classic board can't be changed, so this will be saved as a new board."] } : null);
  }
  async function save() {
    const result = await api.saveBoard(draft);
    if (result.problems) {
      setMessages({ ok: false, lines: result.problems });
      return;
    }
    setDraft((d) => ({ ...d, id: result.id! }));
    setMessages({ ok: true, lines: [`Saved "${draft.name}". You can choose it in the lobby.`] });
    setBoards(await api.listBoards());
  }
  async function remove() {
    if (!draft.id || !window.confirm(`Delete "${draft.name}"? This can't be undone.`)) return;
    const problems = await api.deleteBoard(draft.id);
    if (problems.length > 0) return setMessages({ ok: false, lines: problems });
    setDraft({ id: null, name: "", map: blankMap(NEW_BOARD_SIZE, NEW_BOARD_SIZE) });
    setMessages({ ok: true, lines: ["Deleted."] });
    setBoards(await api.listBoards());
  }

  return (
    <main className="board-editor">
      <h1>Board editor</h1>
      <BoardFileBar
        boards={boards}
        name={draft.name}
        isSaved={draft.id !== null}
        onOpen={open}
        onNew={() => {
          setDraft({ id: null, name: "", map: blankMap(NEW_BOARD_SIZE, NEW_BOARD_SIZE) });
          setMessages(null);
        }}
        onRename={(name) => setDraft((d) => ({ ...d, name }))}
        onSave={save}
        onDelete={remove}
        onClose={() => {
          if (location.hash === "#editor") history.replaceState(null, "", location.pathname); // so a refresh goes back to the game
          onClose();
        }}
      />
      <SizeControls width={layout.width} height={layout.height} onResize={(w, h) => setMap(resizeMap(draft.map, w, h, legend))} />
      {messages && <EditorMessages {...messages} />}

      <div className="editor-body">
        <Palette legend={legend} tool={tool} onChoose={setTool} placed={placed} />
        <div className="editor-board">
          <Board layout={layout} villageNames={[]} onTileDown={onTileDown} onTileEnter={onTileEnter} />
        </div>
      </div>
    </main>
  );
}

/** What happened when you saved (or what's wrong with the board). */
function EditorMessages({ ok, lines }: { ok: boolean; lines: string[] }) {
  return (
    <ul className={ok ? "editor-messages ok" : "editor-messages error"}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
