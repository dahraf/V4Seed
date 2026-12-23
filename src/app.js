import * as core from './core.js';

const TEXT = {
  fa: {
    title: 'V4Seed', other: 'English',
    intro: 'اگر ONE شما به آدرسی روی اتریوم رفته که کیف پولتان نشان نمی‌دهد، این صفحه کلید خصوصی همان آدرس را از عبارت بازیابی خودتان حساب می‌کند.',
    online: 'اینترنت وصل است. حالت پرواز را روشن کنید.', offline: 'آفلاین هستید.', hosted: 'این صفحه از یک سایت باز شده. فایل را دانلود کنید و آفلاین باز کنید.', broken: 'خودآزمایی ناموفق بود. از این دستگاه استفاده نکنید.',
    targetLabel: 'آدرسی که توکن‌ها در آن هستند', targetHint: 'با 0x یا one1 شروع می‌شود.', targetErr: 'این آدرس درست نیست. آن را کامل کپی کنید.',
    phraseLabel: 'عبارت بازیابی', phraseLocked: 'تا وقتی آفلاین نشوید این کادر قفل است.', phraseHint: 'کلمات انگلیسی را به ترتیب و با فاصله بنویسید.', phrasePractice: 'این یک عبارت نمونه و عمومی است. هرگز به آن پول نفرستید.',
    count: (n) => `${n} کلمه نوشته شده. عبارت باید ۱۲، ۱۵، ۱۸، ۲۱ یا ۲۴ کلمه باشد.`, word: (l) => `املای این کلمه‌ها را بررسی کنید: شماره ${l.join('، ')}`, checksum: 'همه کلمه‌ها معتبرند ولی با هم جور نیستند. ترتیب و املا را بررسی کنید.',
    mode: 'حالت', simple: 'ساده', advanced: 'حرفه‌ای', simpleHint: 'فقط آدرس و عبارت بازیابی. برای بیشتر کاربران همین کافی است.', advancedHint: 'شبکه‌های دیگر، مسیر دلخواه، رمز اضافه و جدول آدرس‌ها.',
    wordsLabel: 'پیشنهاد کلمه', fixHint: 'این کلمه‌ها در فهرست استاندارد نیستند. فقط کلمه‌ای را انتخاب کنید که روی کاغذ خودتان نوشته شده است.', fixWord: (n) => `کلمه شماره ${n}: `, noWord: 'کلمه نزدیکی پیدا نشد.',
    networkLabel: 'شبکه', networkHint: 'BNB، Polygon، Base و بیشتر شبکه‌های مشابه همان آدرس Ethereum را دارند.', allNetworks: 'همه شبکه‌ها',
    tableTitle: 'جدول آدرس‌ها', tableHint: 'آدرس‌هایی را که عبارت شما می‌سازد پشت سر هم نشان می‌دهد. کلید خصوصی در جدول نیست.', baseLabel: 'مسیر پایه', baseHint: 'اگر خالی بماند، مسیر معمول شبکه انتخاب‌شده به کار می‌رود.', baseErr: "مسیر پایه باید شبیه m/44'/60'/0'/0 باشد.",
    startLabel: 'از شماره', countLabel: 'تعداد', rowsErr: `شماره شروع باید عدد صفر یا بیشتر و تعداد بین ۱ تا ${core.MAX_ROWS.toLocaleString('fa')} باشد.`, hardened: 'آدرس‌های سخت‌شده (hardened)', make: 'ساخت جدول', index: 'شماره', caption: 'مسیر پایه: ',
    csv: 'دانلود CSV', csvCopy: 'کپی CSV', csvHint: 'فایل CSV کلید ندارد، ولی نشان می‌دهد همه این آدرس‌ها مال یک نفر است. آن را منتشر نکنید.', csvSaved: 'اگر دانلود شروع نشد، از کپی CSV استفاده کنید.', csvCopied: 'جدول کپی شد.', csvCopyFail: 'کپی نشد. از دانلود CSV استفاده کنید.',
    pathLabel: 'مسیر دلخواه', pathErr: "مسیر باید شبیه m/44'/1023'/0'/0/0 باشد.", passLabel: 'رمز اضافه عبارت (passphrase)', passHint: 'فقط اگر خودتان هنگام ساخت کیف پول آن را تعیین کرده‌اید.',
    go: 'پیدا کردن کلید', busy: 'در حال جست‌وجو…', practice: 'اول با عبارت نمونه تمرین کنید',
    found: 'آدرس پیدا شد', foundText: 'کلید این آدرس از عبارت شما ساخته می‌شود.', address: 'آدرس', path: 'مسیر', network: 'شبکه', addressOn: (n) => `آدرس ${n} این عبارت`, moreHint: 'اگر توکن‌ها روی شبکه دیگری هستند یا کیف پولتان رمز اضافه دارد، حالت حرفه‌ای را امتحان کنید.',
    none: 'این آدرس پیدا نشد', noneText: (n) => `${n} مسیر بررسی شد. شاید آدرس مال عبارت دیگری باشد. این آدرس‌ها را با کیف پولتان مقایسه کنید:`,
    show: 'نمایش کلید خصوصی', copy: 'کپی کلید', shown: 'هر کس این کلید را داشته باشد، دارایی این آدرس را در اختیار دارد. آن را فقط در کیف پول خودتان وارد کنید.', copied: 'کپی شد. بعد از وارد کردن کلید در کیف پول، تاریخچه کلیپ‌بورد را پاک کنید.', copyFail: 'کپی نشد. متن کلید را نگه دارید و دستی کپی کنید.',
    wipe: 'پاک کردن همه‌چیز', wiped: 'اینترنت وصل شد، پس عبارت و کلید از صفحه پاک شدند.',
    footer: 'ابزار غیررسمی و متن‌باز. وابسته به Harmony یا Trust Wallet نیست. هیچ پشتیبانی واقعی عبارت بازیابی یا کلید شما را نمی‌خواهد.',
  },
  en: {
    title: 'V4Seed', other: 'فارسی',
    intro: 'If your ONE went to an Ethereum address your wallet does not show, this page works out that address’s private key from your own recovery phrase.',
    online: 'You are online. Turn on airplane mode.', offline: 'You are offline.', hosted: 'This page was opened from a website. Download the file and open it offline.', broken: 'Self-test failed. Do not use this device.',
    targetLabel: 'Address that holds the tokens', targetHint: 'Starts with 0x or one1.', targetErr: 'This address is not valid. Copy the whole address.',
    phraseLabel: 'Recovery phrase', phraseLocked: 'Locked until you are offline.', phraseHint: 'Type the English words in order, separated by spaces.', phrasePractice: 'This is a public sample phrase. Never send money to it.',
    count: (n) => `You entered ${n} words. A phrase has 12, 15, 18, 21 or 24.`, word: (l) => `Check the spelling of word ${l.join(', ')}.`, checksum: 'Every word is valid, but they do not fit together. Check the order and spelling.',
    mode: 'Mode', simple: 'Simple', advanced: 'Advanced', simpleHint: 'Only the address and the recovery phrase. Enough for most people.', advancedHint: 'Other networks, custom path, extra passphrase and an address table.',
    wordsLabel: 'Word suggestions', fixHint: 'These words are not in the standard list. Choose a word only if it is the one on your own paper.', fixWord: (n) => `Word ${n}: `, noWord: 'No similar word found.',
    networkLabel: 'Network', networkHint: 'BNB, Polygon, Base and most similar networks share the Ethereum address.', allNetworks: 'All networks',
    tableTitle: 'Address table', tableHint: 'Lists the addresses your phrase produces, one after another. The table holds no private keys.', baseLabel: 'Base path', baseHint: 'Leave it empty to use the usual path of the chosen network.', baseErr: "The base path should look like m/44'/60'/0'/0.",
    startLabel: 'First index', countLabel: 'How many', rowsErr: `The first index must be 0 or more, and the number of rows 1 to ${core.MAX_ROWS}.`, hardened: 'Hardened addresses', make: 'Make the table', index: 'Index', caption: 'Base path: ',
    csv: 'Download CSV', csvCopy: 'Copy CSV', csvHint: 'The CSV file holds no keys, but it shows that all these addresses belong to one person. Do not publish it.', csvSaved: 'If the download did not start, use Copy CSV.', csvCopied: 'Table copied.', csvCopyFail: 'Could not copy. Use Download CSV.',
    pathLabel: 'Custom path', pathErr: "The path should look like m/44'/1023'/0'/0/0.", passLabel: 'Extra passphrase', passHint: 'Only if you set one yourself when you created the wallet.',
    go: 'Find the key', busy: 'Searching…', practice: 'Practice with a sample phrase first',
    found: 'Address found', foundText: 'Your phrase produces the key for this address.', address: 'Address', path: 'Path', network: 'Network', addressOn: (n) => `${n} address of this phrase`, moreHint: 'If the tokens are on another network, or your wallet has an extra passphrase, try advanced mode.',
    none: 'Address not found', noneText: (n) => `Checked ${n} paths. The address may belong to another phrase. Compare these with your wallet:`,
    show: 'Show private key', copy: 'Copy key', shown: 'Anyone with this key controls this address. Enter it only in your own wallet.', copied: 'Copied. After you import the key, clear your clipboard history.', copyFail: 'Could not copy. Press and hold the key to copy it.',
    wipe: 'Clear everything', wiped: 'You went online, so the phrase and key were cleared.',
    footer: 'Unofficial, open-source tool. Not affiliated with Harmony or Trust Wallet. Real support never asks for your recovery phrase or key.',
  },
};

