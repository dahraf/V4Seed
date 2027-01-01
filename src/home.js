// The home page: threads run from twelve words to an address, to the networks, along real money and to a flagged address.
// Nothing plays by itself: the place on the page alone says what is drawn. All data is real, see story.js, money.js and home-data.js.
// Theft: Ronin bridge, 23 March 2022, 173,600 ETH to 0x098B…2f96 (blockworks.com, elliptic.co). Lists asked on 31 December 2026:
// Chainalysis' sanctions contract, the blocked lists of USDT and USDC, and GoPlus (stealing_attack, sanctioned).
import STORY from './story.js';
import { MONEY } from './money.js';
import { TRIES } from './home-data.js';
/** @type {(q: string) => any} */
const $ = (q) => document.querySelector(q);
// The texts inside the picture come with the page, in its language only.
const cv = $('#film canvas'), c = cv.getContext('2d'), T = JSON.parse(cv.dataset.say), RT = document.documentElement.dir === 'rtl', still = matchMedia('(prefers-reduced-motion:reduce)');
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const GOLD = '#ffd067', THREAD = '#eab54a', GREEN = '#6fe9b1', RED = '#ff5d70', BLUE = '#8ea6ff', DIM = '#93a3d3', WHITE = '#fff', LOST = 6;
const short = (a, n = 6, m = 4) => (a.length <= n + m + 1 ? a : `${a.slice(0, n)}…${a.slice(-m)}`), net = (k) => STORY.nets.find((n) => n.k === k).a;
// The logos are those of the cards below.
const pics = Object.fromEntries(['btc', 'eth', 'trx'].map((k) => { const i = new Image(); i.src = $(`#c-${k}`).getAttribute('href'); return [k, i]; }));

let W, H, u, X;
const LEAST = 11, grow = (s) => Math.max(1, LEAST / (s * u)); // no letter in the picture is smaller than this
const font = (s, w = 700) => { c.font = `${w} ${Math.max(LEAST, s * u)}px Vazirmatn, sans-serif`; };
const say = (t, x, y, s, color, align = 'center', w = 700, rtl = false) => { font(s, w); c.direction = rtl ? 'rtl' : 'ltr'; c.fillStyle = color; c.textAlign = /** @type {any} */ (align); c.textBaseline = 'middle'; c.fillText(t, x, y); return c.measureText(t).width; };
const logo = (k, x, y, s) => { if (!pics[k].naturalWidth) return; c.save(); c.beginPath(); c.arc(x, y, s / 2, 0, 7); c.clip(); c.drawImage(pics[k], x - s / 2, y - s / 2, s, s); c.restore(); };
const show = (a, f) => { if (a <= .004) return; c.save(); c.globalAlpha *= a; f(); c.restore(); };
const pill = (x, y, w, h, line) => { w *= grow(12); h *= grow(12); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = '#0a1330'; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.2 * u; c.stroke(); } };
// One thread through some points, straight down at each of them, drawn as far as `far` (0 to 1).
function thread(pts, far, color, w, a = 1) {
  if (far <= 0 || a <= .004) return;
  const n = pts.length - 1, N = 22; c.beginPath(); c.moveTo(...pts[0]);
  for (let s = 0; s < n; s++) {
    const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], f = clamp(far * n - s); if (f <= 0) break;
    if (x0 === x1) { c.lineTo(x0, mix(y0, y1, f)); continue; }
    for (let i = 1; i <= N; i++) { const k = i / N * f, h = (y1 - y0) * .55, q = 1 - k; c.lineTo(q * q * q * x0 + 3 * q * q * k * x0 + 3 * q * k * k * x1 + k * k * k * x1, q * q * q * y0 + 3 * q * q * k * (y0 + h) + 3 * q * k * k * (y1 - h) + k * k * k * y1); }
  }
  const o = c.globalAlpha; c.strokeStyle = color; c.lineCap = 'round'; c.globalAlpha = o * a * .13; c.lineWidth = w * 5; c.stroke(); c.globalAlpha = o * a; c.lineWidth = w; c.stroke(); c.globalAlpha = o;
}
const down = (y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((x, i) => g.addColorStop(i / (s.length - 1), x)); return g; };

