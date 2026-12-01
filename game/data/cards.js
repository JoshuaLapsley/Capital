// Every card in the game, one block per card.
//
// Each card has:
//   id          a short name the code uses (lowercase, no spaces)
//   name        the name printed on the card
//   deck        which deck it belongs to: "starting", "stables", "bank", "year 0-4", "year 5-8" or "year 9+"
//   type        "action" or "battle"
//   cost        the number in the circle on the card, or null if there isn't one
//   copies      how many of this card are in its deck
//               (for starting cards: how many each player starts with)
//   whenGained  what happens when you get the card
//   whenPlayed  what happens when you play the card
//   image       where the picture is, inside this project folder
//
// whenGained and whenPlayed each have two parts:
//   text     exactly what's printed on the card, for people to read
//   effects  the same thing as a list of steps, for the game to carry out, in order
//            (an empty list [] means nothing happens)
//
// ---------------------------------------------------------------------------------------------
// KINDS OF EFFECT
// ---------------------------------------------------------------------------------------------
//
// Resources and cards
//   { type: "gain", resource: "coins", amount: 2 }   gain coins or food
//   { type: "pay", resource: "coins", amount: 2 }    pay coins or food (you must have enough)
//   { type: "draw", amount: 1 }                      draw cards from your deck
//
// Battle
//   { type: "strength", amount: 1 }                  add to your strength in a battle
//
// Moving units
//   { type: "moveTotal", totalSpaces: 5 }            move your units, up to 5 spaces in total, split however you like
//   { type: "moveTotal", totalSpaces: 20, units: 2 } the same, but with at most 2 units
//   { type: "moveAnywhere", units: 1 }               move a unit to any space on the board
//   { type: "moveUnits", units: 2, spaces: 5 }       move up to 2 units, each up to 5 spaces
//   { type: "sendUnit", from: "...", to: "..." }     move one unit from one place straight to another
//
//   Places used so far (note: "capital" and "yourCapitalSpace" are different places):
//     "yourVillage"        your own village
//     "yourCapitalSpace"   your own space in the capital
//     "capital"            the capital
//     "barracks"           The Barracks building
//
// Trashing (removing a card from the game)
//   { type: "trashThis" }                            trash the card being played
//   { type: "trashFromHand", then: [...] }           trash a card of your choice from your hand;
//                                                    if you did, the "then" steps happen
//
// Choices and conditions
//   { type: "optional", effects: [...] }             "You may...": the player chooses whether to do these steps.
//                                                    If any step can't be done (e.g. not enough coins to pay),
//                                                    none of them happen.
//   { type: "forEach", count: "...", effects: [...] }   do the steps once for each thing counted
//
//   Things forEach can count so far:
//     "buildingsWithYourUnits"   buildings that have at least one of your units in them
//     "yourUnitsInBarracks"      your own units inside The Barracks
//   { type: "ifGainedInDraft", then: [...], otherwise: [...] }
//                                                    one set of steps if the card was gained in the draft,
//                                                    the other set if it was gained any other time
//
// Buying
//   { type: "buyCard", from: "stables" }             choose a card from a stock (e.g. the Stables), pay its cost,
//                                                    and it goes into your discard pile
//
//   { type: "gainFromTrash" }                        choose a card from the trash and gain it for free
//                                                    (it goes into your discard pile)
//
// Investments (bought at the Bank)
//   { type: "gainInvestment", card: "small_investment" }
//                                                    take an investment from the Bank and set it aside in
//                                                    front of you for the rest of the game (one of each kind)
//   { type: "investment", coinsPerYear: 3 }          (on the investment card) at the end of every year,
//                                                    put 3 coins on this card
//   { type: "collectInvestment" }                    choose one of your investments and take the coins off it
//
// Exchanging
//   { type: "exchange", give: "coins", get: "food", rate: 2 }
//                                                    the player chooses how many coins to spend;
//                                                    for each one they get 2 food (e.g. the Bakery)
//
// Special
//   { type: "playThis" }                             play this card straight away (used in "When gained")
//   { type: "setAside", until: "endOfYear", whileSetAside: "..." }
//                                                    put the card to one side until the end of the year;
//                                                    while it's there, a rule changes
//
// New kinds get added to this list as we meet cards that need them.
// ---------------------------------------------------------------------------------------------

