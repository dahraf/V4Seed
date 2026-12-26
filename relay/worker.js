// The relay of the address check (site/check.html). It runs on Cloudflare and is no part of the tool or of the website's files.
// It exists for one reason: three services need a key that must not stand in a public page. It asks them fixed questions about public
// addresses and nothing else, and GoPlus too, so that it does not see the visitor. It keeps nothing and writes no log.
// The keys are secrets of Cloudflare: PUBLICAML_KEY, ETHERSCAN_KEY and ALCHEMY_KEY.
const SITE = 'https://dahraf.github.io';
const ADDRESS = {
  bitcoin: /^(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[02-9ac-hj-np-z]{11,71})$/,
  ethereum: /^0x[0-9a-fA-F]{40}$/,
  bsc: /^0x[0-9a-fA-F]{40}$/,
  tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
};
// The networks that Etherscan gives for free, as in CHAINS of src/trace.js.
export const PAST_CHAINS = [1, 137, 42161, 2741, 80094, 199, 42220, 252, 747474, 59144, 5000, 4326, 4352, 143, 9745, 1329, 146, 167000, 130, 480, 50];
// The networks that cost money there. Alchemy gives them for free: chain number to its name for it.
export const ALCHEMY = { 56: 'bnb', 8453: 'base', 10: 'opt', 43114: 'avax' };
export const MOST = 20; // addresses in one question

const HEADERS = { 'access-control-allow-origin': SITE, vary: 'origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, 'content-type': 'application/json' } });
class Refused extends Error { constructor(status, why) { super(why); this.status = status; } }
const refuse = (status, why) => { throw new Refused(status, why); };
const text = (x) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 60) : undefined);

async function ask(url, init) {
  const r = await fetch(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15000) }).catch(() => refuse(502, 'no answer'));
  if (r.status === 429) refuse(429, 'busy');
  if (r.status === 401 || r.status === 403) refuse(503, 'key');
  if (!r.ok) refuse(502, 'no answer');
  return r.json().catch(() => refuse(502, 'no answer'));
}

// What counts against an address, the heaviest first: { kind, name, hops }. `hops`: how many steps away, 0 for the address itself.
function reasons(b) {
  const own = b?.direct_attribution, all = [
    ...(own?.score > 0 ? [{ kind: text(own.category), hops: 0, score: own.score }] : []),
    ...(Array.isArray(b?.propagated_sources) ? b.propagated_sources : []).filter((x) => x?.scored === true && x.score > 0 && Number.isInteger(x.hops)).map((x) => ({ kind: text(x.category), name: text(x.src_label), hops: x.hops, score: x.score })),
  ].sort((x, y) => y.score - x.score || x.hops - y.hops);
  const seen = new Set();
  return all.filter((x) => { const id = x.hops ? `${x.kind} ${x.name}` : `${x.kind}`; return !seen.has(id) && seen.add(id); }).slice(0, 3).map(({ kind, name, hops }) => ({ kind, name, hops }));
}

// What Public AML says about some addresses: its score and whose address it is. Only what the page shows goes on.
async function risk({ chain, addresses }, env) {
  if (typeof chain !== 'string' || !Object.hasOwn(ADDRESS, chain) || !Array.isArray(addresses) || !addresses.length || addresses.length > MOST) refuse(400, 'question');
  if (!addresses.every((a) => typeof a === 'string' && ADDRESS[chain].test(a))) refuse(400, 'question');
  if (!env.PUBLICAML_KEY) refuse(503, 'key');
  const got = await ask('https://intelapi.publicaml.org/v2/enrich', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.PUBLICAML_KEY },
    body: JSON.stringify({ addresses: addresses.map((a) => ({ wallet_address: a, chain })), include: ['axes', 'risk'] }),
  });
  if (!Array.isArray(got?.entities) || !Array.isArray(got.not_found)) refuse(502, 'no answer');
  const known = got.entities.map((x) => ({
    address: x.wallet_address,
    score: x.risk?.scored !== false && typeof x.risk?.score === 'number' ? x.risk.score : null,
    level: text(x.risk?.level) ?? null,
    name: text(x.axes?.business?.brand?.display_name) ?? text(x.label),
    kind: text(x.axes?.business?.category),
    why: reasons(x.risk?.breakdown),
  }));
  // Only an address that it does not know counts as unknown. Any other reason is a missing answer.
  return { known, unknown: got.not_found.filter((x) => x.reason === 'address_not_found').map((x) => x.wallet_address) };
}

