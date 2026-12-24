// Signs and logos in front of names, for the pages. Needs a DOM. No network code.
import { ICONS, SIGNS } from './icons.js';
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
// Writes the text of an element and keeps the signs named in data-sign in front of it. Warnings always have theirs.
export function label(node, text) {
  const names = node.dataset.sign?.split(' ') ?? (node.classList.contains('warn') ? ['warn'] : []);
  node.replaceChildren(...names.map(sign), text);
}
