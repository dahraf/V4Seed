import * as core from './core.js';
import { INFO, TEXT, versionIn } from './text.js';
import { LANGS, at as langAt, langIn, siteFile, themed } from './lang.js';
import { GROUPS, ICONS, UNLOCKED, CHECK, CLOSED, EYE, EYE_OFF, ALL, HOUSE } from './icons.js';
import { treeArt } from './tree-art.js';
import { draft, facts, label, langMenu, menuBox, menuSign, pictureOf, sign, themeButton } from './draw.js';
import { LOGOS } from './logos.js';
import PICTURES from 'pictures'; // the SVG files of vendor/, put in by build.js
import LICENSES from 'licenses'; // [name, text] of everything inside this file, put in by build.js

const $ = (id) => document.getElementById(id);
const hosted = /^https?:$/.test(location.protocol);
// Another site must not show this page in a frame, and an unencrypted copy could have been changed on its way.
const exposed = self !== top || (hosted && !isSecureContext);
const SECRETS = ['phrase', 'pass', 'seed', 'xkey', 'guesses', 'entropy', 'key', 'sealed', 'vault', 'password', 'share-in', 'share-pass', 'tries', 'broken'];
const IDLE = 10 * 60 * 1000;
const REPO = 'https://github.com/dahraf/V4Seed';
// The two pages with network access. This file never opens it by itself, the visitor presses a link.
const online = (page = 'bep2') => `${hosted ? '' : 'https://dahraf.github.io/V4Seed/'}${page}.html#${[lang, theme].filter(Boolean).join()}`;

// The page about the project says how to reach the maker, next to the warning about impostors.
const contact = () => (hosted ? '' : 'https://dahraf.github.io/V4Seed/') + themed(`${siteFile('about', langAt(lang))}#contact`, theme);
const siteHome = () => (hosted ? '' : 'https://dahraf.github.io/V4Seed/') + themed(siteFile('index', langAt(lang)), theme);

let lang = 'en';
let theme = ''; // 'light' or 'dark' once the visitor chose, else the device decides
let healthy = false;
let practice = false;
let view = 'home';
let netId = 'BTC Bitcoin';
let picked = ''; // the network chosen for the typed address, or every fitting one
let choosing = false; // the network dialog is open for the typed address
let typing = false; // the word at the cursor is unfinished, so it is not a mistake yet
let run = 0; // grows on every wipe or change, so work in progress stops
let busy = null; // { text, value, max }
let output = null; // { view, draw, wipe } for the current answer
let showKeys = false;
let columns = { pathCol: false, pub: false };
let lastTouch = Date.now();
let notice = ''; // key of the message at the top
let sealing = false; // the keys of a table are being locked, which can take longer than the idle limit
let quiet = 0; // the time a table was started by typing: it must not take the focus or flash
let soon = 0; // timer of the next such table
let unseen = false; // a long search ended while nobody was there
let whenStopped = null; // what a long search says when it is stopped
let agreed = false; // the visitor saw how long the search takes and started it

const num = (n) => Number(n).toLocaleString(LANGS[langAt(lang)].num);
/** @type {(k: string, ...args: any[]) => any} */
const t = (k, ...args) => { const v = TEXT[k][langAt(lang)]; return typeof v === 'function' ? v(...args) : v; };
const list = (items) => items.join(`${LANGS[langAt(lang)].comma} `);

try { healthy = core.selfTest(); } catch { healthy = false; }
// Only the website copy may be used online, and only after the visitor accepted the warning on this very page. The downloaded file never offers it.
let accepted = false;
const risky = () => accepted && navigator.onLine;
const unlocked = () => healthy && !exposed && (!navigator.onLine || accepted);
const usable = () => healthy && (practice || unlocked());

// ---------- small page helpers ----------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  if (props.className === 'warn') node.append(sign('warn'));
  node.append(...children.filter((c) => c != null));
  return node;
}

function svg(size, d, stroke) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  const p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', `0 0 ${size} ${size}`);
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', d);
  if (stroke) for (const [k, v] of [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v);
  s.append(p);
  return s;
}
const icon = (name) => svg(32, ICONS[name], true);

// The picture of a network, or its first letter.
function logo(net) {
  const key = LOGOS[net.id];
  return key ? pictureOf(key, PICTURES[key], 'coin') : el('span', { className: 'coin letter', 'aria-hidden': 'true' }, net.name[0].toUpperCase());
}

// A small i next to the name of a field. It opens an explanation under it.
const info = (key) => INFO[key][langAt(lang)];
const about = [];
for (const [i, n] of [...document.querySelectorAll('[data-i]')].entries()) {
  const key = n.dataset.i;
  const panel = el('div', { className: 'info', id: 'info-' + i, hidden: true });
  const button = el('button', { type: 'button', className: 'i', 'aria-expanded': 'false', 'aria-controls': panel.id, onclick: () => { panel.hidden = !panel.hidden; button.setAttribute('aria-expanded', String(!panel.hidden)); } }, 'i');
  const legend = n.closest('legend');
  const row = el('div', { className: 'lab' });
  if (legend) { legend.append(button); legend.after(panel); } else { n.before(row); row.append(n, button); row.after(panel); }
  if (n.dataset.step) row.prepend(el('span', { className: 'step' }));
  about.push({ key, panel, button });
}
function drawInfo() {
  for (const { key, panel, button } of about) {
    const [name, what, advice] = info(key);
    button.setAttribute('aria-label', t('about', name));
    panel.replaceChildren(el('b', {}, name), el('p', {}, what), el('p', {}, el('b', {}, t('aboutPick') + ' '), advice));
  }
}

// Radio cards for a hidden <select>: [value, name, note, code, names of signs or logos].
// The first `top` are always visible, the rare rest is folded.
function choices(id, list, top = list.length) {
  const box = $(id + '-choices');
  const print = JSON.stringify([lang, list]);
  if (list.length <= top + 1) top = list.length;
  if (box.dataset.print !== print) {
    const open = !!box.querySelector('details')?.open || list.findIndex(([v]) => String(v) === $(id).value) >= top;
    box.dataset.print = print;
    const cards = list.map(([v, name, note, code, signs]) => el('label', { className: 'choice' },
      el('input', { type: 'radio', name: id + '-choice', value: v, oninput: () => { $(id).value = v; } }),
      el('span', {}, el('b', {}, name), code ? el('code', {}, code) : null, note ? el('small', {}, note) : null), signs ? el('span', { className: 'signs' }, ...signs.map(sign)) : null));
    box.replaceChildren(...cards.slice(0, top), ...(cards.length > top ? [el('details', { open }, el('summary', {}, t('moreChoices')), el('div', { className: 'rest' }, ...cards.slice(top)))] : []));
  }
  for (const n of box.querySelectorAll('input')) n.checked = n.value === $(id).value;
}

function qrImage(text, name) {
  const squares = core.qr(text);
  const image = svg(squares.length, squares.flatMap((r, y) => r.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join(''));
  image.setAttribute('class', 'qr blur');
  image.setAttribute('role', 'img');
  image.removeAttribute('aria-hidden');
  image.setAttribute('aria-label', t('qrOf', name));
  image.setAttribute('shape-rendering', 'crispEdges');
  return image;
}

async function copy(text, note) {
  try { await navigator.clipboard.writeText(text); note.textContent = t('copied'); } catch { note.textContent = t('copyFail'); }
}

// A named value with copy and QR buttons. A secret one stays hidden until its button is pressed.
function value(name, text, { secret = false, qr = true, words = false } = {}) {
  const body = el('dd');
  const draw = (open, code) => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    const acts = el('div', { className: 'acts' });
    if (secret) acts.append(el('button', { type: 'button', className: 'second', onclick: () => { if (usable()) draw(!open, false); }, 'aria-expanded': String(open), 'aria-label': `${t(open ? 'hide' : 'show')}: ${name}` }, svg(32, open ? EYE_OFF : EYE, true), t(open ? 'hide' : 'show')));
    if (open) {
      acts.append(el('button', { type: 'button', className: 'second', 'aria-label': `${t('copy')}: ${name}`, onclick: () => copy(text, note) }, sign('copy'), t('copy')));
      if (qr) acts.append(el('button', { type: 'button', className: 'second', 'aria-label': t('qrOf', name), 'aria-pressed': String(!!code), onclick: () => draw(true, !code) }, sign('qr'), t('qr')));
    }
    body.replaceChildren(...(open ? [el('span', { className: `data${secret ? ' blur' : ''}${words ? ' words' : ''}` }, text)] : []), acts, ...(open && code ? [qrImage(text, name)] : []), note);
  };
  draw(!secret, false);
  return [el('dt', {}, name), body];
}
// Covers words, keys and QR codes from people nearby. It stands next to what it covers.
function eye() {
  const on = document.body.classList.contains('private');
  return el('button', { type: 'button', className: 'quiet eye', 'aria-pressed': String(on), onclick: (e) => { const place = e.currentTarget.parentElement; document.body.classList.toggle('private'); render(); place.querySelector('.eye')?.focus(); } }, svg(32, on ? EYE_OFF : EYE, true), t(on ? 'privacyOff' : 'privacy'));
}
const link = (href, text, props = {}) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', ...props }, ...[text].flat());
const plain = (name, text) => [el('dt', {}, name), el('dd', {}, el('span', { className: 'data' }, text))];

function plate(words, wrong = []) {
  return el('ol', { className: 'plate blur' }, ...words.map((w, i) => el('li', { className: wrong.includes(i + 1) ? 'wrong' : '' }, el('span', {}, String(i + 1)), w)));
}
const cells = (phrase) => phrase.split(/\s+/).filter(Boolean).map((w) => w.normalize('NFC'));

function options(select, pairs) {
  const old = select.value;
  select.replaceChildren(...pairs.map(([v, text]) => new Option(text, v)));
  if (pairs.some(([v]) => String(v) === old)) select.value = old;
}

const pause = () => new Promise((done) => setTimeout(done, 0));
const error = (id, text) => { $(id + '-err').textContent = text; if (text) { const d = $(id + '-err').closest('details'); if (d) d.open = true; } };

// ---------- drawing ----------

// Names of the parts of the page that belong to the current job.
const parts = () => [view, ...(view === 'bip38' ? [document.querySelector('[name=tool]:checked').value] : []), ...(view === 'repair' ? ['fix-' + $('fix').value] : []), ...(view === 'shares' ? [document.querySelector('[name=share-mode]:checked').value] : [])];

