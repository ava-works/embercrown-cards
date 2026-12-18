// Duel engine: turns, energy, shield, burn, weaken, strength, faction
// surges and the counter wheel. Pure state + events; rendering lives in
// screens.js, rival choices in ai.js.
import { CARD_BY_ID, FACTIONS, counterBonus } from "./cards.js";
import { shuffle } from "./rng.js";
import { planRivalTurn, describeIntent } from "./ai.js";

function fighter(hp, deckIds, rng) {
  return {
    hp, maxHp: hp, shield: 0, burn: 0, weak: 0, strength: 0,
    deck: shuffle(rng, deckIds), hand: [], discard: [], lastFaction: null,
  };
}
export function newBattle({ rivalDef, playerDeck, rivalDeckIds, rng, playerHp = 34 }) {
  const state = {
    rivalDef, rng, turn: 1, phase: "player", over: false, winner: null,
    player: fighter(playerHp, playerDeck, rng),
    rival: fighter(rivalDef.hp, rivalDeckIds, rng),
    energy: 3, energyMax: 3, rivalEnergyMax: 3,
    playedThisTurn: [], rivalPlayed: [], log: [],
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, surges: 0, counters: 0 },
    plan: [], intent: null,
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.rival, 5);
  refreshIntent(state);
  log(state, `${rivalDef.name} ${rivalDef.title} takes the far chair. ` +
    `Reduce them to <b>0 HP</b> to win.`);
  return state;
}
export function log(state, html) {
  state.log.push(html);
  if (state.log.length > 4) state.log.shift();
}
export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.hand.length >= 8) return;
    if (!side.deck.length) {
      if (!side.discard.length) { hurt(state, side, 2, "fatigue"); continue; }
      side.deck = shuffle(state.rng, side.discard);
      side.discard = [];
    }
    side.hand.push(side.deck.pop());
  }
}
function hurt(state, side, amount, source) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  const through = amount - blocked;
  side.hp = Math.max(0, side.hp - through);
  if (side === state.player) state.stats.damageTaken += through;
  else state.stats.damageDealt += through;
  return { type: "damage", target: side === state.player ? "player" : "rival",
    amount: through, blocked, source };
}
function checkEnd(state) {
  if (state.rival.hp <= 0) { state.over = true; state.winner = "player"; }
  else if (state.player.hp <= 0) { state.over = true; state.winner = "rival"; }
  if (state.over) state.phase = "over";
  return state.over;
}
export function refreshIntent(state) {
  state.plan = planRivalTurn(state);
  state.intent = describeIntent(state, state.plan);
}
// Committed rival cards stay frozen; only the forecast numbers move,
// recomputed after each player card so the banner never goes stale.
export function forecastIntent(state) {
  state.intent = describeIntent(state, state.plan);
}

