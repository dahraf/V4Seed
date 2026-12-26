// Draws the page around the current task, and goes from one task to another.
import * as core from '../core.js';
import { draft, facts, label, langMenu, menuSign, pictureOf, sign, themeButton } from '../draw.js';
import { ALL, CHECK, CLOSED, GROUPS, HOUSE, UNLOCKED } from '../icons.js';
import { at as langAt, LANGS, siteFile } from '../lang.js';
import { INFO, versionIn } from '../text.js';
import { treeArt } from '../tree-art.js';
import { targets } from './address.js';
import { drawRoute } from './bep2.js';
import { drawInfo, el, icon, info, link, options, svg } from './elements.js';
import { drawOptions, drawStrength } from './options.js';
import { drawSource, sourceDone } from './source.js';
import { $, app, contact, exposed, holdsSecret, hosted, num, online, REPO, risky, SECRETS, siteHome, t, unlocked, usable } from './state.js';
import { drawTrust } from './trust.js';
import { clear, drawOutput, hideGive, wipe } from './work.js';

// Names of the parts of the page that belong to the current job.
export const parts = () => [app.view, ...(app.view === 'bip38' ? [document.querySelector('[name=tool]:checked').value] : []), ...(app.view === 'repair' ? ['fix-' + $('fix').value] : []), ...(app.view === 'shares' ? [document.querySelector('[name=share-mode]:checked').value] : [])];