function render() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = LANGS[langAt(lang)].dir;
  document.title = view === 'home' ? 'V4Seed' : `${t(view)} | V4Seed`;
  for (const n of document.querySelectorAll('[data-t]')) label(n, t(n.dataset.t));
  for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', t(n.dataset.label));
  for (const n of document.querySelectorAll('[data-placeholder]')) n.placeholder = t(n.dataset.placeholder);
  for (const n of document.querySelectorAll('[data-facts]')) if (n.lang !== lang) { n.lang = lang; facts(n, t(n.dataset.facts)); }
  for (const n of document.querySelectorAll('[data-list]')) if (n.lang !== lang) { n.lang = lang; n.replaceChildren(...t(n.dataset.list).map((x) => el('li', {}, x))); }
  for (const n of document.querySelectorAll('[data-options]')) options(n, n.dataset.options.split(' ').map((p) => p.split(':')).map(([v, k]) => [v, t(k)]));
  if (theme) root.dataset.theme = theme;
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  for (const n of document.querySelectorAll('.theme')) themeButton(n, dark, t(dark ? 'toLight' : 'toDark'));
  $('menu').replaceChildren(svg(32, menuSign(), true), t('menu'));
  $('menu-box').setAttribute('aria-label', t('menu'));
  langMenu($('lang'), lang, (x) => { lang = x; if ($('nets').open) $('nets').close(); if ($('row').open) $('row').close(); render(); });
  draft($('draft'), lang, () => { lang = 'en'; render(); });
  document.body.classList.toggle('home', view === 'home');

  $('net').className = !healthy ? 'bad' : unlocked() && !practice && !risky() ? 'off' : practice || exposed ? '' : 'on';
  $('net-text').textContent = t(!healthy ? 'selfBad' : practice ? 'practiceOn' : exposed ? 'exposed' : risky() ? 'riskOn' : (hosted ? 'site' : '') + (navigator.onLine ? 'online' : 'offline'));
  $('practice-end').hidden = !practice;
  // Three steps: go offline, type, clear. The file shows them all the time, the website copy once the internet is off.
  const off = unlocked() && !practice && !risky();
  const steps = healthy && !practice && !exposed && !risky() && !['trust', 'terms'].includes(view) && (off || !hosted);
  const at = !off ? 0 : output ? 2 : 1;
  $('net-title').hidden = $('net-steps').hidden = !steps;
  $('net-text').hidden = steps && !(off && hosted);
  if (steps) {
    $('net-title').replaceChildren(sign(off ? 'unlock' : 'lock'), t(off ? 'netReady' : 'netAsk'));
    $('net-steps').replaceChildren(...t('netSteps').map(([mark, name, text], i) => el('li', { className: i < at ? 'done' : i === at ? 'now' : '' }, el('i', { className: 'cube' }, sign(i < at ? 'yes' : mark)), el('div', {}, el('b', {}, name), el('small', {}, text)))));
  }
  $('risk').hidden = !hosted || exposed || !healthy || practice || accepted || !navigator.onLine || view === 'trust' || view === 'terms';
  // The box says the same and more, so the line above it is not needed as well.
  $('net').hidden = !$('risk').hidden && !['home', 'trust', 'terms'].includes(view);
  // Mentions donations when everything is cleared and nothing secret is on the page. The addresses are on the website, not here.
  $('notice').replaceChildren(...(notice ? [t(notice)] : []), ...(notice === 'cleared' && !holdsSecret() ? [el('div', { className: 'treat' }, el('i', { className: 'cube' }, sign('heart')), el('p', {}, el('b', {}, t('giveTitle')), ` ${t('giveText')}${navigator.onLine ? '' : ` ${t('giveLater')}`}`), link(online('donate'), t('giveButton')))] : []));
  const open0 = unlocked() || practice;
  const pill = t(!healthy ? 'pillBad' : practice ? 'pillPractice' : risky() ? 'pillRisk' : unlocked() ? 'pillOff' : navigator.onLine ? 'pillOn' : 'pillLocked');
  // Redrawn only when it changes, so that the lock opens once and not at every key press.
  if ($('pill').textContent !== pill) { $('pill').className = $('net').className; $('pill').replaceChildren(svg(32, open0 ? UNLOCKED : CLOSED, true), pill); }
  $('back').replaceChildren(svg(32, 'M12 5l11 11-11 11', true), t('allJobs'));
  drawInfo();

  // While online, the task that begins online opens there. Its page looks the same and leads back here for the signature.
  const open1 = (j, className, ...inside) => {
    const away = j === 'check' || (j === 'bep2' && hosted && navigator.onLine);
    // The address check is a page of its own. It opens in a new tab, so that nothing typed here gets lost.
    const b = away ? el('a', { href: online(j), className, ...(j === 'check' && { target: '_blank', rel: 'noopener noreferrer' }) }, ...inside) : el('button', { type: 'button', className, onclick: (e) => { const box = $('menu-box'); if (!box.open || matchMedia('(prefers-reduced-motion:reduce)').matches) { if (box.open) box.close(); return go(j); } e.currentTarget.classList.add('picked'); setTimeout(() => { box.close(); go(j); }, 190); } }, ...inside);
    b.dataset.job = j;
    if (j === view) b.setAttribute('aria-current', 'page');
    return b;
  };
  // Every sign stands on a block in the colour of its group (style.css), like the blocks at the forks of the tree.
  const cube = (inner) => el('i', { className: 'cube' }, inner);
  const set = (g, ...inside) => { const n = el('section', { className: 'set' }, el('h2', {}, t(g)), ...inside); n.dataset.g = g; return n; };
  // Ways out of the tool. The website copy opens them here while nothing would be lost, else in a new tab.
  const out = (href, d, name, props) => el('li', {}, el('a', { href, className: 'away', ...((!hosted || holdsSecret()) && { target: '_blank', rel: 'noopener noreferrer' }), ...props }, cube(typeof d === 'string' ? svg(32, d, true) : d), el('span', {}, name)));
  const menu = () => [set('gStart', el('ul', {}, out(siteHome(), HOUSE, t('siteHome')), el('li', {}, open1('home', '', cube(svg(32, ALL, true)), el('span', {}, t('allJobs')))), out(online(siteFile('help', langAt(lang)).slice(0, -5)), sign('guide'), t('siteHelp')), out(online('donate'), sign('heart'), t('siteGive')), out(contact(), sign('chat'), t('contact')))),
    ...GROUPS.map(([g, jobs]) => set(g, el('ul', {}, ...jobs.map((j) => el('li', {}, open1(j, '', cube(icon(j)), el('span', {}, t(j))))))))];
  $('nav').replaceChildren(...menu());
  $('menu-list').replaceChildren(...menu());
  for (const n of document.querySelectorAll('.away[href*="donate.html"]')) n.parentElement.classList.add('give');
  hideGive();
  const card = (j, className, ...more) => open1(j, className, cube(icon(j)), el('span', {}, el('b', {}, t(j)), el('small', {}, t(j + 'Text', num(core.NETWORKS.length)))), ...more);
  $('jobs').replaceChildren(card('find', 'first', el('i', { className: 'begin' }, t('begin')), pictureOf('tree', treeArt({ lit: 6 }), 'tree')),
    ...GROUPS.map(([g, jobs]) => set(g, el('div', {}, ...jobs.filter((j) => j !== 'find').map((j) => card(j, ''))))));
  for (const n of document.querySelectorAll('[data-online]')) n.href = online();
  $('foot').replaceChildren(
    el('p', { className: 'ask' }, t('neverAsk')),
    el('ul', {}, out(siteHome(), HOUSE, t('siteHome')), el('li', {}, open1('trust', 'link', sign('trust'), t('trust'))), el('li', {}, el('button', { type: 'button', className: 'link', onclick: () => { go('trust'); $('licenses').open = true; $('licenses').scrollIntoView({ block: 'start' }); } }, sign('license'), t('licenses'))),
      out(contact(), sign('chat'), t('contact')), el('li', {}, link(REPO, [sign('github'), t('source1')])), out(online('donate'), sign('heart'), t('siteGive'))),
    el('p', {}, `${t('version')} ${versionIn(langAt(lang))}. ${t('footer')}`));
  $('foot').querySelector('.away[href*="donate.html"]').parentElement.classList.add('give');
  hideGive();
  $('get').hidden = !hosted;
  $('view-home').hidden = view !== 'home';
  $('view-trust').hidden = view !== 'trust';
  $('view-terms').hidden = view !== 'terms';
  $('work').hidden = ['home', 'trust', 'terms'].includes(view);
  if (view === 'trust') drawTrust();
  if (view === 'terms') $('view-terms').replaceChildren(el('h1', {}, t('terms')), el('p', { className: 'lead' }, t('termsText')), el('dl', {}, ...Object.keys(INFO).flatMap((k) => { const [name, what, advice] = info(k); return colour(el('div', { className: 'tile' }, el('dt', { className: 'head' }, cube(sign(TERM_SIGNS[k])), name), el('dd', {}, el('p', {}, what), el('p', {}, advice))), k); })));
  if ($('work').hidden) return;

  $('title').replaceChildren(cube(icon(view)), t(view));
  $('heading').dataset.g = GROUPS.find(([, jobs]) => jobs.includes(view))[0];
  $('risk').dataset.g = 'gExpert';
  $('subtitle').textContent = t(view + 'Text', num(core.NETWORKS.length));
  const now = parts();
  for (const n of document.querySelectorAll('[class*="for-"]')) n.hidden = !now.some((p) => n.classList.contains('for-' + p));
  for (const n of document.querySelectorAll('.not-repair')) n.hidden = view === 'repair';
  $('practice').hidden = practice || !healthy;
  $('wipe').disabled = !practice && !holdsSecret() && !['target', 'request', 'old-address', 'token', 'amount', 'to', 'fixed', 'resume', 'broken-address'].some((id) => $(id).value);
  if (view === 'bep2') drawRoute();
  const open = usable();
  for (const id of SECRETS) { $(id).disabled = !open; $(id).readOnly = practice; }
  for (const n of document.querySelectorAll('.act')) n.disabled = !open || !!busy;
  drawSource();
  drawOptions();
  drawStrength();
  drawSteps();
  drawOutput();
}

// The sign of each word in the list of terms.
const TERM_SIGNS = { target: 'home', phrase: 'terms', pass: 'lock', srcKind: 'pen', seed: 'hash', xkey: 'key', rounds: 'again', path: 'path', guesses: 'help', method: 'shuffle', length: 'columns', lang: 'check', network: 'bep2', form: 'license', account: 'wallet', change: 'order', start: 'meter', hardened: 'trust', priv: 'fixkey', pub: 'unlock', password: 'bip38', childKind: 'bip85', keystore: 'keystore', shares: 'shares', checksum: 'yes' };

// Blue: about the words. Orange: about keys. Purple: about addresses.
const colour = (node, k) => { node.dataset.g = ['phrase', 'pass', 'seed', 'rounds', 'guesses', 'method', 'length', 'lang', 'checksum', 'srcKind'].includes(k) ? 'gFix' : ['priv', 'pub', 'xkey', 'hardened', 'password', 'childKind', 'keystore', 'shares'].includes(k) ? 'gExpert' : 'gMake'; return node; };

// The three steps of moving a BEP2 token. This tool is the middle one.
function drawRoute() {
  $('route').dataset.g = 'gOld';
  $('route').replaceChildren(...t('route').map(([net, name, text], i) => el('li', { className: i === 1 ? 'now' : '' }, el('i', { className: 'cube' }, sign(['check', 'plane', 'send'][i])), el('small', {}, net), el('b', {}, `${num(i + 1)}. ${name}`), el('span', {}, text))));
  if ($('route').children[1]) $('route').children[1].setAttribute('aria-current', 'step');
  $('to-online').hidden = practice || !!$('request').value.trim();
}

// The numbers in front of the fields. A finished step shows a check mark.
const STEPS = { find: ['target', 'source', 'how'], assets: ['source'], repair: ['target', 'source', 'how'], keys: ['source', 'network', 'place'], bip85: ['source', 'child'] };
// What the typed words can be. Kept until they change, because every key press asks for it.
let kindsOf = { text: '', kinds: [] };
function kindsNow() {
  const text = JSON.stringify([core.normalizePhrase($('phrase').value), $('pass').value]);
  if (kindsOf.text !== text) kindsOf = { text, kinds: core.phraseKinds($('phrase').value, $('pass').value) };
  return kindsOf.kinds;
}
function sourceDone() {
  const kind = view === 'repair' ? 'phrase' : $('src-kind').value;
  if (kind === 'seed') return !!core.readHex($('seed').value, 16, 64);
  if (kind === 'xkey') return !!$('xkey').value.trim();
  const words = core.normalizePhrase($('phrase').value);
  return view === 'repair' ? words.split(' ').length > 9 : kindsNow().some((k) => !['electrum2fa', 'slip39'].includes(k));
}
function drawSteps() {
  const steps = STEPS[view] ?? [];
  const done = { target: targets().length > 0, source: steps.length > 0 && sourceDone() };
  for (const n of document.querySelectorAll('[data-step]')) {
    const badge = n.closest('.lab').querySelector('.step');
    const at = steps.indexOf(n.dataset.step);
    const state = `${lang} ${at} ${!!done[n.dataset.step]}`;
    badge.hidden = at < 0;
    if (badge.dataset.state === state) continue;
    badge.dataset.state = state;
    badge.classList.toggle('done', !!done[n.dataset.step]);
    badge.replaceChildren(done[n.dataset.step] ? svg(32, CHECK, true) : num(at + 1));
  }
}

// How many passwords the typed pieces make.
function drawCount(id, mix, out) {
  const plan = $(mix).checked && $(id).value.trim() ? core.passwordPlan($(id).value, true) : undefined;
  $(out).textContent = plan === undefined ? '' : plan ? t('mixCount', num(plan.total)) : t('mixMany', num(core.MAX_PIECES));
}
function drawSource() {
  const kind = view === 'repair' ? 'phrase' : $('src-kind').value;
  $('src-phrase').hidden = kind !== 'phrase';
  $('phrase-extra').hidden = kind !== 'phrase';
  $('src-seed').hidden = kind !== 'seed';
  $('src-xkey').hidden = kind !== 'xkey';
  choices('fix', [['words', t('fixWords'), t('fixNotes').words, '', ['repair']], ['order', t('fixOrder'), t('fixNotes').order, '', ['order']], ['pass', t('fixPass'), t('fixNotes').pass, '', ['lock']]]);
  drawCount('guesses', 'mix', 'mix-count');
  drawCount('tries', 'tries-mix', 'tries-count');
  $('phrase-hint').textContent = t(practice ? 'sampleHint' : !usable() ? (exposed ? 'exposed' : hosted ? 'sitelocked' : 'locked') : view !== 'repair' ? 'phraseHint' : $('fix').value === 'words' ? 'repairHint' : $('fix').value === 'order' ? 'orderHint' : 'phraseHint');
  for (const id of ['pass', 'password', 'share-pass']) $(id + '-show').textContent = t($(id).type === 'password' ? 'show' : 'hide');
  choices('src-kind', [['phrase', t('srcPhrase'), t('srcNotes').phrase, '', ['terms']], ['seed', t('srcSeed'), t('srcNotes').seed, '', ['hash']], ['xkey', t('srcXkey'), t('srcNotes').xkey, '', ['key']]]);
  drawTarget();
  drawHow();
  drawWords();
}

const FRONT = ['BTC Bitcoin', 'ETH Ethereum', 'BSC Binance Smart Chain', 'TRX Tron', 'ETC Ethereum Classic'];
// Networks the typed address fits, the popular ones first, and the chosen one alone if there is one.
const rank = (net) => { const at = FRONT.indexOf(net.id); return at >= 0 ? at : net.popular ? 10 : LOGOS[net.id] ? 11 : 12; };
const typed = () => core.recognize($('target').value.replace(/\s+/g, '')).sort((a, b) => rank(a.net) - rank(b.net));
const targets = () => typed().filter((x) => !picked || x.net.id === picked);
const netsOf = (found) => [...new Map(found.map((f) => [f.net.id, f.net])).values()];

function drawTarget() {
  const text = $('target').value.trim();
  const found = typed();
  const nets = netsOf(found);
  if (picked && !nets.some((n) => n.id === picked)) picked = '';
  $('target-state').className = nets.length ? 'ok' : 'hint';
  $('target-state').textContent = !text ? '' : !nets.length ? t('targetNot') : t(nets.length > 1 ? 'targetMany' : 'targetOne');
  // Redrawn only when the networks change, so that the logos do not appear anew at every key press.
  const print = JSON.stringify([lang, picked, nets.map((n) => n.id)]);
  $('coins').hidden = !nets.length;
  if ($('coins').dataset.print === print) return;
  const fresh = $('coins').dataset.nets !== nets.map((n) => n.id).join();
  $('coins').dataset.print = print;
  $('coins').dataset.nets = nets.map((n) => n.id).join();
  $('coins').classList.toggle('fresh', fresh);
  $('coins').classList.toggle('one', nets.length === 1);
  if (nets.length === 1) {
    const forms = core.formsOf(nets[0]).length > 1 ? t('forms')[found[0].form] : '';
    return $('coins').replaceChildren(logo(nets[0]), el('span', {}, el('b', {}, nets[0].name), forms ? el('small', {}, forms) : null));
  }
  const pick = (id) => { picked = id; inputChanged(); $('coins').querySelector('[aria-pressed=true]')?.focus(); };
  const button = (id, ...inside) => el('button', { type: 'button', 'aria-pressed': String(picked === id), onclick: () => pick(id) }, ...inside);
  const front = nets.slice(0, nets.length > 5 ? 4 : 5);
  const chosen = nets.find((n) => n.id === picked);
  if (chosen && !front.includes(chosen)) front[front.length - 1] = chosen;
  $('coins').replaceChildren(button('', el('span', { className: 'stack' }, ...nets.slice(0, 3).map(logo)), t('anyNet')), ...front.map((n) => button(n.id, logo(n), n.name)),
    ...(nets.length > 5 ? [el('button', { type: 'button', 'aria-haspopup': 'dialog', onclick: () => openNets(true) }, el('span', { className: 'coin letter', 'aria-hidden': 'true' }, '+' + num(nets.length - front.length)), t('moreNets'))] : []));
}

