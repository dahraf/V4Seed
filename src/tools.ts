// BIP38 (keys locked with a password) and BIP85 (new secrets from one phrase).
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { ecb } from '@noble/ciphers/aes.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { bytesToHex, concatBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { base64, createBase58check } from '@scure/base';
import { HDKey } from '@scure/bip32';
import { base58Of } from './engine.js';
import { entropyToPhrase } from './phrase.js';

const check58 = createBase58check(sha256);
type Progress = (done: number) => void;
const xor = (a: Uint8Array, b: Uint8Array) => a.map((x, i) => x ^ b[i]);

// The BIP38 salt is made from the key's P2PKH address, with the version byte and checksum of the network.
function addressSalt(priv: Uint8Array, compressed: boolean, net: Network | null) {
  const v = net?.v?.[0] ?? 0;
  const h = ripemd160(sha256(secp256k1.getPublicKey(priv, compressed)));
  return sha256(sha256(utf8ToBytes(base58Of(net).encode(concatBytes(v > 255 ? Uint8Array.of(v >> 8, v & 255) : Uint8Array.of(v), h))))).slice(0, 4);
}
const stretch = (password: string, salt: Uint8Array, onProgress?: Progress) =>
  scryptAsync(utf8ToBytes(password.normalize('NFC')), salt, { N: 16384, r: 8, p: 8, dkLen: 64, asyncTick: 20, onProgress });
const aes = (key: Uint8Array) => ecb(key, { disablePadding: true });

export async function bip38Encrypt(priv: Uint8Array, password: string, compressed = true, net: Network | null = null, onProgress?: Progress) {
  const salt = addressSalt(priv, compressed, net);
  const key = await stretch(password, salt, onProgress);
  const body = aes(key.slice(32)).encrypt(xor(priv, key.slice(0, 32)));
  return check58.encode(concatBytes(Uint8Array.of(1, 0x42, compressed ? 0xe0 : 0xc0), salt, body));
}

// The "EC multiply" kind (6Pf, 6Pn), made by a printer who never knew the password. The steps and names are those of the BIP38 document.
async function openMultiplied(raw: Uint8Array, password: string, net: Network | null, onProgress?: Progress) {
  const compressed = !!(raw[2] & 0x20);
  const lot = !!(raw[2] & 0x04);
  const [addressHash, ownerEntropy, part1, part2] = [raw.slice(3, 7), raw.slice(7, 15), raw.slice(15, 23), raw.slice(23)];
  const twice = (b: Uint8Array) => sha256(sha256(b));
  let passFactor: Uint8Array = await scryptAsync(utf8ToBytes(password.normalize('NFC')), lot ? ownerEntropy.slice(0, 4) : ownerEntropy, { N: 16384, r: 8, p: 8, dkLen: 32, asyncTick: 20, onProgress });
  if (lot) passFactor = twice(concatBytes(passFactor, ownerEntropy));
  if (!secp256k1.utils.isValidSecretKey(passFactor)) throw new Error('password');
  const key = await scryptAsync(secp256k1.getPublicKey(passFactor, true), concatBytes(addressHash, ownerEntropy), { N: 1024, r: 1, p: 1, dkLen: 64, asyncTick: 20 });
  const cipher = () => aes(key.slice(32)); // a cipher is used once
  const second = xor(cipher().decrypt(part2), key.slice(16, 32)); // the end of part 1, then the end of seedb
  const first = xor(cipher().decrypt(concatBytes(part1, second.slice(0, 8))), key.slice(0, 16));
  const { Fn } = secp256k1.Point;
  const factorB = twice(concatBytes(first, second.slice(8)));
  if (!secp256k1.utils.isValidSecretKey(factorB)) throw new Error('password');
  const priv = Fn.toBytes(Fn.mul(Fn.fromBytes(passFactor), Fn.fromBytes(factorB)));
  if (addressSalt(priv, compressed, net).some((b, i) => b !== addressHash[i])) throw new Error('password');
  return { priv, compressed };
}

// Returns { priv, compressed }. Throws Error('password') or Error('format').
export async function bip38Decrypt(text: string, password: string, net: Network | null = null, onProgress?: Progress) {
  let raw;
  try { raw = check58.decode(text.trim()); } catch { throw new Error('format'); }
  if (raw.length === 39 && raw[0] === 1 && raw[1] === 0x43 && !(raw[2] & ~0x24)) return openMultiplied(raw, password, net, onProgress);
  if (raw.length !== 39 || raw[0] !== 1 || raw[1] !== 0x42 || (raw[2] & 0xc0) !== 0xc0) throw new Error('format');
  const compressed = !!(raw[2] & 0x20);
  const salt = raw.slice(3, 7);
  const key = await stretch(password, salt, onProgress);
  const priv = xor(aes(key.slice(32)).decrypt(raw.slice(7)), key.slice(0, 32));
  if (!secp256k1.utils.isValidSecretKey(priv) || addressSalt(priv, compressed, net).some((b, i) => b !== salt[i])) throw new Error('password');
  return { priv, compressed };
}

// ---------- BIP85 ----------
const LANGUAGE_CODES: Record<string, number> = { english: 0, japanese: 1, korean: 2, spanish: 3, simplified: 4, traditional: 5, french: 6, italian: 7, czech: 8, portuguese: 9 };

function bip85Entropy(root: HDKey, path: string) {
  const node = root.derive(path);
  const out = hmac(sha512, utf8ToBytes('bip-entropy-from-k'), node.privateKey!);
  node.wipePrivateData();
  return out;
}

// app: 'phrase' | 'wif' | 'xprv' | 'hex' | 'password'
export function bip85(root: HDKey, app: string, index: number, { words = 12, lang = 'english', length = 32 } = {}) {
  switch (app) {
    case 'phrase': return entropyToPhrase(bip85Entropy(root, `m/83696968'/39'/${LANGUAGE_CODES[lang]}'/${words}'/${index}'`).slice(0, (words * 4) / 3), lang);
    case 'wif': return check58.encode(concatBytes(Uint8Array.of(128), bip85Entropy(root, `m/83696968'/2'/${index}'`).slice(0, 32), Uint8Array.of(1)));
    case 'xprv': {
      const e = bip85Entropy(root, `m/83696968'/32'/${index}'`);
      return new HDKey({ chainCode: e.slice(0, 32), privateKey: e.slice(32) }).privateExtendedKey;
    }
    case 'hex': return bytesToHex(bip85Entropy(root, `m/83696968'/128169'/${length}'/${index}'`).slice(0, length));
    case 'password': return base64.encode(bip85Entropy(root, `m/83696968'/707764'/${length}'/${index}'`)).slice(0, length);
  }
  throw new Error('unknown application');
}
