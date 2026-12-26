// The online address check. It sends addresses, and nothing else, to the public services named in check.js.
// It has no field for words or keys: text that looks like either is cleared at once and sent nowhere.
import { MAX_ADDRESSES, SERVICES, likeBitcoin, question, readAddresses, readAnswer, siteOf, units } from './check.js';
import { LINKS, MEDIUM_SCORE, SCORES, amlChain, isApiKey, knowsGoPlus, listsOf, readDangers, readFlags, readLink, readPast, readScores, readTx, sides, waysOf } from './trace.js';
import { FIRST, START, buildGraph, close, layout } from './graph.js';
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
let trace = null; // the map of the money, see newTrace
let apiKey = ''; // the visitor's own key of Etherscan. It stays in this variable only, until the page closes
let keyProblem = '';
let relayDown = false; // the relay gave no past, so the visitor's own key is asked for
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
  const text = el('strong', {}, `${signed ? (n < 0n ? '−' : '+') : ''}${x.toLocaleString(LANGS[at(lang)].num, x >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 })} ${asset.symbol}`.trim());
  text.dir = 'ltr';
  return text;
};

// ---------- following the money of one address ----------
const kept = new Map(); // what was read before, so that a way back asks nothing again
const scores = new Map(); // `chain address` to what Public AML said, see readScores, or 'wait' or 'failed'
const scoreOf = (id) => scores.get(`${amlChain(trace.way)} ${id}`);
// Some services close for 5 seconds after too many questions.
const patient = (url, body) => get(url, body).catch(() => new Promise((done) => setTimeout(done, 5500)).then(() => get(url, body)));
// Etherscan writes addresses in small letters.
const same = (way, address) => (way.kind === 'evm' ? address.toLowerCase() : address);

