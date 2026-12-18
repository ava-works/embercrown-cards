// Seeded randomness: daily duels and screenshot states are reproducible,
// ordinary duels seed from the clock.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
export function dailySeed(date = new Date()) {
  return date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
}
