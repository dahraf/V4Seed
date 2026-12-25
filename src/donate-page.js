// The donation page: fixed addresses with a copy button and a QR code. It asks for nothing and connects to nothing.
import { DONATIONS } from './donate.js';
import { BEP2_TEXT, DONATE_TEXT } from './text.js';
import { at } from './lang.js';
import { coin, drawFrame, el, qrImage, startFrame, wanted } from './online-frame.js';
import { sign } from './draw.js';
import PICTURES from 'donation-pictures'; // put in by build.js

const TEXTS = { ...BEP2_TEXT, ...DONATE_TEXT };
const $ = (id) => document.getElementById(id);
let { lang, theme } = wanted();
let chosen = null; // one of DONATIONS
const t = (k, ...args) => { const v = TEXTS[k][at(lang)]; return typeof v === 'function' ? v(...args) : v; };

const COLORS = { Tron: '#e5162d', BNB: '#f0b90b', Ethereum: '#627eea', TON: '#0098ea', Bitcoin: '#f7931a' };
const picture = (logo, name) => (logo ? coin(PICTURES[logo]) : el('span', { className: 'coin letter' }, name[0]));

function draw({ network, logo, coins, address }) {
  const note = el('p', { className: 'hint', role: 'status' });
  // The first and the last characters are the ones to compare, so they stand out. Copying takes the whole address.
  const text = el('p', { className: 'data' }, el('b', {}, address.slice(0, 6)), el('span', {}, address.slice(6, -6)), el('b', {}, address.slice(-6)));
  text.dir = 'ltr';
  const code = el('div', { className: 'code' }, qrImage(address, t('qrOf', network)));
  code.style.background = COLORS[network.split(' ')[0]];
  const copy = async () => { try { await navigator.clipboard.writeText(address); note.textContent = t('copied'); } catch { note.textContent = t('copyFail'); } };
  return el('section', { className: 'give' }, el('div', {}, el('h2', { className: 'gives' }, picture(logo, network), el('bdi', {}, network)),
    el('ul', { className: 'coins' }, ...coins.map(([name, file]) => el('li', {}, picture(file, name), el('bdi', {}, name)))),
    el('p', {}, t('only', coins.map(([name]) => name), network)), text,
    el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: copy, ariaLabel: t('copyOf', network) }, sign('copy'), t('copy'))), note), code);
}
// Nothing is chosen at first, so that nobody copies the address of a network they do not use.
const choice = (d) => el('label', {}, el('input', { type: 'radio', name: 'network', checked: d === chosen, onchange: () => { chosen = d; show(); } }), picture(d.logo, d.network), el('bdi', {}, d.network));
const show = () => $('one').replaceChildren(chosen ? draw(chosen) : el('section', { className: 'await' }, sign('qr'), el('p', {}, t('await'))));
function render() {
  drawFrame({ page: 'donate', texts: TEXTS, lang, theme });
  $('compare').href = t('checkLink');
  $('networks').replaceChildren(el('legend', {}, t('choose')), ...DONATIONS.map(choice));
  show();
}
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
