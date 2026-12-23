// Pure functions: no DOM, no storage, no network. Everything secret stays in here.
import { validateMnemonic, mnemonicToSeedSync } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { HDKey } from '@scure/bip32';
import { bech32 } from '@scure/base';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

// Public test phrase from Trust Wallet's own open-source test suite. NEVER fund it.
export const SAMPLE = Object.freeze({
  phrase: 'shoot island position soft burden budget tooth cruel issue economy destroy above',
  one: 'one12fk20wmvgypdkn59n4hq8e3aa5899xfx4vsu09',
  harmony: '0x526Ca7bB6c4102dB4E859d6E03E63deD0e529926',
  ethereum: '0x8f348F300873Fd5DA36950B2aC75a26584584feE',
});

// Networks whose address is an Ethereum-format one, by SLIP-44 coin type.
// Each has a published vector in test/vectors.js. BNB Smart Chain, Polygon, Base and most others use 60.
export const NETWORKS = Object.freeze([
  { name: 'Harmony', type: 1023 },
  { name: 'Ethereum', type: 60 },
  { name: 'Ethereum Classic', type: 61 },
  { name: 'VeChain', type: 818 },
  { name: 'Viction', type: 889 },
  { name: 'Rootstock', type: 137 },
  { name: 'Theta', type: 500 },
  { name: 'ThunderCore', type: 1001 },
  { name: 'Callisto', type: 820 },
  { name: 'GoChain', type: 6060 },
  { name: 'POA Network', type: 178 },
  { name: 'IoTeX EVM', type: 304 },
  { name: 'Smart Chain Legacy', type: 714 },
]);
// Simple mode looks only at these two.
export const BASIC_TYPES = Object.freeze([1023, 60]);

export const basePath = (type) => `m/44'/${type}'/0'/0`;

// The network a BIP44 path belongs to, or '' when the path says nothing about it.
export function networkOf(path) {
  const type = Number(/^m\/44'\/(\d+)'/.exec(path)?.[1]);
  return NETWORKS.find((n) => n.type === type)?.name ?? '';
}

export function normalizePhrase(text) {
  return text.normalize('NFKD').trim().toLowerCase().split(/\s+/).filter(Boolean).join(' ');
}

// Returns { ok } or { ok:false, reason:'count'|'word'|'checksum', count, badWords:[positions] }
export function checkPhrase(phrase) {
  const words = phrase ? phrase.split(' ') : [];
  const badWords = words.flatMap((w, i) => (wordlist.includes(w) ? [] : [i + 1]));
  if (badWords.length) return { ok: false, reason: 'word', count: words.length, badWords };
  if (![12, 15, 18, 21, 24].includes(words.length))
    return { ok: false, reason: 'count', count: words.length, badWords };
  if (!validateMnemonic(phrase, wordlist))
    return { ok: false, reason: 'checksum', count: words.length, badWords };
  return { ok: true, count: words.length, badWords };
}

// Every word of the raw text with its position, so a page can replace one word and keep the rest.
export function splitWords(text) {
  return [...text.matchAll(/\S+/g)].map((m) => ({ word: normalizePhrase(m[0]), start: m.index, end: m.index + m[0].length }));
}

export const isWord = (word) => wordlist.includes(word);

// Number of typing mistakes between two words: a wrong, missing, extra or swapped letter.
export function typos(a, b) {
  let before = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last;
    last = row;
  }
  return last[b.length];
}

// List words that begin with the text; if there are none, list words at most two mistakes away.
export function suggestWords(text, limit = 6) {
  if (text.length < 2 || text.length > 12) return [];
  const starts = wordlist.filter((w) => w.startsWith(text));
  if (starts.length) return starts.slice(0, limit);
  return wordlist
    .map((w) => ({ w, d: typos(text, w) + (w[0] === text[0] ? 0 : 0.5) }))
    .filter(({ d }) => d < (text.length < 4 ? 2 : 3))
    .sort((x, y) => x.d - y.d)
    .slice(0, limit)
    .map(({ w }) => w);
}

