// Usage: bun build.js   -> writes v4seed.html, SHA256SUMS and the website copy in site/
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = import.meta.dir;
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
// One self-contained page. The policy lets it run only its own script and style, and reach only `connect`.
async function page(entry, template, css, connect) {
  const out = await Bun.build({ entrypoints: [`${root}/src/${entry}`], target: 'browser', format: 'iife', minify: false });
  if (!out.success) { console.error(out.logs); process.exit(1); }
  const js = '\n' + (await out.outputs[0].text()).replaceAll('</script', '<\\/script') + '\n';
  const csp = ["default-src 'none'", `script-src ${hash(js)}`, `style-src ${hash(css)}`, `connect-src ${connect}`, "form-action 'none'", "base-uri 'none'"].join('; ');
  return readFileSync(`${root}/src/${template}`, 'utf8').replace('%CSP%', () => csp).replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
}
const css = '\n' + readFileSync(`${root}/src/style.css`, 'utf8');
const html = await page('app.js', 'index.html', css, "'none'");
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
    size: SITE.size[i](number(Math.round(Buffer.byteLength(html) / 1024))), toolHash: i ? '#en' : '', steps: items(t('steps')), fastSteps: items(t('fastSteps')), checkTitle: t('tCheck'), tWhatList: items(t('tWhatList')), tNotList: items(t('tNotList')),
    jobs: ['find', 'repair', 'create', 'keys', 'tools', 'tBep2'].map((k) => { const text = t(k === 'tBep2' ? 'bep2Short' : k + 'Text'); return `<div><dt>${t(k)}</dt><dd>${typeof text === 'function' ? text(number(NETWORKS.length)) : text}${k === 'tBep2' ? ` <a href="bep2.html${i ? '#en' : ''}">${t('bep2Open')}</a>` : ''}</dd></div>`; }).join(''),
  };
  writeFileSync(`${root}/site/${file}`, readFileSync(`${root}/src/site.html`, 'utf8').replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)).replace('/*CSS*/', () => siteCss));
}
writeFileSync(`${root}/site/v4seed.html`, html);
writeFileSync(`${root}/site/SHA256SUMS`, `${sum}  v4seed.html\n`);
// The only page with network access. It has no field for a secret, and it is not part of v4seed.html.
writeFileSync(`${root}/site/bep2.html`, await page('bep2-page.js', 'bep2-page.html', css + readFileSync(`${root}/src/bep2-page.css`, 'utf8'), 'https://mainnet-token-recover-api.bnbchain.org'));
