// Usage: bun build.js   -> writes v4seed.html, SHA256SUMS and the website copy in site/
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = import.meta.dir;
const { BRAND_LOGOS, LOGOS, TEST_LOGOS, logoFile } = await import('./src/logos.js');
const pictures = Object.fromEntries([...new Set(Object.values(LOGOS))].map((k) => [k, readFileSync(`${root}/vendor/${logoFile(k)}`, 'utf8').trim()]));
// Full license texts: `inside` for everything that is part of the pages, `shown` for logos the website only shows.
const license = ([name, file]) => [name, readFileSync(`${root}/${file}`, 'utf8').trim()];
const inside = [['V4Seed', 'LICENSE'], ['iancoleman/bip39', 'vendor/iancoleman-bip39/LICENSE'], ['noble-hashes', 'vendor/noble-hashes/LICENSE'], ['noble-curves', 'vendor/noble-curves/LICENSE'], ['noble-ciphers', 'vendor/noble-ciphers/LICENSE'], ['scure-base', 'vendor/scure-base/LICENSE'], ['scure-bip32', 'vendor/scure-bip32/LICENSE'], ['scure-bip39', 'vendor/scure-bip39/LICENSE'], ['qr', 'vendor/qr/LICENSE-MIT'], ['scure-sr25519', 'vendor/scure-sr25519/LICENSE'], ['bip32ed25519', 'vendor/bip32ed25519/LICENSE'], ['slip39-js', 'vendor/slip39-js/LICENSE'], ['Electrum (old word list)', 'vendor/electrum/LICENCE'], ['aez', 'vendor/aez/LICENSE'], ['monero-python (word list)', 'vendor/monero-python/LICENSE.txt'], ['groestl-hash-js', 'vendor/groestl-hash-js/LICENSE'], ['web3icons', 'vendor/web3icons/LICENCE'], ['cryptocurrency-icons', 'vendor/cryptocurrency-icons/LICENSE.md'], ['simple-icons', 'vendor/simple-icons/LICENSE.md'], ['devicon', 'vendor/devicon/LICENSE'], ['Vazirmatn', 'vendor/vazirmatn/OFL.txt']].map(license);
const shown = [['browser-logos', 'vendor/browser-logos/LICENSE.txt'], ['vscode-codeql', 'vendor/vscode-codeql/LICENSE.md'], ['semgrep', 'vendor/semgrep/LICENSE'], ['openssf-artwork', 'vendor/openssf-artwork/LICENSE'], ['lighthouse', 'vendor/lighthouse/LICENSE'], ['zizmor', 'vendor/zizmor/LICENSE']].map(license);
const { DONATIONS } = await import('./src/donate.js');
const donated = Object.fromEntries(DONATIONS.flatMap((d) => [d.logo, ...d.coins.map(([, logo]) => logo)]).filter(Boolean).map((k) => [k, readFileSync(`${root}/vendor/${logoFile(k)}`, 'utf8').trim()]));
// Logos of services, systems and wallets, without names and with their colour.
const brands = Object.fromEntries(Object.entries(BRAND_LOGOS).map(([k, [file, color]]) => {
  const svg = readFileSync(`${root}/vendor/${file}`, 'utf8').trim().replace(/<title>.*?<\/title>/gs, '').replace(' role="img"', '').replace(/<svg([^>]*)>/, (_, a) => `<svg${a.replace(/ (width|height)="[^"]*"/g, '')}>`);
  return [k, !color ? svg : svg.includes('fill="black"') ? svg.replaceAll('fill="black"', `fill="${color}"`) : svg.replace('<svg ', `<svg fill="${color}" `)];
}));
const values = { pictures, brands, licenses: inside, 'donation-pictures': donated };
const plugin = { name: 'values', setup(b) { b.onResolve({ filter: /^(pictures|brands|licenses|donation-pictures)$/ }, (x) => ({ path: x.path, namespace: 'values' })); b.onResolve({ filter: /^crypto$/ }, () => ({ path: `${root}/src/slip39-crypto.js` })); b.onLoad({ filter: /.*/, namespace: 'values' }, (x) => ({ contents: `export default ${JSON.stringify(values[x.path])}`, loader: 'js' })); } };
// The font is inside the page, so nothing is fetched. font-src data: allows only that.
const font = `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(`${root}/vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`).toString('base64')})}`;
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
// One self-contained page. The policy lets it run only its own script and style, and reach only `connect`.
async function page(entry, template, css, connect, more = []) {
  const out = await Bun.build({ entrypoints: [`${root}/src/${entry}`], target: 'browser', format: 'iife', minify: false, plugins: [plugin] });
  if (!out.success) { console.error(out.logs); process.exit(1); }
  const js = '\n' + (await out.outputs[0].text()).replaceAll('</script', '<\\/script') + '\n';
  const csp = ["default-src 'none'", `script-src ${hash(js)}`, `style-src ${hash(css)}`, 'font-src data:', `connect-src ${connect}`, ...more, "form-action 'none'", "base-uri 'none'"].join('; ');
  return readFileSync(`${root}/src/${template}`, 'utf8').replace('%CSP%', () => csp).replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
}
const css = '\n' + font + '\n' + readFileSync(`${root}/src/style.css`, 'utf8');
const html = await page('app.js', 'index.html', css, "'none'");
writeFileSync(`${root}/v4seed.html`, html);
const sum = createHash('sha256').update(html).digest('hex');
writeFileSync(`${root}/SHA256SUMS`, `${sum}  v4seed.html\n`);
console.log(sum, (html.length / 1024).toFixed(0) + ' KB');