module.exports = [
  // ---------- Starting cards ----------
  {
    id: "horse",
    name: "Horse",
    deck: "starting",
    type: "action",
    cost: null,
    copies: 3, // per player
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a total of 5 spaces.",
      effects: [{ type: "moveTotal", totalSpaces: 5 }],
    },
    image: "Cards/Starting Cards/Horse (1).png",
  },
  {
    id: "mine",
    name: "Mine",
    deck: "starting",
    type: "action",
    cost: null,
    copies: 1, // per player
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+2 Coins",
      effects: [{ type: "gain", resource: "coins", amount: 2 }],
    },
    image: "Cards/Starting Cards/Mine (1).png",
  },
  {
    id: "rake",
    name: "Rake",
    deck: "starting",
    type: "action",
    cost: null,
    copies: 1, // per player
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+2 Food",
      effects: [{ type: "gain", resource: "food", amount: 2 }],
    },
    image: "Cards/Starting Cards/Rake (1).png",
  },
  {
    id: "sword",
    name: "Sword",
    deck: "starting",
    type: "battle",
    cost: null,
    copies: 1, // per player
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Strength",
      effects: [{ type: "strength", amount: 1 }],
    },
    image: "Cards/Starting Cards/Sword.png",
  },

  // ---------- Stables cards (bought at the Stables building) ----------
  {
    id: "colt",
    name: "Colt",
    deck: "stables",
    type: "action",
    cost: 3,
    copies: 5, // in the Stables
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a total of 12 spaces.",
      effects: [{ type: "moveTotal", totalSpaces: 12 }],
    },
    image: "Cards/Stables/Colt.png",
  },
  {
    id: "stallion",
    name: "Stallion",
    deck: "stables",
    type: "action",
    cost: 5,
    copies: 5, // in the Stables
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a total of 15 spaces.",
      effects: [{ type: "moveTotal", totalSpaces: 15 }],
    },
    image: "Cards/Stables/Stallion.png",
  },
  {
    id: "clydesdale",
    name: "Clydesdale",
    deck: "stables",
    type: "action",
    cost: 8,
    copies: 5, // in the Stables
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a total of 18 spaces.",
      effects: [{ type: "moveTotal", totalSpaces: 18 }],
    },
    image: "Cards/Stables/Clydesdale.png",
  },
  {
    id: "mare",
    name: "Mare",
    deck: "stables",
    type: "action",
    cost: 8,
    copies: 5, // in the Stables
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move two units a total of 20 spaces.",
      effects: [{ type: "moveTotal", totalSpaces: 20, units: 2 }],
    },
    image: "Cards/Stables/Mare.png",
  },
  {
    id: "mustang",
    name: "Mustang",
    deck: "stables",
    type: "action",
    cost: 10,
    copies: 5, // in the Stables
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a unit anywhere.",
      effects: [{ type: "moveAnywhere", units: 1 }],
    },
    image: "Cards/Stables/Mustang.png",
  },


  // ---------- Bank cards (investments) ----------
  {
    id: "small_investment",
    name: "Small Investment",
    deck: "bank",
    type: "action",
    cost: 8,
    copies: 4, // in the Bank: one for each player
    // Investments never go into a deck: buying one at the Bank sets it aside in front of you for the
    // rest of the game (see "gainInvestment" in effects.js), and coins build up on it every year.
    whenGained: {
      text: "If you don't have a Small Investment in play, play this, or else return this to the bank.",
      effects: [],
    },
    whenPlayed: {
      text: "Set this card aside, for the rest of the game at the end of a year, put 3 coins on here.",
      effects: [{ type: "investment", coinsPerYear: 3 }],
    },
    image: "Cards/Bank/Small_Investment.png",
  },
  {
    id: "large_investment",
    name: "Large Investment",
    deck: "bank",
    type: "action",
    cost: 15,
    copies: 4, // in the Bank: one for each player
    // Investments never go into a deck: buying one at the Bank sets it aside in front of you for the
    // rest of the game (see "gainInvestment" in effects.js), and coins build up on it every year.
    whenGained: {
      text: "If you don't have a Large Investment in play, play this, or else return this to the bank.",
      effects: [],
    },
    whenPlayed: {
      text: "Set this card aside, for the rest of the game at the end of a year, put 5 coins on here.",
      effects: [{ type: "investment", coinsPerYear: 5 }],
    },
    image: "Cards/Bank/Large_Investment.png",
  },

  // ---------- Year 0-4 cards ----------
  {
    id: "buggy",
    name: "Buggy",
    deck: "year 0-4",
    type: "action",
    cost: 1,
    copies: 3,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move 2 units 5 spaces.",
      effects: [{ type: "moveUnits", units: 2, spaces: 5 }],
    },
    image: "Cards/0-4/Buggy.png",
  },
  {
    id: "dungeon",
    name: "Dungeon",
    deck: "year 0-4",
    type: "action",
    cost: 1,
    copies: 1,
    whenGained: {
      text: "If you gain this during the draft, +5 Coins. If you gained this any other time, +2 Cards.",
      effects: [
        {
          type: "ifGainedInDraft",
          then: [{ type: "gain", resource: "coins", amount: 5 }],
          otherwise: [{ type: "draw", amount: 2 }],
        },
      ],
    },
    whenPlayed: {
      text: "—",
      effects: [],
    },
    image: "Cards/0-4/Dungeon.png",
  },
  {
    id: "express_pass",
    name: "Express Pass",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Food. Set this aside, while this is set aside, you do not pay the wild cost.",
      effects: [
        { type: "gain", resource: "food", amount: 1 },
        { type: "setAside", until: "endOfYear", whileSetAside: "noWildCost" },
      ],
    },
    image: "Cards/0-4/Express_Pass.png",
  },
  {
    id: "golden_sword",
    name: "Golden Sword",
    deck: "year 0-4",
    type: "battle",
    cost: 2,
    copies: 3,
    whenGained: {
      text: "+3 Coins.",
      effects: [{ type: "gain", resource: "coins", amount: 3 }],
    },
    whenPlayed: {
      text: "You may pay 2 Coins for +2 Strength and +2 Food.",
      effects: [
        {
          type: "optional",
          effects: [
            { type: "pay", resource: "coins", amount: 2 },
            { type: "strength", amount: 2 },
            { type: "gain", resource: "food", amount: 2 },
          ],
        },
      ],
    },
    image: "Cards/0-4/Golden_Sword.png",
  },
  {
    id: "grain_sack",
    name: "Grain Sack",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 5,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+4 Food.",
      effects: [{ type: "gain", resource: "food", amount: 4 }],
    },
    image: "Cards/0-4/Grain_Sack.png",
  },
  {
    id: "guide",
    name: "Guide",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Coin for each unique building you have a unit in.",
      effects: [
        {
          type: "forEach",
          count: "buildingsWithYourUnits",
          effects: [{ type: "gain", resource: "coins", amount: 1 }],
        },
      ],
    },
    image: "Cards/0-4/Guide.png",
  },
  {
    id: "hand_saw",
    name: "Hand Saw",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Card, +1 Coin",
      effects: [
        { type: "draw", amount: 1 },
        { type: "gain", resource: "coins", amount: 1 },
      ],
    },
    image: "Cards/0-4/Hand_Saw.png",
  },
  {
    id: "long_sword",
    name: "Long Sword",
    deck: "year 0-4",
    type: "battle",
    cost: 2,
    copies: 5,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+2 Strength.",
      effects: [{ type: "strength", amount: 2 }],
    },
    image: "Cards/0-4/Long_Sword.png",
  },
  {
    id: "mead",
    name: "Mead",
    deck: "year 0-4",
    type: "action",
    cost: 3,
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Card, +2 Food",
      effects: [
        { type: "draw", amount: 1 },
        { type: "gain", resource: "food", amount: 2 },
      ],
    },
    image: "Cards/0-4/Mead.png",
  },
  {
    id: "morning_star",
    name: "Morning Star",
    deck: "year 0-4",
    type: "battle",
    cost: 1,
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+1 Strength, +1 Coin, +1 Food",
      effects: [
        { type: "strength", amount: 1 },
        { type: "gain", resource: "coins", amount: 1 },
        { type: "gain", resource: "food", amount: 1 },
      ],
    },
    image: "Cards/0-4/Morning_Star.png",
  },
  {
    id: "pickaxe",
    name: "Pickaxe",
    deck: "year 0-4",
    type: "action",
    cost: 4,
    copies: 5,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+4 Coins.",
      effects: [{ type: "gain", resource: "coins", amount: 4 }],
    },
    image: "Cards/0-4/Pickaxe.png",
  },
  {
    id: "potato",
    name: "Potato",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 2,
    whenGained: {
      text: "+12 Food.",
      effects: [{ type: "gain", resource: "food", amount: 12 }],
    },
    whenPlayed: {
      text: "—",
      effects: [],
    },
    image: "Cards/0-4/Potato.png",
  },
  {
    id: "quiver",
    name: "Quiver",
    deck: "year 0-4",
    type: "battle",
    cost: 3,
    copies: 1,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+2 Cards, then you may trash this for +2 Strength.",
      effects: [
        { type: "draw", amount: 2 },
        {
          type: "optional",
          effects: [
            { type: "trashThis" },
            { type: "strength", amount: 2 },
          ],
        },
      ],
    },
    image: "Cards/0-4/Quiver.png",
  },
  {
    id: "race_horse",
    name: "Race Horse",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 3,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Move a unit 10 spaces.",
      effects: [{ type: "moveUnits", units: 1, spaces: 10 }],
    },
    image: "Cards/0-4/Race_Horse.png",
  },
  {
    id: "rusty_sword",
    name: "Rusty Sword",
    deck: "year 0-4",
    type: "battle",
    cost: 1, // the card image doesn't show a cost yet; it should be 1
    copies: 2,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "You may trash a card from your hand for +1 Strength.",
      effects: [
        {
          type: "optional",
          effects: [
            { type: "trashFromHand", then: [{ type: "strength", amount: 1 }] },
          ],
        },
      ],
    },
    image: "Cards/0-4/Rusty_Sword.png",
  },
  {
    id: "scraps",
    name: "Scraps",
    deck: "year 0-4",
    type: "action",
    cost: 3,
    copies: 3,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "Trash a card from your hand, +2 Coins if you did.",
      effects: [
        { type: "trashFromHand", then: [{ type: "gain", resource: "coins", amount: 2 }] },
      ],
    },
    image: "Cards/0-4/Scraps.png",
  },
  {
    id: "shovel",
    name: "Shovel",
    deck: "year 0-4",
    type: "action",
    cost: 2,
    copies: 3,
    whenGained: {
      text: "—",
      effects: [],
    },
    whenPlayed: {
      text: "+2 Coins, +3 Food",
      effects: [
        { type: "gain", resource: "coins", amount: 2 },
        { type: "gain", resource: "food", amount: 3 },
      ],
    },
    image: "Cards/0-4/Shovel.png",
  },
  {
    id: "sketchy_wagon",
    name: "Sketchy Wagon",
    deck: "year 0-4",
    type: "action",
    cost: 1,
    copies: 2,
    whenGained: {
      text: "Play This.",
      effects: [{ type: "playThis" }],
    },
    whenPlayed: {
      text: "Move a unit from your village to your capital space.",
      effects: [{ type: "sendUnit", from: "yourVillage", to: "yourCapitalSpace" }],
    },
    image: "Cards/0-4/Sketchy_Wagon.png",
  },
  {
    id: "trumpet",
    name: "Trumpet",
    deck: "year 0-4",
    type: "battle",
    cost: 3,
    copies: 2,
    whenGained: {
      text: "You may pay 2 Coins, if you did, move a unit in the capital to The Barracks.",
      effects: [
        {
          type: "optional",
          effects: [
            { type: "pay", resource: "coins", amount: 2 },
            { type: "sendUnit", from: "capital", to: "barracks" },
          ],
        },
      ],
    },
    whenPlayed: {
      text: "For each unit inside The Barracks, +1 Strength and +1 Card.",
      effects: [
        {
          type: "forEach",
          count: "yourUnitsInBarracks", // only your own units count
          effects: [
            { type: "strength", amount: 1 },
            { type: "draw", amount: 1 },
          ],
        },
      ],
    },
    image: "Cards/0-4/Trumpet.png",
  },
];
