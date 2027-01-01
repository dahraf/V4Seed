// Looks at the built pages as a visitor sees them, also after a button was pressed: every button and link has a name that
// can be read on its own background, nothing is wider than the window, and the tool tells the same about its tests as the website.
// Run `bun build.js` first. Like browser.test.js it needs Chrome or Chromium. Public sample data only.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { GROUPS } from '../src/icons.js';
import { LANGS, siteFile } from '../src/lang.js';

const root = new URL('..', import.meta.url).pathname;
const path = process.env.BUN_CHROME_PATH || ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map((x) => Bun.which(x)).find(Boolean)
  || ['/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = test.skipIf(!path && !process.env.CI);
const LIMIT = 60000;

let server, home;
beforeAll(() => {
  if (!existsSync(`${root}site/app.html`)) throw new Error('Run `bun build.js` first');
  // Only files of site/, on this computer only.
  server = Bun.serve({ port: 0, hostname: 'localhost', fetch: (r) => { const f = `${root}site/${new URL(r.url).pathname.slice(1).replaceAll('..', '')}`; return existsSync(f) ? new Response(Bun.file(f)) : new Response('', { status: 404 }); } });
  home = `http://localhost:${server.port}/`;
});
afterAll(() => server?.stop(true));

// Runs in the page and returns what a visitor could not read.
function faults() {
  if (!document.documentElement.dataset.still) {
    const still = new CSSStyleSheet();
    still.replaceSync('*,*::before,*::after{transition:none!important;animation-duration:0s!important}');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, still];
    document.documentElement.dataset.still = 'yes';
  }
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (color) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1); const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const over = (top, below) => [0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3])).concat(1);
  const light = (c) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)).reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
  const behind = (node) => {
    const layers = [];
    for (let n = node; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none') return null; // a picture: not judged here
      const c = rgba(s.backgroundColor);
      if (c[3]) layers.push(c);
      if (c[3] === 1) break;
    }
    return layers.reverse().reduce((below, c) => over(c, below), [255, 255, 255, 1]);
  };
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) found.push(`wider than the window: ${document.documentElement.scrollWidth}`);
  for (const n of document.querySelectorAll('a,button,summary')) {
    if (!n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || n.getBoundingClientRect().width < 2) continue;
    const name = `${n.localName}${n.id && `#${n.id}`}.${n.className}`, text = n.textContent.trim();
    if (!text && !n.ariaLabel && !n.title) found.push(`no name: ${name}`);
    const back = text && !n.disabled && behind(n);
    if (!back) continue;
    const [a, b] = [light(over(rgba(getComputedStyle(n).color), back)), light(back)].sort((x, y) => y - x), contrast = (a + .05) / (b + .05);
    if (contrast < 3) found.push(`cannot be read (${contrast.toFixed(1)}): ${name} ${text.slice(0, 30)}`);
  }
  return found;
}
async function visit(address, work, { width = 390, height = 844 } = {}) {
  if (!path) throw new Error('No Chrome or Chromium found');
  const page = new Bun.WebView({ width, height, backend: { type: 'chrome', path, argv: process.getuid?.() === 0 ? ['--no-sandbox'] : [] } });
  const run = (code) => page.evaluate(code);
  const until = async (code) => { for (const end = Date.now() + 15000; Date.now() < end; await Bun.sleep(25)) if (await run(`!!(${code})`)) return; throw new Error(`${address} never reached: ${code}`); };
  const look = async (state) => expect([address, state, await run(`(${faults})()`)]).toEqual([address, state, []]);
  try { await page.navigate(address); await until("document.readyState === 'complete'"); await look('start'); await work?.({ run, until, look }); } finally { page.close(); }
}
const themes = ['dark', 'light'];

browser('installing: every button can be read before and after the tool is ready', async () => {
  for (const theme of themes) await visit(`${home}app.html#${theme === 'dark' ? 'fa' : 'en'},${theme}`, async ({ run, until, look }) => {
    await run("document.getElementById('keep').click()");
    await until("!document.getElementById('open').hidden");
    await look('ready');
    await run("document.getElementById('remove').click()");
    await until("!document.getElementById('keep').hidden");
    await look('removed');
  });
}, LIMIT);

browser('online pages: every button can be read, also those that appear later, in every language', async () => {
  for (const [i, { id }] of LANGS.entries()) for (const name of ['app', 'check', 'bep2', 'donate']) await visit(`${home}${name}.html#${id},${themes[i % 2]}`, async ({ run, look }) => {
    await run("document.querySelectorAll('#main [hidden]').forEach((n) => { n.hidden = false; })"); // everything that a press can bring
    await look('all parts');
  }, i % 3 ? undefined : { width: 1280, height: 800 });
}, LIMIT);

