// Long searches, which can be stopped and continued.
import * as core from '../core.js';
import { breathe, el, span, value } from './elements.js';
import { app, num, t } from './state.js';
import { finish, progress } from './work.js';

const ASK_FROM = 20 * 60000; // a longer search starts only after the visitor has seen how long it takes

// Tries phrases or passphrases until one gives the typed address. The browser makes many seeds side by side.
// tries yields { phrase, pass, block } and null now and then. share: the part of the search that is left, from 0 to 1.
export async function longSearch(mine, { tries, total, share, places, rounds, about, again }) {
  const start = app.agreed;
  app.agreed = false;
  const where = places.length > 1 ? t('wherePlaces') : t('where', places[0].net.name, places[0].path);
  const needWords = places.some((p) => core.needsWords(p.net));
  const all = total * share;
  const began = Date.now();
  let last = began;
  let tried = 0;
  let block = null;
  const code = () => core.resumeCode(block, about);
  const stopped = () => ({ draw: () => [el('h2', {}, t('stopped')), el('p', {}, t('stoppedText', num(tried))), ...(block === null ? [] : [el('dl', {}, ...value(t('resume'), code(), { qr: false })), el('p', { className: 'hint' }, t('stoppedHint'))])] });
  app.whenStopped = stopped;
  const awake = async () => { try { const lock = await navigator.wakeLock?.request('screen'); if (app.run !== mine) lock?.release(); else screenLock = lock; } catch { /* the visitor keeps the screen on */ } };
  let screenLock = null;
  const seen = () => { if (document.visibilityState === 'visible' && app.run === mine) awake(); };
  document.addEventListener('visibilitychange', seen);
  awake();
  const end = () => { document.removeEventListener('visibilitychange', seen); screenLock?.release(); if (app.run === mine) app.whenStopped = null; };
  const test = async (batch) => {
    const made = await Promise.all(batch.map((x) => core.fastSeed(x.phrase, x.pass, rounds)));
    let hit = null;
    for (const [i, seed] of made.entries()) {
      if (!hit && app.run === mine) {
        const tree = core.treeFromSeed(seed, needWords ? { entropy: core.checkPhrase(batch[i].phrase).entropy, pass: batch[i].pass } : {});
        for (const p of places) { const row = core.rowAt(tree, p.net, p.form, p.path); if (row.address === p.address) { hit = { row, net: p.net, fix: batch[i] }; break; } }
        core.wipeTree(tree);
      }
      seed.fill(0);
      if (Date.now() - last > 40) { await breathe(); last = Date.now(); }
    }
    if (app.run !== mine) return null;
    tried += batch.length;
    block = batch.at(-1).block;
    const left = tried < 300 && Date.now() - began < 5000 ? 0 : ((Date.now() - began) / tried) * Math.max(0, all - tried);
    progress(t('busyLong', num(tried), num(Math.round(all)), left ? span(left) : '', where, left > ASK_FROM ? code() : ''), Math.min(tried, all), all);
    if (!start && left > ASK_FROM) {
      end();
      finish({ draw: () => [el('h2', {}, t('longTitle')), el('p', {}, t('longText', span(left), num(Math.round(all)), where)), el('ul', {}, ...t('longTips').map((x) => el('li', {}, x))),
        el('button', { type: 'button', className: 'main', onclick: () => { app.agreed = true; again(); } }, t('longStart'))] });
    }
    return hit;
  };
  const enough = () => app.run !== mine || !!app.output;
  let batch = [];
  for (const x of tries) {
    if (x) batch.push(x);
    else if (Date.now() - last > 40) { await breathe(); last = Date.now(); if (enough()) return null; }
    if (batch.length < 32) continue;
    const hit = await test(batch);
    if (hit || enough()) { end(); return hit; }
    batch = [];
  }
  const hit = batch.length ? await test(batch) : null;
  end();
  if (hit || enough()) return hit;
  const n = tried;
  finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('notLongText', num(n), where))] });
  return null;
}
