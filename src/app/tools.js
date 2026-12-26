// Task: one private key, and the button that all tasks for locks and single keys share.
import * as core from '../core.js';
import { signTransfer } from './bep2.js';
import { lockKey, unlockKey } from './bip38.js';
import { makeChild } from './bip85.js';
import { error, value } from './elements.js';
import { openVault } from './keystore.js';
import { network } from './networks.js';
import { parts } from './page.js';
import { $, list, t } from './state.js';
import { hex, show, wifName, wifVersion } from './tool-parts.js';
import { job } from './work.js';

function showKey() {
  const net = network();
  const key = core.readKey($('key').value, net);
  if (!key) return error('key', t('keyErr'));
  const row = key.compressed ? core.keyRow(net, $('form').value, key.priv) : null;
  show(() => (row?.address ? value(list([t('address'), net.name]), row.address) : []), () => (row ? value(t('pub'), row.publicKey) : []),
    () => value(wifName(key.compressed), core.writeWif(key.priv, key.compressed, wifVersion(net), net), { secret: true }), () => value('hex', hex(key.priv), { secret: true }));
}

export const runTool = job((mine) => ({ bip85: makeChild, lock: lockKey, unlock: unlockKey, keystore: openVault, bep2: signTransfer }[parts().at(-1)] ?? showKey)(mine));
