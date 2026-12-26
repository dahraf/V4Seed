// Recognizing an address and finding the path that leads to it.
import { base58, bech32, bech32m, createBase58check } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { NETWORKS } from './networks.js';
import { crc32 } from './other-words.js';
import { readOwnAddress } from './chains.js';
import { kindFits, kindTemplate } from './wallets.js';
import { ALPHABETS, ckbAddress, decredAddress, fillPath, isCashAddress, formsOf, isEd25519, needsSeed, needsWords, pathTemplate, readStacks, rowAt, toChecksumAddress, withMaster } from './engine.js';

const check58 = createBase58check(sha256);
const EVM = ['eth', 'rsk30', 'rsk31'];

// A checksummed 0x address, or null. Accepts all-lower, all-upper, EIP-55 and Rootstock spelling.
function readHex(text: string) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(text)) return null;
  const body = text.slice(2);
  const sum = toChecksumAddress(body);
  const mixed = body !== body.toLowerCase() && body !== body.toUpperCase();
  return mixed && ![sum, toChecksumAddress(body, 30), toChecksumAddress(body, 31)].includes(text) ? null : sum;
}

const attempt = <T>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };

// Networks and forms an address can belong to: [{ net, form, address }], address as rowAt writes it. Empty: not valid.
export function recognize(text: string): Target[] {
  const s = text.trim();
  const found: Target[] = [];
  const add = (test: (net: Network) => unknown, form?: string | null, address = s) => { for (const net of NETWORKS) if (test(net)) found.push({ net, form: form ?? formsOf(net)[0], address }); };

  const own = readOwnAddress(s);
  if (own.length) return own.flatMap((x) => NETWORKS.filter((n) => n.type === x.type && (x.prefix === undefined || Number(n.args[0]) === x.prefix)).map((net) => ({ net, form: x.form, address: x.address })));

  const hex = readHex(s);
  if (hex) {
    for (const net of NETWORKS) if (EVM.includes(net.type)) found.push({ net, form: 'legacy', address: net.type === 'eth' ? hex : toChecksumAddress(hex.slice(2), Number(net.type.slice(3))) });
    return found;
  }
  if (/^0x[0-9a-f]{64}$/i.test(s)) { add((n) => n.type === 'apt' || n.type === 'sui' || (n.type === 'aion' && /^0xa0/i.test(s)), null, s.toLowerCase()); return found; }
  if (/^[0-9a-f]{64}$/i.test(s)) {
    const raw = hexToBytes(s.toLowerCase());
    add((n) => n.type === 'near' || (n.type === 'icp' && crc32(raw.slice(4)) === new DataView(raw.buffer).getUint32(0)), null, s.toLowerCase()); return found; }
  if (/^ronin:/i.test(s)) { const sum = readHex('0x' + s.slice(6)); if (sum) add((n) => n.type === 'ron', null, 'ronin:' + sum.slice(2)); return found; }
  if (/^NQ\d\d/i.test(s)) {
    const plain = s.replace(/\s/g, '').toUpperCase();
    const digits = [...plain.slice(4), ...plain.slice(0, 4)].map((c) => (/\d/.test(c) ? c : c.charCodeAt(0) - 55)).join('');
    if (/^NQ\d\d[0-9A-HJ-NP-VXY]{32}$/.test(plain) && BigInt(digits) % 97n === 1n) add((n) => n.type === 'nim', null, plain.match(/.{4}/g)!.join(' '));
    return found;
  }
  if (/^ak_/.test(s)) { if (attempt(() => check58.decode(s.slice(3)).length === 32)) add((n) => n.type === 'ae'); return found; }
  if (/^NULSd/.test(s)) { const raw = attempt(() => base58.decode(s.slice(5))); if (raw?.length === 24 && raw.reduce((a, b) => a ^ b, 0) === 0) add((n) => n.type === 'nuls'); return found; }
  if (/^ckb1/i.test(s)) {
    const low = s.toLowerCase();
    const full = attempt(() => bech32m.fromWords(bech32m.decode(low, false).words));
    const short = attempt(() => bech32.fromWords(bech32.decode(low, false).words));
    const hash = full?.length === 54 ? full.slice(34) : short?.length === 22 && short[0] === 1 && short[1] === 0 ? short.slice(2) : null;
    if (hash && (short || ckbAddress(hash) === low)) add((n) => n.type === 'ckb', null, ckbAddress(hash));
    return found;
  }
  if (/^hx[0-9a-f]{40}$/i.test(s)) { add((n) => n.type === 'icx', null, s.toLowerCase()); return found; }
  if (/^G[A-Z2-7]{55}$/.test(s)) { add((n) => n.type === 'xlm'); return found; }
  if (/^(nano|xrb)_[13][1-9a-z]{59}$/i.test(s)) { add((n) => n.type === 'nano', null, s.toLowerCase().replace(/^xrb/, 'nano')); return found; }
  if (/^ZBC(_[A-Z2-7]{8}){7}$/.test(s)) { add((n) => n.type === 'zbc'); return found; }
  if (/^f1[a-z2-7]{39}$/i.test(s)) { add((n) => n.type === 'fil', null, s.toLowerCase()); return found; }
  if (/^((bitcoincash|simpleledger|ecash):)?[qp][02-9ac-hj-np-z]{41}$/i.test(s)) {
    const body = s.toLowerCase().split(':').at(-1)!;
    // The checksum depends on the network, so it also tells them apart when the first part is missing.
    for (const [type, prefix] of [['bch', 'bitcoincash'], ['slp', 'simpleledger'], ['xec', 'ecash']])
      if ((!s.includes(':') || s.toLowerCase().startsWith(prefix)) && isCashAddress(type, body)) add((n) => n.type === type, 'cashaddr', `${prefix}:${body}`);
    return found;
  }
  if (/^kaspa:q[02-9ac-hj-np-z]{60}$/i.test(s)) { const low = s.toLowerCase(); if (isCashAddress('kas', low.slice(6))) add((n) => n.type === 'kas', null, low); return found; }
  if (readStacks(s.toUpperCase())) { add((n) => n.type === 'stx', null, s.toUpperCase()); return found; }
  if (/^XWC/.test(s) && attempt(() => base58.decode(s.slice(3)).length === 25)) add((n) => n.type === 'xwc');

  const low = s.toLowerCase();
  const b32 = (s === low || s === s.toUpperCase()) && (attempt(() => bech32.decode(low, 120)) ?? attempt(() => bech32m.decode(low, 120)));
  if (b32) {
    for (const net of NETWORKS) {
      if (net.hrp === b32.prefix || (net.type === 'hns' && b32.prefix === 'hs')) {
        const size = attempt(() => bech32.fromWords(b32.words.slice(1)).length);
        const form = b32.words[0] === 1 ? 'taproot' : size === 32 ? 'script' : net.type === 'hns' ? 'legacy' : 'segwit';
        if (formsOf(net).includes(form)) found.push({ net, form, address: low });
      } else if (['cosmos', 'ethbech'].includes(net.type) && net.args[0] === b32.prefix) found.push({ net, form: 'legacy', address: low });
      else if (({ zil: 'zil', egld: 'erd', oasis: 'oasis', pac: 'pc' } as Record<string, string>)[net.type] === b32.prefix) found.push({ net, form: 'legacy', address: low });
    }
    // Harmony writes the same address as one1... and 0x...
    if (b32.prefix === 'one') {
      const raw = attempt(() => bech32.fromWords(b32.words));
      if (raw?.length === 20) add((n) => n.id === 'ONE Harmony', null, toChecksumAddress(bytesToHex(raw)));
    }
    return found;
  }

  const raw = attempt(() => base58.decode(s));
  if (!raw) return found;
  if (raw.length === 32) add((n) => n.type === 'sol');
  const payload = attempt(() => check58.decode(s));
  for (const net of NETWORKS) {
    if (net.type !== 'btc' && net.type in ALPHABETS) {
      const plain = attempt(() => check58.decode([...s].map((c) => ALPHABETS.btc[ALPHABETS[net.type].indexOf(c)]).join('')));
      if (plain?.length === 21 && plain[0] === 0) found.push({ net, form: 'legacy', address: s });
      continue;
    }
    if (net.type === 'dcr') { if (raw.length === 26 && decredAddress(raw.slice(2, 22)) === s) found.push({ net, form: 'legacy', address: s }); continue; }
    // Groestlcoin and Nebulas use other checksums, so there only the prefix is compared.
    const body = net.type === 'grs' ? raw.slice(0, -4) : payload;
    const v = body && body.slice(0, -20).reduce((a, b) => a * 256 + b, 0);
    if (net.type === 'nas' && raw.length === 26 && raw[0] === 0x19 && raw[1] === 0x57) found.push({ net, form: 'legacy', address: s });
    if (!body || body.length < 21 || body.length > 23) continue;
    const fits = ({ tron: 0x41, crw: 0x017507, ela: 0x21, neo: 0x17, xtz: 0x06a19f } as Record<string, number | undefined>)[net.type];
    if (fits !== undefined) { if (fits === v) found.push({ net, form: 'legacy', address: s }); continue; }
    if (!net.v) continue;
    if (net.type === 'bch' && v === 28) found.push({ net, form: 'bitpay', address: s });
    if (v === net.v[0]) found.push({ net, form: 'legacy', address: s });
    if (net.hrp && v === (net.wrapped ?? net.v[1])) found.push({ net, form: 'wrapped', address: s });
    if (net.Z && v === net.v[1]) found.push({ net, form: 'wrappedScript', address: s });
  }
  return found;
}

