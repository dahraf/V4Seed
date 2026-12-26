// The main tasks in a real browser: the built v4seed.html is opened as a visitor opens it, clicked and typed in.
// Run `bun build.js` first. Uses the browser control inside Bun, so nothing has to be installed except Chrome or Chromium.
// Without a browser these tests are skipped, but never in CI. Another browser file: BUN_CHROME_PATH=/path/to/chromium bun test
// Public sample words only.
import { afterEach, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import * as core from '../src/core.js';
import { LANGS } from '../src/lang.js';
import { TEXT } from '../src/text.js';
import * as v from './vectors.js';

const FILE = new URL('../v4seed.html', import.meta.url).href;
const path = process.env.BUN_CHROME_PATH || ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map((x) => Bun.which(x)).find(Boolean)
  || ['/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = test.skipIf(!path && !process.env.CI);
const [ADDRESS_PATH, ADDRESS, KEY] = v.BIP84.rows[0]; // published in the BIP84 document, with its private key

const LIMIT = 30000; // milliseconds for one test, most need less than one second

let page = null;
afterEach(() => { page?.close(); page = null; });

// Opens one task on a phone-sized screen. It starts online, as most visitors do.
async function open(task, { online = false, before = '', lang = 'en', width = 390, height = 844 } = {}) {
  if (!path) throw new Error('No Chrome or Chromium found');
  page = new Bun.WebView({ width, height, backend: { type: 'chrome', path, argv: process.getuid?.() === 0 ? ['--no-sandbox'] : [] } });
  if (before) { await page.navigate('about:blank'); await page.cdp('Page.enable'); await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: before }); }
  await page.navigate(`${FILE}#${task},${lang}`);
  await page.cdp('Network.enable');
  if (!online) await connection(false);
}
const connection = async (on) => {
  await page.cdp('Network.emulateNetworkConditions', { offline: !on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // The browser first changes its answer and tells the page a moment later, so wait for the page itself.
  await until(`navigator.onLine === ${on} && document.getElementById('phrase').disabled === ${on}`);
};
const read = (code) => page.evaluate(code);
async function until(code, ms = 10000) {
  for (const end = Date.now() + ms; Date.now() < end; await Bun.sleep(25)) if (await read(`!!(${code})`)) return;
  throw new Error(`The page never reached: ${code}`);
}
// A click at the place where the element stands. The browser control does not scroll by itself.
async function press(target) {
  await page.scrollTo(target);
  await page.click(target);
}
async function type(id, text) {
  await press(`#${id}`);
  await page.type(text);
  expect(await read(`document.getElementById('${id}').value`)).toBe(text);
}
// The list of a <select> is drawn by the system, outside the page, so the choice is set here.
async function choose(id, value) {
  expect(await read(`(() => { const n = document.getElementById('${id}'); n.value = '${value}'; n.dispatchEvent(new Event('input', { bubbles: true })); return n.value; })()`)).toBe(String(value));
}
// Presses the button of the task and returns the text of the answer.
async function answer(form) {
  await press(`#${form} button[type=submit]`);
  await until("document.querySelector('#output h2') && !document.querySelector('#output progress') && !document.querySelector('#output .guide')");
  return read("document.getElementById('output').innerText");
}
const inPage = (text) => read(`document.documentElement.outerHTML.includes(${JSON.stringify(text)})`);
const words = () => read("[...document.querySelectorAll('#output .plate li')].map((n) => n.lastChild.textContent).join(' ')");

browser('the fields open only offline and are cleared when the connection returns', async () => {
  await open('find', { online: true });
  expect(await read("document.getElementById('phrase').disabled")).toBe(true);
  await connection(false);
  await type('phrase', v.ABANDON);
  await connection(true);
  expect(await read("document.getElementById('phrase').value")).toBe('');
}, LIMIT);

browser('a device that calculates wrongly is told so in every language, and its fields stay locked', async () => {
  // The browser spoils every phrase here, so the self-test at the start gets a wrong address.
  const before = "String.prototype.normalize = () => 'wrong';";
  for (const [i, { id }] of LANGS.entries()) {
    await open('find', { online: true, before, lang: id });
    expect(await read("document.getElementById('net-text').textContent")).toBe(TEXT.selfBad[i]);
    await page.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await until('!navigator.onLine');
    await Bun.sleep(100); // time enough for the page to open its fields, which it must not do
    expect(await read("document.getElementById('phrase').disabled")).toBe(true);
    page.close();
  }
}, LIMIT);

browser('find: the path of an address, with its key hidden until asked for', async () => {
  await open('find');
  await type('target', ADDRESS);
  await type('phrase', v.ABANDON);
  const text = await answer('form-find');
  expect(text).toContain('Address found');
  expect(text).toContain(ADDRESS);
  expect(text).toContain(ADDRESS_PATH);
  expect(await inPage(KEY)).toBe(false);
  await press('#output [aria-expanded=false]');
  expect(await read("document.getElementById('output').innerText")).toContain(KEY);
}, LIMIT);

browser('find: the address of other words is not found, and no key is offered', async () => {
  await open('find');
  await type('target', core.SAMPLE.ethereum);
  await type('phrase', v.ABANDON);
  expect(await answer('form-find')).toContain('Address not found');
  expect(await read("document.querySelectorAll('#output [aria-expanded]').length")).toBe(0);
}, LIMIT);

browser('repair: a missing word', async () => {
  await open('repair');
  await type('target', ADDRESS);
  await type('phrase', v.ABANDON.replace('about', '?'));
  expect(await answer('form-repair')).toContain(ADDRESS);
  expect(await words()).toBe(v.ABANDON);
}, LIMIT);

browser('repair: words in the wrong order', async () => {
  await open('repair');
  const right = core.SAMPLE.phrase.split(' ');
  await press('#fix-choices label:has([value=order])');
  await type('target', core.SAMPLE.ethereum);
  await type('phrase', [...right.slice(0, 8), ...right.slice(8).reverse()].join(' '));
  await type('fixed', '1 2 3 4 5 6 7 8');
  expect(await answer('form-repair')).toContain(core.SAMPLE.ethereum);
  expect(await words()).toBe(core.SAMPLE.phrase);
}, LIMIT);

browser('repair: a forgotten passphrase', async () => {
  await open('repair');
  await press('#fix-choices label:has([value=pass])');
  await type('target', core.SAMPLE.locked);
  await type('phrase', core.SAMPLE.phrase);
  await type('guesses', 'wrong\nAli1370');
  expect(await answer('form-repair')).toContain(core.SAMPLE.locked);
}, LIMIT);

browser('create: new random words, never the same twice', async () => {
  await open('create');
  for (const count of [12, 24]) {
    await choose('length', count);
    await answer('form-create');
    const first = await words();
    await answer('form-create');
    const second = await words();
    // Compared as yes or no, so that a failure never prints the words.
    expect([first, second].map((x) => core.checkPhrase(x).ok && x.split(' ').length === count)).toEqual([true, true]);
    expect(first === second).toBe(false);
  }
}, LIMIT);

browser('create: words from own entropy equal the published vector', async () => {
  await open('create');
  await press('label:has([name=method][value=entropy])');
  await type('entropy', '9e885d952ad362caeb4efe34a8e91bd2');
  await choose('length', 'raw'); // as it is, without a hash
  await answer('form-create');
  expect(await words()).toBe('ozone drill grab fiber curtain grace pudding thank cruise elder eight picnic');
}, LIMIT);

// Long searches make seeds ahead while they compare addresses. Nothing may get lost between the batches of 32.
// Types n guesses, one a line. The one at place `right` is the passphrase; -1: none is.
const guess = (n, right) => read(`(() => { const box = document.getElementById('guesses'); box.value = Array.from({ length: ${Number(n)} }, (_, i) => (i === ${Number(right)} ? 'TREZOR' : 'guess ' + i)).join('\\n'); box.dispatchEvent(new Event('input', { bubbles: true })); return box.value.split('\\n').length; })()`);
for (const [name, id] of [['Ethereum', 'ETH Ethereum'], ['Cardano', 'ADA Cardano']])
  browser(`repair: one of many passphrases, ${name}`, async () => {
    const net = core.findNetwork(id);
    const form = core.formsOf(net)[0];
    const { address } = core.rowAt(core.treeFromSeed(core.phraseToSeed(v.ABANDON, 'TREZOR'), { entropy: core.checkPhrase(v.ABANDON).entropy, pass: 'TREZOR' }), net, form, core.fillPath(core.pathTemplate(net, form)));
    await open('repair');
    await press('#fix-choices label:has([value=pass])');
    await type('target', address);
    await type('phrase', v.ABANDON);
    for (const right of [0, 95, 96, 519]) { // first, both sides of a border, and the last one, in a batch that is not full
      expect(await guess(520, right)).toBe(520);
      const text = await answer('form-repair');
      expect(text).toContain('TREZOR');
      expect(text).toContain(address);
    }
    expect(await guess(520, -1)).toBe(520);
    expect(await answer('form-repair')).toContain('520');
  }, LIMIT);

browser('SeedQR digits become words, and Polyseed words open Monero', async () => {
  await open('keys');
  const at = LANGS.findIndex((l) => l.id === 'en');
  const [digits, words] = v.SEEDQR[1];
  await press('#phrase');
  await page.type(digits); // arrives in one piece, as from a scanner or the clipboard
  await until(`document.getElementById('phrase').value === ${JSON.stringify(words)}`);
  await read("(() => { const n = document.getElementById('phrase'); n.value = ''; n.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await type('phrase', v.POLYSEED_KEY[0]);
  await press('#network');
  await read("(() => { const n = document.querySelector('#nets input'); n.value = 'Monero'; n.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await press('#nets-list button');
  await press('#more summary');
  await type('pass', 'x');
  await press('#form-keys button[type=submit]');
  await until(`document.body.innerText.includes(${JSON.stringify(TEXT.polyPlain[at])})`);
  await read("(() => { const n = document.getElementById('pass'); n.value = ''; n.dispatchEvent(new Event('input', { bubbles: true })); })()");
  expect(await answer('form-keys')).toContain('45JNjbM6CbzTAsyYXUsJ6xNQi6LBcAs1aZ61SJKnDNSQejUPkHoLt9GJHzFF3PtxqY9oV8HdyJuTQ713bHzD7ujKJNVtAi9');
}, LIMIT);

// Every task has a file of its own in src/app/. Each one runs once here, on the public sample that the practice button fills in.
for (const [task, form, title] of [['find', 'form-find', 'found'], ['assets', 'form-assets', 'assetsTitle'], ['repair', 'form-repair', 'fixed'], ['fixkey', 'form-fixkey', 'keyFixed'], ['create', 'form-create', 'made'],
  ['keys', 'form-keys', 'tableTitle'], ['bep2', 'form-tool', 'bep2Done'], ['shares', 'form-shares', 'joined'], ['bip38', 'form-tool', 'result'], ['keystore', 'form-tool', 'result'], ['bip85', 'form-tool', 'result'], ['multisig', 'form-multisig', 'msBackup'], ['key', 'form-tool', 'result']])
  browser(`practice: ${task} gives an answer`, async () => {
    await open(task);
    await press('#practice');
    expect(await answer(form)).toContain(TEXT[title][LANGS.findIndex((l) => l.id === 'en')]);
  }, LIMIT);

// The side menu of a computer: no text is cut off, and in a low window the chosen line is in view.
browser('side menu: every language fits, and the chosen task is in view', async () => {
  for (const { id } of LANGS) {
    await open('terms', { lang: id, online: true, width: 1280, height: 720 });
    expect(await read("[...document.querySelectorAll('#nav :is(button,a,span)')].filter((n) => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline').length")).toBe(0);
    expect(await read("(() => { const [a, b] = ['#nav [aria-current]', '#nav'].map((x) => document.querySelector(x).getBoundingClientRect()); return a.height > 0 && a.top >= b.top && a.bottom <= b.bottom && scrollY === 0; })()")).toBe(true);
    page.close();
    page = null;
  }
}, LIMIT);

// Persian numbers belong to plain lists only, not to the line of a derivation path or the words.
browser('derivation path: no stray numbers in Persian', async () => {
  await open('keys', { lang: 'fa', online: true });
  expect(await read("(() => { const n = document.createElement('ol'); n.className = 'path'; document.querySelector('#place-parts').append(n); return getComputedStyle(n).listStyleType; })()")).toBe('none');
}, LIMIT);
