// The online address check. It sends addresses, and nothing else, to the public services named in check.js.
// It has no field for words or keys: text that looks like either is cleared at once and sent nowhere.
import { MAX_ADDRESSES, MAX_PAST, SERVICES, hasPast, pastQuestions, question, readAddresses, readAnswer, readPast, siteOf, txSite } from './check.js';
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
let trail = []; // addresses the visitor followed, the first one first
let run = 0; // number of the current check. Answers of an older one are dropped

const t = (k, ...args) => { const v = CHECK_TEXT[k][at(lang)]; return typeof v === 'function' ? v(...args) : v; };
const num = (n) => n.toLocaleString(LANGS[at(lang)].num);
const waiting = () => !!rows?.some((r) => r.services.some((_, i) => !r.results[i]));

async function ask(service, address) {
  const { url, body } = question(service, address);
  return readAnswer(service, await get(url, body));
}
async function get(url, body) {
  const r = await fetch(url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  if (!r.ok) throw new Error('answer');
  return r.json();
}

// TronGrid allows only about one such question a second.
async function askPast(row, i) {
  const [service, mine] = [row.services[i], run];
  row.past[i] = { busy: true };
  render();
  let past;
  try {
    const answers = [];
    for (const url of pastQuestions(service, row.address)) {
      if (answers.length) await new Promise((done) => setTimeout(done, 1200));
      answers.push(await get(url).catch(() => new Promise((done) => setTimeout(done, 5500)).then(() => get(url)))); // it closes for 5 seconds after too many
    }
    past = { list: readPast(service, row.address, answers) };
  } catch { past = { failed: true }; }
  if (mine !== run) return;
  row.past[i] = past;
  render();
}
const button = (props, ...inside) => el('button', { type: 'button', ...props }, ...inside);
const short = (a) => (a.length > 20 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a);
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

function follow(address, steps) {
  trail = steps;
  $('addresses').value = address;
  start(true);
}
function drawPast(row, i) {
  const [service, past] = [row.services[i], row.past[i]];
  if (!past) return [button({ className: 'quiet past', onclick: () => askPast(row, i) }, sign('again'), t('past'))];
  if (past.busy) return [el('p', { className: 'hint' }, t('wait'))];
  if (past.failed) return [el('p', { className: 'err' }, t('pastFailed')), button({ className: 'quiet past', onclick: () => askPast(row, i) }, sign('again'), t('past'))];
  const steps = trail.at(-1) === row.address ? trail : [row.address];
  const when = (time) => (time ? new Date(time).toLocaleString(LANGS[at(lang)].num, { dateStyle: 'medium', timeStyle: 'short' }) : t('pending'));
  return [
    el('p', { className: 'hint' }, t(service.kind === 'tron' ? 'pastTron' : 'pastBtc', num(MAX_PAST))),
    el('p', { className: 'hint' }, t('pastHint')),
    past.list.length ? el('ol', { className: 'past' }, ...past.list.map((x) => {
      const amount = el('b', { className: 'data' }, `${x.came ? '+' : '−'}${x.amount} ${x.symbol}`);
      amount.dir = 'ltr';
      const others = x.others.slice(0, 3).map((a) => { const b = button({ className: 'quiet data', title: a, onclick: () => follow(a, [...steps, a]) }, short(a)); b.dir = 'ltr'; return b; });
      return el('li', {}, amount, el('span', { className: 'hint' }, link(txSite(service, x.id), when(x.time))),
        others.length ? el('div', { className: 'others' }, el('span', {}, t(x.came ? 'from' : 'to')), ...others, x.others.length > 3 ? el('span', {}, t('others', num(x.others.length - 3))) : null) : null);
    })) : el('p', {}, t('pastNone'))];
}
function drawTrail() {
  if (trail.length < 2) return [];
  return [el('section', {}, el('h2', {}, t('trail')), el('ol', { className: 'trail' }, ...trail.map((a, i) => {
    const b = button({ className: 'quiet data', title: a, disabled: i === trail.length - 1 || waiting(), onclick: () => follow(a, trail.slice(0, i + 1)) }, short(a));
    b.dir = 'ltr';
    return el('li', {}, b);
  })))];
}

// What became of an old token that this address holds. Pressing the link opens the project's own page; nothing is sent from here.
const drawOld = (x) => el('div', { className: 'old' }, el('p', {}, el('b', {}, t('oldTitle', x.symbol, x.to))), el('p', {}, t(x.how)),
  ...(x.site ? [el('p', {}, link(x.site, t('oldSite', new URL(x.site).hostname))), el('p', { className: 'hint' }, t('oldWarn'))] : []));

function drawService(row, i) {
  const [service, x] = [row.services[i], row.results[i]];
  const btc = service.kind === 'btc';
  const logo = LOGOS[service.logo];
  const text = !x ? [el('p', { className: 'hint' }, t('wait'))] : x.failed ? [el('p', { className: 'err' }, t('failed'))] : [
    ...(x.amounts.length ? x.amounts.map((a) => { const n = el('b', { className: 'data amount' }, `${a.amount} ${a.symbol}`); n.dir = 'ltr'; return n; }) : [el('p', {}, t('nothing'))]),
    x.sent === undefined ? (service.kind === 'sol' && x.used ? el('p', { className: 'hint' }, t('usedSome')) : x.used ? null : el('p', { className: 'hint' }, t('usedUnknown'))) : el('p', { className: 'hint' }, x.sent ? t(btc ? 'usedBtc' : 'usedEvm', num(x.sent)) : t(btc ? 'unusedBtc' : 'unusedEvm'))];
  return el('li', {}, el('div', { className: 'name' }, logo ? coin(PICTURES[logo]) : el('span', { className: 'coin letter' }, service.name[0]), el('bdi', {}, service.name)), ...text.filter(Boolean), ...(x?.old ?? []).map(drawOld),
    ...(x ? [el('p', { className: 'hint' }, link(siteOf(service, row.address), t('explorer')))] : []), ...(x && !x.failed && hasPast(service) ? drawPast(row, i) : []));
}
function drawRow(row) {
  const title = el('h2', { className: 'data' }, row.address);
  title.dir = 'ltr';
  if (!row.services.length) return el('section', {}, title, el('p', {}, row.networks.length ? t('notHere', row.networks.slice(0, 3).join(`${LANGS[at(lang)].comma} `) + (row.networks.length > 3 ? '…' : '')) : t('notAddress')));
  const shared = row.services[0].kind === 'btc' && row.networks.length > 1 && !/^bc1/i.test(row.address);
  return el('section', {}, title, el('ul', { className: 'tokens' }, ...row.services.map((_, i) => drawService(row, i))), shared ? el('p', { className: 'hint' }, t('sharedBtc')) : null);
}

function render() {
  drawFrame({ page: 'check', texts: CHECK_TEXT, lang, theme });
  $('addresses-hint').textContent = t('addressesHint', SERVICES.map((s) => s.name).join(`${LANGS[at(lang)].comma} `), num(MAX_ADDRESSES));
  $('addresses-err').textContent = problem && problem !== 'secret' ? t(problem) : '';
  $('secret').textContent = problem === 'secret' ? t('secret') : '';
  $('run').replaceChildren(...(waiting() ? [t('wait')] : [sign('find'), t('run')]));
  $('run').disabled = waiting();
  $('results').replaceChildren(...(rows ? drawTrail() : []), ...(rows ?? []).map(drawRow), ...(many ? [el('p', { className: 'hint' }, t('many', num(MAX_ADDRESSES)))] : []));
  $('after').hidden = !rows || waiting();
  $('open-tool').href = place('find', lang, theme);
}

function clearSecret() {
  if (!readAddresses($('addresses').value).secret) return false;
  $('addresses').value = '';
  problem = 'secret';
  trail = [];
  rows = null;
  many = false;
  run++;
  render();
  $('secret').scrollIntoView({ block: 'center' });
  return true;
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); trail = []; start(); });
async function start(show = false) {
  if (waiting() || clearSecret()) return;
  const got = readAddresses($('addresses').value);
  problem = !got.list.length ? 'empty' : !navigator.onLine ? 'offline' : '';
  rows = problem ? null : got.list.map((x) => ({ ...x, results: [], past: [] }));
  many = !problem && got.many;
  const mine = ++run;
  render();
  if (show) $('results').scrollIntoView();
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
  if (show && rows?.[0].services.length === 1 && hasPast(rows[0].services[0]) && !rows[0].results[0].failed) askPast(rows[0], 0);
}
$('addresses').addEventListener('input', () => {
  if (clearSecret()) return;
  // Old results must not stay next to changed input.
  if (problem || rows) { problem = ''; rows = null; many = false; trail = []; run++; render(); }
});
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
