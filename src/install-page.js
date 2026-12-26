// app.html: keeps a checked copy of the tool on the device, so that it opens without internet. Nothing is kept before the visitor asks.
import { BEP2_TEXT, INSTALL_TEXT } from './text.js';
import { at } from './lang.js';
import { drawFrame, place, startFrame, wanted } from './online-frame.js';
import { sign } from './draw.js';

const TEXTS = { ...BEP2_TEXT, ...INSTALL_TEXT };
const $ = (id) => document.getElementById(id);
const t = (k) => TEXTS[k][at(lang)];
let { lang, theme } = wanted();
let state = 'none'; // none, busy, ready, failed, unable
let prompt = null; // Chrome's own install question
const able = 'serviceWorker' in navigator && 'caches' in window && isSecureContext;

const kept = async () => able && !!(await navigator.serviceWorker.getRegistration())?.active && !!(await caches.match('v4seed.html'));

function render() {
  drawFrame({ page: 'app', texts: TEXTS, lang, theme });
  $('state').textContent = t({ none: 'stateNone', busy: 'stateBusy', ready: 'stateReady', failed: 'stateFailed', unable: 'stateUnable' }[state]);
  $('state').className = state === 'ready' ? 'ok' : ['failed', 'unable'].includes(state) ? 'err' : 'hint';
  $('keep').hidden = ['ready', 'unable'].includes(state);
  $('keep').disabled = state === 'busy';
  $('open').hidden = $('remove').hidden = state !== 'ready';
  $('open').href = place('home', lang, theme);
  $('add').hidden = !prompt;
}

async function keep() {
  state = 'busy';
  render();
  try {
    const { installing, waiting, active } = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const worker = installing ?? waiting ?? active;
    if (worker.state !== 'activated') await new Promise((/** @type {(x?: any) => void} */ done, fail) => worker.addEventListener('statechange', () => { if (worker.state === 'activated') done(); if (worker.state === 'redundant') fail(new Error('redundant')); }));
    state = (await kept()) ? 'ready' : 'failed';
  } catch { state = 'failed'; }
  render();
}

async function remove() {
  for (const r of await navigator.serviceWorker.getRegistrations()) if (new URL('./', location.href).href === r.scope) await r.unregister();
  for (const name of await caches.keys()) if (name.startsWith('v4seed-')) await caches.delete(name);
  state = 'none';
  render();
}

$('keep').addEventListener('click', keep);
$('remove').addEventListener('click', remove);
$('add').addEventListener('click', async () => { const p = prompt; prompt = null; render(); await p?.prompt(); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; render(); });
addEventListener('appinstalled', () => { prompt = null; render(); });
$('os-android').prepend(sign('android'));
$('os-apple').prepend(sign('apple'));
// The steps for this device stand open.
$(/android/i.test(navigator.userAgent) ? 'os-android' : /iphone|ipad/i.test(navigator.userAgent) ? 'os-apple' : 'os-computer').parentElement.open = true;
startFrame(() => ({ lang, theme }), (x) => { ({ lang, theme } = { lang, theme, ...x }); render(); });
if (!able) state = 'unable';
render();
kept().then((yes) => {
  if (!yes) return;
  // Opened from the home screen: straight to the tool.
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return location.replace(place('home', lang, theme));
  state = 'ready';
  render();
}, () => {});
