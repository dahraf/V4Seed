// Task: backups in parts.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { choices, el, error, options, pause, value } from './elements.js';
import { go, parts } from './page.js';
import { $, app, num, t } from './state.js';
import { finish, job, progress, wipe } from './work.js';

export function drawShares() {
  if (app.view !== 'shares') return;
  const split = parts().at(-1) === 'split';
  const kinds = Object.entries(t('shareKinds'));
  options($('share-kind'), kinds.map(([k]) => [k, k]));
  choices('share-kind', kinds.map(([k, [name, note]]) => [k, name, note]));
  const slip = $('share-kind').value === 'slip39';
  $('share-in-label').textContent = t(split ? 'shareWords' : 'shareParts');
  $('share-in-hint').textContent = t(split ? 'shareWordsHint' : 'sharePartsHint');
  const numbers = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, num(from + i)]);
  const old = $('share-count').value;
  options($('share-count'), numbers(2, slip ? 16 : 4));
  if (!old) $('share-count').value = '3';
  options($('share-need'), numbers(2, Number($('share-count').value)));
  $('share-need-box').hidden = !slip;
  $('share-pass-box').hidden = !slip;
  $('share-pass-hint').textContent = t(split ? 'sharePassNew' : 'sharePassHint');
  $('run-shares').replaceChildren(sign('shares'), t(split ? 'runSplit' : 'runJoin'));
}

export const runShares = job(async (mine) => {
  const split = parts().at(-1) === 'split';
  const slip = $('share-kind').value === 'slip39';
  const password = slip ? $('share-pass').value : '';
  const text = $('share-in').value;
  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (!core.goodSharePassword(password)) return error('share-pass', t('sharePassErr'));
  progress('…');
  await pause();
  if (app.run !== mine) return;
  const use = (kind, value, name) => app.practice ? '' : el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { wipe(); $('src-kind').value = kind; $(kind).value = value; go('keys'); } }, name));
  if (split) {
    const count = Number($('share-count').value);
    const need = Number($('share-need').value);
    const check = core.checkPhrase(text);
    const made = !check.ok || check.short ? null : slip ? core.splitSlip39(check.entropy, need, count, password) : core.splitXor(text, count);
    if (!made) return error('share-in', t('shareWordsErr'));
    // Nothing is shown before the parts have given the words back.
    const back = slip ? core.joinSlip39(made.slice(-need), password) : core.joinXor(made);
    if (slip ? hex(back.secret) !== hex(check.entropy) : core.normalizePhrase(back.phrase) !== core.normalizePhrase(text)) throw new Error('parts');
    return finish({ draw: () => [
      el('h2', {}, t('splitDone')), el('p', {}, slip ? t('splitSlipText', num(need), num(count)) : t('splitXorText')),
      slip ? el('p', { className: 'warn' }, t('splitSlipWarn')) : null,
      el('dl', {}, ...made.flatMap((p, i) => value(t('splitPart', num(i + 1)), p, { secret: true, words: true }))),
      el('p', { className: 'warn' }, t('splitTest')),
    ].filter(Boolean) });
  }
  const list = core.readParts(text);
  const answer = slip ? core.joinSlip39(list, password) : core.joinXor(list);
  if (answer.bad !== undefined) return error('share-in', answer.bad ? t('shareBad', num(answer.bad)) : t('shareSet'));
  if (!slip) return finish({ draw: () => [el('h2', {}, t('joined')), el('p', { className: 'warn' }, t('joinedXor')), el('dl', {}, ...value(t('phrase'), answer.phrase, { secret: true, words: true })), use('phrase', answer.phrase, t('useThese'))] });
  const seed = hex(answer.secret);
  const words = answer.secret.length % 4 ? '' : core.entropyToPhrase(answer.secret);
  finish({ draw: () => [
    el('h2', {}, t('joined')),
    el('h3', {}, t('joinedSeed')), el('p', {}, t('joinedSeedText')), el('dl', {}, ...value('hex', seed, { secret: true })), use('seed', seed, t('useSeed')),
    ...(words ? [el('h3', {}, t('joinedWords')), el('p', {}, t('joinedWordsText')), el('dl', {}, ...value(t('phrase'), words, { secret: true, words: true })), use('phrase', words, t('useThese'))] : []),
    el('p', { className: 'warn' }, t('keyWarn')),
  ] });
});