// Where wallets put addresses, most likely first. master: another way from the words to the first key.
export interface WalletPath { path: string; wallet: string; master?: string }
export interface Preset { id: string; kind: string; template: string; master?: string }
// The source of each path, with commit, is in docs/wallet-paths.md.
// ed25519 networks have no single agreed path. The first one of each list is the usual one: [template, wallet, way to the first key].
const ED_PATHS: Record<string, [template: string, wallet?: string, master?: string][]> = {
  sol: [["m/44'/501'/I'/0'"], ["m/44'/501'/I'"], ["m/44'/501'/0'/I'"], ["m/44'/501'/I'/0/0", 'exodus'], ["m/501'/I'/0/0", 'sollet'], ["m/501'/I'/0'/0'"]],
  near: [["m/44'/397'/I'"], ["m/44'/397'/0'/0'/I'", 'ledgerLive']],
  apt: [["m/44'/637'/I'/0'/0'"], ["m/44'/637'/0'/0'/I'"]],
  sui: [["m/44'/784'/I'/0'/0'"], ["m/44'/784'/0'/0'/I'"]],
  algo: [["m/44'/283'/0'/0'/I'"], ["m/44'/283'/I'/0/0", 'ledger', 'ledger']],
  ton: [["m/44'/607'/I'"], ["m/44'/607'/0'/0'/I'/0'", 'ledgerLive']],
  hbar: [["m/44'/3030'/0'/0'/I'"], ["m/44'/3030'/0'/I'", 'trust']],
  xtz: [["m/44'/1729'/I'/0'"], ["m/44'/1729'/I'"], ["m/44'/1729'/0'/I'"], ["m/44'/1729'/I'/0'/0'"], ["m/44'/1729'/0'/0'/I'"]],
};
// Networks whose addresses look like Ethereum's share one key, so funds may sit under the coin number of another one.
const EVM_COINS = [...new Set(NETWORKS.filter((n) => EVM.includes(n.type)).map((n) => n.coin)), 52752, 3030]; // 52752: Celo, 3030: the second key of Hedera wallets
// Accounts Samourai Wallet kept apart: bad bank, before and after mixing, Ricochet.
const SAMOURAI = [2147483644, 2147483645, 2147483646, 2147483647];

