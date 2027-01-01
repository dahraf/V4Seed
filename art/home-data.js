// Usage: bun art/home-data.js -> writes src/home-data.js: the values in the pictures of the home page, from the tool's own code and the public sample words.
import { phraseToSeed, checkPhrase, LANGUAGES } from '../src/phrase.js';
import { treeFromSeed, rowAt } from '../src/engine.js';
import { bip85, bip38Encrypt, bip38Decrypt } from '../src/tools.js';
import { splitSlip39 } from '../src/shares.js';
import { readMultisig, multisigAddresses } from '../src/multisig.js';
import * as C from '../src/core.js';
import S from '../src/story.js';
const btc = C.findNetwork('BTC Bitcoin'), hex = (b) => Buffer.from(b).toString('hex');

// What comes out when word 7 of the sample is missing: how many words pass the checksum, which of them is the right one, and some on the way to it.
export function tries() {
  const out = [];
  for (const w of LANGUAGES.english.words) { const p = S.words.with(6, w).join(' '); if (checkPhrase(p).ok) out.push([w, rowAt(treeFromSeed(phraseToSeed(p, '')), btc, 'segwit', S.nets[0].path).address]); }
  const hit = out.findIndex((x) => x[1] === S.nets[0].a);
  if (out[hit]?.[0] !== S.words[6]) throw Error('not found');
  return { valid: out.length, hit: hit + 1, show: [...Array.from({ length: 11 }, (_, i) => out[Math.floor(i * hit / 11)]), out[hit]] };
}
// The values in the pictures of the tools. The parts of SLIP39 and the locked key hold fresh random numbers each time.
export async function facts() {
  const p = S.words.join(' '), t = treeFromSeed(phraseToSeed(p, ''));
  const rows = [0, 1, 2, 3].map((i) => rowAt(t, btc, 'segwit', `m/84'/0'/0'/0/${i}`)), node = t.root.derive("m/84'/0'/0'/0/0");
  const lock = await bip38Encrypt(node.privateKey, 'V4Seed', true, btc);
  if (hex((await bip38Decrypt(lock, 'V4Seed', btc)).priv) !== hex(node.privateKey)) throw Error('bip38');
  const parts = splitSlip39(checkPhrase(p).entropy, 2, 3), plan = readMultisig([0, 1, 2].map((i) => hex(t.root.derive(`m/48'/0'/0'/2'/0/${i}`).publicKey)).join('\n'), 2, 'script');
  if (plan.error) throw Error(plan.error);
  return { addresses: rows.map((r) => r.address), wif: rows[0].privateKey, hex: hex(node.privateKey), lock, children: [0, 1, 2].map((i) => bip85(t.root, 'phrase', i).split(' ').slice(0, 2)), parts: parts.map((x) => x.split(' ')[3]), multisig: multisigAddresses(plan)(0, 0) };
}
if (import.meta.main) await Bun.write(`${import.meta.dir}/../src/home-data.js`, `// Written by art/home-data.js. Every value was computed by V4Seed itself from the public sample words of story.js. Never use these words or keys for real money.\nexport const TRIES = ${JSON.stringify(tries())};\n// Only build.js needs these, for the pictures of the tools.\nexport const FACTS = ${JSON.stringify(await facts())};\n`);