// A path cut into its steps, with the meaning of each one.
// `found`: the branch ends at the address that was looked for.
function pathParts(path, found) {
  return el('ol', { className: 'path', 'aria-label': t('pathCol') }, ...core.explainPath(path).map(([step, name]) => el('li', {}, el('b', {}, step), el('span', {}, t('steps')[name]))), found && el('li', { className: 'shut' }, el('b', {}, sign('lock')), el('span', {}, t('yourKey'))), found && el('li', { className: 'leaf' }, el('b', {}, sign('yes')), el('span', {}, t('yourAddress'))));
}

// The logo of the wallet a ready-made path is named after.
const WALLET_SIGNS = { ledgerLive: ['ledger'], coinomi: ['ledger'], ledgerEtc: ['ledger'], ledger: ['ledger'], ledgerNew: ['ledger'], trust: ['trustwallet'], trezor: ['trezor'], custom: ['pen'] };

// Which wallet made the address: ready-made paths of the recognized network.
function drawHow() {
  const first = targets()[0];
  $('how-wait').hidden = !!first;
  $('how-open').hidden = !first;
  if (!first) return;
  const presets = core.pathPresets(first.net, first.form);
  const evm = first.net.type === 'eth';
  const show = (p) => p.template && core.fillPath(p.template);
  options($('how'), [['auto', 'auto'], ...presets.map((p) => [p.id, p.id])]);
  choices('how', [['auto', t('howAuto'), t('howAutoText'), '', ['help']], ...presets.map((p) => [p.id, t('places')[p.kind], t('placeNotes')[p.kind === 'standard' && evm ? 'standardEvm' : p.kind], show(p), p.kind === 'standard' && evm ? ['metamask', 'trustwallet'] : WALLET_SIGNS[p.kind]])], 3);
  const how = $('how').value;
  $('path-box').hidden = how !== 'custom';
  $('deep-box').hidden = view !== 'find' || how === 'custom';
  const path = how === 'custom' ? core.normalizePath($('path').value) : how === 'auto' ? '' : show(presets.find((p) => p.id === how));
  $('how-parts').replaceChildren(...(path && core.isValidPath(path) ? [pathParts(path)] : []));
}

function chip(word, pick) {
  return el('button', { type: 'button', className: 'chip', onpointerdown: (e) => e.preventDefault(), onclick: pick }, word.normalize('NFC')); // preventDefault keeps the phone keyboard open
}

function replaceWord({ start, end }, word) {
  const box = $('phrase');
  const current = typing && box.selectionStart >= start && box.selectionStart <= end;
  const space = current && !/^\s/.test(box.value.slice(end)) ? ' ' : '';
  box.setRangeText(word + space, start, end, current ? 'end' : 'preserve');
  if (current && !space) box.selectionStart = box.selectionEnd = start + word.length + 1;
  if (current || document.activeElement !== box) box.focus();
  phraseChanged();
}

// The word plate, suggestions for the word at the cursor, and fixes for words that are not in the list.
function drawWords() {
  const box = $('phrase');
  const words = box.disabled ? [] : core.splitWords(box.value);
  const phrase = words.map((w) => w.word).join(' ');
  const language = core.languageOf(phrase);
  const at = typing ? words.findIndex((w) => box.selectionStart > w.start && box.selectionStart <= w.end) : -1;
  const ideas = at < 0 || practice || kindsNow().length ? [] : core.suggestWords(words[at].word, 6, language).filter((w) => w !== words[at].word);
  $('ideas').hidden = !ideas.length;
  $('ideas').setAttribute('aria-label', t('ideas'));
  $('ideas').replaceChildren(...ideas.map((w) => chip(w, () => replaceWord(words[at], w))));
  const other = words.length ? kindsNow().filter((k) => k !== 'bip39') : [];
  const oldWords = words.length > 3 && words.every((w, i) => i === at || core.isOldWord(w.word));
  const wrong = other.length || oldWords ? [] : words.map((w, i) => ({ ...w, i })).filter((w) => w.i !== at && !w.word.endsWith('?') && !core.isWord(w.word, language));
  $('plate').hidden = !words.length;
  $('phrase-eye').hidden = !words.length;
  $('phrase-eye').replaceChildren(eye());
  $('plate').replaceChildren(...plate(words.map((w) => w.word.normalize('NFC')), wrong.map((w) => w.i + 1)).childNodes);
  const check = words.length ? core.checkPhrase(phrase, language) : null;
  $('phrase-ok').textContent = check?.ok ? t(check.short ? 'goodShort' : 'good', num(check.count), core.LANGUAGES[check.lang].name) : other.length && !['electrum2fa', 'slip39'].includes(other[0]) ? t('kindGood', t('kindNames')[other[0]]) : '';
  $('fixes').hidden = !wrong.length || practice;
  $('fix-list').replaceChildren(...wrong.slice(0, 3).map((w) => {
    const near = core.suggestWords(w.word, 4, language);
    return el('li', {}, t('fixWord', num(w.i + 1)), near.length ? el('div', { className: 'chips' }, ...near.map((x) => chip(x, () => replaceWord(w, x)))) : t('noWord'));
  }));
}

const network = () => core.findNetwork(netId);

// The dialog with every network, or with those the typed address fits.
function openNets(forTarget) { choosing = forTarget; $('filter').value = ''; drawNets(); $('nets').showModal(); }
function drawNets() {
  const chosen = choosing ? picked : netId;
  const all = choosing ? netsOf(typed()) : core.NETWORKS;
  const search = $('filter').value.trim().toLowerCase();
  const fits = all.filter((n) => (n.id + ' ' + n.same.join(' ')).toLowerCase().includes(search));
  const item = (n) => { const b = el('button', { type: 'button', onclick: () => pickNet(n.id) }, logo(n), el('b', {}, n.name, search && !n.id.toLowerCase().includes(search) ? el('small', {}, t('sameAs', n.same.find((x) => x.toLowerCase().includes(search)) ?? '')) : ''), el('span', {}, n.ticker)); b.dataset.net = n.id; if (n.id === chosen) b.setAttribute('aria-current', 'true'); return b; };
  const group = (name, nets, className) => (nets.length ? [el('h3', {}, name), el('div', { className }, ...nets.map(item))] : []);
  $('nets-list').replaceChildren(...(!fits.length ? [el('p', { className: 'hint' }, t('noNet'))] : search ? [el('div', { className: 'rows' }, ...fits.map(item))]
    : [...group(t('popular'), fits.filter((n) => n.popular), 'grid'), ...group(t('others'), fits.filter((n) => !n.popular), 'rows')]));
}
function pickNet(id) {
  $('nets').close();
  if (choosing) { picked = id; return inputChanged(); }
  if (id === netId) return;
  netId = id;
  $('form').replaceChildren();
  $('place').replaceChildren();
  inputChanged();
}

// Old wallets may harden the last step. The standard paths and ed25519 leave no choice.
const mayHarden = (net, preset) => !core.isEd25519(net) && !core.needsWords(net) && !['standard', 'ledgerLive'].includes(preset.id);

function drawOptions() {
  const net = network();
  $('network').replaceChildren(logo(net), el('span', {}, el('b', {}, `${net.name} (${net.ticker})`), el('small', {}, t(net.published ? 'netPublished' : net.sourced ? 'netSourced' : 'netCompared'))), el('i', {}, t('change1')));
  const forms = core.formsOf(net);
  // The usual form of today's wallets comes first.
  const usual = forms.includes('segwit') && ['BTC', 'LTC'].includes(net.ticker) ? ['segwit', ...forms.filter((f) => f !== 'segwit')] : forms;
  options($('form'), usual.map((f) => [f, f]));
  $('form-box').hidden = usual.length < 2 || !['keys', 'key'].includes(view);
  choices('form', usual.map((f) => [f, t('forms')[f], t('formNotes')[f]]), 4);

  drawShares();
  const presets = core.pathPresets(net, $('form').value);
  const show = (p) => core.fillPath(p.template, core.parseNumber($('account').value) || 0, $('chain').value || 0, core.parseNumber($('start').value) || 0);
  options($('place'), presets.map((p) => [p.id, p.id]));
  choices('place', presets.map((p) => [p.id, t('places')[p.kind], t('placeNotes')[p.kind], p.template && show(p), WALLET_SIGNS[p.kind]]), 2);
  const preset = presets.find((p) => p.id === $('place').value);
  const base = core.normalizePath($('base').value);
  const now = preset.id === 'custom' ? (core.isValidPath(base) ? base + '/0' : '') : show(preset) + (mayHarden(net, preset) && $('hardened').checked ? "'" : '');
  $('place-parts').replaceChildren(...(!now || $('src-kind').value === 'xkey' ? [] : [pathParts(now)]));
  $('base-box').hidden = preset.id !== 'custom';
  $('acc-box').hidden = !preset.template.includes('A');
  $('chain-box').hidden = !preset.template.includes('C');
  $('hardened-box').hidden = !mayHarden(net, preset);
  $('ltub-box').hidden = net.id !== 'LTC Litecoin';

  const method = document.querySelector('[name=method]:checked').value;
  $('by-entropy').hidden = method !== 'entropy';
  $('length-label').textContent = t(method === 'entropy' ? 'entWords' : 'length');
  const sizes = [12, 15, 18, 21, 24, 3, 6, 9].map((n) => [n, t('lengthOption', num(n), num((n * 32) / 3))]);
  options($('length'), method === 'entropy' ? [['raw', t('entRaw')], ...sizes.slice(0, 5)] : sizes);
  $('length-warn').textContent = Number($('length').value) < 12 ? t('shortWarn') : '';
  const languages = Object.entries(core.LANGUAGES).map(([id, l]) => [id, l.name]);
  options($('word-lang'), languages);
  options($('ent-type'), [['', t('entAuto')], ...Object.entries(t('entNames'))]);
  if (method === 'entropy') drawEntropy();

  const task = { lock: 'runLock', unlock: 'runUnlock', keystore: 'runVault', bip85: 'runChild', key: 'runKey', bep2: 'runBep2' }[parts().at(-1)] ?? 'runKey';
  $('run-tool').replaceChildren(sign({ runLock: 'lock', runUnlock: 'unlock', runVault: 'keystore', runChild: 'bip85', runBep2: 'pen' }[task] ?? 'key'), t(task));
  options($('child-kind'), Object.entries(t('childKinds')));
  choices('child-kind', Object.entries(t('childKinds')).map(([k, name]) => [k, name, t('childNotes')[k], '', [{ phrase: 'terms', hex: 'hash', password: 'lock' }[k] ?? 'key']]));
  options($('child-words'), [12, 15, 18, 21, 24].map((n) => [n, num(n)]));
  options($('child-lang'), languages);
  $('child-words-box').hidden = $('child-kind').value !== 'phrase';
  $('child-length-box').hidden = !['hex', 'password'].includes($('child-kind').value);
}

const entropyNow = () => core.readEntropy($('entropy').value, $('ent-type').value || undefined, $('length').value, $('word-lang').value);
const guessTime = (bits, rate) => t('howLong', core.crackSeconds(bits, rate));
function drawEntropy() {
  const info = entropyNow();
  $('entropy-info').textContent = info.events ? t('entInfo', t('entNames')[info.type], num(info.events), num(info.bits)) : '';
  $('entropy-strength').textContent = info.events ? t('entStrength', guessTime(core.entropyStrength(info.seen, info.bits), core.RATE.PHRASE)) : '';
  error('entropy', [info.events && info.weak ? t('entWeak') : '', info.ignored ? t('entIgnored') : ''].filter(Boolean).join(' '));
}
// A rough, deliberately low estimate of how long guessing a chosen password would take, shown where the visitor types one.
function drawStrength() {
  const pass = $('pass').value;
  $('pass-strength').textContent = pass ? t('passStrength', guessTime(core.passwordStrength(pass), core.RATE.PHRASE)) : '';
  const lock = $('password').value;
  $('lock-strength').textContent = lock && parts().at(-1) === 'lock' ? t('lockStrength', guessTime(core.passwordStrength(lock), core.RATE.LOCK)) : '';
}

function drawShares() {
  if (view !== 'shares') return;
  const split = parts().at(-1) === 'split';
  const kinds = Object.entries(t('shareKinds'));
  options($('share-kind'), kinds.map(([k]) => [k, k]));
  choices('share-kind', kinds.map(([k, [name, note]]) => [k, name, note]));
  const slip = $('share-kind').value === 'slip39';
  $('share-in-label').textContent = t(split ? 'shareWords' : 'shareParts');
  $('share-in-hint').textContent = t(split ? 'shareWordsHint' : 'sharePartsHint');
  const numbers = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, num(from + i)]);
  const old = $('share-count').value;
  options($('share-count'), numbers(2, slip ? 16 : 4));
  if (!old) $('share-count').value = '3';
  options($('share-need'), numbers(2, Number($('share-count').value)));
  $('share-need-box').hidden = !slip;
  $('share-pass-box').hidden = !slip;
  $('share-pass-hint').textContent = t(split ? 'sharePassNew' : 'sharePassHint');
  $('run-shares').replaceChildren(sign('shares'), t(split ? 'runSplit' : 'runJoin'));
}

function drawOutput() {
  const box = $('output');
  if (busy) {
    const bar = el('progress', { max: busy.max || 1 });
    if (busy.max) bar.value = busy.value;
    box.replaceChildren(el('p', { id: 'busy-text' }, busy.text), bar, el('button', { type: 'button', className: 'danger', onclick: () => { const say = whenStopped; clear(); if (say) finish(say()); else render(); } }, sign('stop'), t('stop')));
  } else if (output) box.replaceChildren(el('div', { className: `acts tools${$('phrase-eye').offsetParent ? ' again' : ''}` }, eye()), ...output.draw(), el('div', { className: 'acts again' }, el('button', { type: 'button', className: 'danger', onclick: () => { wipe('cleared'); $('notice').scrollIntoView({ block: 'center' }); } }, sign('trash'), t('wipeDone'))));
  else box.replaceChildren(...(t('guides')[view] ? [el('div', { className: 'guide' }, el('h2', {}, t('guide')), el('ol', {}, ...t('guides')[view].map((s) => el('li', {}, s))))] : []), el('p', { className: 'empty' }, t({ find: 'emptyFind', repair: 'emptyRepair', create: 'emptyCreate', keys: 'emptyKeys' }[view] ?? 'emptyTools')));
}

