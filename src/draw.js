// Signs and logos in front of names, for the pages. Needs a DOM. No network code.
import { ICONS, SIGNS } from './icons.js';
import { LANGS, at } from './lang.js';
import BRANDS from 'brands'; // the logos named in BRAND_LOGOS, put in by build.js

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
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  const p = document.createElementNS(ns, 'path');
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
// The menu of languages in the header. `pick` gets the chosen one.
export function langMenu(box, lang, pick) {
  if (box.dataset.now === lang) return;
  box.dataset.now = lang;
  box.open = false;
  const now = document.createElement('span'), top = document.createElement('summary'), list = document.createElement('ul');
  now.textContent = LANGS[at(lang)].name;
  top.append(sign('check'), now);
  list.append(...LANGS.map((l) => {
    const li = document.createElement('li'), b = document.createElement('button');
    Object.assign(b, { type: 'button', lang: l.id, dir: l.dir, textContent: l.name, onclick: () => { box.open = false; if (l.id !== lang) pick(l.id); } });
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
