// The buildings, and the actions a player can take at each one.
//
// On your turn you can take ONE building action instead of playing a card.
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
//
// Each action has:
//   id        a short name the code uses
//   label     what the button says
//   effects   the steps, in order (a "pay" step first means you must be able to afford it)

module.exports = [
  {
    id: "midden",
    name: "Midden",
    actions: [], // TODO
  },
  {
    id: "bank",
    name: "Bank",
    actions: [], // TODO
  },
  {
    id: "stables",
    name: "Stables",
    actions: [], // TODO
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
          // TODO: gain a citizen (needs units on the board). For now you just pay.
        ],
      },
    ],
  },
  {
    id: "market",
    name: "Market",
    actions: [], // TODO
  },
  {
    id: "bakery",
    name: "Bakery",
    actions: [], // TODO
  },
];
