// Following money online: what to ask about the past of an address, how to read it, and which public lists name an address.
// Pure functions: `get` comes from src/check-page.js, the only file that uses the network. Nothing here is part of v4seed.html.
import { base58, createBase58check } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { SERVICES, tokenAccount } from './check.js';

export const ETHERSCAN = 'https://api.etherscan.io';
export const GOPLUS = 'https://api.gopluslabs.io';
const TRON_PAST = 'https://api.trongrid.io'; // the only service here that lists the past of a Tron address without an account
// The owner's own relay on Cloudflare (relay/worker.js): it holds the keys of Etherscan and Public AML, which must not stand in a public page.
export const RELAY = 'https://v4seed-relay.emarekaw.workers.dev';
export const TRACE_HOSTS = [TRON_PAST, ETHERSCAN, GOPLUS, RELAY];

// The networks whose past Etherscan gives with a free key: [number, name, main coin, explorer]. From its own list (api.etherscan.io/v2/chainlist),
// the coins from viem 2.40.0, both read on 26 December 2026. BNB, Base, OP and Avalanche need a paid plan there, see OTHERS. Stable is left out: its coin is in no source.
export const CHAINS = /** @type {[number, string, string, string][]} */ ([
  [1, 'Ethereum', 'ETH', 'https://etherscan.io'], [137, 'Polygon', 'POL', 'https://polygonscan.com'], [42161, 'Arbitrum One', 'ETH', 'https://arbiscan.io'],
  [2741, 'Abstract', 'ETH', 'https://abscan.org'], [80094, 'Berachain', 'BERA', 'https://berascan.com'], [199, 'BitTorrent Chain', 'BTT', 'https://bttcscan.com'],
  [42220, 'Celo', 'CELO', 'https://celoscan.io'], [252, 'Fraxtal', 'FRAX', 'https://fraxscan.com'], [747474, 'Katana', 'ETH', 'https://katanascan.com'],
  [59144, 'Linea', 'ETH', 'https://lineascan.build'], [5000, 'Mantle', 'MNT', 'https://mantlescan.xyz'], [4326, 'MegaETH', 'ETH', 'https://mega.etherscan.io'],
  [4352, 'Memecore', 'M', 'https://memecorescan.io'], [143, 'Monad', 'MON', 'https://monadscan.com'], [9745, 'Plasma', 'XPL', 'https://plasmascan.to'],
  [1329, 'Sei', 'SEI', 'https://seiscan.io'], [146, 'Sonic', 'S', 'https://sonicscan.org'], [167000, 'Taiko', 'ETH', 'https://taikoscan.io'],
  [130, 'Unichain', 'ETH', 'https://uniscan.xyz'], [480, 'World', 'ETH', 'https://worldscan.org'], [50, 'XDC', 'XDC', 'https://xdcscan.com'],
]);
// Those come from Alchemy, only through the relay. Tokens that check.js does not have: USDC from Circle's list, the two USDT of OP from Kraken's notice
// about the old one, USDT of Avalanche by its symbol on the chain, all read on 26 December 2026.
export const OTHERS = /** @type {[number, string, string, string, [string, string, number][]?][]} */ ([
  [56, 'BNB Smart Chain', 'BNB', 'https://bscscan.com'], [8453, 'Base', 'ETH', 'https://basescan.org'],
  [10, 'OP Mainnet', 'ETH', 'https://optimistic.etherscan.io', [['USDC', '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', 6], ['USDT0', '0x01bFF41798a0BcF287b996046Ca68b395DbC1071', 6], ['USDT', '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58', 6]]],
  [43114, 'Avalanche', 'AVAX', 'https://snowtrace.io', [['USDT', '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7', 6], ['USDC', '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', 6]]],
]);
const named = (name) => SERVICES.find((s) => s.name === name);
const TRON = named('Tron'), SOLANA = named('Solana'), MAIN = named('Ethereum');
const USDT_TRON = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

