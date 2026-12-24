<p align="center"><a href="https://dahraf.github.io/V4Seed/"><img src="docs/cover.png" alt="V4Seed: twelve sample words on a steel plate, with the Bitcoin, Ethereum, Solana and Tron addresses they make" width="860"></a></p>

<h1 align="center">V4Seed</h1>

<p align="center">The offline crypto wallet tool. Find missing funds, repair a recovery phrase, and list addresses and keys for 248 networks.<br>ابزار آفلاین کیف پول ارز دیجیتال</p>

<p align="center">
<a href="https://dahraf.github.io/V4Seed/"><b>Website</b></a> &nbsp;|&nbsp;
<a href="https://dahraf.github.io/V4Seed/v4seed.html"><b>Open the tool</b></a> &nbsp;|&nbsp;
<a href="SECURITY.md"><b>Security report</b></a> &nbsp;|&nbsp;
<a href="#راهنمای-فارسی"><b>راهنمای فارسی</b></a>
</p>

<p align="center">
<a href="https://github.com/dahraf/V4Seed/actions/workflows/test.yml"><img src="https://github.com/dahraf/V4Seed/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
<a href="https://github.com/dahraf/V4Seed/actions/workflows/codeql.yml"><img src="https://github.com/dahraf/V4Seed/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
</p>

> **For real money, use the downloaded file without internet. Never post your recovery phrase in an issue.** Nobody from this project will ask for it.

**Version 0.9.** One HTML file, Persian and English, for phones, tablets and computers, light and dark. It was checked with automated security tools and penetration tests ([report](SECURITY.md)), but no independent expert has reviewed it. Practice with the sample first, then try a small amount. Unofficial, not affiliated with any wallet or network.

<p align="center"><img src="docs/find.png" alt="Find missing funds: the network of the address with its logo, the words, and the wallet that made it" width="330"> <img src="docs/result.png" alt="The result: the address, its derivation path cut into named parts, and a hidden private key" width="330"></p>

## What it does

| Task | What you get |
| --- | --- |
| **Find missing funds** | Paste the address. Its network is recognized and shown with its logo, and the usual and older wallet paths are searched ([list with sources](docs/wallet-paths.md)), or only those of the wallet you choose. The key is shown only if its address equals yours. |
| **Repair the words** | Finds one missing, unknown, wrong, extra or swapped word, or tests your passphrase guesses, with the help of one address from the wallet. |
| **Create new words** | 3 to 24 words in ten languages, from the browser's randomness or your own dice, coins, cards, digits or hex. A quiz checks your paper copy. |
| **Addresses and keys** | Legacy, wrapped SegWit, SegWit, Taproot, one-key P2WSH, CashAddr and BitPay forms; ready-made derivation paths (standard, Ledger Live, old Ledger, Coinomi, Bitcoin Core, MultiBit, Solana variants) or your own; accounts, change, custom and hardened paths; xprv, xpub and their variants; QR codes; CSV; BIP38 locking of all keys in the table. The table follows your typing once the words are complete and correct. Starts from words, a seed, an xprv, or an xpub (addresses only). |
| **Expert tools** | BIP38 lock and unlock, BIP85 child secrets (words, WIF, xprv, hex, password), WIF and hex conversion, three split cards, other languages, custom PBKDF2 rounds. |
| **BEP2 recovery** | Signs, offline, the message that moves BEP2 or BEP8 tokens of the closed BNB Beacon Chain to BSC. |

BIP38 keys of the "EC multiply" kind (6Pf, 6Pn) are not supported. Cardano, Polkadot, TON, Algorand and Hedera are not included.

## Recovering BEP2 and BEP8 tokens

