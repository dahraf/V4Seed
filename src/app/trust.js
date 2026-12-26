// The page about checking this tool: what it does, what it does not, networks and licenses.
import * as core from '../core.js';
import LICENSES from 'licenses'; // [name, text] of everything inside this file, put in by build.js
import TESTS from 'tests'; // the logos named in TEST_LOGOS, put in by build.js
import { pictureOf, sign } from '../draw.js';
import { el } from './elements.js';
import { $, REPO, app, num, t } from './state.js';

export function drawTrust() {
  const ul = (items) => el('ul', {}, ...items.map((i) => el('li', {}, i)));
  const marks = (kind, items) => el('ul', { className: `marks ${kind}` }, ...items.map((i) => el('li', {}, sign(kind), el('span', {}, i))));
  const published = core.NETWORKS.filter((n) => n.published);
  const sourced = core.NETWORKS.filter((n) => !n.published && n.sourced);
  const compared = core.NETWORKS.filter((n) => !n.published && !n.sourced);
  const names = (nets) => nets.map((n) => n.name).join(', ');
  const head = (mark, group, text) => { const h = el('h2', { className: 'head' }, el('i', { className: 'cube' }, sign(mark)), text); h.dataset.g = group; return h; };
  // The same tests, logos and texts as on the website's page about trust (src/about.html).
  const badge = (name, other) => el('span', { className: 'badge' }, TESTS[name] ? pictureOf(`test ${name}`, TESTS[name], 'logo') : sign(other));
  const proofs = el('ul', { className: 'proof' }, ...t('proofList').map(([name, what, figure, unit, text]) => el('li', {}, badge(name, 'lock'), el('div', {}, el('h3', {}, el('bdi', {}, name)), el('span', {}, what)), el('p', { className: 'result' }, el('b', {}, figure), ` ${unit}`), el('p', {}, text))));
  const more = el('ul', { className: 'more' }, ...t('proofMoreList').map(([name, what]) => el('li', {}, badge(name, 'yes'), el('div', {}, el('b', {}, el('bdi', {}, name)), el('span', {}, what)))));
  const away = (mark, path, text) => el('a', { className: 'link', href: REPO + path, target: '_blank', rel: 'noopener noreferrer' }, sign(mark), text);
  $('view-trust').replaceChildren(
    el('h1', {}, t('trust')),
    el('p', { className: 'warn' }, el('b', {}, t('auditTitle')), t('auditText')),
    el('p', { className: app.healthy ? 'ok' : 'err' }, t(app.healthy ? 'selfOk' : 'selfBad')),
    el('div', { className: 'cols' },
      el('section', { className: 'tile yes' }, head('yes', 'gFix', t('tWhat')), marks('yes', t('tWhatList'))),
      el('section', { className: 'tile no' }, head('warn', 'gExpert', t('tNot')), marks('no', t('tNotList')))),
    el('section', { className: 'tile' }, head('report', 'gMake', t('proof')), el('p', {}, t('proofBy')), el('p', {}, t('tNew')), proofs,
      el('h3', { className: 'also' }, t('proofMore')), more,
      el('div', { className: 'acts' }, away('github', '/actions', t('runs')), away('report', '/blob/main/SECURITY.md', t('report')))),
    el('div', { className: 'cols' },
      el('section', { className: 'tile' }, head('hash', 'gLearn', t('tCheck')), el('p', {}, t('tCheckText')),
        ...[[['windows'], 'Windows', 'certutil -hashfile v4seed.html SHA256'], [['apple'], 'macOS', 'shasum -a 256 v4seed.html'], [['linux', 'android'], 'Linux, Android (Termux)', 'sha256sum v4seed.html']].flatMap(([marksOf, os, cmd]) => [el('h3', {}, ... /** @type {string[]} */ (marksOf).map(sign), os), el('pre', {}, cmd)]),
        el('div', { className: 'acts' }, away('github', '/blob/main/SHA256SUMS', t('repoHash')))),
      el('section', { className: 'tile' }, head('plane', 'gFix', t('tBest')), el('p', {}, t('tBestText')))),
    el('p', { className: 'warn' }, t('tFake')),
    el('section', { className: 'tile' }, head('columns', 'gStart', t('tNets')), el('p', {}, t('tNetsText', num(published.length), num(sourced.length), num(compared.length), num(core.NETWORKS.length))),
    el('details', {}, el('summary', {}, t('tListA')), el('p', { dir: 'ltr' }, names(published))),
    el('details', {}, el('summary', {}, t('tListS')), el('p', { dir: 'ltr' }, names(sourced))),
    el('details', {}, el('summary', {}, t('tListB')), el('p', { dir: 'ltr' }, names(compared)))),
    el('details', { id: 'licenses', className: 'tile' }, el('summary', {}, t('licenses')), el('p', {}, t('licensesText')), ...LICENSES.flatMap(([name, text]) => [el('h3', {}, name), el('pre', {}, text)])),
  );
}