// The kinds of danger that GoPlus knows about an address.
async function danger({ chain, address }) {
  if (typeof chain !== 'string' || !['ethereum', 'tron', 'solana'].includes(chain) || typeof address !== 'string' || !ADDRESS[chain].test(address)) refuse(400, 'question');
  const got = await ask(`https://api.gopluslabs.io/api/v1/address_security/${address}?chain_id=${chain === 'ethereum' ? 1 : chain}`);
  if (got?.code !== 1 || !got.result) refuse(got?.code === 4029 ? 429 : 502, 'no answer');
  return { code: 1, result: Object.fromEntries(Object.entries(got.result).filter(([k, v]) => v === '0' || v === '1' || k === 'data_source')) };
}

// The past of an address from Alchemy, in the form of Etherscan. What came and what went are two lists there, so `more` holds where each goes on.
async function pastAlchemy({ chain, address, token, more }, env) {
  if (more !== undefined && (!Array.isArray(more) || more.length !== 2 || !more.every((x) => x === null || (typeof x === 'string' && /^[0-9a-zA-Z-]{1,100}$/.test(x))))) refuse(400, 'question');
  if (!env.ALCHEMY_KEY) refuse(503, 'key');
  const half = async (side, from) => {
    if (from === null) return { transfers: [] };
    const got = await ask(`https://${ALCHEMY[chain]}-mainnet.g.alchemy.com/v2/${env.ALCHEMY_KEY}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'alchemy_getAssetTransfers', params: [{ fromBlock: '0x0', toBlock: 'latest', [side]: address, category: [token ? 'erc20' : 'external'], ...(token ? { contractAddresses: [token] } : {}), order: 'desc', withMetadata: true, excludeZeroValue: true, maxCount: '0x64', ...(from ? { pageKey: from } : {}) }] }),
    });
    if (!Array.isArray(got?.result?.transfers)) refuse(got?.error?.code === 429 ? 429 : 502, 'no answer');
    return got.result;
  };
  const both = await Promise.all([half('toAddress', more?.[0]), half('fromAddress', more?.[1])]);
  const next = both.map((x) => x.pageKey || null);
  return {
    result: both.flatMap((x) => x.transfers).map((x) => ({ hash: x.hash, timeStamp: String(Date.parse(x.metadata?.blockTimestamp) / 1000), from: x.from, to: x.to, value: BigInt(x.rawContract?.value ?? 'none').toString(), isError: '0', ...(token ? { contractAddress: x.rawContract?.address } : {}) })),
    ...(next.some(Boolean) ? { more: next } : {}),
  };
}

// One page of the past of an address, from Etherscan or Alchemy.
async function past(question, env) {
  const { chain, address, token, page } = question, alchemy = Number.isInteger(chain) && Object.hasOwn(ALCHEMY, chain);
  if ((!alchemy && !PAST_CHAINS.includes(chain)) || typeof address !== 'string' || !ADDRESS.ethereum.test(address)) refuse(400, 'question');
  if (token !== undefined && (typeof token !== 'string' || !ADDRESS.ethereum.test(token))) refuse(400, 'question');
  if (alchemy) return pastAlchemy(question, env);
  if (!Number.isInteger(page) || page < 1 || page > 100) refuse(400, 'question');
  if (!env.ETHERSCAN_KEY) refuse(503, 'key');
  const q = new URLSearchParams({ chainid: String(chain), module: 'account', action: token ? 'tokentx' : 'txlist', ...(token ? { contractaddress: token } : {}), address, page: String(page), offset: '100', sort: 'desc', apikey: env.ETHERSCAN_KEY });
  const got = await ask(`https://api.etherscan.io/v2/api?${q}`);
  if (!Array.isArray(got?.result)) refuse(/rate limit/i.test(String(got?.result)) ? 429 : /api key/i.test(String(got?.result)) ? 503 : 502, 'no answer');
  return { result: got.result.map((x) => ({ hash: x.hash, timeStamp: x.timeStamp, from: x.from, to: x.to, value: x.value, isError: x.isError, contractAddress: x.contractAddress })) };
}

const PLACES = { '/risk': risk, '/danger': danger, '/past': past };
export default {
  async fetch(request, env) {
    try {
      // Another page cannot use it from a browser. A program can lie about where it comes from, so the limit below counts for all.
      if (request.headers.get('origin') !== SITE) refuse(403, 'origin');
      const { pathname } = new URL(request.url);
      if (!Object.hasOwn(PLACES, pathname)) refuse(404, 'place');
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEADERS, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
      if (request.method !== 'POST') refuse(405, 'method');
      if (!(await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) refuse(429, 'busy');
      if (!(Number(request.headers.get('content-length')) <= 4000)) refuse(413, 'question');
      const question = await request.json().catch(() => null);
      if (!question || typeof question !== 'object') refuse(400, 'question');
      return answer(200, await PLACES[pathname](question, env));
    } catch (e) {
      return answer(e instanceof Refused ? e.status : 500, { error: e instanceof Refused ? e.message : 'error' });
    }
  },
};
