// Makes the still of the first screen as one file: bun art/line/still-make.js <folder>
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, root = `${here}../../`, out = process.argv[2];
const r = await Bun.build({ entrypoints: [`${here}still.js`], minify: true, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: new URL('../../vendor/three/build/three.module.js', import.meta.url).pathname })); } }] });
if (!r.success) throw r.logs;
const b64 = (f) => readFileSync(f).toString('base64'), js = (await r.outputs[0].text()).replaceAll('</script', '<\\/script');
const cc = (n) => `${root}vendor/cryptocurrency-icons/svg/color/${n}.svg`, pic = (f) => `data:image/svg+xml;base64,${Buffer.from(readFileSync(f, 'utf8').replace(/<svg [^>]*>/, (t) => t.replace(/ (width|height)="[^"]*"/g, '').replace('<svg', '<svg width="1024" height="1024"'))).toString('base64')}`;
const logos = { btc: pic(cc('btc')), eth: pic(cc('eth')), trx: pic(cc('trx')), sol: pic(cc('sol')), bnb: pic(`${root}vendor/web3icons/raw-svgs/networks/background/binance-smart-chain.svg`) };
writeFileSync(`${out}/index.html`, readFileSync(`${here}still.html`, 'utf8')
  .replace('/*FONT*/', () => `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${b64(`${root}vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`)})}`)
  .replace('%mark%', () => readFileSync(`${root}build.js`, 'utf8').match(/const MARK = '(.*?)';/)[1]).replace('/*JS*/', () => `const LOGO=${JSON.stringify(logos)};${js}`));
