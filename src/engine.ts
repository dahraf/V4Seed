// Keys and addresses for every network. Pure functions: no DOM, no storage, no network access.
// Hashes, curves and encodings come from vendor/. This file only joins them the way each network's rules say.
import { HDKey } from '@scure/bip32';
import { base58, bech32, bech32m, createBase58check, base32nopad, base64 } from '@scure/base';
import { secp256k1, schnorr } from '@noble/curves/secp256k1.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { p256 } from '@noble/curves/nist.js';
import { eddsa } from '@noble/curves/abstract/edwards.js';
import { sha224, sha256, sha512, sha512_256 } from '@noble/hashes/sha2.js';
import { blake256 } from '@noble/hashes/blake1.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { keccak_256, sha3_256 } from '@noble/hashes/sha3.js';
import { blake2b } from '@noble/hashes/blake2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { bytesToHex, hexToBytes, utf8ToBytes, concatBytes } from '@noble/hashes/utils.js';
import groestl from 'groestl-hash-js';
import { crc32 } from './other-words.js';
import { OWN_FORMS, crc16, ownRow } from './chains.js';

const bytes = (...n: number[]) => Uint8Array.from(n);
const hash160 = (b: Uint8Array) => ripemd160(sha256(b));
const check58 = createBase58check(sha256);
const groestl2 = (b: Uint8Array): Uint8Array => Uint8Array.from(groestl.groestl_2(Array.from(b), 1, 1));
// Base58 with the checksum of the network: Groestlcoin has its own, every other one uses SHA-256 twice.
export const base58Of = (net?: Network | null) => (net?.type !== 'grs' ? check58 : {
  encode: (raw: Uint8Array) => base58.encode(withSum(raw, groestl2(raw))),
  decode: (text: string) => { const all = base58.decode(text); const raw = all.slice(0, -4); if (all.length < 5 || groestl2(raw).slice(0, 4).some((b, i) => b !== all[raw.length + i])) throw new Error('checksum'); return raw; },
});
const withSum = (b: Uint8Array, sum: Uint8Array) => concatBytes(b, sum.slice(0, 4));
const version = (v: number) => (v > 255 ? bytes(v >> 8, v & 255) : bytes(v));

// ---------- extended keys ----------

const DEFAULT_X = [0x0488ade4, 0x0488b21e];
const versionsOf = (x: number[]) => ({ private: x[0], public: x[1] });

// Which extended key prefix belongs to an address form, e.g. zprv for native segwit.
export function keyVersions(net: Network, form: string): number[] {
  return ({ wrapped: net.y, segwit: net.z, wrappedScript: net.Y, script: net.Z } as Record<string, number[] | undefined>)[form] ?? net.x;
}

function reversion(text: string, x: number, net: Network) {
  const raw = check58.decode(text).slice();
  new DataView(raw.buffer, raw.byteOffset).setUint32(0, x, false);
  return net.type === 'grs' ? base58.encode(withSum(raw, groestl2(raw))) : check58.encode(raw);
}

export function extendedKeys(node: HDKey, net: Network, form: string) {
  const x = keyVersions(net, form);
  return {
    xprv: node.privateKey ? reversion(node.privateExtendedKey, x[0], net) : null,
    xpub: reversion(node.publicExtendedKey, x[1], net),
  };
}

// Reads any extended key the network knows (xprv, ypub, Ltpv...). Returns { node, form } or null.
export function parseExtendedKey(text: string, net: Network): { node: HDKey, form: string } | null {
  let raw: Uint8Array;
  try {
    const all = base58.decode(text.trim());
    raw = all.slice(0, -4);
    const sum = net.type === 'grs' ? groestl2(raw) : sha256(sha256(raw));
    if (raw.length !== 78 || all.slice(-4).some((b, i) => b !== sum[i])) return null;
  } catch {
    return null;
  }
  const found = new DataView(raw.buffer, raw.byteOffset).getUint32(0, false);
  const forms: [string, number[] | undefined][] = [['legacy', net.x], ['wrapped', net.y], ['segwit', net.z], ['wrappedScript', net.Y], ['script', net.Z], ['legacy', DEFAULT_X]];
  const match = forms.find(([, x]) => x?.includes(found));
  if (!match) return null;
  try {
    return { node: HDKey.fromExtendedKey(check58.encode(raw), versionsOf(match[1]!)), form: match[0] };
  } catch {
    return null;
  }
}

