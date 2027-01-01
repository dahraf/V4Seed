import { expect, test } from 'bun:test';
import * as c from '../src/core.js';
import { HDKey } from '@scure/bip32';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { readFileSync } from 'node:fs';
import { ABOUT, BEP2_TEXT, CHAIN_TEXT, CHECK_TEXT, DONATE_TEXT, HOME, INFO, LEARN, INSTALL_TEXT, SITE, TEXT, VERSION, versionIn } from '../src/text.js';
import { GROUPS } from '../src/icons.js';
import { langIn, LANGS, siteFile, themed } from '../src/lang.js';
import { BRAND_LOGOS, LOGOS, logoFile } from '../src/logos.js';
import * as v from './vectors.js';
import sources from './sources.json';
import parity from './parity.json';
import bip39 from './bip39.json';
import bep2 from './bep2.json';
import { HOSTS, MAX_ADDRESSES, OLD, SERVICES, question, readAddresses, readAnswer, units } from '../src/check.js';
import { CHAINS, OTHERS, RELAY, SCORES, TRACE_HOSTS, WAYS, amlChain, isApiKey, listsOf, readDangers, readFlags, readLink, readPast, readScores, readTx, sides, waysOf } from '../src/trace.js';
import relay, { ALCHEMY, MOST, PAST_CHAINS } from '../relay/worker.js';
import { START, buildGraph, close, layout, spread } from '../src/graph.js';
import entropy from './entropy.json';
import slip39 from './slip39.json';
import { OLD_WORDS } from '../src/electrum-words.js';
import { openAezeed } from '../src/other-words.js';
import { MONERO_WORDS } from '../src/monero-words.js';
import { openPolyseed } from '../src/polyseed.js';
import * as shim from '../src/slip39-crypto.js';
import * as nodeCrypto from 'node:crypto';

const open = (phrase, pass) => c.treeFromSeed(c.phraseToSeed(phrase, pass), { entropy: c.checkPhrase(phrase).entropy, pass });
const net = c.findNetwork;
const search = (tree, targets, options) => { let last = {}; const it = c.findAddress(tree, targets, options); for (;;) { const s = it.next(); if (s.done) return { match: s.value, ...last }; last = s.value; } };

test('start-up self-test passes', () => expect(c.selfTest()).toBe(true));

// ---------- networks ----------
const trust = open(v.TRUST_PHRASE);
for (const [id, form, path, address] of v.TRUST)
  test(`Trust Wallet Core vector, ${id}`, () => {
    const row = c.rowAt(trust, net(id), form, path);
    if (['EOS', 'FIO', 'HBAR'].includes(net(id).ticker)) return expect(row.publicKey).toBe(address);
    const seen = c.recognize(address).find((x) => x.net === net(id) && x.form === form);
    expect(seen?.address).toBe(row.address);
  });
test('each network is either checked with a published vector or marked as compared only', () => {
  const published = new Set([...v.TRUST.map(([id]) => id), ...v.OWN.flatMap(([, rows]) => rows.map(([id]) => id)), 'BTC Bitcoin Testnet', 'XMR Monero', 'KAS Kaspa']);
  for (const n of c.NETWORKS) expect([n.id, n.published]).toEqual([n.id, published.has(n.id)]);
  for (const n of c.NETWORKS) if (!n.classic) expect(n.published).toBe(true);
  expect(new Set(c.NETWORKS.map((n) => n.id)).size).toBe(c.NETWORKS.length);
  expect(c.NETWORKS.filter((n) => n.sourced).map((n) => n.id).sort()).toEqual(Object.keys(sources).sort());
});
test('Kaspa vectors from its own key', () => {
  const { node } = c.parseExtendedKey(v.KASPA.kprv, net('KAS Kaspa'));
  for (const [end, address] of v.KASPA.rows) {
    expect(c.rowAt({ root: node }, net('KAS Kaspa'), 'legacy', "m/44'/111111'/0'/" + end).address).toBe(address);
    expect(c.recognize(address.toUpperCase()).map((x) => [x.net.id, x.address])).toEqual([['KAS Kaspa', address]]);
    expect(c.recognize(address.slice(0, -1) + (address.endsWith('q') ? 'p' : 'q'))).toEqual([]);
  }
  expect(c.extendedKeys(node, net('KAS Kaspa'), 'legacy').xprv).toBe(v.KASPA.kprv);
});
test('Stacks addresses with zeros in front, and mistakes', () => {
  // The burn address of Stacks, https://docs.stacks.co
  expect(c.stacksAddress(new Uint8Array(20))).toBe('SP000000000000000000002Q6VF78');
  expect(c.recognize('SP000000000000000000002Q6VF78').map((x) => x.net.id)).toEqual(['STX Stacks']);
  for (const bad of ['SP384CVPNDTYA0E92TKJZQTYXQHNZSWGCAG7SAPVC', 'SP384CVPNDTYA0E92TKJZQTYXQHNZSWGCAG7SAPV', 'SP0', 'SPZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ']) expect(c.recognize(bad)).toEqual([]);
});
test('sourced networks have the prefixes of the project\'s own code', () => {
  for (const [id, s] of Object.entries(sources)) {
    const n = net(id);
    expect(s.commit).toMatch(/^[0-9a-f]{40}$/);
    expect([id, n.v[0], n.v[2]]).toEqual([id, s.pkh, s.wif]);
    if (n.hrp) expect([id, n.hrp, n.wrapped ?? n.v[1]]).toEqual([id, s.hrp, s.sh]);
  }
});
// Where the project's own code differs from the older tool, V4Seed follows the project. See docs/networks.md.
const OTHER_WIF = ['ARYA Aryacoin', 'AUR Auroracoin', 'BTA Bata', 'DFC Defcoin', 'EMC2 Einsteinium', 'NLG Gulden', 'KOBO Kobocoin', 'OK Okcash', 'SMLY Smileycoin', 'SLM Slimcoin', 'SLM Slimcoin Testnet', 'TSTRAT Stratis Testnet'];
const OTHER_ADDRESS = { 'BCA Bitcoin Atom': ['segwit'], 'BTX Bitcore': ['segwit'], 'LTCt Litecoin Testnet': ['wrapped', 'segwit'], 'DOGEt Dogecoin Testnet': ['wrapped', 'segwit'] };
test('all 205 networks give the same answers as iancoleman/bip39 0.5.6, except where the project\'s code differs', () => {
  const tree = open('abandon abandon ability');
  const classic = c.NETWORKS.filter((n) => n.classic);
  expect(classic.length).toBe(205);
  let rows = 0;
  for (const n of classic) {
    const old = parity[n.id];
    for (const [form, path, address, publicKey, privateKey] of old.rows) {
      if (OTHER_ADDRESS[n.id]?.includes(form) && !c.formsOf(n).includes(form)) continue; // a form the network does not have
      const row = c.rowAt(tree, n, form, path);
      if (OTHER_ADDRESS[n.id]?.includes(form)) { expect(row.address).not.toBe(address); continue; }
      if (address && !['EOS', 'FIO'].includes(n.ticker)) expect([n.id, form, row.address]).toEqual([n.id, form, address]);
      expect([n.id, row.publicKey]).toEqual([n.id, publicKey]);
      if (OTHER_WIF.includes(n.id)) expect(row.privateKey).not.toBe(privateKey);
      else if (privateKey) expect([n.id, row.privateKey]).toEqual([n.id, privateKey]);
      rows++;
    }
    for (const [form, path, xprv, xpub] of old.keys ?? []) if (c.formsOf(n).includes(form)) expect([n.id, form, c.extendedKeys(tree.root.derive(path), n, form)]).toEqual([n.id, form, { xprv, xpub }]);
  }
  expect(rows).toBeGreaterThan(250);
});
test('Bitcoin Cash and SLP answers from the older tool\'s own tests', () => {
  const tree = open('abandon abandon ability');
  const row = (id, form, path) => c.rowAt(tree, net(id), form, path);
  expect(row('BCH Bitcoin Cash', 'cashaddr', "m/44'/145'/0'/0/0").address).toBe('bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps');
  expect(row('BCH Bitcoin Cash', 'bitpay', "m/44'/145'/0'/0/0").address).toBe('CZnpA9HPmvhuhLLPWJP8rNDpLUYXy1LXFk');
  expect(row('SLP Simple Ledger Protocol', 'cashaddr', "m/44'/245'/0'/0/0").address).toBe('simpleledger:qrtffz6ajfsn74gpur7y3epjquz42pvww5acewqmre');
});
test('BIP49, BIP84 and BIP86 vectors', () => {
  const tree = open(v.ABANDON);
  const tb = net('BTC Bitcoin Testnet');
  const btc = net('BTC Bitcoin');
  const wrapped = c.rowAt(tree, tb, 'wrapped', "m/49'/1'/0'/0/0");
  expect([wrapped.address, wrapped.privateKey]).toEqual([v.BIP49.address, v.BIP49.wif]);
  expect(c.extendedKeys(tree.root.derive("m/49'/1'/0'"), tb, 'wrapped').xpub).toBe(v.BIP49.xpub);
  for (const [path, address, wif] of v.BIP84.rows) expect(c.rowAt(tree, btc, 'segwit', path)).toMatchObject({ address, privateKey: wif });
  expect(c.extendedKeys(tree.root, btc, 'segwit').xprv).toBe(v.BIP84.root);
  expect(c.extendedKeys(tree.root.derive("m/84'/0'/0'"), btc, 'segwit').xpub).toBe(v.BIP84.xpub);
  for (const [path, address] of v.BIP86) expect(c.rowAt(tree, btc, 'taproot', path).address).toBe(address);
});
test('Stellar SEP-0005 vectors', () => {
  const tree = open(v.SEP5.phrase);
  for (const [path, address, privateKey] of v.SEP5.rows) expect(c.rowAt(tree, net('XLM Stellar'), 'legacy', path)).toMatchObject({ address, privateKey });
});
test('VeChain SDK vector, five addresses through the table', () => {
  const tree = open(v.VECHAIN.phrase);
  expect(c.tablePaths(v.VECHAIN.base, 0, 5, false).map((p) => c.rowAt(tree, net('VET VeChain'), 'legacy', p).address)).toEqual(v.VECHAIN.addresses);
});
test('well-known Ethereum vector and the key Harmony\'s hmy CLI exports', () => {
  expect(c.rowAt(open(v.ABANDON), net('ETH Ethereum'), 'legacy', "m/44'/60'/0'/0/0").address).toBe('0x9858EfFD232B4033E47d90003D41EC34EcaEda94');
  expect(c.rowAt(trust, net('ONE Harmony'), 'legacy', "m/44'/1023'/0'/0/0").privateKey).toBe('0x9a4c18e36900468f55c3cfde1c1864b681ab422455e693d271335f794dc4fb93');
});
test('BIP32 vectors, custom and hardened paths', () => {
  const tree = c.treeFromSeed(hexToBytes(v.BIP32.seed));
  for (const [path, xprv] of Object.entries(v.BIP32.xprv))
    expect(c.rowAt(tree, net('ETH Ethereum'), 'legacy', path).privateKey).toBe('0x' + bytesToHex(HDKey.fromExtendedKey(xprv).privateKey));
});
test('extended keys: read back, watch-only and damaged', () => {
  const btc = net('BTC Bitcoin');
  const pub = c.parseExtendedKey(v.BIP84.xpub, btc);
  expect(pub.form).toBe('segwit');
  const row = c.rowAt({ root: pub.node }, btc, 'segwit', 'm/0/0');
  expect([row.address, row.privateKey]).toEqual([v.BIP84.rows[0][1], null]);
  expect(() => c.rowAt({ root: pub.node }, btc, 'segwit', "m/0'/0")).toThrow();
  expect(c.parseExtendedKey(v.BIP84.root, btc).node.privateKey.length).toBe(32);
  expect(c.parseExtendedKey(v.BIP84.xpub.replace('Q2A', 'Q2B'), btc)).toBe(null);
  expect(c.parseExtendedKey('xpub', btc)).toBe(null);
});

// ---------- phrases ----------
test('BIP39 vectors in all ten languages', () => {
  expect(Object.keys(bip39).sort()).toEqual(Object.keys(c.LANGUAGES).sort());
  for (const [lang, rows] of Object.entries(bip39)) rows.forEach(([ent, phrase, seed], i) => {
    expect(c.entropyToPhrase(hexToBytes(ent), lang).normalize('NFKD').replaceAll('\u3000', ' ')).toBe(phrase.normalize('NFKD').replaceAll('\u3000', ' '));
    expect(bytesToHex(c.checkPhrase(phrase, lang).entropy)).toBe(ent);
    if (i % 8 === 0) expect(bytesToHex(c.phraseToSeed(phrase, 'TREZOR'))).toBe(seed);
  });
});
test('phrase checks', () => {
  expect(c.normalizePhrase('  Shoot\n island ')).toBe('shoot island');
  expect(c.checkPhrase('shoot islnd').badWords).toEqual([2]);
  expect(c.checkPhrase('shoot island').reason).toBe('count');
  expect(c.checkPhrase('').reason).toBe('count');
  expect(c.checkPhrase('abandon '.repeat(12).trim()).reason).toBe('checksum');
  expect(c.checkPhrase(v.TRUST_PHRASE)).toMatchObject({ ok: true, lang: 'english', short: false });
  expect(c.checkPhrase('abandon abandon ability').short).toBe(true);
});
test('language detection and translation keep the entropy', () => {
  for (const lang of Object.keys(c.LANGUAGES)) {
    const other = c.translatePhrase(v.TRUST_PHRASE, lang);
    expect(c.translatePhrase(other, 'english')).toBe(v.TRUST_PHRASE);
  }
  expect(c.detectLanguage('hola abdomen ábaco')).toBe('spanish');
});
test('typed entropy and split cards match the older tool', () => {
  const types = { 'base 6': 'base6', 'base 10': 'base10', hexadecimal: 'hex' };
  for (const [type, text, words, phrase, cards] of entropy) {
    const r = c.readEntropy(text, undefined, words);
    expect([r.type, r.phrase]).toEqual([types[type] ?? type, phrase]);
    expect(c.splitCards(phrase).map((x, i) => `Card ${i + 1}: ${x}`).join('\n')).toBe(cards.replaceAll('\r', ''));
  }
  expect(c.readEntropy('0'.repeat(128), 'binary').phrase).toBe(v.ABANDON);
  expect(c.readEntropy('123', 'dice').phrase).toBe('');
  expect(c.readEntropy('123', 'dice').weak).toBe(true);
});
test('any two cards hold every word', () => {
  const cards = c.splitCards(v.TRUST_PHRASE).map((x) => x.split(' '));
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) expect(cards[a].map((w, i) => (w === 'XXXX' ? cards[b][i] : w)).join(' ')).toBe(v.TRUST_PHRASE);
});
test('new phrases are valid and differ', () => {
  for (const n of [3, 12, 15, 18, 21, 24]) expect(c.checkPhrase(c.randomPhrase(n))).toMatchObject({ ok: true, count: n });
  expect(c.randomPhrase(12)).not.toBe(c.randomPhrase(12));
});
test('word suggestions come from the list', () => {
  expect(c.suggestWords('isl')).toEqual(['island']);
  expect(c.suggestWords('ab')).toEqual(['abandon', 'ability', 'able', 'about', 'above', 'absent']);
  expect(c.suggestWords('islnd')[0]).toBe('island');
  expect(c.suggestWords('burdne')[0]).toBe('burden');
  expect(c.suggestWords('kruel')[0]).toBe('cruel');
  for (const none of ['', 'a', 'qqqqqqqq', 'x'.repeat(500), 'جزیره']) expect(c.suggestWords(none)).toEqual([]);
  expect(['about', 'abot', 'abuot', 'aboutt', 'abaut'].map((w) => c.typos(w, 'about'))).toEqual([0, 1, 1, 1, 1]);
  expect(c.splitWords(' Shoot\n islnd')).toEqual([{ word: 'shoot', start: 1, end: 6 }, { word: 'islnd', start: 8, end: 13 }]);
});
test('repair finds one missing, unknown, wrong, extra or swapped word', () => {
  const w = v.TRUST_PHRASE.split(' ');
  const finds = (words) => { for (const r of c.repairs(words.join(' '))) if (r.phrase === v.TRUST_PHRASE) return r; };
  expect(finds(w.toSpliced(4, 1))).toMatchObject({ kind: 'missing', at: 5, word: 'burden' });
  expect(finds(w.with(4, '?'))).toMatchObject({ kind: 'word', at: 5 });
  expect(finds(w.with(4, 'burdne'))).toMatchObject({ kind: 'word', at: 5 });
  expect(finds(w.with(7, 'zoo'))).toMatchObject({ kind: 'word', at: 8 });
  expect(finds(w.toSpliced(3, 0, 'zoo'))).toMatchObject({ kind: 'extra', at: 4 });
  expect(finds(w.with(2, w[9]).with(9, w[2]))).toMatchObject({ kind: 'swap', at: 3, with: 10 });
  expect([...c.repairs(w.with(1, '?').with(2, '?').join(' '))]).toEqual([]);
  for (const r of c.repairs(w.with(0, '?').join(' '))) expect(c.checkPhrase(r.phrase).ok).toBe(true);
});

