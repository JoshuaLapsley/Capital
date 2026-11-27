// The numbers from RULES.md, in one place. Shared so the browser can show costs
// (e.g. on buttons) while the server enforces them in server/game.ts.

/** Section 2 (Draft): starting amounts, placeholders until decided. */
export const STARTING_RESOURCES = { coins: 20, food: 20, power: 0 };

/** Section 5 (Decided): each year, discard your hand and draw this many cards. */
export const HAND_SIZE = 5;

/** Section 6 (Decided): how many times each building can be used per year. */
export const BUILDING_ACTIONS_PER_YEAR = 2;

/** Section 6 (Decided): the Bank action costs this many coins and gives this much power. */
export const BANK_COST = 10;
export const BANK_POWER = 1;

/** Section 7 (Decided): the first player to reach this much power wins. */
export const POWER_TO_WIN = 10;
