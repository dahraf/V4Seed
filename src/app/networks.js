// The dialog with the networks.
import * as core from '../core.js';
import { netsOf, typed } from './address.js';
import { el, logo } from './elements.js';
import { $, app, t } from './state.js';
import { inputChanged } from './work.js';

let netId = 'BTC Bitcoin';
let choosing = false; // the network dialog is open for the typed address

export const network = () => core.findNetwork(netId);

// The dialog with every network, or with those the typed address fits.
export function openNets(forTarget) { choosing = forTarget; $('filter').value = ''; drawNets(); $('nets').showModal(); }
export function drawNets() {
  const chosen = choosing ? app.picked : netId;
  const all = choosing ? netsOf(typed()) : core.NETWORKS;
  const search = $('filter').value.trim().toLowerCase();
  const fits = all.filter((n) => (n.id + ' ' + n.same.join(' ')).toLowerCase().includes(search));
  const item = (n) => { const b = el('button', { type: 'button', onclick: () => pickNet(n.id) }, logo(n), el('b', {}, n.name, search && !n.id.toLowerCase().includes(search) ? el('small', {}, t('sameAs', n.same.find((x) => x.toLowerCase().includes(search)) ?? '')) : ''), el('span', {}, n.ticker)); b.dataset.net = n.id; if (n.id === chosen) b.setAttribute('aria-current', 'true'); return b; };
  const group = (name, nets, className) => (nets.length ? [el('h3', {}, name), el('div', { className }, ...nets.map(item))] : []);
  $('nets-list').replaceChildren(...(!fits.length ? [el('p', { className: 'hint' }, t('noNet'))] : search ? [el('div', { className: 'rows' }, ...fits.map(item))]
    : [...group(t('popular'), fits.filter((n) => n.popular), 'grid'), ...group(t('others'), fits.filter((n) => !n.popular), 'rows')]));
}
function pickNet(id) {
  $('nets').close();
  if (choosing) { app.picked = id; return inputChanged(); }
  if (id === netId) return;
  netId = id;
  $('form').replaceChildren();
  $('place').replaceChildren();
  inputChanged();
}
