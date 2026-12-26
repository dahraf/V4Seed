// Polyseed: the 16 words of newer Monero wallets such as Feather and Cake Wallet. Description and examples: docs/other-words.md.
// Every word is a number of 11 bits. The first is a check over the others; each of the rest holds 10 bits of the secret and 1 bit of the features and the birthday.
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { concatBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { LANGUAGES } from './phrase.js';

const WORDS = 16, LOCKED = 16, ROUNDS = 10000;
const LATIN = ['english', 'spanish', 'french', 'italian', 'czech', 'portuguese'];
const plain = (word: string) => word.normalize('NFKD').replace(/\p{M}/gu, '');

export interface Polyseed { secret: Uint8Array; birthday: number; features: number; locked: boolean }

// The lists of BIP39, but Polyseed keeps three of them in the order of the alphabet: Spanish, Czech and Japanese.
// The first four letters are enough in languages with Latin letters, and accents do not matter there.
const SORTED = ['spanish', 'czech', 'japanese'];
const lists = Object.entries(LANGUAGES).map(([id, { words }]) => {
  const latin = LATIN.includes(id);
  const all = words.map((w) => (latin ? plain(w) : w.normalize('NFKD')));
  if (SORTED.includes(id)) all.sort();
  const at = new Map(all.map((w, i) => [w, i]));
  return (word: string) => {
    if (!latin) return at.get(word) ?? -1;
    const w = plain(word);
    return at.get(w) ?? (w.length > 3 ? all.findIndex((x) => x.startsWith(w)) : -1);
  };
});

// The words as one number over the field with 2048 elements, where 2048 stands for 5, at the point 2. Zero: the check is right.
const check = (list: number[]) => list.reduceRight((sum, n) => { const twice = sum << 1; return (twice > 2047 ? twice ^ 0x805 : twice) ^ n; }, 0);

function unpack(list: number[]): Polyseed {
  let bits = '', extra = 0;
  for (const n of list.slice(1)) { bits += (n >> 1).toString(2).padStart(10, '0'); extra = extra * 2 + (n & 1); }
  // 18 whole bytes and the lower six bits of the 19th.
  const secret = Uint8Array.from({ length: 19 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8), 2));
  return { secret, birthday: extra & 1023, features: extra >> 10, locked: !!((extra >> 10) & LOCKED) };
}

// Null if the words are not a Polyseed of Monero, or if they mean different things in two languages.
export function readPolyseed(phrase: string): Polyseed | null {
  const words = phrase.split(' ');
  if (words.length !== WORDS) return null;
  const found = new Map<string, Polyseed>();
  for (const find of lists) {
    const list = words.map(find);
    if (list.includes(-1) || check(list)) continue;
    const seed = unpack(list);
    if (seed.features & ~LOCKED) continue; // kinds this tool does not know
    found.set(list.join(), seed);
  }
  return found.size === 1 ? [...found.values()][0] : null;
}

// The 32 bytes a Monero wallet starts from. Null if a password is missing, or given for words that have none.
// A wrong password cannot be noticed: it leads to another wallet.
export function openPolyseed(phrase: string, password: string): Uint8Array | null {
  const seed = readPolyseed(phrase);
  if (!seed || seed.locked !== !!password) return null;
  const secret = seed.secret.slice();
  if (seed.locked) {
    const mask = pbkdf2(sha256, utf8ToBytes(password.normalize('NFKD')), concatBytes(utf8ToBytes('POLYSEED mask'), Uint8Array.of(0, 255, 255)), { c: ROUNDS, dkLen: 32 });
    secret.forEach((b, i) => { secret[i] = b ^ mask[i]; });
    secret[18] &= 63;
  }
  const salt = new Uint8Array(32);
  salt.set(utf8ToBytes('POLYSEED key'));
  salt.set([0, 255, 255, 255], 12); // then the coin, 0 for Monero, in 4 bytes
  new DataView(salt.buffer).setUint32(20, seed.birthday, true);
  new DataView(salt.buffer).setUint32(24, seed.features & ~LOCKED, true);
  const start = new Uint8Array(32);
  start.set(secret);
  const key = pbkdf2(sha256, start, salt, { c: ROUNDS, dkLen: 32 });
  secret.fill(0);
  start.fill(0);
  return key;
}

// The day before which the wallet cannot have been made, as a time in seconds. Wallets search the chain from there.
export const polyseedBorn = (phrase: string): number | null => { const seed = readPolyseed(phrase); return seed && 1635768000 + seed.birthday * 2629746; };
