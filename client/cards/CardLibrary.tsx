// Makes two things available to every component on the page, without passing them through props:
//   - the list of all cards, so any component can look up a card by its id
//   - the large preview of whichever card the mouse is over
//
// Wrap the page in <CardLibrary cards={...}> once, then any component inside can call useCards().

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Card } from "../types";
import { CardPreview } from "./CardPreview";

interface CardLibraryValue {
  /** Look up a card by its id. Undefined while the cards are still loading. */
  getCard: (id: string) => Card | undefined;
  /** Show a card large (or pass null to hide the preview). */
  showPreview: (id: string | null) => void;
}

const CardLibraryContext = createContext<CardLibraryValue>({
  getCard: () => undefined,
  showPreview: () => {},
});

export function CardLibrary({ cards, children }: { cards: Record<string, Card>; children: ReactNode }) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const getCard = (id: string) => cards[id];
  const previewCard = previewId ? cards[previewId] : undefined;

  return (
    <CardLibraryContext.Provider value={{ getCard, showPreview: setPreviewId }}>
      {children}
      {previewCard && <CardPreview card={previewCard} />}
    </CardLibraryContext.Provider>
  );
}

/** Use the card list and the preview from any component. */
export function useCards() {
  return useContext(CardLibraryContext);
}
