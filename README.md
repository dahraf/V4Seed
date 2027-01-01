<p align="center"><a href="https://dahraf.github.io/V4Seed/"><img src="docs/cover.png" alt="V4Seed: a seed with twelve golden roots, one for each sample word, and a branch for every coin" width="860"></a></p>

<h1 align="center">V4Seed</h1>

<p align="center"><b>English</b> &nbsp;|&nbsp; <a href="README.fa.md">Persian</a></p>

<p align="center">The offline crypto wallet tool. Find missing funds, repair a recovery phrase, and list addresses and keys for 281 networks.</p>

<p align="center">
<a href="https://dahraf.github.io/V4Seed/"><b>Website</b></a> &nbsp;|&nbsp;
<a href="https://dahraf.github.io/V4Seed/v4seed.html#en"><b>Open the tool</b></a> &nbsp;|&nbsp;
<a href="SECURITY.md"><b>Security report</b></a>
</p>

<p align="center">
<a href="https://github.com/dahraf/V4Seed/actions/workflows/test.yml"><img src="https://github.com/dahraf/V4Seed/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
<a href="https://github.com/dahraf/V4Seed/actions/workflows/codeql.yml"><img src="https://github.com/dahraf/V4Seed/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
</p>

> **For real money, use the downloaded file without internet. Never post your recovery phrase in an issue.** Nobody from this project will ask for it.

**Version 0.15.** One HTML file, in Persian, English, Arabic, Portuguese, Spanish, Turkish and Russian (the last five not yet read by a native speaker), for phones, tablets and computers, light and dark. It was checked with automated security tools and penetration tests ([report](SECURITY.md)), but no independent expert has reviewed it. Practice with the sample first, then try a small amount. Unofficial, not affiliated with any wallet or network.

<p align="center"><img src="docs/find.png" alt="Find missing funds: the network of the address with its logo, the words, and the wallet that made it" width="330"> <img src="docs/result.png" alt="The result: the address, its derivation path cut into named parts, and a hidden private key" width="330"></p>

## What it does

| Task | What you get |
| --- | --- |
| **Find missing funds** | Paste the address. Its network is recognized and shown with its logo, and the usual and older wallet paths are searched ([list with sources](docs/wallet-paths.md)), or only those of the wallet you choose. The key is shown only if its address equals yours. |
| **Repair the words** | With the help of one address from the wallet, finds one missing, wrong, extra or swapped word, up to three unknown words whose places you know, two whose places you do not, or the order of the words (at most 12 out of place). Known first letters (`ab?`) make it faster. Also tests passphrase guesses, or builds them from the pieces you remember. Before a long search it shows the time on your device, and a stopped one can go on later from a number that holds none of your words. |
| **See what the words hold** | Makes the first addresses of the well-known networks from your words, to look up online. |
| **Repair a private key** | Finds up to four unreadable characters, or up to two wrong ones, in a WIF or BIP38 key by its checksum, or in a hex key by its address. |
| **Create new words** | 3 to 24 words in ten languages, from the browser's randomness or your own dice, coins, cards, digits or hex. A quiz checks your paper copy. |
| **Addresses and keys** | Legacy, wrapped SegWit, SegWit, Taproot, one-key P2WSH, CashAddr and BitPay forms; ready-made derivation paths (standard, Ledger Live, old Ledger, Coinomi, Bitcoin Core, MultiBit, Solana variants) or your own; accounts, change, custom and hardened paths; xprv, xpub and their variants; QR codes; CSV; BIP38 locking of all keys in the table. The table follows your typing once the words are complete and correct. Starts from words, a seed, an xprv, or an xpub (addresses only). |
| **Other kinds of words** | Electrum words, old and new, the 24 words of TON wallets, the 25 words of Algorand wallets, Aezeed words of Lightning wallets (LND) and Monero's 25, 16 (Polyseed) or 13 words are recognized and opened by their own rules ([sources](docs/other-words.md)). |
| **Backup in parts** | Joins the parts of a SLIP39 (Trezor) or Seed XOR (Coldcard) backup, or splits your words into such parts. |
| **Keystore file, MetaMask or Phantom data** | Tries your password guesses if you are not sure. Opens the password-locked JSON file (version 3) of Ethereum wallets such as Geth and MyEtherWallet, and shows its address and private key. It also opens MetaMask's stored data (its browser storage file, such as a `.log` file, or the text that starts with `iv` and `data`) with the MetaMask password, and shows the recovery phrase and private keys inside it. The stored data of the Phantom extension opens the same way; this was tested with data built in that format, not yet with a real Phantom wallet. |
| **Guessing-time estimate** | A rough, deliberately low estimate of how long guessing would take, shown under a chosen password, passphrase, BIP38 password, and under dice or coins typed by hand. |
| **Printable backup sheet** | A sheet to print for keeping the words on paper: filled with the words, or blank with only the numbers to write by hand. The passphrase is never printed. |
| **Expert tools** | BIP38 lock and unlock, also of keys made without knowing the password (6Pf, 6Pn), BIP85 child secrets (words, WIF, xprv, hex, password), WIF and hex conversion, XRP secrets (Xaman numbers, family seed), addresses of multisig wallets from public keys ([what is read](docs/multisig.md)), three split cards, other languages, custom PBKDF2 rounds. |
| **BEP2 recovery** | Signs, offline, the message that moves BEP2 or BEP8 tokens of the closed BNB Beacon Chain to BSC. |

