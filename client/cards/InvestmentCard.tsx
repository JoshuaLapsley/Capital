// An investment card, with the number of coins built up on it shown on top of the picture.

import type { Investment } from "../types";
import { CardView } from "./CardView";

interface InvestmentCardProps {
  investment: Investment;
  size?: "normal" | "thumb";
  onClick?: () => void;
  disabled?: boolean;
}

export function InvestmentCard({ investment, size = "normal", onClick, disabled }: InvestmentCardProps) {
  return (
    <div className={`investment ${size}`}>
      <CardView cardId={investment.cardId} size={size} onClick={onClick} disabled={disabled} />
      <span className="coins-on-card" title={`${investment.coins} coins on this card`}>
        🪙 {investment.coins}
      </span>
    </div>
  );
}