// The derivation paths a table can use: { id, kind, template } with A, C and I left open as in pathTemplate().
export function pathPresets(net: Network, form: string): Preset[] {
  const list: Preset[] = [{ id: 'standard', kind: 'standard', template: pathTemplate(net, form) }];
  const put = (kind: string, template: string, id = kind, master = '') => { if (master || !list.some((x) => x.template === template)) list.push({ id, kind, template, ...(master && { master }) }); };
  if (net.type === 'xmr') return list;
  if (net.type === 'ada') for (const master of ['ledger', 'trezor']) put(master, pathTemplate(net, form), master, master);
  else if (net.type === 'dot') {
    put('trust', `m/44'/${net.coin}'/0'/0'/I'`);
    put('ledger', `m/44'/${net.coin}'/A'/0'/I'`, 'ledger', 'ledger');
    if (net.coin !== 354) put('ledgerNew', "m/44'/354'/A'/0'/I'", 'ledgerNew', 'ledger');
  } else if (isEd25519(net)) (ED_PATHS[net.type] ?? []).forEach(([t, wallet = 'other', master], i) => put(wallet, t, wallet === 'other' ? 'other' + i : wallet, master));
  else if (!needsSeed(net)) {
    if (!net.v) put('ledgerLive', `m/44'/${net.coin}'/I'/0/0`);
    put('coinomi', `m/44'/${net.coin}'/A'/I`);
    if (net.v) {
      put('core', "m/0'/C'/I");
      put('multibit', "m/0'/C/I");
    }
    put('plain', 'm/C/I');
    if (net.coin === 61) put('ledgerEtc', "m/44'/60'/160720'/0'/I");
    if (net.id === 'BTC Bitcoin') put('samourai', "m/84'/0'/2147483646'/C/I");
  }
  return [...list, { id: 'custom', kind: 'custom', template: '' }];
}

