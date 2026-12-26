// Words that are not BIP39: Electrum (new and old), TON, Algorand, Aezeed, Monero and Polyseed. Pure functions, hashes and curves from vendor/.
// Rules and sources: docs/other-words.md.
import { pbkdf2, pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { checkPhrase, normalizePhrase } from './phrase.js';
import { formsOf, pathTemplate, treeFromSeed } from './engine.js';
import { readAlgorandWords } from './chains.js';
import { isShare } from './shares.js';
import { isMoneroWord, openAezeed, readAezeed, readMoneroWords } from './other-words.js';
import { openPolyseed, readPolyseed } from './polyseed.js';
import { OLD_WORDS } from './electrum-words.js';

const old = new Map(OLD_WORDS.map((w, i) => [w, i]));

// Electrum's own way to write words: no accents, and no spaces between Chinese or Japanese signs.
const CJK = '[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}\\p{Script=Bopomofo}]';
const electrumText = (text) => normalizePhrase(text).replace(/\p{M}/gu, '').replace(new RegExp(`(?<=${CJK}) (?=${CJK})`, 'gu'), '');

const TON_ROUNDS = 100000;
const tonEntropy = (words, pass) => hmac(sha512, utf8ToBytes(words), utf8ToBytes(pass));
const tonBasic = (entropy) => pbkdf2(sha512, entropy, utf8ToBytes('TON seed version'), { c: Math.floor(TON_ROUNDS / 256), dkLen: 64 })[0] === 0;
const tonLocked = (entropy) => pbkdf2(sha512, entropy, utf8ToBytes('TON fast seed version'), { c: 1, dkLen: 64 })[0] === 1;

// What the words can be, the most likely first: 'bip39', 'electrumOld', 'electrum', 'electrumSegwit', 'electrum2fa', 'ton', 'algorand', 'aezeed', 'monero', 'polyseed', 'slip39'.
// Several can be true at once, because the checks are short. Empty: none.
export function phraseKinds(text, pass = '') {
  const words = normalizePhrase(text);
  const list = words.split(' ');
  if (list.length < 3) return [];
  const kinds = checkPhrase(words).ok ? ['bip39'] : [];
  if ([12, 24].includes(list.length) && list.every((w) => old.has(w))) kinds.push('electrumOld');
  else if (list.length > 11) {
    const mark = bytesToHex(hmac(sha512, utf8ToBytes('Seed version'), utf8ToBytes(electrumText(words))));
    if (mark.startsWith('01')) kinds.push('electrum');
    else if (mark.startsWith('100')) kinds.push('electrumSegwit');
    else if (mark.startsWith('101') || mark.startsWith('102')) kinds.push('electrum2fa');
  }
  if (list.length === 24 && list.every((w) => /^[a-z]+$/.test(w))) {
    const plain = tonEntropy(words, '');
    // A TON password works only with words that were made for one.
    if (pass ? tonLocked(plain) && !tonBasic(plain) && tonBasic(tonEntropy(words, pass)) : tonBasic(plain)) kinds.push('ton');
  }
  if (readAlgorandWords(words)) kinds.push('algorand');
  if (readAezeed(words)) kinds.push('aezeed');
  if (readMoneroWords(words)) kinds.push('monero');
  if (list.length === 16 && readPolyseed(words)) kinds.push('polyseed');
  if (isShare(words)) kinds.push('slip39');
  return kinds;
}
// Words of lists other than BIP39: old Electrum and Monero.
export const isOldWord = (word) => old.has(word) || isMoneroWord(word);

// The networks and address forms a kind of words can open.
export function kindFits(kind, net, form) {
  if (kind === 'bip39') return net.type !== 'xmr';
  if (kind === 'monero' || kind === 'polyseed') return net.type === 'xmr';
  // LND keeps its funds under Bitcoin's usual paths.
  if (kind === 'aezeed') return net.id === 'BTC Bitcoin' && ['segwit', 'wrapped', 'taproot'].includes(form);
  if (kind === 'ton') return net.type === 'ton';
  if (kind === 'algorand') return net.type === 'algo';
  if (kind === 'electrumSegwit') return form === 'segwit';
  if (kind === 'electrum') return ['btc', 'bch', 'grs'].includes(net.type) && ['legacy', 'cashaddr', 'bitpay'].includes(form);
  return kind === 'electrumOld' && ['btc', 'bch'].includes(net.type) && ['legacy', 'cashaddr', 'bitpay'].includes(form);
}
export const kindForm = (kind, net) => formsOf(net).find((form) => kindFits(kind, net, form)) ?? null;
export const kindTemplate = (kind, net, form) => (kind === 'aezeed' ? pathTemplate(net, form).replace('A', /** @type {any} */ (0)) : { electrum: 'm/C/I', electrumOld: 'm/C/I', electrumSegwit: "m/0'/C/I" }[kind] ?? 'm');

// Four bytes from three words. A few hand-made phrases give one digit more, and Electrum keeps it.
export function readOldWords(words) {
  const n = OLD_WORDS.length;
  const w = words.split(' ').map((x) => old.get(x));
  const mod = (x) => ((x % n) + n) % n;
  let hex = '';
  for (let i = 0; i < w.length; i += 3) hex += (w[i] + n * mod(w[i + 1] - w[i]) + n * n * mod(w[i + 2] - w[i + 1])).toString(16).padStart(8, '0');
  return hex;
}
function oldTree(words) {
  const text = utf8ToBytes(readOldWords(words));
  let x = text;
  for (let i = 0; i < 100000; i++) x = sha256(concatBytes(x, text));
  const { Point } = secp256k1;
  const secret = Point.Fn.create(BigInt('0x' + bytesToHex(x)));
  return { old: { secret, master: Point.BASE.multiply(secret).toBytes(false).slice(1) } };
}

// The keys behind the words, for rowAt(). `kind` is one that phraseKinds() found. Null: the password is wrong or missing, or these words have none.
/** @returns {Promise<Tree | null>} */
export async function openWords(kind, text, pass = '') {
  const words = normalizePhrase(text);
  if (kind === 'electrumOld') return { kind, ...oldTree(words) };
  if (kind === 'electrum' || kind === 'electrumSegwit')
    return { kind, ...treeFromSeed(await pbkdf2Async(sha512, utf8ToBytes(electrumText(words)), utf8ToBytes('electrum' + electrumText(pass)), { c: 2048, dkLen: 64 })) };
  if (kind === 'ton') {
    const seed = await pbkdf2Async(sha512, tonEntropy(words, pass), utf8ToBytes('TON default seed'), { c: TON_ROUNDS, dkLen: 64, asyncTick: 20 });
    return { kind, only: seed.slice(0, 32) };
  }
  if (kind === 'aezeed') { const start = await openAezeed(words, pass); return start && { kind, ...treeFromSeed(start) }; }
  if (kind === 'monero') return { kind, only: readMoneroWords(words) };
  if (kind === 'polyseed') { const start = openPolyseed(words, pass); return start && { kind, only: start }; }
  if (kind === 'algorand') return { kind, only: readAlgorandWords(words) };
  throw new Error('kind');
}
