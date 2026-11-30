// A small dot: green when a player is connected, grey when they're not.

export function OnlineDot({ online }: { online: boolean }) {
  return <span className={`dot ${online ? "on" : ""}`} title={online ? "online" : "offline"} />;
}
