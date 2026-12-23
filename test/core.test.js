import { expect, test } from 'bun:test';
import * as c from '../src/core.js';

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