// chainId is only for networks that adopted ERC-1191 checksums (Rootstock: 30).
export function toChecksumAddress(hex40, chainId) {
  const lower = hex40.toLowerCase();
  const hash = bytesToHex(keccak_256(utf8ToBytes(chainId ? `${chainId}0x${lower}` : lower)));
  let out = '0x';
  for (let i = 0; i < 40; i++) out += parseInt(hash[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  return out;
}

// Accepts 0x... or one1...; returns a checksummed 0x address, or null if it is not valid.
export function parseAddress(text) {
  const s = text.trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) {
    const body = s.slice(2);
    const sum = toChecksumAddress(body);
    const mixed = body !== body.toLowerCase() && body !== body.toUpperCase();
    return mixed && s !== sum && s !== toChecksumAddress(body, 30) ? null : sum;
  }
  if (/^one1/i.test(s)) {
    try {
      const { prefix, bytes } = bech32.decodeToBytes(s);
      return prefix === 'one' && bytes.length === 20 ? toChecksumAddress(bytesToHex(bytes)) : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function toOneAddress(address) {
  return bech32.encodeFromBytes('one', hexToBytes(address.slice(2)));
}

// Whole number typed with Latin, Persian or Arabic digits; NaN if it is anything else.
export function parseNumber(text) {
  const s = text.trim().replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15);
  return /^\d{1,10}$/.test(s) ? Number(s) : NaN;
}

// Accepts curly quotes and the h/H notation for hardened steps.
export function normalizePath(text) {
  return text.trim().replace(/[’‘`´′]/g, "'").replace(/(\d)[hH](?=\/|$)/g, "$1'");
}

export function isValidPath(path) {
  return /^m(\/\d{1,10}'?){1,10}$/.test(path) &&
    path.split('/').slice(1).every((p) => Number(p.replace("'", '')) < 0x80000000);
}

function addressOf(privateKey) {
  const pub = secp256k1.getPublicKey(privateKey, false); // 65 bytes, 0x04 prefix
  return toChecksumAddress(bytesToHex(keccak_256(pub.slice(1)).slice(-20)));
}

export function openPhrase(phrase, passphrase = '') {
  const seed = mnemonicToSeedSync(phrase, passphrase);
  const root = HDKey.fromMasterSeed(seed);
  seed.fill(0);
  return root;
}

export function addressAt(root, path) {
  const node = root.derive(path);
  const address = addressOf(node.privateKey);
  node.wipePrivateData();
  return address;
}

// Call only for a path whose address already matched. Re-checks the match before returning.
export function keyAt(root, path, expected) {
  const node = root.derive(path);
  const ok = addressOf(node.privateKey) === expected;
  const key = ok ? '0x' + bytesToHex(node.privateKey) : null;
  node.wipePrivateData();
  if (!ok) throw new Error('address mismatch');
  return key;
}

// Standard BIP44 paths first, then nearby accounts and indexes, then Ledger-style paths.
export function candidatePaths(customPath, types = BASIC_TYPES) {
  const paths = customPath ? [customPath] : [];
  for (const type of types) paths.push(`${basePath(type)}/0`);
  for (const type of types) {
    for (let i = 1; i < 20; i++) paths.push(`${basePath(type)}/${i}`);
    for (let a = 1; a < 10; a++) paths.push(`m/44'/${type}'/${a}'/0/0`);
    for (let i = 0; i < 5; i++) paths.push(`m/44'/${type}'/0'/${i}`);
  }
  return [...new Set(paths)];
}

// Paths for the address table: base/start, base/start+1, ... Returns null if the input is not valid.
export const MAX_ROWS = 200;
export function tablePaths(base, start, count, hardened) {
  if (base !== 'm' && !isValidPath(base)) return null;
  if (!Number.isInteger(start) || start < 0 || !Number.isInteger(count) || count < 1 || count > MAX_ROWS) return null;
  if (start + count > 0x80000000) return null;
  return Array.from({ length: count }, (_, i) => `${base}/${start + i}${hardened ? "'" : ''}`);
}

// Public data only: network, path and address. Never add keys here.
export function toCsv(rows) {
  return [['network', 'path', 'address'], ...rows.map((r) => [networkOf(r.path), r.path, r.address])]
    .map((cells) => cells.join(',') + '\r\n').join('');
}

// Runs at start-up: the page refuses to work if this device computes a wrong answer.
export function selfTest() {
  const root = openPhrase(SAMPLE.phrase);
  const good =
    addressAt(root, "m/44'/1023'/0'/0/0") === SAMPLE.harmony &&
    addressAt(root, "m/44'/60'/0'/0/0") === SAMPLE.ethereum &&
    parseAddress(SAMPLE.one) === SAMPLE.harmony &&
    toOneAddress(SAMPLE.harmony) === SAMPLE.one;
  root.wipePrivateData();
  return good;
}
