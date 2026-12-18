// Embercrown entry point: screens, modes (campaign, quick, gauntlet,
// daily), keyboard + mouse play, draft picks, and screenshot states.
import { CARD_POOL, CARD_BY_ID, STARTER_DECK } from "./cards.js";
import { RIVALS, rivalDeck } from "./rivals.js";
import { newBattle, playCard, endPlayerTurn, rivalStep, finishRivalTurn,
  canAfford, spendForCard, refreshIntent, log } from "./battle.js";
import { titleScreen, battleScreen, endScreen, collectionScreen } from "./screens.js";
import { loadProgress, saveProgress, recordWin, recordLoss } from "./progress.js";
import { makeRng, dailySeed, shuffle } from "./rng.js";
import { sfx } from "./audio.js";
import { floater, surgeBanner, confettiBurst, hurtShake } from "./fx.js";

const app = document.getElementById("app");
const progress = loadProgress(STARTER_DECK);
const shot = new URLSearchParams(location.search).get("shot");
let view = "title";
let battle = null;
let mode = "campaign";
let rivalIndex = 0;
let draftChoices = [];
let gauntletStreak = 0;
let gauntletHp = 34;
let collectionFilter = "all";
let busy = false;

const MODE_LABEL = {
  campaign: "⚔ Campaign duel",
  quick: "🎲 Quick duel",
  gauntlet: "♾ Gauntlet duel",
  daily: "☀ Daily duel",
};

