// Keystore files of Ethereum-like wallets (Web3 Secret Storage, version 3): a private key, or words in Trust Wallet's kind, locked with a password.
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { ctr, gcm } from '@noble/ciphers/aes.js';
import { xsalsa20poly1305 } from '@noble/ciphers/salsa.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { base58, base64 } from '@scure/base';
import { entropyToMnemonic } from '@scure/bip39';
import { wordlist as english } from '@scure/bip39/wordlists/english.js';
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

// ---------- data of the Phantom extension ----------

// Phantom keeps sealed parts { encrypted, iterations, kdf, nonce, salt } in its browser storage, written in base58: PBKDF2-SHA-256 or scrypt, then XSalsa20-Poly1305.
// One part holds a random main key and opens with the password. The others hold words or private keys and open, in the same way, with the main key.
// The values are recognised by their order and length, so that other data around them does no harm.
const PHANTOM_ROUNDS = 10000;
const PHANTOM_SCRYPT = { N: 4096, r: 8, p: 1 }; // the file does not say it
const LONGEST = 8192;
type Kdf = 'pbkdf2' | 'scrypt';
export interface Part { sealed: Uint8Array; nonce: Uint8Array; salt: Uint8Array; kdfs: Kdf[]; rounds: number; main: boolean; text: string }
const unbase = (word: string) => { try { return base58.decode(word); } catch { return new Uint8Array(); } };

// All parts in the text, the newest first.
export function readPhantom(text: string): Part[] {
  const found = new Map<string, Part>();
  const words: { at: number, word: string }[] = [];
  for (const m of text.matchAll(/[1-9A-HJ-NP-Za-km-z]{20,}/g)) {
    words.push({ at: m.index, word: m[0] });
    if (words.length > 3) words.shift();
    const [a, b, c] = words;
    if (!c || a.word.length < 60 || a.word.length > LONGEST || b.word.length < 30 || b.word.length > 35 || c.word.length > 24) continue;
    const names = text.slice(a.at + a.word.length, b.at);
    if (names.length > 120 || c.at - b.at - b.word.length > 24) continue;
    const sealed = unbase(a.word), nonce = unbase(b.word), salt = unbase(c.word);
    if (nonce.length !== 24 || salt.length !== 16 || sealed.length < 32) continue;
    const said = Number(/iterations\D{1,8}(\d{1,8})/.exec(names)?.[1]);
    if (said > 1e7) continue;
    const kdf = (/scrypt|pbkdf2/.exec(names)?.[0] ?? null) as Kdf | null;
    const id = a.word + b.word;
    found.delete(id);
    found.set(id, { sealed, nonce, salt, kdfs: kdf ? [kdf] : ['pbkdf2', 'scrypt'], rounds: said || PHANTOM_ROUNDS, main: sealed.length === 48,
      text: JSON.stringify({ encrypted: a.word, ...(said && { iterations: said }), ...(kdf && { kdf }), nonce: b.word, salt: c.word }) });
  }
  const parts = [...found.values()].reverse();
  return [...parts.filter((x) => x.main).slice(0, MAX_VAULTS), ...parts.filter((x) => !x.main).slice(0, MAX_PARTS)];
}
export const MAX_PARTS = 100;

async function unseal(word: Uint8Array, { sealed, nonce, salt, kdfs, rounds }: Part): Promise<Uint8Array | null> {
  for (const kdf of kdfs) {
    const key = kdf === 'scrypt' ? await scryptAsync(word, salt, { ...PHANTOM_SCRYPT, dkLen: 32, asyncTick: 20 }) : await stretch(word, { salt, kdf: { c: rounds }, length: 32 });
    try { return xsalsa20poly1305(key, nonce).decrypt(sealed); } catch { /* the other way */ } finally { key.fill(0); }
  }
  return null;
}

// Bytes are written as a list, as { data: [...] } or as { 0: …, 1: … }.
const listed = (x: any) => {
  const all = Object.values(x?.data ?? x ?? {});
  return all.length <= 64 && all.every((b) => Number.isInteger(b) && (b as number) >= 0 && (b as number) < 256) ? Uint8Array.from(all as number[]) : new Uint8Array();
};
function phantomSecret(plain: Uint8Array): PhantomSecret {
  let box;
  try { box = JSON.parse(new TextDecoder().decode(plain)); } catch { return { other: '?' }; }
  const entropy = listed(box?.entropy);
  if (entropy.length % 4 === 0 && entropy.length >= 16 && entropy.length <= 32) return { phrase: entropyToMnemonic(entropy, english) };
  const key = listed(box?.privateKey);
  if (key.length === 64) {
    // The way Solana wallets write a key: the secret half, then the public half.
    const own = ed25519.getPublicKey(key.slice(0, 32));
    if (own.every((b, i) => b === key[32 + i])) return { key: base58.encode(key), address: base58.encode(own) };
  }
  if (key.length === 32) return { key: bytesToHex(key) };
  return { other: String(box?.chainType ?? box?.type ?? '?').slice(0, 60) };
}