// A way to follow money: { id, name, kind, chain?, url?, assets: [{ symbol, digits, token? }], tx }. `token`: its contract, none for the main coin.
const plain = (service, tx) => ({ id: service.kind, name: service.name, kind: service.kind, url: service.url, assets: [{ symbol: service.coin, digits: 8 }], tx });
export const WAYS = [
  plain(named('Bitcoin'), 'https://mempool.space/tx/'),
  plain(named('Litecoin'), 'https://litecoinspace.org/tx/'),
  { id: 'tron', name: 'Tron', kind: 'tron', assets: [{ symbol: 'USDT', digits: 6, token: USDT_TRON }, { symbol: 'TRX', digits: 6 }], tx: 'https://tronscan.org/#/transaction/' },
  { id: 'sol', name: 'Solana', kind: 'sol', url: SOLANA.url, assets: [...SOLANA.tokens.map(([symbol, token, digits]) => ({ symbol, digits, token })), { symbol: 'SOL', digits: 9 }], tx: 'https://solscan.io/tx/' },
  ...[...CHAINS.slice(0, 1), ...OTHERS, ...CHAINS.slice(1)].map(([chain, name, coin, site, tokens]) => ({ id: `evm${chain}`, name, kind: 'evm', chain, relayOnly: OTHERS.some((x) => x[0] === chain), assets: [{ symbol: coin, digits: 18 }, ...(tokens ?? named(name)?.tokens ?? []).filter(([symbol]) => /^USD[TC]/.test(symbol)).map(([symbol, token, digits]) => ({ symbol, digits, token }))], tx: `${site}/tx/` })),
];
export const waysOf = (kind) => WAYS.filter((w) => w.kind === kind);

// A key of Etherscan: 34 letters and digits. A private key never has this form, so one pasted by mistake is refused and sent nowhere.
// Pages that open only when they are pressed.
export const LINKS = { goplus: 'https://gopluslabs.io', etherscan: 'https://etherscan.io', apiKey: 'https://etherscan.io/myapikey' };
// The networks that Public AML knows. It does not let other pages read its answers (tried on 26 December 2026), so those come through the relay.
const AML = { btc: 'bitcoin', tron: 'tron', sol: 'solana', evm: 'ethereum' };
export const amlChain = (way) => (way.name === 'BNB Smart Chain' ? 'bsc' : AML[way.kind]); // undefined: a network it does not know
export const isApiKey = (text) => /^[A-Za-z0-9]{34}$/.test(text);

const wrong = () => { throw new Error('answer'); };
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? BigInt(n) : wrong());
const digits = (x) => (/^\d{1,78}$/.test(x ?? '') ? BigInt(x) : wrong());
const id64 = (x) => (/^(0x)?[0-9a-f]{64}$/i.test(x ?? '') ? x : wrong());
const tronText = (hex) => (/^41[0-9a-f]{40}$/i.test(hex ?? '') ? createBase58check(sha256).encode(hexToBytes(hex)) : wrong());
const sum = (list) => list.reduce((a, b) => a + b, 0n);
const abs = (n) => (n < 0n ? -n : n);
const e = encodeURIComponent;

// Splits an amount among addresses by their part in it. Nothing gets lost: the largest takes what rounding leaves.
function split(amount, parts) {
  const all = sum(parts.map(([, n]) => n));
  if (!all) return [];
  const list = parts.map(([a, n]) => /** @type {[string, bigint]} */ (/** @type {unknown} */ ([a, amount * n / all]))).sort((a, b) => (a[1] < b[1] ? 1 : -1));
  list[0][1] += amount - sum(list.map(([, n]) => n));
  return list.filter(([, n]) => n);
}
const add = (map, key, n) => map.set(key, (map.get(key) ?? 0n) + n);