function progress(text, value, max) {
  if (quiet && Date.now() - quiet < 900) return;
  const first = !busy;
  busy = { text, value, max };
  if (first) return render();
  if (!$('busy-text')) return drawOutput();
  $('busy-text').textContent = text;
  const bar = $('output').querySelector('progress');
  if (max) { bar.max = max; bar.value = value; }
}

function finish(answer) {
  busy = null;
  output = answer;
  render();
  if (quiet) return;
  $('output').focus({ preventScroll: true });
  if (matchMedia('(max-width:47.99rem)').matches) $('output').scrollIntoView({ block: 'start' });
}

function drawTrust() {
  const ul = (items) => el('ul', {}, ...items.map((i) => el('li', {}, i)));
  const marks = (kind, items) => el('ul', { className: `marks ${kind}` }, ...items.map((i) => el('li', {}, sign(kind), el('span', {}, i))));
  const published = core.NETWORKS.filter((n) => n.published);
  const sourced = core.NETWORKS.filter((n) => !n.published && n.sourced);
  const compared = core.NETWORKS.filter((n) => !n.published && !n.sourced);
  const names = (nets) => nets.map((n) => n.name).join(', ');
  const head = (mark, group, text) => { const h = el('h2', { className: 'head' }, el('i', { className: 'cube' }, sign(mark)), text); h.dataset.g = group; return h; };
  const proofs = el('ul', {}, ...t('proofList').map(([name, , figure, unit, text]) => el('li', {}, el('b', {}, name), el('p', {}, text), el('span', {}, `${figure} ${unit}`))));
  proofs.classList.add('proofs');
  $('view-trust').replaceChildren(
    el('h1', {}, t('trust')),
    el('p', { className: 'warn' }, t('tAudit')),
    el('p', { className: healthy ? 'ok' : 'err' }, t(healthy ? 'selfOk' : 'selfBad')),
    el('div', { className: 'cols' },
      el('section', { className: 'tile yes' }, head('yes', 'gFix', t('tWhat')), marks('yes', t('tWhatList'))),
      el('section', { className: 'tile no' }, head('warn', 'gExpert', t('tNot')), marks('no', t('tNotList'))),
      el('section', { className: 'tile' }, head('report', 'gMake', t('proof')), proofs, el('p', { className: 'hint' }, t('proofBy'))),
      el('section', { className: 'tile' }, head('hash', 'gLearn', t('tCheck')), el('p', {}, t('tCheckText')),
        ...[[['windows'], 'Windows', 'certutil -hashfile v4seed.html SHA256'], [['apple'], 'macOS', 'shasum -a 256 v4seed.html'], [['linux', 'android'], 'Linux, Android (Termux)', 'sha256sum v4seed.html']].flatMap(([marksOf, os, cmd]) => [el('h3', {}, ... /** @type {string[]} */ (marksOf).map(sign), os), el('pre', {}, cmd)]),
        head('plane', 'gFix', t('tBest')), el('p', {}, t('tBestText')))),
    el('p', { className: 'warn' }, t('tFake')),
    el('section', { className: 'tile' }, head('columns', 'gStart', t('tNets')), el('p', {}, t('tNetsText', num(published.length), num(sourced.length), num(compared.length), num(core.NETWORKS.length))),
    el('details', {}, el('summary', {}, t('tListA')), el('p', { dir: 'ltr' }, names(published))),
    el('details', {}, el('summary', {}, t('tListS')), el('p', { dir: 'ltr' }, names(sourced))),
    el('details', {}, el('summary', {}, t('tListB')), el('p', { dir: 'ltr' }, names(compared)))),
    el('details', { id: 'licenses', className: 'tile' }, el('summary', {}, t('licenses')), el('p', {}, t('licensesText')), ...LICENSES.flatMap(([name, text]) => [el('h3', {}, name), el('pre', {}, text)])),
  );
}

// ---------- clearing ----------

function clear() {
  run++;
  clearTimeout(soon);
  busy = null;
  sealing = false;
  quiet = 0;
  whenStopped = null;
  output?.wipe?.();
  output = null;
  showKeys = false;
  if ($('row').open) $('row').close();
  $('row-body').replaceChildren();
  for (const n of document.querySelectorAll('#input .err[role=alert]')) n.textContent = '';
}

function wipe(message = '') {
  clear();
  practice = false;
  unseen = false;
  typing = false;
  picked = '';
  for (const id of [...SECRETS, 'target', 'path', 'base', 'request', 'old-address', 'token', 'amount', 'to', 'fixed', 'resume', 'broken-address']) $(id).value = '';
  for (const [id, v] of [['rounds', '2048'], ['account', '0'], ['start', '0'], ['rows', '10'], ['child-index', '0'], ['src-kind', 'phrase']]) $(id).value = v;
  for (const id of ['pass', 'password', 'share-pass']) $(id).type = 'password';
  kindsOf = { text: '', kinds: [] };
  if ($('how').options.length) $('how').value = 'auto';
  $('hardened').checked = $('deep').checked = $('by-hand').open = $('mix').checked = $('tries-mix').checked = $('tries-box').open = $('resume-box').open = false;
  agreed = false;
  notice = message;
  document.body.classList.remove('printing');
  $('sheet').replaceChildren();
  render();
}

// The donation page is never offered next to words, keys or a result.
function hideGive() { for (const n of document.querySelectorAll('.give')) n.hidden = !!output || holdsSecret(); }
const holdsSecret = () => !practice && (!!output || !!busy || SECRETS.some((id) => $(id).value));

function connectionChanged() {
  if (navigator.onLine && !accepted && holdsSecret()) wipe('wiped');
  else render();
}

// An old answer must not stay next to changed input.
function inputChanged() {
  if (output || busy || quiet) clear();
  agreed = false;
  notice = '';
  render();
  liveTable();
}

// The table of addresses follows the typing, but only once the words are complete and correct, so never half a phrase.
// Searching and repairing are far slower and keep their button.
function liveTable() {
  clearTimeout(soon);
  if (view !== 'keys' || !$('live').checked || !usable() || !sourceDone()) return;
  if ($('src-kind').value === 'xkey' && !core.parseExtendedKey($('xkey').value, network())) return;
  const count = core.parseNumber($('rows').value);
  if (!(count >= 1 && count <= 50) || $('rounds').value.trim() !== '2048') return;
  if ($('place').value === 'custom' && !core.isValidPath(core.normalizePath($('base').value))) return;
  soon = setTimeout(() => { if (view === 'keys' && !busy && !output) makeTable(null, true); }, 600);
}

function phraseChanged() {
  typing = true;
  error('phrase', '');
  inputChanged();
}

function go(next) {
  if (next === view) return;
  if ($('nets').open) $('nets').close();
  // Practice data belongs to one job.
  if (practice) wipe();
  clear();
  typing = false;
  notice = '';
  view = next;
  render();
  $('main').focus({ preventScroll: true });
  scrollTo(0, 0);
}

// ---------- opening words, a seed or an extended key ----------

// Returns { tree, phrase, seed, form, depth } or null after showing what is wrong.
// kinds: which words the job can use. fits(kind) says so for the chosen network or address.
/** @returns {Promise<{ tree: Tree, form?: string, phrase?: string, seed?: Uint8Array, depth: number, kind?: string, more?: any[] } | null>} */
async function openSource(mine, net, fits = (kind) => kind === 'bip39') {
  const kind = view === 'repair' ? 'phrase' : $('src-kind').value;
  if (kind === 'xkey') {
    let found = null;
    for (const n of net ? [net] : core.NETWORKS) if ((found = core.parseExtendedKey($('xkey').value, n))) break;
    if (!found) { error('xkey', t('xkeyErr')); return null; }
    if (net && core.needsSeed(net)) { error('xkey', t(core.needsWords(net) ? 'needWords' : 'needSeed')); return null; }
    if (!net && (found.node.depth || !found.node.privateKey)) { error('xkey', t('needRoot')); return null; }
    return { tree: { root: found.node }, form: found.form, depth: found.node.depth };
  }
  let seed;
  let more = []; // other ways to read the same words
  let phrase = '';
  let entropy;
  if (kind === 'seed') {
    if (net && core.needsWords(net)) { error('seed', t('needWords')); return null; }
    seed = core.readHex($('seed').value, 16, 64);
    if (!seed) { error('seed', t('seedErr')); return null; }
  } else {
    phrase = core.normalizePhrase($('phrase').value);
    const check = core.checkPhrase(phrase);
    const others = kindsNow().filter((k) => k !== 'bip39');
    const open = others.filter((k) => !['electrum2fa', 'slip39'].includes(k) && fits(k));
    // Words made for this network come first; a phrase can by chance be valid in two ways.
    if (open.length && (!check.ok || !fits('bip39') || net?.type === 'ton')) {
      const tree = await core.openWords(open[0], phrase, $('pass').value);
      if (!tree) { if (run === mine) error('pass', t('aezeedPass')); return null; }
      if (run !== mine) { core.wipeTree(tree); return null; }
      return { tree, phrase: '', depth: 0, kind: open[0] };
    }
    if (!check.ok && others.length) { error('phrase', others[0] === 'electrum2fa' ? t('kind2fa') : others[0] === 'slip39' ? t('kindShare') : t('kindWrong', t('kindNames')[others[0]])); return null; }
    if (!check.ok) { error('phrase', check.reason === 'checksum' ? t('checksum') : check.reason === 'word' ? t('word', list(check.badWords.map(num))) : t('count', num(check.count))); return null; }
    if (!fits('bip39')) { error('phrase', t('moneroOnly')); return null; }
    const rounds = core.parseNumber($('rounds').value);
    if (!(rounds >= 1 && rounds <= 1e7)) { error('rounds', t('roundsErr')); return null; }
    entropy = check.entropy;
    seed = await core.phraseToSeedAsync(phrase, $('pass').value, rounds);
    if (run === mine && open.length) more = open.map((k) => () => core.openWords(k, phrase, $('pass').value));
  }
  if (run !== mine) { seed.fill(0); return null; }
  const tree = core.treeFromSeed(seed, { entropy, pass: $('pass').value });
  return { tree, phrase, seed, depth: 0, more };
}

const focusError = () => { const bad = [...document.querySelectorAll('#input .err[role=alert]')].find((n) => n.textContent && !n.closest('[hidden]')); if (bad) document.querySelector(`[aria-describedby~="${bad.id}"]`)?.focus(); };

// Common start and end of every job.
function job(work) {
  return async (event, byTyping = false) => {
    event?.preventDefault?.();
    if (busy || !usable()) return;
    clear();
    quiet = byTyping ? Date.now() : 0;
    if (!byTyping) typing = false;
    const mine = run;
    try {
      await work(mine);
    } catch (e) {
      if (run !== mine) return;
      busy = null;
      notice = 'badPath';
      render();
      if (quiet) return void (quiet = 0);
      $('notice').scrollIntoView({ block: 'center' });
      return;
    }
    if (run !== mine) return;
    if (busy) { busy = null; render(); }
    if (!output) { render(); if (!quiet) focusError(); }
    quiet = 0;
  };
}

// ---------- find ----------

function foundDraw(row, net, wallet, before = []) {
  return () => [
    el('h2', {}, t('found')), el('p', {}, t('foundText')), ...before,
    el('div', { className: 'title' }, logo(net), el('b', {}, net.name)),
    el('dl', {}, ...plain(t('address'), row.address), ...plain(t('pathCol'), row.path), ...(wallet ? [el('dt', {}, t('walletStyle')), el('dd', {}, t('wallets')[wallet] ?? t('places')[wallet])] : [])), pathParts(row.path, true), el('dl', {}, ...value(t('priv'), row.privateKey, { secret: true })),
    /^(eth|rsk)/.test(net.type) ? el('p', { className: 'note' }, t('foundEvm')) : null,
    el('p', { className: 'warn' }, t('keyWarn')),
  ].filter(Boolean);
}

// The chosen way to search: { custom, preset }. custom is null after showing what is wrong.
function howNow() {
  const how = $('how').value;
  if (how !== 'custom') return { custom: '', preset: how === 'auto' ? '' : how };
  const custom = core.normalizePath($('path').value);
  if (core.isValidPath(custom)) return { custom, preset: '' };
  error('path', t('pathErr'));
  return { custom: null, preset: '' };
}