const licenses = [...inside, ...shown].map(([name, text]) => `${'='.repeat(72)}\n${name}\n${'='.repeat(72)}\n\n${text}\n`).join('\n');
writeFileSync(`${root}/THIRD-PARTY-LICENSES.txt`, `Written by build.js. Everything V4Seed contains or shows, with the full license texts.\n\n${licenses}`);

// The website copy: introduction in two languages next to the same file. Not committed; see .github/workflows/site.yml.
const { HELP, HELP_ALL, HELP_ASK, HELP_GROUPS, HELP_LEAD, HELP_MORE, HELP_TITLE } = await import('./src/help-text.js');
const { TEXT, SITE, DONATE_TEXT, INSTALL_TEXT, VERSION } = await import('./src/text.js');
const { NETWORKS } = await import('./src/networks.js');
const core = await import('./src/core.js');
const { GROUPS, ICONS, SIGNS, LOCK, CHECK, UNLOCKED, CLOSED } = await import('./src/icons.js');
const siteCss = '\n' + css.split('\n').filter((l) => /^(@font-face|:root|@media \(prefers-color-scheme:dark\)\{:root)/.test(l)).join('\n') + '\n' + readFileSync(`${root}/src/site.css`, 'utf8');
const siteCsp = ["default-src 'none'", `style-src ${hash(siteCss)}`, 'font-src data:', "form-action 'none'", "base-uri 'none'"].join('; ');
const items = (list) => list.map((x) => `<li>${x}</li>`).join('');
const line = (d) => `<svg class="line" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
// A picture inside the page. Its ids get a number of their own, so that gradients do not mix.
let copies = 0;
const picture = (svg, name) => { const mark = `-${++copies}`; return svg.replace(/<\?xml[^>]*>/, '').replace(/ id="([^"]+)"/g, ` id="$1${mark}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${mark})`).replace(/href="#([^"]+)"/g, `href="#$1${mark}"`).replace('<svg ', `<svg class="${name}" aria-hidden="true" `); };
// The same signs and logos as sign() in draw.js, as text.
const sign = (name) => (brands[name] ? picture(brands[name], 'sign brand') : line(SIGNS[name] ?? ICONS[name]).replace('class="line"', 'class="sign"'));
const marked = (list, name) => list.map((x) => `<li>${sign(name)}<span>${x}</span></li>`).join('');
const coin = (id) => picture(pictures[LOGOS[id]], 'coin');
// The policy blocks style rules inside a picture, so they become attributes.
const logo = (name, other) => {
  if (!TEST_LOGOS[name]) return line(other);
  const [file, color, box] = TEST_LOGOS[name];
  let svg = readFileSync(`${root}/vendor/${file}`, 'utf8').trim();
  for (const [, rule, key, value] of svg.matchAll(/\.([\w-]+)\{([\w-]+):([^;}]+);?\}/g)) svg = svg.replaceAll(`class="${rule}"`, `${key}="${value}"`);
  svg = svg.replace(/<style>.*?<\/style>|<title>.*?<\/title>/gs, '').replace(' role="img"', '');
  if (color) svg = svg.replace('<svg ', `<svg fill="${color}" `);
  if (box) svg = svg.replace(/viewBox="[^"]+"/, `viewBox="${box}"`);
  return picture(svg, 'logo');
};
const tree = core.treeFromSeed(core.phraseToSeed(core.SAMPLE.phrase));
const samples = ['BTC Bitcoin', 'ETH Ethereum', 'SOL Solana', 'TRX Tron'].map((id) => { const net = core.findNetwork(id); const form = net.hrp ? 'segwit' : core.formsOf(net)[0]; return `<li>${coin(id)}<b>${net.name}</b><code>${core.rowAt(tree, net, form, core.fillPath(core.pathTemplate(net, form))).address}</code></li>`; });
const ether = core.rowAt(tree, core.findNetwork('ETH Ethereum'), 'legacy', "m/44'/60'/0'/0/0");
const wall = ['BTC Bitcoin', 'ETH Ethereum', 'SOL Solana', 'TRX Tron', 'XRP Ripple', 'LTC Litecoin', 'DOGE Dogecoin', 'BCH Bitcoin Cash', 'BSC Binance Smart Chain', 'ATOM Cosmos Hub', 'XLM Stellar', 'ONE Harmony', 'DASH Dash', 'ZEC Zcash', 'XTZ Tezos', 'NEAR NEAR', 'SUI Sui', 'APT Aptos', 'TIA Celestia', 'INJ Injective', 'FIL Filecoin', 'VET VeChain', 'ETC Ethereum Classic', 'RVN Ravencoin'];
mkdirSync(`${root}/site`, { recursive: true });
const SITE_URL = 'https://dahraf.github.io/V4Seed/';
const helpFile = (slug, i) => `help${slug ? `-${slug}` : ''}${i ? '-en' : ''}.html`;
// The sign of each help page. A network shows its own logo.
const HELP_SIGNS = { 'zero-balance': 'wallet', 'missing-word': 'repair', passphrase: 'lock', keystore: 'metamask', scams: 'warn', electrum: 'terms', 'backup-parts': 'shares', cardano: 'ADA Cardano', ton: 'TON TON', polkadot: 'DOT Polkadot', algorand: 'ALGO Algorand', monero: 'XMR Monero', lightning: 'bolt', compare: 'scale', 'word-order': 'order', 'unknown-coin': 'assets', 'damaged-key': 'fixkey', 'password-strength': 'meter', bep2: 'BSC Binance Smart Chain' };
const helpSign = (slug) => (LOGOS[HELP_SIGNS[slug]] ? coin(HELP_SIGNS[slug]) : sign(HELP_SIGNS[slug] ?? 'help'));
const FAQ_SIGNS = ['terms', 'wallet', 'find', 'path', 'check', 'apple', 'heart'];
const guide = (slug, i) => `<a href="${helpFile(slug, i)}">${helpSign(slug)}<span>${HELP[slug][i].title}</span></a>`;
const guides = (i) => HELP_GROUPS.map(([name, slugs]) => `<div class="panel"><h3>${name[i]}</h3><ul>${items(slugs.map((slug) => guide(slug, i)))}</ul></div>`).join('');
// Next to a help page: the other pages of its group.
const related = (i, but) => items([...HELP_GROUPS.find(([, slugs]) => slugs.includes(but))[1].filter((slug) => slug !== but).map((slug) => guide(slug, i)), `<a href="${helpFile('', i)}">${sign('help')}<span>${HELP_ALL[i]}</span></a>`]);
for (const [i, file, lang, dir] of [[0, 'index.html', 'fa', 'rtl'], [1, 'en.html', 'en', 'ltr']]) {
  const number = (n) => n.toLocaleString(lang);
  const t = (k) => { const v = SITE[k] ?? TEXT[k]; if (!v) throw Error(`no text: ${k}`); return v[i]; };
  const open = (k) => (['bep2', 'check'].includes(k) ? `${k}.html${i ? '#en' : ''}` : `v4seed.html#${k}${i ? ',en' : ''}`);
  const needs = t('needs');
  const others = GROUPS.flatMap(([, jobs]) => jobs).filter((k) => k !== 'trust' && !needs.some(([n]) => n === k)); // this page has its own part about trust
  // Pieces of the tool itself, made from its sample words.
  const shots = [
    `<div class="is">${coin('ETH Ethereum')}Ethereum</div><code>${ether.address}</code>`,
    `<span class="lockline">${line(UNLOCKED)}${t('pillOff')}</span><ol class="plate">${items(core.SAMPLE.phrase.split(' ').slice(0, 6).map((w, n) => `<span>${n + 1}</span>${w}`))}</ol>`,
    `<code>${ether.path}</code><ol class="path">${items(core.explainPath(ether.path).map(([step, name]) => `<b>${step}</b><span>${t('steps')[name]}</span>`))}</ol>`,
  ];
  const words = {
    LANG: lang, DIR: dir, CSP: siteCsp, HASH: sum, selfFile: file, otherFile: i ? 'index.html' : 'en.html', otherLang: i ? 'fa' : 'en',
    size: SITE.size[i](number(Math.round(Buffer.byteLength(html) / 1024))), toolHash: i ? '#en' : '', steps: items(t('useSteps')), fastSteps: items(t('fastSteps')), checkTitle: t('tCheck'), tWhatList: marked(t('tWhatList'), 'yes'), tNotList: marked(t('tNotList'), 'no'),
    downIcon: line('M16 4v17M9 15l7 7 7-7M5 28h22'), netsTitle: t('nets')(number(NETWORKS.length)), addresses: samples.join(''), wall: items(wall.map((id) => coin(id) + core.findNetwork(id).name)),
    proofsMore: t('proofMoreList').map(([name, what]) => `<li><span class="badge">${logo(name, CHECK)}</span><div><b><bdi>${name}</bdi></b><span>${what}</span></div></li>`).join(''),
    proofs: t('proofList').map(([name, what, figure, unit, text]) => `<li><span class="badge">${logo(name, LOCK)}</span><div><h3><bdi>${name}</bdi></h3><span>${what}</span></div><p class="result"><b>${figure}</b>${unit}</p><p>${text}</p></li>`).join(''),
    plate: core.SAMPLE.phrase.split(' ').map((w, n) => `<li><span>${n + 1}</span>${w}</li>`).join(''),
    jobs: items(others.map((k) => `<a href="${open(k)}">${line(ICONS[k])}<span><b>${t(k)}</b><small>${[TEXT[k + 'Text'][i]].map((x) => (typeof x === 'function' ? x(number(NETWORKS.length)) : x))[0]}</small></span></a>`)),
    needs: items(needs.map(([k, name, note], n) => `<a href="${open(k)}"${n ? '' : ' class="first"'}>${line(ICONS[k])}<span><b>${name}</b><small>${note}</small></span>${n ? '' : `<i>${t('begin')}</i>`}</a>`)),
    donateSection: DONATIONS.length ? `<section id="donate">${sign('heart')}<div><h2>${DONATE_TEXT.homeTitle[i]}</h2><p>${DONATE_TEXT.homeText[i]}</p></div><a href="donate.html${i ? '#en' : ''}">${DONATE_TEXT.homeLink[i]}</a></section>\n` : '',
    donateItem: DONATIONS.length ? `<li><a href="donate.html${i ? '#en' : ''}">${sign('heart')}${DONATE_TEXT.footLink[i]}</a></li>` : '',
modeList: items(t('modes').map(([mark, name, kind, rows], n) => `${sign(mark)}<h3>${name}</h3><p>${kind}</p><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><a href="${[`v4seed.html${i ? '#en' : ''}`, 'v4seed.html" download="v4seed.html', `app.html${i ? '#en' : ''}`][n]}">${name}</a>`)),
    helpTitle: HELP_TITLE[i], guidesList: guides(i), helpAsk: HELP_ASK[i],
    onlineIcon: line(ICONS.check), offlineIcon: line(CLOSED),
    comma: i ? ',' : '،', versionNumber: number(Number(VERSION)),
    how: items(t('how').map(([name, text], n) => `<div class="shot" aria-hidden="true">${shots[n]}</div><b>${number(n + 1)}. ${name}</b><p>${text}</p>`)),
    faq: t('faq').map(([q, a], n) => `<details><summary>${sign(FAQ_SIGNS[n] ?? 'help')}${q}</summary><p>${a}</p></details>`).join(''),
  };
  writeFileSync(`${root}/site/${file}`, readFileSync(`${root}/src/site.html`, 'utf8').replace(/%sign:([\w-]+)%/g, (_, k) => sign(k)).replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)).replace('/*CSS*/', () => siteCss));
}
// One help page per problem, and their list. No script, like the home page.
for (const i of [0, 1]) for (const [slug, pair] of [['', null], ...Object.entries(HELP)]) {
  const t = (k) => (SITE[k] ?? TEXT[k])[i];
  const h = pair?.[i];
  const [job, name] = h?.button ?? [];
  const words = {
    LANG: i ? 'en' : 'fa', DIR: i ? 'ltr' : 'rtl', CSP: siteCsp, SITE: SITE_URL, selfFile: helpFile(slug, i), otherFile: helpFile(slug, 1 - i), otherLang: i ? 'fa' : 'en', home: i ? 'en.html' : './', helpFile: helpFile('', i), helpTitle: HELP_TITLE[i], toolHash: i ? '#en' : '',
    titleSign: slug ? helpSign(slug) : sign('help'), title: h?.title ?? HELP_TITLE[i], lead: h?.lead ?? HELP_LEAD[i],
    kind: h ? 'article' : 'list', body: h ? h.parts.map(([head, text]) => `<section><h2>${head}</h2>${Array.isArray(text) ? `<ol class="steps">${items(text)}</ol>` : `<p>${text}</p>`}</section>`).join('\n') + `\n<section><a class="go" href="${job === 'bep2' ? `bep2.html${i ? '#en' : ''}` : `v4seed.html#${job}${i ? ',en' : ''}`}">${ICONS[job] ? sign(job) : ''}${name}</a></section>` : `<section class="guides">${guides(i)}</section>`,
    more: h ? `<aside class="panel"><h2>${HELP_MORE[i]}</h2><ul>${related(i, slug)}</ul></aside>\n` : '',
  };
  writeFileSync(`${root}/site/${helpFile(slug, i)}`, readFileSync(`${root}/src/help.html`, 'utf8').replace(/%sign:([\w-]+)%/g, (_, k) => sign(k)).replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)).replace('/*CSS*/', () => siteCss));
}
writeFileSync(`${root}/site/v4seed.html`, html);
copyFileSync(`${root}/docs/cover.png`, `${root}/site/cover.png`);
writeFileSync(`${root}/site/licenses.txt`, readFileSync(`${root}/THIRD-PARTY-LICENSES.txt`));
writeFileSync(`${root}/site/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);
writeFileSync(`${root}/site/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'en.html', 'app.html', 'bep2.html', 'check.html', ...['', ...Object.keys(HELP)].flatMap((slug) => [helpFile(slug, 0), helpFile(slug, 1)])].map((f) => `<url><loc>${SITE_URL}${f}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${root}/site/SHA256SUMS`, `${sum}  v4seed.html\n`);
// The two pages with network access. They have no field for a secret, and they are not part of v4seed.html.
const onlineCss = css + readFileSync(`${root}/src/bep2-page.css`, 'utf8');
writeFileSync(`${root}/site/bep2.html`, await page('bep2-page.js', 'bep2-page.html', onlineCss, 'https://mainnet-token-recover-api.bnbchain.org'));
writeFileSync(`${root}/site/check.html`, await page('check-page.js', 'check-page.html', onlineCss, (await import('./src/check.js')).HOSTS.join(' ')));
// The donation page has its own copy button, so the home page stays without any script. It connects to nothing.
if (DONATIONS.length) writeFileSync(`${root}/site/donate.html`, await page('donate-page.js', 'donate-page.html', onlineCss, "'none'"));
else rmSync(`${root}/site/donate.html`, { force: true });
// Installing on a phone: app.html asks, sw.js keeps checked copies of these files and of nothing else. v4seed.html knows nothing of it.
writeFileSync(`${root}/site/app.html`, await page('install-page.js', 'install-page.html', onlineCss, "'none'", ["worker-src 'self'", "manifest-src 'self'", "img-src 'self'"]));
writeFileSync(`${root}/site/app.webmanifest`, JSON.stringify({ name: 'V4Seed', short_name: 'V4Seed', id: './app.html', start_url: './app.html', scope: './', display: 'standalone', background_color: '#dfe2e4', theme_color: '#26292d', icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }));
for (const n of [180, 192, 512]) copyFileSync(`${root}/src/icons/icon-${n}.png`, `${root}/site/icon-${n}.png`);
const files = Object.fromEntries(['v4seed.html', 'app.html', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map((f) => [f, createHash('sha256').update(readFileSync(`${root}/site/${f}`)).digest('hex')]));
writeFileSync(`${root}/site/sw.js`, readFileSync(`${root}/src/sw.js`, 'utf8').replace("'%FILES%'", () => JSON.stringify(files)).replace('%VERSION%', createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16)));
