// The help pages of the website, one per problem: [Persian, English], each { title, lead, parts: [[heading, paragraph or steps]], button: [task or page, text] }.
import * as ar from './lang/ar.js';
import * as pt from './lang/pt.js';
import * as es from './lang/es.js';
import * as tr from './lang/tr.js';
import * as ru from './lang/ru.js';
import { withMore } from './lang.js';

export const HELP_TITLE = ['راهنما', 'Help', ar.HELP_WORDS.title, pt.HELP_WORDS.title, es.HELP_WORDS.title, tr.HELP_WORDS.title, ru.HELP_WORDS.title];
export const HELP_LEAD = ['مشکلت رو پیدا کن و قدم‌به‌قدم جلو برو.', 'Find your problem and follow the steps.', ar.HELP_WORDS.lead, pt.HELP_WORDS.lead, es.HELP_WORDS.lead, tr.HELP_WORDS.lead, ru.HELP_WORDS.lead];
export const HELP_MORE = ['راهنماهای دیگه', 'More help', ar.HELP_WORDS.more, pt.HELP_WORDS.more, es.HELP_WORDS.more, tr.HELP_WORDS.more, ru.HELP_WORDS.more];
export const HELP = /* @__PURE__ */ withMore({
  'zero-balance': [{
    title: 'کلمه‌هام درستن ولی موجودی صفره',
    lead: 'بیشتر وقت‌ها دارایی سر جاشه و کیف پول تازه آدرس دیگه‌ای رو نشون می‌ده.',
    parts: [
      ['چرا این‌طور می‌شه؟', 'از یه Recovery Phrase آدرس‌های زیادی ساخته می‌شه. هر کیف پول با یه نشونی به اسم Derivation Path یکی از اون‌ها رو انتخاب می‌کنه. اگه کیف پول تازه Path دیگه‌ای داشته باشه، همون کلمه‌ها آدرسی خالی رو نشون می‌دن.'],
      ['اول این‌ها رو ببین', ['آدرس قدیمی خودت رو پیدا کن: توی رسید صرافی، تاریخچه تراکنش یا عکس‌های قدیمی.', 'موجودی اون آدرس رو توی صفحه «بررسی آنلاین آدرس» یا سایت بررسی همون شبکه ببین.', 'اگه موجودی اونجاست، شاید فقط شبکه یا توکن توی کیف پولت روشن نیست.', 'اگه پول از اون آدرس بیرون رفته، Path کمکی نمی‌کنه. کلمه‌هات شاید لو رفته باشن؛ دیگه از اون‌ها استفاده نکن.']],
      ['پیدا کردن Path درست', ['ابزار رو باز کن و اینترنت رو قطع کن.', 'آدرسی رو که موجودی داره بچسبون و کلمه‌ها رو بنویس.', 'گزینه «نمی‌دونم» رو نگه دار و «پیدا کردن کلید» رو بزن.', 'اگه آدرس مال این کلمه‌ها باشه، Path و Private Key اون رو می‌بینی و می‌تونی توی کیف پولت وارد کنی.']],
      ['اگه پیدا نشد', 'جست‌وجوی عمیق رو امتحان کن. اگه روی کیف پول Passphrase (کلمه ۱۳ یا ۲۵) گذاشته بودی، اون رو هم وارد کن. ممکن هم هست این کلمه‌ها مال کیف پول دیگه‌ای باشن.'],
    ], button: ['find', 'باز کردن «پیدا کردن دارایی گم‌شده»'],
  }, {
    title: 'My words are right but the balance is zero',
    lead: 'Most of the time the funds are still there and the new wallet shows another address.',
    parts: [
      ['Why does this happen?', 'One recovery phrase makes many addresses. Each wallet picks one of them with a derivation path. If the new wallet uses another path, the same words show an empty address.'],
      ['Look at these first', ['Find your old address: in an exchange receipt, the transaction history or old screenshots.', 'See what it holds on the page Check an address online, or in the explorer of its network.', 'If the funds are there, perhaps only the network or token is switched off in your wallet.', 'If the money has left that address, a path does not help. Your words may be known to someone else, so stop using them.']],
      ['Find the right path', ['Open the tool and turn the internet off.', 'Paste the address that holds the funds and type the words.', 'Keep “I do not know” and press Find the key.', 'If the address belongs to these words, you see its path and private key and can import it in your wallet.']],
      ['If it is not found', 'Try the deep search. If the wallet had a passphrase (a 13th or 25th word), enter it too. The words may also belong to another wallet.'],
    ], button: ['find', 'Open Find missing funds'],
  }],
  'missing-word': [{
    title: 'یه تا سه کلمه از Recovery Phrase رو گم کردم',
    lead: 'اگه بقیه کلمه‌ها و یه آدرس از همون کیف پول رو داری، معمولاً می‌شه اون رو پیدا کرد.',
    parts: [
      ['چه چیزی لازمه؟', ['بقیه کلمه‌ها، به ترتیب درست.', 'یه آدرس از همون کیف پول. بدون اون، جواب درست از هزاران جواب ممکن جدا نمی‌شه.', 'برای سه کلمه، باید بدونی جای هر کدوم کجاست.']],
      ['قدم‌ها', ['ابزار رو باز کن و اینترنت رو قطع کن.', 'آدرس رو بچسبون. اگه چند شبکه نشون داد، شبکه درست رو انتخاب کن.', 'کلمه‌ها رو بنویس و جای هر کلمه گم‌شده ? بذار. اگه اولش رو می‌دونی، مثل ab? بنویس.', '«شروع تعمیر» رو بزن و صفحه رو باز نگه دار.']],
      ['چقدر طول می‌کشه؟', 'یه کلمه چند دقیقه. دو کلمه با جای معلوم از چند دقیقه تا چند ساعت. دو کلمه با جای نامعلوم چند ساعت تا چند روز، و سه کلمه از یه روز تا چند هفته. ۲۴ کلمه سریع‌تر از ۱۲ کلمه‌ست، چون حالت‌های درست کمتری داره. ابزار قبل از شروع، زمان رو روی دستگاه خودت حساب می‌کنه.'],
      ['چهار کلمه یا بیشتر', 'این ابزار اون رو حساب نمی‌کنه، چون سال‌ها طول می‌کشه. اول کاغذ، عکس‌ها و پشتیبان‌های قدیمی رو بگرد.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمه‌ها»'],
  }, {
    title: 'I lost one to three words of my recovery phrase',
    lead: 'With the other words and one address of the same wallet, they can usually be found.',
    parts: [
      ['What do you need?', ['The other words, in the right order.', 'One address of the same wallet. Without it, the right answer cannot be told from thousands of possible ones.', 'For three words, you need to know the place of each.']],
      ['The steps', ['Open the tool and turn the internet off.', 'Paste the address. If several networks appear, choose the right one.', 'Type the words, with ? in the place of each missing one, or ab? if you know how it begins.', 'Press Start the repair and keep the page open.']],
      ['How long does it take?', 'One word takes minutes. Two words at known places take minutes to hours. Two words at unknown places take hours to days, and three words a day to some weeks. 24 words are faster than 12, because fewer combinations are valid. The tool works out the time on your own device before it starts.'],
      ['Four words or more', 'This tool does not try that, because it would take years. Search your papers, photos and old backups first.'],
    ], button: ['repair', 'Open Repair the words'],
  }],
  'passphrase': [{
    title: 'Passphrase کیف پولم رو فراموش کردم',
    lead: 'Passphrase غلط خطا نمی‌ده و فقط یه کیف پول خالی نشون می‌ده. با حدس‌های خودت می‌شه اون رو پیدا کرد.',
    parts: [
      ['Passphrase چیه؟', 'یه رمز اختیاری که کنار ۱۲ یا ۲۴ کلمه گذاشته می‌شه. با پین گوشی یا رمز ورود به کیف پول فرق داره. اگه چنین چیزی نساختی، مشکلت احتمالاً Derivation Path است.'],
      ['قدم‌ها', ['ابزار رو باز کن و اینترنت رو قطع کن.', 'توی «تعمیر کلمه‌ها» گزینه «Passphrase یادم نیست» رو انتخاب کن و یه آدرس و همه کلمه‌ها رو وارد کن.', 'حدس‌ها رو بنویس، هر کدوم توی یه خط. اگه فقط تکه‌هایی مثل اسم و سال یادته، همون‌ها رو بنویس و گزینه ترکیب رو روشن کن.', '«شروع تعمیر» رو بزن.']],
      ['چند نکته', 'همه شکل‌های رمزهای همیشگیت رو بنویس: با حرف بزرگ اول، با سال، با فاصله آخر و با صفحه‌کلید فارسی. ابزار رمزهای تصادفی رو حدس نمی‌زنه.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمه‌ها»'],
  }, {
    title: 'I forgot the passphrase of my wallet',
    lead: 'A wrong passphrase gives no error, only an empty wallet. Your own guesses can find the right one.',
    parts: [
      ['What is a passphrase?', 'An optional secret next to the 12 or 24 words. It is not the PIN of your phone or the password of the wallet app. If you never set one, your problem is probably the derivation path.'],
      ['The steps', ['Open the tool and turn the internet off.', 'In Repair the words choose “I forgot the passphrase”, then enter one address and all the words.', 'Type your guesses, one per line. If you remember only pieces, such as a name and a year, type those and switch on the combinations.', 'Press Start the repair.']],
      ['Some hints', 'Write every form of your usual passwords: with a capital, with a year, with a space at the end, or typed with another keyboard layout. The tool does not guess random passwords.'],
    ], button: ['repair', 'Open Repair the words'],
  }],
  'keystore': [{
    title: 'فایل Keystore یا دیتای MetaMask یا Phantom دارم و کلمه‌ها ندارم',
    lead: 'فایل JSON کیف پول‌های Ethereum، یا دیتای ذخیره‌شده MetaMask یا Phantom، با رمز خودش باز می‌شه و عبارت یا Private Key رو می‌ده.',
    parts: [
      ['این فایل چیه؟', 'فایلی که نامش معمولاً با UTC شروع می‌شه و داخلش کلمه crypto و ciphertext هست. کیف پول‌هایی مثل Geth و MyEtherWallet اون رو می‌ساختن.'],
      ['دیتای MetaMask', 'MetaMask عبارت و کلیدها رو قفل‌شده با رمزت توی حافظه مرورگر نگه می‌داره. اگه رمز MetaMask رو داری ولی به خودِ افزونه دسترسی نداری، می‌تونی اون دیتا (مثلاً یه فایل .log از پوشه ذخیره‌سازی مرورگر، یا متنی که با iv و data شروع می‌شه) رو اینجا بده تا عبارت و کلیدهای داخلش باز بشه.'],
      ['دیتای Phantom', 'افزونه Phantom هم همین کار رو می‌کنه. توی Chrome، پوشه Local Extension Settings و داخلش پوشه bfnaelmomeimhlpmgjnjophhpkkoljpa رو پیدا کن و همه فایل‌های log و ldb رو با هم انتخاب کن، چون کلید اصلی و کلمه‌ها جدا از هم ذخیره می‌شن.'],
      ['قدم‌ها', ['از فایل یه کپی نگه دار.', 'ابزار رو باز کن و اینترنت رو قطع کن.', 'فایل رو انتخاب کن و رمز زمان ساختن اون رو بنویس.', 'Private Key رو توی کیف پول خودت وارد کن و دارایی رو به یه کیف پول تازه بفرست.']],
      ['اگه رمز رو نمی‌دونی', 'توی «رمز رو دقیق یادم نیست» چند حدس یا تکه‌های رمز رو بنویس تا ابزار امتحانشون کنه. این قفل عمداً کُنده و برای تعداد کمی حدس جواب می‌ده. فایل رو به کسی که قول باز کردنش رو می‌ده نفرست.'],
    ], button: ['keystore', 'باز کردن «فایل Keystore»'],
  }, {
    title: 'I have a Keystore file, MetaMask or Phantom data and no words',
    lead: 'The JSON file of an Ethereum wallet, or the stored data of MetaMask or Phantom, opens with its own password and gives the phrase or private key.',
    parts: [
      ['What is this file?', 'A file whose name usually starts with UTC, with the words crypto and ciphertext inside. Wallets such as Geth and MyEtherWallet made it.'],
      ['MetaMask data', 'MetaMask keeps your phrase and keys locked with your password in the browser storage. If you have the MetaMask password but not the extension itself, you can give that data here (for example a .log file from the browser storage folder, or text that starts with iv and data) to open the phrase and keys inside.'],
      ['Phantom data', 'The Phantom extension does the same. In Chrome, find the folder Local Extension Settings and in it the folder bfnaelmomeimhlpmgjnjophhpkkoljpa, and choose all .log and .ldb files together, because the main key and the words are stored apart.'],
      ['The steps', ['Keep a copy of the file.', 'Open the tool and turn the internet off.', 'Choose the file and type the password from the time it was made.', 'Import the private key in your own wallet and move the funds to a new wallet.']],
      ['If you do not know the password', 'Type some guesses, or pieces of the password, under “I am not sure of the password” and the tool tries them. This lock is slow on purpose, so it works for a small number of guesses. Do not send the file to anyone who promises to open it.'],
    ], button: ['keystore', 'Open the Keystore task'],
  }],
  'bep2': [{
    title: 'توکن BEP2 یا BNB قدیمی من کجاست؟',
    lead: 'شبکه BNB Beacon Chain بسته شده، ولی برای بیشتر توکن‌ها راه انتقال به BSC هنوز هست.',
    parts: [
      ['این مشکل مال کیه؟', 'کسی که آدرسش با bnb1 شروع می‌شه و توکنش رو قبل از بسته شدن شبکه منتقل نکرده.'],
      ['قدم‌ها', ['صفحه آنلاین BEP2 رو باز کن و آدرس bnb1 رو بنویس تا توکن‌ها رو ببینی.', 'یه آدرس مقصد توی کیف پول خودت انتخاب کن، نه آدرس صرافی.', 'امضا رو با افزونه Trust Wallet یا با ابزار بدون اینترنت بساز.', 'به صفحه آنلاین برگرد و تراکنش رو با کیف پولت بفرست.']],
      ['قبل از شروع بدون', 'توکن ۷ روز قفل می‌مونه. توکنی که نسخه BEP20 نداشته برنمی‌گرده. هنوز یه انتقال واقعی کامل با V4Seed انجام نشده، پس اول با یه توکن کم‌ارزش امتحان کن.'],
    ], button: ['bep2', 'باز کردن صفحه BEP2'],
  }, {
    title: 'Where are my old BEP2 tokens or BNB?',
    lead: 'BNB Beacon Chain has closed, but most tokens can still be moved to BSC.',
    parts: [
      ['Who has this problem?', 'Anyone whose address starts with bnb1 and who did not move the tokens before the chain closed.'],
      ['The steps', ['Open the online BEP2 page and type the bnb1 address to see the tokens.', 'Choose a destination in your own wallet, not at an exchange.', 'Make the signature with the Trust Wallet extension, or with the tool without internet.', 'Return to the online page and send the transaction with your wallet.']],
      ['Know this first', 'The token is locked for 7 days. A token that never had a BEP20 version cannot be recovered. No complete real transfer has been done with V4Seed yet, so try a low-value token first.'],
    ], button: ['bep2', 'Open the BEP2 page'],
  }],
  'scams': [{
    title: 'کسی قول داده داراییم رو برگردونه',
    lead: 'کسی که کلمه‌هات رو می‌خواد یا پیش‌پرداخت می‌گیره، تقریباً همیشه کلاهبرداره.',
    parts: [
      ['نشانه‌ها', ['خودش اول بهت پیام داده.', 'کلمه‌ها، Private Key، فایل Keystore یا عکس صفحه رو می‌خواد.', 'می‌خواد برنامه‌ای نصب کنی یا صفحه‌ت رو ببینه.', 'اول پول می‌خواد، مثلاً برای «مالیات» یا «باز کردن قفل».', 'می‌گه تراکنش انجام‌شده رو برمی‌گردونه. تراکنش بلاکچین برگشت نداره.']],
      ['اگه کلمه‌ها رو به کسی دادی', ['همین حالا با یه دستگاه مطمئن، یه کیف پول تازه با کلمه‌های تازه بساز.', 'هر چی مونده رو به کیف پول تازه بفرست.', 'دیگه از کلمه‌های قبلی استفاده نکن.', 'اگه پول به صرافی رفته، به پشتیبانی رسمی همون صرافی و پلیس خبر بده.']],
      ['درباره V4Seed', 'ما هیچ‌وقت بهت پیام نمی‌دیم تا کلمه‌ها یا پول بخوایم. ابزار رایگانه و هر کس به اسم ما پول بخواد دروغ می‌گه.'],
    ], button: ['trust', 'امنیت ابزار و بررسی فایل'],
  }, {
    title: 'Someone promised to recover my funds',
    lead: 'Anyone who wants your words or a payment in advance is almost always a scammer.',
    parts: [
      ['The signs', ['They wrote to you first.', 'They want your words, private key, Keystore file or a screenshot.', 'They ask you to install a program or share your screen.', 'They want money first, for a “tax” or to “unlock” something.', 'They say they can reverse a finished transaction. Blockchain transactions cannot be reversed.']],
      ['If you gave someone your words', ['Make a new wallet with new words now, on a device you trust.', 'Send everything that is left to it.', 'Never use the old words again.', 'If the money went to an exchange, tell its official support and the police.']],
      ['About V4Seed', 'We never write to you to ask for words or money. The tool is free, and anyone who asks for money in our name is lying.'],
    ], button: ['trust', 'Security of the tool and checking the file'],
  }],
  electrum: [{
    title: 'کلمه‌های Electrum توی کیف پول‌های دیگه باز نمی‌شه', lead: 'Electrum کلمه‌های مخصوص خودش رو داره. شبیه BIP39 است ولی بیشتر کیف پول‌ها اون رو قبول نمی‌کنن.',
    parts: [
      ['چرا این‌طوره؟', 'Electrum از کلمه‌های مشابه استفاده می‌کنه، ولی قاعده ساختش فرق داره. به همین دلیل Trust Wallet یا Ledger می‌گن کلمه‌ها اشتباهه. کلمه‌هات سالمن.'],
      ['چی کار کنی؟', ['اگه Electrum داری، ساده‌ترین راه اینه که کلمه‌ها رو توی خود Electrum بازیابی کنی.', 'توی V4Seed «آدرس‌ها و کلیدها» رو باز کن و اینترنت رو قطع کن.', 'کلمه‌ها رو بنویس. ابزار خودش می‌گه که مال Electrum هستن و قدیمیه یا جدید.', 'شبکه Bitcoin رو نگه دار و جدول رو بساز. اولین آدرس باید با اولین آدرس Electrum یکی باشه.']],
      ['اگه کلمه اضافه گذاشتی', 'Electrum به Passphrase می‌گه Seed Extension. اون رو توی کادر Passphrase بنویس.'],
      ['چه چیزی باز نمی‌شه؟', 'کلمه‌های Electrum با 2FA به سرویس TrustedCoin هم نیاز داره و اینجا باز نمی‌شه. خود Electrum می‌تونه اون رو بدون 2FA بازیابی کنه.'],
    ], button: ['keys', 'باز کردن کلمه‌های Electrum'],
  }, {
    title: 'Electrum words do not open in other wallets', lead: 'Electrum has words of its own. They look like BIP39, but most wallets refuse them.',
    parts: [
      ['Why is that?', 'Electrum uses similar words with a different rule for making them. That is why Trust Wallet or Ledger says the words are wrong. Your words are fine.'],
      ['What to do', ['If you have Electrum, the simplest way is to restore the words in Electrum itself.', 'In V4Seed, open Addresses and keys and turn the internet off.', 'Type the words. The tool tells you that they are Electrum words, old or new.', 'Keep the Bitcoin network and make the table. The first address must equal the first address in Electrum.']],
      ['If you added custom words', 'Electrum calls a passphrase a seed extension. Type it in the passphrase field.'],
      ['What does not open', 'Electrum words with 2FA also need the TrustedCoin service and do not open here. Electrum itself can restore them without 2FA.'],
    ], button: ['keys', 'Open Electrum words'],
  }],
  'backup-parts': [{
    title: 'پشتیبان چندتکه: SLIP39 و Seed XOR', lead: 'اگه پشتیبانت چند برگه کلمه‌ست، باید تکه‌ها رو به هم وصل کنی.',
    parts: [
      ['کدوم نوعه؟', 'هر تکه SLIP39 معمولاً ۲۰ یا ۳۳ کلمه داره و از Trezor میاد. هر تکه Seed XOR یه Recovery Phrase معمولی با ۱۲، ۱۸ یا ۲۴ کلمه‌ست و Coldcard اون رو می‌سازه.'],
      ['وصل کردن تکه‌ها', ['«پشتیبان چندتکه» رو باز کن و اینترنت رو قطع کن.', 'نوع پشتیبان رو انتخاب کن و هر تکه رو توی یه خط بنویس.', '«وصل کردن» رو بزن.', 'نتیجه رو با یه آدرس کیف پولت بسنج.']],
      ['چند تکه لازمه؟', 'توی SLIP39 تعداد لازم موقع ساختن تعیین شده، مثلاً ۲ از ۳. توی Seed XOR همه تکه‌ها لازمن و اگه یکی کم باشه، ابزار نمی‌تونه خبر بده و کیف پول دیگه‌ای باز می‌شه.'],
      ['تقسیم کلمه‌های خودت', 'همین صفحه می‌تونه کلمه‌های BIP39 خودت رو هم تقسیم کنه. قبل از دور انداختن برگه قبلی، تکه‌ها رو یه بار وصل کن. تکه‌های SLIP39 که اینجا ساخته می‌شن رو هم با همین ابزار وصل کن، چون Trezor با اون‌ها کیف پول دیگه‌ای باز می‌کنه.'],
    ], button: ['shares', 'باز کردن پشتیبان چندتکه'],
  }, {
    title: 'Backup in parts: SLIP39 and Seed XOR', lead: 'If your backup is several sheets of words, the parts have to be joined.',
    parts: [
      ['Which kind is it?', 'A SLIP39 part usually has 20 or 33 words and comes from a Trezor. A Seed XOR part is an ordinary recovery phrase of 12, 18 or 24 words, made by a Coldcard.'],
      ['Joining the parts', ['Open Backup in parts and turn the internet off.', 'Choose the kind of backup and write each part on its own line.', 'Press Join.', 'Compare the result with an address of your wallet.']],
      ['How many parts are needed?', 'With SLIP39 the number was set when the backup was made, for example 2 of 3. With Seed XOR all parts are needed. If one is missing, the tool cannot notice it and another wallet opens.'],
      ['Splitting your own words', 'The same page can split your BIP39 words. Join the parts once before you throw the old sheet away. SLIP39 parts made here must also be joined here, because a Trezor would open another wallet from them.'],
    ], button: ['shares', 'Open Backup in parts'],
  }],
  cardano: [{
    title: 'آدرس Cardano (ADA) با کلمه‌های من نمی‌خونه', lead: 'کیف پول‌ها برای Cardano چند روش مختلف دارن. با یه Recovery Phrase، هر روش آدرس دیگه‌ای می‌ده.',
    parts: [
      ['آدرست کدومه؟', 'آدرس‌های امروزی با addr1 شروع می‌شن. آدرس‌های قدیمی Byron با Ae2 یا DdzFF شروع می‌شن. نوع DdzFF مال Daedalus قدیمیه و V4Seed اون رو باز نمی‌کنه.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» رو باز کن و اینترنت رو قطع کن.', 'آدرس addr1 یا Ae2 رو بچسبون و کلمه‌ها رو بنویس.', '«نمی‌دونم» رو عوض نکن. ابزار روش معمولی، Ledger و Trezor رو امتحان می‌کنه.', 'نتیجه می‌گه آدرس با کدوم روش ساخته شده.']],
      ['بعد از پیدا شدن', 'کلمه‌ها رو توی کیف پولی وارد کن که همون روش رو داره. مثلاً اگه روش Ledger بود، از خود دستگاه Ledger استفاده کن.'],
      ['چرا اولین آدرس فرق داره؟', 'کیف پول‌های Cardano برای هر دریافت، آدرس تازه‌ای نشون می‌دن. توی جدول آدرس‌ها ردیف‌های بعدی رو هم نگاه کن.'],
    ], button: ['find', 'پیدا کردن آدرس Cardano'],
  }, {
    title: 'My Cardano (ADA) address does not match my words', lead: 'Wallets have several ways to make Cardano keys. With one recovery phrase, each way gives another address.',
    parts: [
      ['Which address do you have?', "Today's addresses start with addr1. Old Byron addresses start with Ae2 or DdzFF. The DdzFF kind belongs to old Daedalus, and V4Seed cannot open it."],
      ['Finding it', ['Open Find missing funds and turn the internet off.', 'Paste the addr1 or Ae2 address and type the words.', 'Leave “I do not know”. The tool tries the usual way, Ledger and Trezor.', 'The result says which way made the address.']],
      ['After it is found', 'Enter the words in a wallet that uses the same way. If it was the Ledger way, for example, use a Ledger device.'],
      ['Why is the first address different?', 'Cardano wallets show a new address for every payment. Look at the next rows of the address table too.'],
    ], button: ['find', 'Find a Cardano address'],
  }],
  ton: [{
    title: 'کیف پول TON خالی نشون می‌ده', lead: 'توی TON آدرس فقط به کلمه‌ها وابسته نیست. نسخه کیف پول هم آدرس رو عوض می‌کنه.',
    parts: [
      ['دو دلیل رایج', 'یکی نسخه کیف پوله: V3R2، V4R2 و W5 با همون کلمه‌ها، آدرس‌های مختلف می‌دن. یکی هم نوع کلمه‌هاست: کلمه‌های ۲۴تایی خود TON با کلمه‌های BIP39 فرق داره.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» رو باز کن و اینترنت رو قطع کن.', 'آدرسی رو که موجودی داشت بچسبون و کلمه‌ها رو بنویس.', '«پیدا کردن کلید» رو بزن. ابزار هر سه نسخه و هر دو نوع کلمه رو می‌شناسه.', 'نتیجه نسخه کیف پول رو نشون می‌ده.']],
      ['بعد از پیدا شدن', 'توی Tonkeeper همون کلمه‌ها رو وارد کن و نسخه کیف پولی رو انتخاب کن که پیدا شده.'],
      ['آدرس UQ و EQ', 'یه آدرس TON می‌تونه با UQ یا EQ نوشته بشه. هر دو یه کیف پول هستن.'],
    ], button: ['find', 'پیدا کردن آدرس TON'],
  }, {
    title: 'My TON wallet looks empty', lead: 'On TON the address depends on more than the words. The version of the wallet changes it too.',
    parts: [
      ['Two common reasons', "One is the wallet version: V3R2, V4R2 and W5 give different addresses for the same words. The other is the kind of words: TON's own 24 words differ from BIP39 words."],
      ['Finding it', ['Open Find missing funds and turn the internet off.', 'Paste the address that held the funds and type the words.', 'Press Find the key. The tool knows all three versions and both kinds of words.', 'The result shows the wallet version.']],
      ['After it is found', 'Enter the same words in Tonkeeper and choose the wallet version that was found.'],
      ['UQ and EQ addresses', 'A TON address can be written with UQ or EQ at the start. Both are the same wallet.'],
    ], button: ['find', 'Find a TON address'],
  }],
  polkadot: [{
    title: 'آدرس Polkadot، Kusama یا Bittensor با کلمه‌های من نمی‌خونه', lead: 'یه حساب توی این شبکه‌ها چند شکل نوشتن داره، و کیف پول‌ها هم چند روش مختلف برای ساختن کلید دارن.',
    parts: [
      ['یه حساب، چند شکل', 'آدرسی که با 5 شروع می‌شه شکل عمومیه و Bittensor هم همین رو داره. همون حساب توی Polkadot با 1 شروع می‌شه و توی Kusama معمولاً با حرف بزرگ انگلیسی. V4Seed شکل 5 رو هم می‌شناسه.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» رو باز کن و اینترنت رو قطع کن.', 'آدرس رو بچسبون. اگه با 5 شروع می‌شه، شبکه رو خودت انتخاب کن.', 'کلمه‌ها رو بنویس و «پیدا کردن کلید» رو بزن.']],
      ['Ledger و Trust Wallet', 'این دو کلید رو به روش خودشون می‌سازن. اگه دارایی با اون‌ها ساخته شده باشه، کلمه‌ها توی Polkadot.js یا Talisman آدرس دیگه‌ای نشون می‌ده. نتیجه V4Seed می‌گه کدوم روش بوده.'],
      ['حساب‌های با نام', 'بعضی کاربران حساب جدا با //نام می‌سازن. اگه یادته، همون رو توی Path دلخواه بنویس.'],
    ], button: ['find', 'پیدا کردن آدرس Polkadot'],
  }, {
    title: 'My Polkadot, Kusama or Bittensor address does not match my words', lead: 'One account on these networks can be written in several forms, and wallets have several ways to make the key.',
    parts: [
      ['One account, several forms', 'An address that starts with 5 is the general form, which Bittensor also uses. The same account starts with 1 on Polkadot and usually with a capital letter on Kusama. V4Seed knows the 5 form too.'],
      ['Finding it', ['Open Find missing funds and turn the internet off.', 'Paste the address. If it starts with 5, choose the network yourself.', 'Type the words and press Find the key.']],
      ['Ledger and Trust Wallet', 'Both make keys in ways of their own. If one of them made the account, the same words show another address in Polkadot.js or Talisman. The result in V4Seed says which way it was.'],
      ['Accounts with a name', 'Some people make separate accounts with //name. If you remember it, type it as a custom path.'],
    ], button: ['find', 'Find a Polkadot address'],
  }],
  algorand: [{
    title: 'کلمه‌های ۲۵تایی Algorand', lead: 'کیف پول Pera و بیشتر کیف پول‌های Algorand به جای ۱۲ یا ۲۴ کلمه، ۲۵ کلمه می‌دن.',
    parts: [
      ['فرقش چیه؟', '۲۵ کلمه Algorand فقط یه حساب رو باز می‌کنه و توی کیف پول‌های BIP39 کار نمی‌کنه. کلمه آخر برای کنترل درستی بقیه‌ست.'],
      ['دیدن آدرس', ['«آدرس‌ها و کلیدها» رو باز کن و اینترنت رو قطع کن.', 'شبکه Algorand رو انتخاب کن و ۲۵ کلمه رو بنویس.', 'جدول رو بساز. فقط یه آدرس میاد و باید با آدرس کیف پولت یکی باشه.']],
      ['اگه ۱۲ یا ۲۴ کلمه داری', 'این‌ها کلمه‌های BIP39 هستن. Ledger و Trust Wallet اون رو به دو روش مختلف باز می‌کنن. با «پیدا کردن دارایی گم‌شده» و آدرست، روش درست پیدا می‌شه.'],
    ], button: ['keys', 'باز کردن کلمه‌های Algorand'],
  }, {
    title: 'The 25 words of Algorand', lead: 'Pera and most Algorand wallets give 25 words instead of 12 or 24.',
    parts: [
      ['What is different?', 'The 25 Algorand words open one account only and do not work in BIP39 wallets. The last word checks the others.'],
      ['Seeing the address', ['Open Addresses and keys and turn the internet off.', 'Choose the Algorand network and type the 25 words.', 'Make the table. It shows a single address, which must equal the one in your wallet.']],
      ['If you have 12 or 24 words', 'Those are BIP39 words. Ledger and Trust Wallet open them in two different ways. Find missing funds, with your address, finds the right one.'],
    ], button: ['keys', 'Open Algorand words'],
  }],
  monero: [{
    title: 'کلمه‌های Monero: ۲۵، ۱۶ یا ۱۳ کلمه', lead: 'Monero فهرست کلمه‌های خودش رو داره. ۲۵ کلمه مال کیف پول‌های معمولی، ۱۶ کلمه (Polyseed) مال کیف پول‌هایی مثل Feather و Cake Wallet و ۱۳ کلمه مال MyMonero است.',
    parts: [
      ['دیدن آدرس و کلید', ['«آدرس‌ها و کلیدها» رو باز کن و اینترنت رو قطع کن.', 'شبکه Monero رو انتخاب کن و کلمه‌ها رو بنویس.', 'جدول رو بساز. آدرس اصلی کیف پول میاد که با 4 شروع می‌شه.']],
      ['اگه کیف پول خالی نشون می‌ده', 'موقع بازیابی، کیف پول Monero تاریخ یا شماره بلوک شروع (Restore height) رو می‌پرسه. اگه عددی بعد از اولین دریافت بنویسی، دریافت‌های قدیمی دیده نمی‌شه. تاریخی قبل از ساختن کیف پول بده.'],
      ['چه چیزی اینجا نیست؟', 'آدرس‌های فرعی (Subaddress) که با 8 شروع می‌شن نشون داده نمی‌شن و تعمیر کلمه‌های Monero هم ممکن نیست. کلمه‌های ۱۲ یا ۲۴تایی که بعضی کیف پول‌ها برای Monero می‌دن، روش خود اون کیف پوله و اینجا باز نمی‌شه.'],
    ], button: ['keys', 'باز کردن کلمه‌های Monero'],
  }, {
    title: 'Monero words: 25, 16 or 13', lead: 'Monero has a word list of its own. 25 words belong to the usual wallets, 16 (Polyseed) to wallets such as Feather and Cake Wallet, 13 to MyMonero.',
    parts: [
      ['Seeing the address and key', ['Open Addresses and keys and turn the internet off.', 'Choose the Monero network and type the words.', 'Make the table. It shows the main address of the wallet, which starts with 4.']],
      ['If the wallet looks empty', 'When you restore, a Monero wallet asks for a date or block number to start from (restore height). With a number after your first payment, older payments do not show. Give a date before the wallet was made.'],
      ['What is not here', 'Subaddresses, which start with 8, are not shown, and Monero words cannot be repaired. The 12 or 24 words that some wallets give for Monero follow a rule of that wallet and do not open here.'],
    ], button: ['keys', 'Open Monero words'],
  }],
  lightning: [{
    title: 'کلمه‌های Aezeed توی کیف پول‌های Lightning', lead: 'بعضی کیف پول‌های Lightning که با LND کار می‌کنن ۲۴ کلمه می‌دن که شبیه BIP39 است ولی کیف پول‌های دیگه اون رو رد می‌کنن.',
    parts: [
      ['چطور بشناسم؟', 'کلمه‌ها رو توی V4Seed بنویس. اگه Aezeed باشه، زیر کلمه‌ها نوشته می‌شه.'],
      ['دیدن آدرس‌های Bitcoin', ['«آدرس‌ها و کلیدها» رو باز کن و اینترنت رو قطع کن.', 'شبکه Bitcoin رو نگه دار و ۲۴ کلمه رو بنویس.', 'اگه موقع ساختن رمزی برای کلمه‌ها گذاشتی، اون رو توی کادر Passphrase بنویس. اینجا رمز اشتباه خطا می‌ده.', 'جدول رو بساز.']],
      ['مهم: پول توی کانال‌ها', 'این کلمه‌ها فقط موجودی معمولی Bitcoin رو برمی‌گردونه. برای پول توی کانال‌های Lightning، فایل پشتیبان کانال (channel.backup) و خود LND لازمه. نرم‌افزار رو پاک نکن تا کانال‌ها بسته بشن.'],
    ], button: ['keys', 'باز کردن کلمه‌های Aezeed'],
  }, {
    title: 'Aezeed words of Lightning wallets', lead: 'Some Lightning wallets built on LND give 24 words that look like BIP39, but other wallets refuse them.',
    parts: [
      ['How do I recognize them?', 'Type the words in V4Seed. If they are Aezeed, it says so under the words.'],
      ['Seeing the Bitcoin addresses', ['Open Addresses and keys and turn the internet off.', 'Keep the Bitcoin network and type the 24 words.', 'If you set a password for the words when you made them, type it in the passphrase field. Here a wrong password gives an error.', 'Make the table.']],
      ['Important: money inside channels', 'These words bring back only ordinary Bitcoin funds. Money inside Lightning channels needs the channel backup file (channel.backup) and LND itself. Do not delete the software before the channels are closed.'],
    ], button: ['keys', 'Open Aezeed words'],
  }],
  blockchain: [{
    title: 'بلاکچین چیه و چرا نمی‌شه توش دست برد؟', lead: 'سه بلاک اول بیت‌کوین رو ببین، یه رقمش رو عوض کن و ببین چی می‌شه.', demo: true,
    parts: [
      ['پولت کجا نوشته شده؟', 'بلاکچین یه دفتر حساب مشترکه که هزاران کامپیوتر نسخه‌ش رو دارن. موجودی هر آدرس توی همین دفتر ثبته، نه توی گوشی یا کیف پولت. کیف پول فقط کلید آدرس‌هات رو نگه می‌داره.'],
      ['چرا اسمش زنجیره؟', 'تراکنش‌ها توی بلاک جمع می‌شن و هر بلاک Hash بلاک قبلی رو توی خودش داره. Hash مثل اثر انگشته: یه رقم عوض بشه، کلش عوض می‌شه.'],
      ['این به درد من چی می‌خوره؟', ['تراکنش تأیید شده برگشت نداره. قبل از فرستادن، آدرس و شبکه رو دوباره نگاه کن.', 'هر کسی می‌تونه موجودی یه آدرس رو ببینه. برای دیدنش هیچ‌وقت کلمه یا کلید لازم نیست.', 'اگه کیف پولت خالی نشون می‌ده، اول خود آدرس رو روی بلاکچین ببین.']],
    ], button: ['check', 'دیدن موجودی یه آدرس'],
  }, {
    title: 'What is a blockchain, and why can nobody alter it?', lead: 'See the first three Bitcoin blocks, change one digit and watch what happens.', demo: true,
    parts: [
      ['Where is your money written down?', 'A blockchain is a shared ledger that thousands of computers keep a copy of. The balance of every address stands in it, not in your phone or wallet. The wallet only keeps the keys to your addresses.'],
      ['Why is it called a chain?', 'Transactions are collected in blocks, and every block holds the hash of the one before. A hash is like a fingerprint: change one digit and all of it changes.'],
      ['What does that mean for me?', ['A confirmed transaction cannot be taken back. Check the address and the network before you send.', 'Anyone can see the balance of an address. That never takes words or a key.', 'If your wallet looks empty, look at the address itself on the blockchain first.']],
    ], button: ['check', 'See what an address holds'],
  }],
  compare: [{
    title: 'مقایسه V4Seed با کیف پول خودت', lead: 'قبل از اعتماد به هر ابزاری، اون رو با یه کیف پول تازه و خالی امتحان کن. حدود پنج دقیقه طول می‌کشه.',
    parts: [
      ['قدم به قدم', ['توی کیف پولت یه کیف پول تازه بساز. پولی بهش نفرست.', 'کلمه‌ها و اولین آدرس دریافت رو روی کاغذ بنویس.', 'توی V4Seed اینترنت رو قطع کن و «آدرس‌ها و کلیدها» رو باز کن.', 'کلمه‌ها رو بنویس و همون شبکه رو انتخاب کن.', 'اولین آدرس جدول رو با آدرس روی کاغذ مقایسه کن. باید همه حروف یکی باشه.', 'توی پایان «پاک کردن همه‌چیز» رو بزن و اون کیف پول آزمایشی رو دیگه به کار نبر.']],
      ['اگه یکی نبود', 'شاید اون کیف پول روش دیگه‌ای داره. آدرس رو توی «پیدا کردن دارایی گم‌شده» بنویس تا ابزار روش‌های دیگه رو هم امتحان کنه. نوع آدرس رو هم عوض کن، مثلاً توی Bitcoin از Native SegWit به Taproot.'],
      ['اگه باز هم پیدا نشد', 'توی GitHub به ما خبر بده: نام و نسخه کیف پول، شبکه و چند حرف اول آدرس. کلمه‌ها و کلید رو هیچ‌وقت نفرست، حتی مال کیف پول آزمایشی.'],
    ], button: ['keys', 'شروع مقایسه'],
  }, {
    title: 'Compare V4Seed with your own wallet', lead: 'Before you trust any tool, try it with a new and empty wallet. It takes about five minutes.',
    parts: [
      ['Step by step', ['Make a new wallet in your wallet app. Send no money to it.', 'Write its words and first receiving address on paper.', 'In V4Seed, turn the internet off and open Addresses and keys.', 'Type the words and choose the same network.', 'Compare the first address of the table with the one on paper. Every character must be the same.', 'Press Clear everything at the end, and never use that test wallet again.']],
      ['If they differ', 'That wallet may use another way. Type the address in Find missing funds, and the tool tries the other ways too. Also try another address type, such as Taproot instead of Native SegWit on Bitcoin.'],
      ['If it is still not found', 'Tell us on GitHub: the name and version of the wallet, the network, and the first few characters of the address. Never send words or keys, not even those of the test wallet.'],
    ], button: ['keys', 'Start comparing'],
  }],
  'word-order': [{
    title: 'کلمه‌ها رو دارم ولی ترتیبشون رو نمی‌دونم',
    lead: 'برای ۱۲ کلمه می‌شه ترتیب رو پیدا کرد. برای ۲۴ کلمه باید جای دست‌کم نیمی از اون‌ها رو بدونی.',
    parts: [
      ['چه چیزی لازمه؟', ['همه کلمه‌ها، با املای درست.', 'یه آدرس از همون کیف پول.', 'شماره هر کلمه‌ای که از جاش مطمئن هستی. هر کدوم زمان رو چند برابر کم می‌کنه.']],
      ['قدم‌ها', ['ابزار رو باز کن و اینترنت رو قطع کن.', '«ترتیب کلمه‌ها رو نمی‌دونم» رو انتخاب کن.', 'آدرس و کلمه‌ها رو بنویس و شماره کلمه‌هایی رو که جاشون درسته وارد کن.', '«شروع تعمیر» رو بزن. زمان تقریبی رو قبل از جست‌وجوی طولانی می‌بینی.']],
      ['چقدر طول می‌کشه؟', '۱۲ کلمه کاملاً به‌هم‌ریخته حدود یه روز یا بیشتر. اگه جای چهار کلمه رو بدونی، معمولاً کمتر از چند دقیقه.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمه‌ها»'],
  }, {
    title: 'I have the words but not their order',
    lead: 'For 12 words the order can be found. For 24 words you need to know the place of at least half of them.',
    parts: [
      ['What do you need?', ['All the words, spelled right.', 'One address of the same wallet.', 'The number of every word whose place you are sure of. Each one makes it several times faster.']],
      ['The steps', ['Open the tool and turn the internet off.', 'Choose “I do not know the order”.', 'Type the address and the words, and the numbers of the words that are in the right place.', 'Press Start the repair. You see the estimated time before a long search.']],
      ['How long does it take?', '12 words in complete disorder take about a day or more. If you know the place of four of them, it is usually a few minutes at most.'],
    ], button: ['repair', 'Open Repair the words'],
  }],
  'unknown-coin': [{
    title: 'کلمه‌ها رو دارم ولی نمی‌دونم چه ارزی روی اون‌هاست',
    lead: 'ابزار از روی کلمه‌ها، آدرس شبکه‌های معروف رو می‌سازه تا موجودی اون‌ها رو ببینی.',
    parts: [
      ['قدم‌ها', ['ابزار رو باز کن و اینترنت رو قطع کن.', 'کلمه‌ها رو بنویس و «نشون دادن آدرس‌ها» رو بزن.', 'آدرس‌ها رو کپی کن و «پاک کردن همه» رو بزن.', 'اینترنت رو وصل کن و آدرس‌های Bitcoin و Ethereum رو توی «بررسی آنلاین آدرس» بچسبون.', 'آدرس‌های دیگه رو توی سایت بررسی همون شبکه ببین.']],
      ['اگه همه خالی بود', 'شاید کلمه‌ها Passphrase دارن، دارایی روی Path یا شبکه دیگه‌ست، یا قبلاً خرج شده. اگه آدرس قدیمیت رو پیدا کنی، «پیدا کردن دارایی گم‌شده» دقیق‌تره.'],
      ['این کلمه‌ها مال کیه؟', 'کلمه‌هایی که کسی توی اینترنت برات فرستاده یا جایی منتشر شده، معمولاً دامه. برای برداشت ازت کارمزد می‌گیرن و اون رو می‌دزدن.'],
    ], button: ['assets', 'باز کردن «کلمه‌هام چه آدرس‌هایی داره؟»'],
  }, {
    title: 'I have words but do not know what they hold',
    lead: 'The tool makes the addresses of well-known networks from the words, so that you can look up their balance.',
    parts: [
      ['The steps', ['Open the tool and turn the internet off.', 'Type the words and press Show the addresses.', 'Copy the addresses and press Clear everything.', 'Go online and paste the Bitcoin and Ethereum addresses on the page Check an address online.', 'Look the others up in the explorer of their network.']],
      ['If all are empty', 'The words may have a passphrase, the funds may be on another path or network, or they were spent. If you find your old address, Find missing funds is more exact.'],
      ['Whose words are these?', 'Words that someone sent you or posted online are usually a trap. They make you pay a fee to withdraw, and steal it.'],
    ], button: ['assets', 'Open Which addresses do my words have?'],
  }],
  'damaged-key': [{
    title: 'چند حرف Private Key پاک یا ناخوانا شده',
    lead: 'بیشتر کلیدها کد کنترلی دارن و با اون می‌شه تا چهار حرف ناخوانا رو پیدا کرد.',
    parts: [
      ['قدم‌ها', ['ابزار رو باز کن و اینترنت رو قطع کن.', 'کلید رو بنویس و جای هر حرف ناخوانا ? بذار.', 'اگه آدرس کلید رو داری، اون رو هم بنویس. برای کلید ۶۴ رقمی hex لازمه.', '«تعمیر کلید» رو بزن.']],
      ['نمی‌دونم کجا اشتباهه', 'کلید رو همون‌طور که داری بنویس. ابزار یه اشتباه، یه حرف کم یا زیاد، جابه‌جایی و بعد هر دو حرف اشتباه رو امتحان می‌کنه.'],
      ['دقت کن', 'توی این کلیدها عدد 0، حرف‌های O و I بزرگ و l کوچک وجود نداره. حروف بزرگ و کوچک فرق دارن.'],
    ], button: ['fixkey', 'باز کردن «تعمیر Private Key خراب»'],
  }, {
    title: 'Some characters of my private key are unreadable',
    lead: 'Most keys carry a checksum, which can tell up to four unreadable characters.',
    parts: [
      ['The steps', ['Open the tool and turn the internet off.', 'Type the key, with ? for each unreadable character.', 'If you have its address, type that too. A key of 64 hex digits needs it.', 'Press Repair the key.']],
      ['I do not know where the mistake is', 'Type the key as you have it. The tool tries one wrong, missing, extra or swapped character, and then any two wrong ones.'],
      ['Look closely', 'These keys never contain the digit 0, the capitals O and I, or a small l. Capitals and small letters are different.'],
    ], button: ['fixkey', 'Open Repair a damaged private key'],
  }],
  'password-strength': [{
    title: 'رمز یا Passphrase من چقدر قویه؟',
    lead: 'ابزار یه تخمین تقریبی می‌ده که حدس زدن چیزی که تایپ می‌کنی چقدر طول می‌کشه. این تخمین عمداً پایینه، نه بالا.',
    parts: [
      ['این عدد یعنی چی؟', 'وقتی توی «ساخت» با تاس یا سکه ورودی می‌دی، یا یه Passphrase یا رمز BIP38 می‌نویسی، ابزار زیرش می‌نویسه حدس زدنش حدوداً چقدر طول می‌کشه. فرض می‌کنه حمله‌کننده خیلی سریع حدس می‌زنه.'],
      ['چرا تخمینیه؟', 'قدرت واقعی به این بستگی داره که حمله‌کننده چطور حدس می‌زنه و چقدر دستگاه داره. ابزار محتاطانه حساب می‌کنه و الگوهای ساده مثل 123456 یا تکرار یه حرف رو ضعیف می‌شماره. پس اگه نوشت «سال‌ها»، باز هم برای پول زیاد چیز قوی‌تری بذار.'],
      ['چه چیزی رمز رو قوی می‌کنه؟', 'طول بیشتر و نداشتن کلمه معنی‌دار، تاریخ تولد یا الگوی ساده. چند کلمه تصادفیِ بی‌ربط کنار هم از یه کلمه کوتاهِ پیچیده بهتره.'],
    ], button: ['create', 'باز کردن «ساخت کیف پول تازه»'],
  }, {
    title: 'How strong is my password or passphrase?',
    lead: 'The tool gives a rough estimate of how long guessing what you type would take. The estimate is low on purpose, not high.',
    parts: [
      ['What does the number mean?', 'When you feed dice or coins under Create, or type a passphrase or a BIP38 password, the tool shows under it about how long guessing would take. It assumes an attacker who guesses very fast.'],
      ['Why is it only an estimate?', 'Real strength depends on how the attacker guesses and how much hardware they have. The tool counts cautiously and treats simple patterns such as 123456 or a repeated letter as weak. So even when it says “years”, use something stronger for large sums.'],
      ['What makes a password strong?', 'More length, and no real word, birth date or simple pattern. A few unrelated random words beat one short complicated word.'],
    ], button: ['create', 'Open Make a new wallet'],
  }],
  // Sources, read on 26 December 2026: blog.coinkite.com/coldcard-mk3-seed-generation-warning, coldcard.com/security/status, trustwallet.com/wasm-disclosure,
  // milksad.info (research update 5, bx summary), illbloom.org (identifying wallets), and for Ledger the news of 11 December 2026.
  'weak-words': [{
    title: 'کلمه‌هام رو کیف پولی ساخته که امن نبوده',
    lead: 'بعضی کیف پول‌ها کلمه‌هایی ساختن که می‌شه حدسشون زد. ببین کیف پول تو هم جزوشونه یا نه.',
    parts: [
      ['مشکل چیه؟', 'کلمه‌ها باید کاملاً تصادفی باشن. توی این کیف پول‌ها یه خطای برنامه باعث شده تعداد حالت‌ها خیلی کمتر از حد لازم باشه، و دزدها با همین راه پول برداشتن. کلمه‌ها ظاهرشون هیچ مشکلی نداره.'],
      ['کدوم کیف پول‌ها؟', ['Coldcard: کلمه‌هایی که روی Mk2 یا Mk3 با نسخه 4.0.1 تا 4.1.9، روی Mk4 یا Mk5 قبل از 5.6.0، یا روی Q قبل از 1.5.0Q ساخته شدن. توی نسخه‌های Edge، قبل از 6.6.0X و 6.6.0QX.', 'افزونه مرورگر Trust Wallet: کیف پول‌های تازه‌ای که از ۱۴ تا ۲۳ نوامبر ۲۰۲۲ با نسخه 0.0.172 تا 0.0.182 ساخته شدن.', 'Trust Wallet روی آیفون: بعضی نسخه‌های سال ۲۰۱۸.', 'Bexo قبل از 20.1.0، NanChat قبل از 1.3.0، Bitcoin Libre قبل از نسخه 4، و همه نسخه‌های RRWallet و Milo.', 'دستور bx seed توی Libbitcoin Explorer نسخه 3.']],
      ['چی کار کنی؟', ['یه کیف پول تازه با کلمه‌های تازه بساز، با دستگاه یا برنامه‌ای که به‌روزه.', 'کلمه‌های تازه رو روی کاغذ بنویس و یه بار با همون کاغذ بازیابی کن.', 'اول یه مبلغ کم بفرست، بعد همه دارایی رو.', 'دیگه از کلمه‌های قبلی استفاده نکن. به‌روز کردن برنامه یا بردن همون کلمه‌ها به کیف پول دیگه مشکل رو حل نمی‌کنه.']],
      ['ابزار می‌تونه کلمه‌هام رو امتحان کنه؟', 'نه. از روی خود کلمه‌ها معلوم نمی‌شه چطور ساخته شدن. فقط اسم کیف پول، نسخه و تاریخ ساختن کمکت می‌کنه. این فهرست هم کامل نیست؛ آخرین بار ۲۶ دسامبر ۲۰۲۶ به‌روز شده. اگه مطمئن نیستی، کیف پول تازه بساز.'],
      ['اگه تاس یا Passphrase گذاشته بودی', 'سازنده Coldcard می‌گه اگه خودت دست‌کم ۵۰ بار تاس ریختی و کسی عددها رو ندیده، این خطا به‌تنهایی کلمه‌هات رو به خطر نمی‌اندازه. Passphrase قوی هم کمک می‌کنه، ولی باز بهتره دارایی رو منتقل کنی.'],
      ['Ledger هم مشکل داشت؟', 'اون یه خطای دیگه‌ست و کلمه‌ها رو خراب نمی‌کنه. Ledger دسامبر ۲۰۲۶ گفت آدرس‌هایی که با نسخه‌های قدیمی چند برنامه، مثل Kaspa یا Taproot بیت‌کوین قبل از 2.6.0، زیاد امضا کردن در خطرن. دستگاه و برنامه‌ها رو به‌روز کن و دستور تازه رو توی سایت رسمی Ledger بخون.'],
    ], button: ['create', 'باز کردن «ساخت کیف پول تازه»'],
  }, {
    title: 'My words come from a wallet that was not safe',
    lead: 'Some wallets made words that can be guessed. See whether yours is one of them.',
    parts: [
      ['What is the problem?', 'Recovery words must be fully random. In these wallets a mistake in the program left far fewer possibilities than there should be, and thieves have used that to take money. The words themselves look quite normal.'],
      ['Which wallets?', ['Coldcard: words made on Mk2 or Mk3 with version 4.0.1 to 4.1.9, on Mk4 or Mk5 before 5.6.0, or on Q before 1.5.0Q. With Edge versions, before 6.6.0X and 6.6.0QX.', 'Trust Wallet browser extension: new wallets made from 14 to 23 November 2022 with version 0.0.172 to 0.0.182.', 'Trust Wallet on iPhone: some versions of 2018.', 'Bexo before 20.1.0, NanChat before 1.3.0, Bitcoin Libre before version 4, and every version of RRWallet and Milo.', 'The command bx seed of Libbitcoin Explorer 3.']],
      ['What should you do?', ['Make a new wallet with new words, on a device or app that is up to date.', 'Write the new words on paper and restore once from that paper.', 'Send a small amount first, then everything.', 'Never use the old words again. Updating the app, or taking the same words to another wallet, does not solve it.']],
      ['Can the tool test my words?', 'No. The words do not show how they were made. Only the name of the wallet, its version and the date can tell you. This list is not complete either; it was last updated on 26 December 2026. If you are not sure, make a new wallet.'],
      ['If you used dice or a passphrase', 'The maker of Coldcard says that with at least 50 dice rolls of your own, which nobody saw, this fault alone does not put your words at risk. A strong passphrase helps too, but moving the funds is still better.'],
      ['Did Ledger have a problem too?', 'That is another fault and does not spoil the words. In December 2026 Ledger said that addresses which signed many times with old versions of some apps, such as Kaspa, or Bitcoin Taproot before 2.6.0, are at risk. Update the device and its apps, and read the latest advice on Ledger\'s official site.'],
    ], button: ['create', 'Open Make a new wallet'],
  }],
}, ar.HELP, pt.HELP, es.HELP, tr.HELP, ru.HELP);