const find = job(async (mine) => {
  const fits = targets();
  const { custom, preset } = howNow();
  if (!fits.length) error('target', t('targetErr'));
  if (!fits.length || custom === null) return;
  progress('…');
  await pause();
  if (run !== mine) return;
  const src = await openSource(mine, null, (kind) => fits.some((x) => core.kindFits(kind, x.net, x.form)));
  if (!src || run !== mine) return;
  const canUse = (x) => (src.kind ? core.kindFits(src.kind, x.net, x.form) : src.tree.entropy || !core.needsWords(x.net) ? src.tree.seed || !core.needsSeed(x.net) : false);
  const usableTargets = fits.filter(canUse);
  if (!usableTargets.length) { core.wipeTree(src.tree); return error($('src-kind').value, t(fits.every((x) => core.needsWords(x.net)) ? 'needWords' : 'needSeed')); }
  let match = null;
  let total = 0;
  let before = 0;
  // The same words can by chance be valid in another way too, so that is tried as well.
  for (const next of [null, ...(src.more ?? [])]) {
  if (next) {
    const tree = await next();
    if (!tree) continue; // Aezeed with another password
    core.wipeTree(src.tree);
    src.tree = tree;
    before = total;
    if (run !== mine) return core.wipeTree(src.tree);
  }
  /** @type {Iterator<any>} */
  const work = core.findAddress(src.tree, usableTargets, { custom, preset, deep: $('deep').checked });
  for (let i = 1; ; i++) {
    const step = work.next();
    if (step.done) { match = step.value; break; }
    total = before + step.value.total;
    if (i % 8 === 0) {
      progress(t('busyFind', num(before + step.value.done), num(total)), before + step.value.done, total);
      await pause();
      if (run !== mine) return core.wipeTree(src.tree);
    }
  }
  if (match) break;
  }
  if (match) {
    const row = core.rowAt(src.tree, match.net, match.form, match.path);
    core.wipeTree(src.tree);
    // The rule of this page: no key unless its address is the typed one.
    if (row.address !== match.address) throw new Error('address mismatch');
    return finish({ draw: foundDraw(row, match.net, match.wallet) });
  }
  const seen = new Set();
  const shown = [];
  for (const { net, form } of usableTargets) {
    const path = core.fillPath(src.tree.kind ? core.kindTemplate(src.tree.kind, net, form) : core.pathTemplate(net, form));
    if (src.tree.kind && !core.kindFits(src.tree.kind, net, form)) continue;
    const { address } = core.rowAt(src.tree, net, form, path);
    if (!seen.has(address) && shown.length < 5) { seen.add(address); shown.push([`${net.name}  ${path}`, address]); }
  }
  core.wipeTree(src.tree);
  finish({ draw: () => [
    el('h2', {}, t('none')), el('p', {}, t('noneText', num(total))),
    el('dl', {}, ...shown.flatMap(([n, a]) => plain(n, a))),
    el('div', { className: 'acts' },
      picked || preset ? el('button', { type: 'button', className: 'second', onclick: () => { picked = ''; $('how').value = 'auto'; find(); } }, sign('again'), t('tryAll')) : null,
      $('deep').checked ? null : el('button', { type: 'button', className: 'second', onclick: () => { $('deep').checked = true; find(); } }, sign('find'), t('tryDeep')),
      el('button', { type: 'button', className: 'second', onclick: () => go('repair') }, sign('repair'), t('tryRepair'))),
  ] });
});

// ---------- long searches ----------

// Lets the page draw and answer. A timer would be slowed down in a tab that is not in front.
/** @type {() => Promise<void>} */
const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });
const span = (ms) => { const [unit, size] = ms < 90 * 60000 ? ['minutes', 60000] : ms < 48 * 3600000 ? ['hours', 3600000] : ['days', 86400000]; return t('span')[unit](num(Math.max(1, Math.ceil(ms / size)))); };
const ASK_FROM = 20 * 60000; // a longer search starts only after the visitor has seen how long it takes

// Tries phrases or passphrases until one gives the typed address. The browser makes many seeds side by side.
// tries yields { phrase, pass, block } and null now and then. share: the part of the search that is left, from 0 to 1.
async function longSearch(mine, { tries, total, share, places, rounds, about, again }) {
  const start = agreed;
  agreed = false;
  const where = places.length > 1 ? t('wherePlaces') : t('where', places[0].net.name, places[0].path);
  const needWords = places.some((p) => core.needsWords(p.net));
  const all = total * share;
  const began = Date.now();
  let last = began;
  let tried = 0;
  let block = null;
  const code = () => core.resumeCode(block, about);
  const stopped = () => ({ draw: () => [el('h2', {}, t('stopped')), el('p', {}, t('stoppedText', num(tried))), ...(block === null ? [] : [el('dl', {}, ...value(t('resume'), code(), { qr: false })), el('p', { className: 'hint' }, t('stoppedHint'))])] });
  whenStopped = stopped;
  const awake = async () => { try { const lock = await navigator.wakeLock?.request('screen'); if (run !== mine) lock?.release(); else screenLock = lock; } catch { /* the visitor keeps the screen on */ } };
  let screenLock = null;
  const seen = () => { if (document.visibilityState === 'visible' && run === mine) awake(); };
  document.addEventListener('visibilitychange', seen);
  awake();
  const end = () => { document.removeEventListener('visibilitychange', seen); screenLock?.release(); if (run === mine) whenStopped = null; };
  const test = async (batch) => {
    const made = await Promise.all(batch.map((x) => core.fastSeed(x.phrase, x.pass, rounds)));
    let hit = null;
    for (const [i, seed] of made.entries()) {
      if (!hit && run === mine) {
        const tree = core.treeFromSeed(seed, needWords ? { entropy: core.checkPhrase(batch[i].phrase).entropy, pass: batch[i].pass } : {});
        for (const p of places) { const row = core.rowAt(tree, p.net, p.form, p.path); if (row.address === p.address) { hit = { row, net: p.net, fix: batch[i] }; break; } }
        core.wipeTree(tree);
      }
      seed.fill(0);
      if (Date.now() - last > 40) { await breathe(); last = Date.now(); }
    }
    if (run !== mine) return null;
    tried += batch.length;
    block = batch.at(-1).block;
    const left = tried < 300 && Date.now() - began < 5000 ? 0 : ((Date.now() - began) / tried) * Math.max(0, all - tried);
    progress(t('busyLong', num(tried), num(Math.round(all)), left ? span(left) : '', where, left > ASK_FROM ? code() : ''), Math.min(tried, all), all);
    if (!start && left > ASK_FROM) {
      end();
      finish({ draw: () => [el('h2', {}, t('longTitle')), el('p', {}, t('longText', span(left), num(Math.round(all)), where)), el('ul', {}, ...t('longTips').map((x) => el('li', {}, x))),
        el('button', { type: 'button', className: 'main', onclick: () => { agreed = true; again(); } }, t('longStart'))] });
    }
    return hit;
  };
  const enough = () => run !== mine || !!output;
  let batch = [];
  for (const x of tries) {
    if (x) batch.push(x);
    else if (Date.now() - last > 40) { await breathe(); last = Date.now(); if (enough()) return null; }
    if (batch.length < 32) continue;
    const hit = await test(batch);
    if (hit || enough()) { end(); return hit; }
    batch = [];
  }
  const hit = batch.length ? await test(batch) : null;
  end();
  if (hit || enough()) return hit;
  const n = tried;
  finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('notLongText', num(n), where))] });
  return null;
}

// ---------- repair ----------

const repair = job(async (mine) => {
  const fits = targets();
  if (!fits.length) return error('target', t('targetErr'));
  if (fits.every((x) => !core.kindFits('bip39', x.net, x.form))) return error('target', t('repairBip39'));
  const mode = $('fix').value;
  const words = core.normalizePhrase($('phrase').value);
  const language = core.languageOf(words);
  const count = words ? words.split(' ').length : 0;
  const unknown = words.split(' ').filter((w) => !core.isWord(w, language)).length;
  // One slip is searched on many paths. Several unknown words are searched on one.
  const single = mode === 'words' && count >= 11 && unknown <= 1 && !(unknown && count % 3);
  const plan = mode === 'words' ? core.wordPlan(words, language) : null;
  if (mode === 'words' && !single && !plan) return error('phrase', t('repairErr'));
  if (mode === 'pass' && !core.checkPhrase(words, language).ok) return error('phrase', t('passWords'));
  const places0 = $('fixed').value.replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15).split(/[\s,،]+/).filter(Boolean).map(Number);
  const order = mode === 'order' ? core.orderPlan(words, places0, language) : null;
  if (mode === 'order' && !order) return unknown || count < 12 || count % 3 ? error('phrase', t('orderErr')) : error('fixed', t('fixedErr', num(core.MAX_LOOSE)));
  const guesses = mode === 'pass' ? core.passwordPlan($('guesses').value, $('mix').checked) : null;
  if (mode === 'pass' && !guesses?.total) return error('guesses', guesses ? t('guessesErr') : t('mixMany', num(core.MAX_PIECES)));
  const rounds = core.parseNumber($('rounds').value);
  if (!(rounds >= 1 && rounds <= 1e7)) return error('rounds', t('roundsErr'));

  // The first few addresses of each kind are enough here: every try costs a slow seed calculation.
  const seen = new Set();
  const places = [];
  const { custom, preset } = howNow();
  if (custom === null) return;
  /** @type {(x: Target) => { path: string, master?: string }[]} */
  const pathsOf = (x) => (custom ? [{ path: custom }] : (preset ? core.presetPaths(x.net, x.form, preset) : core.likelyPaths(x.net, x.form)).slice(0, x.net.popular || picked ? 5 : 1));
  for (const x of fits) for (const { path, master = '' } of pathsOf(x)) {
    const key = [x.net.type, x.net.args, x.form, path, x.net.v, master].join();
    if (!seen.has(key)) { seen.add(key); places.push({ ...x, path, net: core.withMaster(x.net, master) }); }
  }
  const search = plan ?? order;
  const total = guesses?.total ?? search?.total ?? 0;
  const long = !single || (count % 3 === 1 && plan);
  const about = [mode, places[0].address, places[0].net.id, places[0].path, Math.round(total), search?.blocks ?? 0];
  const from = core.readResume($('resume').value, about);
  if (long && !(from < (search?.blocks ?? total))) return error('resume', t('resumeErr'));
  let tried = 0;
  const needWords = places.some((p) => core.needsWords(p.net));
  const attempt = async (phrase, pass) => {
    tried++;
    progress(t('busyRepair', num(tried), ''), 0, 0);
    const seed = await core.fastSeed(phrase, pass, rounds);
    const tree = core.treeFromSeed(seed, needWords ? { entropy: core.checkPhrase(phrase).entropy, pass } : {});
    seed.fill(0);
    let hit = null;
    for (const p of places) {
      const row = core.rowAt(tree, p.net, p.form, p.path);
      if (row.address === p.address) { hit = { row, net: p.net }; break; }
    }
    core.wipeTree(tree);
    await pause();
    return hit;
  };
  const done = (fix, hit, pass) => {
    const parts = core.showWords(fix.phrase.split(' '), language).split(/\s/);
    const kind = pass === undefined ? fix.kind : 'pass';
    const text = kind === 'many' ? list(fix.changed.map(([at, w]) => t('fixOne', num(at), w.normalize('NFC')))) : t('fixKind')[kind](num(fix.at ?? 0), (fix.word ?? '').normalize('NFC'), num(fix.with ?? 0));
    finish({ draw: () => [
      el('h2', {}, t('fixed')),
      el('p', { className: 'blur' }, text),
      pass === undefined ? null : el('p', {}, el('span', { className: 'data blur' }, pass)),
      plate(parts),
      el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { const p = pass; clear(); if (!practice) { $('phrase').value = parts.join(' '); if (p !== undefined) $('pass').value = p; $('target').value = ''; } go('keys'); } }, sign('keys'), t('useThese'))),
      el('dl', {}, ...plain(t('network'), hit.net.name), ...plain(t('address'), hit.row.address), ...plain(t('pathCol'), hit.row.path), ...value(t('priv'), hit.row.privateKey, { secret: true })),
      el('p', { className: 'warn' }, t('keyWarn')),
    ].filter(Boolean) });
  };
  if (single && !from) {
    let last = Date.now();
    for (const fix of core.repairs(words, language)) {
      const hit = await attempt(fix.phrase, $('pass').value);
      if (run !== mine) return;
      if (hit) return done(fix, hit);
      if (Date.now() - last > 200) { await pause(); last = Date.now(); }
    }
    const n = tried;
    if (!long) return finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('notFixedText', num(n)))] });
  }
  const typedPass = $('pass').value;
  const tries = function* () {
    if (!guesses) { for (const x of plan ? core.wordTries(plan, from) : core.orderTries(order, from)) yield x && { ...x, pass: typedPass }; return; }
    let block = 0;
    for (const pass of guesses.guesses()) { if (block >= from) yield { phrase: words, pass, block }; block++; }
  };
  const began = Date.now();
  // A few hundred tries go over every likely path, more of them only over the first.
  const hit = await longSearch(mine, { tries: tries(), total, share: 1 - from / (search?.blocks ?? total), places: total <= 500 ? places : places.slice(0, 1), rounds, about, again: () => repair() });
  if (!hit || run !== mine) return;
  // Nobody may be sitting there any more: the words come covered, and stay until someone touches the page.
  if (Date.now() - began > IDLE / 2) { document.body.classList.add('private'); unseen = true; }
  done({ ...hit.fix, kind: order ? 'order' : 'many' }, hit, guesses ? hit.fix.pass : undefined);
});

// ---------- which coins the words hold ----------

const FORMS = ['segwit', 'wrapped', 'taproot', 'legacy', 'cashaddr'];
const showAssets = job(async (mine) => {
  progress('…');
  await pause();
  if (run !== mine) return;
  const src = await openSource(mine, null, () => true);
  if (!src || run !== mine) return;
  const { tree } = src;
  src.seed?.fill(0);
  const rows = [];
  const add = (net, form, path, note = '', check = false) => {
    let row;
    try { row = core.rowAt(tree, net, form, path); } catch { return; }
    const old = row.address && rows.find((x) => x.address === row.address);
    if (old) { if (!old.nets.includes(net)) old.nets.push(net); return; }
    if (row.address) rows.push({ nets: [net], form, address: row.address, path, note, check });
  };
  // Words of one key belong to one network, which may not be a popular one: Monero, Algorand, TON.
  const fitting = (net) => core.formsOf(net).filter((f) => core.kindFits(tree.kind, net, f));
  const front = core.NETWORKS.filter((n) => n.popular || FRONT.includes(n.id) || (tree.only && fitting(n).length)).sort((x, y) => rank(x) - rank(y));
  for (const net of front) {
    if (!tree.kind && (core.needsWords(net) ? !tree.entropy : core.needsSeed(net) && !tree.seed)) continue;
    const online = ['BTC Bitcoin', 'ETH Ethereum'].includes(net.id);
    const forms = core.formsOf(net);
    const own = FORMS.filter((f) => forms.includes(f) && !(f === 'legacy' && forms.includes('cashaddr')) && core.kindFits(tree.kind ?? 'bip39', net, f));
    for (const form of own.length ? own : tree.kind ? fitting(net) : forms.slice(0, 1)) {
      const template = tree.kind ? core.kindTemplate(tree.kind, net, form) : core.pathTemplate(net, form);
      for (let i = 0; i < (online && template !== 'm' ? 3 : 1); i++) add(net, form, core.fillPath(template, 0, 0, i), '', online);
    }
    if (net.id === 'ETH Ethereum' && !tree.kind) { for (const i of [1, 2]) add(net, 'legacy', `m/44'/60'/${i}'/0/0`, 'ledgerLive', true); for (const i of [0, 1]) add(net, 'legacy', `m/44'/60'/0'/${i}`, 'ledgerOld', true); }
    progress('…');
    await pause();
    if (run !== mine) return core.wipeTree(tree);
  }
  core.wipeTree(tree);
  if (!rows.length) return error($('src-kind').value, t('assetsNone'));
  const online = rows.filter((x) => x.check).map((x) => x.address);
  finish({ draw: () => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    const groups = [...new Set(rows.map((x) => x.nets[0].id))].map((id) => rows.filter((x) => x.nets[0].id === id));
    return [
      el('h2', {}, t('assetsTitle')), el('p', {}, t('assetsHow')),
      ...(online.length ? [el('div', { className: 'acts' }, el('button', { type: 'button', className: 'main', onclick: () => copy(online.join('\n'), note) }, t('assetsCopy', num(online.length))), link(online1(), t('assetsOpen'), { className: 'second' })), note, el('p', { className: 'hint' }, t('assetsPrivacy'))] : []),
      ...groups.flatMap((list) => [
        el('div', { className: 'title' }, logo(list[0].nets[0]), el('h3', {}, [...new Set(list.flatMap((x) => x.nets.map((n) => n.name)))].join(`${LANGS[langAt(lang)].comma} `))),
        el('dl', {}, ...list.flatMap((x) => value([core.formsOf(x.nets[0]).length > 1 ? t('forms')[x.form] : '', x.note ? t('wallets')[x.note] : '', x.path].filter(Boolean).join(`${LANGS[langAt(lang)].comma} `), x.address, { qr: false }))),
      ]),
      el('p', { className: 'note' }, t('assetsNext')),
    ];
  } });
});
const online1 = () => online('check');

