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
const xor = (a, b) => a.map((x, i) => x ^ b[i]);

// The BIP38 salt is made from the key's P2PKH address, with the version byte and checksum of the network.
function addressSalt(priv, compressed, net) {
  const v = net?.v?.[0] ?? 0;
  const h = ripemd160(sha256(secp256k1.getPublicKey(priv, compressed)));
  return sha256(sha256(utf8ToBytes(base58Of(net).encode(concatBytes(v > 255 ? Uint8Array.of(v >> 8, v & 255) : Uint8Array.of(v), h))))).slice(0, 4);
}
const stretch = (password, salt, onProgress) =>
  scryptAsync(utf8ToBytes(password.normalize('NFC')), salt, { N: 16384, r: 8, p: 8, dkLen: 64, asyncTick: 20, onProgress });
const aes = (key) => ecb(key, { disablePadding: true });

export async function bip38Encrypt(priv, password, compressed = true, net = null, onProgress) {
  const salt = addressSalt(priv, compressed, net);
  const key = await stretch(password, salt, onProgress);
  const body = aes(key.slice(32)).encrypt(xor(priv, key.slice(0, 32)));
  return check58.encode(concatBytes(Uint8Array.of(1, 0x42, compressed ? 0xe0 : 0xc0), salt, body));
}

// Returns { priv, compressed }. Throws Error('password') or Error('format').
export async function bip38Decrypt(text, password, net = null, onProgress) {
  let raw;
  try { raw = check58.decode(text.trim()); } catch { throw new Error('format'); }
  // 0x0143 is the "EC multiply" kind, which this tool does not open.
  if (raw.length !== 39 || raw[0] !== 1 || raw[1] !== 0x42 || (raw[2] & 0xc0) !== 0xc0) throw new Error('format');
  const compressed = !!(raw[2] & 0x20);
  const salt = raw.slice(3, 7);
  const key = await stretch(password, salt, onProgress);
  const priv = xor(aes(key.slice(32)).decrypt(raw.slice(7)), key.slice(0, 32));
  if (!secp256k1.utils.isValidSecretKey(priv) || addressSalt(priv, compressed, net).some((b, i) => b !== salt[i])) throw new Error('password');
  return { priv, compressed };
}

// ---------- BIP85 ----------
const LANGUAGE_CODES = { english: 0, japanese: 1, korean: 2, spanish: 3, simplified: 4, traditional: 5, french: 6, italian: 7, czech: 8, portuguese: 9 };

function bip85Entropy(root, path) {
  const node = root.derive(path);
  const out = hmac(sha512, utf8ToBytes('bip-entropy-from-k'), node.privateKey);
  node.wipePrivateData();
  return out;
}

// app: 'phrase' | 'wif' | 'xprv' | 'hex' | 'password'
export function bip85(root, app, index, { words = 12, lang = 'english', length = 32 } = {}) {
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