// One entry of the past: { id, time, came, amount, others: [[address, part]] }. `time` in milliseconds, undefined while not confirmed.
// Bitcoin and Litecoin: many addresses can pay together, so each gets the part it paid.
function readCoins(address, x) {
  if (!Array.isArray(x?.vin) || !Array.isArray(x.vout)) wrong();
  const paid = new Map(), got = new Map();
  for (const o of x.vin.map((v) => v?.prevout).filter(Boolean)) if (typeof o.scriptpubkey_address === 'string') add(paid, o.scriptpubkey_address, count(o.value)); // new coins of a miner come from nowhere
  for (const o of x.vout) if (typeof o?.scriptpubkey_address === 'string') add(got, o.scriptpubkey_address, count(o.value));
  const change = (got.get(address) ?? 0n) - (paid.get(address) ?? 0n);
  // What returns to a paying address is change and no payment.
  const others = change > 0n ? [...paid].filter(([a]) => a !== address) : [...got].filter(([a]) => !paid.has(a));
  return { id: id64(x.txid), time: x.status?.confirmed ? Number(count(x.status.block_time)) * 1000 : undefined, came: change > 0n, amount: abs(change), others: split(abs(change), others) };
}
const between = (address, id, time, from, to, amount) => {
  if (typeof from !== 'string' || typeof to !== 'string') wrong();
  return { id: id64(id), time, came: to === address, amount, others: from === to ? [] : [/** @type {[string, bigint]} */ ([to === address ? from : to, amount])] };
};
// Solana: how much more or less of a coin every owner has after a transaction.
function movedOn(asset, x) {
  const moved = new Map();
  if (asset.token) {
    for (const [list, sign] of [[x.meta.preTokenBalances, -1n], [x.meta.postTokenBalances, 1n]]) for (const b of list ?? []) if (b.mint === asset.token && b.owner) add(moved, b.owner, sign * digits(b.uiTokenAmount?.amount));
  } else {
    x.transaction.message.accountKeys.forEach((k, i) => add(moved, k.pubkey, count(x.meta.postBalances?.[i]) - count(x.meta.preBalances?.[i]) + (i ? 0n : count(x.meta.fee)))); // the first one pays the fee
  }
  return moved;
}
// Solana: what every owner had before and after. Those who moved the other way are the other side.
function readSolana(address, asset, id, x) {
  if (x === null) return null; // too old for this service
  if (!x?.meta || !Array.isArray(x.transaction?.message?.accountKeys)) wrong();
  if (x.meta.err) return null;
  const moved = movedOn(asset, x);
  const change = moved.get(address) ?? 0n;
  if (!change) return null;
  const others = [...moved].filter(([a, n]) => a !== address && (n > 0n) === (change < 0n) && n).map(([a, n]) => /** @type {[string, bigint]} */ ([a, abs(n)]));
  return { id, time: x.blockTime ? x.blockTime * 1000 : undefined, came: change > 0n, amount: abs(change), others: split(abs(change), others) };
}

