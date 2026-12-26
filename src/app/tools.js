// Task: one private key, and the button that all tasks for locks and single keys share.
import * as core from '../core.js';
import { signTransfer } from './bep2.js';
import { lockKey, unlockKey } from './bip38.js';
import { makeChild } from './bip85.js';
import { el, error, value } from './elements.js';
import { openVault } from './keystore.js';
import { network } from './networks.js';
import { parts } from './page.js';
import { $, list, num, t } from './state.js';
import { hex, show, wifName, wifVersion } from './tool-parts.js';
import { job } from './work.js';

// The secrets of XRP carry no name of a key, so they are known by their form, whatever network is chosen.
function showXrp(secret) {
  if ('rows' in secret) return error('key', t('xrpRowErr', list(secret.rows.map(num))));
  const rows = core.xrpRows(secret);
  show(() => value(list([t('address'), 'XRP', rows[0].kind]), rows[0].address), () => (rows[1] ? value(list([t('address'), 'XRP', rows[1].kind]), rows[1].address) : []),
    () => (rows[1] ? [el('dd', { className: 'hint' }, t('xrpTwo'))] : []),
    () => value('Family Seed', core.xrpSeed(secret.raw, secret.edOnly), { secret: true }), () => (secret.edOnly ? [] : value(t('xrpNumbers'), core.xrpNumbers(secret.raw).join(' '), { secret: true })),
    () => rows.flatMap((r) => value(`hex, ${r.kind}`, r.privateKey, { secret: true })));
}

function showKey() {
  const xrp = core.readXrpSecret($('key').value);
  if (xrp) return showXrp(xrp);
  const net = network();
  const key = core.readKey($('key').value, net);
  if (!key) return error('key', t('keyErr'));
  const row = key.compressed ? core.keyRow(net, $('form').value, key.priv) : null;
  show(() => (row?.address ? value(list([t('address'), net.name]), row.address) : []), () => (row ? value(t('pub'), row.publicKey) : []),
    () => value(wifName(key.compressed), core.writeWif(key.priv, key.compressed, wifVersion(net), net), { secret: true }), () => value('hex', hex(key.priv), { secret: true }));
}

export const runTool = job((mine) => ({ bip85: makeChild, lock: lockKey, unlock: unlockKey, keystore: openVault, bep2: signTransfer }[parts().at(-1)] ?? showKey)(mine));
