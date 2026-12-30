// All 4 players, side by side.

import type { GameView, PlayerView } from "../types";
import { PlayerPanel } from "./PlayerPanel";
import { lastBattlePlace } from "../gameHelpers";

interface PlayerListProps {
  game: GameView;
  me: PlayerView;
  connected: string[]; // ids of players who are online
}

export function PlayerList({ game, me, connected }: PlayerListProps) {
  return (
    <section className="players">
      {game.players.map((player, index) => (
        <PlayerPanel
          key={player.id}
          player={player}
          seat={index + 1}
          phase={game.phase}
          lastBattle={lastBattlePlace(game, player.id)}
          isMe={player.id === me.id}
          isTheirTurn={index === game.turn && game.phase !== "finished"}
          online={player.isBot || connected.includes(player.id)}
        />
      ))}
    </section>
  );
}
