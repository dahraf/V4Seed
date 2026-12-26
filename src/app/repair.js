// Task: repair words, their order or a forgotten passphrase.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { howNow, targets } from './address.js';
import { el, error, pause, plain, plate, value } from './elements.js';
import { longSearch } from './long-search.js';
import { go } from './page.js';
import { $, app, IDLE, list, num, t } from './state.js';
import { clear, finish, job, progress } from './work.js';

export const repair = job(async (mine) => {
  const fits = targets();
  if (!fits.length) return error('target', t('targetErr'));
  if (fits.every((x) => !core.kindFits('bip39', x.net, x.form))) return error('target', t('repairBip39'));
  const mode = $('fix').value;
  const words = core.normalizePhrase($('phrase').value);
  const language = core.languageOf(words);
  const count = words ? words.split(' ').length : 0;
  const unknown = words.split(' ').filter((w) => !core.isWord(w, language)).length;
  // One slip is searched on many paths. Several unknown words are searched on one.
  const single = mode === 'words' && count >= 11 && unknown <= 1 && !(unknown && count % 3);
  const plan = mode === 'words' ? core.wordPlan(words, language) : null;
  if (mode === 'words' && !single && !plan) return error('phrase', t('repairErr'));
  if (mode === 'pass' && !core.checkPhrase(words, language).ok) return error('phrase', t('passWords'));
  const places0 = $('fixed').value.replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15).split(/[\s,،]+/).filter(Boolean).map(Number);
  const order = mode === 'order' ? core.orderPlan(words, places0, language) : null;
  if (mode === 'order' && !order) return unknown || count < 12 || count % 3 ? error('phrase', t('orderErr')) : error('fixed', t('fixedErr', num(core.MAX_LOOSE)));
  const guesses = mode === 'pass' ? core.passwordPlan($('guesses').value, $('mix').checked) : null;
  if (mode === 'pass' && !guesses?.total) return error('guesses', guesses ? t('guessesErr') : t('mixMany', num(core.MAX_PIECES)));
  const rounds = core.parseNumber($('rounds').value);
  if (!(rounds >= 1 && rounds <= 1e7)) return error('rounds', t('roundsErr'));

  // The first few addresses of each kind are enough here: every try costs a slow seed calculation.
  const seen = new Set();
  const places = [];
  const { custom, preset } = howNow();
  if (custom === null) return;
  /** @type {(x: Target) => { path: string, master?: string }[]} */
  const pathsOf = (x) => (custom ? [{ path: custom }] : (preset ? core.presetPaths(x.net, x.form, preset) : core.likelyPaths(x.net, x.form)).slice(0, x.net.popular || app.picked ? 5 : 1));
  for (const x of fits) for (const { path, master = '' } of pathsOf(x)) {
    const key = [x.net.type, x.net.args, x.form, path, x.net.v, master].join();
    if (!seen.has(key)) { seen.add(key); places.push({ ...x, path, net: core.withMaster(x.net, master) }); }
  }
  const search = plan ?? order;
  const total = guesses?.total ?? search?.total ?? 0;
  const long = !single || (count % 3 === 1 && plan);
  const about = [mode, places[0].address, places[0].net.id, places[0].path, Math.round(total), search?.blocks ?? 0];
  const from = core.readResume($('resume').value, about);
  if (long && !(from < (search?.blocks ?? total))) return error('resume', t('resumeErr'));
  let tried = 0;
  const needWords = places.some((p) => core.needsWords(p.net));
  const attempt = async (phrase, pass) => {
    tried++;
    progress(t('busyRepair', num(tried), ''), 0, 0);
    const seed = await core.fastSeed(phrase, pass, rounds);
    const tree = core.treeFromSeed(seed, needWords ? { entropy: core.checkPhrase(phrase).entropy, pass } : {});
    seed.fill(0);
    let hit = null;
    for (const p of places) {
      const row = core.rowAt(tree, p.net, p.form, p.path);
      if (row.address === p.address) { hit = { row, net: p.net }; break; }
    }
    core.wipeTree(tree);
    await pause();
    return hit;
  };
  const done = (fix, hit, pass) => {
    const parts = core.showWords(fix.phrase.split(' '), language).split(/\s/);
    const kind = pass === undefined ? fix.kind : 'pass';
    const text = kind === 'many' ? list(fix.changed.map(([at, w]) => t('fixOne', num(at), w.normalize('NFC')))) : t('fixKind')[kind](num(fix.at ?? 0), (fix.word ?? '').normalize('NFC'), num(fix.with ?? 0));
    finish({ draw: () => [
      el('h2', {}, t('fixed')),
      el('p', { className: 'blur' }, text),
      pass === undefined ? null : el('p', {}, el('span', { className: 'data blur' }, pass)),
      plate(parts),
      el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { const p = pass; clear(); if (!app.practice) { $('phrase').value = parts.join(' '); if (p !== undefined) $('pass').value = p; $('target').value = ''; } go('keys'); } }, sign('keys'), t('useThese'))),
      el('dl', {}, ...plain(t('network'), hit.net.name), ...plain(t('address'), hit.row.address), ...plain(t('pathCol'), hit.row.path), ...value(t('priv'), hit.row.privateKey, { secret: true })),
      el('p', { className: 'warn' }, t('keyWarn')),
    ].filter(Boolean) });
  };
  if (single && !from) {
    let last = Date.now();
    for (const fix of core.repairs(words, language)) {
      const hit = await attempt(fix.phrase, $('pass').value);
      if (app.run !== mine) return;
      if (hit) return done(fix, hit);
      if (Date.now() - last > 200) { await pause(); last = Date.now(); }
    }
    const n = tried;
    if (!long) return finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('notFixedText', num(n)))] });
  }
  const typedPass = $('pass').value;
  const tries = function* () {
    if (!guesses) { for (const x of plan ? core.wordTries(plan, from) : core.orderTries(order, from)) yield x && { ...x, pass: typedPass }; return; }
    let block = 0;
    for (const pass of guesses.guesses()) { if (block >= from) yield { phrase: words, pass, block }; block++; }
  };
  const began = Date.now();
  // A few hundred tries go over every likely path, more of them only over the first.
  const hit = await longSearch(mine, { tries: tries(), total, share: 1 - from / (search?.blocks ?? total), places: total <= 500 ? places : places.slice(0, 1), rounds, about, again: () => repair() });
  if (!hit || app.run !== mine) return;
  // Nobody may be sitting there any more: the words come covered, and stay until someone touches the page.
  if (Date.now() - began > IDLE / 2) { document.body.classList.add('private'); app.unseen = true; }
  done({ ...hit.fix, kind: order ? 'order' : 'many' }, hit, guesses ? hit.fix.pass : undefined);
});
