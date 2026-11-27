// Card definitions. To add a card: give it an id, a name, its text, and what it does.
// Effects are just resource changes for now; more kinds of effect can be added as rules need them.

export interface CardDef {
  name: string;
  text: string; // shown on the card
  effect: { coins?: number; food?: number; power?: number };
}

export const CARDS = {
  // RULES.md section 8 (Draft): placeholder starter cards, replace with real ones.
  gold: { name: "Gold", text: "+2 coins", effect: { coins: 2 } },
  bread: { name: "Bread", text: "+2 food", effect: { food: 2 } },
} satisfies Record<string, CardDef>;

export type CardId = keyof typeof CARDS;

/** RULES.md section 8 (Draft): what each player's deck starts with. */
export const STARTING_DECK: CardId[] = [...Array(7).fill("gold"), ...Array(3).fill("bread")];