export function likelyPaths(net: Network, form: string, deep = false): WalletPath[] {
  const out: WalletPath[] = [];
  const put = (path: string, wallet: string, master?: string) => out.push({ path, wallet, ...(master && { master }) });
  const many = deep ? 100 : 20;
  const accounts = deep ? 20 : 10;
  const main = pathTemplate(net, form);
  if (net.type === 'xmr') return out; // only Monero's own words
  if (isEd25519(net)) {
    const templates = (ED_PATHS[net.type] ?? [[main]] as [string, string?, string?][]).map(([t, wallet = 'other', master], i): [string, string, string?] => [t, i ? wallet : 'standard', master]);
    for (const [t, wallet, master] of templates) put(fillPath(t, 0, 0, 0), wallet, master);
    if (net.type === 'sol') { put('m', 'solanaCli'); put("m/44'/501'", 'solanaCli'); }
    for (const [t, wallet, master] of templates) for (let i = 1; i < many; i++) put(fillPath(t, 0, 0, i), wallet, master);
    return out;
  }
  const standard = (t: string) => {
    put(fillPath(t, 0, 0, 0), 'standard');
    for (let i = 1; i < many; i++) put(fillPath(t, 0, 0, i), 'standard');
    for (let a = 1; a < accounts; a++) for (let i = 0; i < (deep ? 5 : 1); i++) put(fillPath(t, a, 0, i), 'standard');
  };
  standard(main);
  if (needsWords(net)) {
    if (main.includes('C')) for (let i = 0; i < many; i++) put(fillPath(main, 0, 1, i), 'change');
    for (const p of pathPresets(net, form)) if (p.template && p.id !== 'standard') for (const x of presetPaths(net, form, p.id, deep)) put(x.path, x.wallet, x.master);
  }
  if (needsSeed(net)) return out;
  if (EVM.includes(net.type) || net.type === 'ethbech') {
    const old = deep ? 100 : 10;
    for (let i = 0; i < old; i++) put(`m/44'/${net.coin}'/0'/${i}`, 'ledgerOld');
    if (net.coin !== 60) {
      standard("m/44'/60'/A'/C/I");
      for (let i = 0; i < old; i++) put(`m/44'/60'/0'/${i}`, 'ledgerOld');
    }
    if (EVM.includes(net.type)) {
      for (let i = 0; i < old; i++) put(`m/44'/60'/160720'/0'/${i}`, 'ledgerEtc');
      for (let i = 0; i < (deep ? 20 : 3); i++) for (const coin of EVM_COINS) put(`m/44'/${coin}'/0'/0/${i}`, 'otherCoin');
      for (let i = 0; i < (deep ? 20 : 3); i++) { put(`m/44'/1'/0'/0/${i}`, 'testnet'); put(`m/0'/0'/0'/${i}`, 'singularDtv'); }
    }
  } else {
    for (let i = 0; i < many; i++) put(fillPath(main, 0, 1, i), 'change');
    if (net.v && net.type !== 'crw') {
      for (const purpose of [44, 49, 84, 86]) standard(`m/${purpose}'/${net.coin}'/A'/C/I`);
      for (const purpose of [44, 49, 84, 86]) for (let i = 0; i < (deep ? 20 : 5); i++) put(`m/${purpose}'/${net.coin}'/0'/1/${i}`, 'change');
      if (net.coin) for (const purpose of [44, 49, 84]) for (const c of [0, 1]) for (let i = 0; i < (deep ? 20 : 5); i++) put(`m/${purpose}'/0'/0'/${c}/${i}`, 'bitcoinPath');
      for (let i = 0; i < many; i++) {
        put(`m/0'/0/${i}`, 'multibit');
        put(`m/0'/0'/${i}'`, 'core');
        put(`m/0/${i}`, 'plain');
        put(`m/44'/${net.coin}'/0'/${i}`, 'coinomi');
      }
      for (let i = 0; i < many; i++) {
        put(`m/0'/1/${i}`, 'multibit');
        put(`m/0'/1'/${i}'`, 'core');
        put(`m/1/${i}`, 'plain');
      }
      for (let a = 1; a < (deep ? 5 : 3); a++) for (const c of [0, 1]) for (let i = 0; i < 5; i++) put(`m/${a}'/${c}/${i}`, 'multibit');
      if (net.id === 'BTC Bitcoin') for (const purpose of [84, 49, 44]) for (const a of purpose === 84 ? SAMOURAI : SAMOURAI.slice(3)) for (const c of [0, 1]) for (let i = 0; i < (deep ? 50 : 10); i++) put(`m/${purpose}'/0'/${a}'/${c}/${i}`, 'samourai');
    }
    if (net.type === 'cosmos' && net.coin !== 118) standard("m/44'/118'/A'/C/I");
    if (net.type === 'fil') for (let i = 0; i < many; i++) put(`m/44'/1'/0'/0/${i}`, 'glif');
    if (net.type === 'icx') for (let i = 0; i < many; i++) put(`m/44'/4801368'/0'/0'/${i}'`, 'ledgerLive');
  }
  const seen = new Set();
  return out.filter(({ path }) => !seen.has(path) && seen.add(path));
}

