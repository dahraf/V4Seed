// Task: the addresses of a wallet with several signers, and whether an address belongs to it.
import * as core from '../core.js';
import { copy, el, error, fold, folds, logo, pause, plain, value } from './elements.js';
import { $, app, list, num, t } from './state.js';
import { finish, job, progress, drawOutput } from './work.js';

const FEW = 3; // addresses shown at first on each side
const DEEP = 1000; // how far an address is looked for on each side
const whole = (text) => `\u2068${text}\u2069`; // keeps Latin words and numbers in one piece in a text from right to left

export const readPlan = () => core.readMultisig($('cosigners').value, Number($('cosig-need').value), $('cosig-form').value);

export const showMultisig = job(async (mine) => {
  const plan = readPlan();
  if ('error' in plan) return error('cosigners', t('msErrors')[plan.error]);
  const wanted = $('cosigner-address').value.trim();
  if (wanted && !core.recognize(wanted).some((x) => x.net === plan.net)) return error('cosigner-address', t('targetErr'));
  const at = core.multisigAddresses(plan);
  const ranged = core.isRanged(plan);
  const chains = Array.from({ length: plan.chains }, (_, i) => i);
  const same = (address) => address === wanted || (/^(bc|tb)1/i.test(wanted) && address === wanted.toLowerCase());
  let hit = null;
  if (wanted) {
    const total = (ranged ? DEEP : 1) * chains.length;
    let last = Date.now();
    progress('…', 0, total);
    await pause();
    search: for (let i = 0; i < (ranged ? DEEP : 1); i++) for (const chain of chains) {
      if (same(at(chain, i))) { hit = { chain, index: i }; break search; }
      if (Date.now() - last < 40) continue;
      progress(t('busyKey', num(i * chains.length + chain + 1), num(total), ''), i * chains.length + chain + 1, total);
      await pause();
      last = Date.now();
      if (app.run !== mine) return;
    }
  }
  const text = core.multisigDescriptor(plan);
  const rows = chains.map((chain) => Array.from({ length: ranged ? FEW : 1 }, (_, i) => at(chain, i)));
  const side = (chain) => (plan.chains > 1 ? t(chain ? 'chChange' : 'chReceive') : t('address'));
  finish({ draw: () => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    return [
      el('div', { className: 'title' }, logo(plan.net), el('h2', {}, t('msTitle', num(plan.need), num(plan.signers.length)))),
      el('p', { className: 'hint' }, list([plan.net.name, { legacy: 'P2SH', script: 'P2WSH', wrappedScript: 'P2SH-P2WSH' }[plan.form]])),
      wanted ? el('p', { className: hit ? 'ok' : 'warn', role: 'status' }, hit ? t('msFound', whole(list([side(hit.chain), ...(ranged ? [`Index ${hit.index}`] : [])]))) : t('msNotFound', num(ranged ? DEEP : 1))) : null,
      ...rows.flatMap((some, chain) => [el('h3', {}, side(chain)), el('dl', { className: 'addresses' }, ...some.flatMap((address, i) => value(ranged ? `Index ${i}` : t('address'), address)))]),
      ranged ? el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { for (const [chain, some] of rows.entries()) for (let i = 0; i < 10; i++) some.push(at(chain, some.length)); drawOutput(); } }, t('moreRows'))) : null,
      el('h3', {}, t('msBackup')), el('p', {}, t('msBackupText', num(plan.need))),
      el('p', { dir: 'ltr' }, el('code', { className: 'data' }, text)),
      el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => copy(text, note) }, t('copy'))), note,
      folds('foldKeys', fold('key', 'msSigners', el('dl', { className: 'addresses' }, ...plan.signers.flatMap((s, i) => plain(t('msSigner', num(i + 1)), s.origin ? s.origin.replace('/', ': m/') : t('msUnknown')))))),
    ].filter(Boolean);
  } });
});
