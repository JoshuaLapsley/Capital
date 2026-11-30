// A player's coins, food and power, on one line.

interface ResourcesProps {
  coins: number;
  food: number;
  power: number;
}

export function Resources({ coins, food, power }: ResourcesProps) {
  return (
    <div>
      🪙 {coins} · 🍞 {food} · ⚡ {power}
    </div>
  );
}
