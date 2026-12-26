// Long searches, which can be stopped and continued.
import * as core from '../core.js';
import { breathe, el, span, value } from './elements.js';
import { app, num, t } from './state.js';
import { finish, progress } from './work.js';

const BATCH = 32;
// The browser makes seeds on all processor cores while this page makes the addresses of an earlier batch, so neither waits for the other.
const AHEAD = 2;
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
  const cardano = [...new Set(places.filter((p) => p.net.type === 'ada').map((p) => p.net.master))];
  const treeOf = async (x) => {
    const seed = await core.fastSeed(x.phrase, x.pass, rounds);
    const tree = core.treeFromSeed(seed, needWords ? { entropy: core.checkPhrase(x.phrase).entropy, pass: x.pass } : {});
    seed.fill(0);
    for (const master of cardano) await core.keepCardanoKey(tree, master);
    return tree;
  };
  const waiting = []; // batches whose trees are being made, in order
  const send = (batch) => { const trees = Promise.all(batch.map(treeOf)); trees.catch(() => {}); waiting.push({ batch, trees }); }; // whoever takes the batch sees the error
  const drop = () => { for (const { trees } of waiting.splice(0)) trees.then((all) => all.forEach(core.wipeTree), () => {}); };
  const test = async ({ batch, trees }) => {
    const made = await trees;
    let hit = null;
    for (const [i, tree] of made.entries()) {
      if (!hit && app.run === mine) {
        for (const p of places) { const row = core.rowAt(tree, p.net, p.form, p.path); if (row.address === p.address) { hit = { row, net: p.net, fix: batch[i] }; break; } }
      }
      core.wipeTree(tree);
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
  const ahead = rounds > 20000 ? 0 : AHEAD; // with so many rounds the addresses take no time beside the seeds
  try {
    let batch = [];
    for (const x of tries) {
      if (x) batch.push(x);
      else if (Date.now() - last > 40) { await breathe(); last = Date.now(); if (enough()) return null; }
      if (batch.length < BATCH) continue;
      send(batch);
      batch = [];
      if (waiting.length <= ahead) continue;
      const hit = await test(waiting.shift());
      if (hit || enough()) return hit;
    }
    if (batch.length) send(batch);
    while (waiting.length) {
      const hit = await test(waiting.shift());
      if (hit || enough()) return hit;
    }
    if (enough()) return null;
  } finally { end(); drop(); }
  const n = tried;
  finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('notLongText', num(n), where))] });
  return null;
}