// ---------- finding ----------
test('damaged or unknown addresses are not recognized', () => {
  for (const bad of ['', '0x1234', c.SAMPLE.harmony.replace('Ca7', 'ca7'), 'one1a50tun737ulcvwy0yvve0pvu5skq0kjargvhwf', 'bc1quvuarfksewfeuevuc6tn0kfyptgjvwsvrprk9e', '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN3', v.TRUST_PHRASE])
    expect([bad, c.recognize(bad).length]).toEqual([bad, 0]);
});
test('Rootstock spelling (ERC-1191) is accepted, a changed letter is not', () => {
  for (const a of v.ERC1191_ROOTSTOCK) expect(c.recognize(a).find((x) => x.net.id === 'R-BTC RSK').address).toBe(a);
  expect(c.recognize(v.ERC1191_ROOTSTOCK[0].replace('F', 'f'))).toEqual([]);
});
test('search finds addresses in usual and unusual places', () => {
  const cases = [
    ['BTC Bitcoin', 'segwit', "m/84'/0'/0'/0/7"], ['BTC Bitcoin', 'legacy', "m/0'/0'/3'"], ['BTC Bitcoin', 'taproot', "m/86'/0'/2'/0/0"],
    ['BTC Bitcoin', 'wrapped', "m/49'/0'/0'/1/4"], ['ETH Ethereum', 'legacy', "m/44'/60'/0'/3"], ['ETH Ethereum', 'legacy', "m/44'/60'/4'/0/0"],
    ['SOL Solana', 'legacy', "m/44'/501'/2'/0'"], ['SOL Solana', 'legacy', "m/44'/501'/0'"], ['LUNA Terra', 'legacy', "m/44'/118'/0'/0/0"], ['TRX Tron', 'legacy', "m/44'/195'/0'/0/2"],
  ];
  for (const [id, form, path] of cases) {
    const { address } = c.rowAt(trust, net(id), form, path);
    const { match } = search(trust, c.recognize(address));
    expect([id, match && c.rowAt(trust, match.net, match.form, match.path).address]).toEqual([id, address]);
  }
});
test('ONE sent to an Ethereum-format address is found on the Harmony path', () => {
  expect(search(trust, c.recognize(c.SAMPLE.harmony)).match).toMatchObject({ path: "m/44'/1023'/0'/0/0", net: net('ONE Harmony') });
  expect(search(trust, c.recognize(c.SAMPLE.one)).match.path).toBe("m/44'/1023'/0'/0/0");
});
test('a custom path is tried first and a foreign address is not found', () => {
  const eth = net('ETH Ethereum');
  const { address } = c.rowAt(trust, eth, 'legacy', "m/7'/8/9");
  const targets = [{ net: eth, form: 'legacy', address }];
  expect(search(trust, targets, { custom: "m/7'/8/9" }).match.checked).toBe(1);
  expect(search(trust, targets).match).toBe(null);
});

// ---------- tools ----------
test('BIP85 vectors', () => {
  const root = HDKey.fromExtendedKey(v.BIP85.root);
  for (const [app, options, wanted] of v.BIP85.outputs) expect(c.bip85(root, app, 0, options)).toBe(wanted);
});
for (const [password, locked, wif, compressed] of v.BIP38)
  test(`BIP38 vector ${locked.slice(0, 8)}`, async () => {
    const key = c.readKey(wif);
    expect(key.compressed).toBe(compressed);
    expect(await c.bip38Encrypt(key.priv, password, compressed)).toBe(locked);
    const open = await c.bip38Decrypt(locked, password);
    expect(c.writeWif(open.priv, open.compressed)).toBe(wif);
  }, 60000);
// Made with the Groestlcoin library inside iancoleman/bip39 0.5.6.
test('BIP38 for Groestlcoin uses its own checksum', async () => {
  const grs = net('GRS Groestlcoin');
  const priv = hexToBytes('0c28fca386c7a227600b2fe50b7cae11ec86d3bf1fbe471be89827e19d72aa1d');
  for (const [compressed, locked] of [[true, '6PYXAv3qRU5kjRpkDbuQbzGFpkAxfPBcK5DtKetAPkdt49YqfQyDBZU1Tr'], [false, '6PRTt2ZcJ77xw3gdZ78QhzuFLHuSyzGYDmjhanYJwG45fLSAct5fvkYXjV']]) {
    expect(await c.bip38Encrypt(priv, 'TestingOneTwoThree', compressed, grs)).toBe(locked);
    expect(bytesToHex((await c.bip38Decrypt(locked, 'TestingOneTwoThree', grs)).priv)).toBe(bytesToHex(priv));
  }
  const row = c.rowAt(open(c.SAMPLE.phrase), grs, 'segwit', "m/84'/17'/0'/0/0");
  const key = c.readKey(row.privateKey, grs);
  expect(c.writeWif(key.priv, key.compressed, grs.v[2], grs)).toBe(row.privateKey);
  expect(c.readKey(row.privateKey)).toBe(null);
}, 60000);

// The two examples of the Web3 Secret Storage document.
test('Keystore files', async () => {
  const secret = '7a28b5ba57c53603b0b07b56bba752f7784bf506fa95edc395f5cf6c7514fe9d';
  const { file, password } = c.SAMPLE_KEYSTORE;
  expect(bytesToHex((await c.openKeystore(file, password)).priv)).toBe(secret);
  const scrypt = { crypto: { cipher: 'aes-128-ctr', cipherparams: { iv: '83dbcc02d8ccb40e466191a123791e0e' }, ciphertext: 'd172bf743a674da9cdad04534d56926ef8358534d458fffccd4e6ad2fbde479c', kdf: 'scrypt', kdfparams: { dklen: 32, n: 262144, p: 8, r: 1, salt: 'ab0c7876052600dd703518d6fc3fe8984592145b591fc8fb5c6d43190334ba19' }, mac: '2103ac29920d71da29f15d75b4a16dbe95cfd7ff8faea1056c33131d846e3097' }, id: '3198bc9c-6672-5ab3-d995-4942343ae5b6', version: 3 };
  expect(bytesToHex((await c.openKeystore(JSON.stringify(scrypt), password)).priv)).toBe(secret);
  const own = '008aeeda4d805471df9b2a5b0f38a0c3bcba786b';
  expect((await c.openKeystore(JSON.stringify({ ...scrypt, address: own }), password)).same).toBe(true);
  expect((await c.openKeystore(JSON.stringify({ ...scrypt, address: '00' + own.slice(2, 38) + '00' }), password)).same).toBe(false);
  await expect(c.openKeystore(file, 'nope')).rejects.toThrow('password');
  const wild = (kdfparams) => JSON.stringify({ ...scrypt, crypto: { ...scrypt.crypto, kdfparams: { ...scrypt.crypto.kdfparams, ...kdfparams } } });
  for (const bad of ['', '{}', 'null', '[]', '{"version":3,"crypto":null}', wild({ n: 2 ** 30 }), wild({ n: 1000 }), wild({ r: 1e9 }), wild({ dklen: 16 }), wild({ salt: 'zz' }), file.replace('"version":3', '"version":1')]) expect(c.readKeystore(bad)).toBe(null);
}, 60000);

