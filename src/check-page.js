// The online address check. It sends addresses, and nothing else, to the public services named in check.js.
// It has no field for words or keys: text that looks like either is cleared at once and sent nowhere.
import { MAX_ADDRESSES, SERVICES, likeBitcoin, question, readAddresses, readAnswer, siteOf, units } from './check.js';
import { LINKS, isApiKey, knowsGoPlus, listsOf, readDangers, readFlags, readPast, sides, waysOf } from './trace.js';
import { CHECK_TEXT } from './text.js';
import { LANGS, at } from './lang.js';
import { LOGOS } from './logos.js';
import { coin, drawFrame, el, place, startFrame, wanted } from './online-frame.js';
import { shape, sign } from './draw.js';
import PICTURES from 'pictures'; // put in by build.js

const $ = (id) => document.getElementById(id);
let { lang, theme } = wanted();
let problem = ''; // name of the text under the field
let rows = null; // [{ address, networks, services, results: [undefined while waiting | { failed } | answer] }]
let many = false;
let trail = []; // addresses the visitor followed, the first one first
let trace = null; // the address whose money is followed, see startTrace
let apiKey = ''; // the visitor's own key of Etherscan. It stays in this variable only, until the page closes
let keyProblem = '';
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

const button = (props, ...inside) => el('button', { type: 'button', ...props }, ...inside);
const short = (a) => (a.length > 20 ? `${a.slice(0, 6)}…${a.slice(-6)}` : a);
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
const code = (a) => { const n = el('span', { className: 'adr', title: a }, short(a)); n.dir = 'ltr'; return n; };
const amountOf = (n, asset, signed = false) => {
  const x = Number(units(n < 0n ? -n : n, asset.digits));
  const text = el('strong', {}, `${signed ? (n < 0n ? '−' : '+') : ''}${x.toLocaleString(LANGS[at(lang)].num, x >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 })} ${asset.symbol}`);
  text.dir = 'ltr';
  return text;
};

// ---------- following the money of one address ----------
const kept = new Map(); // what was read before, so that a way back asks nothing again
// Some services close for 5 seconds after too many questions.
const patient = (url, body) => get(url, body).catch(() => new Promise((done) => setTimeout(done, 5500)).then(() => get(url, body)));
// Etherscan writes addresses in small letters.
const same = (way, address) => (way.kind === 'evm' ? address.toLowerCase() : address);
const SHOWN = 6; // addresses on each side of the map

