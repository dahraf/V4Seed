// Usage: bun build.js   -> writes harmony-key-finder.html and SHA256SUMS
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = import.meta.dir;
const out = await Bun.build({ entrypoints: [`${root}/src/app.js`], target: 'browser', format: 'iife', minify: false });
if (!out.success) { console.error(out.logs); process.exit(1); }
let js = '\n' + (await out.outputs[0].text()).replaceAll('</script', '<\\/script') + '\n';
const css = '\n' + readFileSync(`${root}/src/style.css`, 'utf8');
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const csp = ["default-src 'none'", `script-src ${hash(js)}`, `style-src ${hash(css)}`, "connect-src 'none'", "form-action 'none'", "base-uri 'none'"].join('; ');
const html = readFileSync(`${root}/src/index.html`, 'utf8')
  .replace('%CSP%', () => csp)
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
writeFileSync(`${root}/harmony-key-finder.html`, html);
const sum = createHash('sha256').update(html).digest('hex');
writeFileSync(`${root}/SHA256SUMS`, `${sum}  harmony-key-finder.html\n`);
console.log(sum, (html.length / 1024).toFixed(0) + ' KB');
