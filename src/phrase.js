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

export const LANGUAGES = Object.freeze({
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

const indexes = {};
for (const [id, { words }] of Object.entries(LANGUAGES)) indexes[id] = new Map(words.map((w, i) => [w.normalize('NFKD'), i]));
export const indexOf = (word, lang = 'english') => indexes[lang].get(word.normalize('NFKD')) ?? -1;
export const isWord = (word, lang = 'english') => indexOf(word, lang) >= 0;

export function normalizePhrase(text) {
  return text.normalize('NFKD').trim().toLowerCase().split(/\s+/).filter(Boolean).join(' ');
}

// Words as people read them. Japanese is written with a wide space.
export const showWords = (words, lang) => words.map((w) => w.normalize('NFC')).join(lang === 'japanese' ? '\u3000' : ' ');

// The language with the most words of the phrase; English when nothing matches.
export function detectLanguage(phrase) {
  const words = normalizePhrase(phrase).split(' ');
  let best = 'english';
  let top = 0;
  for (const id of Object.keys(LANGUAGES)) {
    const hits = words.filter((w) => indexes[id].has(w)).length;
    if (hits > top) { best = id; top = hits; }
  }
  return best;
}

const toBits = (data) => Array.from(data, (b) => b.toString(2).padStart(8, '0')).join('');
const fromBits = (bits) => Uint8Array.from(bits.match(/.{8}/g) ?? [], (b) => parseInt(b, 2));

// Any multiple of 32 bits. Wallets accept 128 to 256; shorter ones are only for study.
export function entropyToPhrase(entropy, lang = 'english') {
  if (!entropy.length || entropy.length % 4) throw new Error('entropy length');
  const bits = toBits(entropy) + toBits(sha256(entropy)).slice(0, entropy.length / 4);
  return showWords(bits.match(/.{11}/g).map((b) => LANGUAGES[lang].words[parseInt(b, 2)]), lang);
}

// Returns { ok, reason: 'count'|'word'|'checksum', count, badWords, lang, entropy, checksum, indexes }
export function checkPhrase(phrase, lang = detectLanguage(phrase)) {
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

export function translatePhrase(phrase, to) {
  const check = checkPhrase(phrase);
  return check.ok ? entropyToPhrase(check.entropy, to) : null;
}

const salt = (passphrase) => utf8ToBytes('mnemonic' + passphrase.normalize('NFKD'));
export function phraseToSeed(phrase, passphrase = '', rounds = 2048) {
  return pbkdf2(sha512, utf8ToBytes(normalizePhrase(phrase)), salt(passphrase), { c: rounds, dkLen: 64 });
}
export function phraseToSeedAsync(phrase, passphrase = '', rounds = 2048) {
  return pbkdf2Async(sha512, utf8ToBytes(normalizePhrase(phrase)), salt(passphrase), { c: rounds, dkLen: 64, asyncTick: 20 });
}

// Every word of the raw text with its position, so a page can replace one word and keep the rest.
export function splitWords(text) {
  return [...text.matchAll(/\S+/g)].map((m) => ({ word: normalizePhrase(m[0]), start: m.index, end: m.index + m[0].length }));
}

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
export function suggestWords(text, limit = 6, lang = 'english') {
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
const cards = Object.fromEntries([...SUITS].flatMap((s, i) => [...RANKS].map((r, j) => {
  const n = i * 13 + j;
  return [r + s, n < 32 ? n.toString(2).padStart(5, '0') : n < 48 ? (n - 32).toString(2).padStart(4, '0') : (n - 48).toString(2).padStart(2, '0')];
})));
const table = (symbols, bits) => Object.fromEntries([...symbols].map((s, i) => [s, bits[i]]));
const six = ['00', '01', '10', '11', '0', '1'];
export const ENTROPY_TYPES = Object.freeze({
  binary: { match: /[01]/g, bits: table('01', ['0', '1']), average: 1 },
  base6: { match: /[0-5]/g, bits: table('012345', six), average: 10 / 6 },
  dice: { match: /[1-6]/g, bits: table('612345', six), average: 10 / 6 },
  base10: { match: /[0-9]/g, bits: table('0123456789', ['000', '001', '010', '011', '100', '101', '110', '111', '0', '1']), average: 2.6 },
  hex: { match: /[0-9a-f]/g, bits: table('0123456789abcdef', [...Array(16)].map((_, i) => i.toString(2).padStart(4, '0'))), average: 4 },
  card: { match: /[a2-9tjqk][cdhs]/g, bits: cards, average: 232 / 52 },
});

export function detectEntropy(text) {
  const s = text.toLowerCase();
  const n = (type) => (s.match(ENTROPY_TYPES[type].match) ?? []).length;
  const all = n('hex');
  if (all && n('binary') === all) return 'binary';
  if (n('card') >= all / 2 && n('card')) return 'card';
  return ['dice', 'base6', 'base10'].find((type) => all && n(type) === all) ?? 'hex';
}

// words: 'raw' to use the bits as they are, or 12 to 24 to hash them with SHA-256 first.
// Returns details for the page and the phrase, or phrase '' while there are too few bits.
export function readEntropy(text, type = detectEntropy(text), words = 'raw', lang = 'english') {
  const kind = ENTROPY_TYPES[type];
  const events = text.toLowerCase().match(kind.match) ?? [];
  let bits = events.map((e) => kind.bits[e]).join('');
  const ignored = events.join('').length < text.replace(/\s/g, '').length;
  const info = { type, events: events.length, bits: bits.length, average: kind.average, binary: bits, ignored, weak: false, phrase: '' };
  if (!events.length) return info;
  if (words !== 'raw') {
    // The old tool hashes dice as 0-5 and cards as spaced suit symbols.
    const clean = type === 'dice' ? events.join('').replaceAll('6', '0')
      : type === 'card' ? events.map((e) => e[0].toUpperCase() + { c: '\u2663', d: '\u2666', h: '\u2665', s: '\u2660' }[e[1]]).join(' ')
      : (text.match(new RegExp(kind.match.source, 'gi')) ?? []).join('');
    const need = (Number(words) * 32) / 3;
    info.weak = bits.length < need;
    bits = toBits(sha256(utf8ToBytes(clean))).slice(0, need);
  } else info.weak = bits.length < 128;
  bits = bits.slice(bits.length % 32);
  if (bits) info.phrase = entropyToPhrase(fromBits(bits), lang);
  return info;
}

export function randomPhrase(count, lang = 'english') {
  const entropy = crypto.getRandomValues(new Uint8Array((count * 4) / 3));
  const phrase = entropyToPhrase(entropy, lang);
  entropy.fill(0);
  return phrase;
}

// ---------- three cards, any two of which hold the whole phrase ----------
// Same split as iancoleman/bip39, so cards made there can be compared here.
export function splitCards(phrase) {
  const words = phrase.split(/\s+/);
  const left = words.map((_, i) => i);
  const groups = [[], [], []];
  let seed = Math.abs(new DataView(sha256(utf8ToBytes(phrase)).buffer).getInt32(0)) % 2147483647;
  for (let g = 0; left.length; g = (g + 1) % 3) {
    seed = (seed * 16807) % 2147483647;
    groups[g].push(...left.splice(Math.floor((left.length * (seed - 1)) / 2147483646), 1));
  }
  return groups.map((hidden) => words.map((w, i) => (hidden.includes(i) ? 'XXXX' : w)).join(' '));
}
// Years to find the missing third of the words at ten billion tries a second.
export const cardYears = (count) => 2 ** ((count * 10) / 3) / 1e10 / 31557600;

// ---------- repair ----------
// Phrases that are one slip away from the typed one and pass the checksum. '?' marks a word that is not known.
export function* repairs(phrase, lang = detectLanguage(phrase.replaceAll('?', ''))) {
  const list = LANGUAGES[lang].words.map((w) => w.normalize('NFKD'));
  const words = normalizePhrase(phrase).split(' ').filter(Boolean);
  const seen = new Set();
  const test = (w, how) => {
    const text = w.join(' ');
    if (seen.has(text) || !checkPhrase(text, lang).ok) return null;
    seen.add(text);
    return { phrase: text, ...how };
  };
  const unknown = words.flatMap((w, i) => (indexOf(w, lang) < 0 ? [i] : []));
  if (unknown.length > 1) return;
  const replaceAt = function* (i, choices) {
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
    const near = words[unknown[0]] === '?' ? [] : suggestWords(words[unknown[0]], 20, lang).map((w) => w.normalize('NFKD'));
    yield* replaceAt(unknown[0], [...near, ...list]);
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

// Phrases with two unknown words at known places that pass the checksum: { phrase, words: [at, word, at, word] }, or null now and then so that a page can draw.
// Close spellings of a mistyped word come first. About one in 16 (12 words) to one in 256 (24 words) of 4.2 million pairs passes.
export function unknownPair(phrase, lang = detectLanguage(phrase.replaceAll('?', ''))) {
  const words = normalizePhrase(phrase).split(' ').filter(Boolean);
  const places = words.flatMap((w, i) => (indexOf(w, lang) < 0 ? [i] : []));
  return words.length >= 12 && words.length <= 24 && words.length % 3 === 0 && places.length === 2 ? { words, places, total: 2048 * 2048 / 2 ** (words.length / 3) } : null;
}
export function* pairRepairs(phrase, lang = detectLanguage(phrase.replaceAll('?', ''))) {
  const pair = unknownPair(phrase, lang);
  if (!pair) return;
  const { words, places: [a, b] } = pair;
  const list = LANGUAGES[lang].words.map((w) => w.normalize('NFKD'));
  const all = [...list.keys()];
  const order = (w) => [...new Set([...(w === '?' ? [] : suggestWords(w, 20, lang).map((x) => indexOf(x, lang)).filter((i) => i >= 0)), ...all])];
  const [first, second] = [order(words[a]), order(words[b])];
  const checksum = words.length / 3;
  const size = (words.length * 4) / 3;
  const bits = new Uint8Array(size + 1);
  const put = (at, index) => {
    for (let i = 0; i < 11; i++) {
      const n = at * 11 + i;
      const mask = 128 >> (n & 7);
      if ((index >> (10 - i)) & 1) bits[n >> 3] |= mask; else bits[n >> 3] &= ~mask;
    }
  };
  words.forEach((w, i) => { if (i !== a && i !== b) put(i, indexOf(w, lang)); });
  const entropy = bits.subarray(0, size);
  for (const x of first) {
    put(a, x);
    for (const y of second) {
      put(b, y);
      if (sha256(entropy)[0] >> (8 - checksum) === bits[size] >> (8 - checksum)) yield { phrase: words.with(a, list[x]).with(b, list[y]).join(' '), words: [a + 1, list[x], b + 1, list[y]] };
    }
    yield null;
  }
}

// The same seed as phraseToSeedAsync, made by the browser itself where it can. Many times faster, and several can run side by side.
export async function fastSeed(phrase, passphrase = '', rounds = 2048) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return phraseToSeedAsync(phrase, passphrase, rounds);
  const key = await subtle.importKey('raw', utf8ToBytes(normalizePhrase(phrase)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: salt(passphrase), iterations: rounds }, key, 512));
}
