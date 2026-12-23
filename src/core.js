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

export const COINS = Object.freeze([
  { name: 'Harmony', type: 1023 },
  { name: 'Ethereum', type: 60 },
]);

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

export function toChecksumAddress(hex40) {
  const lower = hex40.toLowerCase();
  const hash = bytesToHex(keccak_256(utf8ToBytes(lower)));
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
    return mixed && sum !== s ? null : sum;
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
export function candidatePaths(customPath) {
  const paths = customPath ? [customPath] : [];
  for (const { type } of COINS) paths.push(`m/44'/${type}'/0'/0/0`);
  for (const { type } of COINS) {
    for (let i = 1; i < 20; i++) paths.push(`m/44'/${type}'/0'/0/${i}`);
    for (let a = 1; a < 10; a++) paths.push(`m/44'/${type}'/${a}'/0/0`);
    for (let i = 0; i < 5; i++) paths.push(`m/44'/${type}'/0'/${i}`);
  }
  return [...new Set(paths)];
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
