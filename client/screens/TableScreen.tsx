// The game table, used for the draft, the years of play, and the end of the game.
// It's made of these parts, top to bottom:
//   StatusBar   - the year, whose turn it is, and the deck sizes
//   DraftPool   - the cards out to pick from (only during the draft)
//   ChoicePrompt - the question, when a card asks a player to choose something
//   BuildingList - the buildings and their actions (on your turn: use one instead of playing a card)
//   PlayerList  - each player's resources and cards
//   GameLog     - what's happened so far
//   HandDock    - your hand, fixed to the bottom of the screen

import type { Building, GameView, PlayerView, Send } from "../types";
import { isMyTurn } from "../gameHelpers";
import { StatusBar } from "../table/StatusBar";
import { DraftPool } from "../table/DraftPool";
import { ChoicePrompt } from "../choices/ChoicePrompt";
import { PlayerList } from "../table/PlayerList";
import { BuildingList } from "../table/BuildingList";
import { GameLog } from "../table/GameLog";
import { HandDock } from "../table/HandDock";

interface TableScreenProps {
  game: GameView;
  me: PlayerView;
  buildings: Building[];
  connected: string[];
  send: Send;
}

export function TableScreen({ game, me, buildings, connected, send }: TableScreenProps) {
  const myTurn = isMyTurn(game, me);

  return (
    <div className="table">
      <StatusBar game={game} me={me} />
      {game.phase === "draft" && <DraftPool game={game} myPick={myTurn} send={send} />}
      <ChoicePrompt game={game} me={me} send={send} />
      {game.phase !== "draft" && <BuildingList game={game} me={me} buildings={buildings} myTurn={myTurn} send={send} />}
      <PlayerList game={game} me={me} connected={connected} />
      <GameLog lines={game.log} />
      <HandDock game={game} me={me} myTurn={myTurn} send={send} />
    </div>
  );
}
