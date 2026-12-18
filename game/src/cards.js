// The 96-card pool: 4 factions x 24 cards. Factions are told apart by
// colour AND shape (triangle, diamond, flower, star), never text alone.
// Every card is generated from named parts with real, playable numbers.
export const FACTIONS = {
  ember: { name: "Ember", shape: "▲", glyph: "♞", color: "#e2543e",
    surge: "Ember Surge: deal 6 damage", beats: "thorn" },
  tide: { name: "Tide", shape: "◆", glyph: "♜", color: "#3e8fe2",
    surge: "Tide Surge: draw 2, heal 4", beats: "ember" },
  thorn: { name: "Thorn", shape: "✿", glyph: "♝", color: "#57b84c",
    surge: "Thorn Surge: gain 10 shield", beats: "star" },
  star: { name: "Star", shape: "★", glyph: "♛", color: "#e8b34b",
    surge: "Star Surge: +2 energy, draw 1", beats: "tide" },
};
export const FACTION_KEYS = Object.keys(FACTIONS);

// Counter wheel: Ember burns Thorn, Thorn chokes Star, Star outshines
// Tide, Tide douses Ember. Playing into your counter deals +2 damage.
export function counterBonus(attackFaction, defenderLastFaction) {
  if (!defenderLastFaction) return 0;
  return FACTIONS[attackFaction].beats === defenderLastFaction ? 2 : 0;
}

const NAME_PARTS = {
  ember: {
    first: ["Cinder", "Pyre", "Ash", "Flint", "Ember", "Coal", "Blaze", "Soot",
      "Kindle", "Forge", "Cinder", "Pyre", "Ash", "Flint", "Ember", "Coal",
      "Blaze", "Soot", "Kindle", "Forge", "Cinder", "Pyre", "Ash", "Ember"],
    second: ["Imp", "Spark", "Dart", "Hound", "Blade", "Whelp", "Guard", "Arrow",
      "Knight", "Lance", "Mage", "Rider", "Captain", "Herald", "Warden", "Archer",
      "Champion", "Duelist", "Pyromancer", "Warlord", "Phoenix", "Dragon", "Titan", "Crown"],
  },
  tide: {
    first: ["Wave", "Pearl", "Brine", "Coral", "Mist", "Shell", "Current", "Foam",
      "Harbor", "Lagoon", "Wave", "Pearl", "Brine", "Coral", "Mist", "Shell",
      "Current", "Foam", "Harbor", "Lagoon", "Wave", "Pearl", "Brine", "Coral"],
    second: ["Sprite", "Drop", "Net", "Eel", "Spear", "Minnow", "Sentry", "Bolt",
      "Sailor", "Trident", "Singer", "Rider", "Captain", "Oracle", "Warden", "Fisher",
      "Champion", "Duelist", "Tidecaller", "Admiral", "Leviathan", "Kraken", "Titan", "Crown"],
  },
  thorn: {
    first: ["Briar", "Moss", "Fern", "Root", "Vine", "Acorn", "Hedge", "Willow",
      "Bramble", "Clover", "Briar", "Moss", "Fern", "Root", "Vine", "Acorn",
      "Hedge", "Willow", "Bramble", "Clover", "Briar", "Moss", "Fern", "Root"],
    second: ["Sprite", "Thorn", "Snare", "Fox", "Spear", "Cub", "Guard", "Arrow",
      "Ranger", "Lance", "Druid", "Rider", "Captain", "Herald", "Warden", "Archer",
      "Champion", "Duelist", "Thornweaver", "Warlord", "Treant", "Wyrm", "Titan", "Crown"],
  },
  star: {
    first: ["Nova", "Comet", "Astral", "Lunar", "Solar", "Orbit", "Zenith", "Aurora",
      "Meteor", "Eclipse", "Nova", "Comet", "Astral", "Lunar", "Solar", "Orbit",
      "Zenith", "Aurora", "Meteor", "Eclipse", "Nova", "Comet", "Astral", "Lunar"],
    second: ["Sprite", "Shard", "Bolt", "Owl", "Blade", "Whelp", "Sentry", "Arrow",
      "Knight", "Lance", "Seer", "Rider", "Captain", "Oracle", "Warden", "Archer",
      "Champion", "Duelist", "Starcaller", "Warlord", "Seraph", "Dragon", "Titan", "Crown"],
  },
};

// Eight effect kinds. A card's kind decides what playing it does; rarer
// cards hit harder and carry a second effect.
export const EFFECT_KINDS = ["strike", "guard", "burn", "draw",
  "heal", "weaken", "surge", "rally"];

function rarityOf(index) {
  if (index >= 23) return "legendary";
  if (index >= 20) return "epic";
  if (index >= 12) return "rare";
  return "common";
}
function costOf(index) {
  if (index >= 23) return 5;
  if (index >= 20) return 4;
  if (index >= 16) return 3;
  if (index >= 8) return 2;
  return 1;
}
function powerOf(index, kind) {
  const base = { strike: 4, guard: 5, burn: 2, draw: 1, heal: 4,
    weaken: 2, surge: 1, rally: 1 }[kind];
  const step = { strike: 0.55, guard: 0.65, burn: 0.22, draw: 0.09, heal: 0.5,
    weaken: 0.18, surge: 0.09, rally: 0.09 }[kind];
  return Math.max(1, Math.round(base + index * step));
}

export function effectText(kind, power) {
  switch (kind) {
    case "strike": return `Deal <b>${power} damage</b>.`;
    case "guard": return `Gain <b>${power} shield</b>.`;
    case "burn": return `Deal <b>${power} damage</b> and <b>Burn ${Math.ceil(power / 2)}</b>.`;
    case "draw": return `Deal <b>${power + 2} damage</b>. Draw <b>1 card</b>.`;
    case "heal": return `Heal <b>${power}</b>. Gain <b>${Math.ceil(power / 2)} shield</b>.`;
    case "weaken": return `Deal <b>${power + 2} damage</b>. Rival <b>Weak ${power}</b>.`;
    case "surge": return `Deal <b>${power + 3} damage</b>. Gain <b>1 energy</b>.`;
    case "rally": return `Deal <b>${power + 3} damage</b>. Gain <b>Strength ${power}</b>.`;
    default: return "";
  }
}

function buildPool() {
  const pool = [];
  for (const faction of FACTION_KEYS) {
    const parts = NAME_PARTS[faction];
    for (let i = 0; i < 24; i++) {
      const kind = EFFECT_KINDS[(i + FACTION_KEYS.indexOf(faction) * 3) % 8];
      const power = powerOf(i, kind);
      pool.push({
        id: `${faction}-${i}`,
        name: `${parts.first[i]} ${parts.second[i]}`,
        faction, kind, power,
        cost: costOf(i),
        rarity: rarityOf(i),
        text: effectText(kind, power),
      });
    }
  }
  return pool;
}
export const CARD_POOL = buildPool();
export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// The 18-card starter deck: a spread of all four factions so the counter
// wheel and faction surges are live from the first duel.
export const STARTER_DECK = [
  "ember-0", "ember-3", "ember-6", "ember-9", "ember-13",
  "tide-1", "tide-4", "tide-8", "tide-12",
  "thorn-2", "thorn-5", "thorn-10", "thorn-14",
  "star-0", "star-7", "star-11", "star-15", "ember-17",
];
export function poolCounts() {
  return {
    cards: CARD_POOL.length,
    factions: FACTION_KEYS.length,
    kinds: EFFECT_KINDS.length,
    legendary: CARD_POOL.filter((c) => c.rarity === "legendary").length,
  };
}