// ---------- a damaged private key ----------

const fixKey = job(async (mine) => {
  const damaged = core.readDamaged($('broken').value);
  const text = $('broken-address').value.trim();
  const fits = text ? core.recognize(text).filter((x) => !core.needsSeed(x.net)).sort((x, y) => rank(x.net) - rank(y.net)) : [];
  if (!damaged) return error('broken', t('brokenErr', num(core.MAX_HOLES)));
  if (text && !fits.length) return error('broken-address', t('targetErr'));
  if (damaged.kind === 'hex' && !fits.length) return error('broken-address', t('brokenNeeds'));
  const total = core.damageSize(damaged);
  const began = Date.now();
  let last = began;
  progress('…', 0, total);
  await pause();
  /** @type {Iterator<any>} */
  const work = core.fixKey(damaged, fits);
  let step = work.next();
  for (; !step.done; step = work.next()) {
    if (Date.now() - last < 40) continue;
    const left = ((Date.now() - began) / step.value) * Math.max(0, total - step.value);
    progress(t('busyKey', num(step.value), num(total), Date.now() - began > 2000 ? span(left) : ''), step.value, total);
    await breathe();
    last = Date.now();
    if (run !== mine) return;
  }
  if (run !== mine) return;
  const hit = step.value;
  if (!hit) return finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('brokenNone'))] });
  if (hit.kind === 'sealed') return finish({ draw: () => [el('h2', {}, t('keyFixed')), el('p', {}, t('sealedFixed')), el('dl', {}, ...value(t('locked6p'), hit.text, { secret: true })),
    practice ? null : el('button', { type: 'button', className: 'second', onclick: () => { const x = hit.text; go('bip38'); $('sealed').value = x; document.querySelector('[name=tool][value=unlock]').checked = true; render(); $('password').focus(); } }, t('tUnlock'))].filter(Boolean) });
  if (hit.kind === 'hex') return finish({ draw: () => [el('h2', {}, t('keyFixed')), el('p', {}, t('keySame')), el('dl', {}, ...plain(t('address'), hit.row.address), ...value(t('priv'), hit.text, { secret: true })), el('p', { className: 'warn' }, t('keyWarn'))] });
  const key = core.readKey(hit.text);
  /** @type {{ net: Network, form: string, address?: string }[]} */
  const nets = fits.length ? fits : core.NETWORKS.filter((n) => n.v?.[2] === hit.version && core.formsOf(n).includes('legacy')).sort((x, y) => rank(x) - rank(y)).slice(0, 1).flatMap((net) => ['segwit', 'legacy'].filter((f) => core.formsOf(net).includes(f)).map((form) => ({ net, form })));
  const rows = key.compressed ? nets.map((x) => ({ net: x.net, wanted: x.address, ...core.keyRow(x.net, x.form, key.priv) })) : [];
  key.priv.fill(0);
  const same = fits.length && key.compressed ? rows.find((x) => x.address === x.wanted) : null;
  finish({ draw: () => [
    el('h2', {}, t('keyFixed')), el('p', { className: same === undefined ? 'warn' : 'note' }, t(same === undefined ? 'keyOther' : same ? 'keySame' : 'keySum')),
    el('dl', {}, ...(same ? [same] : fits.length ? [] : rows).flatMap((x) => plain(`${t('address')}, ${x.net.name}`, x.address)), ...value(key.compressed ? 'WIF' : `WIF (${t('uncompressed')})`, hit.text, { secret: true })),
    el('p', { className: 'warn' }, t('keyWarn')),
  ] });
});

// ---------- create ----------

// A sheet to keep the words on paper. The filled one carries the words; a passphrase is never printed, only a reminder that one is needed.
function backupSheet(words, filled) {
  const line = (label) => el('div', { className: 'note-line' }, el('span', {}, label), el('span', { className: 'fill' }));
  return el('div', { className: 'print-sheet' },
    el('h1', {}, t('sheetTitle')),
    el('div', { className: 'note-lines' }, line(t('sheetWallet')), line(t('sheetDate')), line(t('sheetPath')), line(t('sheetPass'))),
    el('ol', { className: 'sheet-words' }, ...words.map((w, i) => el('li', {}, el('b', {}, num(i + 1)), el('span', { className: 'fill' }, filled ? w : '')))),
    el('p', { className: 'sheet-warn' }, t('sheetWarn')),
  );
}
function printSheet(words, filled) {
  $('sheet').replaceChildren(backupSheet(words, filled));
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); $('sheet').replaceChildren(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => print(), 0);
}

// A folded part of a result, with its sign, and a named group of them.
const fold = (name, key, ...inside) => el('details', {}, el('summary', {}, sign(name), t(key)), el('div', {}, ...inside));
const folds = (key, ...parts) => (parts.some(Boolean) ? el('section', { className: 'folds' }, el('h3', {}, t(key)), el('div', { className: 'panel' }, ...parts)) : null);

// First the technical details, then the ways to keep the words.
function phraseDetails(phrase, seed, root) {
  const check = core.checkPhrase(phrase);
  if (!check.ok) return [];
  const cards = core.splitCards(core.showWords(phrase.split(/\s+/), check.lang).replaceAll('\u3000', ' '));
  const bits = [...check.entropy].map((b) => b.toString(2).padStart(8, '0')).join(' ');
  const hex = [...check.entropy].map((b) => b.toString(16).padStart(2, '0')).join('');
  const out = el('dl');
  const pick = el('select', { 'aria-label': t('translate') });
  options(pick, Object.entries(core.LANGUAGES).filter(([id]) => id !== check.lang).map(([id, l]) => [id, l.name]));
  const translate = () => out.replaceChildren(...value(core.LANGUAGES[pick.value].name, core.translatePhrase(phrase, pick.value), { secret: true, words: true }));
  pick.addEventListener('change', translate);
  translate();
  return [
    fold('hash', 'details', el('p', {}, info('checksum')[1]), el('dl', {},
      ...value(t('dEntropy'), hex, { secret: true }), ...value(t('dBinary'), bits, { secret: true, qr: false }), ...value(t('dChecksum'), check.checksum, { secret: true, qr: false }),
      ...value(t('dIndexes'), check.indexes.join(', '), { secret: true, qr: false }),
      ...(seed ? value(t('dSeed'), seed, { secret: true }) : []), ...(root ? value(t('dRoot'), root, { secret: true }) : []))),
    fold('chat', 'translate', el('p', { className: 'hint' }, t('translateWarn')), pick, out),
    fold('shares', 'split', el('p', { className: 'warn' }, t('splitText', t('splitTime', core.cardYears(check.count)))), el('dl', {}, ...cards.flatMap((c, i) => value(t('card', num(i + 1)), c, { secret: true, words: true })))),
    fold('print', 'backupSheet', el('p', { className: 'hint' }, t('backupSheetText')), el('p', { className: 'warn' }, t('sheetPrinterWarn')),
      el('div', { className: 'acts' },
        el('button', { type: 'button', className: 'second', onclick: () => printSheet(phrase.split(/\s+/).filter(Boolean), true) }, sign('print'), t('sheetFilled')),
        el('button', { type: 'button', className: 'second', onclick: () => printSheet(phrase.split(/\s+/).filter(Boolean), false) }, sign('print'), t('sheetBlank')))),
  ];
}

const create = job(async () => {
  const method = document.querySelector('[name=method]:checked').value;
  const language = $('word-lang').value;
  const phrase = method === 'random' ? core.randomPhrase(Number($('length').value), language) : entropyNow().phrase;
  if (!phrase) return error('entropy', t('entWeak'));
  let quiz = null; // positions asked, while the words are hidden
  let mark = '';
  const words = phrase.split(/\s+/);
  const draw = () => {
    if (quiz) return [
      el('h2', {}, t('quiz')), el('p', {}, t('quizText')),
      el('form', { autocomplete: 'off', noValidate: true, onsubmit: (e) => {
        e.preventDefault();
        const right = quiz.every((n) => core.normalizePhrase($('quiz-' + n).value) === words[n].normalize('NFKD'));
        mark = right ? 'quizGood' : 'quizBad';
        if (right) quiz = null;
        drawOutput();
        $('output').focus({ preventScroll: true });
      } },
      ...quiz.flatMap((n) => [el('label', { htmlFor: 'quiz-' + n }, t('fixWord', num(n + 1))), el('input', { id: 'quiz-' + n, className: 'secret', dir: 'auto', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: false })]),
      mark ? el('p', { className: 'err', role: 'alert' }, t(mark)) : null,
      el('button', { className: 'main' }, t('quizCheck'))),
      el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { quiz = null; mark = ''; drawOutput(); } }, sign('again'), t('showAgain'))),
    ];
    return [
      el('h2', {}, t('made')), el('p', {}, t('madeText')),
      words.length < 12 ? el('p', { className: 'warn' }, t('shortWarn')) : null,
      mark === 'quizGood' ? el('p', { className: 'ok', role: 'status' }, t(mark)) : null,
      plate(cells(phrase)),
      el('div', { className: 'acts' },
        el('button', { type: 'button', className: 'second', onclick: () => {
          const rank = crypto.getRandomValues(new Uint32Array(words.length));
          quiz = words.map((_, n) => n).sort((a, b) => rank[a] - rank[b]).slice(0, 3).sort((a, b) => a - b);
          mark = '';
          drawOutput();
          $('quiz-' + quiz[0]).focus();
        } }, sign('report'), t('quiz')),
        practice ? null : el('button', { type: 'button', className: 'second', onclick: () => { clear(); $('entropy').value = ''; $('src-kind').value = 'phrase'; $('phrase').value = phrase; go('keys'); } }, sign('keys'), t('useThese'))),
      folds('foldBackup', ...phraseDetails(phrase).slice(1), phraseDetails(phrase)[0]),
    ].filter(Boolean);
  };
  finish({ draw });
});

// ---------- addresses ----------

function openRow(row, net) {
  $('row-title').textContent = row.path;
  $('row-title').dir = 'ltr';
  $('row-body').replaceChildren(el('dl', {},
    ...(row.address ? value(t('address'), row.address) : plain(t('address'), t('noAddress'))),
    ...value(t('pub'), row.publicKey),
    ...(row.privateKey ? value(t('priv'), row.privateKey, { secret: true }) : [])),
  // The key goes to the BIP38 tool, on the same network.
  row.privateKey && !practice && canSeal(net) && core.readKey(row.privateKey, net) ? el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => {
    const text = row.privateKey;
    go('bip38');
    $('key').value = text;
    document.querySelector('[name=tool][value=lock]').checked = true;
    render();
    $('password').focus();
  } }, t('lockThis'))) : '',
  el('p', { className: 'warn' }, t(row.privateKey ? 'keyWarn' : 'watchOnly')));
  $('row').setAttribute('aria-label', net.name);
  $('row').showModal();
}

// BIP38 is made for the curve of Bitcoin, not for the keys of the networks below.
const canSeal = (net) => !core.isEd25519(net) && !core.needsWords(net) && !['ela', 'neo'].includes(net.type);