function words(t) { // twelve words, each with a thread of its own to the middle
  const k = tight ? 1 : ease(0, .9, t), top = H * .215, row = mix(H * .062, H * .088, k), addr = mix(H * .665, H * .845, k), size = mix(16.5, 18, k), gap = 93 * u;
  const gone = ease(.25, .7, t) * (1 - ease(1.84, 1.9, t)), n = clamp((t - 1.12) / .74) * (TRIES.show.length - 1), pick = Math.floor(n), trying = t >= 1.12 && t < 1.86, found = t < .4 || t >= 1.86;
  const away = 1 - ease(2.35, 2.75, t), full = 1 - ease(.3, .7, t) * (1 - ease(1.1, 1.2, t)); // the last piece to the address
  STORY.words.forEach((word, i) => {
    const left = i < 6, y = top + (i % 6) * row, d = left ? 1 : -1, me = i === LOST, color = me ? (found ? GREEN : trying ? WHITE : DIM) : GOLD, x = X - d * gap, now = me ? (trying ? TRIES.show[pick][0] : word) : word;
    show(away, () => {
      let w; if (me && !found && !trying) { w = 58 * u; c.strokeStyle = '#c3cff3'; c.lineWidth = 1.4 * u; c.setLineDash([5 * u, 4 * u]); c.beginPath(); c.roundRect(x, y - 12 * u, w, 23 * u, 6 * u); c.stroke(); c.setLineDash([]); say('?', x + w / 2, y + u, 15, WHITE); } else w = say(now, x, y, size, color, left ? 'end' : 'start');
      say(String(i + 1), x - d * (w + 9 * u), y + u, 10.5, DIM, left ? 'end' : 'start', 500);
    });
    const lane = (left ? -1 : 1) * ((6 - (i % 6)) * 1.5 + .5) * u, a = x + d * 8 * u, join = y + row * .95, low = addr - 42 * u, bottom = addr - 15 * u, o = me && !found ? (trying ? .9 : 0) : 1;
    if (o) {
      const color2 = me && found ? GREEN : me ? WHITE : THREAD, g = c.globalAlpha; c.beginPath(); c.moveTo(a, y); c.bezierCurveTo(mix(a, X + lane, .72), y, X + lane, y + row * .1, X + lane, join); c.lineTo(X + lane, Math.max(join, low));
      if (full > .5) c.bezierCurveTo(X + lane, addr - 26 * u, X, addr - 26 * u, X, bottom); const dim = me ? 1 : mix(.82, .5, gone * (trying ? .3 : 1)), w = (me ? 1.7 : 1) * u;
      c.strokeStyle = color2; c.lineCap = 'round'; c.globalAlpha = g * o * .13; c.lineWidth = w * 5; c.stroke(); c.globalAlpha = g * o * dim; c.lineWidth = w; c.stroke(); c.globalAlpha = g;
    }
  });
  show(+(H > 370) * (1 - ease(0, .3, t)), () => say(T.found, X + gap, top - row * .95, 11.5, GREEN, 'left', 600, RT));
  show(+(H > 370) * ease(1.86, 1.93, t) * (1 - ease(2.1, 2.35, t)), () => say(T.found, X + gap, top - 23 * u, 11.5, GREEN, 'left', 600, RT));
  // what comes out of these words
  const go = ease(2.34, 2.66, t), to = fan(0), x = mix(X, to[0], go), y = mix(addr, to[1], go), whole = W > 560, len = Math.round(mix(whole ? 21 : 12, 6, ease(2.15, 2.6, t))), tail = Math.round(mix(whole ? 21 : 8, 4, ease(2.15, 2.6, t)));
  if (!found && !trying) { say(T.none, X, addr, 15, DIM, 'center', 600, RT); return; }
  const text = trying ? TRIES.show[pick][1] : net('btc'), s = mix(whole ? 12.6 : 15, 12.5, go); font(s, 600); const w = c.measureText(short(text, len, tail)).width, pic = 19 * u;
  show(1 - ease(2.16, 2.32, t), () => logo('btc', x - w / 2 - 8 * u, y, pic)); // it goes out before the threads grow through its place, and comes back in the row
  show(1 - ease(2.16, 2.32, t) + ease(2.72, 2.95, t), () => say(short(text, len, tail), x + mix(pic / 2 + 2 * u, 0, go), y, s, trying ? '#a7b4dd' : WHITE, 'center', 600));
  if (trying) say(T.wrong, X, addr + 21 * u, 11.5, DIM, 'center', 500, RT); else show(ease(1.86, 1.95, t) * (1 - ease(2.1, 2.24, t)), () => say(T.same, X, addr + 21 * u, 11.5, GREEN, 'center', 600, RT));
}

