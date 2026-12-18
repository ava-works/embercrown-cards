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

// Plain-words forecast of the committed plan for the intent banner.
// The rival's cards stay frozen once committed, but the numbers are
// re-simulated after every player action: your last faction feeds the
// counter wheel, Weak on the rival cuts every hit, your shield absorbs
// the total, and caps (shield 30, burn 12, heal at max HP) plus the
// rival's own faction surge all change what actually lands.
export function describeIntent(state, plan) {
  const rival = state.rival, player = state.player;
  // Rival turn opens with shield halving, then its burn tick.
  let rivalShield = Math.floor(rival.shield / 2);
  let rivalHp = rival.hp;
  if (rival.burn > 0) {
    const blocked = Math.min(rivalShield, rival.burn);
    rivalShield -= blocked;
    rivalHp -= rival.burn - blocked;
  }
  let damage = 0, heal = 0, shieldGain = 0, weak = 0, strengthGain = 0;
  let burnTotal = player.burn, burnAdded = 0;
  let strength = rival.strength;
  const factionCount = {};
  if (rivalHp > 0) {
    for (const id of plan) {
      const c = CARD_BY_ID[id];
      const hit = (base) => Math.max(0, base + strength +
        counterBonus(c.faction, player.lastFaction) - rival.weak);
      if (c.kind === "strike") damage += hit(c.power);
      if (c.kind === "burn") {
        damage += hit(c.power);
        burnAdded += Math.ceil(c.power / 2);
        burnTotal = Math.min(12, burnTotal + Math.ceil(c.power / 2));
      }
      if (c.kind === "draw" || c.kind === "weaken" || c.kind === "surge" ||
          c.kind === "rally") {
        damage += hit(c.power + (c.kind === "draw" || c.kind === "weaken" ? 2 : 3));
      }
      if (c.kind === "weaken") weak = Math.max(weak, c.power);
      if (c.kind === "guard") {
        const before = rivalShield;
        rivalShield = Math.min(30, rivalShield + c.power);
        shieldGain += rivalShield - before;
      }
      if (c.kind === "heal") {
        const healed = Math.min(c.power, rival.maxHp - rivalHp);
        rivalHp += healed; heal += healed;
        const before = rivalShield;
        rivalShield = Math.min(30, rivalShield + Math.ceil(c.power / 2));
        shieldGain += rivalShield - before;
      }
      if (c.kind === "rally") { strength += c.power; strengthGain += c.power; }
      factionCount[c.faction] = (factionCount[c.faction] || 0) + 1;
      if (factionCount[c.faction] === 3) {
        if (c.faction === "ember") damage += 6;
        if (c.faction === "tide") {
          const healed = Math.min(4, rival.maxHp - rivalHp);
          rivalHp += healed; heal += healed;
        }
        if (c.faction === "thorn") {
          const before = rivalShield;
          rivalShield = Math.min(30, rivalShield + 10);
          shieldGain += rivalShield - before;
        }
      }
    }
  }
  const lose = Math.min(player.hp, Math.max(0, damage - player.shield));
  const text = damage > 0
    ? `Incoming ${damage} · Shield ${player.shield} · Lose ${lose}`
    : "No attack incoming";
  const detail = [];
  if (weak) detail.push(`Weak ${weak} on you`);
  if (burnAdded) detail.push(`Burn ${burnTotal} on you`);
  if (shieldGain) detail.push(`Rival shield +${shieldGain}`);
  if (heal) detail.push(`Rival heal ${heal}`);
  if (strengthGain) detail.push(`Rival strength +${strengthGain}`);
  if (rivalHp <= 0) detail.push("Burn finishes them first");
  return { text, detail: detail.join(" · "), damage, lose,
    shield: player.shield, rivalShield: shieldGain, heal,
    burn: burnTotal, weak, cards: plan.length };
}
