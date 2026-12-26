// One job at a time: start, progress, answer, and clearing. Changed input clears an old answer.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { el, error, eye } from './elements.js';
import { makeTable } from './keys.js';
import { network } from './networks.js';
import { render } from './page.js';
import { sourceDone } from './source.js';
import { $, app, holdsSecret, SECRETS, t, usable } from './state.js';

let quiet = 0; // the time a table was started by typing: it must not take the focus or flash
let soon = 0; // timer of the next such table

export function drawOutput() {
  const box = $('output');
  if (app.busy) {
    const bar = el('progress', { max: app.busy.max || 1 });
    if (app.busy.max) bar.value = app.busy.value;
    box.replaceChildren(el('p', { id: 'busy-text' }, app.busy.text), bar, el('button', { type: 'button', className: 'danger', onclick: () => { const say = app.whenStopped; clear(); if (say) finish(say()); else render(); } }, sign('stop'), t('stop')));
  } else if (app.output) box.replaceChildren(el('div', { className: `acts tools${$('phrase-eye').offsetParent ? ' again' : ''}` }, eye()), ...app.output.draw(), el('div', { className: 'acts again' }, el('button', { type: 'button', className: 'danger', onclick: () => { wipe('cleared'); $('notice').scrollIntoView({ block: 'center' }); } }, sign('trash'), t('wipeDone'))));
  else box.replaceChildren(...(t('guides')[app.view] ? [el('div', { className: 'guide' }, el('h2', {}, t('guide')), el('ol', {}, ...t('guides')[app.view].map((s) => el('li', {}, s))))] : []), el('p', { className: 'empty' }, t({ find: 'emptyFind', repair: 'emptyRepair', create: 'emptyCreate', keys: 'emptyKeys' }[app.view] ?? 'emptyTools')));
}

export function progress(text, value, max) {
  if (quiet && Date.now() - quiet < 900) return;
  const first = !app.busy;
  app.busy = { text, value, max };
  if (first) return render();
  if (!$('busy-text')) return drawOutput();
  $('busy-text').textContent = text;
  const bar = $('output').querySelector('progress');
  if (max) { bar.max = max; bar.value = value; }
}

export function finish(answer) {
  app.busy = null;
  app.output = answer;
  render();
  if (quiet) return;
  $('output').focus({ preventScroll: true });
  if (matchMedia('(max-width:47.99rem)').matches) $('output').scrollIntoView({ block: 'start' });
}

export function clear() {
  app.run++;
  clearTimeout(soon);
  app.busy = null;
  app.sealing = false;
  quiet = 0;
  app.whenStopped = null;
  app.output?.wipe?.();
  app.output = null;
  app.showKeys = false;
  if ($('row').open) $('row').close();
  $('row-body').replaceChildren();
  for (const n of document.querySelectorAll('#input .err[role=alert]')) n.textContent = '';
}

export function wipe(message = '') {
  clear();
  app.practice = false;
  app.unseen = false;
  app.typing = false;
  app.picked = '';
  for (const id of [...SECRETS, 'target', 'path', 'base', 'request', 'old-address', 'token', 'amount', 'to', 'fixed', 'resume', 'broken-address', 'cosigner-address']) $(id).value = '';
  for (const [id, v] of [['rounds', '2048'], ['account', '0'], ['start', '0'], ['rows', '10'], ['child-index', '0'], ['src-kind', 'phrase']]) $(id).value = v;
  for (const id of ['pass', 'password', 'share-pass']) $(id).type = 'password';
  app.kindsOf = { text: '', kinds: [] };
  if ($('how').options.length) $('how').value = 'auto';
  $('hardened').checked = $('deep').checked = $('by-hand').open = $('mix').checked = $('tries-mix').checked = $('tries-box').open = $('resume-box').open = false;
  app.agreed = false;
  app.notice = message;
  document.body.classList.remove('printing');
  $('sheet').replaceChildren();
  render();
}

// The donation page is never offered next to words, keys or a result.
export function hideGive() { for (const n of document.querySelectorAll('.give')) n.hidden = !!app.output || holdsSecret(); }

export function connectionChanged() {
  if (navigator.onLine && !app.accepted && holdsSecret()) wipe('wiped');
  else render();
}

// An old answer must not stay next to changed input.
export function inputChanged() {
  if (app.output || app.busy || quiet) clear();
  app.agreed = false;
  app.notice = '';
  render();
  liveTable();
}

// The table of addresses follows the typing, but only once the words are complete and correct, so never half a phrase.
// Searching and repairing are far slower and keep their button.
function liveTable() {
  clearTimeout(soon);
  if (app.view !== 'keys' || !$('live').checked || !usable() || !sourceDone()) return;
  if ($('src-kind').value === 'xkey' && !core.parseExtendedKey($('xkey').value, network())) return;
  const count = core.parseNumber($('rows').value);
  if (!(count >= 1 && count <= 50) || $('rounds').value.trim() !== '2048') return;
  if ($('place').value === 'custom' && !core.isValidPath(core.normalizePath($('base').value))) return;
  soon = setTimeout(() => { if (app.view === 'keys' && !app.busy && !app.output) makeTable(null, true); }, 600);
}

/** @param {{ inputType?: string, data?: string | null }} [e] */
export function phraseChanged(e) {
  // A scanned SeedQR arrives as digits. While digits come one by one, a part of a long code could pass as a short one, so that waits until the field is left.
  const scanned = !(e?.inputType === 'insertText' && e.data?.length === 1) && core.readSeedQr($('phrase').value);
  if (scanned) $('phrase').value = scanned;
  app.typing = true;
  error('phrase', '');
  inputChanged();
}

const focusError = () => { const bad = [...document.querySelectorAll('#input .err[role=alert]')].find((n) => n.textContent && !n.closest('[hidden]')); if (bad) document.querySelector(`[aria-describedby~="${bad.id}"]`)?.focus(); };

// Common start and end of every job.
export function job(work) {
  return async (event, byTyping = false) => {
    event?.preventDefault?.();
    if (app.busy || !usable()) return;
    clear();
    quiet = byTyping ? Date.now() : 0;
    if (!byTyping) app.typing = false;
    const mine = app.run;
    try {
      await work(mine);
    } catch (e) {
      if (app.run !== mine) return;
      app.busy = null;
      app.notice = 'badPath';
      render();
      if (quiet) return void (quiet = 0);
      $('notice').scrollIntoView({ block: 'center' });
      return;
    }
    if (app.run !== mine) return;
    if (app.busy) { app.busy = null; render(); }
    if (!app.output) { render(); if (!quiet) focusError(); }
    quiet = 0;
  };
}