const makeTable = job(async (mine) => {
  const chosen = network();
  const net = chosen.id === 'LTC Litecoin' && !$('ltub').checked ? { ...chosen, x: core.findNetwork('BTC Bitcoin').x } : chosen;
  // Electrum words allow one kind of address, so it is chosen for the visitor.
  const kinds = $('src-kind').value === 'phrase' ? kindsNow() : [];
  const only = kinds.length && !kinds.some((k) => core.kindFits(k, net, $('form').value)) ? kinds.map((k) => core.kindForm(k, net)).find(Boolean) : null;
  if (only) { $('form').value = only; render(); }
  const form = $('form').value;
  const place = $('place').value;
  const account = core.parseNumber($('account').value);
  const start = core.parseNumber($('start').value);
  const count = core.parseNumber($('rows').value);
  if (!core.tablePaths('m', start, count, true) || !(account < 0x80000000)) return error('rows', t('rowsErr', num(core.MAX_ROWS)));
  progress('…');
  await pause();
  if (run !== mine) return;
  const src = await openSource(mine, net, (kind) => core.kindFits(kind, net, form));
  if (!src || run !== mine) return;
  const own = src.kind ? core.kindTemplate(src.kind, net, form) : ''; // words with rules of their own leave no choice of path
  const single = own === 'm';
  const inner = src.depth > 0; // an account key: paths start from it
  const chain = Number($('chain').value);
  const base = core.normalizePath($('base').value).replace(/\/$/, '');
  if (place === 'custom' && base !== 'm' && !core.isValidPath(base)) return error('base', t('baseErr'));
  const preset = core.pathPresets(net, form).find((p) => p.id === place);
  const at = core.withMaster(net, preset?.master);
  const last = core.isEd25519(net) || (mayHarden(net, preset) && $('hardened').checked) ? "'" : '';
  const template = own || (place === 'custom' ? `${base}/I${last}` : inner && place === 'standard' ? `m/${chain}/I` : preset.template + (mayHarden(net, preset) ? last : ''));
  const pathOf = (i) => core.fillPath(template, account, chain, i);
  const keep = src.tree;
  const rows = [];
  const fits = () => rows.filter((r) => r.privateKey && canSeal(net) && core.readKey(r.privateKey, net)); // BIP38 takes only these keys
  let password = '';
  let sealNote = '';
  // Locks one key after the other. The table keeps what is done if it is stopped.
  const seal = async () => {
    if (busy || sealing || !usable()) return;
    const left = fits().filter((r) => !r.sealed);
    if (!password) { sealNote = t('passwordErr'); return drawOutput(); }
    const word = password;
    const began = Date.now();
    sealing = true;
    sealNote = '';
    let done = 0;
    drawOutput();
    for (const r of left) {
      await new Promise((done) => setTimeout(done, 50)); // lets the page draw and Stop answer
      if (run !== mine) return;
      if (!sealing) break;
      const key = core.readKey(r.privateKey, net);
      const text = await core.bip38Encrypt(key.priv, word, key.compressed, net, (p) => {
        if (run !== mine || !sealing) return;
        const bar = $('seal-bar');
        const min = done ? Math.ceil(((Date.now() - began) / done) * (left.length - done) / 60000) : 0;
        if (bar) { bar.value = done + p; $('seal-text').textContent = t('sealBusy', num(done + 1), num(left.length), min ? num(min) : ''); }
      });
      key.priv.fill(0);
      if (run !== mine) return;
      if (!sealing) break;
      r.sealed = text;
      done++;
    }
    if (sealing) { password = ''; showKeys = false; }
    sealing = false;
    sealNote = '';
    drawOutput();
  };
  const add = async (from, n) => {
    for (let i = from; i < Math.min(from + n, 0x80000000); i++) {
      rows.push(core.rowAt(keep, at, form, pathOf(i)));
      if (rows.length % 4 === 0) {
        progress(t('busyTable', num(i - from + 1), num(n)), i - from + 1, n);
        await pause();
        if (run !== mine) { core.wipeTree(keep); return false; }
      }
    }
    return true;
  };
  if (!(await add(single ? 0 : start, single ? 1 : count))) return;

  const extended = [];
  if (!core.needsSeed(net) && keep.root) {
    const whole = /\/I'?$/.test(template) ? pathOf(0).slice(0, pathOf(0).lastIndexOf('/')) : 'm'; // on Ledger Live paths the addresses share no key but the root
    const spots = [[t('dRoot'), 'm'], ...(place === 'standard' && !inner && !own ? [[t('xAccount'), whole.slice(0, whole.lastIndexOf('/'))]] : []), [t('xBase'), whole]];
    for (const [, path] of spots) if (!extended.some((x) => x.path === path)) extended.push({ path, ...core.extendedKeys(path === 'm' ? keep.root : keep.root.derive(path), net, form) });
  }
  const seedHex = src.seed ? [...src.seed].map((b) => b.toString(16).padStart(2, '0')).join('') : '';
  src.seed?.fill(0);
  const phrase = src.phrase;
  const xName = (x, i) => `${i === 0 ? t('dRoot') : extended.length > 2 && i === 1 ? t('xAccount') : t('xBase')}, ${x.path}`;

  let asking = false; // the box for private keys is ticked, the warning is not answered yet
  const draw = () => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    const keysOn = showKeys && rows.some((r) => r.privateKey);
    const sealed = rows.filter((r) => r.sealed).length;
    const open6p = fits().length - sealed;
    const wide = columns.pathCol || columns.pub || keysOn || sealed;
    const cell = (name, node) => { const td = el('td', {}, node); td.dataset.name = t(name); return td; };
    const data = (text, secret, more = '') => el('span', { className: 'data' + (secret ? ' blur' : '') + more }, text);
    const tick = (name, on, set) => el('label', { className: 'check' }, el('input', { id: `tick-${name}`, type: 'checkbox', checked: on, onchange: (e) => { set(e.target.checked); drawOutput(); $(`tick-${name}`).focus(); } }), t(name));
    const [technical, ...backup] = phrase ? phraseDetails(phrase, seedHex, extended[0]?.xprv) : [];
    return [
      el('div', { className: 'title' }, logo(net), el('h2', {}, `${net.name}: ${t('tableTitle')}`)), el('p', { className: 'hint' }, t('tapRow')),
      el('div', { className: 'columns', role: 'group', 'aria-label': t('columns') }, el('span', {}, sign('columns'), t('columns')), tick('pathCol', columns.pathCol, (v) => { columns.pathCol = v; }), tick('pub', columns.pub, (v) => { columns.pub = v; }), rows[0].privateKey ? tick('priv', showKeys || asking, (v) => { asking = v; if (!v) showKeys = false; }) : null),
      showKeys || asking ? el('div', { className: 'warn', role: 'status' }, el('p', {}, t('withKeysWarn')), showKeys ? null : el('button', { type: 'button', className: 'second', onclick: () => { showKeys = true; asking = false; drawOutput(); $('tick-priv').focus(); } }, sign('key'), t('withKeys'))) : null,
      el('table', { className: wide ? 'wide' : '' },
        el('thead', {}, el('tr', {}, ...['index', 'address', ...(columns.pathCol ? ['pathCol'] : []), ...(columns.pub ? ['pub'] : []), ...(keysOn ? ['priv'] : []), ...(sealed ? ['sealed'] : [])].map((h) => el('th', { scope: 'col' }, t(h))))),
        el('tbody', {}, ...rows.map((r, i) => el('tr', {}, cell('index', data(String(start + i))),
          cell('address', el('button', { type: 'button', onclick: () => openRow(r, net) }, data(r.address || r.publicKey))),
          columns.pathCol ? cell('pathCol', data(r.path, false, ' whole')) : null, columns.pub ? cell('pub', data(r.publicKey)) : null, keysOn ? cell('priv', data(r.privateKey, true)) : null, sealed ? cell('sealed', data(r.sealed ?? '')) : null)))),
      el('div', { className: 'acts' },
        rows.length < core.MAX_ROWS && !sealing && !single ? el('button', { type: 'button', className: 'second', onclick: async () => {
        if (busy || !usable()) return;
        const more = Math.min(count, core.MAX_ROWS - rows.length);
        progress('…');
        if (await add(start + rows.length, more)) { busy = null; render(); }
      } }, sign('more'), t('moreRows')) : null,
        el('button', { type: 'button', className: 'second', onclick: () => {
          const url = URL.createObjectURL(new Blob([core.toCsv(rows, net.name, keysOn)], { type: 'text/csv' }));
          el('a', { href: url, download: keysOn ? 'v4seed-PRIVATE-KEYS.csv' : 'v4seed-addresses.csv' }).click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          note.textContent = t('csvSaved');
        } }, sign('download'), t('csv')),
        el('button', { type: 'button', className: 'second', onclick: () => copy(core.toCsv(rows, net.name, keysOn), note) }, sign('copy'), t('csvCopy'))),
      el('p', { className: 'hint' }, t('csvHint')), note,
      folds('foldKeys',
      fits().length ? el('details', { id: 'seal', open: sealing || !!sealed || !!sealNote || !!password }, el('summary', {}, sign('lock'), t('sealAll')), el('div', {},
        sealed && !sealing ? el('p', { className: 'ok', role: 'status' }, t('sealDone', num(sealed))) : null,
        ...(sealing ? [el('p', { id: 'seal-text' }, t('sealBusy', num(1), num(open6p), '')), el('progress', { id: 'seal-bar', max: open6p, value: 0 }), el('button', { type: 'button', className: 'danger', onclick: () => { sealing = false; drawOutput(); } }, sign('stop'), t('stop'))]
          : open6p ? [el('p', {}, t('sealText')), el('p', { className: 'hint' }, t('sealSlow')),
            el('form', { autocomplete: 'off', noValidate: true, onsubmit: (e) => { e.preventDefault(); seal(); } },
              el('label', { htmlFor: 'seal-word' }, t('password')), el('p', { className: 'hint' }, t('lockHint')),
              el('input', { id: 'seal-word', className: 'secret', type: 'password', dir: 'auto', autocomplete: 'off', value: password, oninput: (e) => { password = e.target.value; } }),
              el('p', { className: 'err', role: 'alert' }, sealNote), el('button', { className: 'main' }, t('sealRun', num(open6p))))] : []))) : null,
      extended.length ? fold('key', 'xTitle', el('p', {}, info('xkey')[1]), el('p', { className: 'warn' }, t('xHint')),
        el('dl', {}, ...extended.flatMap((x, i) => [...value(`${xName(x, i)}, ${x.xpub.slice(0, 4)}`, x.xpub, { secret: true }), ...(x.xprv ? value(`${xName(x, i)}, ${x.xprv.slice(0, 4)}`, x.xprv, { secret: true }) : [])]))) : null,
      technical),
      folds('foldBackup', ...backup),
    ].filter(Boolean);
  };
  finish({ draw, wipe: () => { core.wipeTree(keep); rows.length = 0; password = ''; } });
});

// ---------- tools ----------

const runTool = job(async (mine) => {
  const tool = parts().at(-1);
  const net = network();
  const wifVersion = net.v?.[2] ?? 128;
  const percent = (p) => { if (run === mine) progress(t('busyTool', num(Math.round(p * 100))), p, 1); };
  const show = (...groups) => finish({ draw: () => [el('h2', {}, t('result')), el('dl', {}, ...groups.flatMap((g) => g())), el('p', { className: 'warn' }, t('keyWarn'))] });
  const name = (compressed) => (compressed ? 'WIF' : `WIF (${t('uncompressed')})`);
  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

  if (tool === 'bip85') {
    const kind = $('child-kind').value;
    const index = core.parseNumber($('child-index').value);
    const length = core.parseNumber($('child-length').value);
    const range = { hex: [16, 64], password: [20, 86] }[kind];
    if (!(index < 0x80000000) || (range && !(length >= range[0] && length <= range[1]))) return error('child', t('childErr'));
    progress('…');
    const src = await openSource(mine);
    if (!src || run !== mine) return;
    const secret = core.bip85(src.tree.root, kind, index, { words: Number($('child-words').value), lang: $('child-lang').value, length });
    core.wipeTree(src.tree);
    return show(() => value(t('childKinds')[kind], secret, { secret: true, words: kind === 'phrase' }));
  }
  // The typed password first, then the guesses, one after the other: these locks are slow on purpose.
  const guess = async (open) => {
    const plan = $('tries').value.trim() ? core.passwordPlan($('tries').value, $('tries-mix').checked) : { total: 0, guesses: () => [] };
    if (!plan) { error('tries', t('mixMany', num(core.MAX_PIECES))); return null; }
    const first = $('password').value;
    if (!first && !plan.total) { error('password', t('passwordErr')); return null; }
    const total = plan.total + (first ? 1 : 0);
    const began = Date.now();
    let done = 0;
    const say = (p) => {
      if (run !== mine) throw new Error('stopped');
      if (total === 1) return percent(p);
      progress(t('busyTries', num(done + 1), num(total), done ? span(((Date.now() - began) / (done + p)) * (total - done - p)) : ''), done + p, total);
    };
    for (const word of (function* () { if (first) yield first; yield* plan.guesses(); })()) {
      say(0);
      await breathe();
      try { const box = await open(word, say); return run === mine ? { ...box, ...(total > 1 && { word }) } : null; } catch (e) {
        if (run !== mine) return null;
        if (e.message === 'format') throw e;
        if (e.message !== 'password') throw e;
      }
      done++;
    }
    error(total > 1 ? 'tries' : 'password', total > 1 ? t('triesNone', num(total)) : t('wrongPassword'));
    return null;
  };
  const right = (x) => (x.word === undefined ? [] : value(t('rightPassword'), x.word, { secret: true, qr: false }));
  if (tool === 'unlock') {
    if (!$('sealed').value.trim()) return error('sealed', t('lockedErr'));
    let key;
    try { key = await guess((word, say) => core.bip38Decrypt($('sealed').value, word, net, say)); } catch (e) {
      if (run !== mine) return;
      if (e.message !== 'format') throw e;
      return error('sealed', t('lockedErr'));
    }
    if (!key || run !== mine) return;
    return show(() => right(key), () => value(name(key.compressed), core.writeWif(key.priv, key.compressed, wifVersion, net), { secret: true }), () => value('hex', hex(key.priv), { secret: true }));
  }
  if (tool === 'keystore') {
    const isMeta = !core.readKeystore($('vault').value) && core.readMetaMask($('vault').value).length > 0;
    if (!isMeta && !core.readKeystore($('vault').value)) return error('vault', t('vaultErr'));
    let box;
    try { box = await guess((word, say) => (isMeta ? core.openMetaMask($('vault').value, word, say).then((rings) => ({ rings })) : core.openKeystore($('vault').value, word, say))); } catch (e) {
      if (run !== mine) return;
      if (e.message !== 'format') throw e;
      return error('vault', t('vaultErr'));
    }
    if (!box || run !== mine) return;
    if (box.rings) {
      const phrases = box.rings.filter((r) => r.phrase);
      const keys = box.rings.flatMap((r) => r.keys ?? []);
      const other = box.rings.filter((r) => r.other);
      return finish({ draw: () => [el('h2', {}, t('result')), ...right(box).length ? [el('dl', {}, ...right(box))] : [],
        ...phrases.map((r) => el('dl', {}, ...value(t('phrase'), r.phrase, { secret: true, words: true }))),
        ...keys.length ? [el('dl', {}, ...keys.flatMap((k, i) => value(keys.length > 1 ? t('priv') + ' ' + num(i + 1) : t('priv'), '0x' + k, { secret: true })))] : [],
        ...other.map((r) => el('p', { className: 'note' }, t('vaultSkip', r.other))),
        el('p', { className: 'warn' }, t('keyWarn'))].filter(Boolean) });
    }
    if (box.phrase) return show(() => right(box), () => value(t('phrase'), box.phrase, { secret: true, words: true }));
    const { address } = core.keyRow(core.findNetwork('ETH Ethereum'), 'legacy', box.priv);
    const text = '0x' + hex(box.priv);
    box.priv.fill(0);
    return finish({ draw: () => [el('h2', {}, t('result')), box.same === false ? el('p', { className: 'warn' }, t('vaultOther')) : null,
      el('dl', {}, ...right(box), ...value(t('address'), address), ...value(t('priv'), text, { secret: true })), el('p', { className: 'note' }, t('vaultNext')), el('p', { className: 'warn' }, t('keyWarn'))].filter(Boolean) });
  }
  if (tool === 'bep2') {
    const from = core.recognize($('old-address').value).filter((x) => x.net.id === 'BEP2 BNB Beacon Chain (closed)');
    const symbol = core.readBep2Symbol($('token').value);
    const amount = core.readBep2Amount($('amount').value);
    const to = core.recognize($('to').value).find((x) => x.net.id === 'ETH Ethereum')?.address;
    if (!from.length) error('old-address', t('oldAddressErr'));
    if (!symbol) error('token', t('tokenErr'));
    if (!amount) error('amount', t('amountErr'));
    if (!to) error('to', t('toErr'));
    if (!from.length || !symbol || !amount || !to) return;
    progress('…');
    await pause();
    if (run !== mine) return;
    const src = await openSource(mine);
    if (!src || run !== mine) return;
    /** @type {Iterator<any>} */
    const work = core.findAddress(src.tree, from);
    let step = work.next();
    for (let i = 1; !step.done; i++, step = work.next()) if (i % 8 === 0) {
      progress(t('busyFind', num(step.value.done), num(step.value.total)), step.value.done, step.value.total);
      await pause();
      if (run !== mine) return core.wipeTree(src.tree);
    }
    const match = step.value;
    const node = match && src.tree.root.derive(match.path);
    // Nothing is signed unless the words really own the typed address.
    const mineIt = match && core.rowAt(src.tree, match.net, match.form, match.path).address === from[0].address;
    const signed = mineIt ? core.signBep2(node.privateKey, symbol, amount, to) : null;
    node?.wipePrivateData();
    core.wipeTree(src.tree);
    if (!signed) return error('old-address', t('notYours'));
    return finish({ draw: () => [
      el('h2', {}, t('bep2Done')), el('p', {}, t('bep2DoneText')),
      el('dl', {}, ...value(t('answer'), core.writeSigned({ from: from[0].address, symbol, amount, to, ...signed }))),
      el('dl', {}, ...plain(t('token'), symbol), ...plain(t('amount'), core.showBep2Amount(amount)), ...value(t('to'), to), ...value(t('pub'), signed.publicKey), ...value(t('signature'), signed.signature)),
      el('details', {}, el('summary', {}, t('signedText')), el('p', { className: 'data' }, signed.message)),
      el('h3', {}, t('bep2Next')), el('ol', {}, ...t('bep2Steps').map((s) => el('li', {}, s))),
      link(online(), [sign('send'), t('toFinish')], { className: 'second' }),
      el('pre', {}, 'https://dahraf.github.io/V4Seed/bep2.html'),
      el('p', { className: 'warn' }, t('tFake')),
    ] });
  }
  const key = core.readKey($('key').value, net);
  if (!key) return error('key', t('keyErr'));
  if (tool === 'lock') {
    if (!$('password').value) return error('password', t('passwordErr'));
    percent(0);
    const sealed = await core.bip38Encrypt(key.priv, $('password').value, key.compressed, net, percent);
    if (run !== mine) return;
    return show(() => value(t('locked6p'), sealed));
  }
  const row = key.compressed ? core.keyRow(net, $('form').value, key.priv) : null;
  show(() => (row?.address ? value(`${t('address')}, ${net.name}`, row.address) : []), () => (row ? value(t('pub'), row.publicKey) : []),
    () => value(name(key.compressed), core.writeWif(key.priv, key.compressed, wifVersion, net), { secret: true }), () => value('hex', hex(key.priv), { secret: true }));
});

