// Long searches: several unknown words, words in the wrong order, passwords made from remembered pieces, and damaged private keys.
// Every search is a fixed list cut into numbered blocks, so it can go on later from the block where it stopped.
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { LANGUAGES, detectLanguage, indexOf, normalizePhrase, suggestWords } from './phrase.js';
import { keyRow } from './engine.js';

const plain: Record<string, string[]> = {};
const listOf = (lang: string) => (plain[lang] ??= LANGUAGES[lang].words.map((w) => w.normalize('NFKD')));
const product = (list: number[]) => list.reduce((a, b) => a * b, 1);

// Numbers of the list words that a typed word can stand for: '?' any word, 'ab?' a word that begins with ab, else close spellings first and then all.
export function choicesFor(word: string, lang: string): number[] {
  const list = listOf(lang);
  const all = [...list.keys()];
  if (word === '?') return all;
  if (word.endsWith('?')) return all.filter((i) => list[i].startsWith(word.slice(0, -1)));
  return [...new Set([...suggestWords(word, 20, lang).map((x) => indexOf(x, lang)).filter((i) => i >= 0), ...all])];
}
// The language is told by the words that are complete.
export const languageOf = (phrase: string) => detectLanguage(normalizePhrase(phrase).split(' ').filter((w) => !w.includes('?')).join(' '));

// Writes 11-bit word numbers into bytes and compares the checksum.
function packer(count: number) {
  const size = (count * 4) / 3;
  const cut = 8 - count / 3;
  const bits = new Uint8Array(size + 1);
  const entropy = bits.subarray(0, size);
  return {
    put(at: number, index: number) {
      for (let i = 0; i < 11; i++) {
        const n = at * 11 + i;
        const mask = 128 >> (n & 7);
        if ((index >> (10 - i)) & 1) bits[n >> 3] |= mask; else bits[n >> 3] &= ~mask;
      }
    },
    fits: () => sha256(entropy)[0] >> cut === bits[size] >> cut,
  };
}

// A phrase that passes the checksum, and the words that were put in.
export interface Try { phrase: string; block: number; changed: [place: number, word: string][] }
type Tries = Generator<Try | null, void, void>;

// ---------- unknown words ----------

// Up to three unknown words at known places, or up to two when a place is not known (the phrase is then one or two words short).
// Returns { lang, unknown, floating, layouts, blocks, total } or null. total: how many phrases pass the checksum, on average.
export function wordPlan(phrase: string, lang = languageOf(phrase)) {
  const words = normalizePhrase(phrase).split(' ').filter(Boolean);
  const unknown = words.filter((w) => indexOf(w, lang) < 0).length;
  const floating = (3 - (words.length % 3)) % 3;
  const count = words.length + floating;
  if (count < 12 || count > 24 || !(unknown + floating) || unknown + floating > (floating ? 2 : 3)) return null;
  let texts = [words];
  for (let i = 0; i < floating; i++) texts = [...new Map(texts.flatMap((w) => Array.from({ length: w.length + 1 }, (_, at) => w.toSpliced(at, 0, '?'))).map((w): [string, string[]] => [w.join(' '), w])).values()];
  const choices = new Map<string, number[]>();
  for (const w of [...words, '?']) if (indexOf(w, lang) < 0 && !choices.has(w)) choices.set(w, choicesFor(w, lang));
  if ([...choices.values()].some((c) => !c.length)) return null;
  const layouts = texts.map((w) => {
    const places = w.flatMap((x, i) => (indexOf(x, lang) < 0 ? [i] : []));
    const sizes = places.map((p) => choices.get(w[p])!.length);
    return { words: w, places, sizes, blocks: product(sizes.slice(0, -1)) };
  });
  return { lang, unknown, floating, layouts, choices, count, blocks: layouts.reduce((a, l) => a + l.blocks, 0), total: layouts.reduce((a, l) => a + product(l.sizes), 0) / 2 ** (count / 3) };
}
// Yields { phrase, block, changed: [[place, word]] }, and null after each block so that a page can draw.
export function* wordTries(plan: NonNullable<ReturnType<typeof wordPlan>>, from = 0): Tries {
  const list = listOf(plan.lang);
  let first = 0;
  for (const { words, places, sizes, blocks } of plan.layouts) {
    const pack = packer(words.length);
    words.forEach((w, i) => { if (!places.includes(i)) pack.put(i, indexOf(w, plan.lang)); });
    const options = places.map((p) => plan.choices.get(words[p])!);
    for (let b = Math.max(0, from - first); b < blocks; b++) {
      const now: number[] = [];
      for (let i = places.length - 2, rest = b; i >= 0; i--) { now[i] = options[i][rest % sizes[i]]; rest = Math.floor(rest / sizes[i]); }
      now.forEach((x, i) => pack.put(places[i], x));
      const last = places.at(-1)!;
      for (const x of options.at(-1)!) {
        pack.put(last, x);
        if (!pack.fits()) continue;
        const changed = [...now, x].map((n, i): [number, string] => [places[i] + 1, list[n]]);
        const out = [...words];
        for (const [at, w] of changed) out[at - 1] = w;
        yield { phrase: out.join(' '), block: first + b, changed };
      }
      yield null;
    }
    first += blocks;
  }
}

