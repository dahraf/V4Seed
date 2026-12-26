// Task: find the path and key of an address.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { howNow, targets } from './address.js';
import { el, error, logo, pathParts, pause, plain, value } from './elements.js';
import { go } from './page.js';
import { openSource } from './source.js';
import { $, app, num, t } from './state.js';
import { finish, job, progress } from './work.js';

function foundDraw(row, net, wallet, before = []) {
  return () => [
    el('h2', {}, t('found')), el('p', {}, t('foundText')), ...before,
    el('div', { className: 'title' }, logo(net), el('b', {}, net.name)),
    el('dl', {}, ...plain(t('address'), row.address), ...plain(t('pathCol'), row.path), ...(wallet ? [el('dt', {}, t('walletStyle')), el('dd', {}, t('wallets')[wallet] ?? t('places')[wallet])] : [])), pathParts(row.path, true), el('dl', {}, ...value(t('priv'), row.privateKey, { secret: true })),
    /^(eth|rsk)/.test(net.type) ? el('p', { className: 'note' }, t('foundEvm')) : null,
    el('p', { className: 'warn' }, t('keyWarn')),
  ].filter(Boolean);
}

export const find = job(async (mine) => {
  const fits = targets();
  const { custom, preset } = howNow();
  if (!fits.length) error('target', t('targetErr'));
  if (!fits.length || custom === null) return;
  progress('…');
  await pause();
  if (app.run !== mine) return;
  const src = await openSource(mine, null, (kind) => fits.some((x) => core.kindFits(kind, x.net, x.form)));
  if (!src || app.run !== mine) return;
  const canUse = (x) => (src.kind ? core.kindFits(src.kind, x.net, x.form) : src.tree.entropy || !core.needsWords(x.net) ? src.tree.seed || !core.needsSeed(x.net) : false);
  const usableTargets = fits.filter(canUse);
  if (!usableTargets.length) { core.wipeTree(src.tree); return error($('src-kind').value, t(fits.every((x) => core.needsWords(x.net)) ? 'needWords' : 'needSeed')); }
  let match = null;
  let total = 0;
  let before = 0;
  // The same words can by chance be valid in another way too, so that is tried as well.
  for (const next of [null, ...(src.more ?? [])]) {
  if (next) {
    const tree = await next();
    if (!tree) continue; // Aezeed with another password
    core.wipeTree(src.tree);
    src.tree = tree;
    before = total;
    if (app.run !== mine) return core.wipeTree(src.tree);
  }
  /** @type {Iterator<any>} */
  const work = core.findAddress(src.tree, usableTargets, { custom, preset, deep: $('deep').checked });
  for (let i = 1; ; i++) {
    const step = work.next();
    if (step.done) { match = step.value; break; }
    total = before + step.value.total;
    if (i % 8 === 0) {
      progress(t('busyFind', num(before + step.value.done), num(total)), before + step.value.done, total);
      await pause();
      if (app.run !== mine) return core.wipeTree(src.tree);
    }
  }
  if (match) break;
  }
  if (match) {
    const row = core.rowAt(src.tree, match.net, match.form, match.path);
    core.wipeTree(src.tree);
    // The rule of this page: no key unless its address is the typed one.
    if (row.address !== match.address) throw new Error('address mismatch');
    return finish({ draw: foundDraw(row, match.net, match.wallet) });
  }
  const seen = new Set();
  const shown = [];
  for (const { net, form } of usableTargets) {
    const path = core.fillPath(src.tree.kind ? core.kindTemplate(src.tree.kind, net, form) : core.pathTemplate(net, form));
    if (src.tree.kind && !core.kindFits(src.tree.kind, net, form)) continue;
    const { address } = core.rowAt(src.tree, net, form, path);
    if (!seen.has(address) && shown.length < 5) { seen.add(address); shown.push([`${net.name}  ${path}`, address]); }
  }
  core.wipeTree(src.tree);
  finish({ draw: () => [
    el('h2', {}, t('none')), el('p', {}, t('noneText', num(total))),
    el('dl', {}, ...shown.flatMap(([n, a]) => plain(n, a))),
    el('div', { className: 'acts' },
      app.picked || preset ? el('button', { type: 'button', className: 'second', onclick: () => { app.picked = ''; $('how').value = 'auto'; find(); } }, sign('again'), t('tryAll')) : null,
      $('deep').checked ? null : el('button', { type: 'button', className: 'second', onclick: () => { $('deep').checked = true; find(); } }, sign('find'), t('tryDeep')),
      el('button', { type: 'button', className: 'second', onclick: () => go('repair') }, sign('repair'), t('tryRepair'))),
  ] });
});
