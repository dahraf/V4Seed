// The home page: the picture that follows the scroll, and the parts below it. All values come from story.js, which V4Seed's own code computed.
import D from './story.js';
import LOGOS from 'home-logos';
import { HOME } from './text.js';
import { at } from './lang.js';
import { CLOSED } from './icons.js';
import { makeScene } from './scene.js';
import { MONEY } from './money.js';
import { bitsOf, clamp, lerp, morph, paint, settle, step, still } from './mosaic.js';

const $ = (id) => document.getElementById(id);
const lang = at(document.documentElement.lang);
const ltr = document.documentElement.dir === 'ltr';
const say = (k, ...values) => { const v = HOME[k][lang] ?? HOME[k][1]; return typeof v === 'function' ? v(...values) : v; };
const num = (n) => (lang ? String(n) : String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]));
const phone = matchMedia('(max-width:820px)');
const NAMES = { bnb: 'BNB Smart Chain', xrp: 'XRP', atom: 'Cosmos' };
const nameOf = (k) => NAMES[k] ?? net[k].name;
const net = Object.fromEntries(D.nets.map((n) => [n.k, n]));
const logo = (k) => `<span class="logo">${LOGOS[k].replace(/ id="([^"]+)"/g, ` id="$1-${++uid}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${uid})`)}</span>`;
let uid = 0;
const HEX = '0123456789abcdef', B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

// Gold is for the recovery words everywhere on the page, green only for something found.
const PAL = { past: '#ecd9a4', left: '#e0a100', now: '#8a5a00' };

// ---------- hero: what do you still have? Each door lights its own part of the tree ----------
const heroNets = ['btc', 'eth', 'sol', 'trx', 'ton', 'xrp', 'doge', 'ltc'];
let picked = 'btc', auto = true, door = 'words', opened = -1e9;
const doorButtons = [...document.querySelectorAll('.doors button')];
function openDoor(b) {
  if (door !== b.dataset.door) opened = performance.now();
  door = b.dataset.door; auto = true;
  for (const x of doorButtons) { x.setAttribute('aria-selected', String(x === b)); x.tabIndex = x === b ? 0 : -1; }
  for (const x of document.querySelectorAll('.room')) x.hidden = x.dataset.door !== door;
}
doorButtons.forEach((b, i) => {
  b.onclick = () => openDoor(b);
  b.onkeydown = (e) => { const way = { ArrowRight: ltr ? 1 : -1, ArrowLeft: ltr ? -1 : 1 }[e.key]; if (way) { const n = doorButtons.at((i + way) % 4); openDoor(n); n.focus(); } };
});
const pick = (k) => { picked = k; };

// ---------- labels that follow the 3D scene ----------
const tag = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; $('tags').append(s); return s; };
const wordTags = D.words.map((w, i) => tag('w', `<small>${D.indexes[i]}</small>${w}`));
const rootTags = D.words.map((w) => tag('r', w));
const chainTags = ['eth', 'bnb'].map((k) => tag('c', `${logo(k)}<b>${nameOf(k)}</b>`)), short = (x) => `${x.slice(0, 6)}…${x.slice(-4)}`, addrTag = tag('ad', short(net.eth.a));
// The key of that address, at the end of its branch: a public sample, shown on purpose.
const keyTag = tag('key-tag', `<svg class="sign" viewBox="0 0 32 32"><path d="${CLOSED}"/></svg><span>${short(net.eth.priv)}</span>`);
const pathParts = ['m', "44'", "60'", "0'", '0', '0'];
const pathNames = say('marks');
const markKeys = ['m', 'purpose', 'coin', 'account', 'change', 'index'];
const pathTags = pathParts.map((p, i) => tag('n', `<code>${p}</code><i>${pathNames[i]}</i>`));
const heroTag = tag('ad', ''), heroKey = tag('key-tag', keyTag.innerHTML);
const winTag = tag('win', D.tries[D.lost - 1][0]);
$('path').innerHTML = pathParts.map((p, i) => `<span>${i ? '/' : ''}${p}</span>`).join('');
$('target').textContent = D.tries[D.lost - 1][1];