export function render() {
  const root = document.documentElement;
  root.lang = app.lang;
  root.dir = LANGS[langAt(app.lang)].dir;
  document.title = app.view === 'home' ? 'V4Seed' : `${t(app.view)} | V4Seed`;
  for (const n of document.querySelectorAll('[data-t]')) label(n, t(n.dataset.t));
  for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', t(n.dataset.label));
  for (const n of document.querySelectorAll('[data-placeholder]')) n.placeholder = t(n.dataset.placeholder);
  for (const n of document.querySelectorAll('[data-facts]')) if (n.lang !== app.lang) { n.lang = app.lang; facts(n, t(n.dataset.facts)); }
  for (const n of document.querySelectorAll('[data-list]')) if (n.lang !== app.lang) { n.lang = app.lang; n.replaceChildren(...t(n.dataset.list).map((x) => el('li', {}, x))); }
  for (const n of document.querySelectorAll('[data-options]')) options(n, n.dataset.options.split(' ').map((p) => p.split(':')).map(([v, k]) => [v, t(k)]));
  if (app.theme) root.dataset.theme = app.theme;
  const dark = app.theme ? app.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  for (const n of document.querySelectorAll('.theme')) themeButton(n, dark, t(dark ? 'toLight' : 'toDark'));
  $('menu').replaceChildren(svg(32, menuSign(), true), t('menu'));
  $('menu-box').setAttribute('aria-label', t('menu'));
  langMenu($('lang'), app.lang, (x) => { app.lang = x; if ($('nets').open) $('nets').close(); if ($('row').open) $('row').close(); render(); });
  draft($('draft'), app.lang, () => { app.lang = 'en'; render(); });
  document.body.classList.toggle('home', app.view === 'home');

  $('net').className = !app.healthy ? 'bad' : unlocked() && !app.practice && !risky() ? 'off' : app.practice || exposed ? '' : 'on';
  $('net-text').textContent = t(!app.healthy ? 'selfBad' : app.practice ? 'practiceOn' : exposed ? 'exposed' : risky() ? 'riskOn' : (hosted ? 'site' : '') + (navigator.onLine ? 'online' : 'offline'));
  $('practice-end').hidden = !app.practice;
  // Three steps: go offline, type, clear. The file shows them all the time, the website copy once the internet is off.
  const off = unlocked() && !app.practice && !risky();
  const steps = app.healthy && !app.practice && !exposed && !risky() && !['trust', 'terms'].includes(app.view) && (off || !hosted);
  const at = !off ? 0 : app.output ? 2 : 1;
  $('net-title').hidden = $('net-steps').hidden = !steps;
  $('net-text').hidden = steps && !(off && hosted);
  if (steps) {
    $('net-title').replaceChildren(sign(off ? 'unlock' : 'lock'), t(off ? 'netReady' : 'netAsk'));
    $('net-steps').replaceChildren(...t('netSteps').map(([mark, name, text], i) => el('li', { className: i < at ? 'done' : i === at ? 'now' : '' }, el('i', { className: 'cube' }, sign(i < at ? 'yes' : mark)), el('div', {}, el('b', {}, name), el('small', {}, text)))));
  }
  $('risk').hidden = !hosted || exposed || !app.healthy || app.practice || app.accepted || !navigator.onLine || app.view === 'trust' || app.view === 'terms';
  // The box says the same and more, so the line above it is not needed as well.
  $('net').hidden = !$('risk').hidden && !['home', 'trust', 'terms'].includes(app.view);
  // Mentions donations when everything is cleared and nothing secret is on the page. The addresses are on the website, not here.
  $('notice').replaceChildren(...(app.notice ? [t(app.notice)] : []), ...(app.notice === 'cleared' && !holdsSecret() ? [el('div', { className: 'treat' }, el('i', { className: 'cube' }, sign('heart')), el('p', {}, el('b', {}, t('giveTitle')), ` ${t('giveText')}${navigator.onLine ? '' : ` ${t('giveLater')}`}`), link(online('donate'), t('giveButton')))] : []));
  const open0 = unlocked() || app.practice;
  const pill = t(!app.healthy ? 'pillBad' : app.practice ? 'pillPractice' : risky() ? 'pillRisk' : unlocked() ? 'pillOff' : navigator.onLine ? 'pillOn' : 'pillLocked');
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
    if (j === app.view) b.setAttribute('aria-current', 'page');
    return b;
  };
  // Every sign stands on a block in the colour of its group (style.css), like the blocks at the forks of the tree.
  const cube = (inner) => el('i', { className: 'cube' }, inner);
  const set = (g, ...inside) => { const n = el('section', { className: 'set' }, el('h2', {}, t(g)), ...inside); n.dataset.g = g; return n; };
  // Ways out of the tool. The website copy opens them here while nothing would be lost, else in a new tab.
  const out = (href, d, name, props) => el('li', {}, el('a', { href, className: 'away', ...((!hosted || holdsSecret()) && { target: '_blank', rel: 'noopener noreferrer' }), ...props }, cube(typeof d === 'string' ? svg(32, d, true) : d), el('span', {}, name)));
  const menu = () => [set('gStart', el('ul', {}, out(siteHome(), HOUSE, t('siteHome')), el('li', {}, open1('home', '', cube(svg(32, ALL, true)), el('span', {}, t('allJobs')))), out(online(siteFile('help', langAt(app.lang)).slice(0, -5)), sign('guide'), t('siteHelp')), out(online('donate'), sign('heart'), t('siteGive')), out(contact(), sign('chat'), t('contact')))),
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
    el('p', {}, `${t('version')} ${versionIn(langAt(app.lang))}. ${t('footer')}`));
  $('foot').querySelector('.away[href*="donate.html"]').parentElement.classList.add('give');
  hideGive();
  $('get').hidden = !hosted;
  $('view-home').hidden = app.view !== 'home';
  $('view-trust').hidden = app.view !== 'trust';
  $('view-terms').hidden = app.view !== 'terms';
  $('work').hidden = ['home', 'trust', 'terms'].includes(app.view);
  if (app.view === 'trust') drawTrust();
  if (app.view === 'terms') $('view-terms').replaceChildren(el('h1', {}, t('terms')), el('p', { className: 'lead' }, t('termsText')), el('dl', {}, ...Object.keys(INFO).flatMap((k) => { const [name, what, advice] = info(k); return colour(el('div', { className: 'tile' }, el('dt', { className: 'head' }, cube(sign(TERM_SIGNS[k])), name), el('dd', {}, el('p', {}, what), el('p', {}, advice))), k); })));
  if ($('work').hidden) return;

  $('title').replaceChildren(cube(icon(app.view)), t(app.view));
  $('heading').dataset.g = GROUPS.find(([, jobs]) => jobs.includes(app.view))[0];
  $('risk').dataset.g = 'gExpert';
  $('subtitle').textContent = t(app.view + 'Text', num(core.NETWORKS.length));
  const now = parts();
  for (const n of document.querySelectorAll('[class*="for-"]')) n.hidden = !now.some((p) => n.classList.contains('for-' + p));
  for (const n of document.querySelectorAll('.not-repair')) n.hidden = app.view === 'repair';
  $('practice').hidden = app.practice || !app.healthy;
  $('wipe').disabled = !app.practice && !holdsSecret() && !['target', 'request', 'old-address', 'token', 'amount', 'to', 'fixed', 'resume', 'broken-address', 'cosigner-address'].some((id) => $(id).value);
  if (app.view === 'bep2') drawRoute();
  const open = usable();
  for (const id of SECRETS) { $(id).disabled = !open; $(id).readOnly = app.practice; }
  for (const n of document.querySelectorAll('.act')) n.disabled = !open || !!app.busy;
  drawSource();
  drawOptions();
  drawStrength();
  drawSteps();
  drawOutput();
}

