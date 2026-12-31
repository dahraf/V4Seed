// Usage: bun art/line/facts.js -> writes art/line/facts.json: real values for the pictures of the tools, from the tool's own code and the public sample words.
import { phraseToSeed, checkPhrase } from '../../src/phrase.js';
import { treeFromSeed, rowAt } from '../../src/engine.js';
import { bip85, bip38Encrypt, bip38Decrypt } from '../../src/tools.js';
import { splitSlip39, joinSlip39 } from '../../src/shares.js';
import { readMultisig, multisigAddresses } from '../../src/multisig.js';
import * as C from '../../src/core.js';
import S from '../../src/story.js';
const p = S.words.join(' '), seed = phraseToSeed(p, ''), t = treeFromSeed(seed), btc = C.findNetwork('BTC Bitcoin'), hex = (b) => Buffer.from(b).toString('hex');
const rows = [0, 1, 2, 3].map((i) => rowAt(t, btc, 'segwit', `m/84'/0'/0'/0/${i}`)), node = t.root.derive("m/84'/0'/0'/0/0");
if (rows[0].address !== S.nets[0].a) throw 'address';
const lock = await bip38Encrypt(node.privateKey, 'V4Seed', true, btc); if (hex((await bip38Decrypt(lock, 'V4Seed', btc)).priv) !== hex(node.privateKey)) throw 'bip38';
const parts = splitSlip39(checkPhrase(p).entropy, 2, 3); if (joinSlip39(parts.slice(1)).phrase !== p) console.log('slip39 join gives', Object.keys(joinSlip39(parts.slice(1))));
const pubs = [0, 1, 2].map((i) => hex(t.root.derive(`m/48'/0'/0'/2'/0/${i}`).publicKey)), plan = readMultisig(pubs.join('\n'), 2, 'script'); if (plan.error) throw plan.error;
const facts = { addresses: rows.map((r) => r.address), wif: rows[0].privateKey, hex: hex(node.privateKey), lock, children: [0, 1, 2].map((i) => bip85(t.root, 'phrase', i).split(' ').slice(0, 3)), parts: parts.map((x) => x.split(' ').slice(0, 5)), multisig: multisigAddresses(plan)(0, 0) };
await Bun.write(`${import.meta.dir}/facts.json`, `${JSON.stringify(facts, null, 1)}\n`); console.log(facts);
