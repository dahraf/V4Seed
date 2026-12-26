// The typed address, the networks it fits, and the way to search for it.
import * as core from '../core.js';
import { LOGOS } from '../logos.js';
import { choices, el, error, logo, options, pathParts } from './elements.js';
import { openNets } from './networks.js';
import { $, app, num, t } from './state.js';
import { inputChanged } from './work.js';

export const FRONT = ['BTC Bitcoin', 'ETH Ethereum', 'BSC Binance Smart Chain', 'TRX Tron', 'ETC Ethereum Classic'];
// Networks the typed address fits, the popular ones first, and the chosen one alone if there is one.
export const rank = (net) => { const at = FRONT.indexOf(net.id); return at >= 0 ? at : net.popular ? 10 : LOGOS[net.id] ? 11 : 12; };
export const typed = () => core.recognize($('target').value.replace(/\s+/g, '')).sort((a, b) => rank(a.net) - rank(b.net));
export const targets = () => typed().filter((x) => !app.picked || x.net.id === app.picked);
export const netsOf = (found) => [...new Map(found.map((f) => [f.net.id, f.net])).values()];

export function drawTarget() {
  const text = $('target').value.trim();
  const found = typed();
  const nets = netsOf(found);
  if (app.picked && !nets.some((n) => n.id === app.picked)) app.picked = '';
  $('target-state').className = nets.length ? 'ok' : 'hint';
  $('target-state').textContent = !text ? '' : !nets.length ? t('targetNot') : t(nets.length > 1 ? 'targetMany' : 'targetOne');
  // Redrawn only when the networks change, so that the logos do not appear anew at every key press.
  const print = JSON.stringify([app.lang, app.picked, nets.map((n) => n.id)]);
  $('coins').hidden = !nets.length;
  if ($('coins').dataset.print === print) return;
  const fresh = $('coins').dataset.nets !== nets.map((n) => n.id).join();
  $('coins').dataset.print = print;
  $('coins').dataset.nets = nets.map((n) => n.id).join();
  $('coins').classList.toggle('fresh', fresh);
  $('coins').classList.toggle('one', nets.length === 1);
  if (nets.length === 1) {
    const forms = core.formsOf(nets[0]).length > 1 ? t('forms')[found[0].form] : '';
    return $('coins').replaceChildren(logo(nets[0]), el('span', {}, el('b', {}, nets[0].name), forms ? el('small', {}, forms) : null));
  }
  const pick = (id) => { app.picked = id; inputChanged(); $('coins').querySelector('[aria-pressed=true]')?.focus(); };
  const button = (id, ...inside) => el('button', { type: 'button', 'aria-pressed': String(app.picked === id), onclick: () => pick(id) }, ...inside);
  const front = nets.slice(0, nets.length > 5 ? 4 : 5);
  const chosen = nets.find((n) => n.id === app.picked);
  if (chosen && !front.includes(chosen)) front[front.length - 1] = chosen;
  $('coins').replaceChildren(button('', el('span', { className: 'stack' }, ...nets.slice(0, 3).map(logo)), t('anyNet')), ...front.map((n) => button(n.id, logo(n), n.name)),
    ...(nets.length > 5 ? [el('button', { type: 'button', 'aria-haspopup': 'dialog', onclick: () => openNets(true) }, el('span', { className: 'coin letter', 'aria-hidden': 'true' }, '+' + num(nets.length - front.length)), t('moreNets'))] : []));
}

// The logo of the wallet a ready-made path is named after.
export const WALLET_SIGNS = { ledgerLive: ['ledger'], coinomi: ['ledger'], ledgerEtc: ['ledger'], ledger: ['ledger'], ledgerNew: ['ledger'], trust: ['trustwallet'], trezor: ['trezor'], custom: ['pen'] };

// Which wallet made the address: ready-made paths of the recognized network.
export function drawHow() {
  const first = targets()[0];
  $('how-wait').hidden = !!first;
  $('how-open').hidden = !first;
  if (!first) return;
  const presets = core.pathPresets(first.net, first.form);
  const evm = first.net.type === 'eth';
  const show = (p) => p.template && core.fillPath(p.template);
  options($('how'), [['auto', 'auto'], ...presets.map((p) => [p.id, p.id])]);
  choices('how', [['auto', t('howAuto'), t('howAutoText'), '', ['help']], ...presets.map((p) => [p.id, t('places')[p.kind], t('placeNotes')[p.kind === 'standard' && evm ? 'standardEvm' : p.kind], show(p), p.kind === 'standard' && evm ? ['metamask', 'trustwallet'] : WALLET_SIGNS[p.kind]])], 3);
  const how = $('how').value;
  $('path-box').hidden = how !== 'custom';
  $('deep-box').hidden = app.view !== 'find' || how === 'custom';
  const path = how === 'custom' ? core.normalizePath($('path').value) : how === 'auto' ? '' : show(presets.find((p) => p.id === how));
  $('how-parts').replaceChildren(...(path && core.isValidPath(path) ? [pathParts(path)] : []));
}

// The chosen way to search: { custom, preset }. custom is null after showing what is wrong.
export function howNow() {
  const how = $('how').value;
  if (how !== 'custom') return { custom: '', preset: how === 'auto' ? '' : how };
  const custom = core.normalizePath($('path').value);
  if (core.isValidPath(custom)) return { custom, preset: '' };
  error('path', t('pathErr'));
  return { custom: null, preset: '' };
}
