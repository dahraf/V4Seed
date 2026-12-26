// Task: the table of addresses and keys.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { phraseDetails } from './create.js';
import { copy, el, error, fold, folds, info, logo, pause, plain, value } from './elements.js';
import { network } from './networks.js';
import { mayHarden } from './options.js';
import { go, render } from './page.js';
import { bornNotes, kindsNow, openSource } from './source.js';
import { $, app, list, num, t, usable } from './state.js';
import { drawOutput, finish, job, progress } from './work.js';

let columns = { pathCol: false, pub: false };

function openRow(row, net) {
  $('row-title').textContent = row.path;
  $('row-title').dir = 'ltr';
  $('row-body').replaceChildren(el('dl', {},
    ...(row.address ? value(t('address'), row.address) : plain(t('address'), t('noAddress'))),
    ...value(t('pub'), row.publicKey),
    ...(row.privateKey ? value(t('priv'), row.privateKey, { secret: true }) : [])),
  // The key goes to the BIP38 tool, on the same network.
  row.privateKey && !app.practice && canSeal(net) && core.readKey(row.privateKey, net) ? el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => {
    const text = row.privateKey;
    go('bip38');
    $('key').value = text;
    document.querySelector('[name=tool][value=lock]').checked = true;
    render();
    $('password').focus();
  } }, t('lockThis'))) : '',
  el('p', { className: 'warn' }, t(row.privateKey ? 'keyWarn' : 'watchOnly')));
  $('row').setAttribute('aria-label', net.name);
  $('row').showModal();
}

// BIP38 is made for the curve of Bitcoin, not for the keys of the networks below.
const canSeal = (net) => !core.isEd25519(net) && !core.needsWords(net) && !['ela', 'neo'].includes(net.type);

