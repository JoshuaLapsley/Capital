// The whole page. It only decides which screen to show:
//
//   not connected yet       -> ConnectingScreen
//   not in the game yet     -> JoinScreen
//   waiting for 4 players   -> LobbyScreen
//   draft / playing / over  -> TableScreen

import { useGame } from "./useGame";
import { CardLibrary } from "./cards/CardLibrary";
import { Header } from "./common/Header";
import { ConnectingScreen } from "./screens/ConnectingScreen";
import { JoinScreen } from "./screens/JoinScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { TableScreen } from "./screens/TableScreen";

export function App() {
  const { game, cards, buildings, board, me, connected, canUndo, error, online, send } = useGame();

  if (!online || !game) return <ConnectingScreen />;
  const atTable = !!me && game.phase !== "lobby"; // the table uses the whole screen, so no title there

  return (
    <CardLibrary cards={cards}>
      <main>
        {!atTable && <Header />}
        {error && <p className="error">{error}</p>}

        {!me ? (
          <JoinScreen game={game} send={send} />
        ) : game.phase === "lobby" ? (
          <LobbyScreen game={game} me={me} connected={connected} send={send} />
        ) : (
          <TableScreen
            game={game}
            me={me}
            buildings={buildings}
            board={board}
            connected={connected}
            canUndo={canUndo}
            send={send}
          />
        )}
      </main>
    </CardLibrary>
  );
}
