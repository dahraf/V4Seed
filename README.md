# V4Seed

> **Experimental (0.4).** No independent security review yet. Practice with the sample first, then try a small amount.
>
> **آزمایشی.** هنوز بررسی امنیتی مستقل نشده است. اول با نمونه و بعد با مبلغ کم امتحان کنید. [راهنمای فارسی](#راهنمای-فارسی)

One offline file for people who work with BIP39 recovery words: find an address your wallet does not show, repair a phrase, create a new one, or list addresses and keys for 248 networks. Persian and English, for phones, tablets and computers, light and dark.

**Unofficial. Not affiliated with any wallet or network. This project has not had an independent security audit.**

## What it does

| Task | What you get |
| --- | --- |
| **Find missing funds** | Type the address. The network is recognized, and the usual and older wallet paths are searched. The key is shown only if its address equals yours. |
| **Repair the words** | Finds one missing, unknown, wrong, extra or swapped word, or tests your passphrase guesses, with the help of one address from the wallet. |
| **Create new words** | 3 to 24 words in ten languages, from the browser's randomness or your own dice, coins, cards, digits or hex. A quiz checks your paper copy. |
| **Addresses and keys** | Legacy, wrapped SegWit, SegWit, Taproot, one-key P2WSH, CashAddr and BitPay forms; accounts, change, custom and hardened paths; xprv, xpub and their variants; QR codes; CSV. Starts from words, a seed, an xprv, or an xpub (addresses only). |
| **Expert tools** | BIP38 lock and unlock, BIP85 child secrets (words, WIF, xprv, hex, password), WIF and hex conversion, three split cards, other languages, custom PBKDF2 rounds. |
| **BEP2 recovery** | Signs, offline, the message that moves BEP2 or BEP8 tokens of the closed BNB Beacon Chain to BSC. |

BIP38 keys of the "EC multiply" kind (6Pf, 6Pn) are not supported. Cardano, Polkadot, TON, Algorand and Hedera are not included.

## Recovering BEP2 and BEP8 tokens

BNB Beacon Chain has stopped, and since July 2026 its tokens are recovered with BNB Chain's own [self-service tool](https://github.com/bnb-chain/token-recover-self-service-tools). That tool needs a signature from the owner of the old `bnb1` address and normally asks a browser wallet for it. V4Seed makes the same signature offline, so your words or key need not enter an online browser.

1. In the official tool, look up your `bnb1` address. Note the exact symbol and amount.
2. In V4Seed, offline: **Expert tools**, **Move BEP2 tokens to BSC**. Enter the words, old address, symbol, amount and a BSC address **in your own wallet**, not at an exchange.
3. Take the public key and signature to step 3 of the official tool, and go on from there. The last transaction must come from that same BSC address and needs a little BNB.

Approval and payment stay with BNB Chain. V4Seed cannot do or speed up that part. Their guide gives about 30 days (a 7-day lock and 23 days of processing), and only tokens linked to a BEP20 token before the chain closed can return. The message format follows [BEP-299](https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP-299.md) and the `TokenRecoverPortal` contract, and is tested with that contract's own test data. No recovery has been completed with V4Seed yet, so try a small token first.

## Use it safely

1. Download `v4seed.html` and `SHA256SUMS`, and compare the hash (below).
2. Open the file in a browser and press **Practice with a sample**.
3. Turn on airplane mode. Secret fields stay locked until the browser reports that it is offline.
4. Do your work, press **Clear everything**, close the page and clear your clipboard history.

A second phone or computer, freshly reset, is the safest place.

| System | Command |
| --- | --- |
| Windows | `certutil -hashfile v4seed.html SHA256` |
| macOS | `shasum -a 256 v4seed.html` |
| Linux | `sha256sum -c SHA256SUMS` |

A website copy is for introduction, practice and download only: every secret field stays locked there. `bun build.js` writes it to `site/`, and the `site` workflow publishes it to GitHub Pages when the owner starts it.

## What protects you

- The Content Security Policy blocks fetch, images, frames, forms and any script other than the one in the file.
- Secret fields are locked while you are online or when the page comes from a website.
- Going online, closing the page or ten idle minutes clears the secrets.
- Private keys stay hidden until you ask. They enter the table or the CSV only if you tick the box for it.
- Nothing is written to browser storage. The only file it can save is the CSV, when you press the button.
- A self-test with four published answers runs each time the page opens. If it fails, the page stays locked.

## What it cannot protect you from

- Malware, a malicious keyboard, a clipboard reader or screen recording on your device.
- A modified copy of this file. Get it only from a source you trust, and check the hash.
- Leftovers in memory. JavaScript cannot guarantee that a secret is erased.
- The offline check relies on what the browser reports. Check airplane mode yourself.
- A Content Security Policy does not stop a page from navigating to another address. This code never does so, and being offline is the real safeguard.

## How the networks were checked

- 78 of 248 networks have a published test vector, mostly from Trust Wallet Core. All 43 networks that are not in the older tool are among them.
- The other 170 were only compared with the output of [iancoleman/bip39](https://github.com/iancoleman/bip39) 0.5.6. A mistake there would be here too. The page marks them.
- BIP32, 38, 39 (ten languages), 49, 84, 85, 86, SEP-0005 and ERC-1191 are tested with the vectors of their own documents or reference projects.

## Compared with iancoleman/bip39

The networks, entropy rules and split cards follow that project, so old notes give the same result here. Different on purpose: nothing is calculated while you type, private keys are hidden at first, and BIP38 locks one key at a time instead of a whole table. For the Nano path, which that tool ignores, this one uses the standard `m/44'/165'/0'`.

## Build and test

You need [Bun](https://bun.sh). There is nothing to install; all libraries are in `vendor/`.

```sh
bun test
bun build.js
sha256sum -c SHA256SUMS
```

The published file was built with Bun 1.4.5. Another version may produce different bytes from the same source.

## Where to look in the code

| File | Contents |
| --- | --- |
| `src/engine.js` | Keys, addresses and extended keys of every network |
| `src/networks.js` | Network parameters |
| `src/phrase.js` | Phrases, languages, entropy, split cards, repair |
| `src/search.js` | Recognizing an address and searching paths |
| `src/tools.js` | BIP38 and BIP85 |
| `src/bep2.js` | Signature for BEP2 recovery |
| `src/core.js` | Input checks, CSV, QR, self-test |
| `src/app.js`, `src/text.js` | The page and its texts |
| `src/site.html`, `src/site.css` | The introduction page of the website copy |
| `test/` | Published vectors, with source and commit, and the recorded answers of the older tool |
| `vendor/` | Unmodified libraries. Tags and commits are in `vendor/VERSIONS.txt` |

The noble and scure projects publish audit reports for earlier versions of their code. Those reports do not cover this project.

## License and credits

MIT. Network parameters, entropy tables and the split-card method come from [iancoleman/bip39](https://github.com/iancoleman/bip39) (MIT, © Ian Coleman and contributors). The libraries in `vendor/` (noble, scure and qr by Paul Miller, groestl-hash-js) keep their own licenses.

---

<div dir="rtl">

## راهنمای فارسی

یک فایل آفلاین برای کار با کلمات بازیابی کیف پول. ابزار غیررسمی است و بررسی امنیتی مستقل نشده است.

**چه کارهایی می‌کند**

- **پیدا کردن دارایی گم‌شده:** آدرس را می‌نویسید و مسیرهای معمول و قدیمی کیف پول‌ها جست‌وجو می‌شوند.
- **تعمیر کلمات:** یک کلمه گم‌شده، غلط، اضافه یا جابه‌جا، یا رمز اضافه را با کمک یک آدرس پیدا می‌کند.
- **ساخت کلمات جدید:** با تصادف مرورگر، تاس، سکه یا کارت، همراه آزمون نسخه کاغذی.
- **آدرس‌ها و کلیدها:** جدول، xpub، QR و CSV برای ۲۴۸ شبکه.
- **ابزار حرفه‌ای:** BIP38، BIP85 و تبدیل کلید.
- **بازگرداندن توکن BEP2:** امضای لازم برای ابزار رسمی BNB Chain را آفلاین می‌سازد. تأیید و پرداخت با خود BNB Chain است و طبق راهنمای آن حدود ۳۰ روز طول می‌کشد. هنوز هیچ انتقال واقعی با این امضا انجام نشده است، پس اول با یک توکن کم‌ارزش امتحان کنید.

**روش استفاده امن**

1. فایل `v4seed.html` را دانلود و هش آن را با `SHA256SUMS` مقایسه کنید.
2. فایل را در مرورگر باز کنید و دکمه «تمرین با نمونه» را بزنید.
3. حالت پرواز را روشن کنید. کادرهای راز فقط در حالت آفلاین باز می‌شوند.
4. بعد از کار، «پاک کردن همه‌چیز» را بزنید، صفحه را ببندید و تاریخچه کلیپ‌بورد را پاک کنید.

بهترین جا یک گوشی دوم ریست‌شده است. کلمات و کلیدتان را به هیچ‌کس ندهید و در هیچ سایت یا Issues ننویسید.

۷۸ شبکه با داده آزمایشی منتشرشده سنجیده شده‌اند. ۱۷۰ شبکه دیگر فقط با خروجی ابزار iancoleman مقایسه شده‌اند و صفحه این را کنار هر شبکه می‌نویسد.

</div>
