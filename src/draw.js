// Signs and logos in front of names, for the pages. Needs a DOM. No network code.
import { CROSS, ICONS, MENU, MOON, SIGNS, SUN } from './icons.js';
import { IN_MENU, LANGS, at } from './lang.js';
import BRANDS from 'brands'; // the logos named in BRAND_LOGOS, put in by build.js

// A part of a drawing: svg, path…
export const shape = (name) => document.createElementNS('http://www.w3.org/2000/svg', name);
const parsed = new Map();
let copies = 0;
// A copy of a picture. Every copy gets its own ids, so that gradients do not mix.
export function pictureOf(key, text, className) {
  if (!parsed.has(key)) parsed.set(key, new DOMParser().parseFromString(text, 'image/svg+xml').documentElement);
  const s = document.importNode(parsed.get(key), true);
  const mark = `-${++copies}`;
  for (const n of [s, ...s.querySelectorAll('*')]) {
    if (n.id) n.id += mark;
    for (const a of n.attributes) if (/^url\(#/.test(a.value)) a.value = a.value.replace(/#([^)]+)/, `#$1${mark}`);
      else if (a.localName === 'href' && a.value[0] === '#') a.value += mark;
  }
  s.setAttribute('class', className);
  s.setAttribute('aria-hidden', 'true');
  return s;
}
// A line drawing of icons.js or a real logo, by its name.
export function sign(name) {
  if (BRANDS[name]) return pictureOf(`brand ${name}`, BRANDS[name], 'sign brand');
  const s = shape('svg'), p = shape('path');
  p.setAttribute('d', SIGNS[name] ?? ICONS[name]);
  s.append(p);
  for (const [k, v] of [['viewBox', '0 0 32 32'], ['class', 'sign'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
  return s;
}
// Short facts or steps as [sign, title, text]: a sign on a coloured block and few words, instead of a list of sentences.
export function facts(node, list) {
  node.classList.add('facts');
  node.replaceChildren(...list.map(([name, title, text]) => {
    const li = document.createElement('li'), cube = document.createElement('i'), box = document.createElement('div'), b = document.createElement('b');
    cube.className = 'cube';
    cube.append(sign(name));
    b.textContent = title;
    box.append(b);
    if (text) { const p = document.createElement('p'); p.textContent = text; box.append(p); }
    li.append(cube, box);
    return li;
  }));
}
// Writes the text of an element and keeps the signs named in data-sign in front of it. Warnings always have theirs.
export function label(node, text) {
  const names = node.dataset.sign?.split(' ') ?? (node.classList.contains('warn') ? ['warn'] : []);
  node.replaceChildren(...names.map(sign), text);
}
// The menu of a small window opens under the header, which stays in its place. The button turns into a cross, the page below rests.
export const menuSign = () => (document.getElementById('menu-box').open ? CROSS : MENU);
export function menuBox(before = () => {}) {
  const box = document.getElementById('menu-box'), button = document.getElementById('menu'), top = document.getElementById('top');
  const show = () => {
    button.setAttribute('aria-expanded', box.open);
    button.querySelector('path').setAttribute('d', menuSign());
    for (const n of document.body.children) if (n !== box && n !== top && n.localName !== 'dialog' && n.localName !== 'script') n.inert = box.open;
  };
  const place = () => box.style.setProperty('--top', `${top.getBoundingClientRect().bottom}px`);
  button.addEventListener('click', () => { if (box.open) return box.close(); before(); place(); box.show(); box.scrollTop = 0; show(); });
  box.addEventListener('close', show);
  // The path, not the target: the sign that was pressed may have been drawn anew by now.
  document.addEventListener('click', (e) => { const way = e.composedPath(); if (box.open && !way.includes(box) && !way.includes(top)) box.close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.open && !top.querySelector('.langs[open]')) { box.close(); button.focus(); } });
  addEventListener('resize', () => { if (!box.open) return; if (button.offsetParent) place(); else box.close(); });
}
// The button for light and dark: the sun leads to the light one, the moon to the dark one.
export function themeButton(node, dark, name) {
  if (!node.firstChild) node.append(sign('home'));
  node.querySelector('path').setAttribute('d', dark ? SUN : MOON);
  node.title = name;
  node.setAttribute('aria-label', name);
}
// The menu of languages in the header. `pick` gets the chosen one.
export function langMenu(box, lang, pick) {
  if (box.dataset.now === lang) return;
  box.dataset.now = lang;
  box.open = false;
  const now = document.createElement('span'), top = document.createElement('summary'), list = document.createElement('ul');
  now.textContent = LANGS[at(lang)].name;
  top.title = now.textContent;
  top.append(sign(LANGS[at(lang)].flag), now);
  list.append(...IN_MENU.map((l) => {
    const li = document.createElement('li'), b = document.createElement('button');
    Object.assign(b, { type: 'button', lang: l.id, onclick: () => { box.open = false; if (l.id !== lang) pick(l.id); } });
    b.append(sign(l.flag), l.name);
    if (l.id === lang) b.setAttribute('aria-current', 'true');
    li.append(b);
    return li;
  }));
  box.replaceChildren(top, list);
  if (box.dataset.ready) return;
  box.dataset.ready = 'yes';
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) box.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); } });
}
// The line above a translation that no native speaker has read yet.
export function draft(node, lang, english) {
  const text = LANGS[at(lang)].draft;
  node.hidden = !text;
  if (!text || node.dataset.now === lang) return;
  node.dataset.now = lang;
  const b = document.createElement('button');
  Object.assign(b, { type: 'button', className: 'link', textContent: text[1], onclick: english });
  node.replaceChildren(sign('chat'), `${text[0]} `, b, '.');
}
