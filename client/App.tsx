// The whole page. It only decides which screen to show:
//
//   not connected yet       -> ConnectingScreen
//   not in the game yet     -> JoinScreen
//   waiting for 4 players   -> LobbyScreen
//   draft / playing / over  -> TableScreen
//
// Before the game starts, the title bar has a "Board editor" button, which opens BoardEditorScreen
// instead (also opened by going to the page with #editor on the end of the address).

import { useGame } from "./useGame";
import { CardLibrary } from "./cards/CardLibrary";
import { Header } from "./common/Header";
import { ConnectingScreen } from "./screens/ConnectingScreen";
import { JoinScreen } from "./screens/JoinScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { TableScreen } from "./screens/TableScreen";
import { BoardEditorScreen } from "./editor/BoardEditorScreen";
import { useState } from "react";

export function App() {
  const { game, cards, buildings, me, connected, canUndo, error, online, send } = useGame();
  const [editingBoards, setEditingBoards] = useState(location.hash === "#editor");

  if (editingBoards) return <BoardEditorScreen onClose={() => setEditingBoards(false)} />;
  if (!online || !game) return <ConnectingScreen />;
  const atTable = !!me && game.phase !== "lobby"; // the table uses the whole screen, so no title there

  return (
    <CardLibrary cards={cards}>
      <main>
        {!atTable && <Header onOpenBoardEditor={() => setEditingBoards(true)} />}
        {error && <p className="error">{error}</p>}

        {!me ? (
          <JoinScreen game={game} send={send} />
        ) : game.phase === "lobby" ? (
          <LobbyScreen game={game} me={me} connected={connected} send={send} />
        ) : (
          <TableScreen game={game} me={me} buildings={buildings} connected={connected} canUndo={canUndo} send={send} />
        )}
      </main>
    </CardLibrary>
  );
}
