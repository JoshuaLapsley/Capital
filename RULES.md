# Capital: Rules

Every rule has a status:

- **Decided**: settled.
- **Draft**: a proposal or placeholder to playtest and change freely.
- **Open**: a question to answer before this part gets built.

Rules marked *(in game)* are already enforced by the code in
`server/game.ts`, with tests in `server/game.test.ts`. The numbers are in
`shared/rules.ts`. When you change a rule here, change its status too.

---

## 1. Overview

**Draft.** Each player leads a village. Over the years you gather resources,
take actions at the buildings in town, and build up **power**.

## 2. Resources

**Decided** *(in game)*. Every player has three resources:

| Resource | What it's for |
|---|---|
| Coins | Paying for actions, e.g. buying power at the Bank |
| Food | ? |
| Power | Winning the game (see section 7) |

**Draft** *(in game)*: players start with 20 coins, 20 food and 0 power.
These are placeholders.

**Open:**
- How do you gain coins?
- How do you gain and spend food?
- Can you lose power?

## 3. Components

These come from the tabletop simulator version.

| Component | Count | Notes |
|---|---|---|
| Board | 1 | 30×30 tiles of road, wild and water. See `boards/original.json`. |
| Buildings | 9 | Blacksmith, Market, Midden, Stables, City Center, Bakery, Bank, Barracks, School |
| Player villages | 4 | Each joins the roads at a 2×2 connector on one edge of the board |
| Village track | 1 per player | Runs from *Village* to *Capital* |
| Pawns | per player | One large group (15) and several small groups (4) |
| Start deck | 24 cards | |
| Year decks | 3 | Years 0–4, Years 5–8, Years 9+ |
| Market row | 5 face-up cards | |
| Bank cards / tokens | ? / 500 | |
| Stables deck | 5 horse cards | |
| Combat deck | 25 cards | |

**Open:**
- What does each pawn group stand for (workers, soldiers, population)?
- What is the village track for now that power decides the winner?
- What do the Start deck and the Year decks contain?

## 4. Setup

**Draft.**
1. Each player takes a village connector (player 1–4), their starting
   resources (section 2), and their pawns.
2. Put each player's village marker on the *Village* end of their track.
3. Set every building's actions to 2.
4. Shuffle each deck. Deal 5 cards to the market row.
5. The year starts at 0. Choose a first player at random.

**Decided** *(in game)*: each player shuffles their own starting deck
(section 8). Drawing the first hand is part of year 0 starting (section 5).

## 5. A Year (one round)

**Decided** *(in game)*:
- The game is played in years, starting at year 0.
- **Start of each year:** every player discards their hand and draws 5 new
  cards, and every building goes back to 2 actions.
- **During the year:** players take turns in order. On your turn you take
  one action (section 6) or **pass**. Once you pass, you're done for the
  rest of the year and are skipped.
- **The year ends** when every player has passed.

**Draft** *(in game)*: the first player moves one seat clockwise each year.

**Draft (not in game yet).** Fuller version of the year, with three phases:

1. **Event.** Draw one card from the year deck for the current year
   (Years 0–4, 5–8 or 9+) and resolve it.
2. **Actions.** Starting with the first player and going clockwise, each
   player takes **one action** on their turn (see section 6) or **passes**.
   A player who passes takes no more actions this year. The phase ends when
   every player has passed.
3. **Upkeep.**
   - Each player pays 1 food for every 4 pawns they have (rounded up).
     A player who can't pay loses pawns until they can.
   - Reset every building's actions to 2.
   - Add 1 to the year. Pass the first-player role clockwise.


## 6. Taking an Action

**Decided** *(in game)*. On your turn you do **one** of these:
1. **Play a card** from your hand. Apply its effect, then put it in your
   discard pile.
2. **Take a building action.**
3. **Pass** for the rest of the year.

Then play passes to the next player who hasn't passed. If you can't afford
an action, you can't take it, and you can still choose something else.

**Decided** *(in game)*. Each building has **2 actions per year**, shared by
all players. Using a building uses up one of its actions. At 0, nobody can
use it until the next year.

**Open:**
- Does a player need a pawn at or next to a building to use it?
- How do pawns move along the roads?

### Building actions

| Building | Cost | Effect | Status |
|---|---|---|---|
| Bank | 10 coins | Gain 1 power | **Decided** *(in game)* |
| Bakery | 2 coins | Gain 3 food | Draft |
| Market | Card's price in coins | Take a card from the market row, then refill the row | Draft |
| City Center | 10 coins + 10 food | Move your village marker 1 space toward Capital | Draft |
| Blacksmith | ? | ? | Open |
| Midden | ? | ? | Open |
| Stables | ? | Probably take a horse card | Open |
| Barracks | ? | ? (no action counter in the simulator) | Open |
| School | ? | ? (no action counter in the simulator) | Open |

## 7. Winning

**Decided** *(in game)*. The first player to reach **10 power** wins the
game.

**Draft** *(in game)*: the game ends immediately when someone reaches 10.
The other option is to end it at the end of that year, which gives the
others a last chance, but then two players could both pass 10 and we'd need
a tiebreak.

## 8. Cards

**Decided** *(in game)*. Every player has their own **deck**, **hand** and
**discard pile**, as in Dominion.
- Your hand is secret. Other players only see how many cards you hold.
- Nobody, including you, sees the order of your deck, only how many cards
  are in it.
- Discard piles are public.
- When you need to draw and your deck is empty, shuffle your discard pile
  to make a new deck. If both are empty, you stop drawing.

**Draft** *(in game)*: placeholder starting deck of 10 cards. The cards are
defined in `shared/cards.ts`.

| Card | Count | Effect |
|---|---|---|
| Gold | 7 | +2 coins |
| Bread | 3 | +2 food |

**Open:**
- The real starting cards.
- How do you get new cards? (Buying from the Market? Year decks?)
- Can cards be removed from your deck (the Trash pile)?
- What other kinds of card effects are there, beyond gaining resources?

---

## Open questions (summary)

- The real starting cards, and how to gain new ones.
- Starting coins, food and power (placeholders: 20 / 20 / 0).
- What food is for.
- What pawns are, and how they move on the board.
- What the Blacksmith, Midden, Stables, Barracks and School do.
- What the shared decks do: Start, Year, Market, Bank, Stables and Combat.
- How combat works, and between whom.
- What the Trash pile is used for (discarded cards?).
- What the village track is for.

## Change log

- 2026-11-27: First draft, built from the tabletop simulator layout.
- 2026-11-27: Resources are food, water and power. Reaching 10 power wins.
- 2026-11-27: Resources are coins, food and power (no water). Bank: spend
  10 coins for 1 power. Placeholder dice roll replaced by "one action or
  end your turn".
- 2026-11-27: Each player has a deck, hand and discard pile. On your turn:
  play a card, take a building action, or pass. Buildings have 2 actions
  per year. Each year: discard your hand, draw 5. The year ends when
  everyone has passed. Placeholder deck: 7 Gold, 3 Bread.