// Play one card from a hand. Returns animation events for the UI.
export function playCard(state, who, handIndex) {
  const me = who === "player" ? state.player : state.rival;
  const foe = who === "player" ? state.rival : state.player;
  const id = me.hand[handIndex];
  if (!id || state.over) return [];
  const card = CARD_BY_ID[id];
  me.hand.splice(handIndex, 1);
  me.discard.push(id);
  const events = [{ type: "played", who, card }];
  const damaging = card.kind !== "guard" && card.kind !== "heal";
  const counter = damaging ? counterBonus(card.faction, foe.lastFaction) : 0;
  const hit = (base) => Math.max(0, base + me.strength + counter - me.weak);
  if (counter && who === "player") state.stats.counters += 1;
  switch (card.kind) {
    case "strike": events.push(hurt(state, foe, hit(card.power), card.name)); break;
    case "burn":
      events.push(hurt(state, foe, hit(card.power), card.name));
      foe.burn = Math.min(12, foe.burn + Math.ceil(card.power / 2));
      events.push({ type: "status", target: who === "player" ? "rival" : "player",
        label: `Burn ${foe.burn}` });
      break;
    case "guard": me.shield = Math.min(30, me.shield + card.power);
      events.push({ type: "shield", who, amount: card.power }); break;
    case "heal": {
      const healed = Math.min(card.power, me.maxHp - me.hp);
      me.hp += healed;
      me.shield = Math.min(30, me.shield + Math.ceil(card.power / 2));
      events.push({ type: "heal", who, amount: healed }); break;
    }
    case "draw": events.push(hurt(state, foe, hit(card.power + 2), card.name));
      drawCards(state, me, 1); break;
    case "weaken": events.push(hurt(state, foe, hit(card.power + 2), card.name));
      foe.weak = Math.max(foe.weak, card.power);
      events.push({ type: "status", target: who === "player" ? "rival" : "player",
        label: `Weak ${foe.weak}` });
      break;
    case "surge": events.push(hurt(state, foe, hit(card.power + 3), card.name));
      if (who === "player") state.energy += 1; break;
    case "rally": events.push(hurt(state, foe, hit(card.power + 3), card.name));
      me.strength += card.power;
      events.push({ type: "status", target: who, label: `Strength ${me.strength}` });
      break;
  }
  if (counter) events.push({ type: "counter", who, amount: counter });
  me.lastFaction = card.faction;
  const played = who === "player" ? state.playedThisTurn : state.rivalPlayed;
  played.push(card);
  if (who === "player") state.stats.cardsPlayed += 1;
  // Faction surge: third card of one faction in a single turn.
  const sameFaction = played.filter((c) => c.faction === card.faction).length;
  if (sameFaction === 3) {
    events.push({ type: "surge", who, faction: card.faction,
      label: FACTIONS[card.faction].surge });
    if (who === "player") state.stats.surges += 1;
    if (card.faction === "ember") events.push(hurt(state, foe, 6, "Ember Surge"));
    if (card.faction === "tide") { drawCards(state, me, 2);
      me.hp = Math.min(me.maxHp, me.hp + 4); }
    if (card.faction === "thorn") me.shield = Math.min(30, me.shield + 10);
    if (card.faction === "star") { drawCards(state, me, 1);
      if (who === "player") state.energy += 2; }
  }
  checkEnd(state);
  if (who === "player" && !state.over) forecastIntent(state);
  return events;
}

function startOfTurn(state, who) {
  const me = who === "player" ? state.player : state.rival;
  const events = [];
  me.shield = Math.floor(me.shield / 2); // shield fades: no stall walls
  if (me.burn > 0) {
    events.push(hurt(state, me, me.burn, "burn"));
    log(state, `${who === "player" ? "You burn" : state.rivalDef.name + " burns"} for <b>${me.burn}</b>.`);
    me.burn = Math.max(0, me.burn - 1);
  }
  checkEnd(state);
  return events;
}

// Player ends: draw up, then the rival executes its committed plan one
// card at a time (UI animates each step), draws, and commits a new plan.
export function endPlayerTurn(state) {
  state.player.weak = 0; // weaken lasts through the weakened side's turn
  drawCards(state, state.player, 2);
  state.phase = "rival";
  state.rivalPlayed = [];
  return startOfTurn(state, "rival");
}
export function rivalStep(state) {
  if (state.over || !state.plan.length) return null;
  const id = state.plan.shift();
  const index = state.rival.hand.indexOf(id);
  if (index < 0) return rivalStep(state);
  return playCard(state, "rival", index);
}
export function finishRivalTurn(state) {
  drawCards(state, state.rival, 2);
  state.rival.weak = 0;
  state.turn += 1;
  state.energyMax = Math.min(6, 3 + Math.floor((state.turn - 1) / 2));
  state.rivalEnergyMax = state.energyMax;
  state.energy = state.energyMax;
  state.playedThisTurn = [];
  state.phase = "player";
  const events = startOfTurn(state, "player");
  refreshIntent(state);
  return events;
}
export function canAfford(state, handIndex) {
  const card = CARD_BY_ID[state.player.hand[handIndex]];
  return card && card.cost <= state.energy && state.phase === "player" && !state.over;
}
export function spendForCard(state, handIndex) {
  state.energy -= CARD_BY_ID[state.player.hand[handIndex]].cost;
}
