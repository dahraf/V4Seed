import * as core from './core.js';

const TEXT = {
  fa: {
    title: 'پیدا کردن کلید آدرس Harmony', other: 'English',
    intro: 'اگر ONE شما به آدرسی روی اتریوم رفته که کیف پولتان نشان نمی‌دهد، این صفحه کلید خصوصی همان آدرس را از عبارت بازیابی خودتان حساب می‌کند.',
    online: 'اینترنت وصل است. حالت پرواز را روشن کنید.', offline: 'آفلاین هستید.', hosted: 'این صفحه از یک سایت باز شده. فایل را دانلود کنید و آفلاین باز کنید.', broken: 'خودآزمایی ناموفق بود. از این دستگاه استفاده نکنید.',
    targetLabel: 'آدرسی که توکن‌ها در آن هستند', targetHint: 'با 0x یا one1 شروع می‌شود.', targetErr: 'این آدرس درست نیست. آن را کامل کپی کنید.',
    phraseLabel: 'عبارت بازیابی', phraseLocked: 'تا وقتی آفلاین نشوید این کادر قفل است.', phraseHint: 'کلمات انگلیسی را به ترتیب و با فاصله بنویسید.', phrasePractice: 'این یک عبارت نمونه و عمومی است. هرگز به آن پول نفرستید.',
    count: (n) => `${n} کلمه نوشته شده. عبارت باید ۱۲، ۱۵، ۱۸، ۲۱ یا ۲۴ کلمه باشد.`, word: (l) => `املای این کلمه‌ها را بررسی کنید: شماره ${l.join('، ')}`, checksum: 'همه کلمه‌ها معتبرند ولی با هم جور نیستند. ترتیب و املا را بررسی کنید.',
    advanced: 'تنظیمات بیشتر', pathLabel: 'مسیر دلخواه', pathErr: "مسیر باید شبیه m/44'/1023'/0'/0/0 باشد.", passLabel: 'رمز اضافه عبارت (passphrase)', passHint: 'فقط اگر خودتان هنگام ساخت کیف پول آن را تعیین کرده‌اید.',
    go: 'پیدا کردن کلید', busy: 'در حال جست‌وجو…', practice: 'اول با عبارت نمونه تمرین کنید',
    found: 'آدرس پیدا شد', foundText: 'کلید این آدرس از عبارت شما ساخته می‌شود.', address: 'آدرس', path: 'مسیر', harmony: 'آدرس Harmony این عبارت', ethereum: 'آدرس اتریوم این عبارت',
    none: 'این آدرس پیدا نشد', noneText: (n) => `${n} مسیر بررسی شد. شاید آدرس مال عبارت دیگری باشد. این آدرس‌ها را با کیف پولتان مقایسه کنید:`,
    show: 'نمایش کلید خصوصی', copy: 'کپی کلید', shown: 'هر کس این کلید را داشته باشد، دارایی این آدرس را در اختیار دارد. آن را فقط در کیف پول خودتان وارد کنید.', copied: 'کپی شد. بعد از وارد کردن کلید در کیف پول، تاریخچه کلیپ‌بورد را پاک کنید.', copyFail: 'کپی نشد. متن کلید را نگه دارید و دستی کپی کنید.',
    wipe: 'پاک کردن همه‌چیز', wiped: 'اینترنت وصل شد، پس عبارت و کلید از صفحه پاک شدند.',
    footer: 'ابزار غیررسمی و متن‌باز. وابسته به Harmony یا Trust Wallet نیست. هیچ پشتیبانی واقعی عبارت بازیابی یا کلید شما را نمی‌خواهد.',
  },
  en: {
    title: 'Harmony Key Finder', other: 'فارسی',
    intro: 'If your ONE went to an Ethereum address your wallet does not show, this page works out that address’s private key from your own recovery phrase.',
    online: 'You are online. Turn on airplane mode.', offline: 'You are offline.', hosted: 'This page was opened from a website. Download the file and open it offline.', broken: 'Self-test failed. Do not use this device.',
    targetLabel: 'Address that holds the tokens', targetHint: 'Starts with 0x or one1.', targetErr: 'This address is not valid. Copy the whole address.',
    phraseLabel: 'Recovery phrase', phraseLocked: 'Locked until you are offline.', phraseHint: 'Type the English words in order, separated by spaces.', phrasePractice: 'This is a public sample phrase. Never send money to it.',
    count: (n) => `You entered ${n} words. A phrase has 12, 15, 18, 21 or 24.`, word: (l) => `Check the spelling of word ${l.join(', ')}.`, checksum: 'Every word is valid, but they do not fit together. Check the order and spelling.',
    advanced: 'More options', pathLabel: 'Custom path', pathErr: "The path should look like m/44'/1023'/0'/0/0.", passLabel: 'Extra passphrase', passHint: 'Only if you set one yourself when you created the wallet.',
    go: 'Find the key', busy: 'Searching…', practice: 'Practice with a sample phrase first',
    found: 'Address found', foundText: 'Your phrase produces the key for this address.', address: 'Address', path: 'Path', harmony: 'Harmony address of this phrase', ethereum: 'Ethereum address of this phrase',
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
let busy = false;
let run = 0; // increases on every wipe, so a search in progress stops
let result = null; // { root, path, address } or { none, count, harmony, ethereum }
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
  $('go').disabled = !usable || busy;
  $('go').textContent = t(busy ? 'busy' : 'go');
  $('practice').hidden = practice || !healthy;
  $('wipe').hidden = !(practice || result || $('phrase').value);
  renderResult();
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
  if (!result) return;
  $('res-title').textContent = t(result.none ? 'none' : 'found');
  $('res-text').textContent = result.none ? t('noneText')(result.count) : t('foundText');
  if (result.none) {
    row(t('harmony'), result.harmony);
    row(t('ethereum'), result.ethereum);
  } else {
    row(t('address'), result.address);
    row(t('path'), result.path);
  }
}

function clearResult() {
  run++;
  busy = false;
  result?.root?.wipePrivateData();
  result = null;
  $('key').textContent = '';
  $('key').hidden = $('copy').hidden = true;
  $('show').hidden = false;
  $('key-note').textContent = '';
  for (const id of ['target-err', 'phrase-err', 'path-err']) $(id).textContent = '';
}

function wipe() {
  clearResult();
  practice = false;
  for (const id of ['target', 'phrase', 'path', 'pass']) $(id).value = '';
  render();
}

function connectionChanged() {
  if (!practice && navigator.onLine && ($('phrase').value || result)) {
    wipe();
    $('phrase-err').textContent = t('wiped');
  }
  render();
}

async function search(event) {
  event.preventDefault();
  if (busy || !(practice || unlocked())) return render();
  clearResult();
  const phrase = core.normalizePhrase($('phrase').value);
  const expected = core.parseAddress($('target').value);
  const custom = $('path').value.trim().replace(/[’‘`´′]/g, "'");
  const check = core.checkPhrase(phrase);
  if (!expected) $('target-err').textContent = t('targetErr');
  if (!check.ok) $('phrase-err').textContent = check.reason === 'checksum' ? t('checksum') : t(check.reason)(check.reason === 'word' ? check.badWords : check.count);
  if (custom && !core.isValidPath(custom)) $('path-err').textContent = t('pathErr');
  const bad = ['target', 'phrase', 'path'].find((id) => $(id + '-err').textContent);
  if (bad) return render(), $(bad).focus();

  const mine = run;
  busy = true;
  render();
  const pause = () => new Promise((done) => setTimeout(done, 0));
  await pause();
  const root = core.openPhrase(phrase, $('pass').value);
  const paths = core.candidatePaths(custom);
  let match = null;
  for (const path of paths) {
    if (core.addressAt(root, path) === expected) { match = path; break; }
    await pause();
    if (run !== mine) return root.wipePrivateData(); // wiped meanwhile
  }
  busy = false;
  if (match) result = { root, path: match, address: expected };
  else {
    result = { none: true, count: paths.length, harmony: core.addressAt(root, "m/44'/1023'/0'/0/0"), ethereum: core.addressAt(root, "m/44'/60'/0'/0/0") };
    root.wipePrivateData();
  }
  render();
  $('result').focus();
  $('result').scrollIntoView({ block: 'start' });
}

$('form').addEventListener('submit', search);
$('phrase').addEventListener('input', () => { if (result || busy) clearResult(); render(); });
$('target').addEventListener('input', () => { if (result || busy) { clearResult(); render(); } });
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
