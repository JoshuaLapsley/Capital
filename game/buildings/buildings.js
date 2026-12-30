// The buildings, and the actions a player can take at each one.
//
// On your turn you can take ONE building action instead of playing a card, if you have a unit inside the building.
// Each building can only be used a limited number of times per year (settings.buildingActionsPerYear),
// shared by all players. The count is kept per building, so a card could add more uses later.
//
// An action is written just like a card's effects: a list of steps, carried out by effects.js.
// (So anything a card can do, a building action can do too.)
//
// Each building has:
//   id        a short name the code uses
//   name      the name shown on the board
//   actions   what you can do there; an empty list means its actions aren't built yet
//   sells     (optional) the cards for sale there, shown on the building
//   showsTrash (optional) true = a "View trash" button on the building
//
// Each action has:
//   id        a short name the code uses
//   label     what the button says
//   effects   the steps, in order (a "pay" step first means you must be able to afford it)

module.exports = [
  {
    id: "midden",
    name: "Midden",
    showsTrash: true, // a "View trash" button on the building, to look before choosing
    actions: [
      {
        id: "middenTrash",
        label: "Trash a card from your hand.",
        effects: [
          { type: "trashFromHand"},
        ],
      },
      {
        id: "gainFromTrash",
        label: "Gain a card from the trash for free.",
        // The player chooses a card from the trash; it goes into their discard pile.
        effects: [{ type: "gainFromTrash" }],
      },
    ],
  },
  {
    id: "bank",
    name: "Bank",
    sells: "bank", // the investments (see the "bank" cards in cards.js)
    actions: [
      {
        id: "smallInvestment",
        label: "Buy a small investment (8 coins, grows 3 a year)",
        // You can only have one Small Investment; it stays in front of you for the rest of the game.
        effects: [
          { type: "pay", resource: "coins", amount: 8 },
          { type: "gainInvestment", card: "small_investment" },
        ],
      },
      {
        id: "largeInvestment",
        label: "Buy a large investment (15 coins, grows 5 a year)",
        effects: [
          { type: "pay", resource: "coins", amount: 15 },
          { type: "gainInvestment", card: "large_investment" },
        ],
      },
      {
        id: "collect",
        label: "Take the coins off an investment",
        effects: [{ type: "collectInvestment" }],
      },
    ],
  },
  {
    id: "stables",
    name: "Stables",
    sells: "stables", // the cards for sale here (see the "stables" cards in cards.js)
    actions: [
      {
        id: "buy",
        label: "Buy a horse",
        // The player chooses one of the Stables' cards, pays its cost, and it goes into their discard pile.
        effects: [{ type: "buyCard", from: "stables" }],
      },
    ],
  },
  {
    id: "city_center",
    name: "City Center",
    actions: [
      {
        id: "power",
        label: "Pay 10 coins for 1 power",
        effects: [
          { type: "pay", resource: "coins", amount: 10 },
          { type: "gain", resource: "power", amount: 1 },
        ],
      },
      {
        id: "citizen",
        label: "Pay 4 coins for a citizen",
        effects: [
          { type: "pay", resource: "coins", amount: 4 },
          { type: "gainUnit" }, // it appears in your village
        ],
      },
    ],
  },
  {
    id: "market",
    name: "Market",
    sells: "market", // 5 cards from the Year 0-4 deck, replaced when bought (see market.js)
    actions: [
      {
        id: "buy",
        label: "Buy a card",
        // Exactly like the Stables: choose a card, pay its cost, it goes into your discard pile.
        effects: [{ type: "buyCard", from: "market" }],
      },
    ],
  },
  {
    id: "bakery",
    name: "Bakery",
    actions: [
      {
        id: "bake",
        label: "Spend coins for food (each coin gives 2 food)",
        // The player is asked how many coins to spend.
        effects: [{ type: "exchange", give: "coins", get: "food", rate: 2 }],
      },
    ],
  },
  {
    id: "blackSmith",
    name: "Blacksmith",
    actions: [
      {
        id: "draw1",
        label: "Pay 2 coins for 1 card",
        effects: [
          { type: "pay", resource: "coins", amount: 2 },
          { type: "draw", amount: 1 },
        ],
      },
      {
        id: "draw2",
        label: "Pay 5 coins for 2 cards",
        effects: [
          { type: "pay", resource: "coins", amount: 5 },
          { type: "draw", amount: 2 },
        ],
      },
      {
        id: "draw3",
        label: "Pay 8 coins for 3 cards",
        effects: [
          { type: "pay", resource: "coins", amount: 8 },
          { type: "draw", amount: 3 },
        ],
      },
    ], 
  },
];
