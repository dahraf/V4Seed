// Keystore files of Ethereum-like wallets (Web3 Secret Storage, version 3): a private key, or words in Trust Wallet's kind, locked with a password.
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { ctr } from '@noble/ciphers/aes.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { checkPhrase, normalizePhrase } from './phrase.js';

const hex = (x) => { const s = String(x ?? '').replace(/^0x/i, ''); return /^([0-9a-f]{2})+$/i.test(s) ? hexToBytes(s.toLowerCase()) : null; };
const whole = (n, max) => Number.isInteger(n) && n > 0 && n <= max;

// The parts of the file, or null if it is not one this tool can open. The limits keep a hostile file from freezing the device.
export function readKeystore(text) {
  let file;
  try { file = JSON.parse(text); } catch { return null; }
  const box = file?.crypto ?? file?.Crypto;
  const p = box?.kdfparams;
  if (!p || typeof p !== 'object' || Number(file.version) !== 3) return null;
  const parts = { data: hex(box.ciphertext), iv: hex(box.cipherparams?.iv), mac: hex(box.mac), salt: hex(p.salt), length: p.dklen };
  if (!parts.data || parts.data.length > 1024 || parts.iv?.length !== 16 || parts.mac?.length !== 32 || !parts.salt || parts.salt.length > 1024 || !whole(p.dklen, 128) || p.dklen < 32) return null;
  if (box.cipher !== 'aes-128-ctr') return null;
  if (box.kdf === 'scrypt') {
    if (!whole(p.n, 2 ** 20) || p.n < 2 || Math.log2(p.n) % 1 || !whole(p.r, 64) || !whole(p.p, 64) || 128 * p.n * p.r > 2 ** 30) return null;
    parts.kdf = { N: p.n, r: p.r, p: p.p };
  } else if (box.kdf === 'pbkdf2' && p.prf === 'hmac-sha256' && whole(p.c, 1e7)) parts.kdf = { c: p.c };
  else return null;
  const address = hex(file.address);
  // Only an Ethereum-like address can be compared here.
  parts.address = address?.length === 20 ? address : null;
  return parts;
}

// The browser does this many times faster than the library, but refuses an empty password in some versions.
async function stretch(word, box) {
  const subtle = word.length ? globalThis.crypto?.subtle : null;
  if (!subtle) return pbkdf2Async(sha256, word, box.salt, { ...box.kdf, dkLen: box.length, asyncTick: 20 });
  const key = await subtle.importKey('raw', word, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: box.salt, iterations: box.kdf.c }, key, box.length * 8));
}

// Returns { priv } or { phrase }, and `same`: whether the key makes the address in the file, or null if the file names none.
// Throws Error('format') or Error('password').
export async function openKeystore(text, password, onProgress) {
  const box = readKeystore(text);
  if (!box) throw new Error('format');
  const word = utf8ToBytes(password);
  const key = box.kdf.N
    ? await scryptAsync(word, box.salt, { ...box.kdf, dkLen: box.length, asyncTick: 20, maxmem: 2 ** 31, onProgress })
    : await stretch(word, box);
  if (keccak_256(concatBytes(key.slice(16, 32), box.data)).some((b, i) => b !== box.mac[i])) throw new Error('password');
  const plain = ctr(key.slice(0, 16), box.iv).decrypt(box.data);
  key.fill(0);
  if (plain.length === 32 && secp256k1.utils.isValidSecretKey(plain)) {
    const own = keccak_256(secp256k1.getPublicKey(plain, false).slice(1)).slice(12);
    return { priv: plain, same: box.address ? own.every((b, i) => b === box.address[i]) : null };
  }
  const words = normalizePhrase(new TextDecoder().decode(plain).replace(/\0+$/, ''));
  plain.fill(0);
  if (!checkPhrase(words).ok) throw new Error('format');
  return { phrase: words, same: null };
}

// The public example of the Web3 Secret Storage document.
export const SAMPLE_KEYSTORE = Object.freeze({
  password: 'testpassword',
  file: '{"crypto":{"cipher":"aes-128-ctr","cipherparams":{"iv":"6087dab2f9fdbbfaddc31a909735c1e6"},"ciphertext":"5318b4d5bcd28de64ee5559e671353e16f075ecae9f99c7a79a38af5f869aa46","kdf":"pbkdf2","kdfparams":{"c":262144,"dklen":32,"prf":"hmac-sha256","salt":"ae3cd4e7013836a3df6bd7241b12db061dbe2c6785853cce422d148a624ce0bd"},"mac":"517ead924a9d0dc3124507e3393d175ce3ff7c1e96529c6c555ce9e51205e9b2"},"id":"3198bc9c-6672-5ab3-d995-4942343ae5b6","version":3}',
});
