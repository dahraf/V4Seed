// The menu, header, footer and QR code of the online pages. They look like the tool, so that all pages read as one. Not in v4seed.html.
import encodeQR from 'qr';
import { ABOUT, TEXT, versionIn } from './text.js';
import { ALL, GROUPS, HOUSE, ICONS, MENU, THEME } from './icons.js';
import { facts, label, pictureOf, sign } from './draw.js';

const $ = (id) => document.getElementById(id);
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
export const place = (job, lang, theme) => (PAGES[job] ?? 'v4seed.html') + '#' + [!PAGES[job] && job, lang === 'en' && 'en', theme].filter(Boolean).join();

// `page`: the job of the page itself. `texts`: its own texts, used before the common ones.
export function drawFrame({ page, texts, lang, theme }) {
  const t = (k) => (texts[k] ?? TEXT[k])[lang === 'fa' ? 0 : 1];
  const out = (href, name, text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, sign(name), text);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title = `${t('title')} | V4Seed`;
  for (const n of document.querySelectorAll('[data-t]')) label(n, t(n.dataset.t));
  for (const n of document.querySelectorAll('[data-list]')) n.replaceChildren(...t(n.dataset.list).map((x) => el('li', {}, x)));
  for (const n of document.querySelectorAll('[data-facts]')) facts(n, t(n.dataset.facts));
  if (theme) document.documentElement.dataset.theme = theme;
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  for (const n of document.querySelectorAll('.theme')) n.replaceChildren(line(THEME), el('span', {}, t(dark ? 'toLight' : 'toDark')));
  $('pill').textContent = t('pillOnline');
  $('menu').replaceChildren(line(MENU), t('menu'));
  $('menu-title').textContent = t('menu');
  $('menu-close').textContent = t('close');
  $('lang').textContent = t('other');
  $('lang').lang = lang === 'fa' ? 'en' : 'fa';
  $('brand').href = lang === 'fa' ? 'index.html' : 'en.html';
  $('brand').setAttribute('aria-label', `V4Seed, ${t('home')}`);
  const item = (job, d, name) => {
    const a = el('a', { href: job === page ? '#' : place(job, lang, theme) }, el('i', { className: 'cube' }, line(d)), el('span', {}, name));
    if (job === page) { a.setAttribute('aria-current', 'page'); a.onclick = (e) => { e.preventDefault(); $('menu-box').close(); }; }
    return el('li', {}, a);
  };
  const way = (href, d, name, here) => { const a = el('a', { href }, el('i', { className: 'cube' }, typeof d === 'string' ? line(d) : d), el('span', {}, name)); if (here) a.setAttribute('aria-current', 'page'); return el('li', {}, a); };
  const set = (g, ...list) => { const n = el('section', { className: 'set' }, el('h2', {}, t(g)), el('ul', {}, ...list)); n.dataset.g = g; return n; };
  const fa = lang === 'fa', house = fa ? 'index.html' : 'en.html', give = `donate.html#${[!fa && 'en', theme].filter(Boolean).join()}`;
  for (const id of ['nav', 'menu-list']) {
    $(id).setAttribute('aria-label', t('menu'));
    $(id).replaceChildren(set('gStart', way(house, HOUSE, t('siteHome')), item('home', ALL, t('allJobs')), way(fa ? 'help.html' : 'help-en.html', sign('guide'), t('siteHelp')), way(give, sign('heart'), t('siteGive'), page === 'donate')), ...GROUPS.map(([g, jobs]) => set(g, ...jobs.map((j) => item(j, ICONS[j], t(j))))));
  }
  $('foot').replaceChildren(el('p', { className: 'ask' }, t('neverAsk')), el('ul', {}, way(house, HOUSE, t('siteHome')), ...[el('a', { href: fa ? 'about.html' : 'about-en.html' }, sign('trust'), ABOUT.nav[fa ? 0 : 1]), el('a', { href: give }, sign('heart'), t('siteGive')),
    out('https://t.me/Dahraf_m', 'telegram', t('telegram')), out('https://github.com/dahraf/V4Seed/issues', 'bug', t('problem')), out('https://github.com/dahraf/V4Seed', 'github', t('source1')), el('a', { href: 'licenses.txt' }, sign('license'), t('licenses'))].map((x) => el('li', {}, x))), el('p', {}, `${t('version')} ${versionIn(fa ? 0 : 1)}. ${t('footer')}`));
}

// Language and theme from the address of the page.
export function wanted() {
  const list = location.hash.slice(1).split(',');
  return { lang: list.includes('en') ? 'en' : 'fa', theme: ['light', 'dark'].find((x) => list.includes(x)) ?? '' };
}
// The buttons of the frame. `change` gets the new language or theme.
export function startFrame(state, change) {
  $('lang').addEventListener('click', () => change({ lang: state().lang === 'fa' ? 'en' : 'fa' }));
  const dark = () => (state().theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
  for (const n of document.querySelectorAll('.theme')) n.addEventListener('click', () => change({ theme: dark() ? 'light' : 'dark' }));
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => change({}));
  // Beside the work there is room for it from the start.
  if ($('know')) $('know').open = matchMedia('(min-width:76rem)').matches;
  $('menu').addEventListener('click', () => $('menu-box').showModal());
  $('menu-close').addEventListener('click', () => $('menu-box').close());
}