The website also has [help by problem](https://dahraf.github.io/V4Seed/help-en.html), and a page that [installs the tool on a phone or computer](https://dahraf.github.io/V4Seed/app.html#en) for use without internet.

Of Hedera only the keys are shown, because the network gives out the account number. Electrum words with 2FA are not included.

## Recovering BEP2 and BEP8 tokens

BNB Beacon Chain has stopped, and BNB Chain closed its own hosted recovery site in July 2026. The [BEP2 page](https://dahraf.github.io/V4Seed/bep2.html#en) does the same job, and your words or key never enter it. There are two ways to sign.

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

**Online version, no download.** Open the [tool](https://dahraf.github.io/V4Seed/v4seed.html#en) in Chrome or Safari, not inside another app. Read the warning and accept the risk to continue online, or turn the internet off and the fields unlock on the same page. When you are done, press **Clear everything** and close the tab. This way trusts the website and your browser at that moment: a hacked site or a bad extension could steal your words at once. For large amounts use the file.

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

The [address check](https://dahraf.github.io/V4Seed/check.html#en) is a separate page. It shows whether an address holds or held anything on Bitcoin, Litecoin, Ethereum, BNB Smart Chain, Arbitrum One, Polygon, Base, Tron or Solana: the main coin, USDT and USDC. It finds five old tokens (MATIC, MKR, GNT, RNDR, LEND) and names the page of their own project for the exchange. It also draws where the money of an address came from and where it went, on a map whose branches open with + and close with −, on both sides of every address. It can also start from the link of a transaction, on BNB Smart Chain and Base too; a bare transaction ID looks like a private key and is cleared. Addresses can be followed on Bitcoin, Litecoin, Tron, Solana, Ethereum, BNB Smart Chain, Base, OP Mainnet, Avalanche, Polygon, Arbitrum and 18 more networks. Etherscan answers for Ethereum and those like it, Alchemy for BNB Smart Chain, Base, OP Mainnet and Avalanche, through a small relay of ours at Cloudflare that holds the keys (`relay/worker.js`). If the relay gives no answer for the networks of Etherscan, you can use your own free Etherscan API key, which stays in the open page and goes to Etherscan only. The page says whether Tether or Circle froze an address and whether it is on the sanctions list of Chainalysis (Ethereum), and what GoPlus Security says about theft, phishing and the like. For Bitcoin, Ethereum, Tron and Solana it shows the risk score of Public AML and the owner it names, such as an exchange, with the reasons for the score, also through the relay. These are the words of the named lists, not a verdict: an address on no list is not proven safe. It asks mempool.space, litecoinspace.org, PublicNode and TronGrid, which see the address and your IP address. The relay sees them too; it is set to keep nothing, and passes the addresses on to Etherscan, Alchemy, Public AML and GoPlus. GoPlus is asked directly only if the relay fails and you press its button. It never needs words or keys, and clears them if they are pasted. None of its network code is in `v4seed.html`.

## What protects you

- The Content Security Policy blocks fetch, image files, frames, forms and any script other than the one in the file. The font and the network logos are inside the file.
- In the downloaded file, secret fields are locked while you are online. On the website they open online only after you accept a warning, and the choice is forgotten when the page closes. They never unlock inside another site's frame or on a copy served without https.
- Closing the page or ten idle minutes clears the secrets. So does going online, unless you accepted the warning on the website.
- One button next to the words and results blurs them, so that people nearby cannot read them.
- Private keys stay hidden until you ask. They enter the table or the CSV only if you tick the box for it.
- Nothing you type is written to browser storage. The only file it can save is the CSV, when you press the button. If you ask for it on the install page, the website keeps a copy of the tool's own public files on your device, each checked against its published hash, and nothing else.
- A self-test with four published answers runs each time the page opens. If it fails, the page stays locked.

## What it cannot protect you from

- Malware, a malicious keyboard, a clipboard reader or screen recording on your device.
- A hacked website, if you use the online version. The lock and the warning are part of the page, so a fake page would not keep them.
- A modified copy of this file. Get it only from a source you trust, and check the hash.
- Leftovers in memory. JavaScript cannot guarantee that a secret is erased.
- The offline check relies on what the browser reports. Check airplane mode yourself.
- A Content Security Policy does not stop a page from navigating to another address. This code never does so by itself. It holds a few plain links, to the BEP2, address check and donation pages, GitHub and Telegram, that open only when you press them. Being offline is the real safeguard.

## How the networks were checked

- 112 of 281 networks have a published test vector, mostly from Trust Wallet Core. All 76 networks that are not in the older tool are among them.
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

`bun test` also opens the built `v4seed.html` in Chrome or Chromium and does the main tasks as a visitor does: find an address, repair a phrase and create one (`test/browser.test.js`). `test/look.test.js` looks at the pages before and after their buttons are pressed, and finds buttons that cannot be read. Run `bun build.js` first. Without such a browser these tests are skipped.

`bun test/types.js` checks the types of the code with TypeScript, which it downloads from npm the first time. The page does not contain it.

`bun test` also feeds random and hostile input to everything that reads text, new input on every run. `FUZZ_ROUNDS=20000 bun test test/fuzz.test.js` looks longer.

Copies published after version 0.9 carry a build record from GitHub, so you can check that a file was built from this repository: `gh attestation verify v4seed.html --repo dahraf/V4Seed`. This shows where the file came from, not that it has no mistakes.

The published file was built with Bun 1.4.5. Another version may produce different bytes from the same source.

## Support the project

V4Seed is free and has no ads. If it helped you, your support goes to developing and improving the project and keeping it going. Any amount helps, and so does a star or telling a friend. Donations are voluntary and unlock nothing.

The [donation page](https://dahraf.github.io/V4Seed/donate.html#en) shows the same addresses with QR codes. Compare them with this list; if even one character differs, send nothing and tell us.

| Network | Coins | Address |
| --- | --- | --- |
| Tron (TRC20) | USDT, TRX | `TRpF6YcwF7i93BRbk5QyNhbBEPn9wuRhWT` |
| BNB Smart Chain (BEP20) | USDT, BNB | `0xC09Be1DD12bc5EE2A72A0b24B6b27A999936Df70` |
| Ethereum (ERC20) | USDT, ETH | `0xC09Be1DD12bc5EE2A72A0b24B6b27A999936Df70` |
| TON | USDT, Gram (Toncoin) | `UQAkISB8Xmi5ZmA_zkkP8pTQXdpAM-dnQ7Jzk6exQAM-o_Jb` |
| Bitcoin | BTC | `bc1qsffygs9naxg7z6wa0qv8tplnmnlm3252td8ykr` |

Send only the named coins, and only on the named network. A transaction cannot be undone, and a donation never needs your words or keys.

## Contact

[Telegram](https://t.me/Dahraf_m) or [GitHub issues](https://github.com/dahraf/V4Seed/issues). We never ask for your words or keys, on Telegram either. Do not put them in a message.

## Where to look in the code

| File | Contents |
| --- | --- |
| `src/engine.ts` | Keys, addresses and extended keys of every network |
| `src/networks.js` | Network parameters |
| `src/phrase.ts` | Phrases, languages, entropy, split cards, repair |
| `src/recover.ts` | Long searches: several words, word order, passwords from pieces, damaged keys |
| `src/search.ts` | Recognizing an address and searching paths |
| `src/tools.ts` | BIP38 and BIP85 |
| `src/keystore.ts` | Keystore files, stored data of MetaMask and Phantom |
| `src/storage.ts` | Reads the storage files of Chrome in which that data stands |
| `src/strength.js` | Rough guessing-time estimates |
| `src/bep2.ts` | BEP2 recovery: signature, codes, checks and transaction data |
| `src/bep2-page.*` | The online BEP2 page. Not in `v4seed.html` |
| `src/check.js`, `src/trace.js`, `src/graph.js`, `src/check-page.*` | The online address check and the path of money. Not in `v4seed.html` |
| `src/donate.js`, `src/donate-page.*` | The donation addresses and their page. Not in `v4seed.html` |
| `src/install-page.*`, `src/sw.js` | The install page and the part that keeps the tool on a device. Not in `v4seed.html` |
| `src/help-text.js`, `src/help.html` | The help pages, one per problem |
| `src/online-frame.js` | Menu, header and footer of the two online pages |
| `src/core.ts` | Input checks, CSV, QR, self-test |
| `src/app.js`, `src/app/`, `src/text.js` | The page, with one file per task, and its texts |
| `src/icons.js`, `src/logos.js` | The task groups and their drawings; which logo belongs to which network |
| `src/home.*`, `src/home-tools.js`, `src/home-data.js`, `src/money.js` | The home page of the website: its scene that follows the scroll, the cards of the tools and the sample data in them, written by `art/home-data.js`. Not in `v4seed.html` |
| `src/learn.*`, `src/scene.js`, `src/mosaic.js`, `src/story.js` | The page that teaches how a wallet works, its 3D picture and the sample data in it, written by `art/story.js`. Not in `v4seed.html` |
| `src/about.html`, `src/site.css`, `src/blocks.js` | The page about trust, the look of the help pages, and the Bitcoin blocks on one of them |
| `src/tree-art.js` | The seed and its tree as a drawing |
| `docs/` | Pictures for this page and link previews |
| `test/` | Published vectors, with source and commit, and the recorded answers of the older tool |
| `vendor/` | Unmodified libraries. Tags and commits are in `vendor/VERSIONS.txt` |

Want to help? Read [CONTRIBUTING.md](CONTRIBUTING.md). Changes of each version are in [CHANGELOG.md](CHANGELOG.md).

The noble and scure projects publish audit reports for earlier versions of their code. Those reports do not cover this project.

## License and credits

MIT. Network parameters, entropy tables and the split-card method come from [iancoleman/bip39](https://github.com/iancoleman/bip39) (MIT, © Ian Coleman and contributors). The libraries in `vendor/` (noble, scure and qr by Paul Miller, groestl-hash-js) keep their own licenses. All license texts are in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt) and inside the tool. The font is [Vazirmatn](https://github.com/rastikerdar/vazirmatn) (OFL 1.1). The home page of the website uses [three.js](https://github.com/mrdoob/three.js) (MIT). Network logos come from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0) and [web3icons](https://github.com/0xa3k5/web3icons) (MIT). They are trademarks of their owners, are shown only to identify a network, and do not mean any affiliation. Networks without a logo in these sets show their first letter.
