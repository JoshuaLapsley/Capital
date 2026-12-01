// The game table, used for the draft, the years of play, and the end of the game.
//
// Layout:
//   ┌────────────┬──────────────────────────────────────────────────────┐
//   │ PlayerList │ StatusBar               YearCardTile    GameControls │
//   │ (always    │ DraftPool / ChoicePrompt                             │  (only when there's a draft or a choice)
//   │  there)    │ Tabs: Buildings | Board                              │
//   │            │ the open tab                                         │
//   │            │ GameLog                                              │
//   └────────────┴──────────────────────────────────────────────────────┘
//   HandDock: your hand, fixed to the bottom of the screen
//
// The parts:
//   PlayerList   - every player's resources and cards, down the left side
//   StatusBar    - the year, whose turn it is, and the deck sizes
//   YearCardTile - this year's year card and its special condition
//   GameControls - the small Undo and New game buttons, in the top right corner
//   DraftPool    - the cards out to pick from (only during the draft)
//   ChoicePrompt - the question, when a card or building asks a player to choose something
//   BuildingList - the "Buildings" tab: the buildings and their actions
//   BoardTab     - the "Board" tab: the board, tile by tile
//   GameLog      - what's happened so far
//   HandDock     - your hand

import { useState } from "react";
import type { BoardLayout, Building, GameView, PlayerView, Send } from "../types";
import { isMyTurn } from "../gameHelpers";
import { Tabs } from "../common/Tabs";
import { StatusBar } from "../table/StatusBar";
import { YearCardTile } from "../table/YearCardTile";
import { GameControls } from "../common/GameControls";
import { DraftPool } from "../table/DraftPool";
import { ChoicePrompt } from "../choices/ChoicePrompt";
import { PlayerList } from "../table/PlayerList";
import { BuildingList } from "../table/BuildingList";
import { BoardTab } from "../table/BoardTab";
import { GameLog } from "../table/GameLog";
import { HandDock } from "../table/HandDock";

const TABS = [
  { id: "buildings", label: "Buildings" },
  { id: "board", label: "Board" },
];

interface TableScreenProps {
  game: GameView;
  me: PlayerView;
  buildings: Building[];
  board: BoardLayout | null; // null until it has loaded
  connected: string[];
  canUndo: boolean; // is there anything to undo?
  send: Send;
}

export function TableScreen({ game, me, buildings, board, connected, canUndo, send }: TableScreenProps) {
  const myTurn = isMyTurn(game, me);
  const [tab, setTab] = useState("buildings"); // which tab is open

  return (
    <div className="table">
      <aside className="sidebar">
        <PlayerList game={game} me={me} connected={connected} />
      </aside>

      <div className="table-main">
        <div className="top-bar">
          <StatusBar game={game} me={me} />
          <YearCardTile card={game.yearCardDetails} />
          <GameControls canUndo={canUndo} send={send} />
        </div>
        {game.phase === "draft" && <DraftPool game={game} myPick={myTurn} send={send} />}
        <ChoicePrompt game={game} me={me} send={send} />

        <Tabs tabs={TABS} current={tab} onChange={setTab} />
        {tab === "buildings" && <BuildingList game={game} me={me} buildings={buildings} myTurn={myTurn} send={send} />}
        {tab === "board" && <BoardTab board={board} players={game.players} />}

        <GameLog lines={game.log} />
      </div>

      <HandDock game={game} me={me} myTurn={myTurn} send={send} />
    </div>
  );
}