BNB Beacon Chain has stopped, and BNB Chain closed its own hosted recovery site in July 2026. The [BEP2 page](https://dahraf.github.io/V4Seed/bep2.html) does the same job, and your words or key never enter it. There are two ways to sign.

**With the Trust Wallet extension, on a computer.** If the wallet is not in the extension yet, enter its words there, not on the page. Turn other wallet extensions off, connect, and press Move next to a token. The page asks the extension for the signature, gets BNB Chain's approval and hands over the transaction. Trust Wallet says that its phone app cannot do this, and Ledger accounts in the extension cannot either.

**With the V4Seed tool and the internet off, also on a phone:**

1. **Online**, on the page: enter the old `bnb1` address, choose a token and a BSC address **in your own wallet**, not at an exchange. Copy the request code.
2. Open the signing tool from the page, or the downloaded file (Move BEP2 tokens to BSC in the menu), and go **offline**. Paste the code, compare the destination, enter the words and sign. Copy the answer code, clear everything and close the tab.
3. **Online** again: paste the answer code. The page gets the approval from BNB Chain and hands the transaction to your wallet. It must come from that same BSC address, which needs a little BNB.

What the online page does and does not do:

- It connects only to `mainnet-token-recover-api.bnbchain.org`; its Content Security Policy blocks other addresses. Your wallet uses its own connection. BNB Chain's server sees the address you look up.
- It has no field for words or keys. Text that looks like either is cleared at once and sent nowhere.
- It refuses tokens that were never linked to a BEP20 token, because the contract would mark them as recovered without paying.
- It checks the signature, checks the server's proof against the root stored in the contract, and has the network test the transaction before the wallet sends it.
- Approval and payment stay with BNB Chain. The token is locked for 7 days. The official guide gives about 30 days for the automatic payment. The contract also has a public function that pays a finished lock to its recipient, and the page offers it after the 7 days.

The code follows [BEP-299](https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP-299.md) and the public contracts, and is tested with their data. BNB Chain's own worked example was approved by its server, and the network accepted the resulting transaction in a simulation. In the real Trust Wallet extension (26.50.0) the page found the signing function and Connect opened the wallet window; the signature itself was only tested with a stand-in. **No real recovery has been completed with V4Seed yet**, so try a low-value token first. The [official tool](https://github.com/bnb-chain/token-recover-self-service-tools) accepts the same public key and signature.

## Use it safely

**Online version, no download.** Open the [tool](https://dahraf.github.io/V4Seed/v4seed.html) in Chrome or Safari, not inside another app. Read the warning and accept the risk to continue online, or turn the internet off and the fields unlock on the same page. When you are done, press **Clear everything** and close the tab. This way trusts the website and your browser at that moment: a hacked site or a bad extension could steal your words at once. For large amounts use the file.

**Offline version, safer, with a checked file:**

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

`bun build.js` writes it to `site/`, and the `site` workflow publishes it to GitHub Pages when the owner starts it.

## Check an address online

The [address check](https://dahraf.github.io/V4Seed/check.html) is a separate page. It shows whether an address holds or held anything on Bitcoin, Ethereum, BNB Smart Chain or Arbitrum One. It asks mempool.space and PublicNode, which see the address and your IP address. It never needs words or keys, and clears them if they are pasted. None of its network code is in `v4seed.html`.

## What protects you

- The Content Security Policy blocks fetch, image files, frames, forms and any script other than the one in the file. The font and the network logos are inside the file.
- In the downloaded file, secret fields are locked while you are online. On the website they open online only after you accept a warning, and the choice is forgotten when the page closes. They never unlock inside another site's frame or on a copy served without https.
- Closing the page or ten idle minutes clears the secrets. So does going online, unless you accepted the warning on the website.
- One button next to the words and results blurs them, so that people nearby cannot read them.
- Private keys stay hidden until you ask. They enter the table or the CSV only if you tick the box for it.
- Nothing is written to browser storage. The only file it can save is the CSV, when you press the button.
- A self-test with four published answers runs each time the page opens. If it fails, the page stays locked.

## What it cannot protect you from

- Malware, a malicious keyboard, a clipboard reader or screen recording on your device.
- A hacked website, if you use the online version. The lock and the warning are part of the page, so a fake page would not keep them.
- A modified copy of this file. Get it only from a source you trust, and check the hash.
- Leftovers in memory. JavaScript cannot guarantee that a secret is erased.
- The offline check relies on what the browser reports. Check airplane mode yourself.
- A Content Security Policy does not stop a page from navigating to another address. This code never does so by itself. It holds a few plain links, to the BEP2 page, GitHub and Telegram, that open only when you press them. Being offline is the real safeguard.

## How the networks were checked

- 79 of 248 networks have a published test vector, mostly from Trust Wallet Core. All 43 networks that are not in the older tool are among them.
- For another 126, the address and private key prefixes equal those in the project's own code. That corrected mistakes of the older tool in 16 networks. [Sources and corrections](docs/networks.md)
- The remaining 43 were only compared with the output of [iancoleman/bip39](https://github.com/iancoleman/bip39) 0.5.6. A mistake there would be here too. The page marks them.
- BIP32, 38, 39 (ten languages), 49, 84, 85, 86, SEP-0005 and ERC-1191 are tested with the vectors of their own documents or reference projects.

## Compared with iancoleman/bip39

The networks, entropy rules and split cards follow that project, so old notes give the same result here. Different on purpose: only the address table follows your typing, and only for complete words, while searches wait for a button. Private keys are hidden at first, and BIP38 locks a table only when you ask, with a progress bar and a stop button. For the Nano path, which that tool ignores, this one uses the standard `m/44'/165'/0'`.

## Build and test

You need [Bun](https://bun.sh). There is nothing to install; all libraries are in `vendor/`.

```sh
bun test
bun build.js
sha256sum -c SHA256SUMS
```

The published file was built with Bun 1.4.5. Another version may produce different bytes from the same source.

## Contact

[Telegram](https://t.me/Dahraf_m) or [GitHub issues](https://github.com/dahraf/V4Seed/issues). We never ask for your words or keys, on Telegram either. Do not put them in a message.

## Where to look in the code

| File | Contents |
| --- | --- |
| `src/engine.js` | Keys, addresses and extended keys of every network |
| `src/networks.js` | Network parameters |
| `src/phrase.js` | Phrases, languages, entropy, split cards, repair |
| `src/search.js` | Recognizing an address and searching paths |
| `src/tools.js` | BIP38 and BIP85 |
| `src/bep2.js` | BEP2 recovery: signature, codes, checks and transaction data |
| `src/bep2-page.*` | The online BEP2 page. Not in `v4seed.html` |
| `src/check.js`, `src/check-page.*` | The online address check. Not in `v4seed.html` |
| `src/online-frame.js` | Menu, header and footer of the two online pages |
| `src/core.js` | Input checks, CSV, QR, self-test |
| `src/app.js`, `src/text.js` | The page and its texts |
| `src/icons.js`, `src/logos.js` | The task groups and their drawings; which logo belongs to which network |
| `src/site.html`, `src/site.css` | The introduction page of the website copy |
| `docs/` | Pictures for this page and link previews |
| `test/` | Published vectors, with source and commit, and the recorded answers of the older tool |
| `vendor/` | Unmodified libraries. Tags and commits are in `vendor/VERSIONS.txt` |

Want to help? Read [CONTRIBUTING.md](CONTRIBUTING.md). Changes of each version are in [CHANGELOG.md](CHANGELOG.md).

The noble and scure projects publish audit reports for earlier versions of their code. Those reports do not cover this project.

## License and credits

MIT. Network parameters, entropy tables and the split-card method come from [iancoleman/bip39](https://github.com/iancoleman/bip39) (MIT, © Ian Coleman and contributors). The libraries in `vendor/` (noble, scure and qr by Paul Miller, groestl-hash-js) keep their own licenses. All license texts are in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt) and inside the tool. The font is [Vazirmatn](https://github.com/rastikerdar/vazirmatn) (OFL 1.1). Network logos come from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0) and [web3icons](https://github.com/0xa3k5/web3icons) (MIT). They are trademarks of their owners, are shown only to identify a network, and do not mean any affiliation. Networks without a logo in these sets show their first letter.

---

<div dir="rtl">

## راهنمای فارسی

یک فایل آفلاین برای کار با Recovery Phrase کیف پول. کنار هر بخش تخصصی یک **i** هست که توضیح می‌دهد چیست و چه انتخاب کنید. ابزار غیررسمی است و بررسی امنیتی مستقل نشده است.

**چه کارهایی می‌کند**

- **پیدا کردن دارایی گم‌شده:** آدرس را می‌چسبانید، شبکه با نمادش شناخته می‌شود و Derivation Path‌های معمول و قدیمی کیف پول‌ها جست‌وجو می‌شوند. اگر کیف پول را می‌شناسید، می‌توانید فقط Path همان را انتخاب کنید.
- **تعمیر کلمات:** یک کلمه گم‌شده، غلط، اضافه یا جابه‌جا، یا Passphrase را با کمک یک آدرس پیدا می‌کند.
- **ساخت کلمات جدید:** با تصادف مرورگر، تاس، سکه یا کارت، همراه آزمون نسخه کاغذی.
- **آدرس‌ها و کلیدها:** جدول، xpub، QR و CSV برای ۲۴۸ شبکه، با قفل BIP38 برای همه کلیدهای جدول. جدول با کامل شدن کلمات خودش ساخته می‌شود.
- **کار تخصصی:** BIP38، BIP85 و تبدیل کلید.
- **بازگرداندن توکن BEP2:** [صفحه آنلاین BEP2](https://dahraf.github.io/V4Seed/bep2.html) توکن‌ها را نشان می‌دهد، تأیید BNB Chain را می‌گیرد و تراکنش را به کیف پول خودتان می‌دهد. امضا را یا افزونه Trust Wallet روی کامپیوتر می‌سازد یا ابزار V4Seed بعد از قطع اینترنت، و کلمات یا کلید وارد صفحه آنلاین نمی‌شوند. توکن ۷ روز قفل می‌ماند و راهنمای رسمی برای واریز خودکار حدود ۳۰ روز می‌گوید. هنوز هیچ انتقال واقعی از اول تا آخر با آن انجام نشده است، پس اول با یک توکن کم‌ارزش امتحان کنید.

**نسخه آنلاین، بدون دانلود**

[ابزار](https://dahraf.github.io/V4Seed/v4seed.html) را در Chrome یا Safari باز کنید، نه داخل برنامه‌ای مثل تلگرام. هشدار را بخوانید و خطر را بپذیرید، یا اینترنت را قطع کنید تا کادرها باز شوند. بعد از کار «پاک کردن همه‌چیز» را بزنید و برگه را ببندید. اگر سایت هک شده یا افزونه مرورگر آلوده باشد، کلمات همان لحظه دزدیده می‌شوند؛ پس برای مبلغ زیاد فایل را بگیرید.

**نسخه آفلاین، امن‌تر، با فایل بررسی‌شده**

1. فایل `v4seed.html` را دانلود و هش آن را با `SHA256SUMS` مقایسه کنید.
2. فایل را در مرورگر باز کنید و دکمه «تمرین با نمونه» را بزنید.
3. حالت پرواز را روشن کنید. در فایل، کادرهای راز فقط در حالت آفلاین باز می‌شوند.
4. بعد از کار، «پاک کردن همه‌چیز» را بزنید، صفحه را ببندید و تاریخچه کلیپ‌بورد را پاک کنید.

بهترین جا یک گوشی دوم ریست‌شده است. کلمات و کلیدتان را به هیچ‌کس ندهید و برای مبلغ زیاد در هیچ سایتی ننویسید. در Issues و تلگرام هم هرگز ننویسید.

**بررسی آنلاین آدرس:** [این صفحه](https://dahraf.github.io/V4Seed/check.html) فقط با آدرس، موجودی Bitcoin، Ethereum، BSC و Arbitrum را نشان می‌دهد. کلمات و کلید لازم ندارد.

**تماس:** [تلگرام](https://t.me/Dahraf_m) یا [GitHub](https://github.com/dahraf/V4Seed/issues). ما هرگز کلمات یا کلید شما را نمی‌خواهیم.

۷۹ شبکه با داده آزمایشی منتشرشده سنجیده شده‌اند. در ۱۲۶ شبکه دیگر، پیشوند آدرس و کلید با [کد خود پروژه](docs/networks.md) یکی است. ۴۳ شبکه باقی‌مانده فقط با خروجی ابزار iancoleman مقایسه شده‌اند و صفحه این را کنار هر شبکه می‌نویسد.

</div>
