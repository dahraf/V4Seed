// Usage: bun build.js   -> writes v4seed.html, SHA256SUMS and the website copy in site/
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = import.meta.dir;
const { IN_MENU, LANGS, siteFile } = await import('./src/lang.js');
const { BRAND_LOGOS, LOGOS, TEST_LOGOS, logoFile } = await import('./src/logos.js');
const pictures = Object.fromEntries([...new Set(Object.values(LOGOS))].map((k) => [k, readFileSync(`${root}/vendor/${logoFile(k)}`, 'utf8').trim()]));
// Full license texts: `inside` for everything that is part of the pages, `shown` for logos the website only shows.
const license = ([name, file]) => [name, readFileSync(`${root}/${file}`, 'utf8').trim()];
const inside = [['V4Seed', 'LICENSE'], ['iancoleman/bip39', 'vendor/iancoleman-bip39/LICENSE'], ['flag-icons', 'vendor/flag-icons/LICENSE'], ['noble-hashes', 'vendor/noble-hashes/LICENSE'], ['noble-curves', 'vendor/noble-curves/LICENSE'], ['noble-ciphers', 'vendor/noble-ciphers/LICENSE'], ['scure-base', 'vendor/scure-base/LICENSE'], ['scure-bip32', 'vendor/scure-bip32/LICENSE'], ['scure-bip39', 'vendor/scure-bip39/LICENSE'], ['qr', 'vendor/qr/LICENSE-MIT'], ['scure-sr25519', 'vendor/scure-sr25519/LICENSE'], ['bip32ed25519', 'vendor/bip32ed25519/LICENSE'], ['slip39-js', 'vendor/slip39-js/LICENSE'], ['Electrum (old word list)', 'vendor/electrum/LICENCE'], ['aez', 'vendor/aez/LICENSE'], ['monero-python (word list)', 'vendor/monero-python/LICENSE.txt'], ['groestl-hash-js', 'vendor/groestl-hash-js/LICENSE'], ['web3icons', 'vendor/web3icons/LICENCE'], ['cryptocurrency-icons', 'vendor/cryptocurrency-icons/LICENSE.md'], ['simple-icons', 'vendor/simple-icons/LICENSE.md'], ['devicon', 'vendor/devicon/LICENSE'], ['Vazirmatn', 'vendor/vazirmatn/OFL.txt'], ['browser-logos', 'vendor/browser-logos/LICENSE.txt'], ['vscode-codeql', 'vendor/vscode-codeql/LICENSE.md'], ['semgrep', 'vendor/semgrep/LICENSE'], ['openssf-artwork', 'vendor/openssf-artwork/LICENSE'], ['lighthouse', 'vendor/lighthouse/LICENSE'], ['zizmor', 'vendor/zizmor/LICENSE']].map(license);
// Only on the home page of the website, not in v4seed.html.
const shown = [['three.js (page “learn” only)', 'vendor/three/LICENSE']].map(license);
const { DONATIONS } = await import('./src/donate.js');
const donated = Object.fromEntries(DONATIONS.flatMap((d) => [d.logo, ...d.coins.map(([, logo]) => logo)]).filter(Boolean).map((k) => [k, readFileSync(`${root}/vendor/${logoFile(k)}`, 'utf8').trim()]));
// Logos of services, systems and wallets, without names and with their colour.
const brands = Object.fromEntries(Object.entries(BRAND_LOGOS).map(([k, [file, color]]) => {
  const svg = readFileSync(`${root}/vendor/${file}`, 'utf8').trim().replace(/<title>.*?<\/title>/gs, '').replace(' role="img"', '').replace(/<svg([^>]*)>/, (_, a) => `<svg${a.replace(/ (width|height)="[^"]*"/g, '')}>`);
  return [k, !color ? svg : svg.includes('fill="black"') ? svg.replaceAll('fill="black"', `fill="${color}"`) : svg.replace('<svg ', `<svg fill="${color}" `)];
}));
// Logos of the tests, for the page about them on the website and in the tool. The policy blocks style rules inside a picture, so they become attributes.
const tests = Object.fromEntries(Object.entries(TEST_LOGOS).map(([name, [file, color, box]]) => {
  let svg = readFileSync(`${root}/vendor/${file}`, 'utf8').trim();
  for (const [, rule, key, value] of svg.matchAll(/\.([\w-]+)\{([\w-]+):([^;}]+);?\}/g)) svg = svg.replaceAll(`class="${rule}"`, `${key}="${value}"`);
  svg = svg.replace(/<style>.*?<\/style>|<title>.*?<\/title>/gs, '').replace(' role="img"', '');
  if (color) svg = svg.replace('<svg ', `<svg fill="${color}" `);
  if (box) svg = svg.replace(/viewBox="[^"]+"/, `viewBox="${box}"`);
  return [name, svg];
}));
// The logos of the networks in the picture of the home page.
const { default: STORY } = await import('./src/story.js');
const homeLogos = Object.fromEntries(STORY.nets.map((n) => [n.k, pictures[LOGOS[n.id]]]));
const values = { pictures, 'home-logos': homeLogos, brands, tests, licenses: inside, 'donation-pictures': donated };
const plugin = { name: 'values', setup(b) { b.onResolve({ filter: /^(pictures|brands|tests|licenses|donation-pictures|home-logos)$/ }, (x) => ({ path: x.path, namespace: 'values' })); b.onResolve({ filter: /^three$/ }, () => ({ path: `${root}/vendor/three/build/three.module.js` })); b.onResolve({ filter: /^crypto$/ }, () => ({ path: `${root}/src/slip39-crypto.js` })); b.onLoad({ filter: /.*/, namespace: 'values' }, (x) => ({ contents: `export default ${JSON.stringify(values[x.path])}`, loader: 'js' })); } };
// The font is inside the page, so nothing is fetched. font-src data: allows only that.
const font = `@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(`${root}/vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2`).toString('base64')})}`;
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
// One self-contained page. The policy lets it run only its own script and style, and reach only `connect`.
async function page(entry, template, css, connect, more = [], minify = false, first = '') {
  const out = await Bun.build({ entrypoints: [`${root}/src/${entry}`], target: 'browser', format: 'iife', minify, plugins: [plugin] });
  if (!out.success) { console.error(out.logs); process.exit(1); }
  const js = '\n' + (await out.outputs[0].text()).replaceAll('</script', '<\\/script') + '\n';
  const csp = ["default-src 'none'", `script-src ${hash(js)}${first && ` ${hash(first)}`}`, `style-src ${hash(css)}`, 'font-src data:', `connect-src ${connect}`, ...more, ...(more.some((x) => x.startsWith('img-src')) ? [] : ['img-src data:']), "form-action 'none'", "base-uri 'none'"].join('; ');
  return readFileSync(`${root}/src/${template}`, 'utf8').replace('%CSP%', () => csp).replace('<!--icon-->', () => TAB_ICON).replace('<!--logo-->', () => MARK).replace('<!--move-->', () => LANGS.map((l, i) => `<div class="move" lang="${l.id}">${move(i)}</div>`).join('')).replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
}
const MARK = '<svg viewBox="4 3 92 92" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke="currentColor"><path d="M10 22L40 84M70 22V84" stroke-width="11"/><path d="M47.7 68H83" stroke-width="10"/></g><path class="link" d="M40 84L70 22" stroke-width="11"/></svg>'; // the logo of V4, as in V4Hub
// The icon in the tab of the browser: the logo on our blue, as a data address, so that nothing is loaded for it. img-src data: is in the CSP of every page for it.
const TAB_ICON = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(MARK.replace('viewBox="4 3 92 92" ', 'xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4.5 101 101" ').replace('<g stroke="currentColor">', '<rect x="-4" y="-4.5" width="101" height="101" rx="22" fill="#12307f"/><g stroke="#fff">').replace('class="link"', 'stroke="#8fb0ff"'))}">`;
const css = '\n' + font + '\n' + readFileSync(`${root}/src/style.css`, 'utf8');
const html = await page('app.js', 'index.html', css, "'none'");
writeFileSync(`${root}/v4seed.html`, html);
const sum = createHash('sha256').update(html).digest('hex');
writeFileSync(`${root}/SHA256SUMS`, `${sum}  v4seed.html\n`);
console.log(sum, (html.length / 1024).toFixed(0) + ' KB');

