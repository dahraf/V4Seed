// Cardano, Algorand, Polkadot, Kusama and TON: keys that do not follow BIP32 or SLIP-0010, and their addresses.
// Curves, key derivation steps and hashes come from vendor/. The rules and their sources are in docs/other-words.md.
import { Bip32PrivateKey } from '@stricahq/bip32ed25519';
import { HDKD, getPublicKey as srPublicKey, secretFromSeed } from '@scure/sr25519';
import { base32nopad, base58, base64, base64urlnopad, bech32 } from '@scure/base';
import { ed25519 } from '@noble/curves/ed25519.js';
import { blake2b } from '@noble/hashes/blake2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256, sha512, sha512_256 } from '@noble/hashes/sha2.js';
import { sha3_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { wordlist } from '@scure/bip39/wordlists/english.js';

import { isMoneroAddress, moneroRow } from './other-words.js';

const bytes = (...n: number[]) => Uint8Array.from(n);
const attempt = <T>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };

export function crc16(body: Uint8Array) {
  let crc = 0;
  for (const b of body) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}

// ---------- BIP32-Ed25519, used by Cardano wallets and by Ledger ----------

// The three ways from words to the first key, CIP-3: 'icarus' (nearly every Cardano wallet), 'trezor' and 'ledger'.
function masterKey(tree: Tree, master: string): Uint8Array {
  if (master === 'ledger') {
    const key = utf8ToBytes('ed25519 seed');
    const chain = hmac(sha256, key, concatBytes(bytes(1), tree.seed!));
    let both = hmac(sha512, key, tree.seed!);
    while (both[31] & 32) both = hmac(sha512, key, both);
    both[0] &= 248;
    both[31] = (both[31] & 127) | 64;
    return concatBytes(both, chain);
  }
  const key = pbkdf2(sha512, utf8ToBytes(tree.pass ?? ''), cardanoSalt(tree, master), { c: 4096, dkLen: 96 });
  return clamp(key);
}
function clamp(key: Uint8Array) {
  key[0] &= 248;
  key[31] = (key[31] & 31) | 64;
  return key;
}
function cardanoSalt(tree: Tree, master: string): Uint8Array {
  if (!tree.entropy) throw new Error('words needed');
  // Trezor counts the checksum byte of 24 words as part of the entropy. With fewer words it equals the usual way.
  return master === 'trezor' && tree.entropy.length === 32 ? concatBytes(tree.entropy, sha256(tree.entropy).slice(0, 1)) : tree.entropy;
}
// The same first key, made by the browser itself where it can, and kept with the tree. Many times faster in a long search.
export async function keepCardanoKey(tree: Tree, master = 'icarus') {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || master === 'ledger') return;
  try {
    const key = await subtle.importKey('raw', utf8ToBytes(tree.pass ?? ''), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: cardanoSalt(tree, master) as BufferSource, iterations: 4096 }, key, 768);
    (tree.kept ??= new Map()).set(`${master} m`, new Bip32PrivateKey(clamp(new Uint8Array(bits)) as any));
  } catch { /* rowAt makes it then */ }
}
// Neighbors share their parent, which is kept with the tree.
function extended(tree: Tree, master: string, path: string): Bip32PrivateKey {
  tree.kept ??= new Map();
  const id = `${master} ${path}`;
  if (tree.kept.has(id)) return tree.kept.get(id)!;
  const cut = path.lastIndexOf('/');
  const node = cut < 0 ? new Bip32PrivateKey(masterKey(tree, master)) : extended(tree, master, path.slice(0, cut)).derivePath(path.slice(cut + 1));
  if (path.split('/').length < 6) tree.kept.set(id, node);
  return node;
}

// ---------- Cardano ----------

