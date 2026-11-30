// What's happened in the game, newest first.

const LINES_SHOWN = 30;

export function GameLog({ lines }: { lines: string[] }) {
  const newestFirst = [...lines].reverse().slice(0, LINES_SHOWN);

  return (
    <section className="panel">
      <h2>Log</h2>
      <ul className="log">
        {newestFirst.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