// The next part of the past, newest first: { moves, next }. `next` is given back as `from` for older ones, undefined at the end.
// `get(url, body?)` answers with JSON or throws. `key`: the visitor's own key, for Etherscan only; without one the relay is asked. Throws 'key' if it is refused, 'answer' if an answer is broken.
export async function readPast(get, way, asset, address, { from = undefined, key = '' } = {}) {
  let list = [], next;
  if (way.kind === 'btc' || way.kind === 'ltc') {
    const got = await get(`${way.url}/api/address/${e(address)}/txs${from ? `/chain/${e(from)}` : ''}`);
    if (!Array.isArray(got)) wrong();
    list = got.map((x) => readCoins(address, x));
    const sure = got.filter((x) => x.status?.confirmed);
    if (sure.length >= 25) next = sure.at(-1).txid; // it gives 25 confirmed ones at a time
  } else if (way.kind === 'tron') {
    const got = await get(`${TRON_PAST}/v1/accounts/${e(address)}/transactions${asset.token ? `/trc20?contract_address=${asset.token}&` : '?'}limit=100${from ? `&fingerprint=${e(from)}` : ''}`);
    if (!Array.isArray(got?.data)) wrong();
    list = asset.token
      ? got.data.filter((x) => x?.type === 'Transfer' && x.token_info?.address === asset.token).map((x) => between(address, x.transaction_id, Number(count(x.block_timestamp)), x.from, x.to, digits(x.value)))
      : got.data.filter((x) => x?.raw_data?.contract?.[0]?.type === 'TransferContract' && x.ret?.[0]?.contractRet === 'SUCCESS').map((x) => {
        const v = x.raw_data.contract[0].parameter?.value;
        return between(address, x.txID, Number(count(x.block_timestamp)), tronText(v?.owner_address), tronText(v?.to_address), count(v?.amount));
      });
    next = got.meta?.fingerprint;
  } else if (way.kind === 'sol') {
    // Tokens lie in an account of their own, and a payment may name only that one.
    const signs = await get(way.url, { jsonrpc: '2.0', id: 1, method: 'getSignaturesForAddress', params: [asset.token ? tokenAccount(address, asset.token) : address, { limit: 20, ...(from ? { before: from } : {}) }] });
    if (!Array.isArray(signs?.result)) wrong();
    const ids = signs.result.map((x) => x.signature);
    // PublicNode takes one transaction per question, so four at a time.
    for (let i = 0; i < ids.length; i += 4) {
      list.push(...await Promise.all(ids.slice(i, i + 4).map(async (id) => {
        const x = await get(way.url, { jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [id, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }] });
        return x && 'result' in x ? readSolana(address, asset, id, x.result) : wrong();
      })));
    }
    if (ids.length === 20) next = ids.at(-1);
  } else {
    const own = key && !way.relayOnly, page = from ?? 1;
    const got = await (own ? get(`${ETHERSCAN}/v2/api?chainid=${way.chain}&module=account&action=${asset.token ? `tokentx&contractaddress=${asset.token}` : 'txlist'}&address=${e(address)}&page=${page}&offset=100&sort=desc&apikey=${e(key)}`) : get(`${RELAY}/past`, { chain: way.chain, address, ...(way.relayOnly ? (from ? { more: from } : {}) : { page }), ...(asset.token ? { token: asset.token } : {}) }));
    if (!Array.isArray(got?.result)) { if (/api key/i.test(String(got?.result))) throw new Error('key'); wrong(); }
    const me = address.toLowerCase();
    list = got.result.filter((x) => (asset.token ? x.contractAddress?.toLowerCase() === asset.token.toLowerCase() : x.isError === '0' && x.to)).map((x) => between(me, x.hash, Number(digits(x.timeStamp)) * 1000, x.from?.toLowerCase(), x.to?.toLowerCase(), digits(x.value)));
    if (way.relayOnly) { list.sort((a, b) => b.time - a.time); next = got.more; } else if (got.result.length === 100 && page < 100) next = page + 1;
  }
  return { moves: list.filter((x) => x?.amount), next }; // transfers of nothing are bait
}

// Both sides of an address, the largest first: { came, went }, each [{ address, amount, count }].
export function sides(moves) {
  const side = (came) => {
    const all = new Map();
    for (const m of moves) if (m.came === came) for (const [address, amount] of m.others) {
      const x = all.get(address) ?? { address, amount: 0n, count: 0 };
      x.amount += amount;
      x.count++;
      all.set(address, x);
    }
    return [...all.values()].sort((a, b) => (a.amount < b.amount ? 1 : a.amount > b.amount ? -1 : 0));
  };
  return { came: side(true), went: side(false) };
}

