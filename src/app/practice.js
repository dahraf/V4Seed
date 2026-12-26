// Practice with public sample data.
import * as core from '../core.js';
import { parts, render } from './page.js';
import { $, app } from './state.js';
import { wipe } from './work.js';

export function startPractice() {
  wipe();
  app.practice = true;
  $('phrase').value = core.SAMPLE.phrase;
  $('target').value = core.SAMPLE.harmony;
  $('entropy').value = '4162 5534 1263 6215 4432 1365 2461 5314 6623 1452 3516 4261 3345 1624 5236 4113 6542 2315 4631 5264';
  if (app.view === 'repair') {
    const words = core.SAMPLE.phrase.split(' ');
    const mode = $('fix').value;
    if (mode === 'words') $('phrase').value = words.with(4, '?').join(' ');
    if (mode === 'order') { $('phrase').value = [...words.slice(0, 7), ...words.slice(7).reverse()].join(' '); $('fixed').value = '1 2 3 4 5 6 7'; $('target').value = core.SAMPLE.ethereum; }
    if (mode === 'pass') { $('target').value = core.SAMPLE.locked; $('guesses').value = 'ali\n1370'; $('mix').checked = true; }
  }
  $('broken').value = 'L44B5gGEpqEDRS9vVPz7QT35jc??2r3CZwSwQ4fCewXAhAhqGVpP';
  if (parts().at(-1) === 'split') $('share-in').value = core.SAMPLE.phrase;
  else if (app.view === 'shares') { $('share-kind').value = 'xor'; $('share-in').value = core.SAMPLE.xor.join('\n'); }
  // Public test key and password from the BIP38 document.
  $('key').value = 'L44B5gGEpqEDRS9vVPz7QT35jcBG2r3CZwSwQ4fCewXAhAhqGVpP';
  $('sealed').value = '6PYNKZ1EAgYgmQfmNVamxyXVWHzK5s6DGhwP4J5o44cvXdoY7sRzhtpUeo';
  $('password').value = app.view === 'keystore' ? core.SAMPLE_KEYSTORE.password : 'TestingOneTwoThree';
  $('vault').value = core.SAMPLE_KEYSTORE.file;
  for (const [id, v] of [['old-address', core.SAMPLE.bnb], ['token', 'BNB'], ['amount', '1.5'], ['to', core.SAMPLE.ethereum]]) $(id).value = v;
  $('cosigners').value = core.SAMPLE_MULTISIG.text;
  $('cosigner-address').value = core.SAMPLE_MULTISIG.address;
  $('by-hand').open = true;
  render();
}