let turned = -1e9;
$('pass3').onchange = () => { turned = performance.now(); $('say3').textContent = say($('pass3').checked ? 'leadsOther' : 'leads'); settle($('addr3'), $('pass3').checked ? net.eth.b : net.eth.a, 1500); };
$('addr3').textContent = net.eth.a;
let S3;
try { S3 = makeScene($('scene'), { small: phone.matches, still }); } catch (e) { console.log('no 3D', e.message); document.documentElement.classList.add('no3d'); }
// Without 3D a drawing stands under the first text of a phone, in the room which that text leaves.
if (!S3) {
  const room = () => $('still').style.setProperty('--room', Math.max(0, innerHeight - pins[0].say.getBoundingClientRect().bottom - scrollY - 16) + 'px');
  addEventListener('resize', room);
  document.fonts.ready.then(room);
}

const pins = [...document.querySelectorAll('.pin')].map((el) => ({ el, i: +el.dataset.ch, say: el.querySelector('.say') }));
// The menu of a phone opens without this script. The script only closes it again.
const menu = document.querySelector('.menu');
document.addEventListener('click', (e) => { if (!menu.contains(/** @type {any} */ (e.target))) menu.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
const pinOf = (i) => pins.find((p) => p.i >= i) ?? pins.at(-1);
const cover = $('cover'), last = $('last'), head = document.querySelector('header');
let vh = innerHeight, vw = innerWidth, q = 0, aimQ = 0, covered = false, lastY = 0;

// Scroll position as one number: 2.0 to 2.5 is inside chapter 2, 2.5 to 3.0 is the way to chapter 3.
function readScroll() {
  vh = innerHeight; vw = document.documentElement.clientWidth;
  const c = cover.getBoundingClientRect();
  covered = c.top <= 0 && c.bottom >= vh;
  if (c.top < vh * .1) { if (covered || c.bottom < vh) return void (q = aimQ = 6); }
  aimQ = 0;
  for (const p of pins) {
    const r = p.el.getBoundingClientRect(), f = -r.top / (r.height - vh);
    if (f < 0) break;
    const next = pinOf(p.i + 1).i || p.i + 1; aimQ = f <= 1 ? p.i + f * .5 : lerp(p.i + .5, Math.max(p.i + 1, next), clamp((-r.top - (r.height - vh)) / (vh * GAP)));
  }
  if (aimQ > 5.5) aimQ = 5.5;
}
const GAP = .62; // how much of a screen lies between two chapters, the same as in home.css

let t0 = 0, prev = 0, frames = 0, roundWas = -1, tryWas = -1, pathWas = -1, doneWas = null, lastPick = 0, inView = true;
function frame(now) {
  requestAnimationFrame(frame);
  t0 ||= now; const t = (now - t0) / 1000, dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
  readScroll();
  const y = scrollY;
  head.classList.toggle('light', cover.getBoundingClientRect().top < 60 && cover.getBoundingClientRect().bottom > 60);
  if (Math.abs(y - lastY) > 6) { head.classList.toggle('away', y > lastY && y > vh * .12 && !menu.open); lastY = y; }
  if (covered) { $('tags').style.opacity = 0; $('skip').classList.remove('on'); return; }
  $('tags').style.opacity = cover.getBoundingClientRect().top < vh * .8 ? 0 : 1;
  q = still ? aimQ : Math.abs(aimQ - q) > 2.2 ? aimQ : q + (aimQ - q) * (1 - Math.exp(-dt * 6.5));
  const f = (i) => clamp((q - i) * 2); // progress inside chapter i
  const intro = still ? 1 : clamp(t / 1.7), grown = still ? 1 : clamp((t - .7) / 2.6);

  for (const p of pins) {
    const inn = p.i === 0 ? 1 : step(p.i - (phone.matches ? .34 : .3), p.i - (phone.matches ? .06 : .04), q), outt = phone.matches ? step(p.i + .5, p.i + .62, q) : step(p.i + .52, p.i + .74, q);
    // On a phone a text is gone before it reaches the picture above it. The last one stays, there the picture gives way.
    const left = phone.matches && p.i && p.i < 5 ? clamp(1 + p.say.parentElement.getBoundingClientRect().top / 45) : 1;
    const o = inn * (1 - outt) * left; p.say.style.opacity = o; p.say.style.visibility = o < .01 ? 'hidden' : 'visible'; p.say.classList.toggle('on', o > .55);
    p.say.style.transform = still ? '' : `translateY(${(1 - inn) * 26 - outt * 26}px)`;
  }

  if (q < .6 && auto && !still && t - lastPick > 3.6 && t > 3) { lastPick = t; if (door === 'address') pick(heroNets[(heroNets.indexOf(picked) + 1) % heroNets.length]); }

  // chapter 2: the real value after each of the recorded rounds
  const ri = Math.round(clamp((f(2) - .06) / .78) * (D.rounds.length - 1));
  if (ri !== roundWas) { roundWas = ri; $('round').textContent = say('round', num(D.rounds[ri][0])); $('hex').textContent = /** @type {string} */ (D.rounds[ri][1]).match(/.{8}/g).join(' '); document.querySelector('.end').classList.toggle('on', ri === D.rounds.length - 1); }
  // chapter 3: the path, one fork at a time
  const reach = phone.matches ? clamp((f(3) - .06) / .66) : clamp((f(3) - .26) / .5), forksAt = [.17, .3, .55, .72, .86, .985];
  const n = q < 2.9 ? 0 : reach <= 0 ? 0 : forksAt.filter((x) => x <= reach * 1.0).length;
  if (n !== pathWas) { pathWas = n; [...$('path').children].forEach((s, i) => s.classList.toggle('on', i < n)); }
  // chapter 5: the paths V4Seed tries, in its own order
  const sf = f(5), tr = q < 4.98 ? -9 : Math.min(D.lost - 1, Math.floor(clamp((sf - .05) / .7) * D.lost)), done = sf > .76;
  const ti = Math.max(0, tr);
  if (ti !== tryWas) { tryWas = ti; $('nth').textContent = say('nth', num(ti + 1)); $('tryPath').textContent = D.tries[ti][0]; $('tryAddr').textContent = D.tries[ti][1]; }
  if (done !== doneWas) { doneWas = done; $('hunt').classList.toggle('done', done); }

  if (!S3) return;
  const end = q > 5.6, again = still ? 1 : clamp((now - turned) / 1700), regrow = again < .3 ? 1 - step(0, .3, again) : step(.42, 1, again);
  // A new wallet: the seed is there first, then its tree grows.
  const born = door === 'fresh' && !still && q < .6 ? clamp((now - opened) / 3200) : 1;
  const words = step(.56, .98, q) * (1 - step(1.54, 1.98, q));
  const grow = (q < 1 ? Math.min(grown, step(.2, 1, born)) * (1 - step(.42, .74, q)) : step(2.6, 3.0, q)) * regrow;
  const narrow = phone.matches ? .65 : .5;
  const s = {
    rootsHot: q < .6 && door === 'words' ? 1 : 0, roots: q < 1 ? intro * step(0, .45, born) * (1 - step(.42, .66, q)) : phone.matches ? step(5.6, 5.9, q) : step(2.75, 3.02, q),
    q, intro, show: end || !phone.matches ? 1 : 1 - step(3.62, 3.88, q), words, grow, split: 0, other: $('pass3').checked,
    check: step(1.02, 1.14, q),
    data: q < .5 ? 'master' : q < 1.72 ? 'phrase' : q < 2.62 ? 'round' : 'master', round: ri,
    sel: q < .8 ? { words: '', address: picked, key: 'eth', fresh: '' }[door] : end ? '' : 'eth', selA: q < .8 ? (grown > .95 ? 1 : 0) : q < 4.85 ? 1 : phone.matches ? 0 : .4,
    reach: q > .9 && q < 3.6 ? reach * 1.04 : 2,
    dim: q < .8 ? { words: .8, address: .7, key: .7, fresh: 0 }[door] : end ? 0 : phone.matches ? step(3.03, 3.2, q) : step(3.09, 3.18, q) * .8, tryAt: done || q < 4.98 || end ? -9 : tr, found: end ? 0 : step(.76, .84, sf) * (q > 4.9 ? 1 : 0),
    all: end ? .5 + (still ? 0 : Math.sin(t * .8) * .2) : 0, others: end ? 1 : phone.matches ? 1 - step(3.04, 3.16, q) : 1 - step(3.09, 3.18, q), hide: end || !phone.matches ? 0 : narrow * step(3.04, 3.16, q) + (1 - narrow) * step(3.55, 3.85, q),
    ethLogo: end ? 1 : 1 - step(3.6, 3.85, q), addr: step(3.7, 3.95, q) * (1 - step(4.6, 4.8, q)), chain: step(3.72, 4.04, q) * (1 - step(4.5, 4.68, q)),
  };
  // the part of the screen that belongs to the picture
  // on a wide screen: everything beside the text, from the edge of the window to the edge of the text
  const beside = (i) => { const r = pinOf(i).say.getBoundingClientRect(), gap = Math.min(56, vw * .03), x0 = ltr ? r.right + gap : gap, x1 = ltr ? vw - gap : r.left - gap, top = 74, low = vh - 22; return { x: (x0 + x1) / 2 / vw - .5, y: (top + low) / 2 / vh - .5, w: (x1 - x0) / vw, h: (low - top) / vh }; };
  const foot7 = document.querySelector('footer').offsetHeight / vh, m7 = { x: 0, y: (.07 + (1 - foot7)) / 2 - .5, w: .95, h: Math.max(.3, .86 - foot7) }, d7 = { ...m7, w: .9 };
  // on a phone the picture gets whatever the text of that chapter leaves free
  const free = (i) => { const r = pinOf(i).say.offsetHeight; if (!i) { const top = r + 88, left = Math.max(vh * .17, vh - top); return { x: 0, y: (vh - left / 2) / vh - .5, w: .97, h: left / vh * .9 }; } const left = pinOf(i).say.parentElement.offsetHeight - r - 40, head = 58; return { x: 0, y: (head + left) / 2 / vh - .5, w: .94, h: Math.min(.5, (left - head) / vh * .92), cut: left }; };
  const at = clamp(Math.floor(q), 0, 5);
  const a = phone.matches ? free(at) : beside(at), b = end ? (phone.matches ? m7 : d7) : phone.matches ? free(at + 1) : beside(at + 1), k = end ? 1 : step(.5, 1, q - at);
  if (phone.matches) {
    const last = pinOf(5).say, top = +last.style.opacity > .5 ? last.getBoundingClientRect().top - 6 : vh;
    $('scene').style.setProperty('--cut', Math.min(lerp(a.cut ?? vh, b.cut ?? vh, k), top) + 'px');
    const gone = at ? -pinOf(at).say.parentElement.getBoundingClientRect().top : 0;
    if (gone > 0) $('tags').style.opacity = Math.min(+$('tags').style.opacity, clamp(1 - gone / 60));
  }
  const off = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), wide: !phone.matches };
  $('scene').classList.toggle('top', phone.matches && q > .9 && !end);
  document.body.style.setProperty('--gx', phone.matches ? '50%' : ltr ? '70%' : '30%');
  S3.draw(s, off, t, dt);

  const put = (el, p, o, dx = 0, dy = 0, anchor = 0) => { const [x, y2] = S3.project(p); el.style.opacity = o; el.style.transform = `translate(${x + dx}px,${y2 + dy}px) translate(${anchor}%,-50%)`; };
  rootTags.forEach((el, i) => put(el, S3.rootEnd[i], end || phone.matches || q > 1 ? 0 : s.roots * step(.9, 1, s.roots) * (S3.rootEnd[i].z > -.6 ? 1 : .0), 0, 0, S3.rootEnd[i].x > 0 ? 0 : -100));
  const wo = step(.86, 1, q) * (1 - step(1.5, 1.6, q));
  wordTags.forEach((el, i) => put(el, S3.row(i), wo * step(i / 16, i / 16 + .3, clamp((q - .84) * 5)), -10, 0, -100));
  const po = step(3, 3.04, q) * (1 - step(3.5, 3.6, q)) * regrow;
  // names of the forks, from the top down: each one below the last, none past the edge
  for (let i = 5, low = -99; i >= 0; i--) {
    const el = pathTags[i], [x, y2] = S3.project(S3.marks[markKeys[i]]), dx = i === 5 ? (phone.matches ? 22 : 38) : 10; low = Math.max(y2, low + (phone.matches ? 33 : 32));
    el.style.opacity = i < n ? po : 0; el.style.transform = `translate(${Math.min(x + dx, vw - el.offsetWidth - 8)}px,${low}px) translateY(-50%)`;
  }
  chainTags.forEach((el, i) => put(el, S3.chainAt(i), s.chain, phone.matches ? vw * .47 - 14 : 0, phone.matches ? (i ? -34 : 36) : -17, phone.matches ? -100 : -50));
  put(addrTag, S3.addrAt(), s.addr, phone.matches ? -20 : 26, 0, phone.matches ? -100 : 0);
  const ho = q < .5 && grown > .95 && (now - opened > 500 || still) ? 1 : 0;
  if (door === 'address' && heroTag.dataset.k !== picked) { heroTag.dataset.k = picked; heroTag.textContent = short(net[picked].a); }
  put(heroTag, S3.tipOf(picked), door === 'address' ? ho : 0, 0, phone.matches ? 24 : 42, -50);
  put(heroKey, S3.tipOf('eth'), door === 'key' ? ho : 0, 0, phone.matches ? 24 : 42, -50);
  put(keyTag, S3.keyAt, s.addr, phone.matches ? -20 : 26, phone.matches ? 6 : 4, phone.matches ? -100 : 0);
  $('skip').classList.toggle('on', q > .45 && q < 5.3);
  phone.matches ? put(winTag, S3.winAt, s.found, 0, -40, -50) : put(winTag, S3.winAt, s.found, 34, 0, 0);
  if (++frames === 4) document.documentElement.dataset.ready = /** @type {any} */ (1);
}
if (S3) {
  const fit = () => S3.size(document.documentElement.clientWidth, $('scene').clientHeight); fit(); addEventListener('resize', fit);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { S3.mouse.x = e.clientX / innerWidth - .5; S3.mouse.y = e.clientY / innerHeight - .5; } });
  addEventListener('click', (e) => { if (q > .5 || e.target.closest('a,button,.say')) return; let k = S3.pick(e.clientX, e.clientY); if (k) { if (k in net) { openDoor(doorButtons[1]); auto = false; pick(k); } } });
}
// Read or jump without the picture ready: the page itself never waits for it.
requestAnimationFrame(frame);

