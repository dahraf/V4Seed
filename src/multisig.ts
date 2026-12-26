// Addresses that need the keys of several people or devices (multisig), from public keys only. Bitcoin and its testnet.
// Reads an output descriptor (BIP380, BIP383, BIP389), the text file Coldcard, BlueWallet and others save, or bare extended keys.
import { HDKey } from '@scure/bip32';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { bytesToHex, concatBytes, hexToBytes } from '@noble/hashes/utils.js';
import { extendedKeys, parseExtendedKey, scriptAddress } from './engine.js';
import { findNetwork } from './networks.js';

export interface Signer { node?: HDKey, pub?: Uint8Array, origin: string, steps: number[], ends: number[][] | null } // ends: the last steps before the index, for receive and change. Null: one fixed key
export interface Multisig { need: number, sorted: boolean, form: string, net: Network, signers: Signer[], bare: boolean, chains: number }
export type MultisigError = 'format' | 'checksum' | 'private' | 'hard' | 'same' | 'need' | 'net';

const NETS = ['BTC Bitcoin', 'BTC Bitcoin Testnet'];
const FORMATS: Record<string, string> = { p2sh: 'legacy', p2wsh: 'script', 'p2wsh-p2sh': 'wrappedScript', 'p2sh-p2wsh': 'wrappedScript' };
const HARD = 0x80000000;

// ---------- checksum of a descriptor, as in BIP380 ----------

const INPUT = '0123456789()[],\'/*abcdefgh@:$%{}IJKLMNOPQRSTUVWXYZ&+-.;<=>?!^_|~ijklmnopqrstuvwxyzABCDEFGH`#"\\ ';
const OUTPUT = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const GENERATOR = [0xf5dee51989n, 0xa9fdca3312n, 0x1bab10e32dn, 0x3706b1677an, 0x644d626ffdn];

export function descriptorSum(text: string): string | null {
  let sum = 1n;
  const add = (n: number) => {
    const top = sum >> 35n;
    sum = ((sum & 0x7ffffffffn) << 5n) ^ BigInt(n);
    GENERATOR.forEach((g, i) => { if ((top >> BigInt(i)) & 1n) sum ^= g; });
  };
  let group: number[] = [];
  for (const c of text) {
    const at = INPUT.indexOf(c);
    if (at < 0) return null;
    add(at & 31);
    group.push(at >> 5);
    if (group.length === 3) { add(group[0] * 9 + group[1] * 3 + group[2]); group = []; }
  }
  if (group.length) add(group.reduce((n, x) => n * 3 + x, 0));
  for (let i = 0; i < 8; i++) add(0);
  sum ^= 1n;
  return Array.from({ length: 8 }, (_, i) => OUTPUT[Number((sum >> BigInt(5 * (7 - i))) & 31n)]).join('');
}

// ---------- reading ----------

class Refused extends Error { constructor(readonly why: MultisigError) { super(why); } }
const refuse = (why: MultisigError): never => { throw new Refused(why); };

const step = (text: string) => { const n = Number(text); return n < HARD ? n : refuse('format'); };
const originOf = (print = '', path = '') => (print ? [print.toLowerCase(), ...path.replace(/^m?\/?/, '').replace(/[hH]/g, "'").split('/').filter(Boolean)].join('/') : '');

