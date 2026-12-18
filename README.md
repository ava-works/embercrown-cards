[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ava-works/embercrown-cards/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ava-works/embercrown-cards/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Embercrown — 96 Cards, 12 Rivals, 4 Modes

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-FF2D78)](https://make.fun/bounty/best-card-game-20261218-0000)

Built for the [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) bounty on make.fun.

A deck-building card duel league in the browser. Beat twelve rivals up the
ladder, draft one of their cards after every win, and take the crown from
Queen Isolde.

## The game

- **96 cards** — 4 factions (▲ Ember, ◆ Tide, ✿ Thorn, ★ Star) × 24 cards,
  told apart by colour and shape, in four rarities up to legendary.
- **8 effect kinds** — strike, guard, burn, draw, heal, weaken, surge, rally.
- **12 rivals** with distinct personalities (aggressive, guardian, trickster,
  balanced, royal). Each commits to a plan before your turn and the intent
  banner forecasts it live — incoming damage, your shield, HP you would
  lose, plus Weak/Burn/rival gains — recomputed after every card you play,
  so shield, weaken, or race it with exact numbers.
- **Faction Surges** — play 3 cards of one faction in a turn for a bonus,
  with a live surge-progress row (Ember 2/3) on the table.
- **Counter wheel** — Ember > Thorn > Star > Tide > Ember: playing into your
  counter deals +2 damage.
- **4 modes** — Campaign ladder with stars, unlocks, and a League Champion
  ending (ladder progression is Campaign-only), Quick Duel, endless
  Gauntlet, and a seeded Daily Duel. Plus a 96-card collection browser.
- **Verified balance** — `node sim.mjs` runs 480 seeded greedy-player duels
  (80% wins, 6.2 turns average, no stalls) and asserts the intent forecast
  equals the resolved damage every turn (0 mismatches in 2,531 turns).
- Keyboard (1–8 to play, Space to end turn) and mouse, synthesised sound,
  progress saved locally. No network, no build step.

## Run it

Serve `game/` with any static server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
```

**To reproduce the hand-in:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

**Deliverables:** `main.ts` (Node 22, standard library only),
`vendor/makefun-game.ts` from the kit unchanged, `game/` static files,
`screenshots/` (4 real renders), `LICENSE` (MIT).

## Source layout

- `game/src/cards.js` — the 96-card pool, factions, counter wheel
- `game/src/rivals.js` — the 12-rival ladder and their decks
- `game/src/battle.js` — duel engine: turns, energy, statuses, surges
- `game/src/ai.js` — rival personalities and committed intent plans
- `game/src/screens.js` — title, table, victory/draft, defeat, collection
- `game/src/main.js` — modes, input, draft picks, screenshot states
- `game/src/audio.js`, `game/src/fx.js`, `game/src/progress.js`, `game/src/rng.js`
