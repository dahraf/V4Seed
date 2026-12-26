// Recovery phrases: languages, checks, making them from randomness, splitting and repairing them.
import { pbkdf2, pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import { wordlist as english } from '@scure/bip39/wordlists/english.js';
import { wordlist as spanish } from '@scure/bip39/wordlists/spanish.js';
import { wordlist as french } from '@scure/bip39/wordlists/french.js';
import { wordlist as italian } from '@scure/bip39/wordlists/italian.js';
import { wordlist as portuguese } from '@scure/bip39/wordlists/portuguese.js';
import { wordlist as czech } from '@scure/bip39/wordlists/czech.js';
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese.js';
import { wordlist as korean } from '@scure/bip39/wordlists/korean.js';
import { wordlist as simplified } from '@scure/bip39/wordlists/simplified-chinese.js';
import { wordlist as traditional } from '@scure/bip39/wordlists/traditional-chinese.js';

export const LANGUAGES: Readonly<Record<string, { name: string, words: string[] }>> = Object.freeze({
  english: { name: 'English', words: english },
  japanese: { name: '日本語', words: japanese },
  spanish: { name: 'Español', words: spanish },
  simplified: { name: '中文(简体)', words: simplified },
  traditional: { name: '中文(繁體)', words: traditional },
  french: { name: 'Français', words: french },
  italian: { name: 'Italiano', words: italian },
  korean: { name: '한국어', words: korean },
  czech: { name: 'Čeština', words: czech },
  portuguese: { name: 'Português', words: portuguese },
});

const indexes: Record<string, Map<string, number>> = {};
for (const [id, { words }] of Object.entries(LANGUAGES)) indexes[id] = new Map(words.map((w, i) => [w.normalize('NFKD'), i]));
export const indexOf = (word: string, lang = 'english') => indexes[lang].get(word.normalize('NFKD')) ?? -1;
export const isWord = (word: string, lang = 'english') => indexOf(word, lang) >= 0;

export function normalizePhrase(text: string) {
  return text.normalize('NFKD').trim().toLowerCase().split(/\s+/).filter(Boolean).join(' ');
}

// Words as people read them. Japanese is written with a wide space.
export const showWords = (words: string[], lang?: string) => words.map((w) => w.normalize('NFC')).join(lang === 'japanese' ? '\u3000' : ' ');

// The language with the most words of the phrase; English when nothing matches.
export function detectLanguage(phrase: string) {
  const words = normalizePhrase(phrase).split(' ');
  let best = 'english';
  let top = 0;
  for (const id of Object.keys(LANGUAGES)) {
    const hits = words.filter((w) => indexes[id].has(w)).length;
    if (hits > top) { best = id; top = hits; }
  }
  return best;
}

const toBits = (data: Uint8Array) => Array.from(data, (b) => b.toString(2).padStart(8, '0')).join('');
const fromBits = (bits: string) => Uint8Array.from(bits.match(/.{8}/g) ?? [], (b) => parseInt(b, 2));

// Any multiple of 32 bits. Wallets accept 128 to 256; shorter ones are only for study.
export function entropyToPhrase(entropy: Uint8Array, lang = 'english') {
  if (!entropy.length || entropy.length % 4) throw new Error('entropy length');
  const bits = toBits(entropy) + toBits(sha256(entropy)).slice(0, entropy.length / 4);
  return showWords(bits.match(/.{11}/g)!.map((b) => LANGUAGES[lang].words[parseInt(b, 2)]), lang);
}

export interface PhraseCheck {
  ok: boolean; reason?: 'count' | 'word' | 'checksum'; count: number; lang: string;
  badWords: number[]; // places from 1
  entropy?: Uint8Array; checksum?: string; indexes?: number[]; short?: boolean; // only when ok
}
export function checkPhrase(phrase: string, lang = detectLanguage(phrase)): PhraseCheck {
  const words = phrase ? normalizePhrase(phrase).split(' ').filter(Boolean) : [];
  const count = words.length;
  const found = words.map((w) => indexOf(w, lang));
  const badWords = found.flatMap((n, i) => (n < 0 ? [i + 1] : []));
  if (badWords.length) return { ok: false, reason: 'word', count, badWords, lang };
  if (!count || count % 3) return { ok: false, reason: 'count', count, badWords, lang };
  const bits = found.map((n) => n.toString(2).padStart(11, '0')).join('');
  const cut = (bits.length * 32) / 33;
  const entropy = fromBits(bits.slice(0, cut));
  const checksum = bits.slice(cut);
  if (toBits(sha256(entropy)).slice(0, count / 3) !== checksum) return { ok: false, reason: 'checksum', count, badWords, lang };
  return { ok: true, count, badWords, lang, entropy, checksum, indexes: found, short: count < 12 };
}

export function translatePhrase(phrase: string, to: string) {
  const check = checkPhrase(phrase);
  return check.ok ? entropyToPhrase(check.entropy!, to) : null;
}

const salt = (passphrase: string) => utf8ToBytes('mnemonic' + passphrase.normalize('NFKD'));
export function phraseToSeed(phrase: string, passphrase = '', rounds = 2048) {
  return pbkdf2(sha512, utf8ToBytes(normalizePhrase(phrase)), salt(passphrase), { c: rounds, dkLen: 64 });
}
export function phraseToSeedAsync(phrase: string, passphrase = '', rounds = 2048): Promise<Uint8Array> {
  return pbkdf2Async(sha512, utf8ToBytes(normalizePhrase(phrase)), salt(passphrase), { c: rounds, dkLen: 64, asyncTick: 20 });
}

// Every word of the raw text with its position, so a page can replace one word and keep the rest.
export function splitWords(text: string) {
  return [...text.matchAll(/\S+/g)].map((m) => ({ word: normalizePhrase(m[0]), start: m.index, end: m.index + m[0].length }));
}

// Number of typing mistakes between two words: a wrong, missing, extra or swapped letter.
export function typos(a: string, b: string) {
  let before: number[] = [];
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
export function suggestWords(text: string, limit = 6, lang = 'english'): string[] {
  if (!text || text.length > 24 || (text.length < 2 && /[a-z]/.test(text))) return [];
  const list = LANGUAGES[lang].words;
  const plain = [...indexes[lang].keys()];
  const starts = plain.flatMap((w, i) => (w.startsWith(text) ? [list[i]] : []));
  if (starts.length) return starts.slice(0, limit);
  return plain
    .map((w, i) => ({ w: list[i], d: typos(text, w) + (w[0] === text[0] ? 0 : 0.5), n: w.length }))
    .filter(({ d, n }) => d < (text.length < 4 ? 2 : 3) && d < Math.max(text.length, n))
    .sort((x, y) => x.d - y.d)
    .slice(0, limit)
    .map(({ w }) => w);
}

// ---------- entropy typed by hand ----------
// Same symbols, bits and order as iancoleman/bip39 0.5.x (MIT), so old notes still give the same phrase.

const SUITS = 'cdhs';
const RANKS = 'a23456789tjqk';
const cards: Record<string, string> = Object.fromEntries([...SUITS].flatMap((s, i) => [...RANKS].map((r, j) => {
  const n = i * 13 + j;
  return [r + s, n < 32 ? n.toString(2).padStart(5, '0') : n < 48 ? (n - 32).toString(2).padStart(4, '0') : (n - 48).toString(2).padStart(2, '0')];
})));
const table = (symbols: string, bits: string[]): Record<string, string> => Object.fromEntries([...symbols].map((s, i) => [s, bits[i]]));
const six = ['00', '01', '10', '11', '0', '1'];
export const ENTROPY_TYPES: Readonly<Record<string, { match: RegExp, bits: Record<string, string>, average: number }>> = Object.freeze({
  binary: { match: /[01]/g, bits: table('01', ['0', '1']), average: 1 },
  base6: { match: /[0-5]/g, bits: table('012345', six), average: 10 / 6 },
  dice: { match: /[1-6]/g, bits: table('612345', six), average: 10 / 6 },
  base10: { match: /[0-9]/g, bits: table('0123456789', ['000', '001', '010', '011', '100', '101', '110', '111', '0', '1']), average: 2.6 },
  hex: { match: /[0-9a-f]/g, bits: table('0123456789abcdef', [...Array(16)].map((_, i) => i.toString(2).padStart(4, '0'))), average: 4 },
  card: { match: /[a2-9tjqk][cdhs]/g, bits: cards, average: 232 / 52 },
});

export function detectEntropy(text: string): string {
  const s = text.toLowerCase();
  const n = (type: string) => (s.match(ENTROPY_TYPES[type].match) ?? []).length;
  const all = n('hex');
  if (all && n('binary') === all) return 'binary';
  if (n('card') >= all / 2 && n('card')) return 'card';
  return ['dice', 'base6', 'base10'].find((type) => all && n(type) === all) ?? 'hex';
}

// words: 'raw' to use the bits as they are, or 12 to 24 to hash them with SHA-256 first.
// Returns details for the page and the phrase, or phrase '' while there are too few bits.
export function readEntropy(text: string, type = detectEntropy(text), words: string | number = 'raw', lang = 'english') {
  const kind = ENTROPY_TYPES[type];
  const events: string[] = text.toLowerCase().match(kind.match) ?? [];
  let bits = events.map((e) => kind.bits[e]).join('');
  const ignored = events.join('').length < text.replace(/\s/g, '').length;
  const info = { type, seen: events, events: events.length, bits: bits.length, average: kind.average, binary: bits, ignored, weak: false, phrase: '' };
  if (!events.length) return info;
  if (words !== 'raw') {
    // The old tool hashes dice as 0-5 and cards as spaced suit symbols.
    const clean = type === 'dice' ? events.join('').replaceAll('6', '0')
      : type === 'card' ? events.map((e) => e[0].toUpperCase() + ({ c: '\u2663', d: '\u2666', h: '\u2665', s: '\u2660' } as Record<string, string>)[e[1]]).join(' ')
      : (text.match(new RegExp(kind.match.source, 'gi')) ?? []).join('');
    const need = (Number(words) * 32) / 3;
    info.weak = bits.length < need;
    bits = toBits(sha256(utf8ToBytes(clean))).slice(0, need);
  } else info.weak = bits.length < 128;
  bits = bits.slice(bits.length % 32);
  if (bits) info.phrase = entropyToPhrase(fromBits(bits), lang);
  return info;
}

export function randomPhrase(count: number, lang = 'english') {
  const entropy = crypto.getRandomValues(new Uint8Array((count * 4) / 3));
  const phrase = entropyToPhrase(entropy, lang);
  entropy.fill(0);
  return phrase;
}

// ---------- three cards, any two of which hold the whole phrase ----------
// Same split as iancoleman/bip39, so cards made there can be compared here.
export function splitCards(phrase: string) {
  const words = phrase.split(/\s+/);
  const left = words.map((_, i) => i);
  const groups: number[][] = [[], [], []];
  let seed = Math.abs(new DataView(sha256(utf8ToBytes(phrase)).buffer).getInt32(0)) % 2147483647;
  for (let g = 0; left.length; g = (g + 1) % 3) {
    seed = (seed * 16807) % 2147483647;
    groups[g].push(...left.splice(Math.floor((left.length * (seed - 1)) / 2147483646), 1));
  }
  return groups.map((hidden) => words.map((w, i) => (hidden.includes(i) ? 'XXXX' : w)).join(' '));
}
// Years to find the missing third of the words at ten billion tries a second.
export const cardYears = (count: number) => 2 ** ((count * 10) / 3) / 1e10 / 31557600;

// ---------- repair ----------
// at: place of the word, from 1. with: the other place of a swap.
export interface Repair { phrase: string; kind: 'word' | 'missing' | 'extra' | 'same' | 'swap'; at: number; word: string; with?: number }
// Phrases that are one slip away from the typed one and pass the checksum. '?' marks a word that is not known, 'ab?' one that begins with ab.
export function* repairs(phrase: string, lang = detectLanguage(phrase.replaceAll('?', ''))): Generator<Repair, void, void> {
  const list = LANGUAGES[lang].words.map((w) => w.normalize('NFKD'));
  const words = normalizePhrase(phrase).split(' ').filter(Boolean);
  const seen = new Set<string>();
  const test = (w: string[], how: Omit<Repair, 'phrase'>): Repair | null => {
    const text = w.join(' ');
    if (seen.has(text) || !checkPhrase(text, lang).ok) return null;
    seen.add(text);
    return { phrase: text, ...how };
  };
  const unknown = words.flatMap((w, i) => (indexOf(w, lang) < 0 ? [i] : []));
  if (unknown.length > 1) return;
  const replaceAt = function* (i: number, choices: string[]) {
    for (const w of choices) { const r = test(words.with(i, w), { kind: 'word', at: i + 1, word: w }); if (r) yield r; }
  };
  if (words.length % 3 === 2 && !unknown.length) {
    for (let i = 0; i <= words.length; i++)
      for (const w of list) { const r = test(words.toSpliced(i, 0, w), { kind: 'missing', at: i + 1, word: w }); if (r) yield r; }
    return;
  }
  if (words.length % 3 === 1 && words.length > 3 && !unknown.length) {
    for (let i = 0; i < words.length; i++) { const r = test(words.toSpliced(i, 1), { kind: 'extra', at: i + 1, word: words[i] }); if (r) yield r; }
    return;
  }
  if (words.length % 3) return;
  if (unknown.length) {
    // Close spellings first, then the whole list.
    const typed = words[unknown[0]];
    const near = typed.includes('?') ? [] : suggestWords(typed, 20, lang).map((w) => w.normalize('NFKD'));
    yield* replaceAt(unknown[0], [...near, ...(typed.endsWith('?') ? list.filter((w) => w.startsWith(typed.slice(0, -1))) : list)]); // 'ab?': begins with ab
    return;
  }
  const asTyped = test(words, { kind: 'same', at: 0, word: '' });
  if (asTyped) yield asTyped;
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) {
      const r = test(words.with(i, words[j]).with(j, words[i]), { kind: 'swap', at: i + 1, with: j + 1, word: '' });
      if (r) yield r;
    }
  for (let i = 0; i < words.length; i++) yield* replaceAt(i, suggestWords(words[i], 0, lang).concat(list.filter((w) => typos(words[i], w) <= 2)));
  for (let i = 0; i < words.length; i++) yield* replaceAt(i, list);
}

// The same seed as phraseToSeedAsync, made by the browser itself where it can. Many times faster, and several can run side by side.
export async function fastSeed(phrase: string, passphrase = '', rounds = 2048): Promise<Uint8Array> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return phraseToSeedAsync(phrase, passphrase, rounds);
  const key = await subtle.importKey('raw', utf8ToBytes(normalizePhrase(phrase)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: salt(passphrase), iterations: rounds }, key, 512));
}

// ---------- SeedQR ----------

// SeedSigner's code of words: the place of each English word in the list, counted from 0, in four digits. Null for words of another language.
export function seedQr(phrase: string): string | null {
  const check = checkPhrase(phrase, 'english');
  return check.ok ? check.indexes!.map((n) => String(n).padStart(4, '0')).join('') : null;
}
// The words in such a code, or null.
export function readSeedQr(text: string): string | null {
  const digits = text.replace(/\s/g, '');
  if (!/^(\d{12}){4,8}$/.test(digits)) return null;
  const phrase = digits.match(/.{4}/g)!.map((n) => english[Number(n)]).join(' ');
  return checkPhrase(phrase, 'english').ok ? phrase : null;
}