// ---------- other key trees ----------

const u32 = (n: number) => bytes(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
const steps = (path: string) => path.split('/').slice(1).map((s) => (s.endsWith("'") ? Number(s.slice(0, -1)) + 0x80000000 : Number(s)));

// SLIP-0010 for ed25519: every step is hardened.
function deriveEd25519(seed: Uint8Array, path: string): Uint8Array {
  let I = hmac(sha512, utf8ToBytes('ed25519 seed'), seed);
  for (const n of steps(path)) {
    if (n < 0x80000000) throw new Error('ed25519 needs hardened steps');
    I = hmac(sha512, I.slice(32), concatBytes(bytes(0), I.slice(0, 32), u32(n)));
  }
  return I.slice(0, 32);
}

// Three Solana forms are not SLIP-0010. solana-keygen without a path uses the first half of the seed, written here as "m".
// Exodus and the old Sollet wallet use a BIP32 key, which their unhardened steps show.
function edKey(tree: Tree, net: Network, path: string): Uint8Array {
  if (net.type === 'sol' && path === 'm') return tree.seed!.slice(0, 32);
  if (net.type === 'sol' && /^m(\/44')?\/501'\/\d+'\/\d+\/\d+$/.test(path)) {
    const node = tree.root!.derive(path);
    const key = node.privateKey!.slice();
    node.wipePrivateData();
    return key;
  }
  return deriveEd25519(tree.seed!, path);
}

// NIST P-256 tree. Elastos starts from BIP32's key "Bitcoin seed", NEO and Ontology from SLIP-0010's.
function deriveP256(seed: Uint8Array, path: string, label: string): Uint8Array {
  const { Fn } = p256.Point;
  let I = hmac(sha512, utf8ToBytes(label), seed);
  let key = I.slice(0, 32);
  let chain = I.slice(32);
  for (const n of steps(path)) {
    const data = n >= 0x80000000 ? concatBytes(bytes(0), key) : p256.getPublicKey(key, true);
    I = hmac(sha512, chain, concatBytes(data, u32(n)));
    key = Fn.toBytes(Fn.add(Fn.fromBytes(I.slice(0, 32)), Fn.fromBytes(key)));
    if (!p256.utils.isValidSecretKey(key)) throw new Error('unusable index');
    chain = I.slice(32);
  }
  return key;
}

const nanoCurve = eddsa(ed25519.Point, blake2b, {
  adjustScalarBytes: (b: any) => { b[0] &= 248; b[31] &= 127; b[31] |= 64; return b; },
});

// ---------- encodings ----------

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const ALPHABETS: Record<string, string> = {
  btc: B58,
  xrp: 'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz',
  swtc: 'jpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65rkm8oFqi1tuvAxyz',
  csc: 'cpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2brdeCg65jkm8oFqi1tuvAxyz',
};
const realphabet = (text: string, to: string) => [...text].map((c) => to[B58.indexOf(c)]).join('');
const bech = (hrp: string, data: Uint8Array) => bech32.encodeFromBytes(hrp, data);
const segwit = (hrp: string, v: number, program: Uint8Array) => (v ? bech32m : bech32).encode(hrp, [v, ...bech32.toWords(program)]);

// chainId is only for networks that adopted ERC-1191 checksums (Rootstock: 30).
export function toChecksumAddress(hex40: string, chainId?: number) {
  const lower = hex40.toLowerCase();
  const hash = bytesToHex(keccak_256(utf8ToBytes(chainId ? `${chainId}0x${lower}` : lower)));
  let out = '0x';
  for (let i = 0; i < 40; i++) out += parseInt(hash[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  return out;
}

const CASH: Record<string, string> = { bch: 'bitcoincash', slp: 'simpleledger', xec: 'ecash', kas: 'kaspa' };
// True if this is a one-key address of that network, checksum included.
export function isCashAddress(type: string, body: string) {
  const words = [...body].slice(0, -8).map((c) => 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.indexOf(c));
  try { return cashAddress(CASH[type], bech32.fromWords(words).slice(1)) === `${CASH[type]}:${body}`; } catch { return false; }
}
// CashAddr, https://reference.cash/protocol/blockchain/encoding/cashaddr
function cashAddress(prefix: string, hash: Uint8Array) {
  const words = bech32.toWords(concatBytes(bytes(0), hash));
  let c = 1n;
  for (const d of [...[...prefix].map((x) => x.charCodeAt(0) & 31), 0, ...words, 0, 0, 0, 0, 0, 0, 0, 0]) {
    const top = c >> 35n;
    c = ((c & 0x07ffffffffn) << 5n) ^ BigInt(d);
    [0x98f2bc8e61n, 0x79b76d99e2n, 0xf33e5fb3c4n, 0xae2eabe2a8n, 0x1e4f43e470n].forEach((g, i) => { if ((top >> BigInt(i)) & 1n) c ^= g; });
  }
  c ^= 1n;
  const sum = Array.from({ length: 8 }, (_, i) => Number((c >> BigInt(5 * (7 - i))) & 31n));
  return `${prefix}:` + [...words, ...sum].map((w) => 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'[w]).join('');
}

// Stellar strkey: version byte, payload, CRC16-XModem (little-endian), base32.
function strkey(v: number, data: Uint8Array) {
  const body = concatBytes(bytes(v), data);
  const crc = crc16(body);
  return base32nopad.encode(concatBytes(body, bytes(crc & 255, crc >> 8)));
}

function nanoAddress(pub: Uint8Array) {
  const abc = '13456789abcdefghijkmnopqrstuwxyz';
  const encode = (data: Uint8Array, length: number) => {
    let n = BigInt('0x' + bytesToHex(data));
    let s = '';
    for (let i = 0; i < length; i++, n >>= 5n) s = abc[Number(n & 31n)] + s;
    return s;
  };
  return 'nano_' + encode(pub, 52) + encode(blake2b(pub, { dkLen: 5 }).reverse(), 8);
}

function zooAddress(pub: Uint8Array) {
  const sum = sha3_256(concatBytes(pub, utf8ToBytes('ZBC')));
  return ['ZBC', ...base32nopad.encode(concatBytes(pub, sum.slice(0, 3))).match(/.{8}/g)!].join('_');
}

// Nimiq writes 20 bytes in its own base32 with two check digits, as an IBAN does.
function nimiqAddress(hash: Uint8Array) {
  const text = bech32.toWords(hash).map((n) => '0123456789ABCDEFGHJKLMNPQRSTUVXY'[n]).join('');
  const digits = [...text, 'N', 'Q', '0', '0'].map((c) => (/\d/.test(c) ? c : c.charCodeAt(0) - 55)).join('');
  return ['NQ' + String(98n - (BigInt(digits) % 97n)).padStart(2, '0'), ...text.match(/.{4}/g)!].join(' ');
}
// Internet Computer: the account of the key's principal, without a subaccount.
function icpAccount(full: Uint8Array) {
  const principal = concatBytes(sha224(concatBytes(hexToBytes('3056301006072a8648ce3d020106052b8104000a034200'), full)), bytes(2));
  const hash = sha224(concatBytes(utf8ToBytes('\x0aaccount-id'), principal, new Uint8Array(32)));
  return bytesToHex(concatBytes(u32(crc32(hash)), hash));
}
// Decred hashes with BLAKE-256 everywhere.
export function decredAddress(hash: Uint8Array) {
  const body = concatBytes(bytes(7, 63), hash);
  return base58.encode(withSum(body, blake256(blake256(body))));
}
// Nervos: the usual lock with one key, whose code hash is written into the address.
export const ckbAddress = (hash: Uint8Array) => bech32m.encode('ckb', bech32m.toWords(concatBytes(bytes(0), hexToBytes('9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8'), bytes(1), hash)), false);

// Stacks: Crockford's base32 of the whole number, with one 0 for each zero byte in front. 22 stands for a usual account and becomes the P.
const C32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function stacksAddress(hash: Uint8Array) {
  const all = concatBytes(hash, sha256(sha256(concatBytes(bytes(22), hash))).slice(0, 4));
  let text = '';
  for (let n = BigInt('0x' + bytesToHex(all)); n; n >>= 5n) text = C32[Number(n & 31n)] + text;
  return 'SP' + '0'.repeat(all.findIndex((b) => b > 0)) + text;
}
// The hash in such an address, or null.
export function readStacks(address: string): Uint8Array | null {
  if (!/^SP[0-9A-HJKMNP-TV-Z]{24,41}$/.test(address)) return null;
  const n = [...address.slice(2)].reduce((sum, c) => sum * 32n + BigInt(C32.indexOf(c)), 0n).toString(16).padStart(48, '0');
  if (n.length > 48) return null;
  const hash = hexToBytes(n).slice(0, 20);
  return stacksAddress(hash) === address ? hash : null;
}

// ---------- address forms ----------

export const FORMS = Object.freeze(['legacy', 'wrapped', 'segwit', 'taproot', 'script', 'wrappedScript', 'cashaddr', 'bitpay', ...Object.values(OWN_FORMS).flat()]);

// Forms a network offers, the usual one first.
export function formsOf(net: Network): string[] {
  if (net.type === 'bch') return ['cashaddr', 'legacy', 'bitpay'];
  if (net.type === 'slp' || net.type === 'xec') return ['cashaddr', 'legacy'];
  if (OWN_FORMS[net.type]) return OWN_FORMS[net.type];
  const forms = ['legacy'];
  if (net.hrp) forms.push('wrapped', 'segwit');
  if (net.taproot) forms.push('taproot');
  if (net.Z) forms.push('script', 'wrappedScript');
  return forms;
}

const PURPOSE: Record<string, number> = { legacy: 44, cashaddr: 44, bitpay: 44, wrapped: 49, segwit: 84, taproot: 86 };

// Path with A (account), C (change) and I (index) left open. ed25519 networks harden every step.
export function pathTemplate(net: Network, form = 'legacy'): string {
  if (net.path) return net.path;
  if (net.type === 'xmr') return 'm';
  if (net.type === 'ada') return ({ byron: "m/44'/1815'/A'/C/I", reward: "m/1852'/1815'/A'/2/I" } as Record<string, string | undefined>)[form] ?? "m/1852'/1815'/A'/C/I";
  if (isEd25519(net)) return `m/44'/${net.coin}'/I'`;
  if (form === 'script') return `m/48'/${net.coin}'/A'/2'/C/I`;
  if (form === 'wrappedScript') return `m/48'/${net.coin}'/A'/1'/C/I`;
  return `m/${PURPOSE[form] ?? 44}'/${net.coin}'/A'/C/I`;
}
// '//I' is for Polkadot wallets: the words alone are the first account, then //0, //1 and so on.
export const fillPath = (template: string, account: number | string = 0, change: number | string = 0, index: number | string = 0) => template === '//I' ? (Number(index) ? `//${(index as number) - 1}` : 'm') :
  template.replace('A', account as string).replace('C', change as string).replace('I', index as string);

const ED25519 = ['xlm', 'zbc', 'nano', 'sol', 'near', 'apt', 'sui', 'xtz', 'egld', 'algo', 'ton', 'nim', 'aion', 'ae', 'oasis', 'pac', 'hbar'];
const P256: Record<string, string> = { ela: 'Bitcoin seed', neo: 'Nist256p1 seed' };
export const isEd25519 = (net: Network) => ED25519.includes(net.type);
// Cardano, Polkadot and Monero wallets start from the words themselves, not from the seed. Monero has words of its own.
export const needsWords = (net: Network) => ['ada', 'dot', 'xmr'].includes(net.type);
const OWN = ['ada', 'dot', 'algo', 'ton', 'xmr'];
export const needsSeed = (net: Network) => isEd25519(net) || needsWords(net) || net.type in P256;
// The network with another way from the words to the first key, if a path asks for one.
export const withMaster = (net: Network, master?: string): Network => (master ? { ...net, master } : net);

function hashAddress(net: Network, v: number, hash: Uint8Array) {
  const b = concatBytes(version(v), hash);
  return base58.encode(withSum(b, net.type === 'grs' ? groestl2(b) : sha256(sha256(b))));
}
// The address of a script: P2WSH ('script'), P2WSH inside P2SH ('wrappedScript') or P2SH.
export function scriptAddress(net: Network, form: string, script: Uint8Array): string {
  if (form === 'script') return segwit(net.hrp!, 0, sha256(script));
  return hashAddress(net, net.v![1], hash160(form === 'wrappedScript' ? concatBytes(bytes(0, 32), sha256(script)) : script));
}

function bitcoinAddress(net: Network, form: string, pub: Uint8Array): string {
  const b58 = (v: number, hash: Uint8Array) => hashAddress(net, v, hash);
  switch (form) {
    case 'wrapped': return b58(net.wrapped ?? net.v![1], hash160(concatBytes(bytes(0, 20), hash160(pub))));
    case 'segwit': return segwit(net.hrp!, 0, hash160(pub));
    case 'script': case 'wrappedScript': return scriptAddress(net, form, concatBytes(bytes(0x51, 33), pub, bytes(0x51, 0xae))); // one key of one
    case 'taproot': {
      const { taggedHash, lift_x, pointToBytes } = schnorr.utils;
      const x = pub.slice(1);
      const P = lift_x(BigInt('0x' + bytesToHex(x)));
      const t = secp256k1.Point.Fn.fromBytes(taggedHash('TapTweak', x));
      return segwit(net.hrp!, 1, pointToBytes(P.add(secp256k1.Point.BASE.multiply(t))));
    }
    default: return b58(net.v![0], hash160(pub));
  }
}

function wif(net: Network, priv: Uint8Array, compressed = true) {
  const b = concatBytes(bytes((net.v?.[2] ?? 128) & 255), priv, compressed ? bytes(1) : bytes());
  return base58.encode(withSum(b, net.type === 'grs' ? groestl2(b) : sha256(sha256(b))));
}

// pub: 33-byte key. priv: 32 bytes, or null for a watch-only tree.
function describe(net: Network, form: string, pub: Uint8Array, priv: Uint8Array | null): KeyTexts {
  const full = () => secp256k1.Point.fromBytes(pub).toBytes(false);
  const eth = () => keccak_256(full().slice(1)).slice(-20);
  const hex = bytesToHex;
  const [a, b] = net.args;
  const out = (address: string, publicKey: string, privateKey: () => string): KeyTexts => ({ address, publicKey, privateKey: priv ? privateKey() : null });
  switch (net.type) {
    case 'eth': return out(toChecksumAddress(hex(eth())), '0x' + hex(pub), () => '0x' + hex(priv!));
    case 'ron': return out('ronin:' + toChecksumAddress(hex(eth())).slice(2), '0x' + hex(pub), () => '0x' + hex(priv!));
    case 'rsk30': case 'rsk31':
      return out(toChecksumAddress(hex(eth()), Number(net.type.slice(3))), '0x' + hex(pub), () => '0x' + hex(priv!));
    case 'ethbech': return out(bech(a, eth()), hex(pub), () => hex(priv!));
    case 'tron': return out(check58.encode(concatBytes(bytes(0x41), eth())), hex(pub), () => hex(priv!));
    case 'cosmos':
      return b === 'amino'
        ? out(bech(a, hash160(pub)), bech(a + 'pub', concatBytes(hexToBytes('eb5ae98721'), pub)), () => base64.encode(priv!))
        : out(bech(a, hash160(pub)), hex(pub), () => hex(priv!));
    case 'hns': return out(segwit('hs', 0, blake2b(pub, { dkLen: 20 })), hex(pub), () => wif(net, priv!));
    case 'xrp': case 'swtc': case 'csc':
      return out(realphabet(check58.encode(concatBytes(bytes(0), hash160(pub))), ALPHABETS[net.type]), hex(pub), () => hex(priv!));
    case 'nas': {
      const body = concatBytes(bytes(0x19, 0x57), ripemd160(sha3_256(full())));
      return out(base58.encode(withSum(body, sha3_256(body))), hex(full()).slice(2), () => hex(priv!));
    }
    case 'eos': case 'fio':
      // The account name is chosen on the chain, so only keys can be derived.
      return out('', net.type.toUpperCase() + base58.encode(withSum(pub, ripemd160(pub))), () => wif(net, priv!, false));
    case 'xwc': {
      const body = concatBytes(bytes(0x35), ripemd160(sha512(pub)));
      return out('XWC' + base58.encode(withSum(body, ripemd160(body))), 'XWC' + base58.encode(withSum(pub, ripemd160(pub))), () => wif(net, priv!, false));
    }
    case 'crw': return out(check58.encode(concatBytes(bytes(1, 0x75, 7), hash160(pub))), hex(pub), () => wif(net, priv!));
    case 'fil': {
      const h = blake2b(full(), { dkLen: 20 });
      return out('f1' + base32nopad.encode(concatBytes(h, blake2b(concatBytes(bytes(1), h), { dkLen: 4 }))).toLowerCase(), hex(pub), () => hex(priv!));
    }
    case 'dcr': return out(decredAddress(ripemd160(blake256(pub))), hex(pub), () => hex(priv!));
    case 'nuls': {
      const body = concatBytes(bytes(1, 0, 1), hash160(pub));
      return out('NULSd' + base58.encode(concatBytes(body, bytes(body.reduce((x, y) => x ^ y, 0)))), hex(pub), () => hex(priv!));
    }
    case 'ckb': return out(ckbAddress(blake2b(pub, { dkLen: 32, personalization: utf8ToBytes('ckb-default-hash') }).slice(0, 20)), hex(pub), () => hex(priv!));
    case 'icp': return out(icpAccount(full()), hex(full()), () => hex(priv!));
    case 'stx': return out(stacksAddress(hash160(pub)), hex(pub), () => hex(priv!) + '01'); // 01: the key is written short, as Stacks wallets do
    case 'kas': return out(cashAddress(CASH.kas, pub.slice(1)), hex(pub), () => hex(priv!));
    case 'zil': return out(bech('zil', sha256(pub).slice(-20)), hex(pub), () => hex(priv!));
    case 'icx': return out('hx' + hex(sha3_256(full().slice(1)).slice(-20)), hex(pub), () => hex(priv!));
    case 'bch': case 'slp': case 'xec': {
      const h = hash160(pub);
      const address = form === 'cashaddr' ? cashAddress(CASH[net.type], h) : check58.encode(concatBytes(bytes(form === 'bitpay' ? 28 : 0), h));
      return out(address, hex(pub), () => wif(net, priv!));
    }
    default: return out(bitcoinAddress(net, form, pub), hex(pub), () => wif(net, priv!));
  }
}

function describeEd25519(net: Network, key: Uint8Array): KeyTexts | undefined {
  const pub = net.type === 'nano' ? nanoCurve.getPublicKey(key) : ed25519.getPublicKey(key);
  const hex = bytesToHex(pub);
  const priv = bytesToHex(key);
  switch (net.type) {
    case 'xlm': { const g = strkey(6 << 3, pub); return { address: g, publicKey: g, privateKey: strkey(18 << 3, key) }; }
    case 'zbc': return { address: zooAddress(pub), publicKey: hex, privateKey: priv };
    case 'nano': return { address: nanoAddress(pub), publicKey: hex, privateKey: priv };
    case 'sol': return { address: base58.encode(pub), publicKey: hex, privateKey: base58.encode(concatBytes(key, pub)) };
    case 'near': return { address: hex, publicKey: 'ed25519:' + base58.encode(pub), privateKey: 'ed25519:' + base58.encode(concatBytes(key, pub)) };
    case 'apt': return { address: '0x' + bytesToHex(sha3_256(concatBytes(pub, bytes(0)))), publicKey: '0x' + hex, privateKey: '0x' + priv };
    case 'sui': return { address: '0x' + bytesToHex(blake2b(concatBytes(bytes(0), pub), { dkLen: 32 })), publicKey: '0x' + hex, privateKey: bech('suiprivkey', concatBytes(bytes(0), key)) };
    case 'xtz': return {
      address: check58.encode(concatBytes(bytes(6, 161, 159), blake2b(pub, { dkLen: 20 }))),
      publicKey: check58.encode(concatBytes(bytes(13, 15, 37, 217), pub)),
      privateKey: check58.encode(concatBytes(bytes(13, 15, 58, 7), key)),
    };
    case 'nim': return { address: nimiqAddress(blake2b(pub, { dkLen: 32 }).slice(0, 20)), publicKey: hex, privateKey: priv };
    case 'aion': { const h = blake2b(pub, { dkLen: 32 }); h[0] = 0xa0; return { address: '0x' + bytesToHex(h), publicKey: hex, privateKey: priv }; }
    case 'ae': return { address: 'ak_' + check58.encode(pub), publicKey: hex, privateKey: priv };
    case 'oasis': return { address: bech('oasis', concatBytes(bytes(0), sha512_256(concatBytes(utf8ToBytes('oasis-core/address: staking'), bytes(0), pub)).slice(0, 20))), publicKey: hex, privateKey: priv };
    case 'pac': return { address: bech32m.encode('pc', [3, ...bech32m.toWords(ripemd160(blake2b(pub, { dkLen: 32 })))]), publicKey: hex, privateKey: priv };
    // The network itself gives out the account number (0.0.…), so only keys can be derived. Both are written in DER, as Hedera's wallets do.
    case 'hbar': return { address: '', publicKey: '302a300506032b6570032100' + hex, privateKey: '302e020100300506032b657004220420' + priv };
    case 'egld': return { address: bech('erd', pub), publicKey: hex, privateKey: priv };
  }
}

// ---------- the one entry point for a row ----------

// tree: { seed?, root? }. root is an HDKey; seed is needed for ed25519 and P-256 networks.
// Returns { path, address, publicKey, privateKey } as each network writes them.
export function rowAt(tree: Tree, net: Network, form: string, path: string, raw = false): Row {
  if (tree.only) { // words that hold one single key
    if (path !== 'm') throw new Error('path');
    return { path, ...ownRow(tree, net, form, path, tree.only) };
  }
  if (tree.old) return oldElectrum(tree.old, net, form, path);
  if (OWN.includes(net.type)) {
    if (!tree.seed || net.type === 'xmr') throw new Error('other words needed');
    const slip10 = !needsWords(net) && !net.master || (net.type === 'dot' && path.startsWith('m/') && !net.master);
    const key = slip10 ? deriveEd25519(tree.seed, path) : null;
    const row = { path, ...ownRow(tree, net, form, path, key) };
    key?.fill(0);
    return row;
  }
  if (isEd25519(net)) {
    if (!tree.seed) throw new Error('seed needed');
    const key = edKey(tree, net, path);
    const row = { path, ...describeEd25519(net, key)! };
    return raw ? { ...row, raw: key } : row;
  }
  if (net.type in P256) {
    if (!tree.seed) throw new Error('seed needed');
    const key = deriveP256(tree.seed, path, P256[net.type]);
    const pub = p256.getPublicKey(key, true);
    const v = net.type === 'ela' ? 0x21 : 0x17;
    const row = { path, address: check58.encode(concatBytes(bytes(v), hash160(concatBytes(bytes(33), pub, bytes(0xac))))), publicKey: bytesToHex(pub), privateKey: bytesToHex(key) };
    return raw ? { ...row, raw: key } : row;
  }
  // A table shares its parent path, so the parent is kept to save work.
  const cut = path.lastIndexOf('/');
  const base = path.slice(0, cut);
  if (tree.parentPath !== base) {
    if (tree.parent && tree.parent !== tree.root) tree.parent.wipePrivateData();
    tree.parent = base === 'm' ? tree.root : tree.root!.derive(base);
    tree.parentPath = base;
  }
  const node = tree.parent!.derive('m' + path.slice(cut));
  const row: Row = { path, ...describe(net, form, node.publicKey!, node.privateKey) };
  if (raw && node.privateKey) row.raw = node.privateKey.slice();
  node.wipePrivateData();
  return row;
}

// Electrum before 2014: every key is the master key plus a hash of its number. Keys are uncompressed.
function oldElectrum({ secret, master }: NonNullable<Tree['old']>, net: Network, form: string, path: string): Row {
  const [, change, index] = path.match(/^m\/([01])\/(\d+)$/) ?? [];
  if (!index) throw new Error('path');
  const { Fn, BASE } = secp256k1.Point;
  const priv = Fn.toBytes(Fn.create(secret + Fn.create(BigInt('0x' + bytesToHex(sha256(sha256(concatBytes(utf8ToBytes(`${index}:${change}:`), master))))))));
  const pub = BASE.multiply(Fn.fromBytes(priv)).toBytes(false);
  const { address } = describe(net, form, pub, null);
  return { path, address, publicKey: bytesToHex(pub), privateKey: wif(net, priv, false) };
}

// words: { entropy, pass } of a BIP39 phrase, for the networks that start from them.
export function treeFromSeed(seed: Uint8Array, words: { entropy?: Uint8Array, pass?: string } = {}): Tree {
  return { seed: seed.slice(), root: HDKey.fromMasterSeed(seed), entropy: words.entropy?.slice(), pass: words.pass };
}
export function wipeTree(tree?: Tree | null) {
  if (!tree) return;
  tree.seed?.fill(0);
  tree.entropy?.fill(0);
  tree.only?.fill(0);
  tree.kept?.clear();
  tree.pass = '';
  delete tree.old;
  tree?.root?.wipePrivateData();
  if (tree?.parent) tree.parent.wipePrivateData();
}

// One loose key: the same fields as a row, without a path. Null for networks that do not use secp256k1 keys.
export function keyRow(net: Network, form: string, priv: Uint8Array): KeyTexts | null {
  return needsSeed(net) ? null : describe(net, form, secp256k1.getPublicKey(priv, true), priv);
}
