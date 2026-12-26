// The online address check. It sends addresses, and nothing else, to the public services named in check.js.
// It has no field for words or keys: text that looks like either is cleared at once and sent nowhere.
import { MAX_ADDRESSES, SERVICES, question, readAddresses, readAnswer } from './check.js';
import { CHECK_TEXT } from './text.js';
import { LANGS, at } from './lang.js';
import { LOGOS } from './logos.js';
import { coin, drawFrame, el, place, startFrame, wanted } from './online-frame.js';
import { sign } from './draw.js';
import PICTURES from 'pictures'; // put in by build.js

const $ = (id) => document.getElementById(id);
let { lang, theme } = wanted();
let problem = ''; // name of the text under the field
let rows = null; // [{ address, networks, services, results: [undefined while waiting | { failed } | answer] }]
let many = false;
let run = 0; // number of the current check. Answers of an older one are dropped

const t = (k, ...args) => { const v = CHECK_TEXT[k][at(lang)]; return typeof v === 'function' ? v(...args) : v; };
const num = (n) => n.toLocaleString(LANGS[at(lang)].num);
const waiting = () => !!rows?.some((r) => r.services.some((_, i) => !r.results[i]));

async function ask(service, address) {
  const { url, body } = question(service, address);
  const r = await fetch(url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  if (!r.ok) throw new Error('answer');
  return readAnswer(service, await r.json());
}

function drawService(row, service, x) {
  const btc = service.kind === 'btc';
  const logo = LOGOS[service.logo];
  const text = !x ? [el('p', { className: 'hint' }, t('wait'))] : x.failed ? [el('p', { className: 'err' }, t('failed'))] : [
    ...(x.amounts.length ? x.amounts.map((a) => { const n = el('b', { className: 'data amount' }, `${a.amount} ${a.symbol}`); n.dir = 'ltr'; return n; }) : [el('p', {}, t('nothing'))]),
    x.sent === undefined ? (service.kind === 'sol' && x.used ? el('p', { className: 'hint' }, t('usedSome')) : x.used ? null : el('p', { className: 'hint' }, t('usedUnknown'))) : el('p', { className: 'hint' }, x.sent ? t(btc ? 'usedBtc' : 'usedEvm', num(x.sent)) : t(btc ? 'unusedBtc' : 'unusedEvm'))];
  return el('li', {}, el('div', { className: 'name' }, logo ? coin(PICTURES[logo]) : el('span', { className: 'coin letter' }, service.name[0]), el('bdi', {}, service.name)), ...text.filter(Boolean));
}
function drawRow(row) {
  const title = el('h2', { className: 'data' }, row.address);
  title.dir = 'ltr';
  if (!row.services.length) return el('section', {}, title, el('p', {}, row.networks.length ? t('notHere', row.networks.slice(0, 3).join(`${LANGS[at(lang)].comma} `) + (row.networks.length > 3 ? '…' : '')) : t('notAddress')));
  const shared = row.services[0].kind === 'btc' && row.networks.length > 1 && !/^bc1/i.test(row.address);
  return el('section', {}, title, el('ul', { className: 'tokens' }, ...row.services.map((s, i) => drawService(row, s, row.results[i]))), shared ? el('p', { className: 'hint' }, t('sharedBtc')) : null);
}

function render() {
  drawFrame({ page: 'check', texts: CHECK_TEXT, lang, theme });
  $('addresses-hint').textContent = t('addressesHint', SERVICES.map((s) => s.name).join(`${LANGS[at(lang)].comma} `), num(MAX_ADDRESSES));
  $('addresses-err').textContent = problem && problem !== 'secret' ? t(problem) : '';
  $('secret').textContent = problem === 'secret' ? t('secret') : '';
  $('run').replaceChildren(...(waiting() ? [t('wait')] : [sign('find'), t('run')]));
  $('run').disabled = waiting();
  $('results').replaceChildren(...(rows ?? []).map(drawRow), ...(many ? [el('p', { className: 'hint' }, t('many', num(MAX_ADDRESSES)))] : []));
  $('after').hidden = !rows || waiting();
  $('open-tool').href = place('find', lang, theme);
}

function clearSecret() {
  if (!readAddresses($('addresses').value).secret) return false;
  $('addresses').value = '';
  problem = 'secret';
  rows = null;
  many = false;
  run++;
  render();
  $('secret').scrollIntoView({ block: 'center' });
  return true;
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (waiting() || clearSecret()) return;
  const got = readAddresses($('addresses').value);
  problem = !got.list.length ? 'empty' : !navigator.onLine ? 'offline' : '';
  rows = problem ? null : got.list.map((x) => ({ ...x, results: [] }));
  many = !problem && got.many;
  const mine = ++run;
  render();
  // One address after the other, to stay polite to free services.
  for (const row of rows ?? []) {
    await Promise.all(row.services.map(async (s, i) => {
      const answer = await ask(s, row.address).catch(() => ({ failed: true }));
      if (mine !== run) return;
      row.results[i] = answer;
      render();
    }));
    if (mine !== run) return;
  }
});
$('addresses').addEventListener('input', () => {
  if (clearSecret()) return;
  // Old results must not stay next to changed input.
  if (problem || rows) { problem = ''; rows = null; many = false; run++; render(); }
});
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
