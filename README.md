# V4Seed

> **Experimental (0.2).** No independent security review yet. Practice with the sample phrase first.
>
> **آزمایشی.** هنوز بررسی امنیتی مستقل نشده است.

An offline, single-file page that works out the private key of a Harmony-path address (`m/44'/1023'/0'/0/0`) from your own recovery phrase.

It is for people whose migrated ONE sits at an Ethereum address that their wallet does not show. Wallets such as Trust Wallet use coin type 1023 for Harmony and 60 for Ethereum, so one phrase gives two different addresses.

**Unofficial. Not affiliated with Harmony or Trust Wallet. This project has not had an independent security audit.**

## Use it

1. Download `v4seed.html` and check its SHA-256 against `SHA256SUMS`.
2. Open the file in a browser and try the built-in sample phrase.
3. Turn on airplane mode. The phrase field stays locked until the browser reports that it is offline.
4. Enter the address that holds the tokens, then your phrase.
5. If the address matches, show the key and import it into your wallet as an **Ethereum** private key.
6. Clear the page, close it and clear your clipboard history.

A freshly reset spare phone is the safest place to do this. Your phrase controls all the coins in your wallet, not only ONE.

## Simple and advanced modes

**Simple** asks only for the address and the phrase, and looks at the Harmony and Ethereum paths. While you type, both modes suggest words from the built-in BIP39 list and point out words that are not in it. Pick a suggestion only if it is the word on your own paper.

**Advanced** adds:

- Other networks with Ethereum-format addresses, each with its own coin type: Ethereum Classic (61), Rootstock (137), POA Network (178), IoTeX EVM (304), Theta (500), Smart Chain Legacy (714), VeChain (818), Callisto (820), Viction (889), ThunderCore (1001) and GoChain (6060). BNB Smart Chain, Polygon, Base and most others share the Ethereum address.
- A custom path and an extra passphrase.
- An address table for any BIP32 base path, with hardened addresses and CSV export. The table and the CSV hold addresses only, never private keys. The CSV does show that the addresses belong together, so keep it private.

Going back to simple mode clears the advanced fields.

## What protects you

- The Content Security Policy blocks fetch, images, frames, forms and any script other than the one in the file.
- The page is locked for real phrases when it is opened from a website. Practice still works.
- Going back online clears the phrase, the key and the address table.
- A key is shown only if its address equals the address you typed.
- Nothing is written to browser storage. The only file it can save is the address CSV, when you press the button.
- A self-test runs each time the page opens.

## What it cannot protect you from

- Malware, a malicious keyboard, a clipboard reader or screen recording on your device.
- A modified copy of this file. Get it only from a source you trust, and check the hash.
- Leftovers in memory. JavaScript cannot guarantee that a secret is erased.
- The offline check relies on what the browser reports. Check airplane mode yourself.
- A Content Security Policy does not stop a page from navigating to another address. This code never does so, and being offline is the real safeguard.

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
| `src/core.js` | Phrase, path, address and key functions |
| `src/app.js` | The page: locking, wiping, texts |
| `test/vectors.js` | Published test vectors, with the source file and commit of each |
| `vendor/` | Unmodified files from noble and scure by Paul Miller. Tags and commits are in `vendor/VERSIONS.txt` |

The noble and scure projects publish audit reports for earlier versions of their code. Those reports do not cover this project.

## License

MIT. The libraries in `vendor/` keep their own MIT licenses.

---

<div dir="rtl">

## راهنمای فارسی

این صفحه آفلاین، کلید خصوصی آدرس Harmony را از عبارت بازیابی خودتان حساب می‌کند. ابزار غیررسمی است و بررسی امنیتی مستقل نشده است.

1. فایل `v4seed.html` را دانلود و با مرورگر باز کنید.
2. اول با عبارت نمونه تمرین کنید.
3. حالت پرواز را روشن کنید و بعد آدرس و عبارت خودتان را بنویسید.
4. اگر آدرس پیدا شد، کلید را در کیف پول با شبکه Ethereum وارد کنید.
5. صفحه را پاک کنید، ببندید و تاریخچه کلیپ‌بورد را هم پاک کنید.

حالت **ساده** فقط آدرس و عبارت را می‌خواهد. حالت **حرفه‌ای** شبکه‌های دیگر (مثل Ethereum Classic، VeChain و Viction)، مسیر دلخواه، رمز اضافه و جدول آدرس‌ها با خروجی CSV را هم دارد. جدول و فایل CSV کلید خصوصی ندارند.

بهترین جا برای این کار یک گوشی دوم ریست‌شده است. عبارت و کلیدتان را به هیچ‌کس ندهید و در Issues ننویسید.

</div>
