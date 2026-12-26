// Keystore files of Ethereum-like wallets (Web3 Secret Storage, version 3): a private key, or words in Trust Wallet's kind, locked with a password.
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { ctr, gcm } from '@noble/ciphers/aes.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { base64 } from '@scure/base';
import { checkPhrase, normalizePhrase } from './phrase.js';

// The parts of a file. kdf: how the password becomes the key, scrypt or PBKDF2.
interface Box { data: Uint8Array; iv: Uint8Array; mac: Uint8Array; salt: Uint8Array; length: number; kdf: { N: number, r: number, p: number, c?: undefined } | { c: number, N?: undefined }; address: Uint8Array | null }
type Progress = (done: number) => void;

const hex = (x: unknown) => { const s = String(x ?? '').replace(/^0x/i, ''); return /^([0-9a-f]{2})+$/i.test(s) ? hexToBytes(s.toLowerCase()) : null; };
const whole = (n: any, max: number) => Number.isInteger(n) && n > 0 && n <= max;

// The parts of the file, or null if it is not one this tool can open. The limits keep a hostile file from freezing the device.
export function readKeystore(text: string): Box | null {
  let file;
  try { file = JSON.parse(text); } catch { return null; }
  const box = file?.crypto ?? file?.Crypto;
  const p = box?.kdfparams;
  if (!p || typeof p !== 'object' || Number(file.version) !== 3) return null;
  const parts: { [K in keyof Box]?: Box[K] | null } = { data: hex(box.ciphertext), iv: hex(box.cipherparams?.iv), mac: hex(box.mac), salt: hex(p.salt), length: p.dklen };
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
  return parts as Box;
}

// The browser does this many times faster than the library, but refuses an empty password in some versions.
async function stretch(word: Uint8Array, box: { salt: Uint8Array, kdf: { c: number }, length: number }) {
  const subtle = word.length ? globalThis.crypto?.subtle : null;
  if (!subtle) return pbkdf2Async(sha256, word, box.salt, { ...box.kdf, dkLen: box.length, asyncTick: 20 });
  const key = await subtle.importKey('raw', word as BufferSource, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: box.salt as BufferSource, iterations: box.kdf.c }, key, box.length * 8));
}

// Returns { priv } or { phrase }, and `same`: whether the key makes the address in the file, or null if the file names none.
// Throws Error('format') or Error('password').
export async function openKeystore(text: string, password: string, onProgress?: Progress): Promise<{ priv: Uint8Array, phrase?: undefined, same: boolean | null } | { phrase: string, priv?: undefined, same: null }> {
  const box = readKeystore(text);
  if (!box) throw new Error('format');
  const word = utf8ToBytes(password);
  const key = box.kdf.N
    ? await scryptAsync(word, box.salt, { ...box.kdf as { N: number, r: number, p: number }, dkLen: box.length, asyncTick: 20, maxmem: 2 ** 31, onProgress })
    : await stretch(word, box as Box & { kdf: { c: number } });
  if (keccak_256(concatBytes(key.slice(16, 32), box.data)).some((b, i) => b !== box.mac[i])) throw new Error('password');
  const plain = ctr(key.slice(0, 16), box.iv).decrypt(box.data);
  key.fill(0);
  if (plain.length === 32 && secp256k1.utils.isValidSecretKey(plain)) {
    const own = keccak_256(secp256k1.getPublicKey(plain, false).slice(1)).slice(12);
    return { priv: plain, same: box.address ? own.every((b, i) => b === box.address![i]) : null };
  }
  const words = normalizePhrase(new TextDecoder().decode(plain).replace(/\0+$/, ''));
  plain.fill(0);
  if (!checkPhrase(words).ok) throw new Error('format');
  return { phrase: words, same: null };
}

// ---------- data of the MetaMask extension ----------

// MetaMask keeps { data, iv, keyMetadata, salt } in its browser storage: PBKDF2-SHA-256, then AES-256-GCM.
// The text can be that object, or a storage file (.log, .ldb) in which it stands between other data, often with extra backslashes or damaged names.
// Returns [{ data, iv, salt, rounds }], the newest first. rounds is a list when the file does not say it.
const OLD_ROUNDS = 10000; // before the number was written into the data
const LATER_ROUNDS = [600000, 900000];
export const MAX_VAULTS = 20;
export interface Vault { data: Uint8Array; iv: Uint8Array; salt: Uint8Array; rounds: number[]; text: string }
export function readMetaMask(text: string): Vault[] {
  const found = new Map<string, Vault>();
  const part = /^[^A-Za-z0-9+/]{1,10}([A-Za-z0-9+/]{22}==)/;
  // The iv is a word of exactly 22 characters after its name. The data stands before it, the salt after it.
  for (const m of text.matchAll(/iv/g)) {
    const near = text.slice(m.index + 2, m.index + 42);
    let iv: string | null = null;
    for (let i = 0; i < 5 && !iv; i++) iv = part.exec(near.slice(i))?.[1] ?? null;
    if (!iv) continue;
    let end = m.index;
    while (end > 0 && m.index - end < 12 && !/[A-Za-z0-9+/=]/.test(text[end - 1])) end--;
    let start = end;
    while (start > 0 && /[A-Za-z0-9+/=]/.test(text[start - 1])) start--;
    const after = text.slice(m.index, m.index + 600);
    const salt = /salt.{0,4}?[^A-Za-z0-9+/]{1,10}([A-Za-z0-9+/]{43}=)/s.exec(after)?.[1];
    const said = Number(/iterations\D{1,8}(\d{1,8})/.exec(after)?.[1]);
    const data = text.slice(start, end);
    if (!salt || data.length < 40 || data.length > 2 ** 22 || said > 1e7) continue;
    try {
      const vault = { data: base64.decode(data), iv: base64.decode(iv), salt: base64.decode(salt), rounds: said ? [said] : /keyMetadata/.test(after) ? LATER_ROUNDS : [OLD_ROUNDS, ...LATER_ROUNDS] };
      const id = data + iv;
      found.delete(id);
      found.set(id, { ...vault, text: JSON.stringify({ data, iv, ...(said && { keyMetadata: { algorithm: 'PBKDF2', params: { iterations: said } } }), salt }) });
    } catch { /* cut off */ }
  }
  return [...found.values()].reverse().slice(0, MAX_VAULTS);
}