// Answers made up in the page, so that the test needs no network: one frozen address and one that dealt with it.
function pretend() {
  const [me, other] = ['T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'], id = (n) => String(n).padStart(64, '0');
  const word = (n) => '0x' + n.toString(16).padStart(64, '0');
  window.fetch = async (url, { body } = {}) => {
    const asked = body && JSON.parse(body);
    if (url.includes('/danger')) return { ok: false };
    if (url.includes('/past')) return { ok: !!window.relay, json: async () => ({ result: [] }) };
    const answer = url.includes('/risk') ? { known: asked.addresses.filter((a) => a.startsWith('T')).map((address) => ({ address, score: address === me ? 12 : 88, level: address === me ? 'LOW' : 'HIGH', name: address === me ? undefined : 'A shop with a rather long name', kind: 'cex', why: address === me ? [] : [{ kind: 'sanction', hops: 0 }, { kind: 'hack', name: 'A theft with a rather long name in 2026', hops: 3 }] })), unknown: asked.addresses.filter((a) => !a.startsWith('T')) }
      : url.includes('gettransactionbyid') ? { ret: [{ contractRet: 'SUCCESS' }], raw_data: { timestamp: 1766700000000, contract: [{ type: 'TransferContract', parameter: { value: { owner_address: '41' + '0'.repeat(40), to_address: '41a614f803b6fd780986a42c78ec9c7f77e6ded13c', amount: 5 } } }] } }
      : url.includes('trongrid') ? { data: Array.from({ length: 12 }, (_, i) => ({ type: 'Transfer', transaction_id: id(i), block_timestamp: 1766700000000 - i, from: i % 2 ? me : other, to: i % 2 ? other : me, value: String(10 ** i), token_info: { address: other } })), meta: { fingerprint: 'x' } }
      : url.includes('gopluslabs') ? { code: 1, result: { sanctioned: '1', data_source: 'SlowMist' } }
      : url.includes('etherscan') ? { status: '0', result: 'Missing/Invalid API Key' }
      : asked.map((q) => ({ id: q.id, result: q.params[0].data?.startsWith('0xe47d6060') ? word(q.params[0].data.includes('a614f803') ? 1 : 0) : word(5) }));
    return { ok: true, json: async () => answer };
  };
}
browser('address check: a traced address can be read in every state and language', async () => {
  for (const [i, { id }] of LANGS.entries()) await visit(`${home}check.html#${id},${themes[i % 2]}`, async ({ run, until, look }) => {
    const check = async (address) => { await run(`(() => { const n = document.getElementById('addresses'); n.value = '${address}'; n.dispatchEvent(new Event('input')); document.getElementById('run').click(); })()`); };
    await run(`(${pretend})()`);
    await check('T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb');
    await until("document.querySelector('.node.bad') && !document.getElementById('run').disabled");
    await until("document.getElementById('goplus')");
    await look('next to a flagged address');
    await run("document.getElementById('goplus').click()");
    await until("document.querySelector('.verdict.bad') && !document.getElementById('goplus')");
    await look('flagged by GoPlus');
    await run("document.getElementById('all').click()");
    // The branches close and open, and the address stays where it was on the screen.
    const root = 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', other = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', press = (name) => run(`document.getElementById('${name}').click()`);
    await press(`went-${root}`);
    await press(`came-${root}`);
    await until("document.querySelectorAll('.node').length === 1");
    await look('closed');
    await press(`went-${root}`);
    await until("document.querySelectorAll('.node').length === 2");
    for (const name of ['wide', 'big']) { await press(name); await look(name); }
    await press(`face-${other}`);
    await until("document.querySelector('.node.picked.bad') && !document.querySelector('.map.big') && document.querySelectorAll('.moves > ul > li').length");
    await look('the frozen address picked');
    await check(`https://tronscan.org/#/transaction/${'a1'.repeat(32)}`);
    await until("document.querySelectorAll('.node').length === 3");
    await look('a transaction');
    await check('0x' + '1'.repeat(40));
    await until("document.getElementById('key-form') && !document.getElementById('run').disabled");
    await look('asks for a key');
    // A private key typed there is cleared at once, and a refused key is forgotten.
    await run("(() => { const n = document.getElementById('key'); n.value = '1'.repeat(64); n.dispatchEvent(new Event('input')); })()");
    expect(await run("[document.getElementById('key').value, !!document.getElementById('key-err').textContent]")).toEqual(['', true]);
    await run("document.getElementById('key').value = 'A'.repeat(34)");
    await run("document.querySelector('#key-form button').click()");
    await until("document.getElementById('key-form') && document.getElementById('key-err').textContent");
    await look('key refused');
  }, i % 3 ? undefined : { width: 1280, height: 800 });
}, LIMIT);

