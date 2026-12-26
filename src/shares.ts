// Backups in several parts: Seed XOR (Coldcard) and SLIP-0039 (Trezor).
import { randomBytes } from '@noble/hashes/utils.js';
import Slip39 from '../vendor/slip39-js/src/slip39.js';
import { WORD_LIST } from '../vendor/slip39-js/src/slip39_helper.js';
import { checkPhrase, entropyToPhrase, normalizePhrase } from './phrase.js';

const known = new Set(WORD_LIST);
const attempt = <T>(fn: () => T) => { try { return fn(); } catch { return null; } };

// ---------- Seed XOR ----------

const xor = (list: Uint8Array[]) => list.reduce((a, b) => a.map((x, i) => x ^ b[i]));

// Every part is a valid phrase of the same length, and all of them are needed. Null if the words are not valid.
export function splitXor(phrase: string, count: number) {
  const check = checkPhrase(phrase);
  if (!check.ok || ![12, 18, 24].includes(check.count) || !(count >= 2 && count <= 4)) return null;
  const parts = Array.from({ length: count - 1 }, () => randomBytes(check.entropy!.length));
  return [...parts, xor([check.entropy!, ...parts])].map((e) => entropyToPhrase(e, check.lang));
}
type Joined = { phrase?: string, secret?: Uint8Array, bad?: number };
// { phrase } or { bad: number of the first wrong part } or { bad: 0 } when the parts do not belong together.
export function joinXor(parts: string[]): Joined {
  const checks = parts.map((p) => checkPhrase(p));
  const bad = checks.findIndex((c) => !c.ok);
  if (bad >= 0) return { bad: bad + 1 };
  if (parts.length < 2 || checks.some((c) => c.count !== checks[0].count) || new Set(parts.map(normalizePhrase)).size < parts.length) return { bad: 0 };
  return { phrase: entropyToPhrase(xor(checks.map((c) => c.entropy!)), checks[0].lang) };
}

// ---------- SLIP-0039 ----------

export const isShare = (text: string) => { const words = normalizePhrase(text).split(' '); return words.length >= 20 && words.every((w) => known.has(w)) && Slip39.validateMnemonic(words.join(' ')); };
export const goodSharePassword = (text: string) => /^[\x20-\x7e]*$/.test(text);

// need-of-count shares of 16 to 32 bytes, in one group. The new, extendable kind that Trezor makes today.
export function splitSlip39(secret: Uint8Array, need: number, count: number, password = '') {
  if (!(need >= 1 && count >= need && count <= 16) || (need === 1 && count > 1)) return null;
  return Slip39.fromArray([...secret], { passphrase: password, threshold: 1, groups: [[need, count, '']] }).fromPath('r/0').mnemonics;
}
// The secret of enough shares, or { bad } as above.
export function joinSlip39(parts: string[], password = ''): Joined {
  const shares = parts.map(normalizePhrase);
  const bad = shares.findIndex((s) => !isShare(s));
  if (bad >= 0) return { bad: bad + 1 };
  const secret = attempt(() => Uint8Array.from(Slip39.recoverSecret(shares, password)));
  return secret ? { secret } : { bad: 0 };
}

// One part per line. Lines without a break in between are one part each.
export const readParts = (text: string) => text.split(/\r?\n/).map((l) => l.replace(/^\s*(?:\d+\s*[.):-]|[#•*-])\s*/, '').trim()).filter(Boolean);
