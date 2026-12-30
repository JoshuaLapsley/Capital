// One seat in the lobby: who's sitting there, or a button to put a bot in it.

import type { PlayerView, Send } from "../types";
import { OnlineDot } from "../common/OnlineDot";

interface LobbySeatProps {
  player: PlayerView | undefined; // undefined = empty
  isMe: boolean;
  online: boolean;
  send: Send;
}

export function LobbySeat({ player, isMe, online, send }: LobbySeatProps) {
  if (!player) {
    return (
      <>
        <span className="muted">empty seat</span>
        <button className="quiet seat-button" onClick={() => send({ type: "addBot" })}>
          Add bot
        </button>
      </>
    );
  }
  return (
    <>
      <OnlineDot online={player.isBot || online} /> {player.name} {isMe && "(you)"}
      {player.isBot && (
        <button className="quiet seat-button" onClick={() => send({ type: "removeBot", botId: player.id })}>
          Remove
        </button>
      )}
    </>
  );
}
