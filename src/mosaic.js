// Small drawings of the website: bits as squares, and text that settles. Needs a DOM. No network code.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const bitsOf = (hex) => [...hex].flatMap((c) => [...parseInt(c, 16).toString(2).padStart(4, '0')].map(Number));

export const paint = (cv) => {
  const r = cv.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * p; cv.height = r.height * p;
  const x = cv.getContext('2d');
  x.scale(p, p);
  return [x, r.width, r.height];
};
// `was` turns into `bits`, from one corner to the other. k: 0 to 1.
export function mosaic(cv, bits, cols, one, zero, was = bits, k = 1) {
  const [x, w] = paint(cv), c = w / cols;
  bits.forEach((b, i) => {
    const g = step(0, 1, clamp(k * 2 - (i % cols + Math.floor(i / cols)) / (cols + bits.length / cols)));
    const v = lerp(was[i], b, g), s = c * lerp(.36, .84, v) * (b !== was[i] ? 1 - Math.sin(g * Math.PI) * .7 : 1);
    x.fillStyle = v > .5 ? one : zero;
    x.fillRect((i % cols + .5) * c - s / 2, (Math.floor(i / cols) + .5) * c - s / 2, s, s);
  });
}
export function morph(cv, to, cols, one, zero) {
  const was = cv.bits ?? to, id = cv.run = (cv.run ?? 0) + 1, from = performance.now();
  cv.bits = to; cv.opt = [cols, one, zero];
  const go = () => {
    if (id !== cv.run) return;
    const k = still ? 1 : clamp((performance.now() - from) / 900);
    mosaic(cv, to, cols, one, zero, was, k);
    if (k < 1) requestAnimationFrame(go);
  };
  go();
}
// Draws every mosaic again when the width of the page changes.
let wide = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === wide) return;
  wide = innerWidth;
  for (const c of document.querySelectorAll('canvas')) if (c.bits) mosaic(c, c.bits, ...c.opt);
});

const HEX = '0123456789abcdef', B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const running = new WeakMap();
// Text that settles from the left, like a value being worked out.
export function settle(el, text, ms = 700) {
  cancelAnimationFrame(running.get(el));
  if (still) { el.textContent = text; return; }
  const from = performance.now(), set = /^0x|^[0-9a-f]{64}$/.test(text) ? HEX : B58;
  const tick = (now) => {
    const k = clamp((now - from) / ms), n = Math.floor(k * text.length);
    let s = text.slice(0, n);
    for (let i = n; i < Math.min(text.length, n + 10); i++) s += set[(Math.random() * set.length) | 0];
    el.textContent = s;
    if (k < 1) running.set(el, requestAnimationFrame(tick)); else el.textContent = text;
  };
  running.set(el, requestAnimationFrame(tick));
}