// trace: { row?, link?, tx?, ways, way, asset, chosen, root, open, seen, picked, flags, unknown, danger, all, wide, big, wantKey }.
// `row`: the address it starts from, or `link` and `tx`: the transaction. `open`: see graph.js. `seen`: address to { moves, sides, next, busy, failed }.
// `picked`: the address whose details stand under the map. `flags`: address to the lists that name it. `unknown`: those the lists gave no answer about.
// `danger`: address to what GoPlus said. `chosen`: the visitor picked the coin. `wantKey`: what goes on once there is a key.
const newTrace = (x) => ({ open: [], seen: new Map(), flags: new Map(), unknown: new Set(), danger: new Map(), ...x });
const bothSides = (id) => /** @type {const} */ (['came', 'went']).map((side) => ({ id, side, limit: FIRST }));
function startTrace(row) {
  const ways = waysOf(row.services[0].kind), root = same(ways[0], row.address);
  trace = newTrace({ row, ways, way: ways[0], asset: ways[0].assets[0], root, picked: root, open: bothSides(root) });
  relayDown = false;
  askLists([root]);
  askDanger();
  load(root);
}
async function startLink(link) {
  const mine = trace = newTrace({ link, ways: [link.way], way: link.way, asset: link.way.assets[0], root: START, open: bothSides(START), busy: true });
  view = null;
  render();
  try {
    const tx = await readTx(patient, link.way, link.id);
    Object.assign(mine, { tx, asset: tx.asset, busy: false, picked: (tx.went[0] ?? tx.came[0]).address });
    mine.seen.set(START, { sides: tx });
  } catch (e) { Object.assign(mine, { busy: false, failed: e.message === 'none' ? 'txNone' : 'pastFailed' }); }
  if (mine !== trace) return;
  render();
  if (mine.tx) { askLists(onMap()); askDanger(); }
}
function pick(way, asset) {
  Object.assign(trace, { way, asset: asset ?? way.assets[0], chosen: !!asset, seen: new Map(), open: bothSides(trace.root), picked: trace.root, all: false });
  view = null;
  load(trace.root);
}
const sidesOf = (id) => trace.seen.get(id)?.sides;
const onMap = () => [...buildGraph(trace.root, trace.open, sidesOf).nodes.keys()].filter((id) => id !== START);
// The visitor's own key can stand in for the relay there.
const keyed = (way) => way.kind === 'evm' && !way.relayOnly;
function askLists(addresses) { askFlags(addresses); askScores(addresses); }
async function askScores(addresses) {
  const { way } = trace, chain = amlChain(way), fresh = addresses.filter((a) => [undefined, 'failed'].includes(scores.get(`${chain} ${a}`)));
  if (!chain || !fresh.length) return;
  for (const a of fresh) scores.set(`${chain} ${a}`, 'wait');
  for (let i = 0; i < fresh.length; i += SCORES) {
    const part = fresh.slice(i, i + SCORES), got = await readScores(get, way, part).catch(() => new Map());
    for (const a of part) scores.set(`${chain} ${a}`, got.has(a) ? got.get(a) : 'failed');
    if (trace) render();
  }
}
async function askFlags(addresses) {
  const mine = trace, kind = mine.way.kind, fresh = addresses.filter((a) => !mine.flags.has(a));
  if (!listsOf(kind).length || !fresh.length) return;
  for (const a of fresh) mine.unknown.delete(a);
  // Not too many at once for the service.
  for (let i = 0; i < fresh.length; i += 15) {
    const part = fresh.slice(i, i + 15);
    try { for (const [a, names] of await readFlags(patient, kind, part)) mine.flags.set(a, names); } catch { for (const a of part) mine.unknown.add(a); }
    if (mine !== trace) return;
    render();
  }
}
// Reads the past of an address on the map. True if it is known then.
async function load(id, more = false) {
  const mine = trace, { way, asset } = mine, stale = () => mine !== trace || mine.way !== way || mine.asset !== asset;
  const name = `${way.id} ${asset.symbol} ${id}`, old = mine.seen.get(id) ?? kept.get(name);
  if (old?.busy) return false;
  let now = old;
  if (more || !old?.moves) {
    if (keyed(way) && !apiKey && relayDown) { mine.wantKey ??= () => load(id, more); render(); return false; }
    mine.seen.set(id, { ...old, busy: true, failed: false });
    render();
    try {
      const got = await readPast(patient, way, asset, id, { from: more ? old.next : undefined, key: apiKey });
      const before = more ? old.moves : [], known = new Set(before.map((x) => x.id)), moves = [...before, ...got.moves.filter((x) => !known.has(x.id))];
      if (way.relayOnly) moves.sort((a, b) => b.time - a.time);
      now = { moves, next: got.next, sides: sides(moves) };
      if (stale()) return false;
      kept.set(name, now);
    } catch (e) {
      if (stale()) return false;
      const needKey = e.message === 'key' || (keyed(way) && !apiKey);
      if (needKey && !old?.moves) mine.seen.delete(id); else mine.seen.set(id, { ...old, busy: false, failed: !needKey });
      if (needKey) { keyProblem = apiKey ? 'keyRefused' : ''; apiKey = ''; relayDown = true; mine.wantKey = () => load(id, more); }
      render();
      return false;
    }
  }
  mine.seen.set(id, now);
  // Nothing in this coin: look at the next one, unless the visitor chose it.
  const next = way.assets[way.assets.indexOf(asset) + 1];
  if (id === mine.root && !now.moves.length && !now.next && !mine.chosen && next) { Object.assign(mine, { asset: next, seen: new Map() }); return load(id); }
  render();
  askLists(onMap());
  return true;
}
// + and - beside an address.
async function toggle(id, side) {
  const mine = trace, at = mine.open.find((x) => x.id === id && x.side === side);
  if (at && sidesOf(id)) {
    mine.open = close(mine.root, mine.open, id, side, sidesOf);
    if (!onMap().includes(mine.picked)) mine.picked = mine.root === START ? undefined : mine.root;
    return render(id);
  }
  if (!at) mine.open = [...mine.open, { id, side, limit: FIRST }];
  const { way, asset } = mine;
  if (!mine.seen.get(id)?.sides && !await load(id)) {
    // Without an answer nothing is open, unless it goes on once there is a key.
    if (mine === trace && mine.way === way && mine.asset === asset && !mine.wantKey) { mine.open = mine.open.filter((x) => x.id !== id || x.side !== side); render(id); }
    return;
  }
  if (mine !== trace) return;
  render(id);
  reveal(id, side);
  askLists(onMap());
}
function showMore(x) {
  trace.open = trace.open.map((o) => (o.id === x.id && o.side === x.side ? { ...o, limit: o.limit + FIRST } : o));
  render(x.id);
  askLists(onMap());
}
function choose(id) {
  if (dragged) return;
  const { big } = trace;
  Object.assign(trace, { picked: id, all: false, big: false });
  if (big) view = null;
  render(id);
  if (big) $('details')?.scrollIntoView();
  askDanger();
  if (!trace.seen.get(id)?.moves && (!keyed(trace.way) || apiKey || !relayDown)) load(id);
}
async function askDanger(direct = false) {
  const mine = trace, id = mine.picked, old = mine.danger.get(id);
  if (!knowsGoPlus(mine.way) || old?.busy || old?.dangers) return;
  mine.danger.set(id, { busy: true });
  render();
  mine.danger.set(id, await readDangers(get, mine.way, id, direct).catch(() => ({ failed: true })));
  if (mine === trace) render();
}