// The sign of each word in the list of terms.
const TERM_SIGNS = { target: 'home', phrase: 'terms', pass: 'lock', srcKind: 'pen', seed: 'hash', xkey: 'key', rounds: 'again', path: 'path', guesses: 'help', method: 'shuffle', length: 'columns', lang: 'check', network: 'bep2', form: 'license', account: 'wallet', change: 'order', start: 'meter', hardened: 'trust', priv: 'fixkey', pub: 'unlock', password: 'bip38', childKind: 'bip85', keystore: 'keystore', shares: 'shares', multisig: 'multisig', checksum: 'yes' };

// Blue: about the words. Orange: about keys. Purple: about addresses.
const colour = (node, k) => { node.dataset.g = ['phrase', 'pass', 'seed', 'rounds', 'guesses', 'method', 'length', 'lang', 'checksum', 'srcKind'].includes(k) ? 'gFix' : ['priv', 'pub', 'xkey', 'hardened', 'password', 'childKind', 'keystore', 'shares', 'multisig'].includes(k) ? 'gExpert' : 'gMake'; return node; };

// The numbers in front of the fields. A finished step shows a check mark.
const STEPS = { find: ['target', 'source', 'how'], assets: ['source'], repair: ['target', 'source', 'how'], keys: ['source', 'network', 'place'], bip85: ['source', 'child'] };
function drawSteps() {
  const steps = STEPS[app.view] ?? [];
  const done = { target: targets().length > 0, source: steps.length > 0 && sourceDone() };
  for (const n of document.querySelectorAll('[data-step]')) {
    const badge = n.closest('.lab').querySelector('.step');
    const at = steps.indexOf(n.dataset.step);
    const state = `${app.lang} ${at} ${!!done[n.dataset.step]}`;
    badge.hidden = at < 0;
    if (badge.dataset.state === state) continue;
    badge.dataset.state = state;
    badge.classList.toggle('done', !!done[n.dataset.step]);
    badge.replaceChildren(done[n.dataset.step] ? svg(32, CHECK, true) : num(at + 1));
  }
}

// The side menu can be longer than a low window, so the chosen line comes into view.
export function showPlace() {
  const line = $('nav').querySelector('[aria-current]');
  if (!line) return;
  const [a, b] = [line, $('nav')].map((x) => x.getBoundingClientRect());
  if (a.bottom > b.bottom - 32) $('nav').scrollTop += a.bottom - b.bottom + 32;
  else if (a.top < b.top + 16) $('nav').scrollTop -= b.top + 16 - a.top;
}
export function go(next) {
  if (next === app.view) return;
  if ($('nets').open) $('nets').close();
  // Practice data belongs to one job.
  if (app.practice) wipe();
  clear();
  app.typing = false;
  app.notice = '';
  app.view = next;
  render();
  showPlace();
  $('main').focus({ preventScroll: true });
  scrollTo(0, 0);
}