browser('donation: the text beside each code has room', async () => {
  for (const width of [390, 1000, 1280, 1440]) await visit(`${home}donate.html#en,light`, async ({ run, look }) => {
    for (let n = await run("document.querySelectorAll('#networks input').length"); n--;) {
      await run(`document.querySelectorAll('#networks input')[${n}].click()`);
      await look(`network ${n}`);
      expect([width, n, await run("(() => { const h = document.querySelector('.gives'); return h.scrollWidth <= h.clientWidth + 1; })()")]).toEqual([width, n, true]);
    }
  }, { width, height: 900 });
}, LIMIT);

// The scene of the home page stays while its texts change: at no place of the scroll may the visitor see none, or one cut off.
browser('home page: every place of the scroll has its text, and every choice can be read', async () => {
  const sizes = [[390, 844], [360, 640], [411, 745], [1280, 800], [844, 390]];
  await Promise.all(LANGS.map(({ id }, n) => visit(`${home}${siteFile('index', n)}?${themes[n % 2]}`, async ({ run, until, look }) => {
    await until("document.body.dataset.ready");
    for (let i = 0; i <= 16; i++) {
      await run(`scrollTo({ top: (document.getElementById('film').offsetHeight - innerHeight) * ${i} / 16, behavior: 'instant' })`);
      await Bun.sleep(450); // the scene follows the scroll softly
      const bad = await run("(() => { const seen = [...document.querySelectorAll('.step')].filter((s) => +s.style.opacity > .3).map((s) => s.getBoundingClientRect()), top = document.querySelector('header').offsetHeight; return !seen.length ? 'no text' : seen.some((r) => r.top < top - 1 || r.bottom > innerHeight + 1) ? `cut off at ${innerWidth}x${innerHeight}: ${seen.map((r) => [r.top, r.bottom].map(Math.round))}` : ''; })()");
      expect([id, i, bad]).toEqual([id, i, '']);
    }
    for (let i = 0; i < 5; i++) {
      await run(`document.querySelectorAll('[role=tab]')[${i}].click()`);
      expect(await run("document.querySelectorAll('.panel:not([hidden])').length")).toBe(1);
      await look(`tools ${i}`);
    }
    const before = await run("document.getElementById('addr').textContent");
    await run("document.getElementById('pass').click()");
    expect(await run("document.getElementById('addr').textContent")).not.toBe(before);
    await run("document.querySelectorAll('.faq details').forEach((n) => { n.open = true; })");
    await look('all open');
  }, { width: sizes[n % 5][0], height: sizes[n % 5][1] })));
}, LIMIT);

browser('website: every page can be read in every language, dark and light', async () => {
  for (const { id } of LANGS) for (const name of ['index', 'learn', 'about', 'help', 'help-zero-balance']) await visit(`${home}${siteFile(name, LANGS.findIndex((l) => l.id === id))}`, async ({ run, look }) => {
    await run("document.documentElement.dataset.theme = 'dark'");
    await look('dark');
  });
}, LIMIT);

browser('tool: every button of a result can be read, in every task', async () => {
  const jobs = GROUPS.flatMap(([, list]) => list).filter((x) => !x.includes('.'));
  await Promise.all(themes.map(async (theme, k) => {
    for (const job of jobs.filter((_, i) => i % 2 === k)) await visit(`${home}v4seed.html#${job},en,${theme}`, async ({ run, until, look }) => {
      if (!(await run("!!document.querySelector('#input')?.checkVisibility() && !!document.getElementById('practice')?.checkVisibility()"))) return;
      await run("document.getElementById('practice').click()");
      await run("[...document.querySelectorAll('#input button[type=submit]')].find((n) => n.checkVisibility()).click()");
      await until("document.querySelector('#output h2') && !document.querySelector('#output progress') && !document.querySelector('#output .guide')");
      await run("document.querySelectorAll('#output details').forEach((n) => { n.open = true; })");
      await look('result');
    });
  }));
}, LIMIT);

browser('the tool and the website tell the same about the tests, in every language', async () => {
  const told = "[...document.querySelectorAll('.proof li,.more li,.also')].map((n) => [n.innerText.replace(/\\s+/g, ' ').trim(), n.querySelector('.badge svg')?.classList.contains('logo') ?? null])";
  for (const [i, { id }] of LANGS.entries()) {
    let site, tool;
    await visit(`${home}${siteFile('about', i)}`, async ({ run }) => { site = await run(told); });
    await visit(`${home}v4seed.html#trust,${id}`, async ({ run, until }) => { await until("document.querySelector('.more li')"); tool = await run(told); });
    expect(site.length).toBeGreaterThan(14);
    expect(tool).toEqual(site);
  }
}, LIMIT);
