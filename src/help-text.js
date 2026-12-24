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
    title: 'یک یا دو کلمه از Recovery Phrase را گم کرده‌ام',
    lead: 'اگر بقیه کلمات و یک آدرس از همان کیف پول را دارید، معمولاً می‌شود آن را پیدا کرد.',
    parts: [
      ['چه چیزی لازم است؟', ['بقیه کلمات، به ترتیب درست.', 'یک آدرس از همان کیف پول. بدون آن، جواب درست از هزاران جواب ممکن جدا نمی‌شود.', 'برای دو کلمه، باید بدانید جای هر کدام کجاست.']],
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'آدرس را بچسبانید. اگر چند شبکه نشان داد، شبکه درست را انتخاب کنید.', 'کلمات را بنویسید و جای هر کلمه گم‌شده ? بگذارید.', '«شروع تعمیر» را بزنید و صفحه را باز نگه دارید.']],
      ['چقدر طول می‌کشد؟', 'یک کلمه معمولاً چند دقیقه. دو کلمه از ۱۲ کلمه، بسته به دستگاه از چند ده دقیقه تا چند ساعت. دو کلمه از ۲۴ کلمه سریع‌تر است، چون حالت‌های درست کمتری دارد. برای دو کلمه از کامپیوتر استفاده کنید.'],
      ['سه کلمه یا بیشتر', 'این ابزار آن را حساب نمی‌کند، چون تعداد حالت‌ها هزاران برابر می‌شود. اول کاغذ، عکس‌ها و پشتیبان‌های قدیمی را بگردید.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمات»'],
  }, {
    title: 'I lost one or two words of my recovery phrase',
    lead: 'With the other words and one address of the same wallet, they can usually be found.',
    parts: [
      ['What do you need?', ['The other words, in the right order.', 'One address of the same wallet. Without it, the right answer cannot be told from thousands of possible ones.', 'For two words, you need to know the place of each.']],
      ['The steps', ['Open the tool and turn the internet off.', 'Paste the address. If several networks appear, choose the right one.', 'Type the words, with ? in the place of each missing one.', 'Press Start the repair and keep the page open.']],
      ['How long does it take?', 'One word usually takes minutes. Two of 12 words take from some ten minutes to several hours, depending on the device. Two of 24 words are faster, because fewer combinations are valid. Use a computer for two words.'],
      ['Three words or more', 'This tool does not try that, because the number of possibilities grows by thousands. Search your papers, photos and old backups first.'],
    ], button: ['repair', 'Open Repair the words'],
  }],
  'passphrase': [{
    title: 'Passphrase کیف پولم را فراموش کرده‌ام',
    lead: 'Passphrase غلط خطا نمی‌دهد و فقط یک کیف پول خالی نشان می‌دهد. با حدس‌های خودتان می‌شود آن را پیدا کرد.',
    parts: [
      ['Passphrase چیست؟', 'یک رمز اختیاری که کنار ۱۲ یا ۲۴ کلمه گذاشته می‌شود. با پین گوشی یا رمز ورود به کیف پول فرق دارد. اگر چنین چیزی نساخته‌اید، مشکل شما احتمالاً Derivation Path است.'],
      ['قدم‌ها', ['ابزار را باز کنید و اینترنت را قطع کنید.', 'یک آدرس از همان کیف پول و همه کلمات را وارد کنید.', 'حدس‌ها را بنویسید، هر کدام در یک خط. حروف بزرگ و کوچک و فاصله مهم است.', '«شروع تعمیر» را بزنید.']],
      ['چند نکته', 'همه شکل‌های رمزهای همیشگی‌تان را بنویسید: با حرف بزرگ اول، با سال، با فاصله آخر و با صفحه‌کلید فارسی. ابزار رمزهای تصادفی را حدس نمی‌زند.'],
    ], button: ['repair', 'باز کردن «تعمیر کلمات»'],
  }, {
    title: 'I forgot the passphrase of my wallet',
    lead: 'A wrong passphrase gives no error, only an empty wallet. Your own guesses can find the right one.',
    parts: [
      ['What is a passphrase?', 'An optional secret next to the 12 or 24 words. It is not the PIN of your phone or the password of the wallet app. If you never set one, your problem is probably the derivation path.'],
      ['The steps', ['Open the tool and turn the internet off.', 'Enter one address of the same wallet and all the words.', 'Type your guesses, one per line. Capitals and spaces matter.', 'Press Start the repair.']],
      ['Some hints', 'Write every form of your usual passwords: with a capital, with a year, with a space at the end, or typed with another keyboard layout. The tool does not guess random passwords.'],
    ], button: ['repair', 'Open Repair the words'],
  }],
  'keystore': [{
    title: 'فایل Keystore دارم و کلمات ندارم',
    lead: 'فایل JSON کیف پول‌های Ethereum با رمز خودش باز می‌شود و Private Key را می‌دهد.',
    parts: [
      ['این فایل چیست؟', 'فایلی که نامش معمولاً با UTC شروع می‌شود و داخلش کلمه crypto و ciphertext هست. کیف پول‌هایی مثل Geth و MyEtherWallet آن را می‌ساختند.'],
      ['قدم‌ها', ['از فایل یک کپی نگه دارید.', 'ابزار را باز کنید و اینترنت را قطع کنید.', 'فایل را انتخاب کنید و رمز زمان ساختن آن را بنویسید.', 'Private Key را در کیف پول خودتان وارد کنید و دارایی را به یک کیف پول تازه بفرستید.']],
      ['اگر رمز را نمی‌دانید', 'بدون رمز راهی نیست. فایل را به کسی که قول باز کردنش را می‌دهد نفرستید.'],
    ], button: ['keystore', 'باز کردن «فایل Keystore»'],
  }, {
    title: 'I have a Keystore file and no words',
    lead: 'The JSON file of an Ethereum wallet opens with its own password and gives the private key.',
    parts: [
      ['What is this file?', 'A file whose name usually starts with UTC, with the words crypto and ciphertext inside. Wallets such as Geth and MyEtherWallet made it.'],
      ['The steps', ['Keep a copy of the file.', 'Open the tool and turn the internet off.', 'Choose the file and type the password from the time it was made.', 'Import the private key in your own wallet and move the funds to a new wallet.']],
      ['If you do not know the password', 'There is no way without it. Do not send the file to anyone who promises to open it.'],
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
};
