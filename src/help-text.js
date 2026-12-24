// The help pages of the website, one per problem: [Persian, English], each { title, lead, parts: [[heading, paragraph or steps]], button: [task or page, text] }.
export const HELP_TITLE = ['راهنمای حل مشکل', 'Help by problem'];
export const HELP_LEAD = ['مشکلتان را پیدا کنید و قدم‌به‌قدم جلو بروید.', 'Find your problem and follow the steps.'];
export const HELP_MORE = ['راهنماهای دیگر', 'More help'];
export const HELP = {
  'zero-balance': [{
    title: 'کلماتم درست است ولی موجودی صفر است',
    lead: 'بیشتر وقت‌ها دارایی سر جایش است و کیف پول تازه آدرس دیگری را نشان می‌دهد.',
    parts: [
      ['چرا این‌طور می‌شود؟', 'از یک Recovery Phrase آدرس‌های زیادی ساخته می‌شود. هر کیف پول با یک نشانی به نام Derivation Path یکی از آن‌ها را انتخاب می‌کند. اگر کیف پول تازه Path دیگری داشته باشد، همان کلمات آدرسی خالی را نشان می‌دهند.'],
      ['اول این‌ها را ببینید', ['آدرس قدیمی خودتان را پیدا کنید: در رسید صرافی، تاریخچه تراکنش یا عکس‌های قدیمی.', 'موجودی آن آدرس را در صفحه «بررسی آنلاین آدرس» یا سایت بررسی همان شبکه ببینید.', 'اگر موجودی آنجاست، شاید فقط شبکه یا توکن در کیف پولتان روشن نیست.', 'اگر پول از آن آدرس بیرون رفته است، Path کمکی نمی‌کند. کلمات شما شاید لو رفته باشد؛ دیگر از آن‌ها استفاده نکنید.']],
      ['پیدا کردن Path درست', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'آدرسی را که موجودی دارد بچسبانید و کلمات را بنویسید.', 'گزینه «نمی‌دانم» را نگه دارید و «پیدا کردن کلید» را بزنید.', 'اگر آدرس مال این کلمات باشد، Path و Private Key آن را می‌بینید و می‌توانید در کیف پولتان وارد کنید.']],
      ['اگر پیدا نشد', 'جست‌وجوی عمیق را امتحان کنید. اگر روی کیف پول Passphrase (کلمه ۱۳ یا ۲۵) گذاشته بودید، آن را هم وارد کنید. ممکن هم هست این کلمات مال کیف پول دیگری باشند.'],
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
    title: 'یک تا سه کلمه از Recovery Phrase را گم کرده‌ام',
    lead: 'اگر بقیه کلمات و یک آدرس از همان کیف پول را دارید، معمولاً می‌شود آن را پیدا کرد.',
    parts: [
      ['چه چیزی لازم است؟', ['بقیه کلمات، به ترتیب درست.', 'یک آدرس از همان کیف پول. بدون آن، جواب درست از هزاران جواب ممکن جدا نمی‌شود.', 'برای سه کلمه، باید بدانید جای هر کدام کجاست.']],
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'آدرس را بچسبانید. اگر چند شبکه نشان داد، شبکه درست را انتخاب کنید.', 'کلمات را بنویسید و جای هر کلمه گم‌شده ? بگذارید. اگر اولش را می‌دانید، مثل ab? بنویسید.', '«شروع تعمیر» را بزنید و صفحه را باز نگه دارید.']],
      ['چقدر طول می‌کشد؟', 'یک کلمه چند دقیقه. دو کلمه با جای معلوم از چند دقیقه تا چند ساعت. دو کلمه با جای نامعلوم چند ساعت تا چند روز، و سه کلمه از یک روز تا چند هفته. ۲۴ کلمه سریع‌تر از ۱۲ کلمه است، چون حالت‌های درست کمتری دارد. ابزار پیش از شروع، زمان را روی دستگاه خودتان حساب می‌کند.'],
      ['چهار کلمه یا بیشتر', 'این ابزار آن را حساب نمی‌کند، چون سال‌ها طول می‌کشد. اول کاغذ، عکس‌ها و پشتیبان‌های قدیمی را بگردید.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمات»'],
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
    title: 'Passphrase کیف پولم را فراموش کرده‌ام',
    lead: 'Passphrase غلط خطا نمی‌دهد و فقط یک کیف پول خالی نشان می‌دهد. با حدس‌های خودتان می‌شود آن را پیدا کرد.',
    parts: [
      ['Passphrase چیست؟', 'یک رمز اختیاری که کنار ۱۲ یا ۲۴ کلمه گذاشته می‌شود. با پین گوشی یا رمز ورود به کیف پول فرق دارد. اگر چنین چیزی نساخته‌اید، مشکل شما احتمالاً Derivation Path است.'],
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'در «تعمیر کلمات» گزینه «Passphrase یادم نیست» را انتخاب کنید و یک آدرس و همه کلمات را وارد کنید.', 'حدس‌ها را بنویسید، هر کدام در یک خط. اگر فقط تکه‌هایی مثل اسم و سال یادتان است، همان‌ها را بنویسید و گزینه ترکیب را روشن کنید.', '«شروع تعمیر» را بزنید.']],
      ['چند نکته', 'همه شکل‌های رمزهای همیشگی‌تان را بنویسید: با حرف بزرگ اول، با سال، با فاصله آخر و با صفحه‌کلید فارسی. ابزار رمزهای تصادفی را حدس نمی‌زند.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمات»'],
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
    title: 'فایل Keystore یا دیتای MetaMask دارم و کلمات ندارم',
    lead: 'فایل JSON کیف پول‌های Ethereum، یا دیتای ذخیره‌شدهٔ MetaMask، با رمز خودش باز می‌شود و عبارت یا Private Key را می‌دهد.',
    parts: [
      ['این فایل چیست؟', 'فایلی که نامش معمولاً با UTC شروع می‌شود و داخلش کلمه crypto و ciphertext هست. کیف پول‌هایی مثل Geth و MyEtherWallet آن را می‌ساختند.'],
      ['دیتای MetaMask', 'MetaMask عبارت و کلیدها را قفل‌شده با رمز شما در حافظهٔ مرورگر نگه می‌دارد. اگر رمز MetaMask را دارید ولی به خودِ افزونه دسترسی ندارید، می‌توانید آن دیتا (مثلاً یک فایل .log از پوشهٔ ذخیره‌سازی مرورگر، یا متنی که با iv و data شروع می‌شود) را اینجا بدهید تا عبارت و کلیدهای داخلش باز شود.'],
      ['قدم‌ها', ['از فایل یک کپی نگه دارید.', 'ابزار را باز کنید و اینترنت را قطع کنید.', 'فایل را انتخاب کنید و رمز زمان ساختن آن را بنویسید.', 'Private Key را در کیف پول خودتان وارد کنید و دارایی را به یک کیف پول تازه بفرستید.']],
      ['اگر رمز را نمی‌دانید', 'در «رمز را دقیق یادم نیست» چند حدس یا تکه‌های رمز را بنویسید تا ابزار امتحانشان کند. این قفل عمداً کند است و برای تعداد کمی حدس جواب می‌دهد. فایل را به کسی که قول باز کردنش را می‌دهد نفرستید.'],
    ], button: ['keystore', 'باز کردن «فایل Keystore»'],
  }, {
    title: 'I have a Keystore file or MetaMask data and no words',
    lead: 'The JSON file of an Ethereum wallet, or the stored data of MetaMask, opens with its own password and gives the phrase or private key.',
    parts: [
      ['What is this file?', 'A file whose name usually starts with UTC, with the words crypto and ciphertext inside. Wallets such as Geth and MyEtherWallet made it.'],
      ['MetaMask data', 'MetaMask keeps your phrase and keys locked with your password in the browser storage. If you have the MetaMask password but not the extension itself, you can give that data here (for example a .log file from the browser storage folder, or text that starts with iv and data) to open the phrase and keys inside.'],
      ['The steps', ['Keep a copy of the file.', 'Open the tool and turn the internet off.', 'Choose the file and type the password from the time it was made.', 'Import the private key in your own wallet and move the funds to a new wallet.']],
      ['If you do not know the password', 'Type some guesses, or pieces of the password, under “I am not sure of the password” and the tool tries them. This lock is slow on purpose, so it works for a small number of guesses. Do not send the file to anyone who promises to open it.'],
    ], button: ['keystore', 'Open the Keystore task'],
  }],
  'bep2': [{
    title: 'توکن BEP2 یا BNB قدیمی من کجاست؟',
    lead: 'شبکه BNB Beacon Chain بسته شده است، ولی برای بیشتر توکن‌ها راه انتقال به BSC هنوز هست.',
    parts: [
      ['این مشکل مال کیست؟', 'کسی که آدرسش با bnb1 شروع می‌شود و توکنش را پیش از بسته شدن شبکه منتقل نکرده است.'],
      ['قدم‌ها', ['صفحه آنلاین BEP2 را باز کنید و آدرس bnb1 را بنویسید تا توکن‌ها را ببینید.', 'یک آدرس مقصد در کیف پول خودتان انتخاب کنید، نه آدرس صرافی.', 'امضا را با افزونه Trust Wallet یا با ابزار بدون اینترنت بسازید.', 'به صفحه آنلاین برگردید و تراکنش را با کیف پولتان بفرستید.']],
      ['قبل از شروع بدانید', 'توکن ۷ روز قفل می‌ماند. توکنی که نسخه BEP20 نداشته برنمی‌گردد. هنوز یک انتقال واقعی کامل با V4Seed انجام نشده است، پس اول با یک توکن کم‌ارزش امتحان کنید.'],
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
    title: 'کسی قول داده دارایی‌ام را برگرداند',
    lead: 'کسی که کلمات شما را می‌خواهد یا پیش‌پرداخت می‌گیرد، تقریباً همیشه کلاهبردار است.',
    parts: [
      ['نشانه‌ها', ['خودش اول به شما پیام داده است.', 'کلمات، Private Key، فایل Keystore یا عکس صفحه را می‌خواهد.', 'می‌خواهد برنامه‌ای نصب کنید یا صفحه‌تان را ببیند.', 'اول پول می‌خواهد، مثلاً برای «مالیات» یا «باز کردن قفل».', 'می‌گوید تراکنش انجام‌شده را برمی‌گرداند. تراکنش بلاکچین برگشت ندارد.']],
      ['اگر کلمات را به کسی داده‌اید', ['همین حالا با یک دستگاه مطمئن، یک کیف پول تازه با کلمات تازه بسازید.', 'هر چه مانده است را به آن بفرستید.', 'دیگر از کلمات قبلی استفاده نکنید.', 'اگر پول به صرافی رفته است، به پشتیبانی رسمی همان صرافی و پلیس خبر دهید.']],
      ['درباره V4Seed', 'ما هیچ‌وقت به شما پیام نمی‌دهیم تا کلمات یا پول بخواهیم. ابزار رایگان است و هر کس به نام ما پول بخواهد دروغ می‌گوید.'],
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
    title: 'کلمات Electrum در کیف پول‌های دیگر باز نمی‌شود', lead: 'Electrum کلمات مخصوص خودش را دارد. شبیه BIP39 است ولی بیشتر کیف پول‌ها آن را قبول نمی‌کنند.',
    parts: [
      ['چرا این‌طور است؟', 'Electrum از کلمه‌های مشابه استفاده می‌کند، ولی قاعده ساختش فرق دارد. به همین دلیل Trust Wallet یا Ledger می‌گویند کلمات اشتباه است. کلمات شما سالم‌اند.'],
      ['چه کار کنید؟', ['اگر Electrum دارید، ساده‌ترین راه این است که کلمات را در خود Electrum بازیابی کنید.', 'در V4Seed «آدرس‌ها و کلیدها» را باز کنید و اینترنت را قطع کنید.', 'کلمات را بنویسید. ابزار خودش می‌گوید که کلمات Electrum است و قدیمی است یا جدید.', 'شبکه Bitcoin را نگه دارید و جدول را بسازید. اولین آدرس باید با اولین آدرس Electrum یکی باشد.']],
      ['اگر کلمه اضافه گذاشته‌اید', 'Electrum به Passphrase می‌گوید Seed Extension. آن را در خانه Passphrase بنویسید.'],
      ['چه چیزی باز نمی‌شود؟', 'کلمات Electrum با 2FA به سرویس TrustedCoin هم نیاز دارد و اینجا باز نمی‌شود. خود Electrum می‌تواند آن را بدون 2FA بازیابی کند.'],
    ], button: ['keys', 'باز کردن کلمات Electrum'],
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
    title: 'پشتیبان چندتکه: SLIP39 و Seed XOR', lead: 'اگر پشتیبان شما چند برگه کلمه است، باید تکه‌ها را به هم وصل کنید.',
    parts: [
      ['کدام نوع است؟', 'هر تکه SLIP39 معمولاً ۲۰ یا ۳۳ کلمه دارد و از Trezor می‌آید. هر تکه Seed XOR یک Recovery Phrase معمولی با ۱۲، ۱۸ یا ۲۴ کلمه است و Coldcard آن را می‌سازد.'],
      ['وصل کردن تکه‌ها', ['«پشتیبان چندتکه» را باز کنید و اینترنت را قطع کنید.', 'نوع پشتیبان را انتخاب کنید و هر تکه را در یک خط بنویسید.', '«وصل کردن» را بزنید.', 'نتیجه را با یک آدرس کیف پولتان بسنجید.']],
      ['چند تکه لازم است؟', 'در SLIP39 تعداد لازم موقع ساختن تعیین شده است، مثلاً ۲ از ۳. در Seed XOR همه تکه‌ها لازم‌اند و اگر یکی کم باشد، ابزار نمی‌تواند خبر بدهد و کیف پول دیگری باز می‌شود.'],
      ['تقسیم کلمات خودتان', 'همین صفحه می‌تواند کلمات BIP39 شما را هم تقسیم کند. قبل از دور انداختن برگه قبلی، تکه‌ها را یک بار وصل کنید. تکه‌های SLIP39 که اینجا ساخته می‌شوند را هم با همین ابزار وصل کنید، چون Trezor با آن‌ها کیف پول دیگری باز می‌کند.'],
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
    title: 'آدرس Cardano (ADA) با کلمات من نمی‌خواند', lead: 'کیف پول‌ها برای Cardano چند روش مختلف دارند. با یک Recovery Phrase، هر روش آدرس دیگری می‌دهد.',
    parts: [
      ['آدرس شما کدام است؟', 'آدرس‌های امروزی با addr1 شروع می‌شوند. آدرس‌های قدیمی Byron با Ae2 یا DdzFF شروع می‌شوند. نوع DdzFF مال Daedalus قدیمی است و V4Seed آن را باز نمی‌کند.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» را باز کنید و اینترنت را قطع کنید.', 'آدرس addr1 یا Ae2 را بچسبانید و کلمات را بنویسید.', '«نمی‌دانم» را عوض نکنید. ابزار روش معمولی، Ledger و Trezor را امتحان می‌کند.', 'نتیجه می‌گوید آدرس با کدام روش ساخته شده است.']],
      ['بعد از پیدا شدن', 'کلمات را در کیف پولی وارد کنید که همان روش را دارد. مثلاً اگر روش Ledger بود، از خود دستگاه Ledger استفاده کنید.'],
      ['چرا اولین آدرس فرق دارد؟', 'کیف پول‌های Cardano برای هر دریافت، آدرس تازه‌ای نشان می‌دهند. در جدول آدرس‌ها ردیف‌های بعدی را هم نگاه کنید.'],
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
    title: 'کیف پول TON خالی نشان می‌دهد', lead: 'در TON آدرس فقط به کلمات وابسته نیست. نسخه کیف پول هم آدرس را عوض می‌کند.',
    parts: [
      ['دو دلیل رایج', 'یکی نسخه کیف پول است: V3R2، V4R2 و W5 با همان کلمات، آدرس‌های مختلف می‌دهند. دیگری نوع کلمات است: کلمات ۲۴تایی خود TON با کلمات BIP39 فرق دارد.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» را باز کنید و اینترنت را قطع کنید.', 'آدرسی را که موجودی داشت بچسبانید و کلمات را بنویسید.', '«پیدا کردن کلید» را بزنید. ابزار هر سه نسخه و هر دو نوع کلمه را می‌شناسد.', 'نتیجه نسخه کیف پول را نشان می‌دهد.']],
      ['بعد از پیدا شدن', 'در Tonkeeper همان کلمات را وارد کنید و نسخه کیف پولی را انتخاب کنید که پیدا شده است.'],
      ['آدرس UQ و EQ', 'یک آدرس TON می‌تواند با UQ یا EQ نوشته شود. هر دو یک کیف پول هستند.'],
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
    title: 'آدرس Polkadot، Kusama یا Bittensor با کلمات من نمی‌خواند', lead: 'یک حساب در این شبکه‌ها چند شکل نوشتن دارد، و کیف پول‌ها هم چند روش مختلف برای ساختن کلید دارند.',
    parts: [
      ['یک حساب، چند شکل', 'آدرسی که با 5 شروع می‌شود شکل عمومی است و Bittensor هم همین را دارد. همان حساب در Polkadot با 1 شروع می‌شود و در Kusama معمولاً با حرف بزرگ انگلیسی. V4Seed شکل 5 را هم می‌شناسد.'],
      ['پیدا کردن', ['«پیدا کردن دارایی گم‌شده» را باز کنید و اینترنت را قطع کنید.', 'آدرس را بچسبانید. اگر با 5 شروع می‌شود، شبکه را خودتان انتخاب کنید.', 'کلمات را بنویسید و «پیدا کردن کلید» را بزنید.']],
      ['Ledger و Trust Wallet', 'این دو کلید را به روش خودشان می‌سازند. اگر دارایی با آن‌ها ساخته شده باشد، کلمات در Polkadot.js یا Talisman آدرس دیگری نشان می‌دهد. نتیجه V4Seed می‌گوید کدام روش بوده است.'],
      ['حساب‌های با نام', 'بعضی کاربران حساب جدا با //نام می‌سازند. اگر یادتان است، همان را در Path دلخواه بنویسید.'],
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
    title: 'کلمات ۲۵تایی Algorand', lead: 'کیف پول Pera و بیشتر کیف پول‌های Algorand به جای ۱۲ یا ۲۴ کلمه، ۲۵ کلمه می‌دهند.',
    parts: [
      ['فرقش چیست؟', '۲۵ کلمه Algorand فقط یک حساب را باز می‌کند و در کیف پول‌های BIP39 کار نمی‌کند. کلمه آخر برای کنترل درستی بقیه است.'],
      ['دیدن آدرس', ['«آدرس‌ها و کلیدها» را باز کنید و اینترنت را قطع کنید.', 'شبکه Algorand را انتخاب کنید و ۲۵ کلمه را بنویسید.', 'جدول را بسازید. فقط یک آدرس می‌آید و باید با آدرس کیف پولتان یکی باشد.']],
      ['اگر ۱۲ یا ۲۴ کلمه دارید', 'این کلمات BIP39 است. Ledger و Trust Wallet آن را به دو روش مختلف باز می‌کنند. با «پیدا کردن دارایی گم‌شده» و آدرستان، روش درست پیدا می‌شود.'],
    ], button: ['keys', 'باز کردن کلمات Algorand'],
  }, {
    title: 'The 25 words of Algorand', lead: 'Pera and most Algorand wallets give 25 words instead of 12 or 24.',
    parts: [
      ['What is different?', 'The 25 Algorand words open one account only and do not work in BIP39 wallets. The last word checks the others.'],
      ['Seeing the address', ['Open Addresses and keys and turn the internet off.', 'Choose the Algorand network and type the 25 words.', 'Make the table. It shows a single address, which must equal the one in your wallet.']],
      ['If you have 12 or 24 words', 'Those are BIP39 words. Ledger and Trust Wallet open them in two different ways. Find missing funds, with your address, finds the right one.'],
    ], button: ['keys', 'Open Algorand words'],
  }],
  monero: [{
    title: 'کلمات Monero: ۲۵ یا ۱۳ کلمه', lead: 'Monero فهرست کلمات خودش را دارد. ۲۵ کلمه مال کیف پول‌های معمولی و ۱۳ کلمه مال MyMonero است.',
    parts: [
      ['دیدن آدرس و کلید', ['«آدرس‌ها و کلیدها» را باز کنید و اینترنت را قطع کنید.', 'شبکه Monero را انتخاب کنید و کلمات را بنویسید.', 'جدول را بسازید. آدرس اصلی کیف پول می‌آید که با 4 شروع می‌شود.']],
      ['اگر کیف پول خالی نشان می‌دهد', 'موقع بازیابی، کیف پول Monero تاریخ یا شماره بلوک شروع (Restore height) را می‌پرسد. اگر عددی بعد از اولین دریافت بنویسید، دریافت‌های قدیمی دیده نمی‌شود. تاریخی قبل از ساختن کیف پول بدهید.'],
      ['چه چیزی اینجا نیست؟', 'آدرس‌های فرعی (Subaddress) که با 8 شروع می‌شوند نشان داده نمی‌شوند و تعمیر کلمات Monero هم ممکن نیست. کلمات ۱۲ یا ۲۴تایی که بعضی کیف پول‌ها برای Monero می‌دهند، روش خود آن کیف پول است و اینجا باز نمی‌شود.'],
    ], button: ['keys', 'باز کردن کلمات Monero'],
  }, {
    title: 'Monero words: 25 or 13', lead: 'Monero has a word list of its own. 25 words belong to the usual wallets, 13 to MyMonero.',
    parts: [
      ['Seeing the address and key', ['Open Addresses and keys and turn the internet off.', 'Choose the Monero network and type the words.', 'Make the table. It shows the main address of the wallet, which starts with 4.']],
      ['If the wallet looks empty', 'When you restore, a Monero wallet asks for a date or block number to start from (restore height). With a number after your first payment, older payments do not show. Give a date before the wallet was made.'],
      ['What is not here', 'Subaddresses, which start with 8, are not shown, and Monero words cannot be repaired. The 12 or 24 words that some wallets give for Monero follow a rule of that wallet and do not open here.'],
    ], button: ['keys', 'Open Monero words'],
  }],
  lightning: [{
    title: 'کلمات Aezeed در کیف پول‌های Lightning', lead: 'بعضی کیف پول‌های Lightning که با LND کار می‌کنند ۲۴ کلمه می‌دهند که شبیه BIP39 است ولی کیف پول‌های دیگر آن را رد می‌کنند.',
    parts: [
      ['چطور بشناسم؟', 'کلمات را در V4Seed بنویسید. اگر Aezeed باشد، زیر کلمات نوشته می‌شود.'],
      ['دیدن آدرس‌های Bitcoin', ['«آدرس‌ها و کلیدها» را باز کنید و اینترنت را قطع کنید.', 'شبکه Bitcoin را نگه دارید و ۲۴ کلمه را بنویسید.', 'اگر موقع ساختن رمزی برای کلمات گذاشته‌اید، آن را در خانه Passphrase بنویسید. اینجا رمز اشتباه خطا می‌دهد.', 'جدول را بسازید.']],
      ['مهم: پول داخل کانال‌ها', 'این کلمات فقط موجودی معمولی Bitcoin را برمی‌گرداند. برای پول داخل کانال‌های Lightning، فایل پشتیبان کانال (channel.backup) و خود LND لازم است. نرم‌افزار را پاک نکنید تا کانال‌ها بسته شوند.'],
    ], button: ['keys', 'باز کردن کلمات Aezeed'],
  }, {
    title: 'Aezeed words of Lightning wallets', lead: 'Some Lightning wallets built on LND give 24 words that look like BIP39, but other wallets refuse them.',
    parts: [
      ['How do I recognize them?', 'Type the words in V4Seed. If they are Aezeed, it says so under the words.'],
      ['Seeing the Bitcoin addresses', ['Open Addresses and keys and turn the internet off.', 'Keep the Bitcoin network and type the 24 words.', 'If you set a password for the words when you made them, type it in the passphrase field. Here a wrong password gives an error.', 'Make the table.']],
      ['Important: money inside channels', 'These words bring back only ordinary Bitcoin funds. Money inside Lightning channels needs the channel backup file (channel.backup) and LND itself. Do not delete the software before the channels are closed.'],
    ], button: ['keys', 'Open Aezeed words'],
  }],
  compare: [{
    title: 'مقایسه V4Seed با کیف پول خودتان', lead: 'قبل از اعتماد به هر ابزاری، آن را با یک کیف پول تازه و خالی امتحان کنید. حدود پنج دقیقه طول می‌کشد.',
    parts: [
      ['قدم به قدم', ['در کیف پولتان یک کیف پول تازه بسازید. پولی به آن نفرستید.', 'کلمات و اولین آدرس دریافت را روی کاغذ بنویسید.', 'در V4Seed اینترنت را قطع کنید و «آدرس‌ها و کلیدها» را باز کنید.', 'کلمات را بنویسید و همان شبکه را انتخاب کنید.', 'اولین آدرس جدول را با آدرس روی کاغذ مقایسه کنید. باید همه حروف یکی باشد.', 'در پایان «پاک کردن همه‌چیز» را بزنید و آن کیف پول آزمایشی را دیگر به کار نبرید.']],
      ['اگر یکی نبود', 'شاید آن کیف پول روش دیگری دارد. آدرس را در «پیدا کردن دارایی گم‌شده» بنویسید تا ابزار روش‌های دیگر را هم امتحان کند. نوع آدرس را هم عوض کنید، مثلاً در Bitcoin از Native SegWit به Taproot.'],
      ['اگر باز هم پیدا نشد', 'در GitHub به ما خبر دهید: نام و نسخه کیف پول، شبکه و چند حرف اول آدرس. کلمات و کلید را هیچ‌وقت نفرستید، حتی مال کیف پول آزمایشی.'],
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
    title: 'کلمات را دارم ولی ترتیبشان را نمی‌دانم',
    lead: 'برای ۱۲ کلمه می‌شود ترتیب را پیدا کرد. برای ۲۴ کلمه باید جای دست‌کم نیمی از آن‌ها را بدانید.',
    parts: [
      ['چه چیزی لازم است؟', ['همه کلمات، با املای درست.', 'یک آدرس از همان کیف پول.', 'شماره هر کلمه‌ای که از جایش مطمئن هستید. هر کدام زمان را چند برابر کم می‌کند.']],
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', '«ترتیب کلمات را نمی‌دانم» را انتخاب کنید.', 'آدرس و کلمات را بنویسید و شماره کلماتی را که جایشان درست است وارد کنید.', '«شروع تعمیر» را بزنید. زمان تقریبی را پیش از جست‌وجوی طولانی می‌بینید.']],
      ['چقدر طول می‌کشد؟', '۱۲ کلمه کاملاً به‌هم‌ریخته حدود یک روز یا بیشتر. اگر جای چهار کلمه را بدانید، معمولاً کمتر از چند دقیقه.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمات»'],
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
    title: 'کلمات را دارم ولی نمی‌دانم چه ارزی روی آن‌هاست',
    lead: 'ابزار از روی کلمات، آدرس شبکه‌های معروف را می‌سازد تا موجودی آن‌ها را ببینید.',
    parts: [
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'کلمات را بنویسید و «نشان دادن آدرس‌ها» را بزنید.', 'آدرس‌ها را کپی کنید و «پاک کردن همه» را بزنید.', 'اینترنت را وصل کنید و آدرس‌های Bitcoin و Ethereum را در «بررسی آنلاین آدرس» بچسبانید.', 'آدرس‌های دیگر را در سایت بررسی همان شبکه ببینید.']],
      ['اگر همه خالی بود', 'شاید کلمات Passphrase دارند، دارایی روی Path یا شبکه دیگری است، یا قبلاً خرج شده است. اگر آدرس قدیمی‌تان را پیدا کنید، «پیدا کردن دارایی گم‌شده» دقیق‌تر است.'],
      ['این کلمات مال کیست؟', 'کلماتی که کسی در اینترنت برایتان فرستاده یا جایی منتشر شده، معمولاً دام است. برای برداشت از شما کارمزد می‌گیرند و آن را می‌دزدند.'],
    ], button: ['assets', 'باز کردن «کلماتم چه آدرس‌هایی دارد؟»'],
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
    title: 'چند حرف Private Key پاک یا ناخوانا شده است',
    lead: 'بیشتر کلیدها کد کنترلی دارند و با آن می‌شود تا چهار حرف ناخوانا را پیدا کرد.',
    parts: [
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'کلید را بنویسید و جای هر حرف ناخوانا ? بگذارید.', 'اگر آدرس کلید را دارید، آن را هم بنویسید. برای کلید ۶۴ رقمی hex لازم است.', '«تعمیر کلید» را بزنید.']],
      ['نمی‌دانم کجا اشتباه است', 'کلید را همان‌طور که دارید بنویسید. ابزار یک اشتباه، یک حرف کم یا زیاد، جابه‌جایی و سپس هر دو حرف اشتباه را امتحان می‌کند.'],
      ['دقت کنید', 'در این کلیدها عدد 0، حرف‌های O و I بزرگ و l کوچک وجود ندارد. حروف بزرگ و کوچک فرق دارند.'],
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
    title: 'رمز یا Passphrase من چقدر قوی است؟',
    lead: 'ابزار یک تخمین تقریبی می‌دهد که حدس زدن چیزی که تایپ می‌کنید چقدر طول می‌کشد. این تخمین عمداً پایین است، نه بالا.',
    parts: [
      ['این عدد یعنی چه؟', 'وقتی در «ساخت» با تاس یا سکه ورودی می‌دهید، یا یک Passphrase یا رمز BIP38 می‌نویسید، ابزار زیر آن می‌نویسد حدس زدنش حدوداً چقدر طول می‌کشد. فرض می‌کند حمله‌کننده بسیار سریع حدس می‌زند.'],
      ['چرا تخمینی است؟', 'قدرت واقعی به این بستگی دارد که حمله‌کننده چطور حدس می‌زند و چقدر دستگاه دارد. ابزار محتاطانه حساب می‌کند و الگوهای ساده مثل 123456 یا تکرار یک حرف را ضعیف می‌شمارد. پس اگر نوشت «سال‌ها»، باز هم برای پول زیاد چیز قوی‌تری بگذارید.'],
      ['چه چیزی رمز را قوی می‌کند؟', 'طول بیشتر و نداشتن کلمهٔ معنی‌دار، تاریخ تولد یا الگوی ساده. چند کلمهٔ تصادفیِ بی‌ربط کنار هم از یک کلمهٔ کوتاهِ پیچیده بهتر است.'],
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
};

// The help pages in groups, in the order they are listed: [name, pages].
export const HELP_GROUPS = [
  [['کلمات و رمز', 'Words and passwords'], ['missing-word', 'word-order', 'passphrase', 'password-strength', 'backup-parts', 'electrum']],
  [['موجودی، کلید و فایل', 'Balance, keys and files'], ['zero-balance', 'unknown-coin', 'keystore', 'damaged-key', 'compare', 'scams']],
  [['یک ارز خاص', 'One particular coin'], ['bep2', 'cardano', 'ton', 'polkadot', 'algorand', 'monero', 'lightning']],
];
export const HELP_ALL = ['همه راهنماها', 'All help pages'];
export const HELP_ASK = ['جواب خود را پیدا نکردید؟ در تلگرام بپرسید. هیچ‌وقت کلمات یا کلیدتان را نفرستید.', 'No answer here? Ask on Telegram. Never send your words or keys.'];
