// Small helpers of the page that teaches: curves, bits, and text that settles. Needs a DOM. No network code.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const bitsOf = (hex) => [...hex].flatMap((c) => [...parseInt(c, 16).toString(2).padStart(4, '0')].map(Number));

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
