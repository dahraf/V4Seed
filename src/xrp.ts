// The secrets of XRP that are not words: the family seed (starts with s) and the eight rows of numbers of Xaman.
// Rules: XLS-12 for the numbers; the way from the 16 bytes to a key is that of ripple-keypairs. Hashes, curves and base58 come from vendor/.
import { base58xrp } from '@scure/base';
import { ed25519 } from '@noble/curves/ed25519.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex, concatBytes } from '@noble/hashes/utils.js';

export interface XrpSecret { raw: Uint8Array; edOnly: boolean }
export interface XrpRow { kind: 'secp256k1' | 'ed25519'; address: string; publicKey: string; privateKey: string }

const [SEED, SEED_ED] = [Uint8Array.of(0x21), Uint8Array.of(0x01, 0xe1, 0x4b)];
const sum = (body: Uint8Array) => sha256(sha256(body)).slice(0, 4);
const encode = (...parts: Uint8Array[]) => { const body = concatBytes(...parts); return base58xrp.encode(concatBytes(body, sum(body))); };

function readFamilySeed(text: string): XrpSecret | null {
  if (!/^s[1-9A-HJ-NP-Za-km-z]{25,31}$/.test(text)) return null;
  let raw: Uint8Array;
  try { raw = base58xrp.decode(text); } catch { return null; }
  const body = raw.slice(0, -4);
  if (bytesToHex(sum(body)) !== bytesToHex(raw.slice(-4))) return null;
  const head = [SEED, SEED_ED].find((h) => body.length === h.length + 16 && h.every((b, i) => body[i] === b));
  return head ? { raw: body.slice(head.length), edOnly: head === SEED_ED } : null;
}

// Eight rows of six digits, with or without their letters A to H. The sixth digit checks the five before it and the place of the row.
// { rows }: the numbers (1 to 8) of the rows that are wrong.
export function readXrpSecret(text: string): XrpSecret | { rows: number[] } | null {
  const seed = readFamilySeed(text.trim());
  if (seed) return seed;
  const plain = text.replace(/(^|[\s,;])[A-Ha-h][.:)]?(?=\s*\d)/g, '$1').replace(/[\s,;-]/g, '');
  if (!/^\d{48}$/.test(plain)) return null;
  const list = plain.match(/\d{6}/g)!.map((x) => [Number(x.slice(0, 5)), Number(x[5])] as const);
  const rows = list.flatMap(([n, check], i) => (n > 0xffff || (n * (i * 2 + 1)) % 9 !== check ? [i + 1] : []));
  return rows.length ? { rows } : { raw: Uint8Array.from(list.flatMap(([n]) => [n >> 8, n & 255])), edOnly: false };
}
export const xrpNumbers = (raw: Uint8Array) => Array.from({ length: 8 }, (_, i) => { const n = raw[i * 2]! * 256 + raw[i * 2 + 1]!; return `${String(n).padStart(5, '0')}${(n * (i * 2 + 1)) % 9}`; });
export const xrpSeed = (raw: Uint8Array, ed: boolean) => encode(ed ? SEED_ED : SEED, raw);

const number = (n: number) => { const out = new Uint8Array(4); new DataView(out.buffer).setUint32(0, n); return out; };
const half = (...parts: Uint8Array[]) => sha512(concatBytes(...parts)).slice(0, 32);
const { Fn, BASE } = secp256k1.Point;
// The first hash that is a key of the curve. The very first one nearly always is.
function scalar(...parts: Uint8Array[]) {
  for (let i = 0; ; i++) { const raw = half(...parts, number(i)); if (secp256k1.utils.isValidSecretKey(raw)) return Fn.fromBytes(raw); }
}
// The same secret opens two accounts, one for each curve. Wallets do not agree on which one they show, so both are given.
export function xrpRows({ raw, edOnly }: XrpSecret): XrpRow[] {
  const row = (kind: XrpRow['kind'], pub: Uint8Array, priv: Uint8Array): XrpRow => ({ kind, address: encode(Uint8Array.of(0), ripemd160(sha256(pub))), publicKey: bytesToHex(pub), privateKey: bytesToHex(priv) });
  const edKey = half(raw);
  const ed = row('ed25519', concatBytes(Uint8Array.of(0xed), ed25519.getPublicKey(edKey)), edKey);
  if (edOnly) return [ed];
  const root = scalar(raw);
  const key = Fn.toBytes(Fn.add(root, scalar(BASE.multiply(root).toBytes(true), number(0))));
  return [row('secp256k1', secp256k1.getPublicKey(key), key), ed];
}
