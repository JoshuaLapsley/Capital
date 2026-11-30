// The connection to the game server: keeps a WebSocket open, reconnects if it drops,
// and gives the page the latest game state.

import { useEffect, useRef, useState } from "react";
import type { Action, Card, GameView } from "./types";

// Your seat is remembered per browser tab (sessionStorage), so a refresh keeps your seat,
// and you can open 4 tabs to test as 4 different players.
const SEAT_KEY = "capital-player-id";

export function useGame() {
  const [game, setGame] = useState<GameView | null>(null);
  const [connected, setConnected] = useState<string[]>([]);
  const [cards, setCards] = useState<Record<string, Card>>({});
  const [myId, setMyId] = useState<string | null>(sessionStorage.getItem(SEAT_KEY));
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const socket = useRef<WebSocket | null>(null);

  // Load every card's details once.
  useEffect(() => {
    fetch("/api/cards")
      .then((r) => r.json())
      .then((list: Card[]) => setCards(Object.fromEntries(list.map((c) => [c.id, c]))));
  }, []);

  // Connect, and reconnect after a second if the connection drops.
  useEffect(() => {
    let stopped = false;
    function connect() {
      const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
      socket.current = ws;
      ws.onopen = () => {
        setOnline(true);
        const savedId = sessionStorage.getItem(SEAT_KEY);
        if (savedId) ws.send(JSON.stringify({ type: "join", name: "", playerId: savedId }));
      };
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "state") {
          setGame(msg.game);
          setConnected(msg.connected);
        } else if (msg.type === "welcome") {
          sessionStorage.setItem(SEAT_KEY, msg.playerId);
          setMyId(msg.playerId);
          setError(null);
        } else if (msg.type === "error") {
          setError(msg.message);
        }
      };
      ws.onclose = () => {
        setOnline(false);
        if (!stopped) setTimeout(connect, 1000);
      };
    }
    connect();
    return () => {
      stopped = true;
      socket.current?.close();
    };
  }, []);

  function send(action: Action) {
    setError(null);
    if (action.type === "leave") {
      sessionStorage.removeItem(SEAT_KEY);
      setMyId(null);
    }
    socket.current?.send(JSON.stringify(action));
  }

  const me = game?.players.find((p) => p.id === myId) ?? null;
  return { game, cards, me, connected, error, online, send };
}
