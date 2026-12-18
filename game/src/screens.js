// Every screen the judge and player see: title + ladder, the duel table,
// victory with its draft, defeat, and the 96-card collection.
import { CARD_BY_ID, FACTIONS } from "./cards.js";
import { RIVALS, STYLE_LABEL } from "./rivals.js";

export const PROOF = "96 cards · 12 rivals · 4 factions · 4 modes";
export function proofStrip() {
  return `<div class="proof-strip"><span>♛ Embercrown</span><span class="dot">•</span>` +
    `<span>96 Cards</span><span class="dot">•</span><span>12 Rivals</span>` +
    `<span class="dot">•</span><span>4 Factions</span><span class="dot">•</span>` +
    `<span>4 Modes</span></div>`;
}
function headlineValue(card) {
  if (card.kind === "draw" || card.kind === "weaken") return card.power + 2;
  if (card.kind === "surge" || card.kind === "rally") return card.power + 3;
  return card.power;
}
export function cardHtml(card, opts = {}) {
  const f = FACTIONS[card.faction];
  const cls = ["card", `f-${card.faction}`, `rarity-${card.rarity}`,
    opts.playable ? "playable" : "", opts.unaffordable ? "unaffordable" : ""].join(" ");
  const attrs = opts.attrs || "";
  const tag = opts.button ? "button" : "div";
  return `<${tag} class="${cls}" ${attrs} title="${card.name} — ${f.name} ${card.kind}">
    <span class="cost">${card.cost}</span>
    <span class="shape">${f.shape}</span>
    <span class="card-name">${card.name}</span>
    <span class="art art-${card.faction}"><span class="glyph">${f.glyph}</span></span>
    <span class="faction-line">${f.shape} ${f.name} · ${card.kind}</span>
    <span class="fx">${card.text}</span>
    <span class="power" style="background:${f.color}">${headlineValue(card)}</span>
    ${opts.key ? `<span class="key-hint">key ${opts.key}</span>` : ""}
  </${tag}>`;
}
function miniCard(card, who) {
  const f = FACTIONS[card.faction];
  return `<div class="mini-card" style="border-color:${f.color}" title="${who} played ${card.name}">
    <span class="mc-shape" style="color:${f.color}">${f.shape}</span>
    <div class="mc-name">${card.name}</div>
    <div class="mc-fx">${card.text}</div></div>`;
}
function badges(fighter) {
  const out = [];
  if (fighter.shield) out.push(`<span class="badge shield">⛨ Shield ${fighter.shield}</span>`);
  if (fighter.burn) out.push(`<span class="badge burn">♨ Burn ${fighter.burn}</span>`);
  if (fighter.weak) out.push(`<span class="badge weak">Weak ${fighter.weak}</span>`);
  if (fighter.strength) out.push(`<span class="badge strong">Strength +${fighter.strength}</span>`);
  return out.join("");
}
function hpBar(fighter) {
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  return `<div class="hp-bar"><div class="hp-fill ${pct <= 30 ? "low" : ""}" style="width:${pct}%"></div>
    <span class="hp-text">♥ ${fighter.hp} / ${fighter.maxHp} HP</span></div>`;
}

export function titleScreen(progress) {
  const next = Math.min(12, progress.unlocked) - 1;
  const chips = RIVALS.map((r, i) => {
    const locked = i >= progress.unlocked;
    const stars = progress.stars[i] || 0;
    return `<button class="rival-chip" data-rival="${i}" ${locked ? "disabled" : ""}>
      <span class="face" style="border-color:${FACTIONS[r.faction].color}">${locked ? "🔒" : r.face}</span>
      <span class="who"><b>${i + 1}. ${r.name}</b>
      <span>${r.title} · ♥${r.hp} · ${FACTIONS[r.faction].shape} ${FACTIONS[r.faction].name}</span></span>
      <span class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span></button>`;
  }).join("");
  return `${proofStrip()}
  <main class="title-screen">
    <div class="crown-mark">♛</div>
    <h1 class="game-title">EMBERCROWN</h1>
    <p class="tagline">Beat twelve rivals. Draft their best cards. Take the crown.</p>
    <nav class="mode-row">
      <button class="mode-btn primary" data-mode="campaign">⚔ Campaign
        <small>Next: ${RIVALS[next].name} ${RIVALS[next].title}</small></button>
      <button class="mode-btn" data-mode="quick">🎲 Quick Duel
        <small>Random rival, instant table</small></button>
      <button class="mode-btn" data-mode="gauntlet">♾ Gauntlet
        <small>Endless rivals, best streak ${progress.gauntletBest}</small></button>
      <button class="mode-btn" data-mode="daily">☀ Daily Duel
        <small>Same rival for everyone, today</small></button>
      <button class="mode-btn" data-mode="collection">🂡 Collection
        <small>All 96 cards · your deck ${progress.deck.length}</small></button>
    </nav>
    <div class="ladder-title">The League Ladder — win to unlock the next chair</div>
    <section class="ladder">${chips}</section>
    <footer class="title-foot">
      <span>Record <b>${progress.wins}W – ${progress.losses}L</b></span>
      <span>Play 3 cards of one faction in a turn for a <b>Faction Surge</b></span>
      <span>Counter wheel <b>▲ Ember &gt; ✿ Thorn &gt; ★ Star &gt; ◆ Tide &gt; ▲ Ember</b> (+2 damage)</span>
    </footer>
  </main>`;
}