// One key: [fingerprint/path]xpub/steps/*  or a public key in hex. A key without steps gets /0/* and /1/*.
function readSigner(text: string, nets: Network[], loose: boolean): { signer: Signer, form: string, nets: Network[] } {
  const [, print, path, key, tail] = text.match(/^(?:\[([0-9a-fA-F]{8})((?:\/\d+['hH]?)*)\])?([0-9A-Za-z]+)(\/.*)?$/) ?? refuse('format');
  const origin = originOf(print, path);
  if (/^0[23][0-9a-fA-F]{64}$/.test(key) && !tail) {
    const pub = hexToBytes(key);
    try { secp256k1.Point.fromBytes(pub); } catch { refuse('format'); }
    return { signer: { pub, origin, steps: [], ends: null }, form: 'legacy', nets };
  }
  if (/^([5KL9c][1-9A-HJ-NP-Za-km-z]{50,51}|[0-9a-fA-F]{64})$/.test(key)) refuse('private');
  const reads = (net: Network) => (net.id === NETS[0]) === /^[xyzYZ]/.test(key) && !!parseExtendedKey(key, net); // every network also reads a plain xpub, which must not pass as one of the testnet
  const fits = nets.filter(reads);
  if (!fits.length) refuse(NETS.some((id) => reads(findNetwork(id)!)) ? 'net' : 'format');
  const { node, form } = parseExtendedKey(key, fits[0])!;
  if (node.privateKey) { node.wipePrivateData(); refuse('private'); }
  if (/\d['hH]|\*['hH]/.test(tail ?? '')) refuse('hard'); // a public key has no hardened children
  const [, fixed, end, a, b] = (tail ?? (loose ? '/**' : '')).match(/^((?:\/\d+)*)(\/\*\*|\/<(\d+);(\d+)>\/\*|\/\*)?$/) ?? refuse('format');
  const steps = fixed.split('/').filter(Boolean).map(step);
  const ends = !end ? null : end === '/**' ? [[0], [1]] : end === '/*' ? [[]] : [[step(a)], [step(b)]];
  return { signer: { node, origin, steps, ends }, form, nets: fits };
}

function build(parts: string[], need: number, form: string | null, { sorted = true, bare = false } = {}): Multisig {
  let nets = NETS.map((id) => findNetwork(id)!);
  const forms = new Set<string>();
  const signers = parts.map((text) => {
    const read = readSigner(text, nets, bare);
    nets = read.nets;
    forms.add(read.form);
    return read.signer;
  });
  const own = forms.size === 1 ? [...forms][0] : ''; // Zpub and Ypub say which kind of address they are for
  const plan = { need, sorted, form: form && !(bare && ['script', 'wrappedScript'].includes(own)) ? form : own, net: nets[0], signers, bare, chains: Math.max(1, ...signers.map((s) => s.ends?.length ?? 0)) };
  // 15 keys fill the 520 bytes P2SH allows; Bitcoin checks at most 20 keys.
  if (signers.length < 2 || signers.length > (plan.form === 'legacy' ? 15 : 20) || !(need >= 1 && need <= signers.length)) refuse('need');
  const keys = signers.map((s) => bytesToHex(s.pub ?? s.node!.publicKey!) + s.steps.join('/') + JSON.stringify(s.ends));
  if (new Set(keys).size < keys.length) refuse('same');
  return plan;
}

function readDescriptor(text: string): Multisig {
  const [, body, sum] = text.replace(/\s+/g, '').match(/^([^#]+)(?:#(.*))?$/) ?? refuse('format');
  if (sum !== undefined && sum !== descriptorSum(body)) refuse('checksum');
  const [, outer, kind, inner, tail] = body.match(/^((?:sh\(|wsh\(|sh\(wsh\())(multi|sortedmulti)\(([^()]+)\)(\)+)$/) ?? refuse('format');
  if (tail.length !== (outer.match(/\(/g) ?? []).length) refuse('format');
  const [need, ...keys] = inner.split(',');
  if (!/^\d{1,2}$/.test(need)) refuse('format');
  return build(keys, Number(need), ({ 'sh(': 'legacy', 'wsh(': 'script' } as Record<string, string>)[outer] ?? 'wrappedScript', { sorted: kind === 'sortedmulti' });
}

// The text file of Coldcard: Policy, Format, Derivation, and a line "fingerprint: xpub" for each key. Its keys are always sorted.
function readFile(text: string): Multisig {
  let need = 0, total = 0, form = 'legacy', path = '';
  const keys: string[] = [];
  for (const line of text.split(/[\r\n]+/).map((x) => x.trim())) {
    if (!line || line.startsWith('#')) continue;
    const [, name, value] = line.match(/^([^:]+):\s*(.*)$/) ?? refuse('format');
    const field = name.trim().toLowerCase();
    if (field === 'policy') { const m = value.match(/^(\d+)\s*(?:of|\/)\s*(\d+)$/i) ?? refuse('format'); need = Number(m[1]); total = Number(m[2]); }
    else if (field === 'format') form = FORMATS[value.toLowerCase()] ?? refuse('format');
    else if (field === 'derivation') path = value;
    else if (/^[0-9a-f]{8}$/.test(field)) keys.push(`[${originOf(field, path)}]${value}/**`);
    else if (field !== 'name') refuse('format');
  }
  if (keys.length !== total) refuse('need');
  return build(keys, need, form);
}

// `need` and `form` count only for bare keys; a descriptor or file says both itself.
export function readMultisig(text: string, need = 2, form = 'script'): Multisig | { error: MultisigError } {
  let source = text.trim();
  try {
    if (source.startsWith('{')) { try { source = String(JSON.parse(source).descriptor ?? ''); } catch { refuse('format'); } }
    if (!source || source.length > 20000) refuse('format');
    if (/^\s*policy\s*:/im.test(source)) return readFile(source);
    if (source.includes('(')) return readDescriptor(source);
    return build(source.split(/[\s,;]+/).filter(Boolean), need, form, { bare: true });
  } catch (e) {
    if (e instanceof Refused) return { error: e.why };
    throw e;
  }
}

// ---------- addresses ----------

const number = (n: number) => (n <= 16 ? Uint8Array.of(0x50 + n) : Uint8Array.of(1, n));
export function multisigScript(need: number, keys: Uint8Array[]): Uint8Array {
  return concatBytes(number(need), ...keys.flatMap((k) => [Uint8Array.of(k.length), k]), number(keys.length), Uint8Array.of(0xae));
}

// Whether the wallet has more than one address on each side.
export const isRanged = (plan: Multisig) => plan.signers.some((s) => s.ends);

// Returns the maker of addresses: (0 receive or 1 change, index) => address. It keeps the parent keys, so a long list goes faster.
export function multisigAddresses(plan: Multisig) {
  const parents = plan.signers.map((s) => (s.node ? (s.ends ?? [[]]).map((end) => [...s.steps, ...end].reduce((node, n) => node.deriveChild(n), s.node!)) : []));
  return (chain: number, index: number): string => {
    const keys = plan.signers.map((s, i) => {
      if (s.pub) return s.pub;
      const parent = parents[i][chain] ?? parents[i][0];
      return (s.ends ? parent.deriveChild(index) : parent).publicKey!;
    });
    if (plan.sorted) keys.sort((a, b) => (bytesToHex(a) < bytesToHex(b) ? -1 : 1));
    return scriptAddress(plan.net, plan.form, multisigScript(plan.need, keys));
  };
}

// The whole wallet in one line, with its checksum. It holds no secret, but without it the words of the signers may not be enough.
export function multisigDescriptor(plan: Multisig): string {
  const keys = plan.signers.map((s) => {
    const key = s.pub ? bytesToHex(s.pub) : extendedKeys(s.node!, plan.net, 'legacy').xpub;
    const end = !s.ends ? '' : s.ends.length > 1 ? `/<${s.ends[0][0]};${s.ends[1][0]}>/*` : '/*';
    return `${s.origin ? `[${s.origin}]` : ''}${key}${s.steps.map((n) => `/${n}`).join('')}${end}`;
  });
  const multi = `${plan.sorted ? 'sortedmulti' : 'multi'}(${plan.need},${keys.join(',')})`;
  const body = { legacy: `sh(${multi})`, script: `wsh(${multi})` }[plan.form] ?? `sh(wsh(${multi}))`;
  return `${body}#${descriptorSum(body)}`;
}

// BIP129's published wallet of two signers: public keys only. NEVER fund it.
export const SAMPLE_MULTISIG = Object.freeze({
  text: "wsh(sortedmulti(2,[1cf0bf7e/48'/0'/0'/2']xpub6FL8FhxNNUVnG64YurPd16AfGyvFLhh7S2uSsDqR3Qfcm6o9jtcMYwh6DvmcBF9qozxNQmTCVvWtxLpKTnhVLN3Pgnu2D3pAoXYFgVyd8Yz/**,[4fc1dd4a/48'/0'/0'/2']xpub6EebMbEps7ZcV3FYEnddRsvrFWDrt2tiPmCeM7pPXQEmphvq9ZfJ1LWFUDjf3vxCeBuPrfyGrMazWUsYsetrnHatQZVLJH7LsgCjtMqdzgj/**))",
  address: 'bc1qrgc6p3kylfztu06ysl752gwwuekhvtfh9vr7zg43jvu60mutamcsv948ej',
});
