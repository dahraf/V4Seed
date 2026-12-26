// The words, seed or extended key a task starts from: the fields, the word plate, and opening them.
import * as core from '../core.js';
import { drawHow, drawTarget } from './address.js';
import { choices, el, error, eye, plate } from './elements.js';
import { $, app, exposed, hosted, list, num, t, usable } from './state.js';
import { phraseChanged } from './work.js';

export function kindsNow() {
  const text = JSON.stringify([core.normalizePhrase($('phrase').value), $('pass').value]);
  if (app.kindsOf.text !== text) app.kindsOf = { text, kinds: core.phraseKinds($('phrase').value, $('pass').value) };
  return app.kindsOf.kinds;
}
export function sourceDone() {
  const kind = app.view === 'repair' ? 'phrase' : $('src-kind').value;
  if (kind === 'seed') return !!core.readHex($('seed').value, 16, 64);
  if (kind === 'xkey') return !!$('xkey').value.trim();
  const words = core.normalizePhrase($('phrase').value);
  return app.view === 'repair' ? words.split(' ').length > 9 : kindsNow().some((k) => !['electrum2fa', 'slip39'].includes(k));
}

// How many passwords the typed pieces make.
function drawCount(id, mix, out) {
  const plan = $(mix).checked && $(id).value.trim() ? core.passwordPlan($(id).value, true) : undefined;
  $(out).textContent = plan === undefined ? '' : plan ? t('mixCount', num(plan.total)) : t('mixMany', num(core.MAX_PIECES));
}
export function drawSource() {
  const kind = app.view === 'repair' ? 'phrase' : $('src-kind').value;
  $('src-phrase').hidden = kind !== 'phrase';
  $('phrase-extra').hidden = kind !== 'phrase';
  $('src-seed').hidden = kind !== 'seed';
  $('src-xkey').hidden = kind !== 'xkey';
  choices('fix', [['words', t('fixWords'), t('fixNotes').words, '', ['repair']], ['order', t('fixOrder'), t('fixNotes').order, '', ['order']], ['pass', t('fixPass'), t('fixNotes').pass, '', ['lock']]]);
  drawCount('guesses', 'mix', 'mix-count');
  drawCount('tries', 'tries-mix', 'tries-count');
  $('phrase-hint').textContent = t(app.practice ? 'sampleHint' : !usable() ? (exposed ? 'exposed' : hosted ? 'sitelocked' : 'locked') : app.view !== 'repair' ? 'phraseHint' : $('fix').value === 'words' ? 'repairHint' : $('fix').value === 'order' ? 'orderHint' : 'phraseHint');
  for (const id of ['pass', 'password', 'share-pass']) $(id + '-show').textContent = t($(id).type === 'password' ? 'show' : 'hide');
  choices('src-kind', [['phrase', t('srcPhrase'), t('srcNotes').phrase, '', ['terms']], ['seed', t('srcSeed'), t('srcNotes').seed, '', ['hash']], ['xkey', t('srcXkey'), t('srcNotes').xkey, '', ['key']]]);
  drawTarget();
  drawHow();
  drawWords();
}

function chip(word, pick) {
  return el('button', { type: 'button', className: 'chip', onpointerdown: (e) => e.preventDefault(), onclick: pick }, word.normalize('NFC')); // preventDefault keeps the phone keyboard open
}

function replaceWord({ start, end }, word) {
  const box = $('phrase');
  const current = app.typing && box.selectionStart >= start && box.selectionStart <= end;
  const space = current && !/^\s/.test(box.value.slice(end)) ? ' ' : '';
  box.setRangeText(word + space, start, end, current ? 'end' : 'preserve');
  if (current && !space) box.selectionStart = box.selectionEnd = start + word.length + 1;
  if (current || document.activeElement !== box) box.focus();
  phraseChanged();
}

// The word plate, suggestions for the word at the cursor, and fixes for words that are not in the list.
export function drawWords() {
  const box = $('phrase');
  const words = box.disabled ? [] : core.splitWords(box.value);
  const phrase = words.map((w) => w.word).join(' ');
  const language = core.languageOf(phrase);
  const at = app.typing ? words.findIndex((w) => box.selectionStart > w.start && box.selectionStart <= w.end) : -1;
  const ideas = at < 0 || app.practice || kindsNow().length ? [] : core.suggestWords(words[at].word, 6, language).filter((w) => w !== words[at].word);
  $('ideas').hidden = !ideas.length;
  $('ideas').setAttribute('aria-label', t('ideas'));
  $('ideas').replaceChildren(...ideas.map((w) => chip(w, () => replaceWord(words[at], w))));
  const other = words.length ? kindsNow().filter((k) => k !== 'bip39') : [];
  const oldWords = words.length > 3 && words.every((w, i) => i === at || core.isOldWord(w.word));
  const wrong = other.length || oldWords ? [] : words.map((w, i) => ({ ...w, i })).filter((w) => w.i !== at && !w.word.endsWith('?') && !core.isWord(w.word, language));
  $('plate').hidden = !words.length;
  $('phrase-eye').hidden = !words.length;
  $('phrase-eye').replaceChildren(eye());
  $('plate').replaceChildren(...plate(words.map((w) => w.word.normalize('NFC')), wrong.map((w) => w.i + 1)).childNodes);
  const check = words.length ? core.checkPhrase(phrase, language) : null;
  $('phrase-ok').textContent = check?.ok ? t(check.short ? 'goodShort' : 'good', num(check.count), core.LANGUAGES[check.lang].name) : other.length && !['electrum2fa', 'slip39'].includes(other[0]) ? t('kindGood', t('kindNames')[other[0]]) : '';
  $('fixes').hidden = !wrong.length || app.practice;
  $('fix-list').replaceChildren(...wrong.slice(0, 3).map((w) => {
    const near = core.suggestWords(w.word, 4, language);
    return el('li', {}, t('fixWord', num(w.i + 1)), near.length ? el('div', { className: 'chips' }, ...near.map((x) => chip(x, () => replaceWord(w, x)))) : t('noWord'));
  }));
}