test('MetaMask vault data', async () => {
  const { file, password, key } = c.SAMPLE_META;
  const open = await c.openMetaMask(file, password);
  expect(open.find((x) => x.phrase)?.phrase).toBe(c.SAMPLE.phrase);
  expect(open.find((x) => x.keys)?.keys).toEqual([key]);
  expect(open.find((x) => x.other)?.other).toBe('Ledger Hardware'); // a hardware keyring holds no key here
  // The vault is found even buried in a storage file, with other data around it.
  const buried = `\x00\x01junk{"a":1}` + file + `tail}}\x00noise`;
  expect(c.readMetaMask(buried).length).toBe(1);
  expect((await c.openMetaMask(buried, password))[0].phrase).toBe(c.SAMPLE.phrase);
  await expect(c.openMetaMask(file, 'nope')).rejects.toThrow('password');
  for (const bad of ['', 'no vault here at all', '{"iv":"x"}', JSON.stringify({ iv: 'short', data: 'short', salt: 'short' })]) await expect(c.openMetaMask(bad, password)).rejects.toThrow('format');
  // At most MAX_VAULTS are kept, and the same one is not kept twice.
  expect(c.readMetaMask(file.repeat(3)).length).toBe(1);
  expect(c.readMetaMask(Array.from({ length: c.MAX_VAULTS + 5 }, (_, i) => file.replace(/"iv":"[^"]+"/, `"iv":"${btoa(String(i).padStart(16, '0')).slice(0, 22)}=="`)).join('\n')).length).toBe(c.MAX_VAULTS);
}, 60000);
test('Phantom vault data', async () => {
  const { file, password, key, address } = c.SAMPLE_PHANTOM;
  const answer = [{ phrase: c.SAMPLE.phrase }, { key, address }];
  expect(await c.openPhantom(file, password)).toEqual(answer);
  expect(c.vaultKind(file)).toBe('phantom');
  // Found between other data, and only once.
  expect(await c.openPhantom(`\x00junk ${'Ab1'.repeat(40)} ${file}${file}\x07tail`, password)).toEqual(answer);
  await expect(c.openPhantom(file, 'nope')).rejects.toThrow('password');
  for (const bad of ['', '{}', 'a'.repeat(1e5), file.replaceAll('"salt"', `"salt${'x'.repeat(30)}"`)]) await expect(c.openPhantom(bad, password)).rejects.toThrow('format');
  const [main, ...rest] = JSON.parse(file).map((x) => JSON.stringify(x));
  await expect(c.openPhantom(main, password)).rejects.toThrow('part');
  await expect(c.openPhantom(rest.join('\n'), password)).rejects.toThrow('part');
  // The two locked main keys that github.com/cyclone-github/phantom_pwn publishes; their password is "password".
  const seen = [['pbkdf2', '5pLvA3bCjNGYBbSjjFY3mdPknwFfp3cz9dCBv6izyyrqEhYCBkKwo3zZUzBP44KtY3', 'NZT6kw5Cd5VeZu5yJGJcFcP24tnmg4xsR', 'A43vTZnm9c5CiQ6FLTdV9v'], ['scrypt', '37fJoKsB9vwnKEzPgc2AHtYVsPTTzrXdTGacbgWxLxbiS7Ri3P3iNnf8csaKwJ4wpk', '49aomus4HiKLyg7F66pSinR4tpuUuJDHX', 'M1PMFn4p4gdCxZDzf8qX71']];
  for (const [kdf, encrypted, nonce, salt] of seen) {
    const text = JSON.stringify({ encryptedKey: { digest: 'sha256', encrypted, iterations: 10000, kdf, nonce, salt }, version: 1 });
    await expect(c.openPhantom(text, 'password')).rejects.toThrow('part');
    await expect(c.openPhantom(text, 'Password')).rejects.toThrow('password');
  }
}, 60000);
test('storage files of Chrome', () => {
  const bytes = (...x) => Uint8Array.from(x.flatMap((y) => (typeof y === 'string' ? [...y].map((z) => z.charCodeAt(0)) : y)));
  const text = (x) => String.fromCharCode(...x);
  // Snappy: a piece as it is, a copy that repeats itself, a copy with a long distance.
  expect(text(c.unsnappy(bytes(12, 0x08, 'abc', 0x15, 0x03)))).toBe('abcabcabcabc');
  expect(text(c.unsnappy(bytes(7, 0x08, 'abc', 0x0e, 0x03, 0x00)))).toBe('abcabca');
  for (const bad of [[], [5], [3, 0x08, 97], [12, 0x08, 97, 98, 99, 0x15, 0x04], [12, 0x08, 97, 98, 99, 0x15, 0x00], [255, 255, 255, 255, 127, 0], [200, 1, 0x00, 97]]) expect(() => c.unsnappy(bytes(bad))).toThrow('damaged');
  // A value cut in two by a log file is whole again.
  const cut = bytes([1, 2, 3, 4, 5, 0, 2], 'hello', [1, 2, 3, 4, 6, 0, 4], ' world');
  expect(c.storageText(cut)).toContain('hello world');
  expect(c.storageText(bytes('{"version":3}'))).toBe('{"version":3}');
  // A table with one compressed block. The second value is cut by the compression in the raw file.
  const pack = [12, 0x08, ...bytes('abc'), 0x15, 0x03];
  const data = bytes(pack, [1, 0, 0, 0, 0]), index = bytes([0, 1, 2, 107, 0, pack.length, 0, 0, 0, 0, 1, 0, 0, 0]);
  const foot = bytes([0, 0, data.length, index.length], Array(36).fill(0), [0x57, 0xfb, 0x80, 0x8b, 0x24, 0x75, 0x47, 0xdb]);
  expect(c.storageText(bytes([...data], [...index], [0, 0, 0, 0, 0], [...foot]))).toContain('abcabcabcabc');
});
test('how long guessing would take', () => {
  // More events of the same kind, or more different symbols, never make the guess easier.
  const dice = (n) => Array.from({ length: n }, (_, i) => String((i % 6) + 1));
  expect(c.entropyStrength(dice(50), 50 * Math.log2(6))).toBeGreaterThan(c.entropyStrength(dice(20), 20 * Math.log2(6)));
  // A list capped by its own bits: 20 fair coin throws are worth 20 bits, not more.
  expect(c.entropyStrength('01011010011001011010'.split(''), 20)).toBeLessThanOrEqual(20);
  // A plain pattern is nearly worthless however long it is.
  expect(c.entropyStrength('1'.repeat(80).split(''), 80)).toBeLessThan(6);
  expect(c.entropyStrength('123456'.repeat(20).split(''), 120)).toBeLessThan(12);
  // A run of numbers counting up is weak; a jumble is not.
  expect(c.passwordStrength('123456')).toBeLessThan(c.passwordStrength('7291845063'));
  // A longer or more mixed password is worth at least as much.
  expect(c.passwordStrength('Tr0ub4dour&3')).toBeGreaterThan(c.passwordStrength('password'));
  expect(c.passwordStrength('aaaaaaaa')).toBeLessThan(c.passwordStrength('kqxwmzfp'));
  expect(c.passwordStrength('')).toBe(0);
  // crackSeconds: one more bit doubles the time; a higher guess rate shortens it.
  expect(c.crackSeconds(41, c.RATE.PHRASE) / c.crackSeconds(40, c.RATE.PHRASE)).toBeCloseTo(2);
  expect(c.crackSeconds(40, c.RATE.LOCK)).toBeGreaterThan(c.crackSeconds(40, c.RATE.PHRASE));
});

const right = (tries, want = c.SAMPLE.phrase) => { let n = 0; for (const x of tries) if (x && ++n && x.phrase === want) return { ...x, n }; return null; };
test('unknown words: known places, unknown places, three words and first letters', async () => {
  const words = c.SAMPLE.phrase.split(' ');
  const gap = c.wordPlan(words.with(0, '?').with(11, '?').join(' '));
  expect([gap.total, gap.blocks]).toEqual([262144, 2048]);
  let n = 0;
  for (const x of c.wordTries(gap)) if (x && ++n % 20000 === 1) expect(c.checkPhrase(x.phrase).ok).toBe(true);
  expect(n).toBe(262144);
  const hit = right(c.wordTries(gap));
  expect(hit.changed).toEqual([[1, 'shoot'], [12, 'above']]);
  // Going on from its block finds it again, going on after it does not.
  expect(right(c.wordTries(gap, hit.block)).n).toBeLessThan(200);
  expect(right(c.wordTries({ ...gap, layouts: gap.layouts }, 2047))).toBe(null);
  // Close spellings first.
  expect(right(c.wordTries(c.wordPlan(words.with(1, 'islnad').with(4, 'burdem').join(' ')))).n).toBeLessThan(200);
  // Two missing words anywhere: 66 ways to place them in 12.
  const lost = c.wordPlan(words.toSpliced(10, 2).join(' '));
  expect([lost.layouts.length, lost.blocks, lost.total]).toEqual([66, 66 * 2048, 66 * 262144]);
  const at = lost.layouts.findIndex((l) => l.places.join() === '10,11');
  expect(right(c.wordTries(lost, at * 2048 + c.indexOf('destroy'))).changed).toEqual([[11, 'destroy'], [12, 'above']]);
  // One known and one unknown place.
  expect(c.wordPlan(words.with(0, '?').toSpliced(5, 1).join(' ')).layouts.length).toBe(11);
  // Three words, two of them with known letters.
  const three = c.wordPlan(words.with(0, 'sho?').with(5, 'budg?').with(11, '?').join(' '));
  expect(right(c.wordTries(three)).changed).toEqual([[1, 'shoot'], [6, 'budget'], [12, 'above']]);
  expect(c.wordPlan(words.with(0, '?').with(5, '?').with(11, '?').join(' ')).total).toBe(2 ** 29);
  for (const bad of [c.SAMPLE.phrase, 'xyzz? ' + words.slice(1).join(' '), words.fill('?', 0, 4).join(' '), words.with(0, '?').slice(0, 10).join(' '), '']) expect(c.wordPlan(bad)).toBe(null);
  expect(bytesToHex(await c.fastSeed(c.SAMPLE.phrase, 'ő', 2048))).toBe(bytesToHex(c.phraseToSeed(c.SAMPLE.phrase, 'ő')));
}, 30000);
test('one unknown word with known first letters', () => {
  const found = [...c.repairs(c.SAMPLE.phrase.replace('burden', 'bur?'))];
  expect(found.some((x) => x.phrase === c.SAMPLE.phrase) && found.every((x) => x.word.startsWith('bur'))).toBe(true);
});
test('words in the wrong order: every order once, equal words not twice', () => {
  const words = c.SAMPLE.phrase.split(' ');
  const mixed = [...words.slice(0, 5), ...words.slice(5).reverse()].join(' ');
  const plan = c.orderPlan(mixed, [1, 2, 3, 4, 5]);
  const hit = right(c.orderTries(plan));
  expect(right(c.orderTries(plan, hit.block)).block).toBe(hit.block);
  const all = [...c.orderTries(plan)].filter(Boolean).map((x) => x.phrase);
  expect(new Set(all).size).toBe(all.length);
  // Compared with a plain count of the 5040 orders that pass the checksum.
  const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders(list.toSpliced(i, 1)).map((r) => [x, ...r])));
  expect(all.length).toBe(orders(words.slice(5)).filter((r) => c.checkPhrase([...words.slice(0, 5), ...r].join(' ')).ok).length);
  const twice = `${'abandon '.repeat(11)}about`; // 12 orders, one for each place of "about"
  const plan2 = c.orderPlan(twice);
  expect(plan2.total).toBe(12 / 16);
  const few = c.orderPlan(twice, [1, 2, 3, 4, 5, 6]);
  expect([...c.orderTries(few)].filter(Boolean).map((x) => x.phrase)).toEqual([twice]);
  for (const [text, fixed] of [[c.SAMPLE.phrase.replace('shoot', '?'), []], [c.SAMPLE.phrase, [13]], [c.SAMPLE.phrase, [NaN]], [`${'abandon '.repeat(23)}art`, []], [words.slice(1).join(' '), []]]) expect(c.orderPlan(text, fixed)).toBe(null);
});
test('passwords from pieces', () => {
  const plan = c.passwordPlan('ali\n۱۳۷۰\n@', true);
  const all = [...plan.guesses()];
  expect(all.length).toBe(plan.total);
  for (const x of ['ali', 'Ali1370', '1370Ali', 'ALI70', 'Ali@1370', 'ali-1370']) expect(all).toContain(x);
  expect([...c.passwordPlan(' a \nb\n\nb', false).guesses()]).toEqual([' a ', 'b']);
  expect(c.passwordPlan('1\n2\n3\n4\n5\n6\n7', true)).toBe(null);
  const { tree } = { tree: c.treeFromSeed(c.phraseToSeed(c.SAMPLE.phrase, 'Ali1370')) };
  expect(c.rowAt(tree, c.findNetwork('ETH Ethereum'), 'legacy', "m/44'/60'/0'/0/0").address).toBe(c.SAMPLE.locked);
});
test('the number to continue from belongs to one search', () => {
  const about = ['words', c.SAMPLE.ethereum, 'ETH Ethereum', "m/44'/60'/0'/0/0", 262144, 2048];
  const code = c.resumeCode(1588, about);
  expect([c.readResume(code, about), c.readResume(` ${code.toUpperCase()} `, about), c.readResume('', about)]).toEqual([1588, 1588, 0]);
  for (const bad of ['1588', code + '0', 'x']) expect(c.readResume(bad, about)).toBe(NaN);
  expect(c.readResume(code, about.with(4, 5))).toBe(NaN);
});
test('damaged private keys', () => {
  const last = (work) => { for (;;) { const x = work.next(); if (x.done) return x.value; } };
  const fix = (text, targets) => last(c.fixKey(c.readDamaged(text), targets));
  const wif = 'L44B5gGEpqEDRS9vVPz7QT35jcBG2r3CZwSwQ4fCewXAhAhqGVpP'; // all from the BIP38 document
  const old = '5KN7MzqK5wt2TP1fQCYyHBtDrXdJuXbUzm4A9rKAteGu3Qi5CVR';
  const sealed = '6PYNKZ1EAgYgmQfmNVamxyXVWHzK5s6DGhwP4J5o44cvXdoY7sRzhtpUeo';
  for (const good of [wif, old, sealed]) {
    const swapped = good.slice(0, 20) + good[21] + good[20] + good.slice(22);
    for (const bad of [good, good.replace(good[9], '0'), good.slice(0, 20) + good.slice(21), good.slice(0, 20) + 'z' + good.slice(20), swapped, good.slice(0, 10) + '??' + good.slice(12), good.slice(0, -2) + '??', '??' + good.slice(2)]) expect([bad, fix(bad)?.text]).toEqual([bad, good]);
  }
  expect(fix(wif.slice(0, 1) + '1' + wif.slice(2, 5) + '1' + wif.slice(6)).text).toBe(wif);
  const hex = 'cbf4b9f70470856bb4f40f80b87edb90865997ffee6df315ab166d713af433a5';
  const eth = c.recognize(c.keyRow(c.findNetwork('ETH Ethereum'), 'legacy', c.readKey(hex).priv).address);
  for (const bad of [hex, hex.replace('70470', '7?47?'), hex.replace('70470', '70471')]) expect(fix(bad, eth)?.text).toBe(hex);
  expect(fix(hex)).toBe(null);
  for (const bad of ['', 'hello', wif.slice(0, 40), wif.replace('L44B5', '?????'), wif.slice(2).replace('gG', '??')]) expect(c.readDamaged(bad)).toBe(null);
});
test('BIP38 refuses a wrong password and a damaged key', async () => {
  await expect(c.bip38Decrypt(v.BIP38[3][1], 'nope')).rejects.toThrow('password');
  await expect(c.bip38Decrypt('6P123', 'x')).rejects.toThrow('format');
}, 60000);
test('single keys as WIF or hex', () => {
  expect(c.readKey('0x' + 'ff'.repeat(32))).toBe(null);
  expect(c.readKey('0x' + '01'.repeat(32)).compressed).toBe(true);
  expect(c.readKey(v.BIP38[3][2].replace('L4', 'L5'))).toBe(null);
});

// ---------- BEP2 recovery ----------
test('BEP2 message and signature of the BNB Chain contract test', () => {
  const x = v.BEP299;
  expect(bytesToHex(ripemd160(sha256(hexToBytes(x.publicKey.slice(2)))))).toBe(x.owner);
  expect(c.checkBep2(c.bep2Message(x.symbol, x.amount, x.recipient, x.chain), x.signature, x.publicKey)).toBe(true);
  for (const bad of [['BNB', x.amount + 1n, x.recipient, x.chain], ['BNC', x.amount, x.recipient, x.chain], ['BNB', x.amount, c.SAMPLE.ethereum, x.chain], ['BNB', x.amount, x.recipient]])
    expect(c.checkBep2(c.bep2Message(...bad), x.signature, x.publicKey)).toBe(false);
});
test('BEP2 signature from words, for the main network', () => {
  const node = trust.root.derive("m/44'/714'/0'/0/0");
  const s = c.signBep2(node.privateKey, 'BNB', 150000000n, c.SAMPLE.ethereum);
  expect(s.message).toContain('"chain_id":"Binance-Chain-Tigris"');
  expect(s.signature).toMatch(/^0x[0-9a-f]{128}$/);
  expect(c.checkBep2(s.message, s.signature, s.publicKey)).toBe(true);
  expect(search(trust, c.recognize(c.SAMPLE.bnb)).match.path).toBe("m/44'/714'/0'/0/0");
});
test('BEP2 amounts and symbols as people type them', () => {
  expect(['1.5', '0.00001', '۱٫۵', '7'].map(c.readBep2Amount)).toEqual([150000000n, 1000n, 150000000n, 700000000n]);
  for (const bad of ['', '0', '-1', '1,5', '1.123456789', '1e3', '.5']) expect(c.readBep2Amount(bad)).toBe(null);
  expect([' bnb ', 'twt-8c2', 'BTCB-1DE', 'ABC-12AM'].map(c.readBep2Symbol)).toEqual(['BNB', 'TWT-8C2', 'BTCB-1DE', 'ABC-12AM']);
  for (const bad of ['', 'TWT', 'TWT-8C', 'BNB-']) expect(c.readBep2Symbol(bad)).toBe(null);
});

test('BEP2 codes, proof and transaction data of the BNB Chain example', () => {
  const x = { from: bep2.from, symbol: 'CAKE-435', amount: 1000n, to: bep2.to, publicKey: bep2.ownerPubKey, signature: bep2.ownerSignature };
  expect(c.readRequest(c.writeRequest(x))).toEqual({ from: x.from, symbol: x.symbol, amount: x.amount, to: x.to });
  const text = c.writeSigned(x);
  expect(c.readSigned(` ${text.replaceAll(' ', '\n')} `)).toEqual(x);
  for (const [a, b] of [['0.00001000', '0.00001001'], ['CAKE-435', 'CAKE-436'], [x.to, c.SAMPLE.ethereum], [x.from, c.SAMPLE.bnb], ['SIGNED', 'REQUEST']]) expect(c.readSigned(text.replace(a, b))).toBe(null);
  const answer = { proofs: bep2.merkleProof, approval_signature: bep2.approvalSignature };
  const ok = c.readApproval(x, answer);
  expect(c.recoverData(x, ok)).toBe(bep2.data);
  for (const bad of [null, {}, { ...answer, proofs: answer.proofs.slice(1) }, { ...answer, approval_signature: '0x00' }]) expect(c.readApproval(x, bad)).toBe(null);
  expect(c.readApproval({ ...x, amount: 1001n }, answer)).toBe(null);
  expect(c.withdrawData('0x' + '0'.repeat(40), x.to)).toBe('0xcf419844' + '0'.repeat(88) + x.to.slice(2).toLowerCase());
});
test('the online page recognizes secrets, and only secrets', () => {
  for (const s of [c.SAMPLE.phrase, 'shoot island position soft burden', v.BIP38[3][2], v.BIP38[3][1], '0x' + 'ab'.repeat(32), 'ab'.repeat(32), c.translatePhrase(c.SAMPLE.phrase, 'japanese')]) expect(c.looksSecret(s)).toBe(true);
  for (const s of ['', c.SAMPLE.bnb, c.SAMPLE.ethereum, c.writeSigned({ from: bep2.from, symbol: 'BNB', amount: 1n, to: bep2.to, publicKey: bep2.ownerPubKey, signature: bep2.ownerSignature })]) expect(c.looksSecret(s)).toBe(false);
  expect(c.readBscAddress(c.SAMPLE.ethereum.toLowerCase())).toBe(c.SAMPLE.ethereum);
  expect(c.readBscAddress(c.SAMPLE.ethereum.replace('F3', 'f3'))).toBe(null);
});

// ---------- input and output ----------
test('help pages and install texts exist in every language, and every button leads to a task', async () => {
  const { HELP } = await import('../src/help-text.js');
  const { GROUPS } = await import('../src/icons.js');
  const jobs = GROUPS.flatMap(([, list]) => list);
  for (const [slug, pair] of Object.entries(HELP)) {
    expect([slug, pair.length]).toEqual([slug, LANGS.length]);
    expect(jobs).toContain(pair[0].button[0]);
  }
  for (const [k, pair] of Object.entries(INSTALL_TEXT)) expect([k, pair.length, pair.every(Boolean)]).toEqual([k, LANGS.length, true]);
});
test('table limits', () => {
  expect(c.tablePaths('m', 0, 1, true)).toEqual(["m/0'"]);
  for (const bad of [['x', 0, 5], ['m', -1, 5], ['m', 0, 0], ['m', 0, c.MAX_ROWS + 1], ['m', 1.5, 5], ['m', NaN, 5], ['m', 0x7fffffff, 2]])
    expect(c.tablePaths(...bad, false)).toBe(null);
  expect(c.tablePaths('m', 0x7fffffff, 1, true)).toEqual(["m/2147483647'"]);
});
test('CSV holds private keys only when asked', () => {
  const rows = [{ path: 'm/0', address: '0xabc', publicKey: '02', privateKey: 'secret' }];
  expect(c.toCsv(rows, 'Ethereum')).toBe('network,path,address,public key\r\nEthereum,m/0,0xabc,02\r\n');
  expect(c.toCsv(rows, 'A, "B"', true)).toBe('network,path,address,public key,private key\r\n"A, ""B""",m/0,0xabc,02,secret\r\n');
});
test('keys of a table locked with BIP38 open again, and the CSV holds them without the plain key', async () => {
  const tree = c.treeFromSeed(c.phraseToSeed(c.SAMPLE.phrase));
  const net = c.findNetwork('BTC Bitcoin');
  const row = c.rowAt(tree, net, 'segwit', "m/84'/0'/0'/0/0");
  const key = c.readKey(row.privateKey);
  row.sealed = await c.bip38Encrypt(key.priv, 'test', key.compressed, net);
  const back = await c.bip38Decrypt(row.sealed, 'test', net);
  expect([bytesToHex(back.priv), back.compressed]).toEqual([bytesToHex(key.priv), true]);
  const csv = c.toCsv([row, { ...row, sealed: undefined }]);
  expect(csv).toContain('bip38');
  expect(csv).toContain(row.sealed);
  expect(csv).not.toContain(row.privateKey);
});

test('the file holds the license of everything inside it', () => {
  const page = readFileSync(new URL('../v4seed.html', import.meta.url), 'utf8');
  for (const owner of ['Ian Coleman', 'Paul Miller', 'V4Seed contributors', 'SIL OPEN FONT LICENSE']) expect([owner, page.includes(owner)]).toEqual([owner, true]);
  const names = readFileSync(new URL('../vendor/VERSIONS.txt', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split(' ')[0]);
  const all = readFileSync(new URL('../THIRD-PARTY-LICENSES.txt', import.meta.url), 'utf8').toLowerCase();
  for (const name of names) expect([name, all.includes(name === 'iancoleman-bip39' ? 'iancoleman/bip39' : name)]).toEqual([name, true]);
});

// A translation has the same keys as the English texts, and the same parts in the same places. Names of signs, tasks, groups and links are not translated.
const shapeOf = (x) => (Array.isArray(x) ? x.map(shapeOf) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, shapeOf(v)])) : typeof x);
test('every text exists in every language, in the same shape as in English', async () => {
  const { HELP } = await import('../src/help-text.js');
  const { ICONS, SIGNS } = await import('../src/icons.js');
  const names = new Set([...Object.keys(ICONS), ...Object.keys(SIGNS), ...Object.keys(BRAND_LOGOS), ...Object.keys(HELP).map((s) => `help-${s}`), 'btc', 'about', '#ways', 'gFix', 'gMake', 'gOld', 'good', 'bad', '']);
  const fixed = (x) => (Array.isArray(x) ? x.map(fixed) : x && typeof x === 'object' ? Object.values(x).map(fixed) : names.has(x) || /^https:/.test(x) ? x : 0);
  for (const [group, all] of Object.entries({ TEXT, SITE, HOME, LEARN, ABOUT, CHAIN_TEXT, BEP2_TEXT, CHECK_TEXT, DONATE_TEXT, INSTALL_TEXT, INFO, HELP })) for (const [k, list] of Object.entries(all)) {
    expect([group, k, list.length]).toEqual([group, k, LANGS.length]);
    list.forEach((v, i) => {
      expect([group, k, LANGS[i].id, !!v]).toEqual([group, k, LANGS[i].id, true]);
      if (i > 1) { expect([group, k, LANGS[i].id, shapeOf(v)]).toEqual([group, k, LANGS[i].id, shapeOf(list[1])]); expect([group, k, LANGS[i].id, fixed(v)]).toEqual([group, k, LANGS[i].id, fixed(list[1])]); if (typeof v === 'function') expect([group, k, LANGS[i].id, v.length]).toEqual([group, k, LANGS[i].id, list[1].length]); }
    });
  }
});