// ---------- backups in parts ----------

const runShares = job(async (mine) => {
  const split = parts().at(-1) === 'split';
  const slip = $('share-kind').value === 'slip39';
  const password = slip ? $('share-pass').value : '';
  const text = $('share-in').value;
  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (!core.goodSharePassword(password)) return error('share-pass', t('sharePassErr'));
  progress('…');
  await pause();
  if (run !== mine) return;
  const use = (kind, value, name) => practice ? '' : el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { wipe(); $('src-kind').value = kind; $(kind).value = value; go('keys'); } }, name));
  if (split) {
    const count = Number($('share-count').value);
    const need = Number($('share-need').value);
    const check = core.checkPhrase(text);
    const made = !check.ok || check.short ? null : slip ? core.splitSlip39(check.entropy, need, count, password) : core.splitXor(text, count);
    if (!made) return error('share-in', t('shareWordsErr'));
    // Nothing is shown before the parts have given the words back.
    const back = slip ? core.joinSlip39(made.slice(-need), password) : core.joinXor(made);
    if (slip ? hex(back.secret) !== hex(check.entropy) : core.normalizePhrase(back.phrase) !== core.normalizePhrase(text)) throw new Error('parts');
    return finish({ draw: () => [
      el('h2', {}, t('splitDone')), el('p', {}, slip ? t('splitSlipText', num(need), num(count)) : t('splitXorText')),
      slip ? el('p', { className: 'warn' }, t('splitSlipWarn')) : null,
      el('dl', {}, ...made.flatMap((p, i) => value(t('splitPart', num(i + 1)), p, { secret: true, words: true }))),
      el('p', { className: 'warn' }, t('splitTest')),
    ].filter(Boolean) });
  }
  const list = core.readParts(text);
  const answer = slip ? core.joinSlip39(list, password) : core.joinXor(list);
  if (answer.bad !== undefined) return error('share-in', answer.bad ? t('shareBad', num(answer.bad)) : t('shareSet'));
  if (!slip) return finish({ draw: () => [el('h2', {}, t('joined')), el('p', { className: 'warn' }, t('joinedXor')), el('dl', {}, ...value(t('phrase'), answer.phrase, { secret: true, words: true })), use('phrase', answer.phrase, t('useThese'))] });
  const seed = hex(answer.secret);
  const words = answer.secret.length % 4 ? '' : core.entropyToPhrase(answer.secret);
  finish({ draw: () => [
    el('h2', {}, t('joined')),
    el('h3', {}, t('joinedSeed')), el('p', {}, t('joinedSeedText')), el('dl', {}, ...value('hex', seed, { secret: true })), use('seed', seed, t('useSeed')),
    ...(words ? [el('h3', {}, t('joinedWords')), el('p', {}, t('joinedWordsText')), el('dl', {}, ...value(t('phrase'), words, { secret: true, words: true })), use('phrase', words, t('useThese'))] : []),
    el('p', { className: 'warn' }, t('keyWarn')),
  ] });
});

// The code made by the online page fills in the four fields.
function readRequest() {
  const x = core.readRequest($('request').value);
  if (x) for (const [id, v] of [['old-address', x.from], ['token', x.symbol], ['amount', core.showBep2Amount(x.amount)], ['to', x.to]]) { $(id).value = v; error(id, ''); }
  if (x) $('by-hand').open = true; // the destination has to be compared
}

// ---------- practice ----------

function startPractice() {
  wipe();
  practice = true;
  $('phrase').value = core.SAMPLE.phrase;
  $('target').value = core.SAMPLE.harmony;
  $('entropy').value = '4162 5534 1263 6215 4432 1365 2461 5314 6623 1452 3516 4261 3345 1624 5236 4113 6542 2315 4631 5264';
  if (view === 'repair') {
    const words = core.SAMPLE.phrase.split(' ');
    const mode = $('fix').value;
    if (mode === 'words') $('phrase').value = words.with(4, '?').join(' ');
    if (mode === 'order') { $('phrase').value = [...words.slice(0, 7), ...words.slice(7).reverse()].join(' '); $('fixed').value = '1 2 3 4 5 6 7'; $('target').value = core.SAMPLE.ethereum; }
    if (mode === 'pass') { $('target').value = core.SAMPLE.locked; $('guesses').value = 'ali\n1370'; $('mix').checked = true; }
  }
  $('broken').value = 'L44B5gGEpqEDRS9vVPz7QT35jc??2r3CZwSwQ4fCewXAhAhqGVpP';
  if (parts().at(-1) === 'split') $('share-in').value = core.SAMPLE.phrase;
  else if (view === 'shares') { $('share-kind').value = 'xor'; $('share-in').value = core.SAMPLE.xor.join('\n'); }
  // Public test key and password from the BIP38 document.
  $('key').value = 'L44B5gGEpqEDRS9vVPz7QT35jcBG2r3CZwSwQ4fCewXAhAhqGVpP';
  $('sealed').value = '6PYNKZ1EAgYgmQfmNVamxyXVWHzK5s6DGhwP4J5o44cvXdoY7sRzhtpUeo';
  $('password').value = view === 'keystore' ? core.SAMPLE_KEYSTORE.password : 'TestingOneTwoThree';
  $('vault').value = core.SAMPLE_KEYSTORE.file;
  for (const [id, v] of [['old-address', core.SAMPLE.bnb], ['token', 'BNB'], ['amount', '1.5'], ['to', core.SAMPLE.ethereum]]) $(id).value = v;
  $('by-hand').open = true;
  render();
}

// ---------- events ----------

for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
for (const id of ['target-box', 'how-box']) $(id).addEventListener('submit', (e) => { e.preventDefault(); (view === 'repair' ? repair : find)(); });
$('target').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('phrase').focus(); } }); // an address has one line
$('form-find').addEventListener('submit', find);
$('fix-box').addEventListener('submit', (e) => e.preventDefault());
$('form-repair').addEventListener('submit', repair);
$('form-assets').addEventListener('submit', showAssets);
$('form-fixkey').addEventListener('submit', fixKey);
$('form-create').addEventListener('submit', create);
$('form-keys').addEventListener('submit', makeTable);
$('form-tool').addEventListener('submit', runTool);
$('form-shares').addEventListener('submit', runShares);
$('request-box').addEventListener('submit', runTool);
$('phrase').addEventListener('input', phraseChanged);
$('input').addEventListener('input', (e) => {
  if (e.target.id === 'phrase') return;
  if ($(e.target.id + '-err')) $(e.target.id + '-err').textContent = '';
  if (e.target.name === 'fix-choice' && practice) return startPractice();
  if (e.target.id === 'request') readRequest();
  inputChanged();
  if (e.target.id === 'request' && $('request').value.trim() && !core.readRequest($('request').value)) error('request', t('requestErr'));
});
$('vault-pick').addEventListener('click', () => $('vault-file').click());
$('vault-file').addEventListener('change', async () => {
  const file = $('vault-file').files[0];
  const mine = run;
  // A keystore is small JSON; a MetaMask storage file can be many MB of binary, so read the bytes and keep only the vault found inside.
  const text = file && file.size < 33_554_432 ? new TextDecoder('latin1').decode(await file.arrayBuffer()) : '';
  $('vault-file').value = '';
  if (!file || !usable() || practice || view !== 'keystore' || run !== mine) return;
  const vaults = core.readKeystore(text) ? null : core.readMetaMask(text);
  $('vault').value = vaults && vaults.length ? vaults[0].text : text;
  inputChanged();
  error('vault', core.readKeystore($('vault').value) || (vaults && vaults.length) ? '' : t('vaultErr'));
});
$('phrase').addEventListener('blur', () => setTimeout(() => { if (typing && document.activeElement !== $('phrase')) { typing = false; drawWords(); } }, 200));
$('practice').addEventListener('click', startPractice);
$('risk-accept').addEventListener('click', () => { if (!hosted || exposed) return; accepted = true; render(); $('main').focus(); });
$('practice-end').addEventListener('click', () => wipe());
$('wipe').addEventListener('click', () => { wipe('cleared'); });
$('network').addEventListener('click', () => openNets(false));
$('filter').addEventListener('input', drawNets);
$('nets-close').addEventListener('click', () => $('nets').close());
$('nets').addEventListener('close', () => $('nets-list').replaceChildren());
$('row-close').addEventListener('click', () => $('row').close());
$('row').addEventListener('close', () => $('row-body').replaceChildren());
menuBox(render);
// The logo leads to the home page of the website. The downloaded file, and a copy without a connection, stay with their own list of tasks.
$('brand').addEventListener('click', () => { $('menu-box').close(); if (!hosted || !navigator.onLine) return go('home'); if (holdsSecret()) window.open(siteHome(), '_blank', 'noopener'); else location.href = siteHome(); });
document.addEventListener('input', hideGive);
for (const n of document.querySelectorAll('.theme')) n.addEventListener('click', () => { theme = (theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark'; render(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', render);
for (const id of ['pass', 'password', 'share-pass']) $(id + '-show').addEventListener('click', () => { $(id).type = $(id).type === 'password' ? 'text' : 'password'; render(); });
addEventListener('online', connectionChanged);
addEventListener('offline', connectionChanged);
addEventListener('pagehide', () => wipe());
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { lastTouch = Date.now(); unseen = false; }, true);
setInterval(() => { if (Date.now() - lastTouch > IDLE && !busy && !sealing && !unseen && holdsSecret()) wipe('idle'); }, 15000);

// v4seed.html#japanese starts with that word list, as in the older tool. The website links to a task: #find or #find,en.
const wanted = location.hash.slice(1).toLowerCase().split(',');
lang = langIn(wanted, navigator.languages);
for (const x of ['light', 'dark']) if (wanted.includes(x)) theme = x;
for (const [, jobs] of GROUPS) for (const j of jobs) if (j !== 'check' && wanted.includes(j)) view = j;
render();
for (const w of wanted) if (Object.hasOwn(core.LANGUAGES, w)) $('word-lang').value = w;
