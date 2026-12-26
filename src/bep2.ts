// Moving BEP2 or BEP8 tokens
// to BNB Smart Chain after Beacon Chain stopped (BEP-299): the owner's signature, the checks and the transaction data.
// Written from BEP-299 and from _tmSignatureHash in bsc-genesis-contract/contracts/TokenRecoverPortal.sol.
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { bech32 } from '@scure/base';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

// What is moved: from a bnb1 address, to a 0x address. The amount has eight decimals.
export interface Bep2Request { from: string; symbol: string; amount: bigint; to: string }
export interface Bep2Signed extends Bep2Request { publicKey: string; signature: string }
export interface Bep2Approval { proofs: string[]; approval: string }

export const BEP2_CHAIN = 'Binance-Chain-Tigris';

// "1.5" becomes 150000000n: Beacon Chain amounts have eight decimals. Null if it is not such a number.
export function readBep2Amount(text: string) {
  const s = text.trim().replace(/[۰-۹٠-٩]/g, (d) => (d.charCodeAt(0) & 15) as unknown as string).replace('٫', '.');
  const m = /^(\d{1,12})(?:\.(\d{1,8}))?$/.exec(s);
  const n = m && BigInt(m[1] + (m[2] ?? '').padEnd(8, '0'));
  return n || null;
}
// BNB, or a name with its suffix such as TWT-8C2 or XYZ-12AM.
export const readBep2Symbol = (text: string) => (/^(BNB|[A-Z0-9]{2,10}(\.B)?-[A-Z0-9]{3}M?)$/.test(text.trim().toUpperCase()) ? text.trim().toUpperCase() : null);

export function bep2Message(symbol: string, amount: bigint, recipient: string, chain = BEP2_CHAIN) {
  const name = bytesToHex(utf8ToBytes(symbol)).padEnd(64, '0');
  return `{"account_number":"0","chain_id":"${chain}","data":null,"memo":"","msgs":[{"amount":"${amount.toString(16).padStart(64, '0')}","recipient":"${recipient.toLowerCase()}","token_symbol":"${name}"}],"sequence":"0","source":"0"}`;
}

export const checkBep2 = (message: string, signature: string, publicKey: string) =>
  secp256k1.verify(hexToBytes(signature.slice(2)), sha256(utf8ToBytes(message)), hexToBytes(publicKey.slice(2)), { prehash: false });

export function signBep2(priv: Uint8Array, symbol: string, amount: bigint, recipient: string) {
  const message = bep2Message(symbol, amount, recipient);
  const signature = '0x' + bytesToHex(secp256k1.sign(sha256(utf8ToBytes(message)), priv, { prehash: false }));
  const publicKey = '0x' + bytesToHex(secp256k1.getPublicKey(priv, true));
  if (!checkBep2(message, signature, publicKey)) throw new Error('signature');
  return { message, signature, publicKey };
}

// ---------- what travels between the online page and the offline tool ----------

export const showBep2Amount = (n: bigint) => `${n / 100000000n}.${String(n % 100000000n).padStart(8, '0')}`;

// The 20 bytes of a bnb1 address, or null.
export function readBnbAddress(text: string) {
  try {
    const { prefix, words } = bech32.decode(text.trim() as `${string}1${string}`);
    const raw = bech32.fromWords(words);
    return prefix === 'bnb' && raw.length === 20 ? raw : null;
  } catch { return null; }
}
// A 0x address with its capitals, or null when it is malformed or its capitals are wrong.
export function readBscAddress(text: string) {
  const s = text.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(s)) return null;
  const low = s.slice(2).toLowerCase();
  const sum = bytesToHex(keccak_256(utf8ToBytes(low)));
  const good = '0x' + [...low].map((ch, i) => (parseInt(sum[i], 16) > 7 ? ch.toUpperCase() : ch)).join('');
  return /[a-f]/.test(s.slice(2)) && /[A-F]/.test(s.slice(2)) && s !== good ? null : good;
}

const REQUEST = 'V4SEED-BEP2-REQUEST';
const SIGNED = 'V4SEED-BEP2-SIGNED';
const head = ({ from, symbol, amount, to }: Bep2Request) => [from, symbol, showBep2Amount(amount), to];
export const writeRequest = (x: Bep2Request) => [REQUEST, ...head(x)].join(' ');
export const writeSigned = (x: Bep2Signed) => [SIGNED, ...head(x), x.publicKey, x.signature].join(' ');