// What Polyseed words say about their wallet: since when it can exist, and that a wrong password shows no error.
/** @param {{ born?: number, locked?: boolean }} src */
export const bornNotes = ({ born, locked }) => [
  locked ? el('p', { className: 'warn' }, t('polyWrong')) : null,
  born ? el('p', { className: 'hint' }, t('polyBorn', `\u2066${new Date(born * 1000).toISOString().slice(0, 10)}\u2069`)) : null, // the marks keep the date in one piece in a text from right to left
].filter(Boolean);

// Returns { tree, phrase, seed, form, depth } or null after showing what is wrong.
// kinds: which words the job can use. fits(kind) says so for the chosen network or address.
/** @returns {Promise<{ tree: Tree, form?: string, phrase?: string, seed?: Uint8Array, depth: number, kind?: string, more?: any[], born?: number, locked?: boolean } | null>} */
export async function openSource(mine, net, fits = (kind) => kind === 'bip39') {
  const kind = app.view === 'repair' ? 'phrase' : $('src-kind').value;
  if (kind === 'xkey') {
    let found = null;
    for (const n of net ? [net] : core.NETWORKS) if ((found = core.parseExtendedKey($('xkey').value, n))) break;
    if (!found) { error('xkey', t('xkeyErr')); return null; }
    if (net && core.needsSeed(net)) { error('xkey', t(core.needsWords(net) ? 'needWords' : 'needSeed')); return null; }
    if (!net && (found.node.depth || !found.node.privateKey)) { error('xkey', t('needRoot')); return null; }
    return { tree: { root: found.node }, form: found.form, depth: found.node.depth };
  }
  let seed;
  let more = []; // other ways to read the same words
  let phrase = '';
  let entropy;
  if (kind === 'seed') {
    if (net && core.needsWords(net)) { error('seed', t('needWords')); return null; }
    seed = core.readHex($('seed').value, 16, 64);
    if (!seed) { error('seed', t('seedErr')); return null; }
  } else {
    phrase = core.normalizePhrase($('phrase').value);
    const check = core.checkPhrase(phrase);
    const others = kindsNow().filter((k) => k !== 'bip39');
    const open = others.filter((k) => !['electrum2fa', 'slip39'].includes(k) && fits(k));
    // Words made for this network come first; a phrase can by chance be valid in two ways.
    if (open.length && (!check.ok || !fits('bip39') || net?.type === 'ton')) {
      const tree = await core.openWords(open[0], phrase, $('pass').value);
      if (!tree) { if (app.run === mine) error('pass', t(open[0] !== 'polyseed' ? 'aezeedPass' : core.readPolyseed(phrase).locked ? 'polyLocked' : 'polyPlain')); return null; }
      if (app.run !== mine) { core.wipeTree(tree); return null; }
      return { tree, phrase: '', depth: 0, kind: open[0], ...(open[0] === 'polyseed' && { born: core.polyseedBorn(phrase), locked: core.readPolyseed(phrase).locked }) };
    }
    if (!check.ok && others.length) { error('phrase', others[0] === 'electrum2fa' ? t('kind2fa') : others[0] === 'slip39' ? t('kindShare') : t('kindWrong', t('kindNames')[others[0]])); return null; }
    if (!check.ok) { error('phrase', check.reason === 'checksum' ? t('checksum') : check.reason === 'word' ? t('word', list(check.badWords.map(num))) : t('count', num(check.count))); return null; }
    if (!fits('bip39')) { error('phrase', t('moneroOnly')); return null; }
    const rounds = core.parseNumber($('rounds').value);
    if (!(rounds >= 1 && rounds <= 1e7)) { error('rounds', t('roundsErr')); return null; }
    entropy = check.entropy;
    seed = await core.phraseToSeedAsync(phrase, $('pass').value, rounds);
    if (app.run === mine && open.length) more = open.map((k) => () => core.openWords(k, phrase, $('pass').value));
  }
  if (app.run !== mine) { seed.fill(0); return null; }
  const tree = core.treeFromSeed(seed, { entropy, pass: $('pass').value });
  return { tree, phrase, seed, depth: 0, more };
}