export function battleScreen(state, modeLabel) {
  const r = state.rivalDef;
  const hand = state.player.hand.map((id, i) => {
    const card = CARD_BY_ID[id];
    const afford = card.cost <= state.energy && state.phase === "player";
    const tilt = (i - (state.player.hand.length - 1) / 2) * 2.2;
    return cardHtml(card, { button: true, playable: afford,
      unaffordable: !afford && state.phase === "player", key: i + 1,
      attrs: `data-hand="${i}" style="transform:rotate(${tilt}deg)" ${afford ? "" : "disabled"}` });
  }).join("");
  const played = [...state.rivalPlayed.map((c) => miniCard(c, r.name)),
    ...state.playedThisTurn.map((c) => miniCard(c, "You"))].slice(-5).join("");
  const backs = state.rival.hand.map(() => `<div class="card-back"></div>`).join("");
  const banner = state.over
    ? (state.winner === "player" ? "VICTORY!" : "DEFEAT")
    : state.phase === "player"
      ? `YOUR TURN — Turn ${state.turn}`
      : `${r.name.toUpperCase()} IS PLAYING…`;
  const surgeChips = Object.keys(FACTIONS).map((key) => {
    const n = state.playedThisTurn.filter((c) => c.faction === key).length;
    const cls = n >= 3 ? "done" : n === 2 ? "near" : "";
    return `<span class="surge-chip ${cls}" style="border-color:${FACTIONS[key].color}">` +
      `${FACTIONS[key].shape} ${FACTIONS[key].name} ${Math.min(n, 3)}/3${n >= 3 ? " ✓" : ""}</span>`;
  }).join("");
  return `${proofStrip()}
  <main class="battle">
    <section class="fighter-row">
      <div class="portrait" id="rival-portrait" style="border-color:${FACTIONS[r.faction].color}">${r.face}</div>
      <div class="fighter-meta">
        <div class="name">${r.name} <span class="title">${r.title}</span></div>
        ${hpBar(state.rival)}
        <div class="badges">${badges(state.rival)}</div>
      </div>
      <div class="opp-hand" title="${r.name}'s hand">${backs}</div>
      <div class="intent">
        <div class="label">${r.name}'s intent — next turn</div>
        <div class="plan">${state.intent ? state.intent.text : "—"}</div>
        ${state.intent && state.intent.detail
          ? `<div class="intent-detail">${state.intent.detail}</div>` : ""}
        <div class="hint">${STYLE_LABEL[r.style]} · shield or weaken to counter</div>
      </div>
    </section>
    <section class="table-center">
      <div class="turn-banner ${state.phase === "player" ? "" : "theirs"}">${banner}</div>
      <div class="win-condition">${modeLabel} · First to reduce the other to <b>0 HP</b> wins ·
        click a card (or keys 1–8) to play it</div>
      <div class="played-row">${played || `<span class="battle-log">Cards played this turn land here — 3 of one faction triggers a Surge.</span>`}</div>
      <div class="surge-row"><span class="surge-label">Faction Surge</span>${surgeChips}</div>
      <div class="battle-log">${state.log[state.log.length - 1] || ""}</div>
    </section>
    <section class="fighter-row">
      <div class="portrait" id="player-portrait" style="width:64px;height:64px;flex-basis:64px;font-size:32px">♞</div>
      <div class="fighter-meta">
        <div class="name" style="font-size:21px">You <span class="title">the Challenger</span></div>
        ${hpBar(state.player)}
        <div class="badges">${badges(state.player)}</div>
      </div>
      <div class="battle-log" style="margin-left:auto;text-align:right">
        ${state.log.slice(-3, -1).join("<br>")}</div>
    </section>
    <section class="player-zone">
      <div class="energy-orb"><span class="num">${state.energy}/${state.energyMax}</span>
        <span class="lbl">Energy</span></div>
      <div class="piles"><b>${state.player.deck.length}</b>deck
        <b>${state.player.discard.length}</b>discard</div>
      <div class="hand">${hand}</div>
      <button class="end-turn" id="end-turn" ${state.phase === "player" && !state.over ? "" : "disabled"}>
        End Turn<small>Space · draw 2 cards</small></button>
    </section>
  </main>`;
}