const FAN = [['btc', 'btc', '#f7931a', 'Native SegWit'], ['btcw', 'btc', '#f7931a', 'SegWit'], ['btct', 'btc', '#f7931a', 'Taproot'], ['eth', 'eth', '#8198f2', 'Ethereum'], ['trx', 'trx', '#ff4058', 'Tron']];
const CAM = .59, fan = (i) => [X + (i < 3 ? (i - 1) * 123 : i === 3 ? -62 : 62) * u, H * (CAM + (i < 3 ? .53 : .855))];
function networks(t) { // the same words, more addresses
  const go = ease(2.28, 2.95, t), top = H * .845 - 15 * u; if (go <= 0) return;
  FAN.forEach(([k, pic, color, name], i) => {
    const [x, y] = fan(i), end = y - 46 * u, paint = down(top, end, THREAD, color);
    for (let j = 0; j < 7; j++) thread([[X + (j - 3) * .5 * u, top], ...(i > 2 ? [[x + (j - 3) * 1.7 * u, fan(0)[1] - 34 * u]] : []), [x + (j - 3) * (i > 2 ? 1.7 : 2.3) * u, end]], go, paint, u, .75);
    show(ease(2.72, 2.95, t), () => { logo(pic, x, y - 30 * u, 28 * u); say(name, x, y + 18 * u, 10.5, DIM, 'center', 500); if (i) say(short(net(k)), x, y, 12.5, WHITE, 'center', 600); });
  });
  show(ease(2.5, 2.8, t), () => { font(12, 600); pill(X, top - 20 * u, Math.max(104 * u, c.measureText(T.words).width / grow(12) + 24 * u), 25 * u, '#ffd06766'); say(T.words, X, top - 19 * u, 12, GOLD, 'center', 600, RT); });
}

const C0 = 1.78, D0 = 2.86;
function money(t) { // two pizzas, 22 May 2010
  const go = clamp((t - 3.45) / .5), N = 18, L = 10; if (go <= 0) return;
  const P = MONEY.map((m) => [X + (m.at[0] - 50) * 3.5 * u, H * (C0 + .19 + (92 - m.at[1]) / 84 * .73)]), lane = (i, a, b) => (i - (a + b - 1) / 2) * 2.3 * u;
  const paint = down(P[0][1], P[5][1], '#f7931a', '#ffb968');
  for (let i = 0; i < N; i++) { const o = lane(i, 0, N), l = i < L, s = l ? lane(i, 0, L) : lane(i, L, N), way = l ? [2, 4] : [3]; thread([[P[0][0] + o, P[0][1]], [P[1][0] + o, P[1][1]], ...way.map((n) => [P[n][0] + s, P[n][1]]), ...(l ? [] : [[P[3][0] + s, P[4][1]]]), [P[5][0] + o, P[5][1]]], go, paint, u, .72); }
  const at = [0, .25, .5, .5, .75, .95];
  MONEY.forEach((m, i) => show(ease(at[i] - .04, at[i] + .05, go + .001), () => { pill(...P[i], 98 * u, 25 * u, '#f7931a88'); say(short(m.id), P[i][0], P[i][1] + u, 12, WHITE, 'center', 600); }));
  const sum = (x, y, n, a, side) => show(ease(a, a + .06, go), () => say(`${n} BTC`, x, y, 12, '#ffc98a', side, 700));
  sum(P[0][0] + 30 * u, (P[0][1] + P[1][1]) / 2, '10,000', .12, 'start'); sum(P[2][0] - 20 * u, (P[2][1] + P[4][1]) / 2, '5,777', .6, 'end'); sum(P[3][0] + 17 * u, (P[2][1] + P[4][1]) / 2, '4,223', .6, 'start');
  show(ease(0, .1, go), () => say(T.buyer, P[0][0] - (49 * grow(12) + 9) * u, P[0][1], 11.5, DIM, 'right', 500, RT)); show(ease(.22, .3, go), () => say(T.seller, P[1][0] - (49 * grow(12) + 9) * u, P[1][1], 11.5, DIM, 'right', 500, RT)); show(ease(.92, 1, go), () => say(T.joined, P[5][0] - (49 * grow(12) + 9) * u, P[5][1], 11.5, DIM, 'right', 500, RT));
}