// The help pages in groups, in the order they are listed: [name, pages].
export const HELP_GROUPS = [
  [['کلمه‌ها و رمز', 'Words and passwords', ar.HELP_WORDS.groups[0], pt.HELP_WORDS.groups[0], es.HELP_WORDS.groups[0], tr.HELP_WORDS.groups[0], ru.HELP_WORDS.groups[0]], ['missing-word', 'word-order', 'passphrase', 'password-strength', 'weak-words', 'backup-parts', 'electrum']],
  [['موجودی، کلید و فایل', 'Balance, keys and files', ar.HELP_WORDS.groups[1], pt.HELP_WORDS.groups[1], es.HELP_WORDS.groups[1], tr.HELP_WORDS.groups[1], ru.HELP_WORDS.groups[1]], ['zero-balance', 'unknown-coin', 'keystore', 'damaged-key', 'blockchain', 'compare', 'scams']],
  [['یه ارز خاص', 'One particular coin', ar.HELP_WORDS.groups[2], pt.HELP_WORDS.groups[2], es.HELP_WORDS.groups[2], tr.HELP_WORDS.groups[2], ru.HELP_WORDS.groups[2]], ['bep2', 'cardano', 'ton', 'polkadot', 'algorand', 'monero', 'lightning']],
];
export const HELP_ALL = ['همه راهنماها', 'All help pages', ar.HELP_WORDS.all, pt.HELP_WORDS.all, es.HELP_WORDS.all, tr.HELP_WORDS.all, ru.HELP_WORDS.all];
export const HELP_ASK = ['جوابت رو پیدا نکردی؟ توی تلگرام بپرس. هیچ‌وقت کلمه‌ها یا کلیدت رو نفرست.', 'No answer here? Ask on Telegram. Never send your words or keys.', ar.HELP_WORDS.ask, pt.HELP_WORDS.ask, es.HELP_WORDS.ask, tr.HELP_WORDS.ask, ru.HELP_WORDS.ask];