function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (const b of data) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; }
  return ~c >>> 0;
}
function cborNumber(n: number) {
  if (n < 24) return bytes(n);
  if (n < 256) return bytes(24, n);
  if (n < 65536) return bytes(25, n >> 8, n & 255);
  return bytes(26, n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
}
// The old address, CIP-19 "Byron", as the Icarus and Yoroi wallets made it: Ae2...
function byron(xpub: Uint8Array) {
  const root = blake2b(sha3_256(concatBytes(bytes(0x83, 0, 0x82, 0, 0x58, 64), xpub, bytes(0xa0))), { dkLen: 28 });
  const body = concatBytes(bytes(0x83, 0x58, 28), root, bytes(0xa0, 0));
  return base58.encode(concatBytes(bytes(0x82, 0xd8, 24, 0x58, body.length), body, cborNumber(crc32(body))));
}
const isByron = (raw: Uint8Array | null) => raw?.length! > 40 && raw![0] === 0x82 && raw![1] === 0xd8 && raw![2] === 24 && raw![3] === 0x58 && raw![4] === 33 && bytesToHex(cborNumber(crc32(raw!.slice(5, 38)))) === bytesToHex(raw!.slice(38));

function cardano(tree: Tree, net: Network, form: string, path: string): KeyTexts {
  const master = net.master ?? 'icarus';
  const node = extended(tree, master, path);
  const xpub = node.toBip32PublicKey();
  const hash = xpub.toPublicKey().hash();
  let address;
  if (form === 'byron') address = byron(xpub.toBytes());
  else if (form === 'reward') address = bech32.encodeFromBytes('stake', concatBytes(bytes(0xe1), hash));
  else if (form === 'enterprise') address = bech32.encodeFromBytes('addr', concatBytes(bytes(0x61), hash));
  else {
    const steps = path.split('/');
    if (steps.length !== 6) throw new Error('path');
    const stake = extended(tree, master, [...steps.slice(0, 4), 2, 0].join('/')).toBip32PublicKey().toPublicKey().hash();
    address = bech32.encode('addr', bech32.toWords(concatBytes(bytes(1), hash, stake)), false);
  }
  const part = form === 'reward' ? 'stake' : 'addr';
  const write = (kind: string, data: Uint8Array) => bech32.encode(`${part}_${kind}`, bech32.toWords(data), false);
  return { address, publicKey: write('xvk', xpub.toBytes()), privateKey: write('xsk', node.toBytes()) };
}

// ---------- Algorand ----------

const algorandAddress = (pub: Uint8Array) => base32nopad.encode(concatBytes(pub, sha512_256(pub).slice(-4)));
// Algorand's own 25 words: the 32-byte key in 11-bit steps from the lowest bit, and one word as checksum.
export function algorandWords(key: Uint8Array) {
  const numbers = (data: Uint8Array) => { const out: number[] = []; let acc = 0; let bits = 0; for (const b of data) { acc |= b << bits; bits += 8; if (bits >= 11) { out.push(acc & 2047); acc >>= 11; bits -= 11; } } if (bits) out.push(acc); return out; };
  return [...numbers(key), numbers(sha512_256(key).slice(0, 2))[0]].map((n) => wordlist[n]).join(' ');
}
export function readAlgorandWords(words: string): Uint8Array | null {
  const list = words.split(' ');
  if (list.length !== 25) return null;
  const n = list.map((w) => wordlist.indexOf(w));
  if (n.includes(-1)) return null;
  const key = new Uint8Array(33);
  n.slice(0, 24).forEach((x, i) => { for (let b = 0; b < 11; b++) if ((x >> b) & 1) key[(i * 11 + b) >> 3] |= 1 << ((i * 11 + b) & 7); });
  return key[32] === 0 && algorandWords(key.slice(0, 32)) === words ? key.slice(0, 32) : null;
}

// ---------- Polkadot and its family ----------

// Polkadot, Kusama, Acala, Polymesh, and the general number, which Bittensor uses.
const SS58 = [0, 2, 10, 12, 42];

function ss58(prefix: number, pub: Uint8Array) {
  const body = concatBytes(bytes(prefix), pub);
  return base58.encode(concatBytes(body, blake2b(concatBytes(utf8ToBytes('SS58PRE'), body)).slice(0, 2)));
}
// Steps like //0 (hard) or /name (soft), as polkadot.js writes them.
function junction(text: string) {
  const out = new Uint8Array(32);
  if (/^\d{1,15}$/.test(text)) { let n = BigInt(text); for (let i = 0; i < 8; i++, n >>= 8n) out[i] = Number(n & 255n); return out; }
  const data = utf8ToBytes(text);
  if (data.length > 31) throw new Error('path');
  out.set(concatBytes(bytes(data.length << 2), data));
  return out;
}
function substrate(tree: Tree, prefix: number, path: string): KeyTexts {
  if (!tree.entropy) throw new Error('words needed');
  const seed = pbkdf2(sha512, tree.entropy, utf8ToBytes('mnemonic' + (tree.pass ?? '')), { c: 2048, dkLen: 64 }).slice(0, 32);
  let secret = secretFromSeed(seed);
  if (path !== 'm') for (const [, slash, name] of path.matchAll(/(\/\/?)([^/]+)/g)) secret = HDKD[slash === '//' ? 'secretHard' : 'secretSoft'](secret, junction(name));
  const pub = srPublicKey(secret);
  return { address: ss58(prefix, pub), publicKey: '0x' + bytesToHex(pub), privateKey: '0x' + bytesToHex(path === 'm' ? seed : secret) };
}

// ---------- TON ----------

// Hash and depth of the code of each wallet contract, and its fields before and after the public key.
// From @ton/ton 16.3.0 (MIT); a test compares the addresses it makes.
const TON_WALLETS: Record<string, { code: string, depth: number, before: string, tail: string }> = {
  v4r2: { code: 'feb5ff6820e2ff0d9483e7e0d62c817d846789fb4ae580c878866d959dabd5c0', depth: 7, before: '0000000029a9a317', tail: '0' },
  v5r1: { code: '20834b7b72b112147e1b2fb457b84e74d1a30f04f737d4f62a668e9552d2b72f', depth: 6, before: '1' + '0'.repeat(32) + (0x7fffff11).toString(2).padStart(32, '0'), tail: '0' },
  v3r2: { code: '84dafa449f98a6987789ba232358072bc0f76dc4524002a5d0918b9a75d2d599', depth: 0, before: '0000000029a9a317', tail: '' },
};
const toBits = (data: Uint8Array) => [...data].map((b) => b.toString(2).padStart(8, '0')).join('');
// A cell without references: two size bytes and the bits, closed with a 1 when they do not fill a byte.
function cell(bits: string, refs: { hash: Uint8Array, depth: number }[] = []) {
  const whole = Math.floor(bits.length / 8);
  const size = whole + Math.ceil(bits.length / 8);
  const full = bits.length % 8 ? (bits + '1').padEnd((whole + 1) * 8, '0') : bits;
  const depths = refs.flatMap((r) => [r.depth >> 8, r.depth & 255]);
  return sha256(concatBytes(bytes(refs.length, size), Uint8Array.from(full.match(/.{8}/g)!, (b) => parseInt(b, 2)), Uint8Array.from(depths), ...refs.map((r) => r.hash)));
}
const tonText = (hash: Uint8Array) => { const body = concatBytes(bytes(0x51, 0), hash); const sum = crc16(body); return base64urlnopad.encode(concatBytes(body, bytes(sum >> 8, sum & 255))); };
function tonAddress(form: string, pub: Uint8Array) {
  const { code, depth, before, tail } = TON_WALLETS[form];
  const data = cell((before.length === 16 ? toBits(hexToBytes(before)) : before) + toBits(pub) + tail);
  return tonText(cell('00110', [{ hash: hexToBytes(code), depth }, { hash: data, depth: 0 }]));
}

// ---------- the entry points ----------

export const OWN_FORMS: Record<string, string[]> = { ada: ['base', 'byron', 'enterprise', 'reward'], ton: ['v4r2', 'v5r1', 'v3r2'] };

// key: 32 bytes from SLIP-0010 or from the network's own words, if the path is of that kind.
export function ownRow(tree: Tree, net: Network, form: string, path: string, key: Uint8Array | null): KeyTexts {
  if (net.type === 'xmr') return moneroRow(key!);
  if (net.type === 'ada') return cardano(tree, net, form, path);
  if (net.type === 'dot' && !path.startsWith('m/')) return substrate(tree, Number(net.args[0]), path);
  // Ledger's Polkadot and Algorand apps take the first half of the derived key as a plain ed25519 key.
  const secretKey = net.master === 'ledger' ? extended(tree, 'ledger', path).toBytes().slice(0, 32) : key!;
  const pub = ed25519.getPublicKey(secretKey);
  const secret = net.type === 'algo' ? algorandWords(secretKey) : '0x' + bytesToHex(secretKey);
  if (net.type === 'algo') return { address: algorandAddress(pub), publicKey: bytesToHex(pub), privateKey: secret };
  if (net.type === 'dot') return { address: ss58(Number(net.args[0]), pub), publicKey: '0x' + bytesToHex(pub), privateKey: secret };
  return { address: tonAddress(form, pub), publicKey: bytesToHex(pub), privateKey: secret.slice(2) };
}

// Addresses of these networks: [{ type, form, address, prefix }], address as ownRow writes it.
export function readOwnAddress(s: string): { type: string, form: string, address: string, prefix?: number }[] {
  if (isMoneroAddress(s)) return [{ type: 'xmr', form: 'legacy', address: s }];
  if (/^(addr|stake)1/i.test(s)) {
    const low = s.toLowerCase();
    const x = ((s === low || s === s.toUpperCase()) && attempt(() => bech32.decode(low, 120))) as { prefix: string, words: number[] } | null;
    const raw = x && attempt(() => bech32.fromWords(x.words));
    const form = raw && ({ 'addr 1 57': 'base', 'addr 97 29': 'enterprise', 'stake 225 29': 'reward' } as Record<string, string | undefined>)[`${x!.prefix} ${raw[0]} ${raw.length}`];
    return form ? [{ type: 'ada', form, address: low }] : [];
  }
  if (/^[A-Z2-7]{58}$/.test(s)) {
    const raw = attempt(() => base32nopad.decode(s));
    if (raw && algorandAddress(raw.slice(0, 32)) === s) return [{ type: 'algo', form: 'legacy', address: s }];
  }
  const ton = /^0:[0-9a-f]{64}$/i.test(s) ? hexToBytes(s.slice(2).toLowerCase()) : /^[\w+/-]{48}$/.test(s) ? attempt(() => {
    const raw = base64.decode(s.replaceAll('-', '+').replaceAll('_', '/'));
    const good = [0x11, 0x51].includes(raw[0]) && raw[1] === 0 && crc16(raw.slice(0, 34)) === raw[34] * 256 + raw[35];
    return good ? raw.slice(2, 34) : null;
  }) : null;
  if (ton) return OWN_FORMS.ton.map((form) => ({ type: 'ton', form, address: tonText(ton) }));
  const raw = /^[1-9A-HJ-NP-Za-km-z]{46,70}$/.test(s) ? attempt(() => base58.decode(s)) : null;
  if (isByron(raw)) return [{ type: 'ada', form: 'byron', address: s }];
  // 42 is the common form of all networks of this family. Bittensor uses it, and other wallets show it too: 5...
  if (raw?.length === 35 && SS58.includes(raw[0]) && ss58(raw[0], raw.slice(1, 33)) === s)
    return (raw[0] === 42 ? [42, 0, 2] : [raw[0]]).map((prefix) => ({ type: 'dot', prefix, form: 'legacy', address: ss58(prefix, raw.slice(1, 33)) }));
  return [];
}
