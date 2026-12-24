// What vendor/aez needs from the packages safe-buffer and blakejs: bytes with the few methods of Node's Buffer, and BLAKE2b from vendor/noble-hashes.
import { blake2b } from '@noble/hashes/blake2.js';

// As in Node, slice() shows the same bytes and does not copy them.
export class Bytes extends Uint8Array {
  slice(from, to) { return this.subarray(from, to); }
  copy(to, at = 0) { const part = this.subarray(0, Math.max(0, to.length - at)); to.set(part, at); return part.length; }
  writeUInt32BE(n, at) { this[at] = n >>> 24; this[at + 1] = n >>> 16; this[at + 2] = n >>> 8; this[at + 3] = n; }
  writeInt32BE(n, at) { this.writeUInt32BE(n, at); }
  readUInt32BE(at) { return ((this[at] << 24) | (this[at + 1] << 16) | (this[at + 2] << 8) | this[at + 3]) >>> 0; }
}
export const Buffer = { from: (list) => Bytes.from(list), alloc: (size) => new Bytes(size) };
export const blake2bInit = (length) => blake2b.create({ dkLen: length });
export const blake2bUpdate = (hash, data) => { hash.update(Uint8Array.from(data)); };
export const blake2bFinal = (hash) => hash.digest();