// trace: { row, ways, way, asset, chosen, moves, next, busy, failed, flags, asked, danger, all }.
// `flags`: address to the lists that name it. `asked`: undefined while waiting, true or 'failed'. `chosen`: the visitor picked the coin.
function startTrace(row, { way = undefined, asset = undefined } = {}) {
  const ways = waysOf(row.services[0].kind), mine = way && ways.includes(way) ? way : ways[0];
  trace = { row, ways, way: mine, asset: asset && mine.assets.includes(asset) ? asset : mine.assets[0], chosen: !!asset, flags: new Map() };
  askFlags([row.address]);
  load();
}
function pick(way, asset) {
  Object.assign(trace, { way, asset: asset ?? way.assets[0], chosen: !!asset, moves: undefined, next: undefined, failed: false, busy: false, all: false });
  load();
}
async function askFlags(addresses) {
  const mine = trace, kind = mine.way.kind, first = !mine.asked;
  const fresh = addresses.map((a) => same(mine.way, a)).filter((a) => !mine.flags.has(a));
  if (!listsOf(kind).length || !fresh.length) return;
  try {
    for (const [a, names] of await readFlags(patient, kind, fresh)) mine.flags.set(a, names);
    if (first) mine.asked = true;
  } catch { if (first) mine.asked = 'failed'; else mine.nearFailed = true; }
  if (mine === trace) render();
}
async function load(more = false) {
  const mine = trace, { way, asset, row } = mine, stale = () => mine !== trace || mine.way !== way || mine.asset !== asset;
  if (mine.busy || (way.kind === 'evm' && !apiKey)) return render();
  const name = `${way.id} ${asset.symbol} ${row.address}`;
  if (!more && kept.has(name)) Object.assign(mine, kept.get(name));
  else {
    Object.assign(mine, { busy: true, failed: false });
    render();
    try {
      const got = await readPast(patient, way, asset, row.address, { from: more ? mine.next : undefined, key: apiKey });
      if (stale()) return;
      const known = new Set(more ? mine.moves.map((x) => x.id) : []);
      Object.assign(mine, { moves: [...(more ? mine.moves : []), ...got.moves.filter((x) => !known.has(x.id))], next: got.next, busy: false });
      kept.set(name, { moves: mine.moves, next: mine.next });
    } catch (e) {
      if (stale()) return;
      mine.busy = false;
      if (e.message === 'key') { apiKey = ''; keyProblem = 'keyRefused'; } else mine.failed = true;
      return render();
    }
  }
  // Nothing in this coin: look at the next one, unless the visitor chose it.
  const next = way.assets[way.assets.indexOf(asset) + 1];
  if (!mine.moves.length && !mine.next && !mine.chosen && next) { Object.assign(mine, { asset: next, moves: undefined }); return load(); }
  render();
  const { came, went } = sides(mine.moves);
  askFlags([...came.slice(0, SHOWN), ...went.slice(0, SHOWN)].map((x) => x.address));
}
async function askDanger() {
  const mine = trace;
  mine.danger = { busy: true };
  render();
  mine.danger = await readDangers(get, mine.way, mine.row.address).catch(() => ({ failed: true }));
  if (mine === trace) render();
}
function follow(address, steps) {
  if (waiting()) return;
  const { way, asset } = trace;
  trail = steps;
  $('addresses').value = address;
  start({ way, asset });
}

