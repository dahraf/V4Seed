# Working on V4Seed

An offline, single-file page for BIP39 phrases: find an address, repair and create phrases, list addresses and keys, BIP38 and BIP85. Read README.md and ROADMAP.md first.

## Rules
- No network code, analytics, storage, remote fonts or remote scripts. Do not loosen the CSP. The only font is Vazirmatn from `vendor/`, embedded in the page; `font-src data:` is allowed for it and for nothing else.
- One exception: the online BEP2 page (`src/bep2-page.*`, published as `site/bep2.html`). It may reach only BNB Chain's recovery server and the visitor's own wallet. It must never ask for, accept or make words or private keys, and none of its network code may enter `v4seed.html`.
- Do not write cryptography by hand. Use the files in `vendor/`, unmodified. Record tag and commit in `vendor/VERSIONS.txt` when updating them.
- Real phrases stay locked while online. They also stay locked inside a frame or on a copy served without https.
- In "Find" and "Repair", show a key only when its address equals the address the user typed. In "Addresses" and "Tools" keys stay hidden until the user asks for them, with a warning, and private keys enter a table or CSV only by choice.
- Never log secrets. Tests use public vectors only. Never commit a real phrase, key or a user's address.
- Do not claim that the tool is guaranteed safe, official or audited.
- The downloaded file is the recommended way. The website copy may unlock real input only while the browser is offline, clears it when the connection returns, and must always say that a hacked website could defeat this.
- Pin GitHub Actions to a full commit ID.
- Every new network needs a published test vector in `test/vectors.js`. The networks taken from iancoleman/bip39 without one stay marked in the page as only compared with that tool.

## Commands
- `bun test`
- `bun build.js` rewrites `v4seed.html` and `SHA256SUMS`. Commit both. CI fails if they are stale. Use Bun 1.4.5.

## Style
- In Persian texts keep the English terms wallets use (Recovery Phrase, Passphrase, Seed, Derivation Path, Private Key, Extended Key, Entropy). Explain them in `INFO` in `src/text.js`, which the small i next to a field opens.
- Network logos: `src/logos.js`. Add one only when the project itself matches, not just the ticker. Never invent a logo.
- `src/app.js` and `src/bep2-page.js`: pages only. Every other file in `src/` holds pure functions without DOM. Texts are in `src/text.js`.
- Every text exists in Persian and English. The page is phone-first and right-to-left by default.