// Paths of one chosen preset, most likely first. Empty when the network does not have it.
export function presetPaths(net: Network, form: string, id: string, deep = false): WalletPath[] {
  const preset = pathPresets(net, form).find((p) => p.id === id && p.template);
  if (!preset) return [];
  const { template, kind, master } = preset;
  const out: WalletPath[] = [];
  // Old Bitcoin Core hardens the last step.
  const put = (a: number, c: number, i: number) => { const path = fillPath(template, a, c, i); out.push({ path, wallet: kind, ...(master && { master }) }); if (kind === 'core') out.push({ path: path + "'", wallet: kind }); };
  const many = deep ? 100 : 20;
  for (let i = 0; i < many; i++) put(0, 0, i);
  if (template.includes('C')) for (let i = 0; i < many; i++) put(0, 1, i);
  if (template.includes('A')) for (let a = 1; a < (deep ? 20 : 10); a++) for (let i = 0; i < 5; i++) put(a, 0, i);
  return out;
}

// Words with rules of their own leave no choice of path.
export function kindPaths(kind: string, net: Network, form: string, deep = false): WalletPath[] {
  if (!kindFits(kind, net, form)) return [];
  const template = kindTemplate(kind, net, form);
  if (template === 'm') return [{ path: 'm', wallet: kind }];
  return [0, 1].flatMap((c) => Array.from({ length: deep ? 500 : 100 }, (_, i) => ({ path: fillPath(template, 0, c, i), wallet: kind })));
}

// What each step of a path stands for: [[step, meaning]].
export function explainPath(path: string): [step: string, meaning: string][] {
  if (path === 'm') return [['m', 'root']];
  if (path[0] === '/') return path.match(/\/{1,2}[^/]+/g)!.map((s) => [s, 'step']);
  const steps = path.replace(/^m\//, '').split('/');
  const bip = /^(44|49|84|86|1852)'$/.test(steps[0]) && steps.length > 2;
  const names = bip ? ['purpose', 'coin', 'account', ...(steps.length > 4 ? ['change'] : []), 'index'].slice(0, steps.length) : steps.map((_, i) => (i === steps.length - 1 ? 'index' : 'step'));
  return steps.map((s, i) => [s, names[i] ?? 'step']);
}

// Checks paths one by one so a page can pause between them. Yields progress; returns the match or null.
type Job = Target & WalletPath;
export function* findAddress(tree: Tree, targets: Target[], { custom = '', deep = false, preset = '' } = {}): Generator<{ done: number, total: number }, Job & { checked: number, total: number } | null, void> {
  const jobs: Job[] = [];
  const lists = targets.map((t) => (tree.kind ? kindPaths(tree.kind, t.net, t.form, deep) : [...(custom ? [{ path: custom, wallet: 'custom' }] : []), ...(preset ? presetPaths(t.net, t.form, preset, deep) : likelyPaths(t.net, t.form, deep))]).map((p) => ({ ...t, ...p, net: withMaster(t.net, p.master) })));
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i]) jobs.push(l[i]);
  // Networks that share a path and a kind of address give the same answer once.
  const seen = new Set<string>();
  const unique = jobs.filter((j) => { const k = [j.net.type, j.net.args, j.net.type === 'btc' ? j.net.v : '', j.net.master, j.form, j.path].join(); return !seen.has(k) && seen.add(k); });
  // Neighbors share a parent key, which saves time; the first few keep their order.
  const head = unique.slice(0, 60);
  const rest = unique.slice(60).sort((a, b) => (a.path.slice(0, a.path.lastIndexOf('/')) < b.path.slice(0, b.path.lastIndexOf('/')) ? -1 : 1));
  let done = 0;
  for (const job of [...head, ...rest]) {
    let row: Row | null = null;
    try { row = rowAt(tree, job.net, job.form, job.path); } catch { /* a path this kind of key cannot use */ }
    done++;
    if (row?.address === job.address) return { ...job, checked: done, total: unique.length };
    yield { done, total: unique.length };
  }
  return null;
}