// ---------- drawing it ----------
const comma = () => `${LANGS[at(lang)].comma} `;
const COINS = { usdt: 'USDT', usdc: 'USDC' };
const listName = (name) => (name === 'sanctions' ? t('listSanctions') : t('listFrozen', COINS[name]));
function drawRisk() {
  const { way, flags, row, danger, asked } = trace, me = same(way, row.address), lists = listsOf(way.kind);
  const hits = flags.get(me) ?? [], near = [...flags].filter(([a, names]) => a !== me && names.length).length;
  const frozen = hits.filter((x) => COINS[x]).map((x) => COINS[x]).join(' + ');
  const [bad, title, text] = frozen ? [true, t('flagFrozen'), t('flagFrozenText', frozen)]
    : hits.length ? [true, t('flagListed'), t('flagListedText')]
    : danger?.dangers?.length ? [true, t('flagDanger'), t('flagDangerText')]
    : near ? [false, t('flagNear'), t('flagNearText', num(near))]
    : !lists.length ? [false, t('flagNoLists'), t('flagNoListsText')]
    : !asked ? [false, t('flagWait'), '']
    : asked === 'failed' ? [false, t('flagUnknown'), t('flagUnknownText')] : [false, t('flagNone'), t('flagNoneText')];
  const item = (hit, name, answer, note, mark = 'find') => el('li', { className: hit ? 'hit' : '' }, sign(hit ? 'warn' : mark), el('b', {}, name), answer instanceof Node ? answer : el('b', {}, answer), note ? el('p', { className: 'hint' }, note) : null);
  const by = () => link(LINKS.goplus, 'Powered by GoPlus Security');
  return el('section', { className: 'risk', id: 'trace' }, el('div', { className: bad ? 'verdict bad' : 'verdict' }, sign(bad || near ? 'warn' : 'find'), el('div', {}, el('h2', {}, title), text ? el('p', {}, text) : null)),
    el('ul', {}, ...lists.map((x) => item(hits.includes(x), listName(x), !asked ? t('wait') : asked === 'failed' ? t('noAnswer') : t(hits.includes(x) ? 'listed' : 'notListed'), t(way.kind === 'evm' ? 'listEthereum' : 'listNow'))),
      knowsGoPlus(way) ? (danger?.dangers ? item(danger.dangers.length, 'GoPlus', t(danger.dangers.length ? 'listed' : 'notListed'), el('span', {}, danger.dangers.length ? `${danger.dangers.map((i) => t('dangers')[i]).join(comma())}. ` : '', danger.sources ? `${t('source')}: ${danger.sources}. ` : '', by()))
        : item(false, 'GoPlus', danger?.busy ? t('wait') : button({ id: 'goplus', className: 'second', onclick: askDanger }, t('goplusAsk')), el('span', {}, danger?.failed ? `${t('noAnswer')}. ` : '', `${t('goplusHint')} `, by()), 'clock')) : null,
      item(false, 'Public AML', link(LINKS.publicAml, t('openSite')), t('publicAml'), 'link')));
}
const keyField = el('input', { id: 'key', autocomplete: 'off', spellcheck: false, dir: 'ltr' });
keyField.setAttribute('autocapitalize', 'off');
keyField.setAttribute('aria-describedby', 'key-note key-err');
keyField.addEventListener('input', () => {
  // Words or a private key pasted here by mistake: clear them at once. They were sent nowhere.
  if (!readAddresses(keyField.value).secret) return;
  keyField.value = '';
  keyProblem = 'secret';
  render();
});
function drawKey() {
  const form = el('form', { id: 'key-form', autocomplete: 'off', noValidate: true, onsubmit: (e) => {
    e.preventDefault();
    const text = keyField.value.trim();
    keyProblem = isApiKey(text) ? '' : 'keyBad';
    if (keyProblem) return render();
    keyField.value = '';
    apiKey = text;
    load();
  } }, el('label', { htmlFor: 'key' }, t('keyLabel')), el('p', { className: 'hint', id: 'key-note' }, t('keyNote')), keyField, el('p', { className: 'err', id: 'key-err', role: 'alert' }, keyProblem ? t(keyProblem) : ''), el('button', { type: 'submit', className: 'main' }, t('keyUse')));
  return el('section', { className: 'key' }, el('h2', {}, t('keyTitle')), el('ol', {}, ...t('keySteps').map((x) => el('li', {}, x))), el('p', {}, link(LINKS.apiKey, t('keyGet'))), form);
}
function drawPick() {
  const { ways, way, asset } = trace, group = el('div', { className: 'picks' });
  if (ways.length > 1) {
    const list = el('select', { id: 'chain', onchange: () => pick(ways.find((w) => w.id === list.value)) }, ...ways.map((w) => el('option', { value: w.id, selected: w === way }, w.name)));
    group.append(el('label', { htmlFor: 'chain' }, t('chain')), list);
  }
  if (way.assets.length > 1) for (const x of way.assets) {
    const b = button({ id: `coin-${x.symbol}`, className: 'chip', onclick: () => pick(way, x) }, x.symbol);
    b.setAttribute('aria-pressed', x === asset);
    group.append(b);
  }
  return group;
}
function drawMap() {
  const { way, asset, moves, busy, failed, next, row, flags } = trace, me = same(way, row.address), named = (a) => !!flags.get(same(way, a))?.length;
  const steps = el('ol', { className: 'trail' }, ...trail.map((a, i) => {
    const b = button({ disabled: i === trail.length - 1 || waiting(), onclick: () => follow(a, trail.slice(0, i + 1)) }, code(a));
    if (i === trail.length - 1) b.setAttribute('aria-current', 'step');
    return el('li', {}, b);
  }));
  steps.setAttribute('aria-label', t('trail'));
  const box = (...inside) => { const n = el('section', { className: 'map' }, steps, ...inside); n.setAttribute('aria-label', t('traceStart')); return n; };
  if (busy && !moves) return [box(el('p', { className: 'state-line' }, t('mapWait')))];
  if (!moves) return [box(el('p', { className: 'state-line' }, t('pastFailed')), button({ id: 'retry', className: 'light', onclick: () => load() }, sign('again'), t('again')))];
  const { came, went } = sides(moves), most = Math.max(1, ...[...came, ...went].map((x) => Number(units(x.amount, asset.digits))));
  const side = (list, name) => {
    const top = list.slice(0, SHOWN), size = (x) => Number(units(x.amount, asset.digits));
    return el('div', { className: `side ${name}` }, el('h3', {}, el('b', {}, t(name === 'came' ? 'cameFrom' : 'wentTo')), ` ${t('addressCount', num(list.length))}`),
      ...top.map((x) => {
        const bar = el('i'), hit = named(x.address);
        bar.style.width = `${Math.max(2, 100 * size(x) / most)}%`;
        const b = button({ className: hit ? 'node bad' : 'node', disabled: waiting(), onclick: () => follow(x.address, trail.includes(x.address) ? trail.slice(0, trail.indexOf(x.address) + 1) : [...trail, x.address]) },
          code(x.address), amountOf(x.amount, asset), el('small', {}, t(hit ? 'flagged' : 'follow')), el('small', {}, t('moveCount', num(x.count))), bar);
        b.dataset.size = size(x);
        return b;
      }), list.length ? null : el('p', { className: 'rest' }, t('sideNone')), list.length > SHOWN ? el('p', { className: 'rest' }, t('restCount', num(list.length - SHOWN))) : null);
  };
  const bad = named(me);
  const lines = shape('svg');
  lines.setAttribute('class', 'lines');
  lines.setAttribute('aria-hidden', 'true');
  const middle = el('div', { className: bad ? 'me bad' : 'me' }, bad ? el('em', {}, t('flagged')) : null, code(row.address), el('strong', {}, way.name), el('small', {}, t('seen', num(moves.length))), came.length + went.length > 60 ? el('small', {}, t('service')) : null);
  const all = el('ul', {}, ...moves.slice(0, trace.all ? moves.length : 8).map((x) => el('li', {}, sign('send'), el('div', { className: 'move-text' }, el('span', { className: x.came ? 'in' : 'out' }, `${t(x.came ? 'from' : 'to')} `, ...(x.others.length ? [code(x.others[0][0])] : ['—']), x.others.length > 1 ? ` ${t('others', num(x.others.length - 1))}` : '', x.others.some(([a]) => named(a)) ? el('mark', {}, t('flagged')) : null), el('span', { className: 'hint' }, link(way.tx + encodeURIComponent(x.id), x.time ? new Date(x.time).toLocaleString(LANGS[at(lang)].num, { dateStyle: 'medium', timeStyle: 'short' }) : t('pending')))), amountOf(x.came ? x.amount : -x.amount, asset, true))));
  return [box(el('div', { className: 'flow' }, lines, side(came, 'came'), el('div', { className: 'middle' }, middle), side(went, 'went')),
    failed ? el('p', { className: 'state-line' }, t('pastFailed')) : null, next ? button({ id: 'older', className: 'light', disabled: !!busy, onclick: () => load(true) }, sign('again'), t(busy ? 'wait' : 'older')) : null),
  el('section', { className: 'moves' }, el('h2', {}, t('past')), moves.length ? all : el('p', {}, t('pastNone')), moves.length > 8 && !trace.all ? button({ id: 'all', className: 'second', onclick: () => { trace.all = true; render(); } }, t('showAll', num(moves.length))) : null,
    el('p', { className: 'hint' }, t('pastHint')), likeBitcoin(way) ? el('p', { className: 'hint' }, t('sharedPay')) : null, trace.nearFailed ? el('p', { className: 'hint' }, t('nearUnknown')) : null,
    way.kind === 'evm' ? el('p', { className: 'hint' }, link(LINKS.etherscan, 'Powered by Etherscan.io APIs'), '. ', button({ id: 'forget', className: 'link', onclick: () => { apiKey = ''; keyProblem = ''; kept.clear(); pick(way, asset); } }, t('keyForget'))) : null)];
}
function drawTrace() {
  const { way, moves } = trace, needsKey = way.kind === 'evm' && !apiKey && !moves;
  return [drawRisk(), el('section', { className: 'pick' }, el('h2', {}, t('traceStart')), drawPick(), way.kind === 'evm' ? el('p', { className: 'hint' }, t('paid')) : null), ...(needsKey ? [drawKey()] : drawMap())];
}
// The lines between the addresses: as wide as the amount, red to one that a list names.
function drawLines() {
  const svg = document.querySelector('.lines'), me = document.querySelector('.me');
  if (!svg?.checkVisibility() || !me) return;
  const frame = svg.getBoundingClientRect(), middle = me.getBoundingClientRect(), parts = [];
  for (const side of document.querySelectorAll('.side')) {
    const nodes = [...side.querySelectorAll('.node')], sizes = nodes.map((n) => Number(n.dataset.size)), most = Math.max(...sizes);
    const widths = sizes.map((x) => Math.max(2, 26 * Math.sqrt(x / most || 0))), all = widths.reduce((a, b) => a + b, 0), scale = Math.min(1, (middle.height - 24) / all);
    let y = middle.top - frame.top + (middle.height - all * scale) / 2;
    nodes.forEach((n, i) => {
      const r = n.getBoundingClientRect(), width = widths[i] * scale, right = r.left > middle.left;
      const x1 = (right ? r.left : r.right) - frame.left, x2 = (right ? middle.right : middle.left) - frame.left, y1 = r.top + r.height / 2 - frame.top, y2 = y + width / 2, x = (x1 + x2) / 2;
      y += width;
      const d = side.classList.contains('came') ? `M${x1} ${y1}C${x} ${y1} ${x} ${y2} ${x2} ${y2}` : `M${x2} ${y2}C${x} ${y2} ${x} ${y1} ${x1} ${y1}`;
      for (const kind of [n.classList.contains('bad') ? 'way bad' : 'way', 'dots']) {
        const p = shape('path');
        p.setAttribute('d', d);
        p.setAttribute('class', kind);
        if (kind !== 'dots') p.setAttribute('stroke-width', width);
        parts.push(p);
      }
    });
  }
  svg.replaceChildren(...parts);
}