test('the version is shown as written, 0.10 is not 0.1', () => {
  expect(versionIn(1)).toBe(VERSION);
  expect(versionIn(0).replace('٫', '.').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).toBe(VERSION);
});
test('the picture of the page that teaches shows what the tool itself computes', async () => {
  const { default: story } = await import('../src/story.js');
  const seed = await c.fastSeed(story.words.join(' '), '', 2048);
  expect(Buffer.from(seed).toString('hex')).toBe(story.seed);
  const tree = c.treeFromSeed(seed, {});
  for (const n of story.nets) expect([n.k, c.rowAt(tree, c.findNetwork(n.id), n.form, n.path).address]).toEqual([n.k, n.a]);
  const eth = story.nets.find((n) => n.k === 'eth');
  expect(c.rowAt(tree, c.findNetwork(eth.id), eth.form, eth.path).privateKey).toBe(eth.priv);
  const [path, address] = story.tries[story.lost - 1];
  expect(c.rowAt(tree, c.findNetwork(eth.id), eth.form, path).address).toBe(address);
  for (const b of story.blocks.slice(1)) expect(b.prev).toBe(story.blocks[b.n - 1].hash);
});

test('the pictures of the home page show what the tool itself computes', async () => {
  const { facts, tries } = await import('../art/home-data.js'), { FACTS, TRIES } = await import('../src/home-data.js');
  expect(tries()).toEqual(TRIES);
  const { lock, parts, ...rest } = await facts(), { lock: shown, parts: shares, ...known } = FACTS;
  expect(rest).toEqual(known); // the locked key and the SLIP39 parts hold random numbers
  expect([shown.slice(0, 2), lock.length, shares.length]).toEqual(['6P', shown.length, parts.length]);
  expect(Buffer.from((await c.bip38Decrypt(shown, 'V4Seed', net('BTC Bitcoin'))).priv).toString('hex')).toBe(FACTS.hex);
});
test('every tool has a card on the home page', async () => {
  const { BACK, toolCards } = await import('../src/home-tools.js'), all = GROUPS.slice(0, 4).flatMap(([, jobs]) => jobs);
  for (const i of LANGS.keys()) {
    const t = Object.fromEntries(Object.entries(HOME).map(([k, v]) => [k, v[i]])), html = toolCards(t, (k) => `#${k}`, all);
    for (const k of all) expect(html).toContain(`href="#${k}"`);
    expect(t.backYes.length + t.backNo.length).toBe(BACK.length);
  }
  expect(() => toolCards({ have: [], kinds: [], tools: {}, draw: { lists: [[]] } }, String, [...all, 'new'])).toThrow();
});

test('paths and numbers as people type them', () => {
  expect(c.normalizePath(' m/44h/60H/0’/0/1 ')).toBe("m/44'/60'/0'/0/1");
  for (const p of ["m/44'/1023'/0'/0/0", 'm/0']) expect(c.isValidPath(p)).toBe(true);
  for (const p of ['m', '44/60', 'm/a', "m/2147483648'", 'm//0']) expect(c.isValidPath(p)).toBe(false);
  expect([' 20 ', '۲۰', '٢٠', '0'].map(c.parseNumber)).toEqual([20, 20, 20, 0]);
  for (const bad of ['', '-1', '1.5', '2e3', 'x']) expect(c.parseNumber(bad)).toBeNaN();
});
test('QR squares', () => {
  const q = c.qr(c.SAMPLE.one);
  expect(q.length).toBe(q[0].length);
  expect(q.length).toBeGreaterThan(24);
});

