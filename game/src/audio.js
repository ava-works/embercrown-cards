// Synthesised table sounds: card slap, hit thud, shield chime, victory
// flourish. No audio files, everything from oscillators.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function tone(freq, dur, type = "sine", gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is garnish, never a blocker */ }
}
export const sfx = {
  play() { tone(520, 0.09, "triangle", 0.1, 0, 260); },
  hit(big) { tone(big ? 130 : 180, 0.18, "square", 0.1, 0, -90); },
  shield() { tone(880, 0.16, "sine", 0.09); tone(1320, 0.2, "sine", 0.06, 0.05); },
  heal() { tone(660, 0.18, "sine", 0.08); tone(990, 0.22, "sine", 0.07, 0.09); },
  surge() { [523, 659, 784].forEach((f, i) => tone(f, 0.2, "triangle", 0.11, i * 0.07)); },
  counter() { tone(1175, 0.14, "triangle", 0.1, 0, 300); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, "triangle", 0.12, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "sine", 0.11, i * 0.14)); },
  draft() { tone(784, 0.16, "triangle", 0.1); tone(1047, 0.24, "triangle", 0.1, 0.08); },
};