// What became of an old token that this address holds. Pressing the link opens the project's own page; nothing is sent from here.
const drawOld = (x) => el('div', { className: 'old' }, el('p', {}, el('b', {}, t('oldTitle', x.symbol, x.to))), el('p', {}, t(x.how)),
  ...(x.site ? [el('p', {}, link(x.site, t('oldSite', new URL(x.site).hostname))), el('p', { className: 'hint' }, t('oldWarn'))] : []));

function drawService(row, i) {
  const [service, x] = [row.services[i], row.results[i]];
  const btc = likeBitcoin(service);
  const logo = LOGOS[service.logo];
  const text = !x ? [el('p', { className: 'hint' }, t('wait'))] : x.failed ? [el('p', { className: 'err' }, t('failed'))] : [
    ...(x.amounts.length ? x.amounts.map((a) => { const n = el('b', { className: 'data amount' }, `${a.amount} ${a.symbol}`); n.dir = 'ltr'; return n; }) : [el('p', {}, t('nothing'))]),
    x.sent === undefined ? (service.kind === 'sol' && x.used ? el('p', { className: 'hint' }, t('usedSome')) : x.used ? null : el('p', { className: 'hint' }, t('usedUnknown'))) : el('p', { className: 'hint' }, x.sent ? t(btc ? 'usedBtc' : 'usedEvm', num(x.sent)) : t(btc ? 'unusedBtc' : 'unusedEvm'))];
  return el('li', {}, el('div', { className: 'name' }, logo ? coin(PICTURES[logo]) : el('span', { className: 'coin letter' }, service.name[0]), el('bdi', {}, service.name)), ...text.filter(Boolean), ...(x?.old ?? []).map(drawOld),
    ...(x ? [el('p', { className: 'hint' }, link(siteOf(service, row.address), t('explorer')))] : []));
}
function drawRow(row) {
  const title = el('h2', { className: 'data' }, row.address);
  title.dir = 'ltr';
  if (!row.services.length) return el('section', {}, title, el('p', {}, row.networks.length ? t('notHere', row.networks.slice(0, 3).join(`${LANGS[at(lang)].comma} `) + (row.networks.length > 3 ? '…' : '')) : t('notAddress')));
  const shared = row.services[0].kind === 'btc' && row.networks.length > 1 && !/^bc1/i.test(row.address);
  return el('section', {}, title, el('ul', { className: 'tokens' }, ...row.services.map((_, i) => drawService(row, i))), shared ? el('p', { className: 'hint' }, t('sharedBtc')) : null,
    trace?.row === row ? null : button({ className: 'second', disabled: waiting(), onclick: () => { trail = [row.address]; startTrace(row); $('trace')?.scrollIntoView(); } }, sign('path'), t('traceStart')));
}

