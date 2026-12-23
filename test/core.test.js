import { expect, test } from 'bun:test';
import * as c from '../src/core.js';
import { HDKey } from '@scure/bip32';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import * as v from './vectors.js';

const at = (phrase, path, pass) => c.addressAt(c.openPhrase(phrase, pass), path);
const ABANDON = 'abandon '.repeat(11) + 'about';

test('start-up self-test passes', () => expect(c.selfTest()).toBe(true));
test('Trust Wallet Core vector, Harmony', () => expect(at(c.SAMPLE.phrase, "m/44'/1023'/0'/0/0")).toBe(c.parseAddress(c.SAMPLE.one)));
test('well-known Ethereum vector', () => expect(at(ABANDON, "m/44'/60'/0'/0/0")).toBe('0x9858EfFD232B4033E47d90003D41EC34EcaEda94'));
test('BIP39 passphrase changes the address', () => expect(at(ABANDON, "m/44'/60'/0'/0/0", 'x')).not.toBe(at(ABANDON, "m/44'/60'/0'/0/0")));
test('key is the one Harmony hmy CLI exports', () => {
  const r = c.openPhrase(c.SAMPLE.phrase);
  expect(c.keyAt(r, "m/44'/1023'/0'/0/0", c.SAMPLE.harmony)).toBe('0x9a4c18e36900468f55c3cfde1c1864b681ab422455e693d271335f794dc4fb93');
});
test('no key is returned for a wrong address', () => {
  const r = c.openPhrase(c.SAMPLE.phrase);
  expect(() => c.keyAt(r, "m/44'/60'/0'/0/0", c.SAMPLE.harmony)).toThrow();
});
test('address parsing', () => {
  expect(c.parseAddress('one1a50tun737ulcvwy0yvve0pvu5skq0kjargvhwe').toLowerCase()).toBe('0xed1ebe4fd1f73f86388f231997859ca42c07da5d');
  expect(c.parseAddress('one1a50tun737ulcvwy0yvve0pvu5skq0kjargvhwf')).toBe(null);
  expect(c.parseAddress(c.SAMPLE.harmony.toLowerCase())).toBe(c.SAMPLE.harmony);
  expect(c.parseAddress(c.SAMPLE.harmony.replace('Ca7', 'ca7'))).toBe(null);
  expect(c.parseAddress('0x1234')).toBe(null);
});
test('phrase checks', () => {
  expect(c.normalizePhrase('  Shoot\n island ')).toBe('shoot island');
  expect(c.checkPhrase('shoot islnd').badWords).toEqual([2]);
  expect(c.checkPhrase('shoot island').reason).toBe('count');
  expect(c.checkPhrase('abandon '.repeat(12).trim()).reason).toBe('checksum');
  expect(c.checkPhrase(c.SAMPLE.phrase).ok).toBe(true);
});
test('path checks', () => {
  for (const p of ["m/44'/1023'/0'/0/0", 'm/0']) expect(c.isValidPath(p)).toBe(true);
  for (const p of ['m', '44/60', 'm/a', "m/2147483648'", 'm//0']) expect(c.isValidPath(p)).toBe(false);
});

for (const [name, path, address] of v.TRUST)
  test(`Trust Wallet Core vector, ${name}`, () => {
    expect(at(v.TRUST_PHRASE, path)).toBe(c.parseAddress(address));
    expect(c.networkOf(path)).toBe(name);
  });
