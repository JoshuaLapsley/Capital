// The game table, used for the draft, the years of play, and the end of the game.
//
// Layout:
//   ┌──────────────┬───────────────────────────────┬────────────┐
//   │ GameControls │ Tabs: Buildings | Board | Log │ YearColumn:│
//   │ PlayerList   │   (and StatusBar on the right)│  year card,│
//   │ (the players,│ DraftPool / ChoicePrompt      │  year cards│  (only when there's a draft or a choice)
//   │  big)        │ the open tab (fills the space)│  and decks │
//   │              │ HandDock: your hand           │            │
//   └──────────────┴───────────────────────────────┴────────────┘
//   The table is exactly one screen tall; each column scrolls on its own if it needs to.
//
// The parts:
//   GameControls - the small Undo and New game buttons, in the top left corner
//   PlayerList   - every player's resources and card piles, down the left side
//   StatusBar    - the year, and whose turn it is
//   DraftPool    - the cards out to pick from (only during the draft)
//   ChoicePrompt - the question, when a card or building asks a player to choose something
//   BuildingList - the "Buildings" tab: the buildings and their actions
//   BoardTab     - the "Board" tab: the board, tile by tile (sized to fit the screen)
//   GameLog      - the "Log" tab: what's happened so far
//   YearColumn   - this year's year card (large), and the year cards and decks still to come
//   HandDock     - your hand
//   ConflictResults - the popup at the end of each battle: places, strengths and rewards

import { useEffect, useState } from "react";
import type { Building, GameView, PlayerView, Send } from "../types";
import { amMovingUnits, isMyTurn } from "../gameHelpers";
import { Tabs } from "../common/Tabs";
import { StatusBar } from "../table/StatusBar";
import { GameControls } from "../common/GameControls";
import { DraftPool } from "../table/DraftPool";
import { ChoicePrompt } from "../choices/ChoicePrompt";
import { PlayerList } from "../table/PlayerList";
import { BuildingList } from "../table/BuildingList";
import { BoardTab } from "../table/BoardTab";
import { GameLog } from "../table/GameLog";
import { YearColumn } from "../table/YearColumn";
import { HandDock } from "../table/HandDock";
import { ConflictResults } from "../table/ConflictResults";

const TABS = [
  { id: "buildings", label: "Buildings" },
  { id: "board", label: "Board" },
  { id: "log", label: "Log" },
];

const HAND_HIDDEN_KEY = "capital.handHidden"; // remembered in this browser, so it stays the way you left it

interface TableScreenProps {
  game: GameView;
  me: PlayerView;
  buildings: Building[];
  connected: string[];
  canUndo: boolean; // is there anything to undo?
  send: Send;
}

export function TableScreen({ game, me, buildings, connected, canUndo, send }: TableScreenProps) {
  const myTurn = isMyTurn(game, me);
  const [tab, setTab] = useState("buildings"); // which tab is open
  const [handHidden, setHandHidden] = useState(() => readSetting(HAND_HIDDEN_KEY) === "yes");

  // When a card asks you to move units, open the board for you.
  const moving = amMovingUnits(game, me);
  useEffect(() => {
    if (moving) setTab("board");
  }, [moving]);

  function toggleHand() {
    setHandHidden(!handHidden);
    saveSetting(HAND_HIDDEN_KEY, handHidden ? "no" : "yes");
  }

  return (
    <div className={`table ${handHidden ? "hand-hidden" : ""}`}>
      <aside className="sidebar">
        <GameControls canUndo={canUndo} send={send} />
        <PlayerList game={game} me={me} connected={connected} />
      </aside>

      <div className="table-main">
        <div className="tab-bar">
          <Tabs tabs={TABS} current={tab} onChange={setTab} />
          {/* While you move units, the question goes up here instead of the status, so the board keeps its size. */}
          {moving ? <ChoicePrompt game={game} me={me} send={send} /> : <StatusBar game={game} me={me} />}
        </div>
        {game.phase === "draft" && <DraftPool game={game} myPick={myTurn} send={send} />}
        {game.pendingChoice?.kind !== "moveUnits" && <ChoicePrompt game={game} me={me} send={send} />}

        <div className="tab-body">
          {tab === "buildings" && <BuildingList game={game} me={me} buildings={buildings} myTurn={myTurn} send={send} />}
          {tab === "board" && <BoardTab game={game} me={me} send={send} />}
          {tab === "log" && <GameLog lines={game.log} />}
        </div>

        <HandDock game={game} me={me} myTurn={myTurn} hidden={handHidden} onToggle={toggleHand} send={send} />
      </div>

      <YearColumn game={game} />
      <ConflictResults game={game} />
    </div>
  );
}

// Browser storage can be switched off (e.g. in a private window), so these never fail.
function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // not remembered; that's fine
  }
}