// ---------- the right words in the wrong order ----------

const TAIL = 5; // words that change inside one block
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
export const MAX_LOOSE = 12;
// fixed: numbers of the words whose place is right, from 1. Returns null if the words cannot be sorted out this way.
export function orderPlan(phrase: string, fixed: number[] = [], lang = languageOf(phrase)) {
  const words = normalizePhrase(phrase).split(' ').filter(Boolean);
  if (words.length < 12 || words.length > 24 || words.length % 3 || words.some((w) => indexOf(w, lang) < 0)) return null;
  if (fixed.some((n) => !(n >= 1 && n <= words.length))) return null;
  const loose = [...words.keys()].filter((i) => !fixed.includes(i + 1));
  if (loose.length < 2 || loose.length > MAX_LOOSE) return null;
  const same = [...new Set(loose.map((i) => words[i]))].map((w) => factorial(loose.filter((i) => words[i] === w).length));
  const tail = Math.min(TAIL, loose.length);
  return { lang, words, loose, tail, count: words.length, blocks: factorial(loose.length) / factorial(tail), total: factorial(loose.length) / product(same) / 2 ** (words.length / 3) };
}
export function* orderTries(plan: NonNullable<ReturnType<typeof orderPlan>>, from = 0): Tries {
  const { words, loose, tail } = plan;
  const pack = packer(words.length);
  const index = words.map((w) => indexOf(w, plan.lang));
  words.forEach((_, i) => pack.put(i, index[i]));
  const head = loose.length - tail;
  const order: number[] = []; // order[n]: which typed word stands in the n-th loose place
  // Equal words keep their order, so that no phrase is tried twice.
  const early = loose.map((i, n) => loose.slice(0, n).findLastIndex((j) => words[j] === words[i]));
  const allowed = (n: number, used: number[]) => early[n] < 0 || used.includes(early[n]);
  for (let b = from; b < plan.blocks; b++) {
    const left = [...loose.keys()];
    let rest = b;
    let ok = true;
    order.length = 0;
    for (let i = 0; i < head; i++) {
      const size = plan.blocks / product(Array.from({ length: i + 1 }, (_, k) => loose.length - k));
      const n = left.splice(Math.floor(rest / size), 1)[0];
      rest %= size;
      ok &&= allowed(n, order);
      order.push(n);
    }
    if (ok) {
      order.forEach((n, i) => pack.put(loose[i], index[loose[n]]));
      const walk = function* (pool: number[]): Tries {
        if (!pool.length) {
          if (!pack.fits()) return;
          const out = [...words];
          order.forEach((n, i) => { out[loose[i]] = words[loose[n]]; });
          return yield { phrase: out.join(' '), block: b, changed: [] };
        }
        for (const n of pool) {
          if (!allowed(n, order)) continue;
          pack.put(loose[order.length], index[loose[n]]);
          order.push(n);
          yield* walk(pool.filter((x) => x !== n));
          order.pop();
        }
      };
      yield* walk(left);
    }
    yield null;
  }
}

// ---------- passwords from remembered pieces ----------

