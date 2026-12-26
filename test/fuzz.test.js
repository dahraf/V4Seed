// Random and hostile input to everything that reads text. New input on every run; the seed is printed when a test fails.
import { expect, test } from 'bun:test';
import * as c from '../src/core.js';
import { MONERO, AEZEED, TRUST } from './vectors.js';

// Only picks which test inputs are tried. Nothing secret comes from it, so the clock is enough.
const SEED = Number(process.env.FUZZ_SEED) || Date.now() >>> 0;
const ROUNDS = Number(process.env.FUZZ_ROUNDS) || 400;
let state = SEED;
const rand = (n) => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const bytes = (n) => Uint8Array.from({ length: n }, () => rand(256));
const good = [c.SAMPLE.phrase, c.SAMPLE.ethereum, c.SAMPLE.harmony, c.SAMPLE.bnb, c.SAMPLE_KEYSTORE.file, c.SAMPLE_META.file, c.SAMPLE_PHANTOM.file, c.SAMPLE_MULTISIG.text,  "m/44'/60'/0'/0/0", '6PfQu77ygVyJLZjfvMLyhLMQbYnu5uguoJJ4kMCLqWwPEdfpwANVS76gTX', 'L44B5gGEpqEDRS9vVPz7QT35jcBG2r3CZwSwQ4fCewXAhAhqGVpP', '{"version":3,"crypto":{"kdf":"scrypt","kdfparams":{}}}', '__proto__ constructor toString', MONERO[0][0], MONERO[1][0], AEZEED[0][0], MONERO[0][2], ...TRUST.slice(-28).map((x) => x[3])];
const odd = ['\0', '\u200f', '\ud800', '😀', '?', '٣', "'", '"', '<script>', '{', '[', '-', '1e999', ' ', '\n', '\u3000', 'ß', 'İ', '__proto__', 'null'];
function hostile() {
  let s = good[rand(good.length)];
  for (let i = rand(5); i >= 0; i--) {
    const at = rand(s.length + 1);
    s = [() => s.slice(0, at) + odd[rand(odd.length)] + s.slice(at), () => s.slice(0, at), () => s.slice(at), () => s.slice(0, at) + String.fromCharCode(rand(65536)) + s.slice(at + 1), () => s + s.slice(at), () => new TextDecoder('latin1').decode(bytes(rand(200)))][rand(6)]();
  }
  return s;
}
const nets = [null, c.findNetwork('GRS Groestlcoin'), c.findNetwork('BTC Bitcoin')];
const readers = {
  recognize: c.recognize, phraseKinds: c.phraseKinds, readKeystore: c.readKeystore, readMetaMask: c.readMetaMask, readKey: (s) => c.readKey(s, nets[rand(3)]), checkPhrase: c.checkPhrase, wordPlan: c.wordPlan, orderPlan: (s) => c.orderPlan(s, [rand(14)]), passwordPlan: (s) => c.passwordPlan(s, true), readDamaged: c.readDamaged, readXrpSecret: c.readXrpSecret, readPhantom: c.readPhantom, readSeedQr: c.readSeedQr, readPolyseed: c.readPolyseed, readMultisig: (s) => { const x = c.readMultisig(s, 1 + rand(3)); return 'error' in x || c.multisigAddresses(x)(0, 0); }, descriptorSum: c.descriptorSum, vaultKind: c.vaultKind, storageText: (x) => c.storageText(Uint8Array.from(String(x), (y) => y.charCodeAt(0))), readResume: (s) => c.readResume(s, ['x']), languageOf: c.languageOf, detectLanguage: c.detectLanguage, detectEntropy: c.detectEntropy,
  splitWords: c.splitWords, suggestWords: c.suggestWords, readEntropy: c.readEntropy, parseNumber: c.parseNumber, normalizePath: (s) => c.isValidPath(c.normalizePath(s)), readRequest: c.readRequest, readSigned: c.readSigned, looksSecret: c.looksSecret, readBep2Amount: c.readBep2Amount, parseExtendedKey: (s) => c.parseExtendedKey(s, c.NETWORKS[rand(c.NETWORKS.length)]), readParts: c.readParts,
};
for (const [name, read] of Object.entries(readers)) test(`hostile text: ${name}`, () => {
  for (let i = 0; i < ROUNDS; i++) {
    const s = hostile();
    const began = performance.now();
    try { read(s); } catch (e) { throw new Error(`seed ${SEED}, input ${JSON.stringify(s)}: ${e.stack}`); }
    const took = performance.now() - began;
    if (took > 2000) throw new Error(`seed ${SEED}, ${took} ms for ${JSON.stringify(s)}`);
  }
}, 60000);

test('one wrong letter in an address is never accepted for Bitcoin and Tron', () => {
  const tree = c.treeFromSeed(bytes(64));
  for (const [id, form] of [['BTC Bitcoin', 'legacy'], ['BTC Bitcoin', 'segwit'], ['BTC Bitcoin', 'taproot'], ['TRX Tron', 'legacy']]) {
    const net = c.findNetwork(id);
    const { address } = c.rowAt(tree, net, form, c.fillPath(c.pathTemplate(net, form)));
    const letters = form === 'legacy' ? '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz' : 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    for (let i = 0; i < 300; i++) {
      const at = 4 + rand(address.length - 4);
      const bad = address.slice(0, at) + letters[rand(letters.length)] + address.slice(at + 1);
      if (bad !== address) expect([SEED, bad, c.recognize(bad).some((x) => x.net.id === id)]).toEqual([SEED, bad, false]);
    }
  }
});

test('random words, keys and gaps survive the way there and back', async () => {
  for (let i = 0; i < 40; i++) {
    const lang = Object.keys(c.LANGUAGES)[rand(10)];
    const entropy = bytes([16, 20, 24, 28, 32][rand(5)]);
    const phrase = c.entropyToPhrase(entropy, lang);
    expect([SEED, lang, c.checkPhrase(phrase, lang).entropy]).toEqual([SEED, lang, entropy]);
    const key = bytes(32);
    const net = nets[rand(3)];
    const back = c.readKey(c.writeWif(key, i % 2 === 0, 128, net), net);
    expect([SEED, back.priv, back.compressed]).toEqual([SEED, key, i % 2 === 0]);
  }
  const words = c.entropyToPhrase(bytes(32)).split(' ');
  const [a, b] = [rand(12), 12 + rand(12)];
  const found = [...c.wordTries(c.wordPlan(words.with(a, '?').with(b, '?').join(' ')))].filter(Boolean);
  expect([SEED, found.some((x) => x.phrase === words.join(' '))]).toEqual([SEED, true]);
  expect(found.length).toBeGreaterThan(12000);
}, 60000);
