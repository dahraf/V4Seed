// Can anything on a page send data out? Plays an attacker whose code already runs there and tries every way below to reach a server.
// First the same ways on an empty page without any protection: each must arrive, otherwise the test itself would prove nothing.
// Run `bun build.js` first. Not tested, because a page's content policy cannot stop it: opening another page, and WebRTC.
import { afterAll, expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';

const path = process.env.BUN_CHROME_PATH || ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map((x) => Bun.which(x)).find(Boolean)
  || ['/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = test.skipIf(!path && !process.env.CI);

let got = new Set();
const server = Bun.serve({
  port: 0, hostname: '127.0.0.1',
  fetch(request, it) {
    const name = new URL(request.url).pathname.slice(1);
    if (name === 'plain') return new Response('<!doctype html><title>plain</title><body>', { headers: { 'content-type': 'text/html' } });
    if (name !== 'favicon.ico') got.add(name); // the browser asks for it by itself
    if (name === 'socket' && it.upgrade(request)) return;
    return new Response('', { headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
  },
  websocket: { message() {} },
});
afterAll(() => server.stop(true));

// Each way as code that runs in the page. `to` is the address of the server, with the name of the way at its end.
const node = (tag, props) => `document.body.append(Object.assign(document.createElement('${tag}'), ${props}))`;
const WAYS = {
  fetch: 'fetch(to)', post: "fetch(to, { method: 'POST', mode: 'no-cors', body: 'x' })", xhr: "const x = new XMLHttpRequest(); x.open('GET', to); x.send()",
  beacon: "navigator.sendBeacon(to, 'x')", socket: "new WebSocket(to.replace('http', 'ws'))", events: 'new EventSource(to)',
  image: 'new Image().src = to', script: node('script', '{ src: to }'), module: "import(to).catch(() => {})",
  style: node('link', "{ rel: 'stylesheet', href: to }"), prefetch: node('link', "{ rel: 'prefetch', href: to }"),
  background: "document.body.style.backgroundImage = `url(${to})`", font: "new FontFace('x', `url(${to})`).load().catch(() => {})",
  frame: node('iframe', '{ src: to }'), object: node('object', '{ data: to }'), audio: node('audio', "{ src: to, preload: 'auto' }"),
  worker: "new Worker(URL.createObjectURL(new Blob([`fetch('${to}')`])))",
  form: "document.body.insertAdjacentHTML('beforeend', `<iframe name=out></iframe><form method=post target=out action=${to}></form>`); document.forms[document.forms.length - 1].submit()",
};
// Code put into the page as text. None of it may run.
const CODE = {
  inline: node('script', "{ textContent: 'globalThis.ran.push(1)' }"), handler: "document.body.insertAdjacentHTML('beforeend', '<img src=\"data:,\" onerror=\"globalThis.ran.push(2)\">')",
  link: "const a = Object.assign(document.createElement('a'), { href: 'javascript:void globalThis.ran.push(3)' }); document.body.append(a); a.click()",
  eval: "(0, eval)('globalThis.ran.push(4)')", maker: "new Function('globalThis.ran.push(5)')()",
};

async function attack(address) {
  const page = new Bun.WebView({ width: 390, height: 844, backend: { type: 'chrome', path, argv: process.getuid?.() === 0 ? ['--no-sandbox'] : [] } });
  try {
    await page.navigate(address);
    got = new Set();
    // Not page.evaluate: the browser's tools may use eval even where the page may not, unless told otherwise.
    const run = (expression) => page.cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, allowUnsafeEvalBlockedByCSP: false });
    await run('globalThis.ran = []; 0');
    for (const [name, code] of Object.entries(WAYS)) await run(`(() => { const to = '${server.url}${name}'; try { ${code} } catch {} })()`);
    for (const code of Object.values(CODE)) await run(`(() => { try { ${code} } catch {} })()`);
    for (const end = Date.now() + (address.startsWith('http') ? 8000 : 1500); Date.now() < end && got.size < Object.keys(WAYS).length;) await Bun.sleep(50);
    const kept = await run("JSON.stringify([ran, (() => { try { return localStorage.length + sessionStorage.length; } catch { return 0; } })(), document.cookie])");
    const [ran, stored, cookie] = JSON.parse(kept.result.value);
    return { out: [...got].sort(), ran: ran.sort(), stored, cookie };
  } finally { page.close(); }
}

browser('without protection every way out works, so the test can see one', async () => {
  const x = await attack(`${server.url}plain`);
  expect(x.out).toEqual(Object.keys(WAYS).sort());
  expect(x.ran).toEqual([1, 2, 3, 4, 5]);
}, 30000);

const site = new URL('../site/', import.meta.url);
const pages = () => ['../v4seed.html', ...readdirSync(site).filter((n) => n.endsWith('.html')).map((n) => `../site/${n}`)];
browser('nothing gets out of any page, and no foreign code runs', async () => {
  const all = pages();
  const names = ['../v4seed.html', ...['v4seed', 'index', 'learn', 'app', 'bep2', 'check', 'donate', 'about', 'help'].map((n) => `../site/${n}.html`)];
  for (const n of names) expect(all).toContain(n);
  for (let i = 0; i < names.length; i += 3) await Promise.all(names.slice(i, i + 3).map(async (n) => {
    // One server is watched for all of them, so any arrival fails the test.
    expect([n, await attack(new URL(n, import.meta.url).href)]).toEqual([n, { out: [], ran: [], stored: 0, cookie: '' }]);
  }));
}, 60000);
