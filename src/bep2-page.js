// The online BEP2 page. It talks only to BNB Chain's recovery server and to the visitor's own wallet.
// It never asks for words or keys: the signature comes from the Trust Wallet extension or from the V4Seed tool, used without internet.
import * as b from './bep2.js';
import { BEP2_TEXT, TEXT, VERSION } from './text.js';
import { GROUPS, ICONS, THEME, MENU } from './icons.js';
import { LOGOS } from './logos.js';
import PICTURES from 'pictures'; // put in by build.js
import encodeQR from 'qr';

const SERVER = 'https://mainnet-token-recover-api.bnbchain.org';
const $ = (id) => document.getElementById(id);
const wanted = location.hash.slice(1).split(',');
let lang = wanted.includes('en') ? 'en' : 'fa';
let theme = ['light', 'dark'].find((x) => wanted.includes(x)) ?? ''; // empty: the device decides
const canSign = () => typeof beacon()?.bnbSign === 'function'; // only the Trust Wallet extension on a computer
let way = canSign() ? 'trust' : 'file';
let picked = false; // the visitor chose the way
let step = 1; // of the way that signs without internet
let linked = null; // { from, to, provider } of the connected Trust Wallet
let tokens = null; // { from, list }
let chosen = null; // { from, symbol, amount }
let request = '';
let ready = null; // { signed, data } once approved
let sending = false;
const results = new Map(); // what happened to each signature or lock: { key, args, hash }

const t = (k, ...args) => { const v = (BEP2_TEXT[k] ?? TEXT[k])[lang === 'fa' ? 0 : 1]; return typeof v === 'function' ? v(...args) : v; };
const error = (id, text) => { $(id + '-err').textContent = text; };
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
}
const data = (text) => { const n = el('span', { className: 'data' }, text); n.dir = 'ltr'; return n; };
const button = (text, onclick, className = 'second') => el('button', { type: 'button', className, onclick, disabled: sending }, text);