const licenses = [...inside, ...shown].map(([name, text]) => `${'='.repeat(72)}\n${name}\n${'='.repeat(72)}\n\n${text}\n`).join('\n');
writeFileSync(`${root}/THIRD-PARTY-LICENSES.txt`, `Written by build.js. Everything V4Seed contains or shows, with the full license texts.\n\n${licenses}`);

// The website copy: introduction in every language next to the same file. Not committed; see .github/workflows/site.yml.
const { HELP, HELP_ALL, HELP_ASK, HELP_GROUPS, HELP_LEAD, HELP_MORE, HELP_TITLE } = await import('./src/help-text.js');
const { ABOUT, HOME, LEARN, TEXT, SITE, DONATE_TEXT, INSTALL_TEXT, CHAIN_TEXT, versionIn } = await import('./src/text.js');
const { NETWORKS } = await import('./src/networks.js');
const { GROUPS, ICONS, SIGNS, LOCK, CHECK, ALL, HOUSE, MENU, CROSS, SUN, MOON } = await import('./src/icons.js');
const { treeArt, HELP_ART } = await import('./src/tree-art.js');
// The blocks under the signs come from style.css, the menu of a phone from site.css.
const cubes = css.split('\n').filter((l) => /^(\[data-g=|\.cube[ {]|\.proof[ ,{]|\.more[ {]|\.badge|\.result|\.also|@media \(min-width:48rem\)\{\.proof|\.langs|\.draft|\.theme)/.test(l)).join('\n') + '\n';
const siteCss = '\n' + cubes + css.split('\n').filter((l) => /^(@font-face|:root|@media \(prefers-color-scheme:dark\)\{:root)/.test(l)).join('\n') + '\n' + readFileSync(`${root}/src/site.css`, 'utf8');
// Light and dark, and the language of the first page. In front of everything else, so that a page never flashes.
const themeBuild = await Bun.build({ entrypoints: [`${root}/src/theme-page.js`], target: 'browser', format: 'iife', minify: true, plugins: [plugin] });
if (!themeBuild.success) { console.error(themeBuild.logs); process.exit(1); }
const themeJs = (await themeBuild.outputs[0].text()).trim().replaceAll('</script', '<\\/script');
const policy = (script) => ["default-src 'none'", `script-src ${[themeJs, script].filter(Boolean).map(hash).join(' ')}`, `style-src ${hash(siteCss)}`, 'font-src data:', 'img-src data:', "form-action 'none'", "base-uri 'none'"].join('; ');
const siteCsp = policy('');
const items = (list) => list.map((x) => `<li>${x}</li>`).join('');
const line = (d) => `<svg class="line" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
const themeSigns = line(SUN) + line(MOON);
// A picture inside the page. Its ids get a number of their own, so that gradients do not mix.
let copies = 0;
const picture = (svg, name) => { const mark = `-${++copies}`; return svg.replace(/<\?xml[^>]*>/, '').replace(/ id="([^"]+)"/g, ` id="$1${mark}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${mark})`).replace(/href="#([^"]+)"/g, `href="#$1${mark}"`).replace('<svg ', `<svg class="${name}" aria-hidden="true" `); };
// The same signs and logos as sign() in draw.js, as text.
const sign = (name) => (brands[name] ? picture(brands[name], 'sign brand') : line(SIGNS[name] ?? ICONS[name]).replace('class="line"', 'class="sign"'));
const marked = (list, name) => list.map((x) => `<li>${sign(name)}<span>${x}</span></li>`).join('');
const coin = (id) => picture(pictures[LOGOS[id]], 'coin');
const logo = (name, other) => (tests[name] ? picture(tests[name], 'logo') : line(other));
mkdirSync(`${root}/site`, { recursive: true });
const SITE_URL = 'https://dahraf.github.io/V4Seed/';
const helpFile = (slug, i) => siteFile(`help${slug ? `-${slug}` : ''}`, i);
// The sign of each help page. A network shows its own logo.
const HELP_SIGNS = { 'zero-balance': 'wallet', 'missing-word': 'repair', passphrase: 'lock', keystore: 'metamask', scams: 'warn', electrum: 'terms', 'backup-parts': 'shares', cardano: 'ADA Cardano', ton: 'TON TON', polkadot: 'DOT Polkadot', algorand: 'ALGO Algorand', monero: 'XMR Monero', lightning: 'bolt', compare: 'scale', 'word-order': 'order', 'unknown-coin': 'assets', 'damaged-key': 'fixkey', 'password-strength': 'meter', 'weak-words': 'bug', blockchain: 'link', bep2: 'BSC Binance Smart Chain' };
const helpSign = (slug) => (LOGOS[HELP_SIGNS[slug]] ? coin(HELP_SIGNS[slug]) : sign(HELP_SIGNS[slug] ?? 'help'));
const guide = (slug, i) => `<a href="${helpFile(slug, i)}">${helpSign(slug)}<span>${HELP[slug][i].title}</span></a>`;
const colourOf = (name) => ({ 'Words and passwords': 'gFix', 'Balance, keys and files': 'gMake' })[name[1]] ?? 'gExpert';
const groupOf = (slug) => colourOf(HELP_GROUPS.find(([, slugs]) => slugs.includes(slug))[0]);
const guides = (i) => HELP_GROUPS.map(([name, slugs]) => `<div class="panel" data-g="${colourOf(name)}"><h3>${name[i]}</h3><ul>${items(slugs.map((slug) => guide(slug, i)))}</ul></div>`).join('');
// Next to a help page: the other pages of its group.
const related = (i, but) => items([...HELP_GROUPS.find(([, slugs]) => slugs.includes(but))[1].filter((slug) => slug !== but).map((slug) => guide(slug, i)), `<a href="${helpFile('', i)}">${sign('guide')}<span>${HELP_ALL[i]}</span></a>`]);
// The language in the address of a page that draws itself.
const inHash = (i) => `#${LANGS[i].id}`;
// The menu of languages: the same page in the others. It opens without a script.
const langs = (name, now) => `<details class="langs"><summary title="${LANGS[now].name}">${sign(LANGS[now].flag)}<span>${LANGS[now].name}</span></summary><ul>${IN_MENU.map((l) => `<li><a href="${siteFile(name, LANGS.indexOf(l))}" lang="${l.id}" hreflang="${l.id}"${l === LANGS[now] ? ' aria-current="true"' : ''}>${sign(l.flag)}${l.name}</a></li>`).join('')}</ul></details>`;
const alternates = (name) => LANGS.map((l, i) => `<link rel="alternate" hreflang="${l.id}" href="${SITE_URL}${name === 'index' && i === 1 ? '' : siteFile(name, i)}">`).join('\n') + (name === 'index' ? `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}">` : '');
const draft = (name, i) => (LANGS[i].draft ? `<p class="draft">${sign('chat')}${LANGS[i].draft[0]} <a href="${siteFile(name, 1)}">${LANGS[i].draft[1]}</a>.</p>` : '');
const aboutFile = (i) => siteFile('about', i);
const open = (k, i) => (['bep2', 'check'].includes(k) ? `${k}.html${inHash(i)}` : `v4seed.html#${k},${LANGS[i].id}`);
// The end of the help pages and of the page about the project.
const siteFoot = (i) => `<footer><div class="in"><a class="brand" href="${siteFile('index', i)}" dir="ltr" aria-label="V4Seed">${MARK}<b>V4 Seed</b></a><p class="never">${TEXT.neverAsk[i]}</p><ul>${items([
  `<a href="${aboutFile(i)}#contact">${sign('chat')}${TEXT.contact[i]}</a>`,
  `<a href="https://github.com/dahraf/V4Seed" target="_blank" rel="noopener noreferrer">${sign('github')}GitHub</a>`, `<a href="app.html${inHash(i)}">${sign('phone')}${TEXT.siteInstall[i]}</a>`, `<a href="${aboutFile(i)}">${sign('trust')}${ABOUT.nav[i]}</a>`, `<a href="licenses.txt">${sign('license')}${TEXT.licenses[i]}</a>`])}${donateItem(i)}</ul><p>${TEXT.version[i]} ${versionIn(i)}. ${TEXT.footer[i]}</p></div></footer>`;
// The first three Bitcoin blocks, on the help page about the blockchain.
const chainDemo = (i) => `<section class="card" data-g="gMake"><h2 class="head"><i class="cube">${sign('hash')}</i>${CHAIN_TEXT.title[i]}</h2><p id="chain-state" role="status">${CHAIN_TEXT.whole[i]}</p><button type="button" id="tamper" class="go">${CHAIN_TEXT.tamper[i]}</button><ol id="blocks">${STORY.blocks.map((b, n) => `${n ? '<li class="joint" aria-hidden="true"></li>' : ''}<li class="block"${n ? '' : ' id="first"'}><h3>${CHAIN_TEXT.block[i](b.n.toLocaleString(LANGS[i].num))}</h3><dl><dt>${CHAIN_TEXT.prev[i]}</dt>${n ? `<dd>${b.prev}</dd>` : `<dd class="none">${CHAIN_TEXT.none[i]}</dd>`}<dt>Nonce</dt><dd${n ? '' : ' id="nonce"'}>${b.nonce}</dd><dt>Hash</dt><dd${n ? '' : ' id="hash"'}>${b.hash}</dd></dl></li>`).join('')}</ol></section>`;
// The menu of the website on a phone. It opens without a script.
const menuList = (i) => items([[siteFile('index', i), HOUSE, TEXT.siteHome[i], 'gStart'], [`${siteFile('index', i)}#jobs`, ALL, HOME.navAll[i], 'gFix'], [siteFile('learn', i), ICONS.terms, HOME.navLearn[i], 'gMake'], [helpFile('', i), SIGNS.guide, TEXT.siteHelp[i], 'gMake'], [`app.html${inHash(i)}`, SIGNS.phone, TEXT.siteInstall[i], 'gFix'], [aboutFile(i), SIGNS.trust ?? ICONS.trust, ABOUT.nav[i], 'gLearn'], [`${aboutFile(i)}#contact`, SIGNS.chat, TEXT.contact[i], 'gLearn'], ...(DONATIONS.length ? [[`donate.html${inHash(i)}`, SIGNS.heart, DONATE_TEXT.footLink[i], 'gExpert']] : [])].map(([href, d, name, g]) => `<a href="${href}" data-g="${g}"><i class="cube">${line(d)}</i><span>${name}</span></a>`));
// The same links on top of every page of the website. The home page shows its own part about safety instead of its tools, which have the button.
const headNav = (i, here) => [[siteFile('learn', i), HOME.navLearn[i]], here ? ['#safe', HOME.navSafe[i]] : [`${siteFile('index', i)}#jobs`, SITE.navJobs[i]], [helpFile('', i), SITE.navHow[i]], [`app.html${inHash(i)}`, TEXT.siteInstall[i], 1], ...(here ? [] : [[aboutFile(i), SITE.navTrust[i]]]), [`${aboutFile(i)}#contact`, TEXT.contact[i], 1], ...(DONATIONS.length ? [[`donate.html${inHash(i)}`, TEXT.siteGive[i]]] : [])].map(([href, name, wide]) => `<a${wide ? ' class="wide"' : ''} href="${href}">${name}</a>`).join('');
// The questions of the page that teaches. Each answer is a picture of few words with the way to go on.
const goTo = (k, i) => (k[0] === '#' ? siteFile('index', i) + k : k === 'about' ? aboutFile(i) : k.startsWith('help-') ? helpFile(k.slice(5), i) : open(k, i));
const face = (k) => (k === 'btc' ? coin('BTC Bitcoin') : sign(k));
const questions = (i) => LEARN.faq[i].map(([group, g, list], a) => `<div class="ask" data-g="${g}"><h3>${group}</h3>${list.map(([q, mark, answer, tiles, more, to, name], b) => `<details name="faq"${a + b ? '' : ' open'}><summary><i class="cube">${face(mark)}</i>${q}</summary><div class="ans"><p class="big">${answer}</p><ul>${tiles.map(([m, x, y, state]) => `<li class="${state}">${face(m)}<div><b><bdi>${x}</bdi></b><span>${y}</span></div></li>`).join('')}</ul>${more ? `<p>${more}</p>` : ''}<a class="btn" href="${goTo(to, i)}">${name}</a></div></details>`).join('')}</div>`).join('');
const donateItem = (i) => (DONATIONS.length ? `<li><a href="donate.html${inHash(i)}">${sign('heart')}${DONATE_TEXT.footLink[i]}</a></li>` : '');
// A token leaves the chain that is switched off, for the one that runs.
const chain = (y, color, link) => [0, 1, 2, 3, 4].map((n) => `${n ? `<path d="M${n * 78 - 14} ${y + 22}h34" stroke="${link}" stroke-width="5"/>` : ''}<rect x="${20 + n * 78}" y="${y}" width="44" height="44" rx="7" fill="${color}"/>`).join('');
const move = (i) => `<svg class="moving" viewBox="0 0 400 214" direction="ltr" role="img" aria-label="${SITE.moveLabel[i]}"><text x="20" y="28">BNB Beacon Chain</text><text class="dim" x="380" y="28" text-anchor="end">${SITE.oldChain[i]}</text>${chain(40, '#33416f', '#26325a')}${chain(148, '#f3ba2f', '#fff0c2').replace(/fill="#f3ba2f"\/>$/, 'fill="#f3ba2f" class="fresh"/>')}<text x="20" y="138">BNB Smart Chain</text><text class="lit" x="380" y="138" text-anchor="end">${SITE.newChain[i]}</text><g class="run">${picture(pictures[LOGOS['BSC Binance Smart Chain']], 'token').replace('<svg ', '<svg x="26" y="46" width="32" height="32" ')}</g></svg>`;
const frontCss = (file) => '\n' + font + '\n' + cubes + readFileSync(`${root}/src/site.css`, 'utf8').split('\n').filter((l) => /^(\.menu|@media \(hover:hover\)\{\.menu)/.test(l)).join('\n') + '\n' + readFileSync(`${root}/src/${file}`, 'utf8');
const home = await page('home.js', 'home.html', frontCss('home.css'), "'none'", [], true, themeJs);
const learn = await page('learn.js', 'learn.html', frontCss('learn.css'), "'none'", [], true, themeJs);
// The logos on the home page stand in it once, as pictures: the cards use them, and the script draws them into the scene.
const { BACK, TRY, toolCards } = await import('./src/home-tools.js');
const { TRIES } = await import('./src/home-data.js');
const { SERVICES } = await import('./src/check.js');
const { WAYS } = await import('./src/trace.js');
const TRY_NAMES = { bnb: 'BNB', xrp: 'XRP', atom: 'Cosmos' };
const coinDefs = `<svg width="0" height="0" class="coins" aria-hidden="true"><defs>${TRY.map((k) => `<image id="c-${k}" width="24" height="24" href="data:image/svg+xml;base64,${Buffer.from(homeLogos[k].replace(/<svg [^>]*>/, (x) => x.replace(/ (width|height)="[^"]*"/g, '').replace('<svg', '<svg width="1024" height="1024"'))).toString('base64')}"${k === 'bnb' ? ' clip-path="inset(0 round 6px)"' : ''}/>`).join('')}</defs></svg>`;
const coinOf = (k) => `<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><use href="#c-${k}"/></svg>`;
const pair = ([name, text]) => `<b>${name}</b>${text}`;
const CHEVRON_DOWN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
// The four steps of the scroll: [texts, number for them, tool, with words or online].
const stepsOf = (i, number) => [['repair', 'repair'], ['find', 'find', NETWORKS.length], ['trace', 'check', WAYS.length, 1], ['risk', 'check', 0, 1]].map(([k, job, n, online]) => {
  const all = HOME[k][i].map((x) => (typeof x === 'function' ? x(number(n)) : x)), [head, text] = all, [go, picture] = all.slice(-2), note = all.length > 4 ? all[2] : '';
  return `<section class="step"><div class="t"><p class="k${online ? ' on' : ''}">${HOME[online ? 'online' : 'own'][i]}</p><h2>${head}</h2><p>${text}</p>${note && `<p class="small">${note}</p>`}<div class="act"><a class="btn" href="${open(job, i)}">${go}</a><p>${HOME[online ? 'onlineNote' : 'ownNote'][i]}</p></div>${k === 'find' ? `<p class="more-on"><a href="${siteFile('learn', i)}">${sign('terms')}${HOME.learnGo[i]}</a></p>` : ''}<p class="sr">${picture}</p></div></section>`;
}).join('\n');
const fill = (html, words, t) => { const [head, script = ''] = html.split('<script>\n'); return head.replace(/%sign:([\w-]+)%/g, (_, k) => sign(k)).replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)) + (script && '<script>\n' + script); };
for (const i of LANGS.keys()) {
  const { id: lang, dir, num } = LANGS[i], number = (n) => n.toLocaleString(num);
  const pick = (...from) => (k) => { const v = from.find((x) => x[k])?.[k]; if (!v?.[i]) throw Error(`no text: ${k}`); return v[i]; };
  const t = pick(HOME, SITE, TEXT), h = (k) => HOME[k][i];
  const tools = GROUPS.slice(0, 4).flatMap(([, jobs]) => jobs);
  const common = {
    LANG: lang, DIR: dir, tabIcon: TAB_ICON, HASH: sum, menuSign: line(MENU) + line(CROSS), menu: TEXT.menu[i], menuList: menuList(i), mark: MARK, toolHash: inHash(i), lang2: `,${LANGS[i].id}`, head: `<script>${themeJs}</script>`, themeSigns: themeSigns, helpFile: helpFile('', i), aboutFile: aboutFile(i), learnFile: siteFile('learn', i), helpTitle: HELP_TITLE[i], navGuide: SITE.navHow[i], nav: ABOUT.nav[i], home: siteFile('index', i),
    donateItem: donateItem(i), comma: LANGS[i].comma, versionNumber: versionIn(i),
  };
  const front = fill(home, {
    ...common, selfPath: i === 1 ? '' : siteFile('index', i), ask: '%ASK%', langs: langs('index', i), draft: draft('index', i), alternates: alternates('index'), headNav: headNav(i, true),
    draw: JSON.stringify(h('draw')).replaceAll('&', '&amp;').replaceAll('"', '&quot;'), door1: h('doors')[0][0], door1Say: h('doors')[0][1], door2: h('doors')[1][0], door2Say: h('doors')[1][1], facts: items(h('facts')), steps: stepsOf(i, number),
    haveQ: h('have')[0], haveLead: h('have')[1](...[tools, NETWORKS, WAYS, SERVICES].map((x) => number(x.length))), tools: coinDefs + toolCards(Object.fromEntries(['tools', 'draw', 'kinds', 'reads', 'have'].map((k) => [k, h(k)])), (k) => open(k, i), tools),
    ...Object.fromEntries(['tryQ', 'tryLead', 'trySample', 'tryNet'].map((k, n) => [k, h('tryIt')[n]])), tryNets: TRY.map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === 'btc'}">${coinOf(k)}<span>${TRY_NAMES[k] ?? STORY.nets.find((n) => n.k === k).name}</span></button>`).join(''),
    ...Object.fromEntries(['backQ', 'backYesName', 'backNoName'].map((k, n) => [k, h('back')[n]])), backYesList: h('backYes').map((x, n) => `<li>${BACK[n]}<span>${pair(x)}</span></li>`).join(''), backNoList: h('backNo').map((x, n) => `<li>${BACK[n + 4]}<span>${pair(x)}</span></li>`).join(''),
    ...Object.fromEntries(['scamQ', 'scamText', 'scamGo'].map((k, n) => [k, h('scam')[n]])), scamFile: helpFile('scams', i), ...Object.fromEntries(['waysQ', 'waysLead', 'waysRisk'].map((k, n) => [k, h('ways')[n]])),
    modeList: [1, 2, 0].map((n) => { const [, name, kind, rows] = SITE.modes[i][n]; return `<li${n === 1 ? ' class="best"' : ''}><h3>${kind}</h3><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><a class="btn${n === 1 ? '' : ' line'}" href="${[`v4seed.html${inHash(i)}`, 'v4seed.html" download="v4seed.html', `app.html${inHash(i)}`][n]}">${name}</a></li>`; }).join(''),
    ...Object.fromEntries(['safeQ', 'safeLead', 'safeGo', 'honest'].map((k, n) => [k, h('safe')[n]])), hashGrid: sum.match(/.{4}/g).map((x) => `<span>${x}</span>`).join(''), stepList: items(h('steps').map(pair)),
    askList: h('asks').map(([q, a], n) => `<details${n ? '' : ' open'}><summary>${q}${CHEVRON_DOWN}</summary><p>${a}</p></details>`).join(''),
  }, t);
  writeFileSync(`${root}/site/${siteFile('index', i)}`, front.replace('%ASK%', ''));
  if (i === 1) writeFileSync(`${root}/site/index.html`, front.replace('%ASK%', ' data-ask="yes"'));
  // How a wallet works: the tree that grows with the scroll.
  writeFileSync(`${root}/site/${siteFile('learn', i)}`, fill(learn, {
    ...common, selfPath: siteFile('learn', i), ask: '', langs: langs('learn', i), draft: draft('learn', i), alternates: alternates('learn'), treeArt: treeArt(), headNav: headNav(i),
    etherAddress: STORY.nets.find((n) => n.k === 'eth').a, etherKey: STORY.nets.find((n) => n.k === 'eth').priv,
    roundOne: LEARN.round[i](number(1)), word1: LEARN.word1[i](number(STORY.cand.length)), netsA: LEARN.netsA[i](number(NETWORKS.length)), faq: questions(i),
  }, pick(LEARN, HOME, SITE, TEXT)));
  // Who made it, what was checked and how to check it. No script.
  writeFileSync(`${root}/site/${aboutFile(i)}`, fill(readFileSync(`${root}/src/about.html`, 'utf8'), {
    ...common, headNav: headNav(i), CSP: siteCsp, SITE: SITE_URL, selfFile: aboutFile(i), langs: langs('about', i), draft: draft('about', i), alternates: alternates('about'), art: treeArt({ lit: 4 }), ...Object.fromEntries(ABOUT.checkSteps[i].flatMap(([name, text], n) => [[`check${n + 1}`, name], [`check${n + 1}Text`, text]])), reach: ABOUT.contactWays[i].map(([m, q, text, name], n) => `<li><i class="cube" data-g="${['gFix', 'gExpert', 'gMake'][n]}">${sign(n ? m : 'chat')}</i><h3>${q}</h3><p>${text}</p><a class="go" href="${['https://t.me/Dahraf_m', 'https://github.com/dahraf/V4Seed/issues', 'https://github.com/dahraf/V4Seed/security/advisories/new'][n]}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join(''), who: ABOUT.who[i].map(([m, name, text], n) => `<li><i class="cube" data-g="${['gStart', 'gExpert', 'gLearn'][n]}">${m === 'v4' ? MARK : sign(m)}</i><h3>${name}</h3><p>${text}</p></li>`).join(''), foot: siteFoot(i), tWhatList: marked(TEXT.tWhatList[i], 'yes'), tNotList: marked(TEXT.tNotList[i], 'no'),
    proofs: TEXT.proofList[i].map(([name, what, figure, unit, text]) => `<li><span class="badge">${logo(name, LOCK)}</span><div><h3><bdi>${name}</bdi></h3><span>${what}</span></div><p class="result"><b>${figure}</b> ${unit}</p><p>${text}</p></li>`).join(''),
    proofsMore: TEXT.proofMoreList[i].map(([name, what]) => `<li><span class="badge">${logo(name, CHECK)}</span><div><b><bdi>${name}</bdi></b><span>${what}</span></div></li>`).join(''),
  }, pick(ABOUT, SITE, TEXT)).replace('/*CSS*/', () => siteCss));
}
// One help page per problem, and their list. Only the page about the blockchain has a script, for its three blocks.
const demoBuild = await Bun.build({ entrypoints: [`${root}/src/blocks.js`], target: 'browser', format: 'iife', minify: true, plugins: [plugin] });
if (!demoBuild.success) { console.error(demoBuild.logs); process.exit(1); }
const demoJs = '\n' + (await demoBuild.outputs[0].text()).replaceAll('</script', '<\\/script') + '\n';
for (const i of LANGS.keys()) for (const [slug, pair] of [['', null], ...Object.entries(HELP)]) {
  const t = (k) => (SITE[k] ?? TEXT[k])[i];
  const h = pair?.[i];
  const [job, name] = h?.button ?? [];
  const words = {
    LANG: LANGS[i].id, DIR: LANGS[i].dir, tabIcon: TAB_ICON, head: `<script>${themeJs}</script>`, themeSigns, draft: draft(`help${slug ? `-${slug}` : ''}`, i), CSP: policy(h?.demo ? demoJs : ''), menuSign: line(MENU) + line(CROSS), menu: TEXT.menu[i], menuList: menuList(i), headNav: headNav(i), mark: MARK, foot: siteFoot(i), navGuide: SITE.navHow[i], art: treeArt(HELP_ART[slug]), script: h?.demo ? `<script>${demoJs}</script>\n` : '', SITE: SITE_URL, selfFile: helpFile(slug, i), langs: langs(`help${slug ? `-${slug}` : ''}`, i), alternates: alternates(`help${slug ? `-${slug}` : ''}`), home: siteFile('index', i), helpFile: helpFile('', i), helpTitle: HELP_TITLE[i], toolHash: inHash(i),
    titleSign: slug ? helpSign(slug) : sign('help'), title: h?.title ?? HELP_TITLE[i], lead: h?.lead ?? HELP_LEAD[i],
    kind: h ? 'article' : 'list', body: h ? (h.demo ? chainDemo(i) + '\n' : '') + h.parts.map(([head, text]) => `<section class="card" data-g="${groupOf(slug)}"><h2 class="head"><i class="cube">${sign(Array.isArray(text) ? 'path' : /[?؟]$/.test(head) ? 'help' : 'terms')}</i>${head}</h2>${Array.isArray(text) ? `<ol class="steps">${items(text)}</ol>` : `<p>${text}</p>`}</section>`).join('\n') + `\n<section class="end"><a class="go" href="${open(job, i)}">${ICONS[job] ? sign(job) : ''}${name}</a></section>` : `<section class="guides">${guides(i)}</section>`,
    give: DONATIONS.length ? `<aside class="treat" data-g="gExpert"><i class="cube">${sign('heart')}</i><p><b>${TEXT.giveTitle[i]}</b> ${TEXT.giveText[i]}</p><a class="go" href="donate.html${inHash(i)}">${TEXT.giveButton[i]}</a></aside>` : '',
    more: h ? `<aside class="panel" data-g="${groupOf(slug)}"><h2>${HELP_MORE[i]}</h2><ul>${related(i, slug)}</ul></aside>\n` : '',
  };
  writeFileSync(`${root}/site/${helpFile(slug, i)}`, readFileSync(`${root}/src/help.html`, 'utf8').replace(/%sign:([\w-]+)%/g, (_, k) => sign(k)).replace(/%(\w+)%/g, (_, k) => words[k] ?? t(k)).replace('/*CSS*/', () => siteCss));
}
writeFileSync(`${root}/site/v4seed.html`, html);
copyFileSync(`${root}/docs/cover.png`, `${root}/site/cover.png`);
writeFileSync(`${root}/site/licenses.txt`, readFileSync(`${root}/THIRD-PARTY-LICENSES.txt`));
writeFileSync(`${root}/site/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);
writeFileSync(`${root}/site/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...LANGS.keys().filter((i) => i !== 1).map((i) => siteFile('index', i)), ...LANGS.keys().map((i) => siteFile('learn', i)), ...LANGS.keys().map(aboutFile), 'app.html', 'bep2.html', 'check.html', ...['', ...Object.keys(HELP)].flatMap((slug) => LANGS.map((_, i) => helpFile(slug, i)))].map((f) => `<url><loc>${SITE_URL}${f}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${root}/site/SHA256SUMS`, `${sum}  v4seed.html\n`);
// The two pages with network access. They have no field for a secret, and they are not part of v4seed.html.
const onlineCss = css + readFileSync(`${root}/src/bep2-page.css`, 'utf8');
writeFileSync(`${root}/site/bep2.html`, await page('bep2-page.js', 'bep2-page.html', onlineCss, 'https://mainnet-token-recover-api.bnbchain.org'));
writeFileSync(`${root}/site/check.html`, await page('check-page.js', 'check-page.html', onlineCss, [...(await import('./src/check.js')).HOSTS, ...(await import('./src/trace.js')).TRACE_HOSTS].join(' ')));
// The donation page has its own copy button, so the home page stays without any script. It connects to nothing.
if (DONATIONS.length) writeFileSync(`${root}/site/donate.html`, await page('donate-page.js', 'donate-page.html', onlineCss, "'none'"));
else rmSync(`${root}/site/donate.html`, { force: true });
// Installing on a phone: app.html asks, sw.js keeps checked copies of these files and of nothing else. v4seed.html knows nothing of it.
writeFileSync(`${root}/site/app.html`, await page('install-page.js', 'install-page.html', onlineCss, "'none'", ["worker-src 'self'", "manifest-src 'self'", "img-src 'self' data:"]));
writeFileSync(`${root}/site/app.webmanifest`, JSON.stringify({ name: 'V4Seed', short_name: 'V4Seed', id: './app.html', start_url: './app.html', scope: './', display: 'standalone', background_color: '#091335', theme_color: '#091335', icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }));
for (const n of [180, 192, 512]) copyFileSync(`${root}/src/icons/icon-${n}.png`, `${root}/site/icon-${n}.png`);
const files = Object.fromEntries(['v4seed.html', 'app.html', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map((f) => [f, createHash('sha256').update(readFileSync(`${root}/site/${f}`)).digest('hex')]));
writeFileSync(`${root}/site/sw.js`, readFileSync(`${root}/src/sw.js`, 'utf8').replace("'%FILES%'", () => JSON.stringify(files)).replace('%VERSION%', createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16)));
