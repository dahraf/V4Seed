# Roadmap

Each stage ships only when its tests pass.

## 0.1 - done
Harmony and Ethereum paths, one file, Persian and English, offline lock.

## 0.2 - simple and advanced modes
- Simple mode: address plus phrase. Advanced mode: networks, custom paths and the address table.
- Word suggestions and spelling checks in both modes, from the built-in list only.
- Ethereum-format networks: Ethereum Classic (61), VeChain (818), Viction (889) and others.
- Not included: Wanchain. Trust Wallet Core has a vector, but how Wanchain's own wallets capitalize addresses is not confirmed yet.
- Address table with custom BIP32 paths, hardened addresses and CSV export.

## 0.3 - done: everything the original BIP39 tool does, and more
- Six tasks instead of two modes, laid out for phones, tablets and computers.
- All 205 networks of iancoleman/bip39 0.5.6 and 42 more, with extended keys, BIP38, BIP85, ten languages, entropy, QR and split cards.
- Phrase repair, passphrase guesses, address recognition and a paper-copy quiz.
- Not included then: Cardano, Polkadot, TON and Algorand (added later, see the changelog), Hedera, Wanchain, and BIP38 keys of the EC-multiply kind (also added later).

## 0.4 - done: website copy and BEP2 recovery
- Introduction, practice and download pages in Persian and English, built into `site/`. Publishing is started by hand.
- Offline signature for recovering BEP2 and BEP8 tokens (BEP-299), and `bnb1` addresses in every task.

## 0.5 - done: online BEP2 page
- Token list, approval, sending from the visitor's wallet and withdrawal after the lock. Signing with the Trust Wallet extension or in the offline file.

## 0.6 - done: the website copy also works offline
- Open the page, turn the internet off, and the fields unlock. No download needed. The checked file stays the safer way.
- GitHub Actions pinned to exact commits.

## 0.7 - done: new design
- Three groups of tasks, with a place of its own for each expert tool, on phones, tablets and computers, light and dark.
- A small i next to technical fields that says what it is and what to choose, and a page of terms.
- Ready-made derivation paths and address types with their path shown. English wallet terms in the Persian texts.
- Network picker with search and logos. Embedded Vazirmatn font.

## 0.8 - done: easier steps and a landing page
- Numbered steps. The network of an address appears with its logo as you paste it, and several fitting networks can be chosen from.
- Ready-made wallet paths in Find and Repair, and every path cut into named parts.
- The website opens with what the tool is for, how it works, why to trust it and common questions.
- Movement only where something changed, and none if the device asks for less.

## 0.9 - done: new design, more networks, online or offline
- New colours, menu, header and footer. Shorter forms, with rare choices folded.
- BEP2 as three steps that link the tool and the online page. The page notices the Trust Wallet extension.
- BIP38 for a whole table, an address table that follows typing, contact, and all license texts.
- The website copy can be used online after an accepted warning. The downloaded file keeps its lock.
- More wallet paths in "Find missing funds", each with its source.
- A separate page checks addresses online, without words or keys.
- 126 networks compared with the project's own code, and 16 inherited mistakes corrected.

## 0.10 - the seed and its tree
- One picture for the whole project, a new home page that explains it with real sample data, a page about trust, and a drawing on every help page.
- Persian in spoken language, clearer names for the groups of tasks.
- Arabic, Portuguese, Spanish, Turkish and Russian. Open: a native speaker reads each, above all the warnings. Then remove its `draft` line in `src/lang.js`.

## 0.11 - English first, and phones
- English by default, with the language of the browser before it. Light and dark next to the flag. Phone faults of 0.10 corrected.

## 0.12 - an icon in the tab
- The V4 logo on every page and in the downloaded file.

## 0.13 - steadier code, same results
Work inside the code, in this order, all six done. A visitor notices nothing, except that long searches get faster.
1. Automatic browser tests of the main tasks: find, repair words, create words.
2. Type checking of the JavaScript as it is, without a change in behaviour.
3. The core in TypeScript: `engine`, `phrase`, `recover`, `search`, `chains`.
4. `src/app.js` (about 1,700 lines) in smaller files, one task per file.
5. Faster long searches. Done without Web Workers and without a change of the CSP: the browser makes seeds ahead while the page makes addresses, and makes the first Cardano key itself. Web Workers need `worker-src blob:` in the CSP. Measured on four cores they gave nothing more for Bitcoin, Ethereum and Solana; for a damaged private key they could still help. The owner decides first.
6. The other sensitive files in TypeScript too: `core`, `tools`, `keystore`, `bep2`, `shares`.

Rust is an open question, not a rule. Measured on 26 December 2026 with a trial outside this repository (Bitcoin, Chrome, four cores): Rust for the addresses alone made a long search 5 to 8% faster, because the browser's own seeds are the limit. Everything in Rust in four Web Workers was about 1.7 times as fast, but needs `worker-src` and `'wasm-unsafe-eval'` in the CSP and puts code in the page that is hard to read.

Rules for all six:
- `vendor/` stays untouched.
- The result stays one offline HTML file, and no address or key it makes may change.
- Tests use public sample phrases only.
- One step at a time, each in its own branch and pull request, with all tests run before and after.
- Nothing is merged or published without the owner's approval.

## 0.14 - clearer pages

- Roomier side menu, visible second buttons, all checks shown at once, and the faults found in a review of every page and task.
- All twelve tasks and the main pages were run in Firefox and in WebKit, the engine of Safari, at phone size. Real devices are still open.

## 0.15 - current: the same in the tool and on the website

- The page about security shows the same tests in both, and a test compares them.
- A test looks at every page before and after its buttons are pressed.
- The home page says that it goes on below.

## Next release - a new home page
- The home page starts from the question of the visitor, “Where is your money?”, and shows recovery, tracing and risk with real data that follows the scroll. Every tool has a card with a picture of what it does.
- The seed and its tree moved to a page of their own, `learn.html`, that teaches how a wallet works.
- Open: three to five people who have not seen it try it on their phones before it is published.

## 0.16 - more proof and real devices
- Published vectors or sources for the 43 networks that are only compared with the older tool.
- One real BEP2 recovery from start to end.
- Chrome, Firefox and Samsung Internet on Android, Safari on iPhone, keyboard and screen readers.

## 1.0 - public release
- Signed release tag and published SHA-256.
- Review by at least one independent person with cryptography experience.
- Until then the README and the page keep saying that no independent audit has been done.