type Opened = { phrase: string, keys?: undefined, other?: undefined } | { keys: string[], phrase?: undefined, other?: undefined } | { other: string, phrase?: undefined, keys?: undefined };
// Returns [{ phrase } | { keys: [hex] } | { other: name }]. Throws Error('format') or Error('password').
export async function openMetaMask(text: string, password: string, onProgress?: Progress): Promise<Opened[]> {
  const vaults = readMetaMask(text);
  if (!vaults.length) throw new Error('format');
  const word = utf8ToBytes(password);
  const tries = vaults.flatMap((v) => v.rounds.map((c): [Vault, number] => [v, c]));
  for (const [i, [vault, c]] of tries.entries()) {
    onProgress?.(i / tries.length);
    const key = await stretch(word, { salt: vault.salt, kdf: { c }, length: 32 });
    let plain;
    try { plain = gcm(key, vault.iv).decrypt(vault.data); } catch { continue; } finally { key.fill(0); }
    let rings;
    try { rings = JSON.parse(new TextDecoder().decode(plain)); } catch { throw new Error('format'); }
    plain.fill(0);
    if (!Array.isArray(rings)) throw new Error('format');
    return rings.map((ring) => {
      const words = ring?.data?.mnemonic;
      if (words) return { phrase: normalizePhrase(typeof words === 'string' ? words : new TextDecoder().decode(Uint8Array.from(Object.values(words)))) };
      if (ring?.type === 'Simple Key Pair' && Array.isArray(ring.data)) return { keys: ring.data.map(hex).filter((k: Uint8Array | null) => k?.length === 32 && secp256k1.utils.isValidSecretKey(k)).map((k: Uint8Array) => bytesToHex(k)) };
      return { other: String(ring?.type ?? '?').slice(0, 60) };
    });
  }
  throw new Error('password');
}

// The public example of the Web3 Secret Storage document.
export const SAMPLE_KEYSTORE = Object.freeze({
  password: 'testpassword',
  file: '{"crypto":{"cipher":"aes-128-ctr","cipherparams":{"iv":"6087dab2f9fdbbfaddc31a909735c1e6"},"ciphertext":"5318b4d5bcd28de64ee5559e671353e16f075ecae9f99c7a79a38af5f869aa46","kdf":"pbkdf2","kdfparams":{"c":262144,"dklen":32,"prf":"hmac-sha256","salt":"ae3cd4e7013836a3df6bd7241b12db061dbe2c6785853cce422d148a624ce0bd"},"mac":"517ead924a9d0dc3124507e3393d175ce3ff7c1e96529c6c555ce9e51205e9b2"},"id":"3198bc9c-6672-5ab3-d995-4942343ae5b6","version":3}',
});

// A MetaMask vault of the public sample phrase, made with @metamask/browser-passworder (900,000 rounds).
// It holds an HD Key Tree (the sample phrase) and a Simple Key Pair (one public example key).
export const SAMPLE_META = Object.freeze({
  password: 'TestingOneTwoThree',
  file: '{"data":"KonoqdY9cIxAzd2RP+BGxrlMYrMcgF0WgfsTrD4YjilJSIyEMwXaWT7xvtDRjZs/0KFZvhiiwgG7xffWH93NJGUAbwUNL4g081pAN7t4uHIwdYL1l3KYFiUts4Q+2An5o41U6TB3tqFkzmHJfNprmMXSM/P+e3Euytvg6gY3i3c3/UZ/AFF/3Gq/BO5Iub1dQfCJWF6HRFNqQ3vcXzEGoUw2CSiv+i8UC8QaJapN5AaX1FZ193a4agUYp96iHNsurIvWtpcc3xPX40MP4Nl4nXf8kIXb3SiE+UTRLOc3Kj2jMdbZUoVSGVqdUFpX5F1OqqOd6D0tzxkIrFD1RlwPIlFciNZBt2aCJ9TM13ydFvAwEzblOyneDJSoR+IeFlP6sSRnXJ1cdXqApBZW52gUr+Y24mLCjliJnEiGwjaMe9cTcq1U2CaQH17OY2LJY0KeyiBtq8KiCXvdp8eB9DAe2OVFuhdK9XBCq/e23iNi2j6ILXSvnejqcu3xXWOwg8kJ3tEpo9BSs/jt+WPEhpCRWegCREvWZlsRfP9A3DECbimZET8mcZy0Haj4X9crj2k7hHjFl9tYPJpwr9fL21VRljE1K1IYZLnlFumAb6BX662TkVZaIkNZEC/JMO+L7ndsJVXC4PrjiwaPcVWRoTM+MWqSeKwgby21HsieFz3bviafvVfbo0o74JD6dpRcn7lZrDQbxxsFDAHlEP5o/stVFnmHjx5kllI=","iv":"UvT0TFm3ccTHFDl4vrwwyQ==","keyMetadata":{"algorithm":"PBKDF2","params":{"iterations":900000}},"salt":"T+VS3rYgPIH/pvJSF82DvNKdNWA0PM3fShGkSKO9ttE="}',
  key: 'cbf4b9f70470856bb4f40f80b87edb90865997ffee6df315ab166d713af433a5',
});
