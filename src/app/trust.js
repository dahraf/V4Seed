// The page about checking this tool: what it does, what it does not, networks and licenses.
import * as core from '../core.js';
import LICENSES from 'licenses'; // [name, text] of everything inside this file, put in by build.js
import { sign } from '../draw.js';
import { el } from './elements.js';
import { $, app, num, t } from './state.js';

export function drawTrust() {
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
    el('p', { className: app.healthy ? 'ok' : 'err' }, t(app.healthy ? 'selfOk' : 'selfBad')),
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
