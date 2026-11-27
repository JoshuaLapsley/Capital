// Connection to the server: keeps the socket open, reconnects, and exposes the latest state.
import { useEffect, useRef, useState } from "react";
import type { ClientMessage, GameView, ServerMessage } from "../shared/types";

export function useGame() {
  const [state, setState] = useState<GameView | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let retry: number | undefined;

    function connect() {
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setOnline(true);
        // Rejoin automatically after a refresh or a dropped connection.
        const playerId = localStorage.getItem("playerId");
        const name = localStorage.getItem("name");
        if (playerId && name) ws.send(JSON.stringify({ type: "join", name, playerId }));
      };
      ws.onmessage = (e) => {
        const msg: ServerMessage = JSON.parse(e.data);
        if (msg.type === "state") {
          setState(msg.state);
          setError(null); // something happened, so an old error message is out of date
        }
        if (msg.type === "welcome") {
          localStorage.setItem("playerId", msg.playerId);
          setMyId(msg.playerId);
          setError(null);
        }
        if (msg.type === "error") setError(msg.message);
      };
      ws.onclose = () => {
        setOnline(false);
        if (!stopped) retry = window.setTimeout(connect, 1000);
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      wsRef.current?.close();
    };
  }, []);

  function send(msg: ClientMessage) {
    if (msg.type === "join") localStorage.setItem("name", msg.name);
    wsRef.current?.send(JSON.stringify(msg));
  }

  // If the server forgot us (e.g. it restarted), we're not really joined.
  const me = state?.players.find((p) => p.id === myId) ?? null;
  return { state, me, error, online, send };
}
