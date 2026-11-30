// One card's picture.
//   - Hover over it to see it large.
//   - If you give it an onClick, it becomes a button (e.g. a card you can play or draft).

import { useCards } from "./CardLibrary";

interface CardViewProps {
  cardId: string;
  size?: "normal" | "thumb"; // "thumb" is the small version, e.g. in player panels
  onClick?: () => void;
  disabled?: boolean;
  note?: string; // a small label on the card, e.g. "Battle"
}

export function CardView({ cardId, size = "normal", onClick, disabled, note }: CardViewProps) {
  const { getCard, showPreview } = useCards();
  const card = getCard(cardId);
  if (!card) return null; // the card list hasn't loaded yet

  const picture = (
    <>
      <img src={`/${card.image}`} alt={`${card.name}: ${card.whenPlayed.text}`} draggable={false} />
      {note && <span className="note">{note}</span>}
    </>
  );
  const hover = {
    onMouseEnter: () => showPreview(card.id),
    onMouseLeave: () => showPreview(null),
  };

  // Just a picture.
  if (!onClick) {
    return <div className={`card ${size}`} {...hover}>{picture}</div>;
  }

  // A picture you can click.
  return (
    <button
      className={`card ${size}`}
      disabled={disabled}
      onClick={() => {
        showPreview(null);
        onClick();
      }}
      {...hover}
    >
      {picture}
    </button>
  );
}
