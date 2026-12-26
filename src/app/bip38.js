// Tasks: lock a private key with BIP38, and open one.
import * as core from '../core.js';
import { error, value } from './elements.js';
import { network } from './networks.js';
import { $, app, t } from './state.js';
import { guess, hex, percent, right, show, wifName, wifVersion } from './tool-parts.js';

export async function lockKey(mine) {
  const net = network();
  const key = core.readKey($('key').value, net);
  if (!key) return error('key', t('keyErr'));
  if (!$('password').value) return error('password', t('passwordErr'));
  percent(mine)(0);
  const sealed = await core.bip38Encrypt(key.priv, $('password').value, key.compressed, net, percent(mine));
  if (app.run !== mine) return;
  return show(() => value(t('locked6p'), sealed));
}

export async function unlockKey(mine) {
  const net = network();
  if (!$('sealed').value.trim()) return error('sealed', t('lockedErr'));
  let key;
  try { key = await guess(mine, (word, say) => core.bip38Decrypt($('sealed').value, word, net, say)); } catch (e) {
    if (app.run !== mine) return;
    if (e.message !== 'format') throw e;
    return error('sealed', t('lockedErr'));
  }
  if (!key || app.run !== mine) return;
  return show(() => right(key), () => value(wifName(key.compressed), core.writeWif(key.priv, key.compressed, wifVersion(net), net), { secret: true }), () => value('hex', hex(key.priv), { secret: true }));
}