// ---------- following money: the same tree, now of payments ----------
const seen = (el, fn, amount = .35) => { const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: amount }); o.observe(el); };
{
  const box = $('money'), H = 1.12, day = new Intl.DateTimeFormat(['fa-IR-u-ca-gregory', 'en-GB'][lang] ?? document.documentElement.lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const amount = (n) => n.toLocaleString(lang ? 'en' : 'fa') + ' BTC', cut = (x) => `${x.slice(0, 6)}…${x.slice(-4)}`;
  const edges = MONEY.flatMap((n, i) => n.from.map(([a, btc]) => ({ a, b: i, btc })));
  const line = ({ a, b, btc }) => { const [x, y] = MONEY[a].at, [u, v] = MONEY[b].at, h = (v - y) * H; const d = `M${x} ${y * H}C${x} ${y * H + h * .5} ${u} ${v * H - h * .5} ${u} ${v * H}`; return `<g data-e="${a}-${b}"><path class="flow" pathLength="1" d="${d}" stroke-width="${(btc / 10000 * 6.5).toFixed(2)}"/><path class="run" d="${d}"/></g>`; };
  box.innerHTML = `<svg viewBox="0 0 100 ${100 * H}" aria-hidden="true">${edges.map(line).join('')}</svg>` + MONEY.map((n, i) => {
    const role = say('traceRoles')[n.role], sum = n.from.reduce((s, x) => s + x[1], 0) || 10000;
    return `<div class="stop${i === 1 ? ' first' : ''}" data-n="${i}" data-x="${n.at[0]}" data-y="${n.at[1]}"><b>${cut(n.id)}</b><span>${amount(sum)}</span><small dir="auto">${role ?? day.format(n.time * 1000)}</small></div>`;
  }).join('') + [1, 1, 2, 3, 4].map((n, k) => [n, ...MONEY[n].at, k]).map(([n, x, y, k]) => `<button type="button" data-k="${k}" data-of="${n}" data-x="${x}" data-y="${y}"></button>`).join('');
  for (const x of box.querySelectorAll('[data-x]')) { x.style.left = `${x.dataset.x}%`; x.style.top = `${x.dataset.y}%`; }
  // Which lines each button opens, and the place it opens from.
  const opens = ['0-1', ['1-2', '1-3'], '2-4', '3-5', '4-5'].map((x) => [x].flat()), on = new Set();
  const has = (i) => i === 1 || (i === 0 ? on.has(0) : i < 4 ? on.has(1) : i === 4 ? on.has(1) && on.has(2) : on.has(1) && (on.has(3) || (on.has(2) && on.has(4))));
  const draw = () => {
    for (const x of box.querySelectorAll('.stop')) x.classList.toggle('on', has(+x.dataset.n));
    for (const b of box.querySelectorAll('button')) { const k = +b.dataset.k, open = on.has(k); b.classList.toggle('on', has(+b.dataset.of)); b.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', `${say(open ? 'traceShut' : 'traceOpen')}: ${cut(MONEY[+b.dataset.of].id)}`); b.disabled = !has(+b.dataset.of); opens[k].forEach((e) => box.querySelector(`[data-e="${e}"]`).classList.toggle('on', open && has(+b.dataset.of))); }
  };
  let run = 0;
  const play = () => { const id = ++run; if (still) { [0, 1, 2, 3, 4].forEach((k) => on.add(k)); return draw(); } on.clear(); draw(); [0, 1, 2, 4, 3].forEach((k, i) => setTimeout(() => { if (id === run) { on.add(k); draw(); } }, 700 + i * 1000)); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; run++; const k = +b.dataset.k; if (!on.delete(k)) on.add(k); draw(); });
  draw(); seen(box, play); $('trace-again').onclick = play;
}

// ---------- one missing word ----------
$('phrase').innerHTML = D.words.map((w, i) => `<li${i === 7 ? ' class="q"' : ''}><span>${i === 7 ? '?' : w}</span></li>`).join('');
const gap = $('phrase').querySelector('.q'), okWords = new Map(D.cand.map((c, i) => [c[0], i])), winCand = D.cand.findIndex((c) => c[1] === 'cruel');
let play = 0;
function drawDots(k) { const P = PAL; // k: seconds since the start
  const [x, w] = paint($('dots')), c = w / 64, night = document.documentElement.dataset.theme === 'dark';
  const cut = clamp((k - .5) / 1.5), at = Math.min(winCand, Math.floor((k - 2.5) * 17)), won = k - 2.5 > winCand / 17 + .1;
  for (let i = 0; i < 2048; i++) {
    const cx = (i % 64 + .5) * c, cy = (Math.floor(i / 64) + .5) * c, j = okWords.get(i);
    const gone = step(0, 1, clamp(cut * 2.2 - (i % 64) / 64 * 1.2));
    let r = c * .3, col = night ? '#8fb0ff' : '#12307f';
    if (j === undefined) { r *= 1 - gone * .5; if (gone > .5) col = night ? '#3d5096' : '#a3b2dd'; }
    else { r *= 1 + gone * .35; if (gone > .5) col = j < at ? P.past : P.left; if (j === at && !won) { r = c * .75; col = night ? '#fff' : P.now; } if (won) { col = j === winCand ? (night ? '#3fd394' : '#0c8a57') : P.past; if (j === winCand) r = c * (.9 + .5 * Math.exp(-(k - 2.5 - winCand / 17) * 3)); } }
    x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  gap.firstChild.textContent = won ? 'cruel' : at >= 0 ? /** @type {string} */ (D.cand[at][1]) : '?'; gap.classList.toggle('ok', won);
  $('verdict').innerHTML = won ? say('wordGot', 'cruel', D.cand[winCand][2]) : at >= 0 ? `<bdi dir="ltr">${D.cand[at][1]}</bdi><br><bdi dir="ltr">${D.cand[at][2]}</bdi>` : '';
  return won && k > 2.5 + winCand / 17 + 1.5;
}
function playDots() { const id = ++play, from = performance.now(); if (still) return void drawDots(99); const go = () => { if (id === play && !drawDots((performance.now() - from) / 1000)) requestAnimationFrame(go); }; go(); }
drawDots(still ? 99 : 0); seen($('dots'), playDots); $('again').onclick = playDots; 
addEventListener('resize', () => { drawDots(99); play++; });
addEventListener('theme', () => { if (play) { drawDots(99); play++; } });

// ---------- networks ----------
$('nets').innerHTML = D.nets.filter((n) => !/^btc./.test(n.k)).map((n) => `<button type="button" data-k="${n.k}">${logo(n.k)}<span>${nameOf(n.k)}</span></button>`).join('');
let chosen = 'btc';
function showNet() { const n = net[chosen]; for (const b of $('nets').children) b.setAttribute('aria-pressed', b.dataset.k === chosen); $('npath').textContent = n.path; settle($('naddr'), $('pass').checked ? n.b : n.a); }
$('nets').onclick = (e) => { const b = e.target.closest('button'); if (b) { chosen = b.dataset.k; showNet(); } };
const showSeed = () => morph($('seedmap'), bitsOf($('pass').checked ? D.seed2 : D.seed), 32, '#ffffff', '#3f61c4');
$('pass').onchange = () => { showSeed(); showNet(); };
showNet(); showSeed();

morph($('filemap'), bitsOf($('filemap').dataset.hash), 16, '#dbe6ff', '#3a5bb5');

if (still || !S3) document.querySelectorAll('.say').forEach((e) => e.classList.add('on'));
document.querySelectorAll('#cover h2').forEach((h) => seen(h, () => h.classList.add('on'), .8));
// On a Mac and on phones no bar shows that the page goes on. This sign says so until the visitor scrolls.
const down = () => $('down').classList.toggle('on', scrollY < innerHeight * .15);
addEventListener('scroll', down, { passive: true }); down();
$('skip').onclick = () => $('cover').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });

// Beside the list there is always an answer, so the open question does not close on a wide page.
for (const x of document.querySelectorAll('#faq summary')) x.addEventListener('click', (e) => { if (!phone.matches && x.parentElement.open) e.preventDefault(); });