// ---------- drawing it ----------
const comma = () => `${LANGS[at(lang)].comma} `;
const COINS = { usdt: 'USDT', usdc: 'USDC' };
const listName = (name) => (name === 'sanctions' ? t('listSanctions') : t('listFrozen', COINS[name]));
const named = (id) => !!trace.flags.get(id)?.length || !!trace.danger.get(id)?.dangers?.length || !!scoreOf(id)?.high;
// Lists that name the picked address, and what they do not say.
function drawRisk(edges) {
  const { way, flags, picked: me } = trace, lists = listsOf(way.kind), danger = trace.danger.get(me);
  const asked = flags.has(me) ? true : trace.unknown.has(me) ? 'failed' : undefined, hits = flags.get(me) ?? [], page = amlChain(way), aml = scoreOf(me), says = typeof aml === 'object' ? aml : undefined;
  const near = new Set(edges.flatMap((x) => (x.from === me ? [x.to] : x.to === me ? [x.from] : [])).filter((a) => a !== me && named(a))).size;
  const frozen = hits.filter((x) => COINS[x]).map((x) => COINS[x]).join(' + ');
  const [bad, title, text] = frozen ? [true, t('flagFrozen'), t('flagFrozenText', frozen)]
    : hits.length ? [true, t('flagListed'), t('flagListedText')]
    : danger?.dangers?.length ? [true, t('flagDanger'), t('flagDangerText')]
    : says?.high ? [true, t('flagHigh'), t('flagHighText')]
    : near ? [false, t('flagNear'), t('flagNearText', num(near))]
    : says?.score >= MEDIUM_SCORE ? [false, t('flagMedium'), t('flagMediumText')]
    : !lists.length && !page ? [false, t('flagNoLists'), t('flagNoListsText')]
    : !lists.length && aml === null ? [false, t('flagNoData'), t('flagNoDataText')]
    : !lists.length ? (says ? [false, t('flagNone'), t('flagNoneText')] : aml === 'failed' ? [false, t('flagUnknown'), t('flagUnknownText')] : [false, t('flagWait'), ''])
    : !asked ? [false, t('flagWait'), '']
    : asked === 'failed' ? [false, t('flagUnknown'), t('flagUnknownText')] : [false, t('flagNone'), t('flagNoneText')];
  const item = (hit, name, answer, note, mark = 'find') => el('li', { className: hit ? 'hit' : '' }, sign(hit ? 'warn' : mark), el('b', {}, name), answer instanceof Node ? answer : el('b', {}, answer), note ? el('p', { className: 'hint' }, note) : null);
  const by = () => link(LINKS.goplus, 'Powered by GoPlus Security');
  return el('div', { className: 'risk' }, el('div', { className: bad ? 'verdict bad' : 'verdict' }, sign(bad || near || says?.score >= MEDIUM_SCORE ? 'warn' : 'find'), el('div', {}, el('h3', {}, title), text ? el('p', {}, text) : null)),
    el('ul', {}, ...lists.map((x) => item(hits.includes(x), listName(x), !asked ? t('wait') : asked === 'failed' ? t('noAnswer') : t(hits.includes(x) ? 'listed' : 'notListed'), t(way.kind === 'evm' ? 'listEthereum' : 'listNow'))),
      knowsGoPlus(way) ? (danger?.dangers ? item(danger.dangers.length, 'GoPlus', t(danger.dangers.length ? 'listed' : 'notListed'), el('span', {}, danger.dangers.length ? `${danger.dangers.map((i) => t('dangers')[i]).join(comma())}. ` : '', danger.sources ? `${t('source')}: ${danger.sources}. ` : '', by()))
        : item(false, 'GoPlus', !danger || danger.busy ? t('wait') : button({ id: 'goplus', className: 'second', onclick: () => askDanger(true) }, t('goplusAsk')), el('span', {}, danger?.failed ? `${t('noAnswer')}. ${t('goplusHint')} ` : '', by()), 'clock')) : null,
      page ? item(says?.high, 'Public AML', aml === 'failed' ? t('noAnswer') : aml === null ? t('amlNone') : !says ? t('wait') : says.score === null ? t('amlNoScore') : t('amlScore', num(says.score)),
        el('span', {}, says?.name ? el('b', { className: 'owner' }, `${t('amlOwner')}: `, el('bdi', {}, says.name), says.kind < 0 ? '' : ` (${t('amlKinds')[says.kind]})`) : null, says?.why.length ? el('span', { className: 'why' }, `${t('amlBecause')} `, ...says.why.map((w) => el('span', {}, t('amlWhy')[w.kind], ...(w.name ? [' (', el('bdi', {}, w.name), ')'] : []), w.hops ? `${comma()}${t('amlSteps', num(w.hops))}` : ''))) : null, `${t('publicAml')} `, way.kind === 'evm' && way.chain !== 1 && amlChain(way) === 'ethereum' ? t('amlEthereum') : ''), 'wallet') : null));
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
    const go = trace.wantKey;
    trace.wantKey = undefined;
    go?.();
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
// Sizes on the map in pixels: a node, the way between two columns, a row. A phone gets a narrower map, so that two columns can be seen.
const [HIGH, ROW, EDGE] = [56, 78, 28];
let [NODE, WAY] = [184, 148];
const roomFor = () => (trace?.big ? innerWidth : $('results').clientWidth) - 40;
let view = null; // null: the start of the map stands in the middle at the next drawing
let boardWidth = 0, dragged = false;
let drawn = new Set(); // addresses that were on the map before, the others fade in
const screenOf = (id) => { const n = $(`at-${id}`), b = $('board'); if (!n || !b) return null; const [r, f] = [n.getBoundingClientRect(), b.getBoundingClientRect()]; return { x: r.left - f.left, y: r.top - f.top }; };
// Where the map stood, and where it has to stand after it was drawn anew.
function hold(anchor) { return view && { ...view, at: screenOf(anchor), left: $('board')?.scrollLeft, top: $('board')?.scrollTop }; }
function settle(anchor, held) {
  const board = $('board');
  boardWidth = board?.clientWidth ?? 0;
  if (!board) return;
  if (held?.at) {
    [board.scrollLeft, board.scrollTop] = [held.left, held.top];
    const now = screenOf(anchor);
    if (now) { board.scrollLeft += now.x - held.at.x; board.scrollTop += now.y - held.at.y; }
  } else {
    board.scrollLeft = (board.scrollWidth - board.clientWidth) / 2;
    const root = $(`at-${trace.root}`);
    if (root) { const [r, f] = [root.getBoundingClientRect(), board.getBoundingClientRect()]; const ahead = f.width < 560 && !trace.wide ? (NODE + WAY) / 2 * (document.dir === 'rtl' ? -1 : 1) : 0; board.scrollLeft += r.left + r.width / 2 + ahead - f.left - f.width / 2; board.scrollTop += r.top + r.height / 2 - f.top - f.height / 2; }
  }
  if (sidesOf(trace.root)) view = {};
}
// Moves the map until what a press on + brought can be seen.
function reveal(id, side) {
  const board = $('board'), node = $(`at-${id}`);
  if (!board || !node || trace.wide) return;
  const [r, f] = [node.getBoundingClientRect(), board.getBoundingClientRect()], way = ((side === 'went') === (document.dir !== 'rtl') ? 1 : -1) * (NODE + WAY);
  const middle = r.left + r.width / 2 - f.left - f.width / 2, goal = middle + way / 2;
  board.scrollBy({ left: goal, top: r.top + r.height / 2 - f.top - f.height / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
}
function drawBoard(graph) {
  const { way, asset, root, picked, open, seen, wide } = trace, room = roomFor(), narrow = room < 560;
  [NODE, WAY] = narrow ? [148, 104] : [184, 148];
  const rows = layout(graph, open), rtl = document.dir === 'rtl' ? -1 : 1;
  const nodes = [...graph.nodes.values()], cols = [...nodes, ...graph.more].map((x) => x.col), heights = [...rows.values()];
  const [left, right] = rtl > 0 ? [Math.min(...cols), Math.max(...cols)] : [-Math.max(...cols), -Math.min(...cols)];
  const width = (right - left) * (NODE + WAY) + NODE + 2 * EDGE + 40, height = (Math.max(...heights) - Math.min(...heights)) * ROW + HIGH + 2 * EDGE + 30;
  const x = (col) => (col * rtl - left) * (NODE + WAY) + EDGE + 20, y = (row) => (row - Math.min(...heights)) * ROW + EDGE + 15;
  const lines = shape('svg'), canvas = el('div', { className: narrow ? 'canvas narrow' : 'canvas' }), labels = [];
  lines.setAttribute('width', width);
  lines.setAttribute('height', height);
  lines.setAttribute('aria-hidden', 'true');
  const size = (n) => Number(units(n, asset.digits)), most = Math.max(...graph.edges.map((e) => size(e.amount)), 0);
  for (const e of graph.edges) {
    const [a, b] = [graph.nodes.get(e.from), graph.nodes.get(e.to)], away = (b.col - a.col) * rtl, back = b.col <= a.col;
    // Ahead: from the front of one to the back of the other. Money that came back runs a little lower, so that both ways can be seen.
    const x1 = x(a.col) + (away > 0 || (!away && rtl > 0) ? NODE : 0), x2 = x(b.col) + (away < 0 || (!away && rtl > 0) ? NODE : 0), low = back ? 15 : -8;
    const y1 = y(rows.get(a.id)) + HIGH / 2 + low, y2 = y(rows.get(b.id)) + HIGH / 2 + low, bend = away ? (x2 - x1) / 2 : 70 * rtl;
    const d = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 + (away ? -bend : bend)} ${y2} ${x2} ${y2}`;
    for (const kind of [named(a.id) || named(b.id) ? 'way bad' : 'way', 'dots']) {
      const p = shape('path');
      p.setAttribute('d', d);
      p.setAttribute('class', kind);
      if (kind !== 'dots') p.setAttribute('stroke-width', 2 + 10 * Math.sqrt(size(e.amount) / most || 0));
      lines.append(p);
    }
    // The amount stands at the end further from the start, where every line has a row of its own.
    const outer = Math.abs(b.col) >= Math.abs(a.col) ? b : a, other = outer === b ? a : b, from = outer === b ? x2 : x1, dir = Math.sign((other.col - outer.col) * rtl) || rtl;
    const label = el('span', { className: 'sum' }, amountOf(e.amount, narrow ? { ...asset, symbol: '' } : asset), e.count > 1 && !narrow ? el('small', {}, t('moveCount', num(e.count))) : null);
    const times = label.querySelector('small');
    if (times) times.dir = document.dir;
    label.style.left = `${from + dir * (WAY / 2 + 6)}px`;
    label.style.top = `${y(rows.get(outer.id)) + HIGH / 2 + low + (back ? 11 : -11)}px`;
    labels.push(label);
  }
  const put = (n, col, row) => { n.style.left = `${x(col)}px`; n.style.top = `${y(row)}px`; n.style.width = `${NODE}px`; return n; };
  const cards = nodes.map((n) => {
    const { id, col } = n, start = id === root, bad = named(id), now = seen.get(id);
    const face = id === START ? el('div', { className: 'face' }, el('b', {}, t('txNode')), code(trace.link.id))
      : button({ className: 'face', id: `face-${id}`, title: id, onclick: () => choose(id) }, code(id), el('small', {}, scoreOf(id)?.name ? el('bdi', {}, scoreOf(id).name) : t(bad ? 'flagged' : start ? 'startHere' : 'details')));
    if (id !== START) face.setAttribute('aria-pressed', id === picked);
    const card = el('div', { className: ['node', start && 'start', bad && 'bad', id === picked && 'picked', !drawn.has(id) && 'new'].filter(Boolean).join(' '), id: `at-${id}` }, face);
    if (id !== START) for (const side of /** @type {const} */ (['came', 'went'])) {
      const isOpen = open.some((o) => o.id === id && o.side === side) && now?.sides, none = now?.sides && !now.sides[side].length;
      const b = button({ className: `step ${side}`, id: `${side}-${id}`, disabled: !!now?.busy || !!none, onclick: () => { if (!dragged) toggle(id, side); } }, el('i', {}, now?.busy ? '…' : none ? '·' : isOpen ? '−' : '+'));
      b.setAttribute('aria-label', `${t(none ? 'sideNone' : isOpen ? 'closeSide' : side === 'came' ? 'cameFrom' : 'wentTo')} ${short(id)}`);
      b.title = t(none ? 'sideNone' : isOpen ? 'closeSide' : side === 'came' ? 'cameFrom' : 'wentTo');
      card.append(b);
    }
    return put(card, col, rows.get(id));
  });
  const more = graph.more.map((m) => put(button({ className: 'rest', id: `rest-${m.side}-${m.id}`, onclick: () => { if (!dragged) showMore(m); } }, t('restCount', num(m.count))), m.col, rows.get(m)));
  drawn = new Set(graph.nodes.keys());
  const scale = wide ? Math.min(1, Math.max(.25, room / width)) : 1;
  canvas.append(lines, ...cards, ...more, ...labels);
  Object.assign(canvas.style, { width: `${width}px`, height: `${height}px`, transform: `scale(${scale})` });
  canvas.dir = 'ltr';
  for (const n of [...canvas.querySelectorAll('.face b, .face small'), ...more]) /** @type {HTMLElement} */ (n).dir = document.dir;
  const space = el('div', { className: 'space' }, canvas), board = el('div', { id: 'board', className: 'board', tabIndex: 0 }, space);
  Object.assign(space.style, { width: `${width * scale}px`, height: `${height * scale}px` });
  board.dir = 'ltr';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t('traceStart'));
  // With a mouse the map is pulled; a finger scrolls it anyway.
  board.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType !== 'mouse' || e.button) return;
    const from = { x: e.clientX, y: e.clientY, left: board.scrollLeft, top: board.scrollTop }, stop = new AbortController();
    addEventListener('pointermove', (m) => {
      if (Math.hypot(m.clientX - from.x, m.clientY - from.y) > 5) dragged = true;
      if (dragged) { const now = $('board'); if (now) [now.scrollLeft, now.scrollTop] = [from.left - m.clientX + from.x, from.top - m.clientY + from.y]; }
    }, { signal: stop.signal });
    addEventListener('pointerup', () => { stop.abort(); setTimeout(() => { dragged = false; }); }, { signal: stop.signal });
  });
  return board;
}
function drawMap() {
  const { way, root, link, big, wide } = trace, first = trace.seen.get(root), wrap = (...inside) => { const n = el('section', { className: big ? 'map big' : 'map', id: 'map' }, ...inside); n.setAttribute('aria-label', t('traceStart')); return n; };
  if (!first?.sides) {
    const failed = link ? trace.failed : first?.failed && 'pastFailed';
    return wrap(el('p', { className: 'state-line' }, t(failed || 'mapWait')), failed && failed !== 'txNone' ? button({ id: 'retry', className: 'light', onclick: () => (link ? startLink(link) : load(root)) }, sign('again'), t('again')) : null);
  }
  const graph = buildGraph(root, trace.open, sidesOf), bar = (id, text, onclick, pressed) => { const b = button({ id, className: 'light', onclick }, text); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); return b; };
  return wrap(el('div', { className: 'bar' }, el('p', {}, t('mapHint')), bar('wide', t(wide ? 'sizeRead' : 'sizeAll'), () => { trace.wide = !wide; view = null; render(); }), bar('big', t(big ? 'smallMap' : 'bigMap'), () => { trace.big = !big; view = null; render(); })),
    el('div', { className: 'ends' }, el('b', {}, t('cameFrom')), el('i'), el('b', {}, t('wentTo'))), drawBoard(graph));
}
// Under the map: what is known about the picked address.
function drawDetails() {
  const { way, asset, picked, seen } = trace;
  if (!picked) return null;
  const now = seen.get(picked), moves = now?.moves, title = el('h2', { className: 'data' }, trace.row && picked === trace.root ? trace.row.address : picked);
  title.dir = 'ltr';
  const all = moves && el('ul', {}, ...moves.slice(0, trace.all ? moves.length : 8).map((x) => el('li', {}, sign('send'), el('div', { className: 'move-text' }, el('span', { className: x.came ? 'in' : 'out' }, `${t(x.came ? 'from' : 'to')} `, ...(x.others.length ? [code(x.others[0][0])] : ['—']), x.others.length > 1 ? ` ${t('others', num(x.others.length - 1))}` : '', x.others.some(([a]) => named(a)) ? el('mark', {}, t('flagged')) : null), el('span', { className: 'hint' }, link(way.tx + encodeURIComponent(x.id), x.time ? new Date(x.time).toLocaleString(LANGS[at(lang)].num, { dateStyle: 'medium', timeStyle: 'short' }) : t('pending')))), amountOf(x.came ? x.amount : -x.amount, asset, true))));
  const service = now?.sides && now.sides.came.length + now.sides.went.length > 60;
  return el('section', { className: 'moves', id: 'details' }, title, drawRisk(buildGraph(trace.root, trace.open, sidesOf).edges), service ? el('p', { className: 'hint' }, t('service')) : null,
    ...(!now ? [] : [el('h2', {}, t('past')), now.busy && !moves ? el('p', { className: 'hint' }, t('wait')) : !moves ? (now.failed ? el('p', { className: 'err' }, t('pastFailed')) : null) : moves.length ? all : el('p', {}, t('pastNone')),
      moves?.length > 8 && !trace.all ? button({ id: 'all', className: 'second', onclick: () => { trace.all = true; render(); } }, t('showAll', num(moves.length))) : null,
      now.next ? button({ id: 'older', className: 'second', disabled: !!now.busy, onclick: () => load(picked, true) }, sign('again'), t(now.busy ? 'wait' : 'older')) : null,
      now.failed && moves ? el('p', { className: 'err' }, t('pastFailed')) : null]),
    el('p', { className: 'hint' }, t('pastHint')), likeBitcoin(way) ? el('p', { className: 'hint' }, t('sharedPay')) : null, trace.unknown.size ? el('p', { className: 'hint' }, t('nearUnknown')) : null,
    keyed(way) ? el('p', { className: 'hint' }, link(LINKS.etherscan, 'Powered by Etherscan.io APIs'), '. ', !apiKey ? null : button({ id: 'forget', className: 'link', onclick: () => { apiKey = ''; keyProblem = ''; kept.clear(); if (trace.link) startLink(trace.link); else pick(way, asset); } }, t('keyForget'))) : null);
}
function drawTrace() {
  const { way, asset, link: from, tx, seen, root } = trace, needsKey = keyed(way) && !apiKey && !!trace.wantKey;
  const head = from ? el('section', { className: 'pick', id: 'trace' }, el('h2', {}, `${t('txTitle', way.name)}${tx ? ` · ${asset.symbol}` : ''}`), el('p', {}, link(way.tx + encodeURIComponent(from.id), t('explorer'))), tx?.time ? el('p', { className: 'hint' }, new Date(tx.time).toLocaleString(LANGS[at(lang)].num, { dateStyle: 'medium', timeStyle: 'short' })) : null)
    : el('section', { className: 'pick', id: 'trace' }, el('h2', {}, t('traceStart')), drawPick());
  return [head, needsKey && !seen.get(root)?.sides ? null : drawMap(), needsKey ? drawKey() : null, drawDetails()].filter(Boolean);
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
    trace?.row === row ? null : button({ className: 'second', disabled: waiting(), onclick: () => { view = null; startTrace(row); $('trace')?.scrollIntoView(); } }, sign('path'), t('traceStart')));
}

// `anchor`: the address on the map that must not move on the screen.
function render(anchor = trace?.picked) {
  drawFrame({ page: 'check', texts: CHECK_TEXT, lang, theme });
  $('addresses-hint').textContent = t('addressesHint', SERVICES.map((s) => s.name).join(`${LANGS[at(lang)].comma} `), num(MAX_ADDRESSES));
  $('addresses-err').textContent = problem && problem !== 'secret' ? t(problem) : '';
  $('secret').textContent = problem === 'secret' ? t('secret') : '';
  $('run').replaceChildren(...(waiting() ? [t('wait')] : [sign('find'), t('run')]));
  $('run').disabled = waiting();
  const focus = document.activeElement?.id, held = hold(anchor);
  $('results').replaceChildren(...(rows ?? []).flatMap((r) => [drawRow(r), ...(trace?.row === r ? drawTrace() : [])]), ...(trace?.link ? drawTrace() : []), ...(many ? [el('p', { className: 'hint' }, t('many', num(MAX_ADDRESSES)))] : []));
  $('after').hidden = (!rows && !trace) || waiting();
  $('open-tool').href = place('find', lang, theme);
  settle(anchor, held);
  if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true }); // drawn anew while it was used
}

function clearSecret() {
  if (!readAddresses($('addresses').value).secret) return false;
  $('addresses').value = '';
  problem = 'secret';
  trace = null;
  rows = null;
  many = false;
  run++;
  render();
  $('secret').scrollIntoView({ block: 'center' });
  return true;
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); start(); });
async function start() {
  if (waiting() || clearSecret()) return;
  const text = $('addresses').value, link = readLink(text), got = readAddresses(text);
  problem = !link && !got.list.length ? 'empty' : !navigator.onLine ? 'offline' : '';
  rows = problem || link ? null : got.list.map((x) => ({ ...x, results: [] }));
  many = !problem && !link && got.many;
  trace = view = null;
  const mine = ++run;
  if (link && !problem) return startLink(link);
  // A single address is followed at once.
  if (rows?.length === 1 && rows[0].services.length) startTrace(rows[0]);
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
}
$('addresses').addEventListener('input', () => {
  if (clearSecret()) return;
  // Old results must not stay next to changed input.
  if (problem || rows || trace) { problem = ''; rows = trace = null; many = false; run++; render(); }
});
new ResizeObserver(() => { if ($('board')?.clientWidth !== boardWidth) render(); }).observe($('results'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && trace?.big) { trace.big = false; render(); } });
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
render();
