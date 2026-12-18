// Table feel: floating damage numbers, surge banners, victory confetti.
const layer = () => document.getElementById("fx-layer");
export function floater(anchorEl, text, color) {
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.color = color;
  const r = anchorEl ? anchorEl.getBoundingClientRect()
    : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  el.style.left = `${r.left + r.width / 2 + (Math.random() * 36 - 18)}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
export function surgeBanner(text) {
  const el = document.createElement("div");
  el.className = "surge-banner";
  el.textContent = text;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 1550);
}
export function confettiBurst(count = 90) {
  const colors = ["#e8b34b", "#e2543e", "#3e8fe2", "#57b84c", "#ffe9a8"];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "confetti";
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = `${1.6 + Math.random() * 1.6}s`;
    el.style.animationDelay = `${Math.random() * 0.5}s`;
    layer().appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }
}
export function hurtShake(el) {
  if (!el) return;
  el.classList.remove("hurt");
  void el.offsetWidth;
  el.classList.add("hurt");
}