test('every network in the page has a published vector', () => {
  expect(c.NETWORKS.map((n) => [n.name, `${c.basePath(n.type)}/0`])).toEqual(v.TRUST.map(([name, path]) => [name, path]));
});
test('VeChain SDK vector, five addresses through the table', () => {
  const root = c.openPhrase(v.VECHAIN.phrase);
  expect(c.tablePaths(v.VECHAIN.base, 0, 5, false).map((p) => c.addressAt(root, p))).toEqual(v.VECHAIN.addresses);
});
test('BIP32 vectors, custom and hardened paths', () => {
  const root = HDKey.fromMasterSeed(hexToBytes(v.BIP32.seed));
  for (const [path, xprv] of Object.entries(v.BIP32.xprv)) {
    const wanted = HDKey.fromExtendedKey(xprv);
    // keyAt throws unless the address matches, so this checks the key and the address together.
    expect(c.keyAt(root, path, c.addressAt(root, path))).toBe('0x' + bytesToHex(wanted.privateKey));
  }
  expect(c.tablePaths('m', 0, 1, true)).toEqual(["m/0'"]);
  expect(c.tablePaths("m/0'/1", 2, 1, true)).toEqual(["m/0'/1/2'"]);
  expect(c.tablePaths("m/0'/1/2'/2", 1000000000, 1, false)).toEqual(["m/0'/1/2'/2/1000000000"]);
});
test('ERC-1191 vectors: Rootstock spelling of an address is accepted', () => {
  for (const a of v.ERC1191_ROOTSTOCK) {
    expect(c.toChecksumAddress(a.slice(2), 30)).toBe(a);
    expect(c.parseAddress(a)).toBe(c.toChecksumAddress(a.slice(2)));
  }
  expect(c.parseAddress(v.ERC1191_ROOTSTOCK[0].replace('F', 'f'))).toBe(null);
});
test('table limits', () => {
  for (const bad of [['x', 0, 5], ['m', -1, 5], ['m', 0, 0], ['m', 0, c.MAX_ROWS + 1], ['m', 1.5, 5], ['m', NaN, 5], ['m', 0x7fffffff, 2]])
    expect(c.tablePaths(...bad, false)).toBe(null);
  expect(c.tablePaths('m', 0x7fffffff, 1, true)).toEqual(["m/2147483647'"]);
});
test('CSV holds network, path and address only', () => {
  const rows = v.TRUST.slice(1, 3).map(([, path, address]) => ({ path, address, key: 'secret' }));
  expect(c.toCsv([...rows, { path: 'm/0', address: '0xabc' }])).toBe(
    'network,path,address\r\n' +
    "Ethereum,m/44'/60'/0'/0/0,0x8f348F300873Fd5DA36950B2aC75a26584584feE\r\n" +
    "Ethereum Classic,m/44'/61'/0'/0/0,0x078bA3228F3E6C08bEEac9A005de0b7e7089aD1c\r\n" +
    ',m/0,0xabc\r\n');
});
test('word suggestions come from the list', () => {
  expect(c.suggestWords('isl')).toEqual(['island']);
  expect(c.suggestWords('ab')).toEqual(['abandon', 'ability', 'able', 'about', 'above', 'absent']);
  expect(c.suggestWords('islnd')[0]).toBe('island');
  expect(c.suggestWords('burdne')[0]).toBe('burden');
  expect(c.suggestWords('kruel')[0]).toBe('cruel');
  for (const none of ['', 'a', 'qqqqqqqq', 'x'.repeat(500), 'جزیره']) expect(c.suggestWords(none)).toEqual([]);
  expect(c.suggestWords('zo').every(c.isWord)).toBe(true);
});
test('typing mistakes', () => {
  expect(['about', 'abot', 'abuot', 'aboutt', 'abaut'].map((w) => c.typos(w, 'about'))).toEqual([0, 1, 1, 1, 1]);
});
test('word positions in raw text', () => {
  expect(c.splitWords(' Shoot\n islnd')).toEqual([{ word: 'shoot', start: 1, end: 6 }, { word: 'islnd', start: 8, end: 13 }]);
});
test('path spelling', () => {
  expect(c.normalizePath(' m/44h/60H/0’/0/1 ')).toBe("m/44'/60'/0'/0/1");
});
test('search order', () => {
  expect(c.candidatePaths('').slice(0, 2)).toEqual(["m/44'/1023'/0'/0/0", "m/44'/60'/0'/0/0"]);
  expect(c.candidatePaths('').some((p) => p.includes("/818'"))).toBe(false);
  const all = c.candidatePaths('m/7', c.NETWORKS.map((n) => n.type));
  expect(all[0]).toBe('m/7');
  expect(all.slice(1, 14).every((p) => p.endsWith("'/0'/0/0"))).toBe(true);
});
test('numbers in three digit styles', () => {
  expect([' 20 ', '۲۰', '٢٠', '0'].map(c.parseNumber)).toEqual([20, 20, 20, 0]);
  for (const bad of ['', '-1', '1.5', '2e3', 'x']) expect(c.parseNumber(bad)).toBeNaN();
});