export const MAX_PIECES = 6;
const JOINERS = ['', ' ', '-', '_', '.'];
const latin = (text: string) => text.replace(/[۰-۹٠-٩]/g, (d) => (d.charCodeAt(0) & 15) as unknown as string);
function spellings(piece: string) {
  const low = piece.toLowerCase();
  const cap = low.replace(/^./u, (c) => c.toUpperCase());
  const short = /^(19|20|13|14)\d\d$/.test(latin(piece)) ? [latin(piece).slice(2)] : [];
  return [...new Set([piece, low, cap, piece.toUpperCase(), latin(piece), ...short])];
}
// Whole guesses first, then every order of one or more pieces, in each spelling and with each joiner. Returns { guesses, total }: guesses() starts the list again.
export function passwordPlan(text: string, mix?: boolean): { total: number, guesses(): Generator<string, void, void> } | null {
  const lines = [...new Set(text.split(/\r?\n/).filter(Boolean))];
  if (!mix) return { total: lines.length, *guesses() { yield* lines; } };
  const pieces = [...new Set(lines.map((x) => x.trim()).filter(Boolean))];
  if (pieces.length > MAX_PIECES) return null;
  const forms = pieces.map(spellings);
  const orders: number[][] = [[]];
  for (let i = 0; i < orders.length; i++) for (const n of pieces.keys()) if (!orders[i].includes(n)) orders.push([...orders[i], n]);
  orders.shift(); // the shortest come first
  const total = lines.length + orders.reduce((a, o) => a + product(o.map((n) => forms[n].length)) * (o.length > 1 ? JOINERS.length : 1), 0);
  return { total, *guesses() {
    yield* lines;
    for (const joiner of JOINERS) for (const o of orders) {
      if (joiner && o.length < 2) continue;
      const pick = function* (i: number, parts: string[]): Generator<string, void, void> {
        if (i === o.length) return yield parts.join(joiner);
        for (const form of forms[o[i]]) yield* pick(i + 1, [...parts, form]);
      };
      yield* pick(0, []);
    }
  } };
}

// ---------- continuing later ----------

// The number a visitor writes down: the block, and four digits that show whether the search is the same one.
// They come from the address, the path and the size of the search, never from words or guesses.
const mark = (about: unknown) => bytesToHex(sha256(utf8ToBytes(JSON.stringify(about)))).slice(0, 4);
export const resumeCode = (block: number, about: unknown) => `${block}-${mark(about)}`;
export function readResume(text: string, about: unknown) {
  const s = latin(text.trim().toLowerCase());
  if (!s) return 0;
  const found = /^(\d{1,15})-([0-9a-f]{4})$/.exec(s);
  return found && found[2] === mark(about) ? Number(found[1]) : NaN;
}

// ---------- a damaged private key ----------

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const digit = new Map([...ALPHABET].map((c, i) => [c, BigInt(i)]));
const powers = Array.from({ length: 60 }, (_, i) => 58n ** BigInt(i));
export const MAX_HOLES = 4;
export interface Damaged { kind: 'base58' | 'hex'; text: string; holes: number[] } // holes: places of '?'
type FoundKey = { kind: 'sealed', text: string } | { kind: 'wif', text: string, version: number } | { kind: 'hex', text: string, row: KeyTexts, net: Network };

// '5…' 'K…' 'L…' WIF keys and '6P…' BIP38 keys carry a checksum of 32 bits, so the right one is known without an address.
const SHAPES: Record<number, [size: number, fits: (v: bigint) => boolean]> = { 51: [37, (v) => v >= 0n], 52: [38, (v) => ((v >> 32n) & 255n) === 1n], 58: [43, (v) => { const top = v >> 328n; return top === 0x142n || top === 0x143n; }] };
function keyOf(text: string, v: bigint): FoundKey | null {
  const [size, fits] = SHAPES[text.length] ?? [];
  if (!size || v >> BigInt(size * 8 - 8) === 0n && size !== 43 || v >> BigInt(size * 8) || !fits!(v)) return null;
  const raw = hexToBytes(v.toString(16).padStart(size * 2, '0'));
  const sum = sha256(sha256(raw.subarray(0, -4)));
  for (let i = 0; i < 4; i++) if (sum[i] !== raw[size - 4 + i]) return null;
  if (size === 43) return { kind: 'sealed', text };
  return secp256k1.utils.isValidSecretKey(raw.slice(1, 33)) ? { kind: 'wif', text, version: raw[0] } : null;
}
const read = (text: string) => { let v = 0n; for (const c of text) { const d = digit.get(c); if (d === undefined) return null; v = v * 58n + d; } return keyOf(text, v); };

