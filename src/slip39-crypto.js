// The three functions of Node's crypto module that vendor/slip39-js asks for, from vendor/noble-hashes. build.js puts this in the place of 'crypto'.
import { hmac } from '@noble/hashes/hmac.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { randomBytes as random } from '@noble/hashes/utils.js';

globalThis.Buffer ??= { from: (list) => Uint8Array.from(list) };
const only = (hash) => { if (hash !== 'sha256') throw new Error('hash'); };
export const randomBytes = (length) => random(length);
export function pbkdf2Sync(password, salt, rounds, length, hash) { only(hash); return pbkdf2(sha256, Uint8Array.from(password), Uint8Array.from(salt), { c: rounds, dkLen: length }); }
export function createHmac(hash, key) { only(hash); const h = hmac.create(sha256, Uint8Array.from(key)); return { update: (data) => { h.update(Uint8Array.from(data)); }, digest: () => h.digest() }; }