const $ = (id) => document.getElementById(id);
const hosted = /^https?:$/.test(location.protocol);
let lang = 'fa';
let healthy = false;
let practice = false;
let busy = ''; // '', 'find' or 'table'
let advanced = false;
let typing = false; // the word at the cursor is unfinished, so it is not a mistake yet
let table = null; // { base, rows: [{ path, address }] }
let run = 0; // increases on every wipe, so a search in progress stops
let result = null; // { root, path, address } or { none, count, rows: [[network, address]] }
const t = (k) => TEXT[lang][k];

try { healthy = core.selfTest(); } catch { healthy = false; }
const unlocked = () => healthy && !hosted && !navigator.onLine;

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('lang').textContent = t('other');
  $('lang').lang = lang === 'fa' ? 'en' : 'fa';
  $('net').className = unlocked() ? 'off' : '';
  $('net-text').textContent = t(!healthy ? 'broken' : hosted ? 'hosted' : navigator.onLine ? 'online' : 'offline');
  const usable = healthy && (practice || unlocked());
  $('phrase').disabled = !usable;
  $('phrase').readOnly = practice;
  $('pass').disabled = !usable || practice;
  $('phrase-hint').textContent = t(practice ? 'phrasePractice' : usable ? 'phraseHint' : 'phraseLocked');
  $('go').disabled = !usable || !!busy;
  $('go').textContent = t(busy === 'find' ? 'busy' : 'go');
  $('make').disabled = !usable || !!busy;
  $('make').textContent = t(busy === 'table' ? 'busy' : 'make');
  $('mode-hint').textContent = t(advanced ? 'advancedHint' : 'simpleHint');
  for (const el of document.querySelectorAll('.advanced')) el.hidden = !advanced;
  $('network').options[0].textContent = t('allNetworks');
  $('base').placeholder = core.basePath(networkTypes()[0]);
  $('practice').hidden = practice || !healthy;
  $('wipe').hidden = !(practice || result || table || $('phrase').value || $('pass').value);
  renderWords();
  renderResult();
  renderTable();
}

