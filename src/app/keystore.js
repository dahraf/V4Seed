// Task: open a keystore file or a MetaMask vault.
import * as core from '../core.js';
import { el, error, value } from './elements.js';
import { $, app, num, t } from './state.js';
import { guess, hex, right, show } from './tool-parts.js';
import { finish } from './work.js';

export async function openVault(mine) {
  const isMeta = !core.readKeystore($('vault').value) && core.readMetaMask($('vault').value).length > 0;
  if (!isMeta && !core.readKeystore($('vault').value)) return error('vault', t('vaultErr'));
  let box;
  try { box = await guess(mine, (word, say) => (isMeta ? core.openMetaMask($('vault').value, word, say).then((rings) => ({ rings })) : core.openKeystore($('vault').value, word, say))); } catch (e) {
    if (app.run !== mine) return;
    if (e.message !== 'format') throw e;
    return error('vault', t('vaultErr'));
  }
  if (!box || app.run !== mine) return;
  if (box.rings) {
    const phrases = box.rings.filter((r) => r.phrase);
    const keys = box.rings.flatMap((r) => r.keys ?? []);
    const other = box.rings.filter((r) => r.other);
    return finish({ draw: () => [el('h2', {}, t('result')), ...right(box).length ? [el('dl', {}, ...right(box))] : [],
      ...phrases.map((r) => el('dl', {}, ...value(t('phrase'), r.phrase, { secret: true, words: true }))),
      ...keys.length ? [el('dl', {}, ...keys.flatMap((k, i) => value(keys.length > 1 ? t('priv') + ' ' + num(i + 1) : t('priv'), '0x' + k, { secret: true })))] : [],
      ...other.map((r) => el('p', { className: 'note' }, t('vaultSkip', r.other))),
      el('p', { className: 'warn' }, t('keyWarn'))].filter(Boolean) });
  }
  if (box.phrase) return show(() => right(box), () => value(t('phrase'), box.phrase, { secret: true, words: true }));
  const { address } = core.keyRow(core.findNetwork('ETH Ethereum'), 'legacy', box.priv);
  const text = '0x' + hex(box.priv);
  box.priv.fill(0);
  return finish({ draw: () => [el('h2', {}, t('result')), box.same === false ? el('p', { className: 'warn' }, t('vaultOther')) : null,
    el('dl', {}, ...right(box), ...value(t('address'), address), ...value(t('priv'), text, { secret: true })), el('p', { className: 'note' }, t('vaultNext')), el('p', { className: 'warn' }, t('keyWarn'))].filter(Boolean) });
}
