// Aezeed words of LND wallets, and Monero's words. The cipher, hashes and curve come from vendor/. Sources: docs/other-words.md.
import { decrypt } from '../vendor/aez/src/aez.js';
import { base58xmr } from '@scure/base';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { Bytes } from './aez-shim.js';
import { MONERO_WORDS } from './monero-words.js';

// The plain checksum CRC-32. 0xedb88320 is the usual kind, 0x82f63b78 is CRC-32C.
export function crc32(data, poly = 0xedb88320) {
  let crc = 0xffffffff;
  for (const b of data) { crc ^= b; for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ poly : crc >>> 1; }
  return ~crc >>> 0;
}
const attempt = (fn) => { try { return fn(); } catch { return null; } };

// ---------- Aezeed ----------

// The 33 bytes of 24 words: version, 23 locked bytes, 5 bytes of salt, checksum. Null if the checksum is wrong.
export function readAezeed(words) {
  const list = words.split(' ').map((w) => wordlist.indexOf(w));
  if (list.length !== 24 || list.includes(-1)) return null;
  const bits = list.map((n) => n.toString(2).padStart(11, '0')).join('');
  const raw = Uint8Array.from(bits.match(/.{8}/g), (b) => parseInt(b, 2));
  return raw[0] === 0 && crc32(raw.subarray(0, 29), 0x82f63b78) === new DataView(raw.buffer).getUint32(29) ? raw : null;
}
// The 16 bytes an LND wallet starts from, or null for a wrong password. rounds is lower only in LND's own test data.
export async function openAezeed(words, password, rounds = 32768) {
  const raw = readAezeed(words);
  if (!raw) return null;
  const salt = raw.slice(24, 29);
  const key = await scryptAsync(utf8ToBytes(password || 'aezeed'), salt, { N: rounds, r: 8, p: 1, dkLen: 32 });
  const plain = decrypt(Bytes.from(key), null, [Bytes.from([raw[0], ...salt])], 4, Bytes.from(raw.subarray(1, 24)));
  return plain && plain[0] === 0 ? Uint8Array.from(plain.subarray(3, 19)) : null;
}

// ---------- Monero ----------

// Wallets compare the first three letters only.
const short = new Map(MONERO_WORDS.map((w, i) => [w.slice(0, 3), i]));
export const isMoneroWord = (word) => MONERO_WORDS.includes(word);
// 32 bytes of 25 words, or 16 bytes of the 13 words of MyMonero. Null if the last word, the checksum, is wrong.
export function readMoneroWords(words) {
  const list = words.split(' ');
  if (![13, 25].includes(list.length) || !list.every(isMoneroWord)) return null;
  const main = list.slice(0, -1);
  if (main[crc32(utf8ToBytes(main.map((w) => w.slice(0, 3)).join(''))) % main.length].slice(0, 3) !== list.at(-1).slice(0, 3)) return null;
  const n = MONERO_WORDS.length;
  const w = main.map((x) => short.get(x.slice(0, 3)));
  const out = new Uint8Array((main.length / 3) * 4);
  for (let i = 0; i < w.length; i += 3) {
    const x = w[i] + n * ((w[i + 1] - w[i] + n) % n) + n * n * ((w[i + 2] - w[i + 1] + n) % n);
    if (x > 0xffffffff) return null;
    new DataView(out.buffer).setUint32((i / 3) * 4, x, true);
  }
  return out;
}
const { Fn, BASE } = ed25519.Point;
const number = (data) => Fn.create(BigInt('0x' + bytesToHex(data.slice().reverse())));
const little = (n) => hexToBytes(n.toString(16).padStart(64, '0')).reverse();
// The first address of the wallet, the one that starts with 4. The private key shown is the spend key; the view key follows from it.
export function moneroRow(secret) {
  const start = secret.length === 16 ? keccak_256(secret) : secret;
  const spend = number(start);
  const view = number(keccak_256(secret.length === 16 ? start : little(spend)));
  const [a, b] = [spend, view].map((n) => BASE.multiply(n).toBytes());
  const body = concatBytes(Uint8Array.of(18), a, b);
  return { address: base58xmr.encode(concatBytes(body, keccak_256(body).slice(0, 4))), publicKey: bytesToHex(a), privateKey: bytesToHex(little(spend)) };
}
export function isMoneroAddress(text) {
  const raw = /^4[1-9A-HJ-NP-Za-km-z]{94}$/.test(text) ? attempt(() => base58xmr.decode(text)) : null;
  return !!raw && raw.length === 69 && raw[0] === 18 && bytesToHex(keccak_256(raw.slice(0, 65)).slice(0, 4)) === bytesToHex(raw.slice(65));
}
