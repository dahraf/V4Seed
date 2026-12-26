// Looking up addresses online: which service knows an address, what to ask it and how to read the answer.
// Pure functions. Only src/check-page.js uses the network, and nothing here is part of v4seed.html.
import { base58 } from '@scure/base';
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { recognize } from './search.js';
import { looksSecret } from './bep2.js';

export const MAX_ADDRESSES = 20;

// Public services that need no account. Token contracts: [symbol, contract, decimals], each compared with symbol() and decimals() on its chain.
const rpc = (name, logo, url, coin, tokens) => ({ name, logo, url, coin, tokens, kind: 'evm' });
export const SERVICES = [
  { name: 'Bitcoin', logo: 'BTC Bitcoin', url: 'https://mempool.space', coin: 'BTC', kind: 'btc' },
  rpc('Ethereum', 'ETH Ethereum', 'https://ethereum-rpc.publicnode.com', 'ETH', [['USDT', '0xdAC17F958D2ee523a2206206994597C13D831ec7', 6], ['USDC', '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 6]]),
  rpc('BNB Smart Chain', 'BSC Binance Smart Chain', 'https://bsc-rpc.publicnode.com', 'BNB', [['USDT', '0x55d398326f99059fF775485246999027B3197955', 18], ['USDC', '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', 18]]),
  rpc('Arbitrum One', '', 'https://arbitrum-one-rpc.publicnode.com', 'ETH', [['USDT', '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', 6], ['USDC', '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', 6]]),
  rpc('Polygon', '', 'https://polygon-bor-rpc.publicnode.com', 'POL', [['USDT', '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', 6], ['USDC', '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', 6], ['USDC.e', '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', 6]]),
  rpc('Base', '', 'https://base-rpc.publicnode.com', 'ETH', [['USDC', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6], ['USDT', '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2', 6]]),
  // Tron answers the same questions as Ethereum, but cannot count what was sent. The contract is TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t.
  { ...rpc('Tron', 'TRX Tron', 'https://tron-evm-rpc.publicnode.com', 'TRX', [['USDT', '0xa614f803B6FD780986A42c78Ec9c7f77e6DeD13C', 6]]), kind: 'tron' },
  { ...rpc('Solana', 'SOL Solana', 'https://solana-rpc.publicnode.com', 'SOL', [['USDT', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 6], ['USDC', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 6]]), kind: 'sol' },
];
const KINDS = Object.entries({ btc: 'BTC Bitcoin', evm: 'ETH Ethereum', tron: 'TRX Tron', sol: 'SOL Solana' });
export const HOSTS = [...new Set(SERVICES.map((s) => s.url))];

// A Solana private key: 64 bytes in base58, or a list of their numbers as Solana's own command writes it.
const solanaKey = (text) => /(?:^|\s)[1-9A-HJ-NP-Za-km-z]{85,90}(?:\s|$)/.test(text) || /(?:\d{1,3}\s*,\s*){31}\d/.test(text);

// The account that holds one kind of token for a Solana address: the first hash, counted down from 255, that is no point on the curve.
const [TOKENS, HOLDERS] = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'].map((x) => base58.decode(x));
const onCurve = (raw) => { try { ed25519.Point.fromBytes(raw); return true; } catch { return false; } };
export function tokenAccount(owner, token) {
  for (let n = 255; n >= 0; n--) {
    const raw = sha256(Uint8Array.from([...base58.decode(owner), ...TOKENS, ...base58.decode(token), n, ...HOLDERS, ...utf8ToBytes('ProgramDerivedAddress')]));
    if (!onCurve(raw)) return base58.encode(raw);
  }
  throw new Error('no token account');
}

// The addresses in a text, one per line: { secret } if any of it looks like words or a key, else { list, many }.
// Each item: { address, services, networks }. No services: a valid address of networks this page cannot ask about. No networks: not an address.
export function readAddresses(text) {
  const lines = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  if (looksSecret(text) || solanaKey(text) || text.split('\n').some(looksSecret) || lines.some(looksSecret)) return { secret: true };
  const list = lines.slice(0, MAX_ADDRESSES).map((line) => {
    const found = recognize(line);
    const [kind, mine] = KINDS.map(([k, id]) => /** @type {const} */ ([k, found.find((x) => x.net.id === id)])).find(([, x]) => x) ?? [];
    return { address: mine?.address ?? line, services: SERVICES.filter((s) => s.kind === kind), networks: [...new Set(found.map((x) => x.net.name))] };
  });
  return { list, many: lines.length > MAX_ADDRESSES };
}

// What to send for one address: { url, body }. A body means POST.
export function question(service, address) {
  if (service.kind === 'btc') return { url: `${service.url}/api/address/${encodeURIComponent(address)}` };
  const send = (calls) => ({ url: service.url, body: calls.map(([method, params], id) => ({ jsonrpc: '2.0', id, method, params })) });
  if (service.kind === 'sol') return send([['getBalance', [address]], ['getSignaturesForAddress', [address, { limit: 1 }]], ['getMultipleAccounts', [service.tokens.map(([, token]) => tokenAccount(address, token)), { encoding: 'jsonParsed' }]]]);
  // A Tron address is the same 20 bytes as on Ethereum, after one byte 0x41 and with a checksum.
  const at = service.kind === 'tron' ? '0x' + bytesToHex(base58.decode(address).slice(1, 21)) : address;
  const calls = [['eth_getBalance', [at, 'latest']], ...service.tokens.map(([, to]) => ['eth_call', [{ to, data: '0x70a08231' + at.slice(2).toLowerCase().padStart(64, '0') }, 'latest']])];
  return send(service.kind === 'tron' ? calls : [...calls, ['eth_getTransactionCount', [at, 'latest']]]);
}

const count = (n) => { if (!Number.isSafeInteger(n) || n < 0) throw new Error('answer'); return BigInt(n); };
const quantity = (x) => { if (!/^0x[0-9a-f]{1,64}$/i.test(x?.result ?? '')) throw new Error('answer'); return BigInt(x.result); };

// { amounts: [{ symbol, amount }], sent, used }. `sent`: number of transactions, on Bitcoin all of them, elsewhere only outgoing ones, undefined where the service does not say.
// Throws if anything is missing, so that a broken answer never looks like an empty address.
export function readAnswer(service, answer) {
  if (service.kind === 'btc') {
    const [a, b] = [answer?.chain_stats, answer?.mempool_stats];
    const amount = count(a?.funded_txo_sum) - count(a?.spent_txo_sum) + count(b?.funded_txo_sum) - count(b?.spent_txo_sum);
    if (amount < 0n) throw new Error('answer');
    const sent = count(a.tx_count) + count(b.tx_count);
    return { amounts: [{ symbol: service.coin, amount: units(amount, 8) }].filter(() => amount), sent, used: sent > 0n };
  }
  if (!Array.isArray(answer)) throw new Error('answer');
  const reply = (id) => answer.find((x) => x?.id === id);
  const list = (held, sent, used) => {
    const amounts = held.filter(([, n]) => n).map(([symbol, n, digits]) => ({ symbol, amount: units(n, digits) }));
    return { amounts, sent, used: used || amounts.length > 0 };
  };
  if (service.kind === 'sol') {
    const [past, accounts] = [reply(1)?.result, reply(2)?.result?.value];
    if (!Array.isArray(past) || accounts?.length !== service.tokens.length) throw new Error('answer');
    // No account for a token means that there is none of it. Anything else must name that token and its amount.
    const held = accounts.map((x, i) => {
      const [symbol, token, digits] = service.tokens[i];
      if (x === null) return [symbol, 0n, digits];
      const info = x?.data?.parsed?.info;
      if (info?.mint !== token || !/^\d{1,20}$/.test(info.tokenAmount?.amount ?? '')) throw new Error('answer');
      return [symbol, BigInt(info.tokenAmount.amount), digits];
    });
    return list([[service.coin, count(reply(0)?.result?.value), 9], ...held], undefined, past.length > 0);
  }
  const at = (id) => quantity(reply(id));
  const held = [[service.coin, at(0), service.kind === 'tron' ? 6 : 18], ...service.tokens.map(([symbol, , digits], i) => [symbol, at(i + 1), digits])];
  const sent = service.kind === 'tron' ? undefined : at(service.tokens.length + 1);
  return list(held, sent, !!sent);
}

// 1500000n with 6 decimals is "1.5". Nothing is rounded.
export function units(n, digits) {
  const s = n.toString().padStart(digits + 1, '0');
  return `${s.slice(0, -digits)}.${s.slice(-digits)}`.replace(/\.?0+$/, '');
}
