// Makes the moving sample of the home page as one file: bun art/line/make.js <folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { GROUPS } from '../../src/icons.js';
import { jobs } from './jobs.js';
import { NETWORKS } from '../../src/core.js';
import { SERVICES } from '../../src/check.js';
import { WAYS } from '../../src/trace.js';
import { IN_MENU, siteFile, at } from '../../src/lang.js';
import { LOGOS, BRAND_LOGOS, logoFile } from '../../src/logos.js';
const here = new URL('.', import.meta.url).pathname, root = `${here}../../`, out = process.argv[2];
const r = await Bun.build({ entrypoints: [`${here}page.js`], minify: true, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: new URL('../../vendor/three/build/three.module.js', import.meta.url).pathname })); } }] });
if (!r.success) throw r.logs;
const b64 = (f) => readFileSync(f).toString('base64'), js = (await r.outputs[0].text()).replaceAll('</script', '<\\/script');
const cc = (n) => `${root}vendor/cryptocurrency-icons/svg/color/${n}.svg`, pic = (f) => `data:image/svg+xml;base64,${Buffer.from(readFileSync(f, 'utf8').replace(/<svg [^>]*>/, (t) => t.replace(/ (width|height)="[^"]*"/g, '').replace('<svg', '<svg width="1024" height="1024"'))).toString('base64')}`;
const logos = { btc: pic(cc('btc')), eth: pic(cc('eth')), trx: pic(cc('trx')), sol: pic(cc('sol')), bnb: pic(`${root}vendor/web3icons/raw-svgs/networks/background/binance-smart-chain.svg`) };
// The tools, by what the visitor still has: jobs.js draws them.
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]), all = GROUPS.slice(0, 4).flatMap(([, jobs]) => jobs);
const small = (f) => `data:image/svg+xml;base64,${b64(f)}`, coins = Object.entries({ btc: cc('btc'), eth: cc('eth'), trx: cc('trx'), sol: cc('sol'), xrp: cc('xrp'), doge: cc('doge'), bnb: `${root}vendor/web3icons/raw-svgs/networks/background/binance-smart-chain.svg`, ton: `${root}vendor/${logoFile(LOGOS['TON TON'])}`, ltc: cc('ltc'), atom: `${root}vendor/${logoFile(LOGOS['ATOM Cosmos Hub'])}` }).map(([k, f]) => `<image id="c-${k}" width="24" height="24" href="${small(f)}"${k === 'bnb' ? ' clip-path="inset(0 round 6px)"' : ''}/>`).join('');
const tools = `<svg width="0" height="0" class="coins" aria-hidden="true"><defs>${coins}</defs></svg>${jobs('https://dahraf.github.io/V4Seed/', all)}`;
// What the visitor can try: ten networks of the public sample, and the languages of the website.
const TRY = { btc: 'Bitcoin', eth: 'Ethereum', bnb: 'BNB', sol: 'Solana', trx: 'Tron', ton: 'TON', xrp: 'XRP', doge: 'Dogecoin', ltc: 'Litecoin', atom: 'Cosmos' };
const nets = Object.entries(TRY).map(([k, name]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'btc'}"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><use href="#c-${k}"/></svg><span>${name}</span></button>`).join('');
const flag = (l, alt = '') => `<img src="${small(`${root}vendor/${BRAND_LOGOS[l.flag][0]}`)}" alt="${alt}">`, SITE = 'https://dahraf.github.io/V4Seed/';
const langs = IN_MENU.map((l) => `<a href="${SITE}${siteFile('index', at(l.id))}" lang="${l.id}" dir="${l.dir}"${l.id === 'fa' ? ' aria-current="true"' : ''}>${flag(l)}${l.name}</a>`).join('');
const hash = process.env.HASH ?? readFileSync(`${root}SHA256SUMS`, 'utf8').slice(0, 64), grid = hash.match(/.{4}/g).map((x) => `<span>${x}</span>`).join('');
writeFileSync(`${out}/index.html`, readFileSync(`${here}page.html`, 'utf8')
  .replace('/*FONT*/', () => `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${b64(`${root}vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`)})}`)
  .replace('%jobs%', () => tools).replace('%hash%', () => grid).replaceAll('%count%', fa(all.length)).replaceAll('%nets%', fa(NETWORKS.length)).replaceAll('%trace%', fa(WAYS.length)).replaceAll('%balance%', fa(SERVICES.length)).replace('%trynets%', () => nets).replace('%flag%', () => flag(IN_MENU.find((l) => l.id === 'fa'))).replace('%langs%', () => langs).replaceAll('%licenses%', `${SITE}licenses.txt`).replaceAll('%mark%', () => readFileSync(`${root}build.js`, 'utf8').match(/const MARK = '(.*?)';/)[1]).replace('/*JS*/', () => `const LOGO=${JSON.stringify(logos)};${js}`));