function render() {
  if (view === "title") app.innerHTML = titleScreen(progress);
  else if (view === "battle") app.innerHTML = battleScreen(battle, MODE_LABEL[mode]);
  else if (view === "collection") {
    app.innerHTML = collectionScreen(CARD_POOL, progress.deck, collectionFilter);
  }
}
function startDuel(index, seed, playerHp = 34) {
  rivalIndex = index;
  const rivalDef = { ...RIVALS[index] };
  if (mode === "gauntlet") {
    rivalDef.hp += gauntletStreak * 3;
    rivalDef.title += ` · streak ${gauntletStreak}`;
  }
  battle = newBattle({
    rivalDef,
    playerDeck: progress.deck,
    rivalDeckIds: rivalDeck(RIVALS[index], CARD_POOL),
    rng: makeRng(seed ?? (Date.now() % 2147483647)),
    playerHp,
  });
  view = "battle";
  busy = false;
  render();
}
function applyEvents(events) {
  for (const ev of events) {
    if (ev.type === "played") {
      sfx.play();
      log(battle, `${ev.who === "player" ? "You play" : battle.rivalDef.name + " plays"} ` +
        `<b>${ev.card.name}</b>.`);
    }
    if (ev.type === "damage" && (ev.amount || ev.blocked)) {
      const anchor = document.getElementById(
        ev.target === "rival" ? "rival-portrait" : "player-portrait");
      floater(anchor, ev.amount ? `-${ev.amount}` : `⛨ blocked`,
        ev.target === "rival" ? "#ffd75e" : "#ff9a8a");
      hurtShake(anchor);
      sfx.hit(ev.amount >= 9);
    }
    if (ev.type === "heal" && ev.amount) {
      floater(document.getElementById(
        ev.who === "player" ? "player-portrait" : "rival-portrait"),
        `+${ev.amount} ♥`, "#8fe08a");
      sfx.heal();
    }
    if (ev.type === "shield") sfx.shield();
    if (ev.type === "counter") { sfx.counter();
      surgeBanner(`COUNTER +${ev.amount}`); }
    if (ev.type === "surge") { sfx.surge(); surgeBanner(ev.label.toUpperCase()); }
    if (ev.type === "status") {
      floater(document.getElementById(
        ev.target === "rival" ? "rival-portrait" : "player-portrait"),
        ev.label, "#c9a0e8");
    }
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function playerPlays(index) {
  if (busy || !battle || !canAfford(battle, index)) return;
  busy = true;
  spendForCard(battle, index);
  applyEvents(playCard(battle, "player", index));
  render();
  await wait(240);
  busy = false;
  if (battle.over) finishDuel();
}
async function playerEndsTurn() {
  if (busy || !battle || battle.phase !== "player" || battle.over) return;
  busy = true;
  applyEvents(endPlayerTurn(battle));
  render();
  await wait(650);
  while (!battle.over) {
    const events = rivalStep(battle);
    if (!events) break;
    applyEvents(events);
    render();
    await wait(720);
  }
  if (!battle.over) {
    applyEvents(finishRivalTurn(battle));
    log(battle, `Your move. ${battle.rivalDef.name} intends: <b>${battle.intent.text}</b>.`);
  }
  render();
  busy = false;
  if (battle.over) finishDuel();
}
function rollDraft() {
  const rng = makeRng((Date.now() % 2147483647) + rivalIndex * 977);
  const ceiling = 10 + rivalIndex * 2; // deeper rivals drop deeper cards
  const candidates = CARD_POOL.filter((c) => {
    const n = Number(c.id.split("-")[1]);
    return n >= 4 && n <= ceiling + 8;
  });
  draftChoices = shuffle(rng, candidates).slice(0, 3);
}
function finishDuel() {
  const won = battle.winner === "player";
  let stars = 0;
  const champion = won && mode === "campaign" && rivalIndex === 11;
  if (!shot) {
    if (won) stars = recordWin(progress, rivalIndex, battle.player.hp,
      battle.player.maxHp, mode === "campaign");
    else recordLoss(progress);
    if (mode === "gauntlet") {
      if (won) { gauntletStreak += 1; gauntletHp = Math.min(34, battle.player.hp + 8); }
      else {
        progress.gauntletBest = Math.max(progress.gauntletBest, gauntletStreak);
        saveProgress(progress);
      }
    }
    if (mode === "daily" && won) {
      progress.dailyWon = new Date().toDateString();
      saveProgress(progress);
    }
  } else stars = 3;
  draftChoices = [];
  if (won && !champion) rollDraft();
  view = "end";
  app.innerHTML = endScreen({
    won, rival: RIVALS[rivalIndex], stars, stats: battle.stats,
    draft: draftChoices, modeLabel: MODE_LABEL[mode], champion,
    streak: mode === "gauntlet" ? gauntletStreak : undefined,
  });
  if (won) { sfx.win(); confettiBurst(); } else sfx.lose();
}
function nextDuel() {
  if (mode === "campaign" && rivalIndex === 11 && battle.winner === "player") {
    view = "title"; render(); return; // champion: no Queen rematch loop
  }
  if (mode === "campaign") startDuel(Math.min(11, rivalIndex + (battle.winner === "player" ? 1 : 0)));
  else if (mode === "gauntlet" && battle.winner === "player") {
    startDuel(Math.floor(Math.random() * 12), undefined, gauntletHp);
  } else if (mode === "gauntlet") { gauntletStreak = 0; gauntletHp = 34; startDuel(Math.floor(Math.random() * 12)); }
  else if (mode === "daily") startDuel(dailySeed() % 12, dailySeed());
  else startDuel(Math.floor(Math.random() * 12));
}

app.addEventListener("click", (event) => {
  const rivalBtn = event.target.closest("[data-rival]");
  const modeBtn = event.target.closest("[data-mode]");
  const handBtn = event.target.closest("[data-hand]");
  const draftBtn = event.target.closest("[data-draft]");
  const actionBtn = event.target.closest("[data-action]");
  const filterBtn = event.target.closest("[data-filter]");
  if (rivalBtn && !rivalBtn.disabled) {
    mode = "campaign";
    startDuel(Number(rivalBtn.dataset.rival));
  } else if (modeBtn) {
    mode = modeBtn.dataset.mode;
    if (mode === "campaign") startDuel(Math.min(11, progress.unlocked - 1));
    else if (mode === "quick") startDuel(Math.floor(Math.random() * 12));
    else if (mode === "gauntlet") { gauntletStreak = 0; gauntletHp = 34; startDuel(Math.floor(Math.random() * 12)); }
    else if (mode === "daily") startDuel(dailySeed() % 12, dailySeed());
    else if (mode === "collection") { view = "collection"; render(); }
  } else if (handBtn && !handBtn.disabled) {
    playerPlays(Number(handBtn.dataset.hand));
  } else if (event.target.closest("#end-turn")) {
    playerEndsTurn();
  } else if (draftBtn) {
    const card = draftChoices[Number(draftBtn.dataset.draft)];
    if (card && !shot) {
      progress.deck.push(card.id);
      saveProgress(progress);
      sfx.draft();
    }
    nextDuel();
  } else if (filterBtn) {
    collectionFilter = filterBtn.dataset.filter;
    render();
  } else if (actionBtn) {
    if (actionBtn.dataset.action === "title") { view = "title"; render(); }
    if (actionBtn.dataset.action === "again") nextDuel();
  }
});
document.addEventListener("keydown", (event) => {
  if (view !== "battle") return;
  if (event.key >= "1" && event.key <= "8") playerPlays(Number(event.key) - 1);
  if (event.key === " " || event.key === "Enter") { event.preventDefault(); playerEndsTurn(); }
  if (event.key === "Escape") { view = "title"; render(); }
});

// Deterministic screenshot states: real renders of real game states.
function shotState(name) {
  if (name === "title") {
    progress.unlocked = 8;
    progress.wins = 14; progress.losses = 5; progress.gauntletBest = 6;
    progress.stars = { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 2, 6: 1 };
    view = "title"; render(); return;
  }
  mode = "campaign";
  if (name === "cover") {
    startDuel(6, 20261218);
    battle.turn = 5; battle.energy = 4; battle.energyMax = 4;
    battle.rivalEnergyMax = 4;
    battle.player.hp = 26; battle.player.shield = 6; battle.player.strength = 1;
    battle.rival.hp = 21; battle.rival.burn = 2; battle.rival.shield = 4;
    battle.rival.lastFaction = "thorn";
    battle.player.lastFaction = "ember";
    battle.player.hand = ["ember-18", "tide-13", "thorn-18", "star-15", "ember-8", "tide-14"];
    battle.rival.hand = ["star-16", "star-8", "tide-13", "star-4"];
    battle.playedThisTurn = [CARD_BY_ID["ember-6"], CARD_BY_ID["ember-3"]];
    battle.rivalPlayed = [CARD_BY_ID["thorn-10"]];
    refreshIntent(battle);
    battle.log = [`Sable intends <b>${battle.intent.text}</b> — counter her Thorn with Ember (+2), or shield up.`];
    render(); return;
  }
  if (name === "victory" || name === "defeat") {
    startDuel(name === "victory" ? 7 : 11, 777);
    battle.stats = { cardsPlayed: 23, damageDealt: 58, damageTaken: 19, surges: 3, counters: 5 };
    battle.player.hp = name === "victory" ? 27 : 0;
    battle.rival.hp = name === "victory" ? 0 : 9;
    battle.winner = name === "victory" ? "player" : "rival";
    battle.over = true;
    finishDuel();
    if (name === "victory") {
      draftChoices = [CARD_BY_ID["ember-21"], CARD_BY_ID["star-23"], CARD_BY_ID["tide-19"]];
      app.innerHTML = endScreen({ won: true, rival: RIVALS[7], stars: 3,
        stats: battle.stats, draft: draftChoices, modeLabel: MODE_LABEL.campaign });
    }
  }
}
if (shot) shotState(shot); else render();