function readHead([from = '', symbol = '', amount = '', to = '']: string[]): Bep2Request | null {
  const x = { from: from.toLowerCase(), symbol: readBep2Symbol(symbol), amount: readBep2Amount(amount), to: readBscAddress(to) };
  return readBnbAddress(x.from) && x.symbol && x.amount && x.to ? x as Bep2Request : null;
}
export function readRequest(text: string) {
  const [name, ...rest] = text.trim().split(/\s+/);
  return name === REQUEST && rest.length === 4 ? readHead(rest) : null;
}
// Null unless the signature is right for exactly this token, amount, destination and old address.
export function readSigned(text: string): Bep2Signed | null {
  const [name, ...rest] = text.trim().split(/\s+/);
  const [publicKey, signature] = rest.slice(4);
  if (name !== SIGNED || rest.length !== 6 || !/^0x[0-9a-f]{66}$/.test(publicKey) || !/^0x[0-9a-f]{128}$/.test(signature)) return null;
  const x = readHead(rest);
  try {
    const owner = ripemd160(sha256(hexToBytes(publicKey.slice(2))));
    return x && bytesToHex(owner) === bytesToHex(readBnbAddress(x.from)!) && checkBep2(bep2Message(x.symbol, x.amount, x.to), signature, publicKey) ? { ...x, publicKey, signature } : null;
  } catch { return null; }
}

// ---------- the transaction ----------

export const RECOVER_PORTAL = '0x0000000000000000000000000000000000003000';
export const TOKEN_HUB = '0x0000000000000000000000000000000000001004';
// merkleRoot() of the portal on BNB Smart Chain, read on 2026-12-23. The contract allows it to be set only once.
export const BEP2_ROOT = '1541b58c1301ebfb2b6ffe223ee72bea122f2a2aa36df1fa4801a4a135f9bc8e';

const word = (hex: string) => hex.padStart(64, '0');
const symbolWord = (symbol: string) => bytesToHex(utf8ToBytes(symbol)).padEnd(64, '0');
const isHex = (x: unknown, n: number): x is string => typeof x === 'string' && new RegExp(`^0x[0-9a-fA-F]{${n}}$`).test(x);

// Checks the server's answer: { proofs, approval } when the proof shows that this balance is in the final snapshot.
export function readApproval({ from, symbol, amount }: Pick<Bep2Request, 'from' | 'symbol' | 'amount'>, answer: any): Bep2Approval | null {
  const proofs = answer?.proofs;
  if (!Array.isArray(proofs) || proofs.length > 64 || !proofs.every((p) => isHex(p, 64)) || !isHex(answer.approval_signature, 130)) return null;
  let node = keccak_256(concatBytes(readBnbAddress(from)!, hexToBytes(symbolWord(symbol) + word(amount.toString(16)))));
  for (const p of proofs) {
    const other = hexToBytes(p.slice(2));
    node = keccak_256(bytesToHex(node) < bytesToHex(other) ? concatBytes(node, other) : concatBytes(other, node));
  }
  return bytesToHex(node) === BEP2_ROOT ? { proofs, approval: answer.approval_signature } : null;
}

// Contract call data. The first four bytes are the function: recover(bytes32,uint256,bytes,bytes,bytes,bytes32[]).
export function recoverData({ symbol, amount, publicKey, signature }: Pick<Bep2Signed, 'symbol' | 'amount' | 'publicKey' | 'signature'>, { proofs, approval }: Bep2Approval) {
  const tails = [publicKey, signature, approval].map((x) => { const h = x.slice(2); return word((h.length / 2).toString(16)) + h.padEnd(Math.ceil(h.length / 64) * 64, '0'); });
  tails.push(word(proofs.length.toString(16)) + proofs.map((p) => p.slice(2)).join(''));
  let at = 6 * 32;
  const offsets = tails.map((x) => { const o = word(at.toString(16)); at += x.length / 2; return o; });
  return ('0xbfb5a6a1' + symbolWord(symbol) + word(amount.toString(16)) + offsets.join('') + tails.join('')).toLowerCase();
}
// withdrawUnlockedToken(address,address): pays a finished lock to its recipient. BNB itself is the zero address.
export const withdrawData = (token: string, recipient: string) => ('0xcf419844' + word(token.slice(2)) + word(recipient.slice(2))).toLowerCase();

// Text that looks like recovery words, a private key or a Keystore file. The online page refuses it.
export function looksSecret(text: string) {
  const s = text.trim();
  return /^(0x)?[0-9a-f]{64}$/i.test(s) || /^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(s) || /^6P[1-9A-HJ-NP-Za-km-z]{56}$/.test(s) || /^[xyzXYZ]prv/.test(s) || /"ciphertext"\s*:/i.test(s) || /(?:^|\s)(?:\p{L}[\p{L}\p{M}]*[\s,]+){4}\p{L}/u.test(s);
}