function row(label, value) {
  const dt = document.createElement('dt');
  const dd = document.createElement('dd');
  dt.textContent = label;
  dd.textContent = value;
  $('res-list').append(dt, dd);
}

function renderResult() {
  $('result').hidden = !result;
  $('res-list').replaceChildren();
  $('key-box').hidden = !result || !!result.none;
  $('res-more').hidden = !result?.none || advanced;
  if (!result) return;
  $('res-title').textContent = t(result.none ? 'none' : 'found');
  $('res-text').textContent = result.none ? t('noneText')(result.count) : t('foundText');
  if (result.none) {
    for (const [name, address] of result.rows) row(t('addressOn')(name), address);
  } else {
    const name = core.networkOf(result.path);
    if (name) row(t('network'), name);
    row(t('address'), result.address);
    row(t('path'), result.path);
  }
}

// Types for the chosen network, or all of them. Simple mode keeps to Harmony and Ethereum.
function networkTypes() {
  if (!advanced) return core.BASIC_TYPES;
  return $('network').value ? [Number($('network').value)] : core.NETWORKS.map((n) => n.type);
}

function chip(word, pick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chip';
  button.lang = 'en';
  button.textContent = word;
  button.addEventListener('pointerdown', (e) => e.preventDefault()); // keeps the phone keyboard open
  button.addEventListener('click', pick);
  return button;
}

function replaceWord({ start, end }, word) {
  const box = $('phrase');
  const current = typing && box.selectionStart >= start && box.selectionStart <= end;
  const space = current && !/^\s/.test(box.value.slice(end)) ? ' ' : '';
  box.setRangeText(word + space, start, end, current ? 'end' : 'preserve');
  if (current && !space) box.selectionStart = box.selectionEnd = start + word.length + 1;
  if (current || document.activeElement !== box) box.focus();
  phraseChanged();
}

