// The donation page: fixed addresses with a copy button and a QR code. It asks for nothing and connects to nothing.
import { DONATIONS } from './donate.js';
import { BEP2_TEXT, DONATE_TEXT } from './text.js';
import { coin, drawFrame, el, qrImage, startFrame, wanted } from './online-frame.js';
import PICTURES from 'donation-pictures'; // put in by build.js

const TEXTS = { ...BEP2_TEXT, ...DONATE_TEXT };
let { lang, theme } = wanted();
const t = (k, ...args) => { const v = TEXTS[k][lang === 'fa' ? 0 : 1]; return typeof v === 'function' ? v(...args) : v; };

const picture = (logo, name) => (logo ? coin(PICTURES[logo]) : el('span', { className: 'coin letter' }, name[0]));

function draw({ network, logo, coins, address }) {
  const note = el('p', { className: 'hint', role: 'status' });
  const text = el('p', { className: 'data' }, address);
  text.dir = 'ltr';
  const copy = async () => { try { await navigator.clipboard.writeText(address); note.textContent = t('copied'); } catch { note.textContent = t('copyFail'); } };
  return el('section', {}, el('h2', { className: 'gives' }, picture(logo, network), el('bdi', {}, network)),
    el('ul', { className: 'coins' }, ...coins.map(([name, file]) => el('li', {}, picture(file, name), el('bdi', {}, name)))),
    el('p', {}, t('only', coins.map(([name]) => name), network)), text,
    el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: copy, ariaLabel: t('copyOf', network) }, t('copy'))), note,
    qrImage(address, t('qrOf', network)));
}
function render() {
  drawFrame({ page: 'donate', texts: TEXTS, lang, theme });
  document.getElementById('compare').href = t('checkLink');
  document.getElementById('list').replaceChildren(...DONATIONS.map(draw));
}
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