// ---------- one transaction ----------
// Its number alone looks just like a private key, so the page takes only the link of an explorer.
const HASH = '([0-9a-f]{64})', HASH_0X = '(0x[0-9a-f]{64})', LANG = '(?:[a-z]{2}(?:-[A-Z]{2})?/)?';
const PLACES = /** @type {[string, string][]} */ ([
  ['btc', `mempool\\.space/${LANG}tx/${HASH}`], ['btc', `blockstream\\.info/${LANG}tx/${HASH}`], ['btc', `blockchair\\.com/bitcoin/transaction/${HASH}`], ['btc', `(?:www\\.)?blockchain\\.com/${LANG}(?:explorer/transactions/)?btc/(?:tx/)?${HASH}`],
  ['ltc', `litecoinspace\\.org/${LANG}tx/${HASH}`], ['ltc', `blockchair\\.com/litecoin/transaction/${HASH}`],
  ['tron', `tronscan\\.(?:org|io)/(?:\\?[^#]*)?#/transaction/${HASH}`],
  ['sol', `(?:solscan\\.io|explorer\\.solana\\.com)/tx/([1-9A-HJ-NP-Za-km-z]{85,90})`],
  ['evm1', `(?:www\\.)?etherscan\\.io/tx/${HASH_0X}`], ['evm137', `polygonscan\\.com/tx/${HASH_0X}`], ['evm42161', `arbiscan\\.io/tx/${HASH_0X}`], ['evm56', `bscscan\\.com/tx/${HASH_0X}`], ['evm8453', `basescan\\.org/tx/${HASH_0X}`],
]);
// { way, id } if the text is the link of a transaction that this page can read, else undefined.
export function readLink(text) {
  for (const [name, place] of PLACES) {
    const id = text.trim().match(new RegExp(`^(?:https://)?${place}(?:[/?#][^\\s]*)?$`, 'i'))?.[1];
    if (id) return { way: WAYS.find((w) => w.id === name), id: name === 'sol' ? id : id.toLowerCase() };
  }
}
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const evmText = (word) => (/^0x0{24}[0-9a-f]{40}$/i.test(word ?? '') ? `0x${word.slice(26).toLowerCase()}` : wrong());
const word = (x) => (/^0x[0-9a-f]{1,64}$/i.test(x ?? '') ? BigInt(x) : wrong());
// Who paid and who received in one transaction: { asset, time, came, went }, the sides as in sides(). Throws 'none' if it is unknown, failed or moved no coin that this page knows.
export async function readTx(get, way, id) {
  const none = () => { throw new Error('none'); };
  let asset = way.assets[0], time, paid = [], got = []; // [address, amount, …]
  const both = (list) => { paid = list.map((x) => [x[0], x[2]]); got = list.map((x) => [x[1], x[2]]); };
  if (way.kind === 'btc' || way.kind === 'ltc') {
    const x = await get(`${way.url}/api/tx/${e(id)}`);
    if (!Array.isArray(x?.vin) || !Array.isArray(x.vout)) wrong();
    const put = (o) => (typeof o?.scriptpubkey_address === 'string' ? [[o.scriptpubkey_address, count(o.value)]] : []);
    const from = x.vin.flatMap((v) => put(v?.prevout)), payers = new Set(from.map(([a]) => a));
    got = x.vout.flatMap(put).filter(([a]) => !payers.has(a)); // the rest is change
    const sums = new Map();
    for (const [a, n] of from) add(sums, a, n);
    paid = split(sum(got.map(([, n]) => n)), [...sums]);
    time = x.status?.confirmed ? Number(count(x.status.block_time)) * 1000 : undefined;
  } else if (way.kind === 'tron') {
    const x = await get(`${TRON_PAST}/wallet/gettransactionbyid`, { value: id }), c = x?.raw_data?.contract?.[0];
    if (!c || x.ret?.[0]?.contractRet !== 'SUCCESS') none();
    time = x.raw_data.timestamp ? Number(count(x.raw_data.timestamp)) : undefined;
    if (c.type === 'TransferContract') {
      const v = c.parameter?.value;
      asset = way.assets.find((a) => !a.token);
      both([[tronText(v?.owner_address), tronText(v?.to_address), count(v?.amount)]]);
    } else {
      const events = (await get(`${TRON_PAST}/v1/transactions/${e(id)}/events`))?.data;
      if (!Array.isArray(events)) wrong();
      const hex = (a) => (/^0x[0-9a-f]{40}$/i.test(a ?? '') ? tronText(`41${a.slice(2)}`) : wrong());
      both(events.filter((v) => v?.event_name === 'Transfer' && v.contract_address === asset.token).map((v) => [hex(v.result?.from), hex(v.result?.to), digits(v.result?.value)]));
    }
  } else if (way.kind === 'sol') {
    const x = (await get(way.url, { jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [id, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }] }))?.result;
    if (x === undefined) wrong();
    if (!x || x.meta?.err) none();
    if (!x.meta || !Array.isArray(x.transaction?.message?.accountKeys)) wrong();
    time = x.blockTime ? x.blockTime * 1000 : undefined;
    for (const a of way.assets) {
      const moved = [...movedOn(a, x)];
      asset = a;
      got = moved.filter(([, n]) => n > 0n);
      paid = moved.filter(([, n]) => n < 0n).map(([who, n]) => [who, abs(n)]);
      if (got.length && paid.length) break;
    }
  } else {
    const answers = await get(named(way.name).url, ['eth_getTransactionByHash', 'eth_getTransactionReceipt'].map((method, n) => ({ jsonrpc: '2.0', id: n, method, params: [id] })));
    if (!Array.isArray(answers)) wrong();
    const [x, receipt] = [0, 1].map((n) => { const a = answers.find((y) => y?.id === n); return a && 'result' in a ? a.result : wrong(); });
    if (!x || receipt?.status === '0x0') none();
    const logs = (receipt?.logs ?? []).filter((l) => l?.topics?.[0] === TRANSFER && l.topics.length === 3);
    const token = way.assets.find((a) => a.token && logs.some((l) => l.address?.toLowerCase() === a.token.toLowerCase()));
    if (word(x.value)) both([[x.from.toLowerCase(), x.to?.toLowerCase() ?? none(), word(x.value)]]);
    else if (token) {
      asset = token;
      both(logs.filter((l) => l.address.toLowerCase() === token.token.toLowerCase()).map((l) => [evmText(l.topics[1]), evmText(l.topics[2]), word(l.data)]));
    }
  }
  const side = (list) => sides([{ came: true, others: list.filter(([, n]) => n) }]).came;
  if (!side(got).length) none();
  return { asset, time, came: side(paid), went: side(got) };
}

