// Twelve rivals up the league ladder. Each has a face, a home faction, a
// personality the AI plays by, and a taunt — so you can read their intent
// and counter it. Later rivals run stronger decks and more health.
export const RIVALS = [
  { name: "Pip", title: "the Tavern Regular", face: "P", faction: "thorn",
    hp: 24, style: "balanced", power: 0,
    taunt: "First round's on me — if you last that long." },
  { name: "Marla", title: "the Net-Mender", face: "M", faction: "tide",
    hp: 27, style: "guardian", power: 1,
    taunt: "I've mended worse tears than you." },
  { name: "Fenn", title: "the Spark Juggler", face: "F", faction: "ember",
    hp: 28, style: "aggro", power: 2,
    taunt: "Catch! No? Then burn." },
  { name: "Odile", title: "the Hedge Witch", face: "O", faction: "thorn",
    hp: 31, style: "trickster", power: 3,
    taunt: "The briars already know your name." },
  { name: "Cass", title: "the Harbor Shark", face: "C", faction: "tide",
    hp: 33, style: "aggro", power: 4,
    taunt: "Every tide brings me something to eat." },
  { name: "Rurik", title: "the Forge-Born", face: "R", faction: "ember",
    hp: 36, style: "guardian", power: 5,
    taunt: "Steel remembers. So do I." },
  { name: "Sable", title: "the Star Reader", face: "S", faction: "star",
    hp: 38, style: "trickster", power: 6,
    taunt: "I read your defeat this morning. Twice." },
  { name: "Bram", title: "the Thorn Warden", face: "B", faction: "thorn",
    hp: 41, style: "guardian", power: 7,
    taunt: "No one passes the hedge. No one." },
  { name: "Vex", title: "the Ash Duelist", face: "V", faction: "ember",
    hp: 43, style: "aggro", power: 8,
    taunt: "Your crown would look better as cinders." },
  { name: "Liora", title: "the Tidecaller", face: "L", faction: "tide",
    hp: 46, style: "trickster", power: 9,
    taunt: "The sea always collects its debts." },
  { name: "Orin", title: "the Zenith Knight", face: "O", faction: "star",
    hp: 49, style: "balanced", power: 10,
    taunt: "Kneel, or be eclipsed." },
  { name: "Queen Isolde", title: "the Embercrown", face: "♛", faction: "star",
    hp: 54, style: "royal", power: 11,
    taunt: "Twelve challengers. Twelve empty chairs." },
];

// A rival's deck: mostly home faction, stronger cards as power rises.
// Deterministic per rival so the ladder is fair and learnable.
export function rivalDeck(rival, pool) {
  const home = pool.filter((c) => c.faction === rival.faction);
  const others = pool.filter((c) => c.faction !== rival.faction);
  const lo = Math.min(16, rival.power);
  const deck = [];
  for (let i = 0; i < 13; i++) deck.push(home[(lo + i * 2) % 24].id);
  for (let i = 0; i < 5; i++) deck.push(others[(rival.power * 7 + i * 11) % others.length].id);
  // Late-ladder tuning: swap slow heals for pressure so the top chairs
  // threaten instead of stalling. First matching copy only.
  const swaps = {
    "Vex": [["ember-20", "ember-7"], ["tide-17", "ember-7"]],
    "Orin": [["thorn-22", "thorn-18"]],
    "Queen Isolde": [["star-11", "star-6"]],
  }[rival.name] || [];
  for (const [from, to] of swaps) {
    const at = deck.indexOf(from);
    if (at >= 0) deck[at] = to;
  }
  return deck;
}
export const STYLE_LABEL = {
  aggro: "Aggressive — strikes first, guards rarely",
  guardian: "Guardian — shields up, wins the long game",
  trickster: "Trickster — draws, weakens, burns",
  balanced: "Balanced — answers whatever you do",
  royal: "Royal — every trick in the book",
};
