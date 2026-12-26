// The start of the tool: connects the fields and buttons with the tasks in src/app/.
import * as core from './core.js';
import { menuBox } from './draw.js';
import { GROUPS } from './icons.js';
import { langIn } from './lang.js';
import { showAssets } from './app/assets.js';
import { readRequest } from './app/bep2.js';
import { create } from './app/create.js';
import { error } from './app/elements.js';
import { find } from './app/find.js';
import { fixKey } from './app/fix-key.js';
import { makeTable } from './app/keys.js';
import { showMultisig } from './app/multisig.js';
import { drawNets, openNets } from './app/networks.js';
import { go, render, showPlace } from './app/page.js';
import { startPractice } from './app/practice.js';
import { repair } from './app/repair.js';
import { runShares } from './app/shares.js';
import { drawWords } from './app/source.js';
import { $, app, exposed, holdsSecret, hosted, IDLE, siteHome, t, usable } from './app/state.js';
import { runTool } from './app/tools.js';
import { connectionChanged, hideGive, inputChanged, phraseChanged, wipe } from './app/work.js';

let lastTouch = Date.now();

for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
for (const id of ['target-box', 'how-box']) $(id).addEventListener('submit', (e) => { e.preventDefault(); (app.view === 'repair' ? repair : find)(); });
$('target').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('phrase').focus(); } }); // an address has one line
$('form-find').addEventListener('submit', find);
$('fix-box').addEventListener('submit', (e) => e.preventDefault());
$('form-repair').addEventListener('submit', repair);
$('form-assets').addEventListener('submit', showAssets);
$('form-fixkey').addEventListener('submit', fixKey);
$('form-multisig').addEventListener('submit', showMultisig);
$('form-create').addEventListener('submit', create);
$('form-keys').addEventListener('submit', makeTable);
$('form-tool').addEventListener('submit', runTool);
$('form-shares').addEventListener('submit', runShares);
$('request-box').addEventListener('submit', runTool);
$('phrase').addEventListener('input', phraseChanged);
$('phrase').addEventListener('change', () => { if (core.readSeedQr($('phrase').value)) phraseChanged(); });
$('input').addEventListener('input', (e) => {
  if (e.target.id === 'phrase') return;
  if ($(e.target.id + '-err')) $(e.target.id + '-err').textContent = '';
  if (e.target.name === 'fix-choice' && app.practice) return startPractice();
  if (e.target.id === 'request') readRequest();
  inputChanged();
  if (e.target.id === 'request' && $('request').value.trim() && !core.readRequest($('request').value)) error('request', t('requestErr'));
});
$('vault-pick').addEventListener('click', () => $('vault-file').click());
$('vault-file').addEventListener('change', async () => {
  const files = [...$('vault-file').files].sort((x, y) => x.lastModified - y.lastModified); // the newest last
  const mine = app.run;
  // A keystore is small JSON; the storage files of a wallet can be many MB of binary, so read the bytes and keep only what is locked inside.
  const small = files.reduce((sum, f) => sum + f.size, 0) < 33_554_432;
  const text = small ? (await Promise.all(files.map((f) => f.arrayBuffer()))).map((b) => core.storageText(new Uint8Array(b))).join('\n') : '';
  $('vault-file').value = '';
  if (!files.length || !usable() || app.practice || app.view !== 'keystore' || app.run !== mine) return;
  const kind = core.vaultKind(text);
  // Of MetaMask the newest data is enough. The parts of Phantom belong together, the oldest first again.
  $('vault').value = kind === 'metamask' ? core.readMetaMask(text)[0].text : kind === 'phantom' ? core.readPhantom(text).reverse().map((x) => x.text).join('\n') : text;
  inputChanged();
  error('vault', kind ? '' : t('vaultErr'));
});
$('phrase').addEventListener('blur', () => setTimeout(() => { if (app.typing && document.activeElement !== $('phrase')) { app.typing = false; drawWords(); } }, 200));
$('practice').addEventListener('click', startPractice);
$('risk-accept').addEventListener('click', () => { if (!hosted || exposed) return; app.accepted = true; render(); $('main').focus(); });
$('practice-end').addEventListener('click', () => wipe());
$('wipe').addEventListener('click', () => { wipe('cleared'); });
$('network').addEventListener('click', () => openNets(false));
$('filter').addEventListener('input', drawNets);
$('nets-close').addEventListener('click', () => $('nets').close());
$('nets').addEventListener('close', () => $('nets-list').replaceChildren());
$('row-close').addEventListener('click', () => $('row').close());
$('row').addEventListener('close', () => $('row-body').replaceChildren());
menuBox(render);
// The logo leads to the home page of the website. The downloaded file, and a copy without a connection, stay with their own list of tasks.
$('brand').addEventListener('click', () => { $('menu-box').close(); if (!hosted || !navigator.onLine) return go('home'); if (holdsSecret()) window.open(siteHome(), '_blank', 'noopener'); else location.href = siteHome(); });
document.addEventListener('input', hideGive);
for (const n of document.querySelectorAll('.theme')) n.addEventListener('click', () => { app.theme = (app.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark'; render(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', render);
for (const id of ['pass', 'password', 'share-pass']) $(id + '-show').addEventListener('click', () => { $(id).type = $(id).type === 'password' ? 'text' : 'password'; render(); });
addEventListener('online', connectionChanged);
addEventListener('offline', connectionChanged);
addEventListener('pagehide', () => wipe());
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { lastTouch = Date.now(); app.unseen = false; }, true);
setInterval(() => { if (Date.now() - lastTouch > IDLE && !app.busy && !app.sealing && !app.unseen && holdsSecret()) wipe('idle'); }, 15000);

// v4seed.html#japanese starts with that word list, as in the older tool. The website links to a task: #find or #find,en.
const wanted = location.hash.slice(1).toLowerCase().split(',');
app.lang = langIn(wanted, navigator.languages);
for (const x of ['light', 'dark']) if (wanted.includes(x)) app.theme = x;
for (const [, jobs] of GROUPS) for (const j of jobs) if (j !== 'check' && wanted.includes(j)) app.view = j;
render();
showPlace();
for (const w of wanted) if (Object.hasOwn(core.LANGUAGES, w)) $('word-lang').value = w;
