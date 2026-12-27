// Makes the sample as one file: bun art/landing/make.js <folder>
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, root = `${here}../../`, out = process.argv[2];
const r = await Bun.build({ entrypoints: [`${here}page.js`], minify: true, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: new URL('../../vendor/three/build/three.module.js', import.meta.url).pathname })); } }] });
if (!r.success) throw r.logs;
const b64 = (f) => readFileSync(f).toString('base64'), js = (await r.outputs[0].text()).replaceAll('</script', '<\\/script');
writeFileSync(`${out}/index.html`, readFileSync(`${here}page.html`, 'utf8')
  .replace('/*FONT*/', () => `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${b64(`${root}vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`)})}`)
  .replace('%shot%', () => `data:image/webp;base64,${b64(`${here}repair-fa.webp`)}`)
  .replace('%mark%', () => readFileSync(`${root}build.js`, 'utf8').match(/const MARK = '(.*?)';/)[1]).replace('/*JS*/', () => js));