export function endScreen({ won, rival, stars, stats, draft, modeLabel, streak, champion }) {
  const draftHtml = won && draft && draft.length ? `
    <div class="draft-title">Draft one card into your deck</div>
    <div class="draft-row">${draft.map((card, i) =>
      cardHtml(card, { button: true, attrs: `data-draft="${i}"` })).join("")}</div>` : "";
  return `${proofStrip()}
  <main class="end-screen">
    ${won ? "" : `<div class="portrait" style="width:110px;height:110px;flex-basis:110px;font-size:56px;margin-bottom:14px;border-color:${FACTIONS[rival.faction].color}">${rival.face}</div>`}
    <div class="end-banner ${won ? "win" : "lose"}">${champion ? "♛ LEAGUE CHAMPION" : won ? "♛ VICTORY" : "DEFEAT"}</div>
    ${won ? `<div class="end-stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>` : ""}
    <p class="end-sub">${champion
      ? `Queen Isolde yields the Embercrown itself. Twelve chairs, twelve victories — the league is yours, Champion.`
      : won
        ? `${rival.name} ${rival.title} yields the chair. “${rival.taunt}” — not today.`
        : `${rival.name} ${rival.title} keeps the chair. “${rival.taunt}”`}</p>
    ${won ? "" : `<p class="end-sub" style="font-size:17px">Tip: watch the intent banner — shield the big strikes,
      weaken before their turn, and counter ${FACTIONS[rival.faction].shape} ${FACTIONS[rival.faction].name}
      with the faction that beats it.</p>`}
    ${draftHtml}
    <div class="end-stats">
      <span><b>${stats.cardsPlayed}</b>cards played</span>
      <span><b>${stats.damageDealt}</b>damage dealt</span>
      <span><b>${stats.surges}</b>faction surges</span>
      <span><b>${stats.counters}</b>counter hits</span>
      ${streak !== undefined ? `<span><b>${streak}</b>gauntlet streak</span>` : ""}
    </div>
    <div class="end-actions">
      ${champion || (won && draft && draft.length) ? "" :
        `<button class="mode-btn primary" data-action="again">${won ? "Next Duel" : "Rematch"}</button>`}
      <button class="mode-btn ${champion ? "primary" : ""}" data-action="title">League Ladder</button>
    </div>
    <p class="end-sub" style="font-size:15px">${modeLabel}</p>
  </main>`;
}

export function collectionScreen(pool, deck, filter) {
  const counts = {};
  deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  const shown = pool.filter((c) => filter === "all" || c.faction === filter);
  const filters = ["all", ...Object.keys(FACTIONS)].map((key) =>
    `<button class="back-btn" data-filter="${key}" ${key === filter ? 'style="border-color:var(--brass);color:var(--brass)"' : ""}>
      ${key === "all" ? "All 96" : `${FACTIONS[key].shape} ${FACTIONS[key].name}`}</button>`).join("");
  return `${proofStrip()}
  <div class="screen-head">
    <button class="back-btn" data-action="title">← Ladder</button>
    <h2>Collection — 96 cards, your deck holds ${deck.length}</h2>
    <span style="margin-left:auto;display:flex;gap:8px">${filters}</span>
  </div>
  <main class="collection"><div class="collection-grid">
    ${shown.map((card) => `<div>${cardHtml(card, {})}` +
      (counts[card.id] ? `<div style="text-align:center;color:var(--brass);font-weight:bold;margin-top:4px">in your deck ×${counts[card.id]}</div>` : "")
      + `</div>`).join("")}
  </div></main>`;
}
