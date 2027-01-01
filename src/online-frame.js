// The menu, header, footer and QR code of the online pages. They look like the tool, so that all pages read as one. Not in v4seed.html.
import encodeQR from 'qr';
import { ABOUT, HOME, TEXT, versionIn } from './text.js';
import { ALL, GROUPS, HOUSE, ICONS } from './icons.js';
import { draft, facts, label, langMenu, menuBox, menuSign, pictureOf, sign, themeButton } from './draw.js';
import { LANGS, at, langIn, siteFile, themed } from './lang.js';

const $ = (id) => document.getElementById(id);
/** @type {(change?: { lang?: string, theme?: string }) => void} */
let changed = () => {}; // set by startFrame
export const PAGES = { bep2: 'bep2.html', check: 'check.html', app: 'app.html' };

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
}
export function line(d) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d);
  s.append(p);
  for (const [k, v] of [['viewBox', '0 0 32 32'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
  return s;
}
export function qrImage(text, name) {
  const squares = encodeQR(text, 'raw', { ecc: 'medium' });
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  for (const [k, v] of [['viewBox', `0 0 ${squares.length} ${squares.length}`], ['class', 'qr'], ['role', 'img'], ['aria-label', name], ['shape-rendering', 'crispEdges']]) svg.setAttribute(k, v);
  path.setAttribute('d', squares.flatMap((r, y) => r.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join(''));
  svg.append(path);
  return svg;
}
// A logo put in by build.js.
export function coin(svg) {
  return el('span', { className: 'coin' }, pictureOf(svg, svg, ''));
}
// The address of a task: one of the online pages, or the tool.
export const place = (job, lang, theme) => (PAGES[job] ?? 'v4seed.html') + '#' + [!PAGES[job] && job, lang, theme].filter(Boolean).join();

// `page`: the job of the page itself. `texts`: its own texts, used before the common ones.
export function drawFrame({ page, texts, lang, theme }) {
  /** @type {(k: string) => any} */
  const t = (k) => (texts[k] ?? TEXT[k])[at(lang)];
  const out = (href, name, text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, sign(name), text);
  document.documentElement.lang = lang;
  document.documentElement.dir = LANGS[at(lang)].dir;
  document.title = `${t('title')} | V4Seed`;
  for (const n of document.querySelectorAll('[data-t]')) label(n, t(n.dataset.t));
  for (const n of document.querySelectorAll('[data-list]')) n.replaceChildren(...t(n.dataset.list).map((x) => el('li', {}, x)));
  for (const n of document.querySelectorAll('[data-facts]')) facts(n, t(n.dataset.facts));
  if (theme) document.documentElement.dataset.theme = theme;
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  for (const n of document.querySelectorAll('.theme')) themeButton(n, dark, t(dark ? 'toLight' : 'toDark'));
  $('pill').textContent = t('pillOnline');
  $('menu').replaceChildren(line(menuSign()), t('menu'));
  $('menu-box').setAttribute('aria-label', t('menu'));
  langMenu($('lang'), lang, (x) => changed({ lang: x }));
  draft($('draft'), lang, () => changed({ lang: 'en' }));
  $('brand').href = themed(siteFile('index', at(lang)), theme);
  $('brand').setAttribute('aria-label', `V4Seed, ${t('home')}`);
  const item = (job, d, name) => {
    const a = el('a', { href: job === page ? '#' : place(job, lang, theme) }, el('i', { className: 'cube' }, line(d)), el('span', {}, name));
    if (job === page) { a.setAttribute('aria-current', 'page'); a.onclick = (e) => { e.preventDefault(); $('menu-box').close(); }; }
    return el('li', {}, a);
  };
  const way = (href, d, name, here) => { const a = el('a', { href }, el('i', { className: 'cube' }, typeof d === 'string' ? line(d) : d), el('span', {}, name)); if (here) a.setAttribute('aria-current', 'page'); return el('li', {}, a); };
  const set = (g, ...list) => { const n = el('section', { className: 'set' }, el('h2', {}, t(g)), el('ul', {}, ...list)); n.dataset.g = g; return n; };
  const i = at(lang), house = themed(siteFile('index', i), theme), about = (part = '') => themed(siteFile('about', i) + part, theme), give = themed(`donate.html#${lang}`, theme);
  for (const id of ['nav', 'menu-list']) {
    $(id).setAttribute('aria-label', t('menu'));
    $(id).replaceChildren(set('gStart', way(house, HOUSE, t('siteHome')), item('home', ALL, t('allJobs')), way(themed(siteFile('learn', i), theme), ICONS.terms, HOME.navLearn[i]), way(themed(siteFile('help', i), theme), sign('guide'), t('siteHelp')), way(give, sign('heart'), t('siteGive'), page === 'donate'), way(place('app', lang, theme), sign('phone'), t('siteInstall'), page === 'app'), way(about('#contact'), sign('chat'), t('contact'))), ...GROUPS.map(([g, jobs]) => set(g, ...jobs.map((j) => item(j, ICONS[j], t(j))))));
  }
  $('foot').replaceChildren(el('p', { className: 'ask' }, t('neverAsk')), el('ul', {}, way(house, HOUSE, t('siteHome')), ...[el('a', { href: about() }, sign('trust'), ABOUT.nav[i]), el('a', { href: give }, sign('heart'), t('siteGive')),
    el('a', { href: about('#contact') }, sign('chat'), t('contact')), out('https://github.com/dahraf/V4Seed', 'github', t('source1')), el('a', { href: 'licenses.txt' }, sign('license'), t('licenses'))].map((x) => el('li', {}, x))), el('p', {}, `${t('version')} ${versionIn(i)}. ${t('footer')}`));
}

// Language and theme from the address of the page.
export function wanted() {
  const list = location.hash.slice(1).split(',');
  return { lang: langIn(list, navigator.languages), theme: ['light', 'dark'].find((x) => list.includes(x)) ?? '' };
}
// The buttons of the frame. `change` gets the new language or theme.
export function startFrame(state, change) {
  changed = change;
  const dark = () => (state().theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
  for (const n of document.querySelectorAll('.theme')) n.addEventListener('click', () => change({ theme: dark() ? 'light' : 'dark' }));
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => change({}));
  // Beside the work there is room for it from the start.
  if ($('know')) $('know').open = matchMedia('(min-width:76rem)').matches;
  menuBox();
}