// ---------- public lists that name an address ----------
// Asked at PublicNode, from the contracts themselves: did the issuer freeze it, is it in the sanctions contract of Chainalysis?
const ORACLE = '0x40C57923924B5c5c5455c48D93317139ADDaC8fb';
const call = (to, method, raw) => ['eth_call', [{ to, data: method + raw.padStart(64, '0') }, 'latest']];
const FROZEN = { evm: { url: MAIN.url, calls: [['usdt', MAIN.tokens[0][1], '0xe47d6060'], ['usdc', MAIN.tokens[1][1], '0xfe575a87'], ['sanctions', ORACLE, '0xdf592f7d']] }, tron: { url: TRON.url, calls: [['usdt', TRON.tokens[0][1], '0xe47d6060']] } };
// Which lists are asked for a kind of address.
export const listsOf = (kind) => (kind === 'sol' ? ['usdt', 'usdc'] : FROZEN[kind]?.calls.map(([name]) => name) ?? []);

// Map of address to the lists that name it. Every address asked about is in the map. Throws if an answer is missing, so that silence never looks like "not listed".
export async function readFlags(get, kind, addresses) {
  const flags = new Map(addresses.map((a) => [a, /** @type {string[]} */ ([])]));
  if (!listsOf(kind).length || !addresses.length) return flags;
  if (kind === 'sol') {
    const asked = addresses.flatMap((a) => SOLANA.tokens.map(([symbol, token]) => ({ a, name: symbol.toLowerCase(), account: tokenAccount(a, token) })));
    const got = (await get(SOLANA.url, { jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [asked.map((x) => x.account), { encoding: 'jsonParsed' }] }))?.result?.value;
    if (got?.length !== asked.length) wrong();
    asked.forEach((x, i) => { if (got[i]?.data?.parsed?.info?.state === 'frozen') flags.get(x.a).push(x.name); });
    return flags;
  }
  const { url, calls } = FROZEN[kind];
  const asked = addresses.flatMap((a) => calls.map(([name, to, method]) => ({ a, name, body: call(to, method, kind === 'tron' ? bytesToHex(base58.decode(a).slice(1, 21)) : a.slice(2).toLowerCase()) })));
  const got = await get(url, asked.map((x, id) => ({ jsonrpc: '2.0', id, method: x.body[0], params: x.body[1] })));
  if (!Array.isArray(got)) wrong();
  asked.forEach((x, id) => {
    const answer = got.find((y) => y?.id === id)?.result;
    if (!/^0x0{63}[01]$/.test(answer ?? '')) wrong();
    if (answer.endsWith('1')) flags.get(x.a).push(x.name);
  });
  return flags;
}

