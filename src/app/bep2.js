// Task: sign the return of a BEP2 token.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { el, error, link, pause, plain, value } from './elements.js';
import { openSource } from './source.js';
import { $, app, num, online, t } from './state.js';
import { finish, progress } from './work.js';

// The three steps of moving a BEP2 token. This tool is the middle one.
export function drawRoute() {
  $('route').dataset.g = 'gOld';
  $('route').replaceChildren(...t('route').map(([net, name, text], i) => el('li', { className: i === 1 ? 'now' : '' }, el('i', { className: 'cube' }, sign(['check', 'plane', 'send'][i])), el('small', {}, net), el('b', {}, `${num(i + 1)}. ${name}`), el('span', {}, text))));
  if ($('route').children[1]) $('route').children[1].setAttribute('aria-current', 'step');
  $('to-online').hidden = app.practice || !!$('request').value.trim();
}

// The code made by the online page fills in the four fields.
export function readRequest() {
  const x = core.readRequest($('request').value);
  if (x) for (const [id, v] of [['old-address', x.from], ['token', x.symbol], ['amount', core.showBep2Amount(x.amount)], ['to', x.to]]) { $(id).value = v; error(id, ''); }
  if (x) $('by-hand').open = true; // the destination has to be compared
}

export async function signTransfer(mine) {
  const from = core.recognize($('old-address').value).filter((x) => x.net.id === 'BEP2 BNB Beacon Chain (closed)');
  const symbol = core.readBep2Symbol($('token').value);
  const amount = core.readBep2Amount($('amount').value);
  const to = core.recognize($('to').value).find((x) => x.net.id === 'ETH Ethereum')?.address;
  if (!from.length) error('old-address', t('oldAddressErr'));
  if (!symbol) error('token', t('tokenErr'));
  if (!amount) error('amount', t('amountErr'));
  if (!to) error('to', t('toErr'));
  if (!from.length || !symbol || !amount || !to) return;
  progress('…');
  await pause();
  if (app.run !== mine) return;
  const src = await openSource(mine);
  if (!src || app.run !== mine) return;
  /** @type {Iterator<any>} */
  const work = core.findAddress(src.tree, from);
  let step = work.next();
  for (let i = 1; !step.done; i++, step = work.next()) if (i % 8 === 0) {
    progress(t('busyFind', num(step.value.done), num(step.value.total)), step.value.done, step.value.total);
    await pause();
    if (app.run !== mine) return core.wipeTree(src.tree);
  }
  const match = step.value;
  const node = match && src.tree.root.derive(match.path);
  // Nothing is signed unless the words really own the typed address.
  const mineIt = match && core.rowAt(src.tree, match.net, match.form, match.path).address === from[0].address;
  const signed = mineIt ? core.signBep2(node.privateKey, symbol, amount, to) : null;
  node?.wipePrivateData();
  core.wipeTree(src.tree);
  if (!signed) return error('old-address', t('notYours'));
  return finish({ draw: () => [
    el('h2', {}, t('bep2Done')), el('p', {}, t('bep2DoneText')),
    el('dl', {}, ...value(t('answer'), core.writeSigned({ from: from[0].address, symbol, amount, to, ...signed }))),
    el('dl', {}, ...plain(t('token'), symbol), ...plain(t('amount'), core.showBep2Amount(amount)), ...value(t('to'), to), ...value(t('pub'), signed.publicKey), ...value(t('signature'), signed.signature)),
    el('details', {}, el('summary', {}, t('signedText')), el('p', { className: 'data' }, signed.message)),
    el('h3', {}, t('bep2Next')), el('ol', {}, ...t('bep2Steps').map((s) => el('li', {}, s))),
    link(online(), [sign('send'), t('toFinish')], { className: 'second' }),
    el('pre', {}, 'https://dahraf.github.io/V4Seed/bep2.html'),
    el('p', { className: 'warn' }, t('tFake')),
  ] });
}