const BAD = '0x098B716B8Aaf21512996dC57EB0615e2383E2f96', side = RT ? 1 : -1, near = RT ? 'right' : 'left', far = RT ? 'left' : 'right'; // the side where a line of text begins
function theft(t) {
  const go = clamp((t - 4.4) / .35), y0 = H * (D0 + .2), y1 = H * (D0 + .5), n = 24; if (go <= 0) return; const paint = down(y0, y1, BLUE, BLUE, RED);
  for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, a = X + k * 24 * u, b = X + k * 52 * u; thread([[a, y0], [b, (y0 + y1) / 2], [a, y1]], go, paint, u, .4 + .5 * (1 - Math.abs(k))); }
  pill(X, y0, 116 * u, 27 * u, `${BLUE}99`); say('Ronin Bridge', X, y0 + u, 13, WHITE);
  show(ease(.4, .6, go), () => { pill(X, (y0 + y1) / 2, 112 * u, 27 * u); say('173,600 ETH ↓', X, (y0 + y1) / 2 + u, 13.5, WHITE); });
  show(ease(.85, 1, go), () => { pill(X, y1, 158 * u, 31 * u, RED); logo('eth', X - 62 * u, y1, 20 * u); say(short(BAD), X + 10 * u, y1 + u, 14, '#ff9aa6'); });
  T.lists.forEach(([who, what], i) => show(ease(4.74 + i * .07, 4.82 + i * .07, t), () => { const y = y1 + (46 + i * 34) * u, w = 145 * u; if (i) { c.strokeStyle = '#7f9cf53d'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - w, y - 17 * u); c.lineTo(X + w, y - 17 * u); c.stroke(); } say(who, X + side * w, y, 13.5, '#dbe4ff', near, 500, RT); say(what, X - side * (w - 14 * u), y, 13.5, '#ff9aa6', far, 700, RT); c.beginPath(); c.arc(X - side * (w - 4 * u), y, 3.6 * u, 0, 7); c.fillStyle = RED; c.fill(); }));
}
function firstLook(t) { // below the words on the first screen: the same theft, small
  const a = 1 - ease(0, .45, t); show(a, () => {
    const y = H * .865, l = X - 172 * u, r = X + 172 * u, e = H * .75; c.strokeStyle = '#7f9cf55c'; c.lineWidth = 1; c.beginPath(); c.moveTo(l, e); c.lineTo(r, e); c.stroke();
    say(T.own, X + side * 172 * u, e - 10 * u, 10.5, '#a9b9ea', near, 500, RT); say(T.chain, X + side * 172 * u, e + 11 * u, 10.5, '#a9b9ea', near, 500, RT);
    const w = say('Ronin Bridge', l, y, 13, WHITE, 'left'), v = say('0x098B…2f96', r, y, 13, '#ff8b98', 'right'), from = l + w + 6 * u, to = r - v - 26 * u, m = (from + to) / 2, g = c.createLinearGradient(from, 0, to, 0); g.addColorStop(0, BLUE); g.addColorStop(.5, BLUE); g.addColorStop(1, RED); logo('eth', r - v - 14 * u, y, 18 * u);
    for (let i = 0; i < 13; i++) { const k = i / 6 - 1, n = y + k * 9 * u, f = y + k * 15 * u, o = c.globalAlpha; c.beginPath(); c.moveTo(from, n); c.bezierCurveTo(mix(from, m, .5), n, mix(from, m, .5), f, m, f); c.bezierCurveTo(mix(m, to, .5), f, mix(m, to, .5), n, to, n); c.strokeStyle = g; c.lineWidth = u; c.globalAlpha = o * (.35 + .5 * (1 - Math.abs(k))); c.stroke(); c.globalAlpha = o; }
    pill(m, y, 104 * u, 21 * u); say('173,600 ETH →', m, y + u, 12, WHITE); const w1 = say(T.theft, l, y + 30 * u, 11, '#c9d5fb', 'left', 500, RT); font(11, 600); const fits = w1 + c.measureText(T.listed).width < 336 * u; say(T.listed, r, y + (fits ? 30 : 45) * u, 11, '#ff8b98', 'right', 600, RT);
  });
}

