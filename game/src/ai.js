// Rival brain. Each personality scores the same hand differently, then
// commits to a plan BEFORE your turn: the intent banner shows that exact
// plan, so you can shield, weaken, or race it. No hidden plays.
import { CARD_BY_ID, counterBonus } from "./cards.js";

function cardScore(card, rival, player, style) {
  const lethal = player.hp + player.shield <= card.power + 4;
  let score = card.power / Math.max(1, card.cost);
  const w = {
    aggro: { strike: 2.2, burn: 1.9, rally: 1.6, surge: 1.5, weaken: 1.1,
      draw: 1.0, guard: 0.35, heal: 0.3 },
    guardian: { guard: 2.3, heal: 1.9, weaken: 1.5, strike: 1.1, draw: 1.0,
      rally: 0.9, burn: 0.8, surge: 0.8 },
    trickster: { draw: 2.1, weaken: 1.9, burn: 1.7, surge: 1.5, strike: 1.2,
      rally: 1.1, guard: 0.8, heal: 0.8 },
    balanced: { strike: 1.4, guard: 1.3, heal: 1.2, draw: 1.2, weaken: 1.2,
      burn: 1.2, surge: 1.1, rally: 1.1 },
    royal: { strike: 1.7, guard: 1.5, heal: 1.4, draw: 1.5, weaken: 1.5,
      burn: 1.5, surge: 1.4, rally: 1.4 },
  }[style] || {};
  score *= w[card.kind] || 1;
  if (card.kind === "heal" && rival.hp > rival.maxHp * 0.75) score *= 0.25;
  if (card.kind === "guard" && rival.shield > 14) score *= 0.4;
  if (lethal && (card.kind === "strike" || card.kind === "burn")) score *= 3;
  score += counterBonus(card.faction, player.lastFaction) * 0.8;
  return score;
}

// Greedy plan within the energy budget, best score first. Returns card
// ids in play order; the battle executes exactly these.
export function planRivalTurn(state) {
  const { rival, player } = state;
  let energy = state.rivalEnergyMax;
  const hand = rival.hand.map((id) => CARD_BY_ID[id]);
  const ranked = hand.slice().sort((a, b) =>
    cardScore(b, rival, player, state.rivalDef.style) -
    cardScore(a, rival, player, state.rivalDef.style));
  const plan = [];
  for (const card of ranked) {
    if (card.cost <= energy) { plan.push(card.id); energy -= card.cost; }
  }
  // Play cheap setup (rally/surge/draw) before the big strikes land.
  const order = { rally: 0, surge: 1, draw: 2, weaken: 3, burn: 4,
    strike: 5, guard: 6, heal: 7 };
  plan.sort((a, b) => order[CARD_BY_ID[a].kind] - order[CARD_BY_ID[b].kind]);
  return plan;
}

// Plain-words summary of the committed plan for the intent banner.
export function describeIntent(state, plan) {
  let damage = 0, shield = 0, heal = 0, burn = 0, cards = plan.length;
  let strength = state.rival.strength;
  for (const id of plan) {
    const c = CARD_BY_ID[id];
    const hit = (base) => Math.max(0, base + strength +
      counterBonus(c.faction, state.player.lastFaction) - state.rival.weak);
    if (c.kind === "strike") damage += hit(c.power);
    if (c.kind === "burn") { damage += hit(c.power); burn += Math.ceil(c.power / 2); }
    if (c.kind === "draw" || c.kind === "weaken" || c.kind === "surge" ||
        c.kind === "rally") damage += hit(c.power + (c.kind === "draw" || c.kind === "weaken" ? 2 : 3));
    if (c.kind === "guard") shield += c.power;
    if (c.kind === "heal") { heal += c.power; shield += Math.ceil(c.power / 2); }
    if (c.kind === "rally") strength += c.power;
  }
  const parts = [];
  if (damage) parts.push(`Strike ${damage}`);
  if (burn) parts.push(`Burn ${burn}`);
  if (shield) parts.push(`Shield ${shield}`);
  if (heal) parts.push(`Heal ${heal}`);
  if (!parts.length) parts.push("Waits and watches");
  return { text: parts.join(" · "), damage, shield, heal, burn, cards };
}
