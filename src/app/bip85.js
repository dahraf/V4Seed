// Task: BIP85, new words, keys and passwords made from the words.
import * as core from '../core.js';
import { error, value } from './elements.js';
import { openSource } from './source.js';
import { $, app, t } from './state.js';
import { show } from './tool-parts.js';
import { progress } from './work.js';

export async function makeChild(mine) {
  const kind = $('child-kind').value;
  const index = core.parseNumber($('child-index').value);
  const length = core.parseNumber($('child-length').value);
  const range = { hex: [16, 64], password: [20, 86] }[kind];
  if (!(index < 0x80000000) || (range && !(length >= range[0] && length <= range[1]))) return error('child', t('childErr'));
  progress('…');
  const src = await openSource(mine);
  if (!src || app.run !== mine) return;
  const secret = core.bip85(src.tree.root, kind, index, { words: Number($('child-words').value), lang: $('child-lang').value, length });
  core.wipeTree(src.tree);
  return show(() => value(t('childKinds')[kind], secret, { secret: true, words: kind === 'phrase' }));
}