// What is typed, or null.
export function readDamaged(typed: string): Damaged | null {
  const text = typed.replace(/\s+/g, '');
  const holes = [...text].flatMap((c, i) => (c === '?' ? [i] : []));
  if (holes.length > MAX_HOLES) return null;
  const bare = text.replace(/^0x/i, '');
  if (/^[0-9a-f?]{64}$/i.test(bare)) return { kind: 'hex', text: bare.toLowerCase(), holes: [...bare].flatMap((c, i) => (c === '?' ? [i] : [])) };
  return /^[\w?]{50,59}$/.test(text) && (!holes.length || SHAPES[text.length]) ? { kind: 'base58', text, holes } : null;
}
// How many tries at most.
export function damageSize({ kind, text, holes }: Damaged) {
  if (holes.length) return (kind === 'hex' ? 16 : 58) ** holes.length;
  return kind === 'hex' ? 64 * 15 + 1 : 58 * text.length * 2 + (57 ** 2 * text.length * (text.length - 1)) / 2;
}
// Yields the number of tries now and then, and returns the key or null: { kind: 'wif' | 'sealed', text, version } or { kind: 'hex', text, row, net }.
// targets: what recognize() says of the address. Hex has no checksum, so it needs one.
export function* fixKey(damaged: Damaged, targets: Target[] = []): Generator<number, FoundKey | null, void> {
  const { kind, text, holes } = damaged;
  const places = [...new Map(targets.map((x): [string, Target] => [[x.net.type, x.net.args, x.net.v, x.net.hrp, x.form, x.address].join(), x])).values()];
  let done = 0;
  if (kind === 'hex') {
    const test = (s: string): FoundKey | null => {
      const priv = hexToBytes(s);
      if (!secp256k1.utils.isValidSecretKey(priv)) return null;
      for (const { net, form, address } of places) { const row = keyRow(net, form, priv); if (row?.address === address) return { kind: 'hex', text: s, row, net }; }
      return null;
    };
    const tries = function* () {
      if (!holes.length) { yield text; for (let i = 0; i < 64; i++) for (let d = 0; d < 16; d++) if (d.toString(16) !== text[i]) yield text.slice(0, i) + d.toString(16) + text.slice(i + 1); return; }
      for (let n = 0; n < 16 ** holes.length; n++) { const s = [...text]; holes.forEach((h, i) => { s[h] = ((n >> (4 * i)) & 15).toString(16); }); yield s.join(''); }
    };
    for (const s of tries()) { const hit = test(s); if (hit) return hit; if (++done % 16 === 0) yield done; }
    return null;
  }
  const weight = (i: number, length = text.length) => powers[length - 1 - i];
  if (holes.length) {
    let base = 0n;
    for (const c of text) { const d = c === '?' ? 0n : digit.get(c); if (d === undefined) return null; base = base * 58n + d; }
    const walk = function* (k: number, v: bigint, s: string): Generator<number, FoundKey | null, void> {
      for (let d = 0; d < 58; d++) {
        const now = v + BigInt(d) * weight(holes[k]);
        const name = s.slice(0, holes[k]) + ALPHABET[d] + s.slice(holes[k] + 1);
        if (k + 1 < holes.length) { const hit = yield* walk(k + 1, now, name); if (hit) return hit; continue; }
        done++;
        const hit = keyOf(name, now);
        if (hit) return hit;
      }
      if (k + 1 === holes.length && done % 5800 === 0) yield done;
      return null;
    };
    return yield* walk(0, base, text);
  }
  // One slip: as typed, a wrong, missing or extra character, or two neighbors swapped. Then two wrong characters.
  const slips = function* () {
    yield text;
    for (let i = 0; i < text.length; i++) for (const c of ALPHABET) yield text.slice(0, i) + c + text.slice(i + 1);
    for (let i = 0; i < text.length; i++) yield text.slice(0, i) + text.slice(i + 1);
    for (let i = 0; i + 1 < text.length; i++) yield text.slice(0, i) + text[i + 1] + text[i] + text.slice(i + 2);
    for (let i = 0; i <= text.length; i++) for (const c of ALPHABET) yield text.slice(0, i) + c + text.slice(i);
  };
  for (const s of slips()) { const hit = read(s); if (hit) return hit; if (++done % 2000 === 0) yield done; }
  const digits = [...text].map((c) => digit.get(c));
  if (!SHAPES[text.length] || digits.filter((d) => d === undefined).length > 2) return null;
  const base = digits.reduce<bigint>((v, d) => v * 58n + (d ?? 0n), 0n);
  const bad = digits.flatMap((d, i) => (d === undefined ? [i] : []));
  for (let i = 0; i < text.length; i++) for (let j = i + 1; j < text.length; j++) {
    if (bad.some((b) => b !== i && b !== j)) continue;
    const rest = base - (digits[i] ?? 0n) * weight(i) - (digits[j] ?? 0n) * weight(j);
    for (let a = 0; a < 58; a++) {
      const part = rest + BigInt(a) * weight(i);
      for (let b = 0; b < 58; b++) {
        const v = part + BigInt(b) * weight(j);
        if (!SHAPES[text.length][1](v)) continue;
        const hit = keyOf(text.slice(0, i) + ALPHABET[a] + text.slice(i + 1, j) + ALPHABET[b] + text.slice(j + 1), v);
        if (hit) return hit;
      }
    }
    done += 58 * 58;
    yield done;
  }
  return null;
}