function code(name, text, qr = true) {
  const note = el('p', { className: 'hint' });
  const image = el('div');
  return el('dl', {}, el('dt', {}, name), el('dd', {}, data(text), el('div', { className: 'acts' },
    button(t('copy'), async () => { try { await navigator.clipboard.writeText(text); note.textContent = t('copied'); } catch { note.textContent = t('copyFail'); } }),
    qr ? button(t('qr'), () => (image.firstChild ? image.replaceChildren() : image.append(draw(text)))) : null), image, note));
}
function draw(text) {
  const squares = encodeQR(text, 'raw', { ecc: 'medium' });
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  for (const [k, v] of [['viewBox', `0 0 ${squares.length} ${squares.length}`], ['class', 'qr'], ['role', 'img'], ['aria-label', 'QR'], ['shape-rendering', 'crispEdges']]) svg.setAttribute(k, v);
  path.setAttribute('d', squares.flatMap((r, y) => r.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join(''));
  svg.append(path);
  return svg;
}

// ---------- the recovery server ----------

async function ask(path, body) {
  const r = await fetch(SERVER + path, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  return r.json();
}
// Everything from the server is checked here and shown as plain text only.
async function readTokens(from) {
  const got = await ask(`/api/recover/list/${from}?limit=1000&offset=0`);
  if (!Array.isArray(got?.data) || got.code) throw new Error('server');
  return got.data.flatMap((x) => {
    const symbol = b.readBep2Symbol(String(x.symbol));
    const amount = b.readBep2Amount(String(x.amount));
    return symbol && amount ? [{ symbol, amount, name: String(x.name ?? '').slice(0, 60), status: Number(x.status), unlock: Number(x.unlock_at) * 1000 || 0, recipient: b.readBscAddress(String(x.recipient_address ?? '')), contract: symbol === 'BNB' ? '0x' + '0'.repeat(40) : b.readBscAddress(String(x.contract_address ?? '')) }] : [];
  });
}
const stateOf = (status) => t('states')[status] ?? t('unknown');

// ---------- the wallet ----------

const wallets = new Map();
addEventListener('eip6963:announceProvider', (e) => { const { info, provider } = e.detail ?? {}; if (info?.uuid && provider?.request) { wallets.set(info.uuid, { name: String(info.name).slice(0, 30), rdns: info.rdns, provider }); if (ready) drawSend(); } });
dispatchEvent(new Event('eip6963:requestProvider'));
const walletList = () => (wallets.size ? [...wallets.values()] : window.ethereum?.request ? [{ name: t('wallet'), provider: window.ethereum }] : []);

// Sends one transaction. `from` null means that any account may pay the fee. Tells the result through `show`.
async function transact(provider, { from, to, data: input, gas }, show) {
  const call = (method, params = []) => provider.request({ method, params });
  let sent = false;
  try {
    const accounts = await call('eth_requestAccounts');
    const account = from ? accounts.find((a) => a.toLowerCase() === from.toLowerCase()) : accounts[0];
    if (!account) return show('wrongAccount', [from]);
    if (Number(await call('eth_chainId')) !== 56) {
      try { await call('wallet_switchEthereumChain', [{ chainId: '0x38' }]); } catch (e) { return show(e?.code === 4001 ? 'rejected' : 'wrongChain'); }
      if (Number(await call('eth_chainId')) !== 56) return show('wrongChain');
    }
    const tx = { from: account, to, data: input, value: '0x0' };
    try { await call('eth_call', [tx, 'latest']); } catch { return show('simulate'); }
    const hash = await call('eth_sendTransaction', [{ ...tx, gas }]);
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) return show('walletError');
    sent = true;
    show('sent', [], hash);
    for (let i = 0; i < 40; i++) {
      await new Promise((done) => setTimeout(done, 3000));
      const receipt = await call('eth_getTransactionReceipt', [hash]).catch(() => null);
      if (receipt) return show(Number(receipt.status) === 1 ? 'done' : 'failed', [], hash);
    }
    show('late', [], hash);
  } catch (e) {
    if (!sent) show(e?.code === 4001 ? 'rejected' : 'walletError');
  }
}
const tell = (box, good) => (key, args = [], hash = '') => { results.set(box, { key: key === 'done' ? good : key, args, hash }); render(); };
async function start(box, wallet, tx, good = 'done') {
  if (sending) return;
  sending = true;
  const show = tell(box, good);
  show('wait');
  await transact(wallet.provider, tx, show);
  sending = false;
  render();
}
function drawResult(box) {
  const x = results.get(box);
  return x ? el('div', { className: 'note' }, el('p', { role: 'status' }, t(x.key, ...x.args)),
    x.hash ? el('p', {}, el('a', { href: `https://bscscan.com/tx/${x.hash}`, target: '_blank', rel: 'noopener noreferrer' }, t('seeTx'))) : null) : null;
}
// Once a transaction went out, its button comes back only if the network reported a failure.
const mayRepeat = (box) => !results.get(box)?.hash || results.get(box).key === 'failed';

// ---------- the approval ----------

// A problem to show to the visitor: the name of a text and its arguments.
class Problem extends Error { constructor(key, ...args) { super(key); this.key = key; this.args = args; } }

// The server's approval for a checked signature, as transaction data.
async function approve(signed) {
  // A token that was never linked would be marked as recovered without paying anything, so its state comes first.
  const now = (await readTokens(signed.from)).find((x) => x.symbol === signed.symbol);
  if (now?.status !== 2) throw new Problem('notPending', stateOf(now?.status));
  if (now.amount !== signed.amount) throw new Problem('otherAmount');
  const got = await ask('/approve', { token_symbol: signed.symbol, owner_pub_key: signed.publicKey, owner_signature: signed.signature, claim_address: signed.to });
  if (!got?.data) throw new Problem('refused', String(got?.error ?? got?.code ?? '').slice(0, 200));
  const approval = b.readApproval(signed, got.data);
  if (!approval) throw new Problem('badProof');
  return b.recoverData(signed, approval);
}
const problem = (e) => (e instanceof Problem ? [e.key, e.args] : ['net', []]);

// ---------- Trust Wallet, which can sign for a bnb1 address ----------

function beacon() { return window.TrustBinanceChain ?? window.BinanceChain; }
const rejected = (e) => Number(e?.code) === 4001;
// Any bnb1 address in the answer of requestAccounts(), whose shape differs between versions.
const bnbIn = (accounts) => [accounts].flat().flatMap((a) => [a, ...[a?.addresses ?? []].flat().map((x) => x?.address ?? x)]).find((x) => typeof x === 'string' && b.readBnbAddress(x))?.toLowerCase();

async function connect() {
  const chain = beacon();
  if (typeof chain?.bnbSign !== 'function') throw new Problem('noTrust');
  const evm = [...wallets.values()].find((w) => w.rdns === 'com.trustwallet.app')?.provider ?? (window.trustwallet?.request ? window.trustwallet : walletList()[0]?.provider);
  if (!evm) throw new Problem('noTrust');
  try {
    const from = bnbIn(await (chain.requestAccounts ? chain.requestAccounts() : chain.request({ method: 'eth_requestAccounts' })));
    const to = b.readBscAddress(String((await evm.request({ method: 'eth_requestAccounts' }))?.[0] ?? ''));
    if (!to) throw new Problem('noTrust');
    return { from, to, provider: evm };
  } catch (e) {
    throw e instanceof Problem ? e : new Problem(rejected(e) ? 'rejected' : 'connectError');
  }
}

// Sign, check, approve and send, from one press of a button.
async function moveWithTrust(box, x) {
  if (sending) return;
  sending = true;
  const show = tell(box, 'done');
  const { from, to, provider } = linked;
  try {
    show('waitSign');
    let raw;
    try { raw = await beacon().bnbSign(from, b.bep2Message(x.symbol, x.amount, to)); } catch (e) { throw new Problem(rejected(e) ? 'rejected' : 'signError'); }
    const hex = (h) => '0x' + String(h ?? '').replace(/^0x/i, '').toLowerCase();
    const signed = b.readSigned(b.writeSigned({ from, symbol: x.symbol, amount: x.amount, to, publicKey: hex(raw?.publicKey), signature: hex(raw?.signature) }));
    if (!signed) throw new Problem('signWrong');
    show('waitApprove');
    const input = await approve(signed);
    show('waitSend');
    await transact(provider, { from: to, to: b.RECOVER_PORTAL, data: input, gas: '0xf4240' }, show);
  } catch (e) { show(...problem(e)); }
  sending = false;
  render();
}

// ---------- drawing ----------

const tool = (job) => `v4seed.html#${[job, lang === 'en' && 'en', theme].filter(Boolean).join()}`;
const line = (d) => { const ns = 'http://www.w3.org/2000/svg'; const s = document.createElementNS(ns, 'svg'); const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p); for (const [k, v] of [['viewBox', '0 0 32 32'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v); return s; };
const out = (href, text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
const bnb = () => { const s = document.importNode(new DOMParser().parseFromString(PICTURES[LOGOS['BSC Binance Smart Chain']], 'image/svg+xml').documentElement, true); s.setAttribute('aria-hidden', 'true'); return el('span', { className: 'coin' }, s); };

// The same frame as the tool, so that both pages read as one.
function drawFrame() {
  if (theme) document.documentElement.dataset.theme = theme;
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  for (const n of document.querySelectorAll('.theme')) n.replaceChildren(line(THEME), el('span', {}, t(dark ? 'toLight' : 'toDark')));
  $('pill').textContent = t('pillOnline');
  $('menu').replaceChildren(line(MENU), t('menu'));
  $('menu-title').textContent = t('menu');
  $('menu-close').textContent = t('close');
  const item = (job, d, name) => { const a = el('a', { href: job === 'bep2' ? '#' : tool(job) }, line(d), name); if (job === 'bep2') { a.setAttribute('aria-current', 'page'); a.onclick = (e) => { e.preventDefault(); $('menu-box').close(); }; } return el('li', {}, a); };
  for (const id of ['nav', 'menu-list']) {
    $(id).setAttribute('aria-label', t('menu'));
    $(id).replaceChildren(el('ul', {}, item('home', 'M4 15 16 5l12 10M8 12v15h16V12', t('allJobs'))), ...GROUPS.flatMap(([g, jobs]) => [el('h2', {}, t(g)), el('ul', {}, ...jobs.map((j) => item(j, ICONS[j], t(j))))]));
  }
  $('foot').replaceChildren(el('p', { className: 'ask' }, t('neverAsk')), el('ul', {}, ...[`${t('version')} ${Number(VERSION).toLocaleString(lang)}`, el('a', { href: tool('trust') }, t('trust')), el('a', { href: 'licenses.txt' }, t('licenses')),
    out('https://t.me/Dahraf_m', t('telegram')), out('https://github.com/dahraf/V4Seed/issues', t('problem')), out('https://github.com/dahraf/V4Seed', t('source1'))].map((x) => el('li', {}, x))), el('p', {}, t('footer')));
}

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title = `${t('title')} | V4Seed`;
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  for (const n of document.querySelectorAll('[data-list]')) n.replaceChildren(...t(n.dataset.list).map((x) => el('li', {}, x)));
  drawFrame();
  $('lang').textContent = t('other');
  $('lang').lang = lang === 'fa' ? 'en' : 'fa';
  $('brand').href = lang === 'fa' ? './' : 'en.html';
  $('brand').setAttribute('aria-label', `V4Seed, ${t('home')}`);
  for (const n of document.querySelectorAll('[name=way]')) { n.checked = n.value === way; n.disabled = sending; }
  $('trust').hidden = way !== 'trust';
  $('ext').textContent = canSign() ? t('found') : way === 'file' && matchMedia('(min-width:60rem) and (hover:hover)').matches ? t('notFound') : '';
  $('route').hidden = way !== 'file';
  $('route').replaceChildren(...t('route').map(([net, name, text], i) => { const n = el('li', { className: step === i + 1 ? 'now' : '' }, el('small', {}, net), el('b', {}, `${(i + 1).toLocaleString(lang)}. ${name}`), el('span', {}, text)); if (step === i + 1) n.setAttribute('aria-current', 'step'); return n; }));
  for (const n of [1, 2, 3]) $('step' + n).hidden = way !== 'file' || step !== n;
  $('tokens').hidden = way === 'file' && step !== 1;
  $('connect').textContent = t(linked ? 'reconnect' : 'connect');
  $('connect').className = linked ? 'second' : 'main';
  $('connect').disabled = sending;
  $('form-old').hidden = !linked || !!linked.from;
  $('account').replaceChildren(...(linked?.from ? [el('dl', {}, el('dt', {}, t('from')), el('dd', {}, data(linked.from)), el('dt', {}, t('toLinked')), el('dd', {}, data(linked.to)))] : []));
  drawTokens();
  $('chosen').replaceChildren(...(chosen ? [data(`${b.showBep2Amount(chosen.amount)} ${chosen.symbol}`)] : []));
  $('after').hidden = !request;
  $('open-tool').href = tool('bep2');
  $('make').hidden = !!request;
  $('request').replaceChildren(...(request ? [code(t('request'), request)] : []));
  drawSend();
}

function drawTokens() {
  if (!tokens) return $('tokens').replaceChildren();
  if (!tokens.list.length) return $('tokens').replaceChildren(el('p', { className: 'note' }, t('empty')));
  $('tokens').replaceChildren(el('ul', { className: 'tokens' }, ...tokens.list.map((x) => {
    const trust = way === 'trust' && linked?.from === tokens.from;
    const over = [4, 5].includes(x.status) && x.unlock && x.unlock < Date.now() && x.recipient && x.contract;
    const box = `${tokens.from} ${x.symbol} ${x.unlock}`;
    return el('li', {}, el('div', { className: 'name' }, x.symbol === 'BNB' ? bnb() : null, el('b', {}, data(`${b.showBep2Amount(x.amount)} ${x.symbol}`))), el('span', { className: 'hint' }, x.name), el('p', {}, stateOf(x.status)),
      x.unlock && [4, 5].includes(x.status) ? el('p', { className: 'hint' }, t('unlock', new Date(x.unlock).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-GB'))) : null,
      x.status === 2 && mayRepeat(box) ? button(t('pick'), () => {
        if (trust) return moveWithTrust(box, x);
        chosen = { from: tokens.from, symbol: x.symbol, amount: x.amount };
        request = '';
        toStep(2);
      }) : null,
      over ? el('p', { className: 'hint' }, t('claimHint')) : null,
      over && mayRepeat(box) ? el('div', { className: 'acts' }, ...(walletList().length ? walletList().map((w) => button(`${t('claim')}: ${w.name}`, () => start(box, w, { from: null, to: b.TOKEN_HUB, data: b.withdrawData(x.contract, x.recipient), gas: '0x493e0' }, 'paid'))) : [el('p', { className: 'hint' }, t('noWalletClaim'))])) : null,
      drawResult(box));
  })));
}

function drawSend() {
  $('send').hidden = !ready;
  if (!ready) return $('send').replaceChildren();
  const { signed } = ready;
  const found = walletList();
  $('send').replaceChildren(...[el('h3', {}, t('s4')), el('p', {}, t('sendText', b.showBep2Amount(signed.amount), signed.symbol, signed.to)),
    mayRepeat(signed.signature) && !found.length ? el('div', { className: 'note' }, el('p', {}, t('noWallet')), button(t('again'), render)) : null,
    ...(mayRepeat(signed.signature) ? found.map((w) => button(t('send', w.name), () => start(signed.signature, w, { from: signed.to, to: b.RECOVER_PORTAL, data: ready.data, gas: '0xf4240' }), 'main')) : []),
    drawResult(signed.signature),
    el('details', {}, el('summary', {}, t('raw')), code(t('contract'), b.RECOVER_PORTAL, false), code(t('data'), ready.data, false))].filter(Boolean));
}

// ---------- the steps ----------

async function busy(form, work) {
  const act = form.querySelector('.main');
  if (act.disabled) return;
  act.disabled = true;
  act.textContent = t('wait');
  try { await work(); } finally { act.disabled = false; act.textContent = t(act.dataset.t); }
}

function toStep(n) {
  step = n;
  for (const id of ['from', 'to', 'answer']) error(id, '');
  render();
  $('step' + n).scrollIntoView({ block: 'start' });
  if (n > 1) $(n === 2 ? 'to' : 'answer').focus({ preventScroll: true });
}

async function load(id, from) {
  tokens = null;
  error(id, '');
  if (!b.readBnbAddress(from)) error(id, t('fromErr'));
  else try { tokens = { from, list: await readTokens(from) }; } catch { error(id, t('net')); }
  render();
}
$('form-look').addEventListener('submit', (e) => { e.preventDefault(); busy(e.target, () => load('from', $('from').value.trim().toLowerCase())); });

$('connect').addEventListener('click', async () => {
  if (sending) return;
  $('connect').disabled = true;
  $('connect').textContent = t('wait');
  error('connect', '');
  linked = tokens = null;
  try {
    linked = await connect();
    if (linked.from) await load('connect', linked.from);
  } catch (e) { const [key, args] = problem(e); error('connect', t(key, ...args)); }
  render();
});
// For versions of the extension that do not name the old address. A wrong one is noticed when the signature is checked.
$('form-old').addEventListener('submit', (e) => { e.preventDefault(); busy(e.target, async () => {
  const from = $('old').value.trim().toLowerCase();
  await load('old', from);
  if (tokens) { linked.from = from; render(); }
}); });

for (const n of document.querySelectorAll('[name=way]')) n.addEventListener('change', () => { way = n.value; picked = true; step = 1; tokens = null; linked = null; error('connect', ''); render(); });
for (const n of document.querySelectorAll('.back')) n.addEventListener('click', () => { if (!sending) toStep(step === 3 && request ? 2 : 1); });
$('have').addEventListener('click', () => toStep(3));
$('next').addEventListener('click', () => toStep(3));

$('form-request').addEventListener('submit', (e) => {
  e.preventDefault();
  const to = b.readBscAddress($('to').value);
  error('to', to ? '' : t('toErr'));
  request = to ? b.writeRequest({ ...chosen, to }) : '';
  render();
  if (request) $('request').scrollIntoView({ block: 'start' });
});

$('form-approve').addEventListener('submit', (e) => { e.preventDefault(); if (sending) return; busy(e.target, async () => {
  ready = null;
  error('answer', '');
  render();
  const signed = b.readSigned($('answer').value);
  if (!signed) return error('answer', t('answerErr'));
  try { ready = { signed, data: await approve(signed) }; } catch (e) { const [key, args] = problem(e); return error('answer', t(key, ...args)); }
  render();
  $('send').scrollIntoView({ block: 'start' });
  $('send').focus({ preventScroll: true });
}); });

for (const id of ['from', 'to', 'answer', 'old']) $(id).addEventListener('input', () => {
  const bad = b.looksSecret($(id).value);
  if (bad) $(id).value = '';
  $('secret').textContent = bad ? t('secret') : '';
  if (bad) $('secret').scrollIntoView({ block: 'center' });
  error(id, '');
  // Old results must not stay next to changed input.
  if (id === 'to' && request) { request = ''; render(); }
  if (id === 'answer' && ready && !sending) { ready = null; render(); }
});
$('lang').addEventListener('click', () => { lang = lang === 'fa' ? 'en' : 'fa'; $('secret').textContent = ''; for (const id of ['from', 'to', 'answer', 'old', 'connect']) error(id, ''); render(); });
render();
for (const n of document.querySelectorAll('.theme')) n.addEventListener('click', () => { theme = (theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark'; render(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', render);
$('menu').addEventListener('click', () => $('menu-box').showModal());
$('menu-close').addEventListener('click', () => $('menu-box').close());
// The extension can come after the page. The way changes only as long as nothing was chosen or typed.
const look = () => { if (canSign() && !picked && step === 1 && !tokens && !$('from').value) way = 'trust'; if (!sending) render(); };
addEventListener('trustwallet#initialized', look);
setTimeout(look, 1200);