export const makeTable = job(async (mine) => {
  const chosen = network();
  const net = chosen.id === 'LTC Litecoin' && !$('ltub').checked ? { ...chosen, x: core.findNetwork('BTC Bitcoin').x } : chosen;
  // Electrum words allow one kind of address, so it is chosen for the visitor.
  const kinds = $('src-kind').value === 'phrase' ? kindsNow() : [];
  const only = kinds.length && !kinds.some((k) => core.kindFits(k, net, $('form').value)) ? kinds.map((k) => core.kindForm(k, net)).find(Boolean) : null;
  if (only) { $('form').value = only; render(); }
  const form = $('form').value;
  const place = $('place').value;
  const account = core.parseNumber($('account').value);
  const start = core.parseNumber($('start').value);
  const count = core.parseNumber($('rows').value);
  if (!core.tablePaths('m', start, count, true) || !(account < 0x80000000)) return error('rows', t('rowsErr', num(core.MAX_ROWS)));
  progress('…');
  await pause();
  if (app.run !== mine) return;
  const src = await openSource(mine, net, (kind) => core.kindFits(kind, net, form));
  if (!src || app.run !== mine) return;
  const own = src.kind ? core.kindTemplate(src.kind, net, form) : ''; // words with rules of their own leave no choice of path
  const single = own === 'm';
  const inner = src.depth > 0; // an account key: paths start from it
  const chain = Number($('chain').value);
  const base = core.normalizePath($('base').value).replace(/\/$/, '');
  if (place === 'custom' && base !== 'm' && !core.isValidPath(base)) return error('base', t('baseErr'));
  const preset = core.pathPresets(net, form).find((p) => p.id === place);
  const at = core.withMaster(net, preset?.master);
  const last = core.isEd25519(net) || (mayHarden(net, preset) && $('hardened').checked) ? "'" : '';
  const template = own || (place === 'custom' ? `${base}/I${last}` : inner && place === 'standard' ? `m/${chain}/I` : preset.template + (mayHarden(net, preset) ? last : ''));
  const pathOf = (i) => core.fillPath(template, account, chain, i);
  const keep = src.tree;
  const rows = [];
  const fits = () => rows.filter((r) => r.privateKey && canSeal(net) && core.readKey(r.privateKey, net)); // BIP38 takes only these keys
  let password = '';
  let sealNote = '';
  // Locks one key after the other. The table keeps what is done if it is stopped.
  const seal = async () => {
    if (app.busy || app.sealing || !usable()) return;
    const left = fits().filter((r) => !r.sealed);
    if (!password) { sealNote = t('passwordErr'); return drawOutput(); }
    const word = password;
    const began = Date.now();
    app.sealing = true;
    sealNote = '';
    let done = 0;
    drawOutput();
    for (const r of left) {
      await new Promise((done) => setTimeout(done, 50)); // lets the page draw and Stop answer
      if (app.run !== mine) return;
      if (!app.sealing) break;
      const key = core.readKey(r.privateKey, net);
      const text = await core.bip38Encrypt(key.priv, word, key.compressed, net, (p) => {
        if (app.run !== mine || !app.sealing) return;
        const bar = $('seal-bar');
        const min = done ? Math.ceil(((Date.now() - began) / done) * (left.length - done) / 60000) : 0;
        if (bar) { bar.value = done + p; $('seal-text').textContent = t('sealBusy', num(done + 1), num(left.length), min ? num(min) : ''); }
      });
      key.priv.fill(0);
      if (app.run !== mine) return;
      if (!app.sealing) break;
      r.sealed = text;
      done++;
    }
    if (app.sealing) { password = ''; app.showKeys = false; }
    app.sealing = false;
    sealNote = '';
    drawOutput();
  };
  const add = async (from, n) => {
    for (let i = from; i < Math.min(from + n, 0x80000000); i++) {
      rows.push(core.rowAt(keep, at, form, pathOf(i)));
      if (rows.length % 4 === 0) {
        progress(t('busyTable', num(i - from + 1), num(n)), i - from + 1, n);
        await pause();
        if (app.run !== mine) { core.wipeTree(keep); return false; }
      }
    }
    return true;
  };
  if (!(await add(single ? 0 : start, single ? 1 : count))) return;

  const extended = [];
  if (!core.needsSeed(net) && keep.root) {
    const whole = /\/I'?$/.test(template) ? pathOf(0).slice(0, pathOf(0).lastIndexOf('/')) : 'm'; // on Ledger Live paths the addresses share no key but the root
    const spots = [[t('dRoot'), 'm'], ...(place === 'standard' && !inner && !own ? [[t('xAccount'), whole.slice(0, whole.lastIndexOf('/'))]] : []), [t('xBase'), whole]];
    for (const [, path] of spots) if (!extended.some((x) => x.path === path)) extended.push({ path, ...core.extendedKeys(path === 'm' ? keep.root : keep.root.derive(path), net, form) });
  }
  const seedHex = src.seed ? [...src.seed].map((b) => b.toString(16).padStart(2, '0')).join('') : '';
  src.seed?.fill(0);
  const phrase = src.phrase;
  const xName = (x, i, key) => list([i === 0 ? t('dRoot') : extended.length > 2 && i === 1 ? t('xAccount') : t('xBase'), x.path, key.slice(0, 4)]);

  let asking = false; // the box for private keys is ticked, the warning is not answered yet
  const draw = () => {
    const note = el('p', { className: 'hint' });
    note.setAttribute('aria-live', 'polite');
    const keysOn = app.showKeys && rows.some((r) => r.privateKey);
    const sealed = rows.filter((r) => r.sealed).length;
    const open6p = fits().length - sealed;
    // EOS and Hedera have no address in the keys. Their public key must not stand under "Address", where someone could send money to it.
    const main = rows[0].address ? 'address' : 'pub';
    const pubCol = columns.pub && main !== 'pub';
    const wide = columns.pathCol || pubCol || keysOn || sealed;
    const cell = (name, node) => { const td = el('td', {}, node); td.dataset.name = t(name); return td; };
    const data = (text, secret, more = '') => el('span', { className: 'data' + (secret ? ' blur' : '') + more }, text);
    const tick = (name, on, set) => el('label', { className: 'check' }, el('input', { id: `tick-${name}`, type: 'checkbox', checked: on, onchange: (e) => { set(e.target.checked); drawOutput(); $(`tick-${name}`).focus(); } }), t(name));
    const [technical, ...backup] = phrase ? phraseDetails(phrase, seedHex, extended[0]?.xprv) : [];
    return [
      el('div', { className: 'title' }, logo(net), el('h2', {}, `${net.name}: ${t(main === 'pub' ? 'pub' : 'tableTitle')}`)), el('p', { className: 'hint' }, main === 'pub' ? t('noAddress') : t('tapRow')),
      ...bornNotes(src),
      el('div', { className: 'columns', role: 'group', 'aria-label': t('columns') }, el('span', {}, sign('columns'), t('columns')), tick('pathCol', columns.pathCol, (v) => { columns.pathCol = v; }), main === 'pub' ? null : tick('pub', columns.pub, (v) => { columns.pub = v; }), rows[0].privateKey ? tick('priv', app.showKeys || asking, (v) => { asking = v; if (!v) app.showKeys = false; }) : null),
      app.showKeys || asking ? el('div', { className: 'warn', role: 'status' }, el('p', {}, t('withKeysWarn')), app.showKeys ? null : el('button', { type: 'button', className: 'second', onclick: () => { app.showKeys = true; asking = false; drawOutput(); $('tick-priv').focus(); } }, sign('key'), t('withKeys'))) : null,
      el('table', { className: wide ? 'wide' : '' },
        el('thead', {}, el('tr', {}, ...['index', main, ...(columns.pathCol ? ['pathCol'] : []), ...(pubCol ? ['pub'] : []), ...(keysOn ? ['priv'] : []), ...(sealed ? ['sealed'] : [])].map((h) => el('th', { scope: 'col' }, t(h))))),
        el('tbody', {}, ...rows.map((r, i) => el('tr', {}, cell('index', data(String(start + i))),
          cell(main, el('button', { type: 'button', onclick: () => openRow(r, net) }, data(r.address || r.publicKey))),
          columns.pathCol ? cell('pathCol', data(r.path, false, ' whole')) : null, pubCol ? cell('pub', data(r.publicKey)) : null, keysOn ? cell('priv', data(r.privateKey, true)) : null, sealed ? cell('sealed', data(r.sealed ?? '')) : null)))),
      el('div', { className: 'acts' },
        rows.length < core.MAX_ROWS && !app.sealing && !single ? el('button', { type: 'button', className: 'second', onclick: async () => {
        if (app.busy || !usable()) return;
        const more = Math.min(count, core.MAX_ROWS - rows.length);
        progress('…');
        if (await add(start + rows.length, more)) { app.busy = null; render(); }
      } }, sign('more'), t('moreRows')) : null,
        el('button', { type: 'button', className: 'second', onclick: () => {
          const url = URL.createObjectURL(new Blob([core.toCsv(rows, net.name, keysOn)], { type: 'text/csv' }));
          el('a', { href: url, download: keysOn ? 'v4seed-PRIVATE-KEYS.csv' : 'v4seed-addresses.csv' }).click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          note.textContent = t('csvSaved');
        } }, sign('download'), t('csv')),
        el('button', { type: 'button', className: 'second', onclick: () => copy(core.toCsv(rows, net.name, keysOn), note) }, sign('copy'), t('csvCopy'))),
      el('p', { className: 'hint' }, t('csvHint')), note,
      folds('foldKeys',
      fits().length ? el('details', { id: 'seal', open: app.sealing || !!sealed || !!sealNote || !!password }, el('summary', {}, sign('lock'), t('sealAll')), el('div', {},
        sealed && !app.sealing ? el('p', { className: 'ok', role: 'status' }, t('sealDone', num(sealed))) : null,
        ...(app.sealing ? [el('p', { id: 'seal-text' }, t('sealBusy', num(1), num(open6p), '')), el('progress', { id: 'seal-bar', max: open6p, value: 0 }), el('button', { type: 'button', className: 'danger', onclick: () => { app.sealing = false; drawOutput(); } }, sign('stop'), t('stop'))]
          : open6p ? [el('p', {}, t('sealText')), el('p', { className: 'hint' }, t('sealSlow')),
            el('form', { autocomplete: 'off', noValidate: true, onsubmit: (e) => { e.preventDefault(); seal(); } },
              el('label', { htmlFor: 'seal-word' }, t('password')), el('p', { className: 'hint' }, t('lockHint')),
              el('input', { id: 'seal-word', className: 'secret', type: 'password', dir: 'auto', autocomplete: 'off', value: password, oninput: (e) => { password = e.target.value; } }),
              el('p', { className: 'err', role: 'alert' }, sealNote), el('button', { className: 'main' }, t('sealRun', num(open6p))))] : []))) : null,
      extended.length ? fold('key', 'xTitle', el('p', {}, info('xkey')[1]), el('p', { className: 'warn' }, t('xHint')),
        el('dl', {}, ...extended.flatMap((x, i) => [...value(xName(x, i, x.xpub), x.xpub, { secret: true }), ...(x.xprv ? value(xName(x, i, x.xprv), x.xprv, { secret: true }) : [])]))) : null,
      technical),
      folds('foldBackup', ...backup),
    ].filter(Boolean);
  };
  finish({ draw, wipe: () => { core.wipeTree(keep); rows.length = 0; password = ''; } });
});