export interface PhantomSecret { phrase?: string; key?: string; address?: string; other?: string }
// Throws Error('format'), Error('password'), or Error('part') when the main key or everything it opens is missing here.
export async function openPhantom(text: string, password: string, onProgress?: Progress): Promise<PhantomSecret[]> {
  const parts = readPhantom(text);
  if (!parts.length) throw new Error('format');
  const mains = parts.filter((x) => x.main);
  if (!mains.length) throw new Error('part');
  const word = utf8ToBytes(password);
  let opened = false;
  const out = new Map<string, PhantomSecret>();
  for (const [i, main] of mains.entries()) {
    onProgress?.(i / mains.length);
    const key = await unseal(word, main);
    if (key?.length !== 32) continue;
    opened = true;
    for (const part of parts) {
      if (part === main) continue;
      const plain = await unseal(key, part);
      if (!plain) continue;
      const secret = phantomSecret(plain);
      plain.fill(0);
      out.set(JSON.stringify(secret), secret);
    }
    key.fill(0);
  }
  if (!opened) throw new Error('password');
  if (!out.size) throw new Error('part');
  return [...out.values()];
}

// Which of the three the text is, or null.
export const vaultKind = (text: string) => (readKeystore(text) ? 'keystore' : readMetaMask(text).length ? 'metamask' : readPhantom(text).length ? 'phantom' : null);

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

// Data built like that of Phantom, made with tweetnacl and Node. It holds the public sample phrase and a Solana key of the bytes 0 to 31.
export const SAMPLE_PHANTOM = Object.freeze({
  password: 'TestingOneTwoThree',
  file: '[{"encryptedKey":{"digest":"sha256","encrypted":"7T2PJLuqtWw7gkw8i6xGBaEYCytez4AgLHT9uLZFKx5bEnBvy6oR4Qwf8b71rKJ7ZN","iterations":10000,"kdf":"scrypt","nonce":"7c6Gvq1imAPh7nNCGyPoEMVznUTMqPA7C","salt":"AuwZGJFzzVVCwYMov2Co1M"},"version":1},{"content":{"digest":"sha256","encrypted":"V17DppBWddvkqcbqNasHdcLjou7TnDrfnX6L41tTRkf91irsinTWTUERHiPvWkR7bKYzHUVYFwX373WA6vBe45ZvGMKUj9cy2tcWsciMH9rbJSUa6uWQL25JvjugRYDkGegnB4vSnL22bNFaqgsxXwogdDZv7tSB3m3cwkAgsxgicr9tVa8ysW7Xt4RPDFf65ny5iJ2om3nH643xT5CasrYQUgsZVvJYrebyStr3Pj2yasLidSscrDpSCJNCJTv7JD85vnnRZshdBLbhhoza7tbdCQ9kXfSmf1HzMu32KfxUJ7g3GwJy6kRyqQ9vJRNCDewhZaY7Eg3nHUH1gg7QnjoXf77qvQhpHHcY9RXKpJa4Y3NLoduoCbVMqf","iterations":10000,"kdf":"scrypt","nonce":"2W2Rmoswm31xi28scbRkUAty6beFwGhWY","salt":"LrVtzT316Ar9ib4UJA9PQv"},"version":1},{"content":{"digest":"sha256","encrypted":"6exTR34tKCsHhF8ddGBtSCjKJCTF1sNSUyUzwRc7c8fkNUjJfHUzaWMKdthV6nyXmVoR8MnhTj1E51v4ugmxGuySv4wV9Co3KJMNLE2PdheraU1BCKmrVxLjW7RHqvGMjMgMhXLw3gEDhgUmr34mwezwyEDdHuWfjYXgnY8Kb94ueWqBwdqVfpH6dLM86YnFtfX8qijksGTzHHEGuq7LNvUQn","iterations":10000,"kdf":"scrypt","nonce":"BrgRR4VWZQhdFjf5nsUxnkhPjiPQ2E97U","salt":"Ep7LHQbFEq8PyxWpJYPFob"},"version":1}]',
  address: 'FAe4sisG95oZ42w7buUn5qEE4TAnfTTFPiguZUHmhiF',
  key: '1GMkH3brNXiNNs1tiFZHu4yZSRrzJwxi5wB9bHFtMikjwpAW9DMZzU2Pqakc5it8X3N5vPmqdN7KF4CCUpmKhq',
});