// ---------- choices and explanations of the page ----------
test('ready-made derivation paths', () => {
  const ids = (id, form) => c.pathPresets(net(id), form).map((p) => [p.id, p.template]);
  expect(ids('ETH Ethereum', 'legacy')).toEqual([['standard', "m/44'/60'/A'/C/I"], ['ledgerLive', "m/44'/60'/I'/0/0"], ['coinomi', "m/44'/60'/A'/I"], ['plain', 'm/C/I'], ['custom', '']]);
  expect(ids('BTC Bitcoin', 'segwit').map(([id]) => id)).toEqual(['standard', 'coinomi', 'core', 'multibit', 'plain', 'samourai', 'custom']);
  expect(ids('SOL Solana', 'legacy').slice(0, 2)).toEqual([['standard', "m/44'/501'/I'/0'"], ['other1', "m/44'/501'/I'"]]);
  for (const n of c.NETWORKS) for (const form of n.type === 'xmr' ? [] : c.formsOf(n)) {
    const list = c.pathPresets(n, form);
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
    for (const p of list) {
      if (p.id === 'custom') continue;
      const path = c.fillPath(p.template, 1, 1, 7);
      expect(c.isValidPath(path) && /[67]/.test(path)).toBe(true);
      for (const x of TEXT.places.keys()) expect(TEXT.places[x][p.kind] && TEXT.placeNotes[x][p.kind]).toBeTruthy();
      const row = c.rowAt(trust, c.withMaster(n, p.master), form, path);
      expect(row.address || row.publicKey).toBeTruthy();
    }
  }
});
test('every explanation has a name, a meaning and an advice in every language', () => {
  for (const [k, both] of Object.entries(INFO)) { expect([k, both.length]).toEqual([k, LANGS.length]); for (const x of both) { expect(x.length).toBe(3); for (const s of x) expect(s.length).toBeGreaterThan(1); } }
  for (const [, k] of readFileSync(new URL('../src/index.html', import.meta.url), 'utf8').matchAll(/data-i="(\w+)"/g)) expect([k, !!INFO[k]]).toEqual([k, true]);
});
test('logos of services and wallets hold no script, link or style, and every help page is in one group', async () => {
  for (const [file] of Object.values(BRAND_LOGOS)) expect(readFileSync(new URL(`../vendor/${file}`, import.meta.url), 'utf8')).not.toMatch(/<script|<style|<image|<foreignObject|\son\w+=|javascript:|href="(?!#)/i);
  const { HELP, HELP_GROUPS } = await import('../src/help-text.js');
  expect(HELP_GROUPS.flatMap(([, slugs]) => slugs).sort()).toEqual(Object.keys(HELP).sort());
});

test('logos belong to known networks and hold no script, link or style', () => {
  for (const [id, key] of Object.entries(LOGOS)) {
    expect([id, !!c.findNetwork(id)]).toEqual([id, true]);
    expect(readFileSync(new URL('../vendor/' + logoFile(key), import.meta.url), 'utf8')).not.toMatch(/<script|<style|<image|<foreignObject|style=|\son\w+=|href="[^#]/i);
  }
});
test('the offline page may load nothing but its own font and icon', () => {
  const page = readFileSync(new URL('../v4seed.html', import.meta.url), 'utf8');
  const csp = page.match(/Content-Security-Policy" content="([^"]+)"/)[1].replace(/'sha256-[^']+'/g, 'HASH');
  // Pictures only from inside the file: the icon in the tab.
  expect(csp).toBe("default-src 'none'; script-src HASH; style-src HASH; font-src data:; connect-src 'none'; img-src data:; form-action 'none'; base-uri 'none'");
});

test('chosen wallet paths', () => {
  const eth = c.findNetwork('ETH Ethereum');
  const btc = c.findNetwork('BTC Bitcoin');
  expect(c.presetPaths(eth, 'legacy', 'ledgerLive').slice(0, 2).map((x) => x.path)).toEqual(["m/44'/60'/0'/0/0", "m/44'/60'/1'/0/0"]);
  expect(c.presetPaths(btc, 'legacy', 'core').slice(0, 2).map((x) => x.path)).toEqual(["m/0'/0'/0", "m/0'/0'/0'"]);
  expect(c.presetPaths(eth, 'legacy', 'multibit')).toEqual([]);
  expect(c.presetPaths(eth, 'legacy', 'custom')).toEqual([]);
  for (const net of c.NETWORKS) for (const form of c.formsOf(net)) for (const p of c.pathPresets(net, form)) for (const { path } of c.presetPaths(net, form, p.id)) if (path !== 'm' && !c.isValidPath(path)) throw Error(`${net.id} ${path}`);

  const tree = c.treeFromSeed(c.phraseToSeed(c.SAMPLE.phrase));
  const run = (path, preset) => {
    const work = c.findAddress(tree, [{ net: eth, form: 'legacy', address: c.rowAt(tree, eth, 'legacy', path).address }], { preset });
    let step = work.next();
    while (!step.done) step = work.next();
    return step.value;
  };
  expect(run("m/44'/60'/7'/0/0", 'ledgerLive')).toMatchObject({ path: "m/44'/60'/7'/0/0", wallet: 'ledgerLive' });
  expect(run("m/44'/60'/0'/3", 'standard')).toBe(null);
});

// Paths from the wallets' own code or documents: docs/wallet-paths.md.
test('the automatic search finds the special paths of known wallets', () => {
  const tree = c.treeFromSeed(c.phraseToSeed(c.SAMPLE.phrase));
  const cases = [
    ['BTC Bitcoin', 'legacy', "m/0'/1/3", 'multibit'], ['BTC Bitcoin', 'segwit', "m/0'/0/2", 'multibit'], ['BTC Bitcoin', 'segwit', "m/1'/0/0", 'multibit'],
    ['BTC Bitcoin', 'legacy', "m/0'/1'/4'", 'core'], ['BTC Bitcoin', 'legacy', 'm/1/5', 'plain'], ['BTC Bitcoin', 'wrapped', "m/44'/0'/0'/0/1", 'standard'],
    ['BTC Bitcoin', 'segwit', "m/84'/0'/2147483644'/0/1", 'samourai'], ['BTC Bitcoin', 'segwit', "m/84'/0'/2147483646'/1/2", 'samourai'], ['BTC Bitcoin', 'legacy', "m/44'/0'/2147483647'/0/0", 'samourai'],
    ['BCH Bitcoin Cash', 'cashaddr', "m/44'/0'/0'/1/2", 'bitcoinPath'],
    ['ETC Ethereum Classic', 'legacy', "m/44'/60'/160720'/0'/0", 'ledgerEtc'], ['ETH Ethereum', 'legacy', "m/44'/60'/160720'/0'/1", 'ledgerEtc'], ['ETH Ethereum', 'legacy', "m/44'/60'/0'/7", 'ledgerOld'],
    ['ETH Ethereum', 'legacy', "m/44'/714'/0'/0/0", 'otherCoin'], ['BSC Binance Smart Chain', 'legacy', "m/44'/137'/0'/0/1", 'otherCoin'], ['ETH Ethereum', 'legacy', "m/44'/52752'/0'/0/0", 'otherCoin'],
    ['ETH Ethereum', 'legacy', "m/44'/1'/0'/0/0", 'testnet'], ['ETH Ethereum', 'legacy', "m/0'/0'/0'/1", 'singularDtv'],
    ['SOL Solana', 'legacy', "m/501'/2'/0/0", 'sollet'], ['SOL Solana', 'legacy', "m/44'/501'/1'/0/0", 'exodus'], ['SOL Solana', 'legacy', 'm', 'solanaCli'], ['SOL Solana', 'legacy', "m/44'/501'", 'solanaCli'],
    ['NEAR NEAR', 'legacy', "m/44'/397'/0'/0'/1'", 'ledgerLive'], ['XTZ Tezos', 'legacy', "m/44'/1729'/0'/0'/1'", 'other'], ['XTZ Tezos', 'legacy', "m/44'/1729'/3'", 'other'],
    ['FIL Filecoin', 'legacy', "m/44'/1'/0'/0/2", 'glif'], ['ICX ICON', 'legacy', "m/44'/4801368'/0'/0'/1'", 'ledgerLive'],
  ];
  for (const [id, form, path, wallet] of cases) {
    const work = c.findAddress(tree, [{ net: net(id), form, address: c.rowAt(tree, net(id), form, path).address }]);
    let step = work.next();
    while (!step.done) step = work.next();
    expect([id, step.value?.path, step.value?.wallet]).toEqual([id, path, wallet]);
    for (const x of TEXT.wallets.keys()) expect(TEXT.wallets[x][wallet] ?? TEXT.places[x][wallet]).toBeTruthy();
    expect(c.explainPath(path).every(([, name]) => TEXT.steps[0][name] && TEXT.steps[1][name])).toBe(true);
  }
});
test('old Solana keys: the first half of the seed, and a BIP32 key', () => {
  const seed = c.phraseToSeed(c.SAMPLE.phrase);
  const tree = c.treeFromSeed(seed);
  const at = (path) => bytesToHex(c.rowAt(tree, net('SOL Solana'), 'legacy', path, true).raw);
  expect(at('m')).toBe(bytesToHex(seed.slice(0, 32)));
  expect(at("m/501'/0'/0/0")).toBe(bytesToHex(HDKey.fromMasterSeed(seed).derive("m/501'/0'/0/0").privateKey));
});

// The public phrase and the way of https://gist.github.com/xianwen/00859c94b5877d3b8a022c1960a35685 ; the address was worked out with Node's own crypto, without the libraries of this project.
test('Solana addresses of Exodus are found', () => {
  const tree = open('sustain hundred wolf grief wool capital wait artist apology genre siren cake');
  const address = '7E2Hg3QuBuJqc84hrCUFxqJjKmqkVdsmFgM7q42XmNDX';
  for (const options of [{}, { preset: 'exodus' }, { custom: "m/44'/501'/0'/0/0" }]) {
    const work = c.findAddress(tree, c.recognize(address), options);
    let step = work.next();
    while (!step.done) step = work.next();
    expect(step.value).toMatchObject({ path: "m/44'/501'/0'/0/0", address });
  }
});

test('meaning of each step of a path', () => {
  const names = (p) => c.explainPath(p).map(([, n]) => n);
  expect(c.explainPath("m/84'/0'/2'/1/5")).toEqual([["84'", 'purpose'], ["0'", 'coin'], ["2'", 'account'], ['1', 'change'], ['5', 'index']]);
  expect(names("m/44'/60'/0'/3")).toEqual(['purpose', 'coin', 'account', 'index']);
  expect(names("m/0'/0/3")).toEqual(['step', 'step', 'index']);
  expect(names("m/44'/501'/0'")).toEqual(['purpose', 'coin', 'account']);
  expect(c.explainPath("m/48'/0'/0'/2'/0/4").length).toBe(6);
});

// ---------- secrets of XRP ----------
// The first is the published account of the genesis ledger. The others are the examples in the documents of @xrplf/secret-numbers,
// with the answers of ripple-keypairs 4.0.0 and of that package 4.0.0.
test('XRP: family seed and Xaman numbers', () => {
  const both = (text) => c.xrpRows(c.readXrpSecret(text)).map((r) => [r.address, r.privateKey.toUpperCase()]);
  expect(both('snoPBrXtMeMyMHUVTgbuqAfg1SUTb')).toEqual([['rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', '1ACAAEDECE405B2A958212629E16F2EB46B153EEE94CDD350FDEFF52795525B7'], ['rGWrZyQqhTp9Xu7G5Pkayo7bXjH4k4QYpf', '93D09224D09221B8845E7A9772E0D6259CD01029C557CD95978CC674E0192B25']]);
  const numbers = '399150 474506 009147 088773 432160 282843 253738 605430';
  const answer = [['rQKQsPeE3iTRyfUypLhuq74gZdcRdwWqDp', 'B6FE8507D977E46E988A8A94DB3B8B35E404B60F8B11AC5213FA8B5ABC8A8D19'], ['rHnnXF4oYodLonx7P7MV4WaqPUvBWzskEw', 'D2AF6288A903DED9860FC62E778600A985BDF804E40BD8266505553E3222C3DA']];
  for (const text of [numbers, numbers.replaceAll(' ', ''), numbers.split(' ').map((x, i) => `${'ABCDEFGH'[i]}. ${x}`).join('\n'), numbers.split(' ').map((x, i) => `${'abcdefgh'[i]} ${x}`).join(' ')]) expect(both(text)).toEqual(answer);
  expect(both('554872 394230 209376 323698 140250 387423 652803 258676').map(([a]) => a)).toEqual(['rHcEZm4eRiSaMoZaa3sw2HrCn1oGDCEJPA', 'rEfdPx1qMG7FmxikkSMX9TPYdJxYHFYn7t']);
  const { raw } = c.readXrpSecret(numbers);
  expect([c.xrpNumbers(raw).join(' '), c.xrpSeed(raw, true)]).toEqual([numbers, 'sEd77GiNwRkBYwqzZiTrmh21oovzSAC']);
  expect(both(c.xrpSeed(raw, false))).toEqual(answer);
  expect(both('sEd77GiNwRkBYwqzZiTrmh21oovzSAC')).toEqual([answer[1]]); // a seed that names its curve
  // Most mistakes are noticed, not all: the check digit of the fifth row is always 0 (its place gives the factor 9).
  expect(c.readXrpSecret(numbers.replace('399150', '399151'))).toEqual({ rows: [1] });
  expect(c.readXrpSecret(numbers.replace('605430', '705430'))).toMatchObject({ rows: [8] });
  expect(c.readXrpSecret('474506 399150 009147 088773 432160 282843 253738 605430')).toEqual({ rows: [1] });
  expect('rows' in c.readXrpSecret(numbers.replace('432160', '432170'))).toBe(false);
  for (const bad of ['', 'snoPBrXtMeMyMHUVTgbuqAfg1SUTc', 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', numbers.slice(0, -1), numbers + '1', 'ab'.repeat(32)]) expect([bad, c.readXrpSecret(bad)]).toEqual([bad, null]);
  for (const secret of [numbers, `my numbers\n${numbers.replaceAll(' ', '\n')}`, 'snoPBrXtMeMyMHUVTgbuqAfg1SUTb', 'sEd77GiNwRkBYwqzZiTrmh21oovzSAC']) expect([secret, readAddresses(secret)]).toEqual([secret, { secret: true }]);
});

// ---------- the online address check ----------
const BURN = '1nc1nerator11111111111111111111111111111111'; // where people on Solana destroy tokens. Nobody has its key
test('online check: only public addresses get through', () => {
  const names = (text) => readAddresses(text).list.map((x) => [x.address, x.services.map((s) => s.name)]);
  expect(names(`${c.SAMPLE.ethereum}\n1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa`)).toEqual([[c.SAMPLE.ethereum, ['Ethereum', 'BNB Smart Chain', 'Arbitrum One', 'Polygon', 'Base']], ['1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', ['Bitcoin']]]);
  expect(readAddresses('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb').list[0]).toMatchObject({ services: [], networks: [] });
  expect(names(`TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t\n${BURN}`)).toEqual([['TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', ['Tron']], [BURN, ['Solana']]]);
  expect(readAddresses('cosmos19rl4cm2hmr8afy4kldpxz3fka4jguq0auqdal4').list[0]).toMatchObject({ services: [], networks: expect.any(Array) });
  const tree = c.treeFromSeed(c.phraseToSeed(c.SAMPLE.phrase));
  const row = c.rowAt(tree, net('BTC Bitcoin'), 'segwit', "m/84'/0'/0'/0/0");
  const keys = [c.SAMPLE.phrase, c.SAMPLE.phrase.split(' ').join('\n'), row.wif ?? row.privateKey, 'ab'.repeat(32), `${c.SAMPLE.ethereum}\n0x${'ab'.repeat(32)}`, `${c.SAMPLE.ethereum} ${'ab'.repeat(32)}`,
    '2'.repeat(88), JSON.stringify(Array(64).fill(7)), `${BURN}\n${'2'.repeat(87)}`];
  for (const k of keys) expect([k, readAddresses(k)]).toEqual([k, { secret: true }]);
  // A few words are too short to be noticed as a phrase, but they are no address, so no service gets them.
  expect(readAddresses('abandon ability').list.every((x) => !x.services.length)).toBe(true);
  expect(readAddresses(Array.from({ length: 30 }, (_, i) => '0x' + String(i).padStart(40, '0')).join('\n'))).toMatchObject({ many: true, list: { length: MAX_ADDRESSES } });
});
test('online check: questions and answers', () => {
  const btc = SERVICES[0];
  const eth = SERVICES.find((s) => s.name === 'Arbitrum One'); // a network without old tokens
  expect(question(btc, '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa')).toEqual({ url: 'https://mempool.space/api/address/1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa' });
  const q = question(eth, c.SAMPLE.ethereum).body;
  expect(q.map((x) => x.method)).toEqual(['eth_getBalance', 'eth_call', 'eth_call', 'eth_getTransactionCount']);
  expect(q[1].params[0].data).toBe('0x70a08231' + c.SAMPLE.ethereum.slice(2).toLowerCase().padStart(64, '0'));
  const stats = (funded_txo_sum, spent_txo_sum, tx_count) => ({ funded_txo_sum, spent_txo_sum, tx_count });
  expect(readAnswer(btc, { chain_stats: stats(150000000, 50000000, 3), mempool_stats: stats(1, 0, 1) })).toEqual({ amounts: [{ symbol: 'BTC', amount: '1.00000001' }], sent: 4n, used: true });
  expect(readAnswer(btc, { chain_stats: stats(5, 5, 2), mempool_stats: stats(0, 0, 0) })).toEqual({ amounts: [], sent: 2n, used: true });
  const reply = (...list) => list.map((result, id) => ({ id, result })).reverse();
  expect(readAnswer(eth, reply('0xde0b6b3a7640000', '0x' + '0'.repeat(63) + '1', '0x0', '0x2'))).toEqual({ amounts: [{ symbol: 'ETH', amount: '1' }, { symbol: 'USDT', amount: '0.000001' }], sent: 2n, used: true, old: [] });
  expect(readAnswer(eth, reply('0x0', '0x0', '0x0', '0x0'))).toEqual({ amounts: [], sent: 0n, used: false, old: [] });
  // A broken answer is an error, never "nothing here".
  for (const bad of [null, {}, [], reply('0x0', '0x0', '0x0'), reply('0x0', '0x', '0x0', '0x0'), { error: 'limit' }]) expect(() => readAnswer(eth, bad)).toThrow();
  for (const bad of [null, {}, { chain_stats: stats(1, 2, 1), mempool_stats: stats(0, 0, 0) }, { chain_stats: stats('1', 0, 1), mempool_stats: stats(0, 0, 0) }]) expect(() => readAnswer(btc, bad)).toThrow();
  expect([units(10000000n, 6), units(1n, 18), units(123456789n, 8)]).toEqual(['10', '0.000000000000000001', '1.23456789']);
});
test('online check: Tron and Solana', () => {
  const [tron, sol] = ['Tron', 'Solana'].map((n) => SERVICES.find((s) => s.name === n));
  const reply = (...list) => list.map((result, id) => ({ id, result }));
  // The contract of USDT as Tron writes it and as its 20 bytes.
  const q = question(tron, 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t').body;
  expect(q.map((x) => x.method)).toEqual(['eth_getBalance', 'eth_call']);
  expect(q[0].params[0]).toBe(tron.tokens[0][1].toLowerCase());
  expect(readAnswer(tron, reply('0xf4240', '0x1'))).toEqual({ amounts: [{ symbol: 'TRX', amount: '1' }, { symbol: 'USDT', amount: '0.000001' }], sent: undefined, used: true, old: [] });
  expect(readAnswer(tron, reply('0x0', '0x0'))).toEqual({ amounts: [], sent: undefined, used: false, old: [] });
  // Both accounts exist on Solana and name this owner and these tokens (seen on 26 December 2026).
  const accounts = ['6h5X8Gnia9xKm11SNKjHyohS921uxkAQHsT7JJmEaQkY', 'HJBFa89kpAX47JnpEP3u1TpxxQkLomY5M8XttaYx7N1Y'];
  expect(question(sol, BURN).body[2].params[0]).toEqual(accounts);
  const held = (i, amount) => ({ data: { parsed: { info: { mint: sol.tokens[i][1], tokenAmount: { amount } } } } });
  const answer = (...value) => reply({ value: 1500000000 }, [{}], { value });
  expect(readAnswer(sol, answer(null, held(1, '2500000')))).toEqual({ amounts: [{ symbol: 'SOL', amount: '1.5' }, { symbol: 'USDC', amount: '2.5' }], sent: undefined, used: true });
  expect(readAnswer(sol, reply({ value: 0 }, [], { value: [null, null] }))).toEqual({ amounts: [], sent: undefined, used: false });
  for (const bad of [answer(null), answer(held(1, '1'), null), answer(null, {}), answer(null, held(1, '-1')), reply({}, [], { value: [null, null] }), reply({ value: 0 }, null, { value: [null, null] })]) expect(() => readAnswer(sol, bad)).toThrow();
  expect(() => readAnswer(tron, [{ id: 0, result: '0x0' }, { id: 1, error: { code: -32005 } }])).toThrow();
});
test('online check: old tokens', () => {
  const eth = SERVICES.find((s) => s.name === 'Ethereum');
  const calls = question(eth, c.SAMPLE.ethereum).body;
  for (const x of OLD.Ethereum) expect(calls.some((q) => q.params[0].to === x.contract)).toBe(true);
  for (const [network, list] of Object.entries(OLD)) for (const x of list) {
    expect(SERVICES.some((s) => s.name === network)).toBe(true);
    expect(readAddresses(x.contract.toLowerCase()).list[0].address).toBe(x.contract); // its checksum is right
    expect(Object.keys(CHECK_TEXT)).toContain(x.how);
    if (x.site) expect(x.site).toMatch(/^https:\/\//);
  }
  // Holds one MKR and nothing else.
  const answer = calls.map((q) => ({ id: q.id, result: q.params[0].to === OLD.Ethereum[1].contract ? '0xde0b6b3a7640000' : '0x0' }));
  expect(readAnswer(eth, answer)).toEqual({ amounts: [{ symbol: 'MKR', amount: '1' }], sent: 0n, used: true, old: [OLD.Ethereum[1]] });
});
const way = (id) => WAYS.find((w) => w.id === id);
const answers = (...list) => { const asked = []; return Object.assign(async (url, body) => { asked.push([url, body]); return list.shift(); }, { asked }); };
const hash = (n) => String(n).padStart(64, '0');
test('tracing: Bitcoin and Litecoin', async () => {
  const [me, other, third] = ['1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', 'bc1qa', 'bc1qb'];
  const out = (scriptpubkey_address, value) => ({ scriptpubkey_address, value });
  const tx = (n, vin, vout, status = { confirmed: true, block_time: 100 + n }) => ({ txid: hash(n), vin: vin.map((prevout) => ({ prevout })), vout, status });
  const list = [tx(3, [out(me, 900)], [out(other, 500), out(me, 300)], { confirmed: false }), tx(2, [out(other, 10), out(third, 2)], [out(me, 9), out(other, 1)]), tx(1, [null], [out(me, 5000000000)])];
  const get = answers(list);
  const { moves, next } = await readPast(get, way('btc'), way('btc').assets[0], me);
  expect(get.asked).toEqual([[`https://mempool.space/api/address/${me}/txs`, undefined]]);
  expect(next).toBeUndefined();
  // Sent: 600 less, fee included. Received: each payer by its part, and rounding loses nothing. A miner's new coins come from nowhere.
  expect(moves).toEqual([
    { id: hash(3), time: undefined, came: false, amount: 600n, others: [[other, 600n]] },
    { id: hash(2), time: 102000, came: true, amount: 9n, others: [[other, 8n], [third, 1n]] },
    { id: hash(1), time: 101000, came: true, amount: 5000000000n, others: [] },
  ]);
  expect(sides(moves)).toEqual({ came: [{ address: other, amount: 8n, count: 1 }, { address: third, amount: 1n, count: 1 }], went: [{ address: other, amount: 600n, count: 1 }] });
  const many = Array.from({ length: 25 }, (_, i) => tx(i + 1, [out(other, 5)], [out(me, 5)]));
  expect((await readPast(answers(many), way('ltc'), way('ltc').assets[0], me)).next).toBe(hash(25));
  const older = answers([]);
  await readPast(older, way('ltc'), way('ltc').assets[0], me, { from: hash(25) });
  expect(older.asked[0][0]).toBe(`https://litecoinspace.org/api/address/${me}/txs/chain/${hash(25)}`);
  for (const bad of [null, {}, [{}], [tx(1, [out(me, -1)], [])], [{ ...tx(1, [], []), txid: 'x' }]]) await expect(readPast(answers(bad), way('btc'), way('btc').assets[0], me)).rejects.toThrow('answer');
});
test('tracing: Tron', async () => {
  const [zero, usdt] = ['T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'], [zeroHex, usdtHex] = ['41' + '0'.repeat(40), '41a614f803b6fd780986a42c78ec9c7f77e6ded13c'];
  const [token, main] = way('tron').assets;
  const moved = (n, from, to, value, address = usdt) => ({ type: 'Transfer', transaction_id: hash(n), block_timestamp: n, from, to, value, token_info: { address } });
  const get = answers({ data: [moved(4, usdt, zero, '2000000'), moved(3, zero, usdt, '1'), moved(2, usdt, zero, '0'), moved(1, usdt, zero, '9', 'Tfake')], meta: { fingerprint: 'more' } });
  const got = await readPast(get, way('tron'), token, zero);
  expect(got).toEqual({ moves: [{ id: hash(4), time: 4, came: true, amount: 2000000n, others: [[usdt, 2000000n]] }, { id: hash(3), time: 3, came: false, amount: 1n, others: [[usdt, 1n]] }], next: 'more' }); // transfers of nothing and false tokens are bait
  expect(get.asked[0][0]).toBe(`https://api.trongrid.io/v1/accounts/${zero}/transactions/trc20?contract_address=${usdt}&limit=100`);
  const trx = (n, from, to, amount, type = 'TransferContract', contractRet = 'SUCCESS') => ({ txID: hash(n), block_timestamp: n, ret: [{ contractRet }], raw_data: { contract: [{ type, parameter: { value: { owner_address: from, to_address: to, amount } } }] } });
  expect((await readPast(answers({ data: [trx(5, usdtHex, zeroHex, 1500000), trx(4, usdtHex, zeroHex, 1, 'TransferAssetContract'), trx(3, usdtHex, zeroHex, 1, undefined, 'REVERT')] }), way('tron'), main, zero)).moves).toEqual([{ id: hash(5), time: 5, came: true, amount: 1500000n, others: [[usdt, 1500000n]] }]);
  for (const bad of [{ Error: 'limit' }, { data: [moved(1, zero, usdt, '-1')] }]) await expect(readPast(answers(bad), way('tron'), token, zero)).rejects.toThrow('answer');
  await expect(readPast(answers({ data: [trx(1, 'x', zeroHex, 1)] }), way('tron'), main, zero)).rejects.toThrow('answer');
});
test('tracing: Solana', async () => {
  const [usdc, sol] = [way('sol').assets[1], way('sol').assets[2]], other = 'So11111111111111111111111111111111111111112';
  const held = (owner, amount, mint = usdc.token) => ({ owner, mint, uiTokenAmount: { amount } });
  const tx = (meta) => ({ result: { blockTime: 7, meta: { err: null, fee: 5, ...meta }, transaction: { message: { accountKeys: [{ pubkey: BURN }, { pubkey: other }] } } } });
  const signs = { result: [{ signature: 'a' }, { signature: 'b' }] };
  const token = answers(signs, tx({ preTokenBalances: [held(BURN, '9'), held(other, '1')], postTokenBalances: [held(BURN, '2'), held(other, '8')] }), tx({ err: {} }));
  expect(await readPast(token, way('sol'), usdc, BURN)).toEqual({ moves: [{ id: 'a', time: 7000, came: false, amount: 7n, others: [[other, 7n]] }], next: undefined });
  expect(token.asked[0][1].params[0]).toBe('HJBFa89kpAX47JnpEP3u1TpxxQkLomY5M8XttaYx7N1Y'); // the account of this token
  // The first account pays the fee, which is no payment to anyone.
  const main = answers(signs, tx({ preBalances: [100, 0], postBalances: [45, 50] }), tx({ preBalances: [100, 0], postBalances: [95, 0] }));
  expect((await readPast(main, way('sol'), sol, BURN)).moves).toEqual([{ id: 'a', time: 7000, came: false, amount: 50n, others: [[other, 50n]] }]);
  for (const bad of [[{ error: {} }], [signs, { error: {} }, tx({ err: {} })], [signs, { result: {} }, tx({ err: {} })]]) await expect(readPast(answers(...bad), way('sol'), sol, BURN)).rejects.toThrow('answer');
});
test('tracing: networks of Etherscan, with the key of the visitor', async () => {
  const [eth, usdt] = way('evm1').assets, me = c.SAMPLE.ethereum, other = '0x' + '1'.repeat(40);
  const tx = (n, from, to, value, more = {}) => ({ hash: `0x${hash(n)}`, timeStamp: '5', from, to, value, isError: '0', ...more });
  const get = answers({ status: '1', result: [tx(3, me.toLowerCase(), other, '7'), tx(2, other, me.toLowerCase(), '0'), tx(1, other, me.toLowerCase(), '1', { isError: '1' })] });
  expect(await readPast(get, way('evm1'), eth, me, { key: 'K' })).toEqual({ moves: [{ id: `0x${hash(3)}`, time: 5000, came: false, amount: 7n, others: [[other, 7n]] }], next: undefined });
  expect(get.asked[0][0]).toBe(`https://api.etherscan.io/v2/api?chainid=1&module=account&action=txlist&address=${me}&page=1&offset=100&sort=desc&apikey=K`);
  // Only the real contract counts, and nothing found is an empty list, not an error.
  expect((await readPast(answers({ result: [tx(1, other, me.toLowerCase(), '9', { contractAddress: other }), tx(2, other, me.toLowerCase(), '4', { contractAddress: usdt.token.toLowerCase() })] }), way('evm1'), usdt, me, { key: 'K' })).moves.map((x) => x.amount)).toEqual([4n]);
  expect((await readPast(answers({ status: '0', message: 'No transactions found', result: [] }), way('evm1'), eth, me)).moves).toEqual([]);
  await expect(readPast(answers({ status: '0', result: 'Missing/Invalid API Key' }), way('evm1'), eth, me, { key: 'K' })).rejects.toThrow('key');
  await expect(readPast(answers({ status: '0', result: 'Max calls per sec rate limit reached (3/sec)' }), way('evm1'), eth, me)).rejects.toThrow('answer');
  expect(['evm1', 'evm56', 'evm8453', 'ltc'].map((id) => amlChain(way(id)))).toEqual(['ethereum', 'bsc', 'ethereum', undefined]);
  // No form of a private key passes as a key of Etherscan.
  expect(isApiKey('A1'.repeat(17))).toBe(true);
  for (const k of ['1'.repeat(64), `0x${'1'.repeat(64)}`, '5HueCGU8rMjxEXxiPuD5BDku4MkFqeZyd4dZ1jvhTVqvbTLvyTJ', '2'.repeat(88), 'abandon ability able', '']) expect(isApiKey(k)).toBe(false);
  expect(new Set(waysOf('evm').map((w) => w.chain)).size).toBe(waysOf('evm').length);
});
test('tracing: without a key the relay is asked, with public data only', async () => {
  const [eth, usdt] = way('evm1').assets, me = c.SAMPLE.ethereum, get = answers({ result: [] }, { result: [] });
  await readPast(get, way('evm1'), eth, me);
  await readPast(get, way('evm1'), usdt, me, { from: 2 });
  expect(get.asked).toEqual([[`${RELAY}/past`, { chain: 1, address: me, page: 1 }], [`${RELAY}/past`, { chain: 1, address: me, page: 2, token: usdt.token }]]);
  // The networks that Etherscan sells never go there, even with a key, and the newest stands first.
  const row = (n) => ({ hash: `0x${hash(n)}`, timeStamp: String(n), from: '0x' + '1'.repeat(40), to: me.toLowerCase(), value: '1', isError: '0' }), far = answers({ result: [row(1), row(2)], more: ['k', null] }, { result: [] });
  const first = await readPast(far, way('evm56'), way('evm56').assets[0], me, { key: 'K' });
  expect([first.moves.map((x) => x.time), first.next]).toEqual([[2000, 1000], ['k', null]]);
  expect((await readPast(far, way('evm56'), way('evm56').assets[0], me, { from: first.next })).next).toBeUndefined();
  expect(far.asked).toEqual([[`${RELAY}/past`, { chain: 56, address: me }], [`${RELAY}/past`, { chain: 56, address: me, more: ['k', null] }]]);
  const [a, b, d, f] = ['a', 'b', 'd', 'f'], score = answers({ known: [{ address: a, score: 71.6, level: 'HIGH', name: 'Shop', kind: 'cex', why: [{ kind: 'sanction', hops: 0 }, { kind: 'coinjoin', name: 'Mix', hops: 3 }, { kind: 'new' }] }, { address: b, score: null, level: null, name: 'sends to unnamed collector 0x1…, group of 9 addresses' }, { address: 'other', score: 1 }], unknown: [d] });
  const got = await readScores(score, way('btc'), [a, b, d, f]);
  expect(score.asked[0]).toEqual([`${RELAY}/risk`, { chain: 'bitcoin', addresses: [a, b, d, f] }]);
  // No answer about f, and an unknown address, never look like a score of 0.
  expect([...got]).toEqual([[a, { score: 72, high: true, name: 'Shop', kind: 0, why: [{ kind: 0, name: '', hops: 0 }, { kind: 3, name: 'Mix', hops: 3 }, { kind: 8, name: '', hops: 0 }] }], [b, { score: null, high: false, name: '', kind: -1, why: [] }], [d, null]]);
  for (const bad of [{}, { known: [{ address: a, score: 101 }], unknown: [] }, { known: [{ address: a }], unknown: [] }]) await expect(readScores(answers(bad), way('btc'), [a])).rejects.toThrow('answer');
});
test('relay: answers the website only, two fixed questions, and never gives a key away', async () => {
  expect([PAST_CHAINS, MOST, Object.keys(ALCHEMY).map(Number).sort()]).toEqual([CHAINS.map(([n]) => n), SCORES, OTHERS.map(([n]) => n).sort()]);
  const me = c.SAMPLE.ethereum, env = { PUBLICAML_KEY: 'secret-a', ETHERSCAN_KEY: 'secret-e', LIMIT: { limit: async () => ({ success: true }) } }, real = globalThis.fetch, asked = [];
  const ask = async (path, body, { origin = 'https://dahraf.github.io', method = 'POST', use = env } = {}) => {
    const text = JSON.stringify(body), r = await relay.fetch(new Request(`${RELAY}${path}`, { method, headers: { ...(origin ? { origin } : {}), 'content-length': String(text?.length) }, ...(method === 'POST' ? { body: text } : {}) }), use);
    return [r.status, await r.text(), r.headers.get('access-control-allow-origin')];
  };
  let next = () => Response.json({});
  globalThis.fetch = /** @type {any} */ (async (url, init) => { asked.push([String(url), init]); return next(); });
  try {
    const past = { chain: 1, address: me, page: 1 }, risk = { chain: 'ethereum', addresses: [me] };
    for (const origin of ['', 'null', 'https://evil.example', 'https://dahraf.github.io.evil.example']) expect((await ask('/past', past, { origin }))[0]).toBe(403);
    expect((await ask('/past', undefined, { method: 'OPTIONS' }))[0]).toBe(204);
    expect((await ask('/past', undefined, { method: 'GET' }))[0]).toBe(405);
    expect((await ask('/other', past))[0]).toBe(404);
    expect((await ask('/past', past, { use: { ...env, LIMIT: { limit: async () => ({ success: false }) } } }))[0]).toBe(429);
    for (const q of [null, { ...past, chain: 100 }, { ...past, address: `${me}&module=x` }, { ...past, page: 0 }, { ...past, page: '1' }, { ...past, token: 'x' }]) expect((await ask('/past', q))[0]).toBe(400);
    for (const q of [{ ...risk, chain: 'constructor' }, { ...risk, addresses: [] }, { ...risk, addresses: Array(21).fill(me) }, { ...risk, addresses: ['abandon ability able'] }, { chain: 'bitcoin', addresses: ['1'.repeat(64)] }]) expect((await ask('/risk', q))[0]).toBe(400);
    expect((await ask('/past', { ...past, more: 'x'.repeat(5000) }))[0]).toBe(413);
    for (const [path, q] of [['/past', past], ['/risk', risk]]) expect((await ask(path, q, { use: { LIMIT: env.LIMIT } }))[0]).toBe(503);
    expect(asked).toEqual([]); // nothing of all that left the relay
    next = () => Response.json({ result: [{ hash: '0x1', from: me, input: 'long' }] });
    expect(await ask('/past', past)).toEqual([200, JSON.stringify({ result: [{ hash: '0x1', from: me }] }), 'https://dahraf.github.io']);
    next = () => Response.json({ entities: [{ wallet_address: me, risk: { score: 0, level: 'LOW', scored: true, breakdown: { direct_attribution: { category: 'sanction', score: 90 }, propagated_sources: [{ category: 'sanction', hops: 0, score: 100, scored: true }, { category: 'hack', src_label: 'H', hops: 4, score: 30, scored: true }, { category: 'hack', src_label: 'H', hops: 2, score: 30, scored: true }, { category: 'mixer', hops: 1, score: 50, scored: false }] } }, label: 'x', axes: { business: { category: 'cex', brand: { display_name: 'Shop' } } } }, { wallet_address: 'y', risk: { score: null, scored: false } }], not_found: [{ wallet_address: 'z', reason: 'address_not_found' }, { wallet_address: 'w', reason: 'history_not_read' }] });
    expect(JSON.parse((await ask('/risk', risk))[1])).toEqual({ known: [{ address: me, score: 0, level: 'LOW', name: 'Shop', kind: 'cex', why: [{ kind: 'sanction', hops: 0 }, { kind: 'hack', name: 'H', hops: 2 }] }, { address: 'y', score: null, level: null, why: [] }], unknown: ['z'] });
    next = () => Response.json({ code: 1, result: { sanctioned: '1', data_source: 'S', contract_address: '-1', other: { x: 1 } } });
    expect(JSON.parse((await ask('/danger', { chain: 'ethereum', address: me }))[1])).toEqual({ code: 1, result: { sanctioned: '1', data_source: 'S' } });
    for (const q of [{ chain: 'bitcoin', address: me }, { chain: 'ethereum', address: `${me}/../x` }]) expect((await ask('/danger', q))[0]).toBe(400);
    // Alchemy: two lists, what came and what went, each with its own way on.
    const far = { chain: 8453, address: me, token: me }, use = { ...env, ALCHEMY_KEY: 'secret-l' }, before = asked.length;
    expect((await ask('/past', far))[0]).toBe(503);
    for (const more of [['a'], 'x', ['../', null], [1, 2]]) expect((await ask('/past', { ...far, more }, { use }))[0]).toBe(400);
    expect(asked.length).toBe(before);
    next = () => Response.json({ result: { transfers: [{ hash: '0x2', from: 'a', to: 'b', rawContract: { value: '0x10', address: me }, metadata: { blockTimestamp: '2026-01-01T00:00:00.000Z' } }], ...(asked.length % 2 ? { pageKey: 'k' } : {}) } });
    const got = JSON.parse((await ask('/past', far, { use }))[1]);
    expect(got.result[0]).toEqual({ hash: '0x2', timeStamp: '1767225600', from: 'a', to: 'b', value: '16', isError: '0', contractAddress: me });
    expect([got.result.length, got.more.filter(Boolean)]).toEqual([2, ['k']]);
    expect(asked.slice(-2).map(([url, x]) => [url, Object.keys(JSON.parse(x.body).params[0]).filter((k) => /Address$/.test(k))])).toEqual([['https://base-mainnet.g.alchemy.com/v2/secret-l', ['toAddress']], ['https://base-mainnet.g.alchemy.com/v2/secret-l', ['fromAddress']]]);
    await ask('/past', { ...far, more: [null, 'k'] }, { use });
    expect([asked.length, JSON.parse(asked.at(-1)[1].body).params[0].pageKey]).toEqual([before + 3, 'k']);
    next = () => Response.json({ result: { transfers: [{ hash: '0x2', metadata: {} }] } });
    expect((await ask('/past', far, { use }))[0]).toBe(500);
    for (const [make, status] of /** @type {[() => Response, number][]} */ ([[() => Response.json({ result: 'Missing/Invalid API Key secret-e' }), 503], [() => Response.json({ result: 'Max calls per sec rate limit reached' }), 429], [() => new Response('secret-e', { status: 500 }), 502], [() => new Response('no json secret-e'), 502], [() => { throw new Error('secret-e'); }, 502]])) {
      next = make;
      const [got, text] = await ask('/past', past);
      expect([got, text.includes('secret')]).toEqual([status, false]);
    }
    expect(new Set(asked.map(([url]) => new URL(url).origin))).toEqual(new Set(['https://api.etherscan.io', 'https://intelapi.publicaml.org', 'https://api.gopluslabs.io', 'https://base-mainnet.g.alchemy.com']));
  } finally { globalThis.fetch = real; }
});
test('tracing: only the link of a transaction is taken, never its bare number', () => {
  const [id, sig] = ['a1'.repeat(32), '5'.repeat(88)], read = (text) => { const x = readLink(text); return x && [x.way.id, x.id]; };
  for (const [text, want] of [
    [`https://mempool.space/tx/${id}`, ['btc', id]], [`https://mempool.space/de/tx/${id}#vin=0`, ['btc', id]], [`blockstream.info/tx/${id.toUpperCase()}`, ['btc', id]], [`https://www.blockchain.com/explorer/transactions/btc/${id}`, ['btc', id]],
    [`https://blockchair.com/litecoin/transaction/${id}?x=1`, ['ltc', id]], [` https://tronscan.org/#/transaction/${id} `, ['tron', id]], [`https://solscan.io/tx/${sig}`, ['sol', sig]],
    [`https://etherscan.io/tx/0x${id}`, ['evm1', `0x${id}`]], [`https://basescan.org/tx/0x${id}`, ['evm8453', `0x${id}`]], [`https://bscscan.com/tx/0x${id}#eventlog`, ['evm56', `0x${id}`]],
  ]) { expect([text, read(text)]).toEqual([text, want]); expect(readAddresses(text).secret).toBeUndefined(); }
  for (const text of [id, `0x${id}`, sig, `https://etherscan.io.evil.example/tx/0x${id}`, `https://evil.example/etherscan.io/tx/0x${id}`, `http://etherscan.io/tx/0x${id}`, `https://etherscan.io/tx/0x${id}ff`, `https://etherscan.io/tx/0x${id} ${id}`, `https://etherscan.io/address/0x${id.slice(24)}`]) expect([text, read(text)]).toEqual([text, undefined]);
  for (const text of [id, `0x${id}`, sig]) expect(readAddresses(text).secret).toBe(true);
});
test('tracing: one transaction', async () => {
  const id = hash(9), pay = (a, amount, n = 1) => ({ address: a, amount, count: n }), out = (scriptpubkey_address, value) => ({ scriptpubkey_address, value });
  // Bitcoin: change is no payment, and those who pay together share what was paid.
  expect(await readTx(answers({ vin: [{ prevout: out('a', 60) }, { prevout: out('b', 40) }], vout: [out('c', 50), out('a', 45)], status: { confirmed: true, block_time: 5 } }), way('btc'), id)).toEqual({ asset: way('btc').assets[0], time: 5000, came: [pay('a', 30n), pay('b', 20n)], went: [pay('c', 50n)] });
  const [zero, usdt] = ['T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'], [zeroHex, usdtHex] = ['0'.repeat(40), 'a614f803b6fd780986a42c78ec9c7f77e6ded13c'];
  const tron = (type, value, contractRet = 'SUCCESS') => ({ ret: [{ contractRet }], raw_data: { timestamp: 7, contract: [{ type, parameter: { value } }] } });
  expect(await readTx(answers(tron('TransferContract', { owner_address: `41${zeroHex}`, to_address: `41${usdtHex}`, amount: 3 })), way('tron'), id)).toEqual({ asset: way('tron').assets[1], time: 7, came: [pay(zero, 3n)], went: [pay(usdt, 3n)] });
  const event = (contract_address, value) => ({ event_name: 'Transfer', contract_address, result: { from: `0x${zeroHex}`, to: `0x${usdtHex}`, value } });
  expect(await readTx(answers(tron('TriggerSmartContract', {}), { data: [event(usdt, '4'), event('Tfake', '9')] }), way('tron'), id)).toEqual({ asset: way('tron').assets[0], time: 7, came: [pay(zero, 4n)], went: [pay(usdt, 4n)] });
  await expect(readTx(answers(tron('TransferContract', {}, 'REVERT')), way('tron'), id)).rejects.toThrow('none');
  // Ethereum: the main coin, else a token of the real contract.
  const base = readLink(`https://basescan.org/tx/0x${id}`).way, [me, other] = ['0x' + '1'.repeat(40), '0x' + '2'.repeat(40)], usdc = base.assets.find((a) => a.symbol === 'USDC');
  const rpc = (value, logs = [], status = '0x1') => [{ id: 1, result: { status, logs } }, { id: 0, result: { from: me, to: other, value } }], topic = (a) => `0x${a.slice(2).padStart(64, '0')}`;
  const log = (address) => ({ address, data: '0x5', topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', topic(me), topic(other)] });
  expect(await readTx(answers(rpc('0x7')), base, id)).toEqual({ asset: base.assets[0], time: undefined, came: [pay(me, 7n)], went: [pay(other, 7n)] });
  expect(await readTx(answers(rpc('0x0', [log(usdc.token)])), base, id)).toEqual({ asset: usdc, time: undefined, came: [pay(me, 5n)], went: [pay(other, 5n)] });
  for (const x of [rpc('0x0', [log(other)]), rpc('0x7', [], '0x0'), [{ id: 0, result: null }, { id: 1, result: null }]]) await expect(readTx(answers(x), base, id)).rejects.toThrow('none');
  for (const x of [null, [], [{ id: 0, error: {} }, { id: 1, result: null }]]) await expect(readTx(answers(x), base, id)).rejects.toThrow('answer');
});
test('tracing: branches of the map open and close', () => {
  const pay = (address, amount = 1n) => ({ address, amount, count: 1 });
  const all = { a: { came: [pay('b', 5n)], went: [pay('c', 9n), pay('d'), pay('b')] }, c: { came: [pay('a', 7n)], went: [pay('e'), pay('d')] }, e: { came: [], went: [pay('f')] } }, sidesOf = (id) => all[id];
  const open = [{ id: 'a', side: 'came', limit: 6 }, { id: 'a', side: 'went', limit: 2 }, { id: 'c', side: 'went', limit: 6 }, { id: 'e', side: 'went', limit: 6 }];
  const at = (g) => Object.fromEntries([...g.nodes.values()].map((x) => [x.id, x.col])), graph = buildGraph('a', open, sidesOf);
  expect(at(graph)).toEqual({ a: 0, b: -1, c: 1, d: 1, e: 2, f: 3 });
  expect(graph.edges.map((x) => `${x.from}>${x.to}`)).toEqual(['b>a', 'a>c', 'a>d', 'c>e', 'c>d', 'e>f']);
  expect(graph.more).toEqual([{ id: 'a', side: 'went', col: 1, by: 1, count: 1 }]);
  // The same payment seen from both ends is one line, with the larger sum.
  expect(buildGraph('a', [...open, { id: 'c', side: 'came', limit: 6 }], sidesOf).edges.filter((x) => x.from === 'a' && x.to === 'c')).toEqual([{ from: 'a', to: 'c', amount: 9n, count: 1 }]);
  // Closing takes away what hangs on it, also what was opened further on. What another branch brought stays.
  const less = close('a', open, 'c', 'went', sidesOf);
  expect(less).toEqual(open.slice(0, 2));
  expect(at(buildGraph('a', less, sidesOf))).toEqual({ a: 0, b: -1, c: 1, d: 1 });
  expect(at(buildGraph('a', close('a', open, 'a', 'went', sidesOf), sidesOf))).toEqual({ a: 0, b: -1 });
  expect(at(buildGraph(START, [{ id: START, side: 'came', limit: 6 }, { id: START, side: 'went', limit: 6 }], () => ({ came: [pay('x')], went: [pay('y')] })))).toEqual({ [START]: 0, x: -1, y: 1 });
  // Nothing covers anything else in a column.
  expect(spread([0, 0, 0, 9])).toEqual([-1, 0, 1, 9]);
  const rows = layout(graph, open), columns = Map.groupBy([...graph.nodes.values(), ...graph.more], (x) => x.col);
  for (const [, list] of columns) { const ys = list.map((x) => rows.get(x.by !== undefined && 'side' in x ? x : x.id)).sort((a, b) => a - b); for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThan(.999); }
  expect(rows.get('a')).toBe(0);
});
test('tracing: public lists that name an address', async () => {
  const [yes, no] = ['0x' + '0'.repeat(63) + '1', '0x' + '0'.repeat(64)], [me, other] = [c.SAMPLE.ethereum, '0x' + '1'.repeat(40)];
  const reply = (...list) => list.map((result, id) => ({ id, result })).reverse();
  const get = answers(reply(yes, no, yes, no, no, no));
  expect([...await readFlags(get, 'evm', [me, other])]).toEqual([[me, ['usdt', 'sanctions']], [other, []]]);
  expect(get.asked[0][1][0].params[0].data).toBe('0xe47d6060' + me.slice(2).toLowerCase().padStart(64, '0'));
  // Silence is never "not listed".
  for (const bad of [null, [], reply(yes, no), reply('0x', no, no), reply(yes, no, '0x2')]) await expect(readFlags(answers(bad), 'evm', [me])).rejects.toThrow('answer');
  const account = (state) => ({ data: { parsed: { info: { state } } } });
  expect([...await readFlags(answers({ result: { value: [null, account('frozen')] } }), 'sol', [BURN])]).toEqual([[BURN, ['usdc']]]);
  await expect(readFlags(answers({ error: {} }), 'sol', [BURN])).rejects.toThrow('answer');
  const none = answers();
  expect([listsOf('btc'), [...await readFlags(none, 'btc', ['x'])], none.asked]).toEqual([[], [['x', []]], []]);
  expect(await readDangers(answers({ code: 1, result: { sanctioned: '1', cybercrime: '1', financial_crime: '0', data_source: 'SlowMist' } }), way('evm1'), me)).toEqual({ dangers: [0, 4], sources: 'SlowMist' });
  for (const bad of [null, { code: 2 }, { code: 1, result: {} }, { code: 1, result: { sanctioned: 'x' } }]) await expect(readDangers(answers(bad), way('tron'), 'T')).rejects.toThrow('answer');
});
test('no network code in the tool, and no other hosts on the online check', () => {
  const page = readFileSync(new URL('../v4seed.html', import.meta.url), 'utf8');
  for (const s of [...HOSTS, ...TRACE_HOSTS, 'mainnet-token-recover-api', 'fetch(', 'XMLHttpRequest', 'WebSocket(']) expect([s, page.includes(s)]).toEqual([s, false]);
  const script = readFileSync(new URL('../src/check-page.js', import.meta.url), 'utf8');
  expect(script.match(/https?:/g)).toBe(null);
});

test('the tool holds no address of the online check, and only the check page may reach them', async () => {
  const { HOSTS } = await import('../src/check.js');
  const page = await Bun.file(new URL('../v4seed.html', import.meta.url)).text();
  expect(HOSTS.length).toBeGreaterThan(0);
  for (const host of [...HOSTS, ...TRACE_HOSTS]) expect(page).not.toContain(host);
  expect(page).toContain("connect-src 'none'");
});

// ---------- donations ----------
// Checksum of a TON address: CRC-16/XMODEM over its first 34 bytes. 0x51 means a normal mainnet address of a wallet.
const isTon = (address) => {
  const bytes = Buffer.from(address, 'base64url');
  let crc = 0;
  for (const b of bytes.subarray(0, 34)) { crc ^= b << 8; for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : crc << 1; }
  return address.length === 48 && bytes.length === 36 && bytes[0] === 0x51 && bytes[1] === 0 && crc === bytes.readUInt16BE(34);
};
test('donation addresses are valid, the same in both READMEs, and not in the tool', async () => {
  const { DONATIONS } = await import('../src/donate.js');
  const file = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  const listed = DONATIONS.map((d) => `| ${d.network} | ${d.coins.map(([name]) => name).join(', ')} | \`${d.address}\` |`);
  for (const [name, title] of [['README.md', '## Support the project'], ['README.fa.md', '## حمایت مالی']]) {
    const section = file(name).split(title)[1]?.split('\n## ')[0] ?? '';
    expect([name, section.split('\n').filter((l) => /^\| .*`/.test(l))]).toEqual([name, listed]);
  }
  for (const { net: id, network, logo, coins, address } of DONATIONS) {
    expect([network, id ? c.recognize(address).find((x) => x.net.id === id)?.address === address : isTon(address)]).toEqual([network, true]);
    expect(file('v4seed.html').includes(address)).toBe(false);
    for (const key of [logo, ...coins.map(([, file]) => file)].filter(Boolean)) expect(file('vendor/' + logoFile(key))).not.toMatch(/<script|<style|<image|<foreignObject|style=|\son\w+=|href="[^#]/i);
  }
});
test('the donation page has no network code', () => {
  expect(readFileSync(new URL('../src/donate-page.js', import.meta.url), 'utf8')).not.toMatch(/fetch|XMLHttp|WebSocket|sendBeacon|https?:/);
});

// ---------- other networks and other words ----------
test('Cardano, Algorand, Polkadot, Kusama and TON: published addresses', () => {
  for (const [phrase, rows] of v.OWN) for (const [id, form, path, master, address] of rows) {
    const row = c.rowAt(open(phrase), c.withMaster(net(id), master), form, path);
    const seen = c.recognize(address).find((x) => x.net === net(id) && x.form === form);
    expect([id, path, row.address]).toEqual([id, path, seen?.address]);
  }
});
test('the search finds each of them, with every kind of master key', () => {
  for (const [phrase, rows] of v.OWN) for (const [id, form, path, , address] of rows) {
    if (form === 'enterprise' || path.includes("123'") || path === '//Alice') continue;
    const targets = c.recognize(address).filter((x) => x.net === net(id));
    const { match } = search(open(phrase), targets, { deep: true });
    expect([id, match?.path]).toEqual([id, path]);
  }
}, 60000);
test('the first Cardano key made by the browser equals the one made here', async () => {
  const ada = net('ADA Cardano');
  for (const phrase of [v.ABANDON, c.entropyToPhrase(new Uint8Array(32).fill(7))]) for (const master of [undefined, 'trezor', 'ledger']) for (const pass of ['', 'TREZOR']) {
    const tree = () => c.treeFromSeed(c.phraseToSeed(phrase, pass), { entropy: c.checkPhrase(phrase).entropy, pass });
    const [slow, fast] = [tree(), tree()];
    await c.keepCardanoKey(fast, master);
    expect(!!fast.kept?.size).toBe(master !== 'ledger');
    const path = "m/1852'/1815'/0'/0/3";
    expect(c.rowAt(fast, c.withMaster(ada, master), 'base', path)).toEqual(c.rowAt(slow, c.withMaster(ada, master), 'base', path));
  }
});

test('Cardano and Polkadot need the words, not only the seed', () => {
  const bare = c.treeFromSeed(c.phraseToSeed(v.TRUST_PHRASE));
  for (const id of ['ADA Cardano', 'DOT Polkadot', 'KSM Kusama']) { expect(c.needsWords(net(id))).toBe(true); expect(() => c.rowAt(bare, net(id), c.formsOf(net(id))[0], c.fillPath(c.pathTemplate(net(id), c.formsOf(net(id))[0])))).toThrow(); }
});
test('Electrum words, old and new', async () => {
  for (const [words, kind, form, path, address] of v.ELECTRUM) {
    expect(c.phraseKinds(words)).toEqual([kind]);
    const tree = await c.openWords(kind, words, '');
    expect(c.rowAt(tree, net('BTC Bitcoin'), form, path).address).toBe(address);
    expect(search(tree, c.recognize(address).filter((x) => x.net === net('BTC Bitcoin')), {}).match?.path).toBe(path);
  }
  expect(c.phraseKinds(v.ELECTRUM_2FA)).toEqual(['electrum2fa']);
}, 30000);
test('the list of old Electrum words equals the one of Electrum', () => {
  const text = readFileSync(new URL('../vendor/electrum/old_mnemonic.py', import.meta.url), 'utf8');
  const words = [...text.matchAll(/^\s*['"]([a-z]+)['"],?\s*$/gm)].map((m) => m[1]);
  expect(OLD_WORDS.length).toBe(1626);
  expect(OLD_WORDS).toEqual(words.length ? words : [...text.slice(text.indexOf('_words')).matchAll(/"([a-z]+)"/g)].map((m) => m[1]));
});
test('24 words of a TON wallet and 25 words of an Algorand wallet', async () => {
  const [words, rows] = v.TON_WORDS;
  expect(c.phraseKinds(words)).toEqual(['ton']);
  const tree = await c.openWords('ton', words, '');
  for (const [form, address] of rows) expect(c.rowAt(tree, net('TON TON'), form, 'm').address).toBe(address);
  const row = c.rowAt(trust, net('ALGO Algorand'), 'legacy', "m/44'/283'/0'/0'/0'");
  expect(row.privateKey.split(' ').length).toBe(25);
  expect(c.phraseKinds(row.privateKey)).toEqual(['algorand']);
  expect(c.rowAt(await c.openWords('algorand', row.privateKey, ''), net('ALGO Algorand'), 'legacy', 'm').address).toBe(row.address);
});
const hexOf = (b) => bytesToHex(Uint8Array.from(b));
test('Seed XOR: the example of Coldcard, and there and back', () => {
  expect(c.joinXor(v.XOR.slice(0, 3)).phrase).toBe(v.XOR[3]);
  for (const n of [2, 3, 4]) expect(c.joinXor(c.splitXor(v.TRUST_PHRASE, n)).phrase).toBe(v.TRUST_PHRASE);
  expect(c.splitXor(v.TRUST_PHRASE, 5)).toBeNull();
  expect(c.joinXor([v.XOR[0], 'abandon abandon']).bad).toBe(2);
  expect(c.joinXor([v.XOR[0], v.XOR[0]]).bad).toBe(0);
});
test('SLIP-0039: all published vectors, and there and back', () => {
  for (const [name, parts, secret, xprv] of slip39) { const r = c.joinSlip39(parts, 'TREZOR'); expect([name, r.secret ? hexOf(r.secret) : '']).toEqual([name, secret]); if (r.secret) expect(HDKey.fromMasterSeed(r.secret).privateExtendedKey).toBe(xprv); }
  const secret = c.checkPhrase(v.TRUST_PHRASE).entropy;
  const parts = c.splitSlip39(secret, 2, 3, 'x');
  for (const pair of [[0, 1], [0, 2], [2, 1]]) expect(hexOf(c.joinSlip39(pair.map((i) => parts[i]), 'x').secret)).toBe(hexOf(secret));
  expect(c.joinSlip39(parts.slice(0, 1), 'x').bad).toBe(0);
}, 60000);
test('the replacement for Node\'s crypto module gives the same answers', () => {
  const [a, b] = [[1, 2, 3], [4, 5]];
  expect(hexOf(shim.pbkdf2Sync(a, b, 1000, 40, 'sha256'))).toBe(hexOf(nodeCrypto.pbkdf2Sync(Buffer.from(a), Buffer.from(b), 1000, 40, 'sha256')));
  const [x, y] = [shim, nodeCrypto].map((m) => { const h = m.createHmac('sha256', Buffer.from(a)); h.update(Buffer.from(b)); return hexOf(h.digest()); });
  expect(x).toBe(y);
  expect(shim.randomBytes(16).length).toBe(16);
});
test('Aezeed words of LND, with the published vectors', async () => {
  for (const [words, password, start] of v.AEZEED) {
    expect(c.phraseKinds(words)).toEqual(['aezeed']);
    expect(hexOf(await openAezeed(words, password, 16))).toBe(start);
    expect(await openAezeed(words, 'wrong', 16)).toBeNull();
  }
  // Made with the npm package aezeed 0.0.5 from the same bytes, with the full number of rounds.
  const real = 'able define concert phrase crumble glare pill wood near mix kitchen hair double flavor sword practice total high success suggest drink poverty gentle budget';
  expect(hexOf(await openAezeed(real, 'test-pass'))).toBe(v.AEZEED[0][2]);
  expect(await c.openWords('aezeed', real, '')).toBeNull();
  expect(c.kindFits('aezeed', net('BTC Bitcoin'), 'segwit')).toBe(true);
  expect(c.kindFits('aezeed', net('ETH Ethereum'), 'legacy')).toBe(false);
}, 30000);
test('Monero words, with published addresses', async () => {
  for (const [words, key, address] of v.MONERO) {
    expect(c.phraseKinds(words)).toEqual(['monero']);
    const row = c.rowAt(await c.openWords('monero', words, ''), net('XMR Monero'), 'legacy', 'm');
    expect([row.address, row.privateKey]).toEqual([address, key]);
    expect(c.recognize(address).map((x) => x.net.id)).toEqual(['XMR Monero']);
  }
  expect(c.recognize(v.MONERO[0][2].replace('44cW', '44cX'))).toEqual([]);
  expect(c.phraseKinds(v.MONERO[0][0].replace('jester', 'album'))).toEqual([]);
  expect(() => c.rowAt(trust, net('XMR Monero'), 'legacy', 'm')).toThrow();
  const text = readFileSync(new URL('../vendor/monero-python/wordlists/english.py', import.meta.url), 'utf8');
  expect(MONERO_WORDS).toEqual([...text.slice(text.indexOf('word_list')).matchAll(/^\s*"([a-z]+)",?$/gm)].map((m) => m[1]));
});
test('Polyseed: published words, the same wallet in 25 words, and a password', async () => {
  for (const [words, secret, born] of v.POLYSEED) {
    const seed = c.readPolyseed(c.normalizePhrase(words));
    expect([hexOf(seed.secret), seed.locked]).toEqual([secret, false]);
    const from = c.polyseedBorn(c.normalizePhrase(words));
    expect(from <= born && born < from + 2629746).toBe(true);
    expect(c.phraseKinds(words)).toContain('polyseed');
  }
  const [words, key, old] = v.POLYSEED_KEY;
  const monero = net('XMR Monero');
  expect(hexOf(openPolyseed(words, ''))).toBe(key);
  const row = c.rowAt(await c.openWords('polyseed', words, ''), monero, 'legacy', 'm');
  expect(row).toEqual(c.rowAt(await c.openWords('monero', old, ''), monero, 'legacy', 'm'));
  expect([c.kindFits('polyseed', monero, 'legacy'), c.kindFits('polyseed', net('BTC Bitcoin'), 'segwit')]).toEqual([true, false]);
  expect(await c.openWords('polyseed', words, 'x')).toBeNull(); // these words have no password
  // Four letters are enough, more or fewer are not; a changed word and words of another coin are refused.
  expect(c.readPolyseed('rave tail swea infan grie assi regul lamp ' + v.POLYSEED[0][0].split(' ').slice(8).join(' '))).not.toBeNull();
  expect(c.readPolyseed(v.POLYSEED[0][0].replace('raven', 'ravexxx'))).toBeNull();
  expect(c.readPolyseed(v.POLYSEED[0][0].replace('raven', 'rat'))).toBeNull();

  // Locks the words the way the published code does, with Node's own PBKDF2, and opens them again.
  const list = c.LANGUAGES.english.words;
  const lock = (password) => {
    const n = words.split(' ').map((w) => list.indexOf(w));
    const { secret } = c.readPolyseed(words);
    const mask = nodeCrypto.pbkdf2Sync(password.normalize('NFKD'), Buffer.concat([Buffer.from('POLYSEED mask'), Buffer.from([0, 255, 255])]), 10000, 32, 'sha256');
    const bits = [...secret].map((b, i) => ((b ^ mask[i]) & (i === 18 ? 63 : 255)).toString(2).padStart(i === 18 ? 6 : 8, '0')).join('');
    for (let i = 1; i < 16; i++) n[i] = parseInt(bits.slice(i * 10 - 10, i * 10), 2) * 2 + (n[i] & 1);
    n[1] ^= 1; // the highest of the five features: locked
    return list.map((_, first) => [first, ...n.slice(1)].map((x) => list[x]).join(' ')).find((x) => c.readPolyseed(x));
  };
  for (const password of ['CakeWallet', 'contraseña']) {
    const locked = lock(password);
    expect(c.readPolyseed(locked).locked).toBe(true);
    expect(openPolyseed(locked, '')).toBeNull();
    expect(hexOf(openPolyseed(locked, password))).toBe(key);
    expect(hexOf(openPolyseed(locked, 'wrong'))).not.toBe(key);
  }
});
test('SeedQR: the published digits and words', () => {
  for (const [digits, words] of v.SEEDQR) {
    expect(c.seedQr(words)).toBe(digits);
    expect(c.readSeedQr(` ${digits}\n`)).toBe(words);
  }
  for (const bad of ['', '0115', v.SEEDQR[1][0].slice(4) + '2048', v.SEEDQR[1][0].slice(4) + '0000', v.SEEDQR[1][0] + '1']) expect(c.readSeedQr(bad)).toBeNull();
  expect(c.seedQr('あいこくしん '.repeat(11) + 'あおぞら')).toBeNull();
});
test('multisig: published wallets, every way to write them, and what is refused', () => {
  const first = (text, ...more) => { const plan = c.readMultisig(text, ...more); return plan.error ?? c.multisigAddresses(plan)(0, 0); };
  for (const [text, address] of [...v.MULTISIG, [c.SAMPLE_MULTISIG.text, c.SAMPLE_MULTISIG.address]]) {
    expect(first(text)).toBe(address);
    expect(first(c.multisigDescriptor(c.readMultisig(text)))).toBe(address); // the text for the backup leads to the same wallet
  }
  expect(c.descriptorSum('raw(deadbeef)')).toBe('89f8spxm'); // BIP380
  const { text, address } = c.SAMPLE_MULTISIG;
  const keys = text.match(/xpub\w+/g);
  const file = `# saved by a wallet\nName: family\nPolicy: 2 of 2\nDerivation: m/48'/0'/0'/2'\nFormat: P2WSH\n\n1CF0BF7E: ${keys[0]}\n4FC1DD4A: ${keys[1]}\n`;
  const node = HDKey.fromMasterSeed(c.phraseToSeed(v.ABANDON)).derive("m/48'/0'/0'/2'");
  const zpub = keys.map((k) => c.extendedKeys(HDKey.fromExtendedKey(k), net('BTC Bitcoin'), 'script').xpub);
  for (const same of [file, keys.join('\n'), [...keys].reverse().join(', '), JSON.stringify({ label: 'x', descriptor: text }), text.replaceAll('/**', '/0/*'), text.replaceAll('/**', '/<0;1>/*'), text.replaceAll("'", 'h')]) expect(first(same)).toBe(address);
  expect(first(zpub.join('\n'), 2, 'legacy')).toBe(address); // the key itself says P2WSH
  expect(c.multisigDescriptor(c.readMultisig(file))).toBe(c.multisigDescriptor(c.readMultisig(text)));
  expect(first(text.replace('sortedmulti', 'multi'))).not.toBe(first(text.replace('sortedmulti', 'multi').replace(/(\[1cf.*?\*\*),(\[4fc.*?\*\*)/, '$2,$1')));
  const tpub = c.extendedKeys(node, net('BTC Bitcoin Testnet'), 'legacy').xpub;
  expect(first(`${tpub}/0/* ${tpub}/1/*`)).toMatch(/^tb1q/);
  const good = c.multisigDescriptor(c.readMultisig(text));
  for (const [bad, why] of [['', 'format'], ['hello', 'format'], ['wpkh(' + keys[0] + '/0/*)', 'format'], [good.replace('1cf0', '1cf1'), 'checksum'], [good + 'x', 'checksum'], [text.replace(keys[1], node.privateExtendedKey), 'private'], [v.BIP84.rows[0][2], 'private'],
    [text.replace('/**', "/0'/*"), 'hard'], [`${keys[0]} ${keys[0]}`, 'same'], [keys[0], 'need'], [text.replace('(2,', '(3,'), 'need'], [text.replace('(2,', '(0,'), 'need'], [file.replace('of 2', 'of 3'), 'need'],
    [keys[0] + '\n' + c.extendedKeys(node, net('BTC Bitcoin Testnet'), 'legacy').xpub, 'net']]) expect([bad.slice(0, 30), c.readMultisig(bad).error]).toEqual([bad.slice(0, 30), why]);
});
test('addresses with a wrong checksum are refused', () => {
  for (const [id, , , address] of v.TRUST.slice(-28)) {
    const at = address.length - 3;
    const other = [...'2345679acdefghjk'].find((x) => x !== address[at].toLowerCase());
    const bad = address.slice(0, at) + (address[at] === address[at].toUpperCase() ? other.toUpperCase() : other) + address.slice(at + 1);
    if (['AION Aion'].includes(id)) continue; // this kind of address has no checksum
    expect([id, c.recognize(bad).some((x) => x.net === net(id))]).toEqual([id, false]);
  }
});

test('three.js is the original except for the source of its ids', () => {
  const text = readFileSync(new URL('../vendor/three/build/three.core.js', import.meta.url), 'utf8');
  const ours = '\tconst [ d0, d1, d2, d3 ] = crypto.getRandomValues( new Uint32Array( 4 ) ); // V4Seed: was Math.random(), see vendor/VERSIONS.txt\n';
  expect(text.split(ours).length).toBe(2);
  const original = text.replace(ours, [0, 1, 2, 3].map((n) => `\tconst d${n} = Math.random() * 0xffffffff | 0;\n`).join(''));
  // The file of the npm package three 0.188.0.
  expect(new Bun.CryptoHasher('sha256').update(original).digest('hex')).toBe('d1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7');
});

test('the language: the link first, then the browser, else English', () => {
  expect(langIn(['find', 'fa'], ['en-US'])).toBe('fa');
  expect(langIn(['find'], ['de-DE', 'PT-br', 'fa'])).toBe('pt');
  expect(langIn([''], ['de-DE', 'zh'])).toBe('en');
  expect(langIn([''])).toBe('en');
});

test('every language has its own home page, and Persian help pages keep their address', () => {
  expect(LANGS.map((_, i) => siteFile('index', i))).toEqual(LANGS.map((l) => `${l.id}.html`));
  expect([siteFile('help', 0), siteFile('help', 1)]).toEqual(['help.html', 'help-en.html']);
});

test('a chosen theme goes along to the next page and leaves the rest of the link alone', () => {
  expect(themed('v4seed.html#find,fa', 'dark')).toBe('v4seed.html#find,fa,dark');
  expect(themed('v4seed.html#fa,dark', 'light')).toBe('v4seed.html#fa,light');
  expect(themed('about.html#contact', 'dark')).toBe('about.html?dark#contact');
  expect(themed('about.html?dark#contact', '')).toBe('about.html#contact');
});