function draw(t) {
  const d = Math.min(devicePixelRatio || 1, 2.5); const h = cv.clientHeight; W = cv.clientWidth; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(W * d); cv.height = Math.round(h * d); } const [y0, y1] = room(t, h); H = y1 - y0;
  X = W / 2; u = clamp(Math.min(W / 384, H / (tight ? mix(320, 430, ease(0, .6, t)) : 430)), .7, 1.75); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, h); c.translate(0, y0);
  const cam = H * (CAM * ease(2.15, 2.95, t) + (C0 - CAM) * ease(3.05, 3.85, t) + (D0 - C0) * ease(4.05, 4.75, t)); c.save(); c.beginPath(); c.rect(0, -y0, W, y1 + 4); c.clip(); c.translate(0, -cam);
  if (t < 3.6) { words(t); networks(t); } if (t > 3.2 && t < 4.7) money(t); if (t > 4.2) theft(t);
  if (t > 3 && t < 4) { const y = H * (C0 - .1); c.strokeStyle = '#7f9cf580'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - 172 * u, y); c.lineTo(X + 172 * u, y); c.stroke(); say(T.own, X, y - 13 * u, 12, '#a9b9ea', 'center', 500, RT); say(T.chain, X, y + 14 * u, 12, '#a9b9ea', 'center', 500, RT); }
  c.restore(); if (!tight) firstLook(t);
}

