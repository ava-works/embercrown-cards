// Balance + intent-accuracy simulation. A greedy player (always plays
// the most expensive affordable card) fights 480 seeded duels, 40 per
// rival, with the 18-card starter deck. Every turn it also checks the
// intent banner: the forecast shown before End Turn must equal the
// damage the rival's committed plan actually deals, and the forecast
// HP loss must equal the HP the player actually loses to that plan.
// Turns where a fighter dies mid-plan are counted separately, since a
// truncated plan legitimately deals less than forecast.
// Run: node sim.mjs
import { CARD_POOL, CARD_BY_ID, STARTER_DECK, poolCounts } from "./game/src/cards.js";
import { RIVALS, rivalDeck } from "./game/src/rivals.js";
import { newBattle, playCard, endPlayerTurn, rivalStep, finishRivalTurn,
  canAfford, spendForCard } from "./game/src/battle.js";
import { makeRng } from "./game/src/rng.js";

console.log(poolCounts(), "unique names",
  new Set(CARD_POOL.map((c) => c.name)).size, "starter", STARTER_DECK.length);

let wins = 0, turns = 0, stuck = 0;
const perRival = RIVALS.map(() => 0);
let checked = 0, damageMismatch = 0, loseMismatch = 0, truncated = 0;
const examples = [];

for (let g = 0; g < 480; g++) {
  const ri = g % 12;
  const s = newBattle({ rivalDef: RIVALS[ri], playerDeck: STARTER_DECK,
    rivalDeckIds: rivalDeck(RIVALS[ri], CARD_POOL), rng: makeRng(1000 + g) });
  let guard = 0;
  while (!s.over && guard++ < 200) {
    let acted = true;
    while (acted && !s.over) {
      acted = false;
      const idx = s.player.hand.map((id, i) => i).filter((i) => canAfford(s, i))
        .sort((a, b) => CARD_BY_ID[s.player.hand[b]].cost -
          CARD_BY_ID[s.player.hand[a]].cost)[0];
      if (idx !== undefined) {
        spendForCard(s, idx); playCard(s, "player", idx); acted = true;
      }
    }
    if (s.over) break;
    const forecast = { ...s.intent };
    const hpBefore = s.player.hp;
    endPlayerTurn(s); // rival shield halves, rival burn ticks here
    let dealt = 0;
    while (!s.over) {
      const events = rivalStep(s);
      if (!events) break;
      for (const ev of events) {
        if (ev.type === "damage" && ev.target === "player") {
          dealt += ev.amount + ev.blocked;
        }
      }
    }
    const planTruncated = s.over && s.plan.length > 0;
    if (planTruncated) truncated++;
    else {
      checked++;
      if (dealt !== forecast.damage) {
        damageMismatch++;
        if (examples.length < 5) {
          examples.push(`game ${g} turn ${s.turn}: forecast ${forecast.damage}` +
            ` dealt ${dealt} (${forecast.text} / ${forecast.detail})`);
        }
      }
      if (hpBefore - s.player.hp !== forecast.lose) loseMismatch++;
    }
    if (!s.over) finishRivalTurn(s);
  }
  if (guard >= 200) stuck++;
  if (s.winner === "player") { wins++; perRival[ri]++; }
  turns += s.turn;
}

console.log(`greedy player wins ${wins}/480 (${(wins / 4.8).toFixed(1)}%),` +
  ` avg turns ${(turns / 480).toFixed(1)}, stuck ${stuck}`);
console.log("wins per rival (of 40):", perRival.join(" "));
console.log(`intent checked ${checked} turns, damage mismatches ${damageMismatch}` +
  ` (${(100 * damageMismatch / Math.max(1, checked)).toFixed(2)}%),` +
  ` lose mismatches ${loseMismatch}, truncated-by-death ${truncated}`);
for (const line of examples) console.log("  mismatch:", line);
if (stuck || damageMismatch || loseMismatch) process.exit(1);
