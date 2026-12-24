// Looking up addresses online: which service knows an address, what to ask it and how to read the answer.
// Pure functions. Only src/check-page.js uses the network, and nothing here is part of v4seed.html.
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
];
export const HOSTS = [...new Set(SERVICES.map((s) => s.url))];

// The addresses in a text, one per line: { secret } if any of it looks like words or a key, else { list, many }.
// Each item: { address, services, networks }. No services: a valid address of networks this page cannot ask about. No networks: not an address.
export function readAddresses(text) {
  const lines = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  if (looksSecret(text) || text.split('\n').some(looksSecret) || lines.some(looksSecret)) return { secret: true };
  const list = lines.slice(0, MAX_ADDRESSES).map((line) => {
    const found = recognize(line);
    const btc = found.find((x) => x.net.id === 'BTC Bitcoin');
    const evm = found.find((x) => x.net.id === 'ETH Ethereum');
    const kind = btc ? 'btc' : evm ? 'evm' : '';
    return { address: (btc ?? evm)?.address ?? line, services: SERVICES.filter((s) => s.kind === kind), networks: [...new Set(found.map((x) => x.net.name))] };
  });
  return { list, many: lines.length > MAX_ADDRESSES };
}

// What to send for one address: { url, body }. A body means POST.
export function question(service, address) {
  if (service.kind === 'btc') return { url: `${service.url}/api/address/${encodeURIComponent(address)}` };
  const owner = address.slice(2).toLowerCase().padStart(64, '0');
  const calls = [['eth_getBalance', [address, 'latest']], ['eth_getTransactionCount', [address, 'latest']], ...service.tokens.map(([, to]) => ['eth_call', [{ to, data: '0x70a08231' + owner }, 'latest']])];
  return { url: service.url, body: calls.map(([method, params], id) => ({ jsonrpc: '2.0', id, method, params })) };
}

const count = (n) => { if (!Number.isSafeInteger(n) || n < 0) throw new Error('answer'); return BigInt(n); };
const quantity = (x) => { if (!/^0x[0-9a-f]{1,64}$/i.test(x?.result ?? '')) throw new Error('answer'); return BigInt(x.result); };

// { amounts: [{ symbol, amount }], sent, used }. `sent`: number of transactions, on Bitcoin all of them, elsewhere only outgoing ones.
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
  const at = (id) => quantity(answer.find((x) => x?.id === id));
  const amounts = [[service.coin, at(0), 18], ...service.tokens.map(([symbol, , digits], i) => [symbol, at(i + 2), digits])].filter(([, n]) => n);
  const sent = at(1);
  return { amounts: amounts.map(([symbol, n, digits]) => ({ symbol, amount: units(n, digits) })), sent, used: sent > 0n || amounts.length > 0 };
}

// 1500000n with 6 decimals is "1.5". Nothing is rounded.
export function units(n, digits) {
  const s = n.toString().padStart(digits + 1, '0');
  return `${s.slice(0, -digits)}.${s.slice(-digits)}`.replace(/\.?0+$/, '');
}
