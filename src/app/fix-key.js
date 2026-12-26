// Task: a damaged private key.
import * as core from '../core.js';
import { rank } from './address.js';
import { breathe, el, error, pause, plain, span, value } from './elements.js';
import { go, render } from './page.js';
import { $, app, list, num, t } from './state.js';
import { finish, job, progress } from './work.js';

export const fixKey = job(async (mine) => {
  const damaged = core.readDamaged($('broken').value);
  const text = $('broken-address').value.trim();
  const fits = text ? core.recognize(text).filter((x) => !core.needsSeed(x.net)).sort((x, y) => rank(x.net) - rank(y.net)) : [];
  if (!damaged) return error('broken', t('brokenErr', num(core.MAX_HOLES)));
  if (text && !fits.length) return error('broken-address', t('targetErr'));
  if (damaged.kind === 'hex' && !fits.length) return error('broken-address', t('brokenNeeds'));
  const total = core.damageSize(damaged);
  const began = Date.now();
  let last = began;
  progress('…', 0, total);
  await pause();
  /** @type {Iterator<any>} */
  const work = core.fixKey(damaged, fits);
  let step = work.next();
  for (; !step.done; step = work.next()) {
    if (Date.now() - last < 40) continue;
    const left = ((Date.now() - began) / step.value) * Math.max(0, total - step.value);
    progress(t('busyKey', num(step.value), num(total), Date.now() - began > 2000 ? span(left) : ''), step.value, total);
    await breathe();
    last = Date.now();
    if (app.run !== mine) return;
  }
  if (app.run !== mine) return;
  const hit = step.value;
  if (!hit) return finish({ draw: () => [el('h2', {}, t('notFixed')), el('p', {}, t('brokenNone'))] });
  if (hit.kind === 'sealed') return finish({ draw: () => [el('h2', {}, t('keyFixed')), el('p', {}, t('sealedFixed')), el('dl', {}, ...value(t('locked6p'), hit.text, { secret: true })),
    app.practice ? null : el('button', { type: 'button', className: 'second', onclick: () => { const x = hit.text; go('bip38'); $('sealed').value = x; document.querySelector('[name=tool][value=unlock]').checked = true; render(); $('password').focus(); } }, t('tUnlock'))].filter(Boolean) });
  if (hit.kind === 'hex') return finish({ draw: () => [el('h2', {}, t('keyFixed')), el('p', {}, t('keySame')), el('dl', {}, ...plain(t('address'), hit.row.address), ...value(t('priv'), hit.text, { secret: true })), el('p', { className: 'warn' }, t('keyWarn'))] });
  const key = core.readKey(hit.text);
  /** @type {{ net: Network, form: string, address?: string }[]} */
  const nets = fits.length ? fits : core.NETWORKS.filter((n) => n.v?.[2] === hit.version && core.formsOf(n).includes('legacy')).sort((x, y) => rank(x) - rank(y)).slice(0, 1).flatMap((net) => ['segwit', 'legacy'].filter((f) => core.formsOf(net).includes(f)).map((form) => ({ net, form })));
  const rows = key.compressed ? nets.map((x) => ({ net: x.net, wanted: x.address, ...core.keyRow(x.net, x.form, key.priv) })) : [];
  key.priv.fill(0);
  const same = fits.length && key.compressed ? rows.find((x) => x.address === x.wanted) : null;
  finish({ draw: () => [
    el('h2', {}, t('keyFixed')), el('p', { className: same === undefined ? 'warn' : 'note' }, t(same === undefined ? 'keyOther' : same ? 'keySame' : 'keySum')),
    el('dl', {}, ...(same ? [same] : fits.length ? [] : rows).flatMap((x) => plain(list([t('address'), x.net.name]), x.address)), ...value(key.compressed ? 'WIF' : `WIF (${t('uncompressed')})`, hit.text, { secret: true })),
    el('p', { className: 'warn' }, t('keyWarn')),
  ] });
});