// Suggestions for the word at the cursor, and fixes for finished words that are not in the list.
function renderWords() {
  const box = $('phrase');
  const words = practice || box.disabled ? [] : core.splitWords(box.value);
  const at = typing ? words.findIndex((w) => box.selectionStart > w.start && box.selectionStart <= w.end) : -1;
  const ideas = at < 0 ? [] : core.suggestWords(words[at].word).filter((w) => w !== words[at].word);
  $('words').hidden = !ideas.length;
  $('words').setAttribute('aria-label', t('wordsLabel'));
  $('words').replaceChildren(...ideas.map((w) => chip(w, () => replaceWord(words[at], w))));
  const wrong = words.map((w, i) => ({ ...w, i })).filter((w) => w.i !== at && !core.isWord(w.word)).slice(0, 3);
  $('fixes').hidden = !wrong.length;
  $('fix-list').replaceChildren(...wrong.map((w) => {
    const item = document.createElement('li');
    const typed = document.createElement('bdi');
    typed.textContent = w.word;
    const near = core.suggestWords(w.word, 4);
    const list = document.createElement('div');
    list.className = 'chips';
    list.dir = 'ltr';
    list.append(...near.map((x) => chip(x, () => replaceWord(w, x))));
    item.append(t('fixWord')(w.i + 1), typed, near.length ? list : ' - ' + t('noWord'));
    return item;
  }));
}

function renderTable() {
  $('table-box').hidden = !table || !advanced;
  $('rows').replaceChildren();
  if (!table) return;
  const base = document.createElement('bdi');
  base.dir = 'ltr';
  base.textContent = table.base;
  $('table-caption').replaceChildren(t('caption'), base);
  for (const { path, address } of table.rows) {
    const tr = document.createElement('tr');
    for (const text of [path.slice(table.base.length + 1), address]) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    }
    $('rows').append(tr);
  }
}

function clearResult() {
  run++;
  busy = '';
  table = null;
  $('csv-note').textContent = '';
  result?.root?.wipePrivateData();
  result = null;
  $('key').textContent = '';
  $('key').hidden = $('copy').hidden = true;
  $('show').hidden = false;
  $('key-note').textContent = '';
  for (const id of ['target-err', 'phrase-err', 'path-err', 'base-err', 'rows-err']) $(id).textContent = '';
}

function wipe() {
  clearResult();
  practice = false;
  typing = false;
  for (const id of ['target', 'phrase', 'path', 'pass', 'network', 'base']) $(id).value = '';
  $('start').value = '0';
  $('count').value = '10';
  $('hardened').checked = false;
  render();
}

function connectionChanged() {
  if (!practice && navigator.onLine && ($('phrase').value || $('pass').value || result || table)) {
    wipe();
    $('phrase-err').textContent = t('wiped');
  }
  render();
}

function showPhraseError(phrase) {
  const check = core.checkPhrase(phrase);
  if (!check.ok) $('phrase-err').textContent = check.reason === 'checksum' ? t('checksum') : t(check.reason)(check.reason === 'word' ? check.badWords : check.count);
}

const pause = () => new Promise((done) => setTimeout(done, 0));

function reveal(id) {
  $(id).focus({ preventScroll: true });
  $(id).scrollIntoView({ block: 'start' });
}

async function search(event) {
  event.preventDefault();
  if (busy || !(practice || unlocked())) return render();
  clearResult();
  typing = false;
  const phrase = core.normalizePhrase($('phrase').value);
  const expected = core.parseAddress($('target').value);
  const custom = advanced ? core.normalizePath($('path').value) : '';
  if (!expected) $('target-err').textContent = t('targetErr');
  showPhraseError(phrase);
  if (custom && !core.isValidPath(custom)) $('path-err').textContent = t('pathErr');
  const bad = ['target', 'phrase', 'path'].find((id) => $(id + '-err').textContent);
  if (bad) return render(), $(bad).focus();

  const mine = run;
  const types = networkTypes();
  const passphrase = advanced ? $('pass').value : '';
  busy = 'find';
  render();
  await pause();
  if (run !== mine) return; // wiped meanwhile
  const root = core.openPhrase(phrase, passphrase);
  const paths = core.candidatePaths(custom, types);
  let match = null;
  for (const path of paths) {
    if (core.addressAt(root, path) === expected) { match = path; break; }
    await pause();
    if (run !== mine) return root.wipePrivateData(); // wiped meanwhile
  }
  busy = '';
  if (match) result = { root, path: match, address: expected };
  else {
    result = { none: true, count: paths.length, rows: [...new Set([...types.slice(0, 2), ...core.BASIC_TYPES])].map((type) => {
      const path = `${core.basePath(type)}/0`;
      return [core.networkOf(path), core.addressAt(root, path)];
    }) };
    root.wipePrivateData();
  }
  render();
  reveal('result');
}

