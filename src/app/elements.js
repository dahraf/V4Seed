// Small pieces the page is made of: elements, signs, named values with copy and QR, choices, explanations.
import * as core from '../core.js';
import PICTURES from 'pictures'; // the SVG files of vendor/, put in by build.js
import { pictureOf, sign } from '../draw.js';
import { EYE, EYE_OFF, ICONS } from '../icons.js';
import { at as langAt } from '../lang.js';
import { LOGOS } from '../logos.js';
import { INFO } from '../text.js';
import { render } from './page.js';
import { $, app, num, t, usable } from './state.js';

export function el(tag, props = {}, ...children) {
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

export function svg(size, d, stroke) {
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
export const icon = (name) => svg(32, ICONS[name], true);

// The picture of a network, or its first letter.
export function logo(net) {
  const key = LOGOS[net.id];
  return key ? pictureOf(key, PICTURES[key], 'coin') : el('span', { className: 'coin letter', 'aria-hidden': 'true' }, net.name[0].toUpperCase());
}

// A small i next to the name of a field. It opens an explanation under it.
export const info = (key) => INFO[key][langAt(app.lang)];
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
export function drawInfo() {
  for (const { key, panel, button } of about) {
    const [name, what, advice] = info(key);
    button.setAttribute('aria-label', t('about', name));
    panel.replaceChildren(el('b', {}, name), el('p', {}, what), el('p', {}, el('b', {}, t('aboutPick') + ' '), advice));
  }
}

// Radio cards for a hidden <select>: [value, name, note, code, names of signs or logos].
// The first `top` are always visible, the rare rest is folded.
export function choices(id, list, top = list.length) {
  const box = $(id + '-choices');
  const print = JSON.stringify([app.lang, list]);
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

export async function copy(text, note) {
  try { await navigator.clipboard.writeText(text); note.textContent = t('copied'); } catch { note.textContent = t('copyFail'); }
}

// A named value with copy and QR buttons. A secret one stays hidden until its button is pressed.
export function value(name, text, { secret = false, qr = true, words = false } = {}) {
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
export function eye() {
  const on = document.body.classList.contains('private');
  return el('button', { type: 'button', className: 'quiet eye', 'aria-pressed': String(on), onclick: (e) => { const place = e.currentTarget.parentElement; document.body.classList.toggle('private'); render(); place.querySelector('.eye')?.focus(); } }, svg(32, on ? EYE_OFF : EYE, true), t(on ? 'privacyOff' : 'privacy'));
}
export const link = (href, text, props = {}) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', ...props }, ...[text].flat());
export const plain = (name, text) => [el('dt', {}, name), el('dd', {}, el('span', { className: 'data' }, text))];

export function plate(words, wrong = []) {
  return el('ol', { className: 'plate blur' }, ...words.map((w, i) => el('li', { className: wrong.includes(i + 1) ? 'wrong' : '' }, el('span', {}, String(i + 1)), w)));
}
export const cells = (phrase) => phrase.split(/\s+/).filter(Boolean).map((w) => w.normalize('NFC'));

export function options(select, pairs) {
  const old = select.value;
  select.replaceChildren(...pairs.map(([v, text]) => new Option(text, v)));
  if (pairs.some(([v]) => String(v) === old)) select.value = old;
}

export const pause = () => new Promise((done) => setTimeout(done, 0));
export const error = (id, text) => { $(id + '-err').textContent = text; if (text) { const d = $(id + '-err').closest('details'); if (d) d.open = true; } };

// A path cut into its steps, with the meaning of each one.
// `found`: the branch ends at the address that was looked for.
export function pathParts(path, found) {
  return el('ol', { className: 'path', 'aria-label': t('pathCol') }, ...core.explainPath(path).map(([step, name]) => el('li', {}, el('b', {}, step), el('span', {}, t('steps')[name]))), found && el('li', { className: 'shut' }, el('b', {}, sign('lock')), el('span', {}, t('yourKey'))), found && el('li', { className: 'leaf' }, el('b', {}, sign('yes')), el('span', {}, t('yourAddress'))));
}

// Lets the page draw and answer. A timer would be slowed down in a tab that is not in front.
/** @type {() => Promise<void>} */
export const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });
export const span = (ms) => { const [unit, size] = ms < 90 * 60000 ? ['minutes', 60000] : ms < 48 * 3600000 ? ['hours', 3600000] : ['days', 86400000]; return t('span')[unit](num(Math.max(1, Math.ceil(ms / size)))); };

// A folded part of a result, with its sign, and a named group of them.
export const fold = (name, key, ...inside) => el('details', {}, el('summary', {}, sign(name), t(key)), el('div', {}, ...inside));
export const folds = (key, ...parts) => (parts.some(Boolean) ? el('section', { className: 'folds' }, el('h3', {}, t(key)), el('div', { className: 'panel' }, ...parts)) : null);
