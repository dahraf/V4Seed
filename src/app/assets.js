// Task: which coins the words hold.
import * as core from '../core.js';
import { at as langAt, LANGS } from '../lang.js';
import { FRONT, rank } from './address.js';
import { copy, el, error, link, logo, pause, value } from './elements.js';
import { bornNotes, openSource } from './source.js';
import { $, app, num, online, t } from './state.js';
import { finish, job, progress } from './work.js';

const FORMS = ['segwit', 'wrapped', 'taproot', 'legacy', 'cashaddr'];
export const showAssets = job(async (mine) => {
  progress('…');
  await pause();
  if (app.run !== mine) return;
  const src = await openSource(mine, null, () => true);
  if (!src || app.run !== mine) return;
  const { tree } = src;
  src.seed?.fill(0);
  const rows = [];
  const add = (net, form, path, note = '', check = false) => {
    let row;
    try { row = core.rowAt(tree, net, form, path); } catch { return; }
    const old = row.address && rows.find((x) => x.address === row.address);
    if (old) { if (!old.nets.includes(net)) old.nets.push(net); return; }
    if (row.address) rows.push({ nets: [net], form, address: row.address, path, note, check });
  };
  // Words of one key belong to one network, which may not be a popular one: Monero, Algorand, TON.
  const fitting = (net) => core.formsOf(net).filter((f) => core.kindFits(tree.kind, net, f));
  const front = core.NETWORKS.filter((n) => n.popular || FRONT.includes(n.id) || (tree.only && fitting(n).length)).sort((x, y) => rank(x) - rank(y));
  for (const net of front) {
    if (!tree.kind && (core.needsWords(net) ? !tree.entropy : core.needsSeed(net) && !tree.seed)) continue;
    const online = ['BTC Bitcoin', 'ETH Ethereum'].includes(net.id);
    const forms = core.formsOf(net);
    const own = FORMS.filter((f) => forms.includes(f) && !(f === 'legacy' && forms.includes('cashaddr')) && core.kindFits(tree.kind ?? 'bip39', net, f));
    for (const form of own.length ? own : tree.kind ? fitting(net) : forms.slice(0, 1)) {
      const template = tree.kind ? core.kindTemplate(tree.kind, net, form) : core.pathTemplate(net, form);
      for (let i = 0; i < (online && template !== 'm' ? 3 : 1); i++) add(net, form, core.fillPath(template, 0, 0, i), '', online);
    }
    if (net.id === 'ETH Ethereum' && !tree.kind) { for (const i of [1, 2]) add(net, 'legacy', `m/44'/60'/${i}'/0/0`, 'ledgerLive', true); for (const i of [0, 1]) add(net, 'legacy', `m/44'/60'/0'/${i}`, 'ledgerOld', true); }
    progress('…');
    await pause();
    if (app.run !== mine) return core.wipeTree(tree);
  }
  core.wipeTree(tree);
  if (!rows.length) return error($('src-kind').value, t('assetsNone'));
  const online = rows.filter((x) => x.check).map((x) => x.address);
  finish({ draw: () => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    const groups = [...new Set(rows.map((x) => x.nets[0].id))].map((id) => rows.filter((x) => x.nets[0].id === id));
    return [
      el('h2', {}, t('assetsTitle')), el('p', {}, t('assetsHow')),
      ...bornNotes(src),
      ...(online.length ? [el('div', { className: 'acts' }, el('button', { type: 'button', className: 'main', onclick: () => copy(online.join('\n'), note) }, t('assetsCopy', num(online.length))), link(online1(), t('assetsOpen'), { className: 'second' })), note, el('p', { className: 'hint' }, t('assetsPrivacy'))] : []),
      ...groups.flatMap((list) => [
        el('div', { className: 'title' }, logo(list[0].nets[0]), el('h3', {}, [...new Set(list.flatMap((x) => x.nets.map((n) => n.name)))].join(`${LANGS[langAt(app.lang)].comma} `))),
        el('dl', { className: 'addresses' }, ...list.flatMap((x) => value([core.formsOf(x.nets[0]).length > 1 ? t('forms')[x.form] : '', x.note ? t('wallets')[x.note] : '', x.path].filter(Boolean).join(`${LANGS[langAt(app.lang)].comma} `), x.address, { qr: false }))),
      ]),
      el('p', { className: 'note' }, t('assetsNext')),
    ];
  } });
});
const online1 = () => online('check');
