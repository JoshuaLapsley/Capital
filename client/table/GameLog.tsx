// The "Log" tab: what's happened in the game, newest first.

const LINES_SHOWN = 200;

export function GameLog({ lines }: { lines: string[] }) {
  const newestFirst = [...lines].reverse().slice(0, LINES_SHOWN);

  return (
    <section className="panel">
      <ul className="log">
        {newestFirst.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