function render() {
  drawFrame({ page: 'check', texts: CHECK_TEXT, lang, theme });
  $('addresses-hint').textContent = t('addressesHint', SERVICES.map((s) => s.name).join(`${LANGS[at(lang)].comma} `), num(MAX_ADDRESSES));
  $('addresses-err').textContent = problem && problem !== 'secret' ? t(problem) : '';
  $('secret').textContent = problem === 'secret' ? t('secret') : '';
  $('run').replaceChildren(...(waiting() ? [t('wait')] : [sign('find'), t('run')]));
  $('run').disabled = waiting();
  const focus = document.activeElement?.id;
  $('results').replaceChildren(...(rows ?? []).flatMap((r) => [drawRow(r), ...(trace?.row === r ? drawTrace() : [])]), ...(many ? [el('p', { className: 'hint' }, t('many', num(MAX_ADDRESSES)))] : []));
  $('after').hidden = !rows || waiting();
  $('open-tool').href = place('find', lang, theme);
  if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true }); // drawn anew while it was used
  drawLines();
}

function clearSecret() {
  if (!readAddresses($('addresses').value).secret) return false;
  $('addresses').value = '';
  problem = 'secret';
  trail = [];
  trace = null;
  rows = null;
  many = false;
  run++;
  render();
  $('secret').scrollIntoView({ block: 'center' });
  return true;
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); trail = []; start(); });
// `keep`: the network and coin of the trace that led here.
async function start(keep = null) {
  if (waiting() || clearSecret()) return;
  const got = readAddresses($('addresses').value);
  problem = !got.list.length ? 'empty' : !navigator.onLine ? 'offline' : '';
  rows = problem ? null : got.list.map((x) => ({ ...x, results: [] }));
  many = !problem && got.many;
  trace = null;
  const mine = ++run;
  // A single address is followed at once.
  if (rows?.length === 1 && rows[0].services.length) {
    if (!keep) trail = [rows[0].address];
    startTrace(rows[0], keep ?? {});
  }
  render();
  if (keep) $('trace')?.scrollIntoView();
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
}
$('addresses').addEventListener('input', () => {
  if (clearSecret()) return;
  // Old results must not stay next to changed input.
  if (problem || rows) { problem = ''; rows = null; many = false; trail = []; trace = null; run++; render(); }
});
new ResizeObserver(() => drawLines()).observe($('results'));
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
