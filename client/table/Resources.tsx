// A player's coins, food, power and strength, on one line.

interface ResourcesProps {
  coins: number;
  food: number;
  power: number;
  strength: number; // for this year's battle
}

export function Resources({ coins, food, power, strength }: ResourcesProps) {
  return (
    <div>
      🪙 {coins} · 🍞 {food} · ⚡ {power} · ⚔️ {strength}
    </div>
  );
}