// GoPlus names kinds of danger. It does not know Bitcoin and Litecoin.
// Its names, put together into the few that a visitor needs, in the order of CHECK_TEXT.dangers.
const DANGERS = [['sanctioned'], ['stealing_attack'], ['phishing_activities'], ['money_laundering'], ['financial_crime', 'cybercrime', 'darkweb_transactions', 'malicious_mining_activities'], ['blackmail_activities'], ['mixer'], ['fake_kyc', 'honeypot_related_address', 'fake_token', 'fake_standard_interface'], ['blacklist_doubt', 'gas_abuse', 'reinit']];
export const knowsGoPlus = (way) => ['evm', 'tron', 'sol'].includes(way.kind);
// { dangers, sources }. `dangers`: places in DANGERS.
// `direct`: asked without the relay, so that GoPlus sees the visitor. Only when the visitor presses the button.
export async function readDangers(get, way, address, direct = false) {
  const chain = way.kind === 'tron' ? 'tron' : way.kind === 'sol' ? 'solana' : 'ethereum';
  const got = await (direct ? get(`${GOPLUS}/api/v1/address_security/${e(address)}?chain_id=${chain === 'ethereum' ? 1 : chain}`) : get(`${RELAY}/danger`, { chain, address }));
  const x = got?.result;
  if (got?.code !== 1 || !x || DANGERS.flat().some((k) => !['0', '1', undefined].includes(x[k])) || !('sanctioned' in x)) wrong();
  return { dangers: [...DANGERS.keys()].filter((i) => DANGERS[i].some((k) => x[k] === '1')), sources: typeof x.data_source === 'string' ? x.data_source.slice(0, 80) : '' };
}

// ---------- score and owner, from Public AML through the relay ----------
export const SCORES = 20; // addresses in one question
export const HIGH_SCORE = 60, MEDIUM_SCORE = 25; // from here on Public AML calls a risk high or medium
const cut = (x) => (typeof x !== 'string' ? '' : x.length < 60 ? x : `${x.slice(0, 59).trim()}…`); // the relay gives 60 letters at most
// Its names for what counts against an address, put together, in the order of CHECK_TEXT.amlWhy. The last text there is for any other name.
const WHY = [['sanction', 'terrorism'], ['issuer-freeze'], ['hack', 'exploit', 'theft'], ['mixer', 'coinjoin'], ['scam', 'fraud', 'phishing'], ['ransomware'], ['darknet'], ['gambling']];
const KINDS = ['cex', 'dex', 'bridge', 'mixer', 'gambling']; // in the order of CHECK_TEXT.amlKinds
// Map of address to { score, high, name, kind, why } or null if Public AML does not know it. `score`: 0 to 100, or null without one. `kind`: a place in KINDS or -1.
// Where it knows no owner it describes the group of an address instead ("sends to unnamed collector …"), which is no name.
// An address it gave no answer about is missing from the map, so that silence never looks like "no risk".
export async function readScores(get, way, addresses) {
  const got = await get(`${RELAY}/risk`, { chain: amlChain(way), addresses });
  if (!Array.isArray(got?.known) || !Array.isArray(got.unknown)) wrong();
  const scores = new Map();
  for (const a of addresses) {
    const x = got.known.find((y) => y?.address === a);
    if (x) {
      if (x.score !== null && !(x.score >= 0 && x.score <= 100)) wrong();
      scores.set(a, { score: x.score === null ? null : Math.round(x.score), high: x.score >= HIGH_SCORE || x.level === 'CRITICAL', name: typeof x.name === 'string' && !/\bunnamed\b|\bgroup of\b/i.test(x.name) ? cut(x.name) : '', kind: KINDS.indexOf(x.kind),
        why: (Array.isArray(x.why) ? x.why : []).slice(0, 3).map((w) => ({ kind: (WHY.findIndex((k) => k.includes(w?.kind)) + WHY.length + 1) % (WHY.length + 1), name: cut(w?.name), hops: Number.isInteger(w?.hops) ? w.hops : 0 })) });
    } else if (got.unknown.includes(a)) scores.set(a, null);
  }
  return scores;
}
