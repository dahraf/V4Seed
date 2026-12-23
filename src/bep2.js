// The owner's signature for moving BEP2 or BEP8 tokens to BNB Smart Chain after Beacon Chain stopped (BEP-299).
// Written from BEP-299 and from _tmSignatureHash in bsc-genesis-contract/contracts/TokenRecoverPortal.sol.
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export const BEP2_CHAIN = 'Binance-Chain-Tigris';

// "1.5" becomes 150000000n: Beacon Chain amounts have eight decimals. Null if it is not such a number.
export function readBep2Amount(text) {
  const s = text.trim().replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15).replace('٫', '.');
  const m = /^(\d{1,12})(?:\.(\d{1,8}))?$/.exec(s);
  const n = m && BigInt(m[1] + (m[2] ?? '').padEnd(8, '0'));
  return n || null;
}
// BNB, or a name with its suffix such as TWT-8C2 or XYZ-12AM.
export const readBep2Symbol = (text) => (/^(BNB|[A-Z0-9]{2,10}(\.B)?-[A-Z0-9]{3}M?)$/.test(text.trim().toUpperCase()) ? text.trim().toUpperCase() : null);

export function bep2Message(symbol, amount, recipient, chain = BEP2_CHAIN) {
  const name = bytesToHex(utf8ToBytes(symbol)).padEnd(64, '0');
  return `{"account_number":"0","chain_id":"${chain}","data":null,"memo":"","msgs":[{"amount":"${amount.toString(16).padStart(64, '0')}","recipient":"${recipient.toLowerCase()}","token_symbol":"${name}"}],"sequence":"0","source":"0"}`;
}

export const checkBep2 = (message, signature, publicKey) =>
  secp256k1.verify(hexToBytes(signature.slice(2)), sha256(utf8ToBytes(message)), hexToBytes(publicKey.slice(2)), { prehash: false });

export function signBep2(priv, symbol, amount, recipient) {
  const message = bep2Message(symbol, amount, recipient);
  const signature = '0x' + bytesToHex(secp256k1.sign(sha256(utf8ToBytes(message)), priv, { prehash: false }));
  const publicKey = '0x' + bytesToHex(secp256k1.getPublicKey(priv, true));
  if (!checkBep2(message, signature, publicKey)) throw new Error('signature');
  return { message, signature, publicKey };
}
