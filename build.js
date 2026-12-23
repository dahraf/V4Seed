// Usage: bun build.js   -> writes v4seed.html, SHA256SUMS and the website copy in site/
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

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
writeFileSync(`${root}/v4seed.html`, html);
const sum = createHash('sha256').update(html).digest('hex');
writeFileSync(`${root}/SHA256SUMS`, `${sum}  v4seed.html\n`);
console.log(sum, (html.length / 1024).toFixed(0) + ' KB');

// The website copy: introduction in two languages next to the same file. Not committed; see .github/workflows/site.yml.
const { TEXT, SITE } = await import('./src/text.js');
const { NETWORKS } = await import('./src/networks.js');
const siteCss = '\n' + css.split('\n').filter((l) => /^(:root|@media \(prefers-color-scheme:dark\)\{:root)/.test(l)).join('\n') + '\n' + readFileSync(`${root}/src/site.css`, 'utf8');
const siteCsp = ["default-src 'none'", `style-src ${hash(siteCss)}`, "form-action 'none'", "base-uri 'none'"].join('; ');
const items = (list) => list.map((x) => `<li>${x}</li>`).join('');
mkdirSync(`${root}/site`, { recursive: true });
for (const [i, file, lang, dir] of [[0, 'index.html', 'fa', 'rtl'], [1, 'en.html', 'en', 'ltr']]) {
  const number = (n) => n.toLocaleString(lang);
  const t = (k) => (SITE[k] ?? TEXT[k])[i];
  const words = {
    LANG: lang, DIR: dir, CSP: siteCsp, HASH: sum, otherFile: i ? 'index.html' : 'en.html', otherLang: i ? 'fa' : 'en',
    size: SITE.size[i](number(Math.round(Buffer.byteLength(html) / 1024))), steps: items(t('steps')), checkTitle: t('tCheck'), tWhatList: items(t('tWhatList')), tNotList: items(t('tNotList')),
    jobs: ['find', 'repair', 'create', 'keys', 'tools', 'tBep2'].map((k) => { const text = t(k === 'tBep2' ? 'bep2Short' : k + 'Text'); return `<div><dt>${t(k)}</dt><dd>${typeof text === 'function' ? text(number(NETWORKS.length)) : text}</dd></div>`; }).join(''),
  };
  writeFileSync(`${root}/site/${file}`, readFileSync(`${root}/src/site.html`, 'utf8').replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)).replace('/*CSS*/', () => siteCss));
}
writeFileSync(`${root}/site/v4seed.html`, html);
writeFileSync(`${root}/site/SHA256SUMS`, `${sum}  v4seed.html\n`);