// The scene stays in its place and the page scrolls behind it: at every point there is a picture and one text, never a gap.
const film = $('#film'), steps = [...document.querySelectorAll('.step')], one = matchMedia('(max-width:599px),(max-width:820px) and (min-height:521px)'), head = $('header'); let now = -1, tall = [];
const measure = () => { const h = cv.clientHeight, free = h - head.offsetHeight; steps.forEach((s) => s.classList.remove('low')); steps.forEach((s) => s.classList.toggle('low', s.offsetHeight > free - (one.matches ? 216 : 24))); tall = steps.map((s) => s.offsetHeight + (parseFloat(getComputedStyle(s).bottom) || 0)); const [a, b] = room(0, h); tight = one.matches && b - a < 350; };
// The picture's time at which each text rests. The second text tells two parts of the picture: the gap and the word that fits.
const AT = [0, 2, 3, 4, 5], LONG = [1.55, 1, 1, 1], ALL = LONG.reduce((a, b) => a + b);
// Where the picture may stand: beside the text, or between the header and the text. A tenth of it is air at the top.
const between = (t, f) => { const i = Math.max(0, AT.findLastIndex((a) => a <= t)), n = Math.min(AT.length - 1, i + 1); return mix(f(i), f(n), ease(.05, .4, t - AT[i])); };
function room(t, h) { if (!one.matches && h > 560) return [0, h]; const y0 = head.offsetHeight, y1 = one.matches ? h - between(t, (i) => tall[i]) - 4 : h - 8, H = (y1 - y0) / .9; return [y1 - H, y1]; }
let tight = false; // too low for the second picture on the first screen: then the words take all of it
const MOVE = .66; // the share of each step that moves; the rest is quiet, for reading
function place() { // where the page stands, as a number: 0 the first screen, 5 the risk
  let p = clamp(-film.getBoundingClientRect().top / (film.offsetHeight - innerHeight)) * ALL, i = 0; while (i < LONG.length - 1 && p >= LONG[i]) p -= LONG[i++];
  return mix(AT[i], AT[i + 1], clamp(p / LONG[i] / (i ? MOVE : .74)));
}
const turn = (t) => steps.forEach((s, i) => { const a = (i ? ease(AT[i - 1] + .13, AT[i - 1] + .22, t) : 1) * (1 - (i < AT.length - 1 ? ease(AT[i] + .08, AT[i] + .17, t) : 0)); s.style.opacity = a; s.style.pointerEvents = a > .5 ? 'auto' : 'none'; });
const goTo = (i, soft = true) => scrollTo({ top: scrollY + film.getBoundingClientRect().top + (film.offsetHeight - innerHeight) * (i ? LONG.slice(0, i - 1).reduce((a, b) => a + b, 0) + LONG[i - 1] * .84 : 0) / ALL, behavior: soft && !still.matches ? 'smooth' : 'auto' });
const bar = $('#bar'), dots = [...bar.children]; let lit = -1;
const mark = (t) => { head.classList.toggle('solid', scrollY > 12); const n = t < .55 ? 0 : Math.max(1, AT.findLastIndex((a) => a <= t + .45)); if (n === lit) return; lit = n; bar.className = n ? 'on' : ''; dots.forEach((d, i) => { d.className = i < n ? 'on' : ''; }); };
let on = false;
function tick() { const want = place(); if (now < 0 || still.matches) now = still.matches ? AT.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)) : want; else now += (want - now) * .2; if (Math.abs(want - now) < .0015) now = want; draw(now); turn(now); mark(now); if (now !== want && !still.matches) requestAnimationFrame(tick); else on = false; }
const wake = () => { if (!on) { on = true; requestAnimationFrame(tick); } };
addEventListener('scroll', wake, { passive: true }); const seen = new ResizeObserver(() => { measure(); draw(Math.max(0, now)); wake(); }); [cv, ...steps].forEach((e) => seen.observe(e)); $('#see').onclick = () => scrollTo({ top: scrollY + film.getBoundingClientRect().top + (film.offsetHeight - innerHeight) * .74 * .5 * LONG[0] / ALL, behavior: still.matches ? 'auto' : 'smooth' });
steps.forEach((s, i) => s.addEventListener('focusin', () => { if (Math.abs(now - AT[i]) > .4) goTo(i, false); })); measure(); wake();
// What is left? One press shows the tools for it.
const tabs = [...document.querySelectorAll('[role=tab]')];
const pick = (tab) => { tab.parentNode.style.setProperty('--at', tabs.indexOf(tab)); for (const t of tabs) { const mine = t === tab; t.setAttribute('aria-selected', mine); t.tabIndex = mine ? 0 : -1; const box = $(`#${t.getAttribute('aria-controls')}`); box.hidden = !mine; box.classList.toggle('new', mine); } };
tabs.forEach((t, i) => { t.onclick = () => pick(t); t.onkeydown = (e) => { const go = { ArrowLeft: side, ArrowRight: -side }[e.key]; if (!go) return; e.preventDefault(); const next = tabs.at((i + go) % tabs.length); pick(next); next.focus(); }; });
// Try it: one network, with or without the passphrase. The same words, another wallet.
let chosen = 'btc'; const nets = [...document.querySelectorAll('.nets button')], pass = $('#pass');
function joinUp() {
  const n = STORY.nets.find((x) => x.k === chosen), on = pass.checked, line = (x, d, color, w = 1.4) => `<path d="M${x} 36C${x} 74 ${180 + d} 58 ${180 + d} 104" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  const box = (x, w, text, color, off) => `<rect x="${x - w / 2}" y="6" width="${w}" height="30" rx="15" fill="#0a1330" stroke="${color}"${off ? ' stroke-dasharray="4 4"' : ''}/><text x="${x}" y="26" text-anchor="middle" direction="${document.documentElement.dir}" fill="${color}">${text}</text>`;
  $('#join').innerHTML = Array.from({ length: 12 }, (_, i) => line(252 + (i - 5.5) * 6, (i - 5.5) * 1.2, '#eab54a')).join('') + (on ? line(92, -10, '#a9c0ff', 3) : '') + box(252, 116, T.twelve, '#ffd067') + box(92, 132, 'Passphrase', on ? '#dbe4ff' : '#93a5dc', !on) + `<use href="#c-${chosen}" transform="translate(158 102) scale(1.833)"/>`;
  $('#path').textContent = n.path; $('#addr').textContent = on ? n.b : n.a; for (const b of nets) b.setAttribute('aria-pressed', b.dataset.k === chosen);
}
nets.forEach((b) => { b.onclick = () => { chosen = b.dataset.k; joinUp(); }; }); pass.onchange = joinUp; joinUp();
// The two menus open without this script. It only closes them again.
const menus = [...document.querySelectorAll('header details')];
addEventListener('click', (e) => { for (const m of menus) if (!m.contains(/** @type {any} */ (e.target)) || /** @type {any} */ (e.target).closest('a')) m.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const m of menus) if (m.open) { m.open = false; /** @type {any} */ (m.firstElementChild).focus(); } });
// The letters and logos of the picture may come a moment later: then it is drawn once more.
Promise.allSettled([...[500, 700].map((w) => document.fonts.load(`${w} 20px Vazirmatn`, `tooth ${T.found}`)), ...Object.values(pics).map((i) => i.decode())]).then(() => { measure(); draw(Math.max(0, now)); document.body.dataset.ready = '1'; });
