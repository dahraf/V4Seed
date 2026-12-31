// Makes the moving sample of the home page as one file: bun art/line/make.js <folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { ICONS, SIGNS, GROUPS } from '../../src/icons.js';
import { HOME } from '../../src/text.js';
import { NETWORKS } from '../../src/core.js';
const here = new URL('.', import.meta.url).pathname, root = `${here}../../`, out = process.argv[2];
const r = await Bun.build({ entrypoints: [`${here}page.js`], minify: true, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: new URL('../../vendor/three/build/three.module.js', import.meta.url).pathname })); } }] });
if (!r.success) throw r.logs;
const b64 = (f) => readFileSync(f).toString('base64'), js = (await r.outputs[0].text()).replaceAll('</script', '<\\/script');
const cc = (n) => `${root}vendor/cryptocurrency-icons/svg/color/${n}.svg`, pic = (f) => `data:image/svg+xml;base64,${Buffer.from(readFileSync(f, 'utf8').replace(/<svg [^>]*>/, (t) => t.replace(/ (width|height)="[^"]*"/g, '').replace('<svg', '<svg width="1024" height="1024"'))).toString('base64')}`;
const logos = { btc: pic(cc('btc')), eth: pic(cc('eth')), trx: pic(cc('trx')), sol: pic(cc('sol')), bnb: pic(`${root}vendor/web3icons/raw-svgs/networks/background/binance-smart-chain.svg`) };
// All jobs, by what the visitor still has. Names and lines are those of the present home page.
const SITE = 'https://dahraf.github.io/V4Seed/', HAVE = [['کلمه‌ها رو دارم', ['find', 'repair', 'assets', 'keys', 'shares', 'bip85']], ['یه آدرس دارم', ['check', 'bep2']], ['کلید دارم', ['fixkey', 'key', 'bip38']], ['فایل پشتیبان دارم', ['keystore', 'multisig']], ['هیچی، از نو شروع می‌کنم', ['create']]];
const all = GROUPS.slice(0, 4).flatMap(([, jobs]) => jobs), here2 = HAVE.flatMap(([, jobs]) => jobs); if (all.length !== here2.length || !all.every((k) => here2.includes(k))) throw 'a job is missing';
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]), line = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
const say = { ...HOME.jobs[0], check: ['می‌خوام یه آدرس رو بررسی کنم', 'موجودی، مسیر پول و ریسک. آنلاین، فقط با آدرس.'] };
const jobs = HAVE.map(([name, list], i) => `<section class="have h${i}"><h3>${name}</h3><ul>${list.map((k) => `<li><a href="${SITE}${k === 'check' || k === 'bep2' ? `${k}.html#fa` : `v4seed.html#${k},fa`}">${line(ICONS[k] ?? SIGNS[k])}<span><b>${say[k][0]}</b><small>${say[k][1]}</small></span></a></li>`).join('')}</ul></section>`).join('');
const hash = process.env.HASH ?? readFileSync(`${root}SHA256SUMS`, 'utf8').slice(0, 64), grid = hash.match(/.{4}/g).map((x) => `<span>${x}</span>`).join('');
writeFileSync(`${out}/index.html`, readFileSync(`${here}page.html`, 'utf8')
  .replace('/*FONT*/', () => `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${b64(`${root}vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`)})}`)
  .replace('%jobs%', () => jobs).replace('%hash%', () => grid).replaceAll('%count%', fa(all.length)).replaceAll('%nets%', fa(NETWORKS.length)).replaceAll('%mark%', () => readFileSync(`${root}build.js`, 'utf8').match(/const MARK = '(.*?)';/)[1]).replace('/*JS*/', () => `const LOGO=${JSON.stringify(logos)};${js}`));
