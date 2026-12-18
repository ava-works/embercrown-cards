// Saved progress: ladder unlocks, stars, drafted deck, gauntlet best.
// Stored locally; the game needs no account and no network.
const KEY = "embercrown-progress-v1";
export function loadProgress(starterDeck) {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data.deck) && data.deck.length >= 12) return data;
    }
  } catch { /* fresh start below */ }
  return { unlocked: 1, stars: {}, deck: starterDeck.slice(),
    wins: 0, losses: 0, gauntletBest: 0, dailyWon: "" };
}
export function saveProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
export function recordWin(progress, rivalIndex, hpLeft, maxHp, campaign = true) {
  progress.wins += 1;
  const stars = hpLeft >= maxHp * 0.66 ? 3 : hpLeft >= maxHp * 0.33 ? 2 : 1;
  // Ladder stars and unlocks are Campaign-only: beating a late rival in
  // Quick, Gauntlet, or Daily must not open the whole ladder.
  if (campaign) {
    progress.stars[rivalIndex] = Math.max(progress.stars[rivalIndex] || 0, stars);
    progress.unlocked = Math.max(progress.unlocked, Math.min(12, rivalIndex + 2));
  }
  saveProgress(progress);
  return stars;
}
export function recordLoss(progress) {
  progress.losses += 1;
  saveProgress(progress);
}
