// Everything the page uses. Pure functions: no DOM, no storage, no network.
import { hexToBytes } from '@noble/hashes/utils.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import encodeQR from 'qr';
import { findNetwork } from './networks.js';
import { base58Of, rowAt, treeFromSeed, wipeTree } from './engine.js';
import { phraseToSeed } from './phrase.js';

export * from './engine.js';
export * from './networks.js';
export * from './phrase.js';
export * from './search.js';
export * from './tools.js';
export * from './bep2.js';
export * from './keystore.js';
export * from './storage.js';
export * from './multisig.js';
export { polyseedBorn, readPolyseed } from './polyseed.js';
export * from './xrp.js';
export * from './wallets.js';
export * from './shares.js';
export * from './recover.js';
export { keepCardanoKey } from './chains.js';
export * from './strength.js';

// Public test phrase from Trust Wallet's own open-source test suite. NEVER fund it.
export const SAMPLE = Object.freeze({
  phrase: 'shoot island position soft burden budget tooth cruel issue economy destroy above',
  one: 'one12fk20wmvgypdkn59n4hq8e3aa5899xfx4vsu09',
  harmony: '0x526Ca7bB6c4102dB4E859d6E03E63deD0e529926',
  bnb: 'bnb12vtaxl9952zm6rwf7v8jerq74pvaf77fcmvzhw',
  locked: '0x5D537830443ef4ED34B1cC57A3166281eA379C93', // the same words with the passphrase Ali1370
  ethereum: '0x8f348F300873Fd5DA36950B2aC75a26584584feE',
  // Coldcard's public example of three parts.
  xor: [
    'romance wink lottery autumn shop bring dawn tongue range crater truth ability miss spice fitness easy legal release recall obey exchange recycle dragon room',
    'lion misery divide hurry latin fluid camp advance illegal lab pyramid unaware eager fringe sick camera series noodle toy crowd jeans select depth lounge',
    'vault nominee cradle silk own frown throw leg cactus recall talent worry gadget surface shy planet purpose coffee drip few seven term squeeze educate',
  ],
});

// Whole number typed with Latin, Persian or Arabic digits; NaN if it is anything else.
export function parseNumber(text: string) {
  const s = text.trim().replace(/[۰-۹٠-٩]/g, (d) => (d.charCodeAt(0) & 15) as unknown as string);
  return /^\d{1,10}$/.test(s) ? Number(s) : NaN;
}

// Accepts curly quotes and the h/H notation for hardened steps.
export function normalizePath(text: string) {
  return text.trim().replace(/[’‘`´′]/g, "'").replace(/(\d)[hH](?=\/|$)/g, "$1'");
}

export function isValidPath(path: string) {
  if (/^(\/{1,2}[\w.-]{1,31}){1,8}$/.test(path)) return true; // Polkadot: //0, //name, /soft
  return /^m(\/\d{1,10}'?){1,10}$/.test(path) &&
    path.split('/').slice(1).every((p) => parseInt(p, 10) < 0x80000000);
}

// Paths for the address table: base/start, base/start+1, ... Returns null if the input is not valid.
export const MAX_ROWS = 5000;
export function tablePaths(base: string, start: number, count: number, hardened: boolean) {
  if (base !== 'm' && !isValidPath(base)) return null;
  if (!Number.isInteger(start) || start < 0 || !Number.isInteger(count) || count < 1 || count > MAX_ROWS) return null;
  if (start + count > 0x80000000) return null;
  return Array.from({ length: count }, (_, i) => `${base}/${start + i}${hardened ? "'" : ''}`);
}

// Keys go into the file only when the caller asks for them. Keys locked with BIP38 are written once there are any.
export function toCsv(rows: (Omit<KeyTexts, 'privateKey'> & { path: string, privateKey?: string | null, sealed?: string })[], network: string, withKeys = false) {
  const sealed = rows.some((r) => r.sealed);
  const head = ['network', 'path', 'address', 'public key', ...(withKeys ? ['private key'] : []), ...(sealed ? ['bip38'] : [])];
  return [head, ...rows.map((r) => [network, r.path, r.address, r.publicKey, ...(withKeys ? [r.privateKey ?? ''] : []), ...(sealed ? [r.sealed ?? ''] : [])])]
    .map((cells) => cells.map((c) => (/[",\r\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(',') + '\r\n').join('');
}

export function readHex(text: string, min: number, max: number) {
  const s = text.trim().replace(/^0x/i, '');
  return /^([0-9a-f]{2})+$/i.test(s) && s.length >= min * 2 && s.length <= max * 2 ? hexToBytes(s.toLowerCase()) : null;
}

// A single key typed as WIF or 64 hex digits: { priv, compressed } or null.
export function readKey(text: string, net: Network | null = null) {
  const hex = readHex(text, 32, 32);
  let out = hex && { priv: hex, compressed: true };
  if (!out) {
    try {
      const raw = base58Of(net).decode(text.trim());
      if (raw.length === 33 || (raw.length === 34 && raw[33] === 1)) out = { priv: raw.slice(1, 33), compressed: raw.length === 34 };
    } catch { /* not WIF */ }
  }
  return out && secp256k1.utils.isValidSecretKey(out.priv) ? out : null;
}
export function writeWif(priv: Uint8Array, compressed: boolean, version = 128, net: Network | null = null) {
  return base58Of(net).encode(Uint8Array.from([version & 255, ...priv, ...(compressed ? [1] : [])]));
}

// Rows of true (dark) and false squares.
export const qr = (text: string) => encodeQR(text, 'raw', { ecc: 'medium' });

// Runs at start-up: the page refuses to work if this device computes a wrong answer.
export function selfTest() {
  const tree = treeFromSeed(phraseToSeed(SAMPLE.phrase));
  const good = [
    ['ONE Harmony', 'legacy', "m/44'/1023'/0'/0/0", SAMPLE.harmony],
    ['ETH Ethereum', 'legacy', "m/44'/60'/0'/0/0", SAMPLE.ethereum],
    ['BTC Bitcoin', 'segwit', "m/84'/0'/0'/0/0", 'bc1quvuarfksewfeuevuc6tn0kfyptgjvwsvrprk9d'],
    ['SOL Solana', 'legacy', "m/44'/501'/0'", '2bUBiBNZyD29gP1oV6de7nxowMLoDBtopMMTGgMvjG5m'],
  ].every(([id, form, path, address]) => rowAt(tree, findNetwork(id)!, form, path).address === address);
  wipeTree(tree);
  return good;
}
