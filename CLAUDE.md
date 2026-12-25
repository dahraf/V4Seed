# Working on V4Seed

An offline, single-file page for BIP39 phrases: find an address, repair and create phrases, list addresses and keys, BIP38 and BIP85. Read README.md and ROADMAP.md first.

## Rules
- No network code, analytics, storage, remote fonts or remote scripts. Do not loosen the CSP. The only font is Vazirmatn from `vendor/`, embedded in the page; `font-src data:` is allowed for it and for nothing else.
- Two exceptions, both online pages of their own that never ask for, accept or make words or private keys, and whose network code never enters `v4seed.html`: the BEP2 page (`src/bep2-page.*`, `site/bep2.html`) may reach only BNB Chain's recovery server and the visitor's own wallet; the address check (`src/check-page.*`, `site/check.html`) may reach only the hosts in `src/check.js` and sends them addresses only.
- One exception to "no storage": `app.html` (`src/install-page.*`, `src/sw.js`) keeps the tool's own public files on the device after the visitor presses the button, each checked against its hash. It never stores anything a visitor types, and `v4seed.html` knows nothing of it and keeps its CSP.
- Do not write cryptography by hand. Use the files in `vendor/`, unmodified. One exception, not cryptography: `generateUUID` in three.js (home page only) uses `crypto.getRandomValues`, so that CodeQL passes without an exception; a test keeps the rest equal to the original. Record tag and commit in `vendor/VERSIONS.txt` when updating them.
- Real phrases stay locked while online, with one exception the owner chose on 24 December 2026: on the website copy the visitor can read a warning and accept the risk. That choice is never the default, is kept only until the page closes, and does not exist in the downloaded file. Real phrases always stay locked inside a frame or on a copy served without https.
- In "Find" and "Repair", show a key only when its address equals the address the user typed. In "Addresses" and "Tools" keys stay hidden until the user asks for them, with a warning, and private keys enter a table or CSV only by choice.
- Never log secrets. Tests use public vectors only. Never commit a real phrase, key or a user's address. One exception: public donation addresses that the owner supplies on purpose for this use. They may stand only in `src/donate.js` and the donation section of `README.md` and `README.fa.md`, exactly as the owner wrote them. Never guess, generate or change one, and never commit a phrase or key for them. They stay out of `v4seed.html` and of every page that shows a result. The tool may only link to the donation page: in its menu while no words, keys or result are on the page (the owner asked for this on 25 December 2026), in its footer under the same condition, and after everything was cleared. Never next to words, keys or a result.
- Do not claim that the tool is guaranteed safe, official or audited.
- The downloaded file is the recommended way. The website copy unlocks real input when the browser is offline, or online after the accepted warning. Without that acceptance it clears the input when the connection returns. It must always say that a hacked website could steal the words.
- Pin GitHub Actions to a full commit ID.
- Every new network needs a published test vector in `test/vectors.js`. The networks taken from iancoleman/bip39 without one are either compared with the project's own code (`test/sources.json`, repository and commit, listed in `SOURCED`) or stay marked in the page as only compared with that tool.

## Commands
- `bun test`
- `bun build.js` rewrites `v4seed.html` and `SHA256SUMS`. Commit both. CI fails if they are stale. Use Bun 1.4.5.

## Style
- In Persian texts keep the English terms wallets use (Recovery Phrase, Passphrase, Seed, Derivation Path, Private Key, Extended Key, Entropy). Explain them in `INFO` in `src/text.js`, which the small i next to a field opens.
- Network logos: `src/logos.js`. Add one only when the project itself matches, not just the ticker. Never invent a logo. Logos of wallets, systems and services are in `BRAND_LOGOS` there, line signs in `src/icons.js`. `src/draw.js` puts both in front of names (`data-sign` in the pages).
- `src/app.js`, `src/bep2-page.js`, `src/check-page.js`, `src/donate-page.js`, `src/install-page.js`, `src/sw.js`, `src/online-frame.js`, `src/draw.js`, `src/theme-page.js`, `src/home.js`, `src/scene.js`, `src/mosaic.js` and `src/blocks.js`: pages only. Every other file in `src/` holds pure functions without DOM. Texts are in `src/text.js`, those of the help pages in `src/help-text.js`. A new key there makes a page in every language.
- Every group of tasks has one colour (`data-g` in `src/style.css`): its signs stand on blocks (`.cube`) that go down when pressed. The logo leads to the website's home page.
- Look: deep blue ground, gold only for the recovery words, green only for found, safe or ready, red only for danger, each branch in the colour of its coin. The V4 logo (`MARK` in `build.js`) and the slogan «ما راهش رو بلدیم» are those of V4Hub and stay as they are. The picture is the seed and its tree: `src/scene.js` in 3D on the home page only (three.js from `vendor/`), `src/tree-art.js` everywhere else.
- Persian texts are in everyday spoken language (رو، می‌شه، یه). Security warnings stay short and serious.
- Everything that moves on the home page is true: `src/story.js` is written by `bun art/story.js` from the tool's own code and checked by a test. It holds the public sample only, and its private key is shown there on purpose.
- The README has one file per language, `README.md` and `README.fa.md`, linked at the top. Change both together.
- Every text exists in every language of `src/lang.js`: Persian and English in `src/text.js` and `src/help-text.js`, the others in `src/lang/`. Change all of them together; a test compares keys and shape. A translation keeps its `draft` line until a native speaker has read it. The pages are phone-first. English is the default (owner, 25 December 2026); the language of the browser comes before it, a language chosen or named in the link before both. `fa.html` is the Persian home page.
