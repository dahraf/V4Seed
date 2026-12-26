// Task: create words, with their details and the sheet to print.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { cells, el, error, fold, folds, info, options, plate, value } from './elements.js';
import { entropyNow } from './options.js';
import { go } from './page.js';
import { $, app, num, t } from './state.js';
import { clear, drawOutput, finish, job } from './work.js';

// A sheet to keep the words on paper. The filled one carries the words; a passphrase is never printed, only a reminder that one is needed.
function backupSheet(words, filled) {
  const line = (label) => el('div', { className: 'note-line' }, el('span', {}, label), el('span', { className: 'fill' }));
  return el('div', { className: 'print-sheet' },
    el('h1', {}, t('sheetTitle')),
    el('div', { className: 'note-lines' }, line(t('sheetWallet')), line(t('sheetDate')), line(t('sheetPath')), line(t('sheetPass'))),
    el('ol', { className: 'sheet-words' }, ...words.map((w, i) => el('li', {}, el('b', {}, num(i + 1)), el('span', { className: 'fill' }, filled ? w : '')))),
    el('p', { className: 'sheet-warn' }, t('sheetWarn')),
  );
}
function printSheet(words, filled) {
  $('sheet').replaceChildren(backupSheet(words, filled));
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); $('sheet').replaceChildren(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => print(), 0);
}

// First the technical details, then the ways to keep the words.
export function phraseDetails(phrase, seed, root) {
  const check = core.checkPhrase(phrase);
  if (!check.ok) return [];
  const cards = core.splitCards(core.showWords(phrase.split(/\s+/), check.lang).replaceAll('\u3000', ' '));
  const bits = [...check.entropy].map((b) => b.toString(2).padStart(8, '0')).join(' ');
  const hex = [...check.entropy].map((b) => b.toString(16).padStart(2, '0')).join('');
  const out = el('dl');
  const pick = el('select', { 'aria-label': t('translate') });
  options(pick, Object.entries(core.LANGUAGES).filter(([id]) => id !== check.lang).map(([id, l]) => [id, l.name]));
  const translate = () => out.replaceChildren(...value(core.LANGUAGES[pick.value].name, core.translatePhrase(phrase, pick.value), { secret: true, words: true }));
  pick.addEventListener('change', translate);
  translate();
  return [
    fold('hash', 'details', el('p', {}, info('checksum')[1]), el('dl', {},
      ...value(t('dEntropy'), hex, { secret: true }), ...value(t('dBinary'), bits, { secret: true, qr: false }), ...value(t('dChecksum'), check.checksum, { secret: true, qr: false }),
      ...value(t('dIndexes'), check.indexes.join(', '), { secret: true, qr: false }),
      ...(core.seedQr(phrase) ? value('SeedQR', core.seedQr(phrase), { secret: true }) : []),
      ...(seed ? value(t('dSeed'), seed, { secret: true }) : []), ...(root ? value(t('dRoot'), root, { secret: true }) : []))),
    fold('chat', 'translate', el('p', { className: 'hint' }, t('translateWarn')), pick, out),
    fold('shares', 'split', el('p', { className: 'warn' }, t('splitText', t('splitTime', core.cardYears(check.count)))), el('dl', {}, ...cards.flatMap((c, i) => value(t('card', num(i + 1)), c, { secret: true, words: true })))),
    fold('print', 'backupSheet', el('p', { className: 'hint' }, t('backupSheetText')), el('p', { className: 'warn' }, t('sheetPrinterWarn')),
      el('div', { className: 'acts' },
        el('button', { type: 'button', className: 'second', onclick: () => printSheet(phrase.split(/\s+/).filter(Boolean), true) }, sign('print'), t('sheetFilled')),
        el('button', { type: 'button', className: 'second', onclick: () => printSheet(phrase.split(/\s+/).filter(Boolean), false) }, sign('print'), t('sheetBlank')))),
  ];
}

export const create = job(async () => {
  const method = document.querySelector('[name=method]:checked').value;
  const language = $('word-lang').value;
  const phrase = method === 'random' ? core.randomPhrase(Number($('length').value), language) : entropyNow().phrase;
  if (!phrase) return error('entropy', t('entWeak'));
  let quiz = null; // positions asked, while the words are hidden
  let mark = '';
  const words = phrase.split(/\s+/);
  const draw = () => {
    if (quiz) return [
      el('h2', {}, t('quiz')), el('p', {}, t('quizText')),
      el('form', { autocomplete: 'off', noValidate: true, onsubmit: (e) => {
        e.preventDefault();
        const right = quiz.every((n) => core.normalizePhrase($('quiz-' + n).value) === words[n].normalize('NFKD'));
        mark = right ? 'quizGood' : 'quizBad';
        if (right) quiz = null;
        drawOutput();
        $('output').focus({ preventScroll: true });
      } },
      ...quiz.flatMap((n) => [el('label', { htmlFor: 'quiz-' + n }, t('fixWord', num(n + 1))), el('input', { id: 'quiz-' + n, className: 'secret', dir: 'auto', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: false })]),
      mark ? el('p', { className: 'err', role: 'alert' }, t(mark)) : null,
      el('button', { className: 'main' }, t('quizCheck'))),
      el('div', { className: 'acts' }, el('button', { type: 'button', className: 'second', onclick: () => { quiz = null; mark = ''; drawOutput(); } }, sign('again'), t('showAgain'))),
    ];
    return [
      el('h2', {}, t('made')), el('p', {}, t('madeText')),
      words.length < 12 ? el('p', { className: 'warn' }, t('shortWarn')) : null,
      mark === 'quizGood' ? el('p', { className: 'ok', role: 'status' }, t(mark)) : null,
      plate(cells(phrase)),
      el('div', { className: 'acts' },
        el('button', { type: 'button', className: 'second', onclick: () => {
          const rank = crypto.getRandomValues(new Uint32Array(words.length));
          quiz = words.map((_, n) => n).sort((a, b) => rank[a] - rank[b]).slice(0, 3).sort((a, b) => a - b);
          mark = '';
          drawOutput();
          $('quiz-' + quiz[0]).focus();
        } }, sign('report'), t('quiz')),
        app.practice ? null : el('button', { type: 'button', className: 'second', onclick: () => { clear(); $('entropy').value = ''; $('src-kind').value = 'phrase'; $('phrase').value = phrase; go('keys'); } }, sign('keys'), t('useThese'))),
      folds('foldBackup', ...phraseDetails(phrase).slice(1), phraseDetails(phrase)[0]),
    ].filter(Boolean);
  };
  finish({ draw });
});