async function makeTable(event) {
  event.preventDefault();
  if (busy || !(practice || unlocked())) return render();
  clearResult();
  typing = false;
  const phrase = core.normalizePhrase($('phrase').value);
  const base = core.normalizePath($('base').value) || core.basePath(networkTypes()[0]);
  showPhraseError(phrase);
  if (!core.tablePaths(base, 0, 1, false)) $('base-err').textContent = t('baseErr');
  const paths = core.tablePaths(base, core.parseNumber($('start').value), core.parseNumber($('count').value), $('hardened').checked);
  if (!paths && !$('base-err').textContent) $('rows-err').textContent = t('rowsErr');
  const bad = [['phrase', 'phrase'], ['base', 'base'], ['rows', 'start']].find(([id]) => $(id + '-err').textContent);
  if (bad) return render(), $(bad[1]).focus();

  const mine = run;
  const passphrase = $('pass').value;
  busy = 'table';
  render();
  await pause();
  if (run !== mine) return; // wiped meanwhile
  const root = core.openPhrase(phrase, passphrase);
  const rows = [];
  for (const path of paths) {
    rows.push({ path, address: core.addressAt(root, path) });
    await pause();
    if (run !== mine) return root.wipePrivateData();
  }
  root.wipePrivateData();
  busy = '';
  table = { base, rows };
  render();
  reveal('table-box');
}

// An old answer must not stay next to changed input.
function inputChanged() {
  if (result || table || busy) clearResult();
  render();
}

function phraseChanged() {
  typing = true;
  $('phrase-err').textContent = '';
  inputChanged();
}

$('network').append(new Option('', '')); // render() names it
for (const { name, type } of core.NETWORKS) $('network').append(new Option(`${name} (${type})`, type));
$('table-form').addEventListener('submit', makeTable);
for (const id of ['target', 'path', 'pass', 'network', 'base', 'start', 'count', 'hardened']) $(id).addEventListener('input', inputChanged);
for (const radio of document.getElementsByName('mode')) {
  radio.addEventListener('change', () => {
    advanced = radio.value === 'advanced';
    // Hidden fields must not change the answer or keep a secret.
    if (!advanced) for (const id of ['path', 'pass', 'network', 'base']) $(id).value = '';
    clearResult();
    render();
  });
}
$('csv').addEventListener('click', () => {
  if (!table) return;
  const url = URL.createObjectURL(new Blob([core.toCsv(table.rows)], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'v4seed-addresses.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $('csv-note').textContent = t('csvSaved');
});
$('csv-copy').addEventListener('click', async () => {
  if (!table) return;
  try {
    await navigator.clipboard.writeText(core.toCsv(table.rows));
    $('csv-note').textContent = t('csvCopied');
  } catch {
    $('csv-note').textContent = t('csvCopyFail');
  }
});
$('form').addEventListener('submit', search);
$('phrase').addEventListener('input', phraseChanged);
$('wipe').addEventListener('click', wipe);
$('lang').addEventListener('click', () => { lang = lang === 'fa' ? 'en' : 'fa'; render(); });
$('practice').addEventListener('click', () => {
  wipe();
  practice = true;
  $('target').value = core.SAMPLE.harmony;
  $('phrase').value = core.SAMPLE.phrase;
  render();
  $('go').focus();
});
$('show').addEventListener('click', () => {
  if (!result?.root || !(practice || unlocked())) return;
  $('key').textContent = core.keyAt(result.root, result.path, result.address);
  $('key').hidden = $('copy').hidden = false;
  $('show').hidden = true;
  $('key-note').textContent = t('shown');
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('key').textContent);
    $('key-note').textContent = t('copied');
  } catch {
    $('key-note').textContent = t('copyFail');
  }
});
addEventListener('online', connectionChanged);
addEventListener('offline', connectionChanged);
addEventListener('pagehide', wipe);
render();
