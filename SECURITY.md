# Security

Never post a recovery phrase, private key or screenshot of a real result in an issue.

Report a vulnerability through GitHub's private vulnerability reporting ([Security tab](https://github.com/dahraf/V4Seed/security/advisories/new)). It is turned on, and only the owner sees the report. Describe the steps using only the public sample phrase.

Nobody from this project will contact you to offer recovery help.

## Checks repeated on 26 December 2026

The checks of version 0.7 further down are old, so the maker repeated the ones below on version 0.15 together with the changes prepared for the version after it. Again with an AI assistant that also wrote the code: this is **not** an independent audit.

| Check | Result |
| --- | --- |
| Penetration test in Chromium, now part of `bun test`: 18 ways to send data out, and an injected script, event handler, link and `eval`, on the tool and eight pages of the website | Nothing got out, nothing ran, nothing stored. On a page without protection all 18 ways work, so the test can see them. Opening another page and WebRTC are not tested, because a content policy does not stop them |
| 344 addresses of 3 new random phrases on 168 coins of Trust Wallet Core 4.11.2, searched with "Find" | Found, except for coins this tool does not support |
| 540 addresses compared with bip_utils (Bitcoin in four forms, Ethereum, Litecoin, Dogecoin, Tron and Solana; 60 new random phrases, some with a passphrase) | No difference |
| 240 of these also compared with ethers 6 and bitcoinjs-lib | No difference |
| Semgrep 1.190, 144 rules for JavaScript, TypeScript, secrets and workflows | No finding |
| gitleaks on the whole history | 4 notes, all published test examples |
| zizmor on the GitHub workflows, offline rules | No finding |
| npm audit for the bundled library versions | No known vulnerability |

Not repeated: Wycheproof, Lighthouse, OpenSSF Scorecard and the CSP Evaluator.

## Checks of version 0.7 (24 December 2026)

The maker ran these checks with an AI assistant that also wrote the code. They are **not** an independent audit and do not prove that the tool is free of mistakes.

| Check | Result |
| --- | --- |
| Semgrep 1.190, public JavaScript, HTML, secrets and workflow rules on `src/`, `build.js` and `.github/` | 21 notes, all read by hand, no real problem |
| ESLint with the security and no-unsanitized plugins | No `eval`, `innerHTML` or similar. 62 generic notes: 55 on table lookups, 7 on regular expressions |
| CodeQL, security-extended rules, on the source and the built page | 2 notes in helper code: the choice of words asked in the paper-copy quiz, and the path check. Neither touched phrases or keys. Both were rewritten |
| OpenSSF Scorecard 5, the 8 checks that run on a local copy | 8.3 out of 10. It takes points off for no continuous fuzzing and a short security policy |
| gitleaks on the whole history | 1 note: the word list of a public BIP39 test vector |
| zizmor on the GitHub workflows | No finding |
| npm audit for the bundled library versions | No known vulnerability |
| Google CSP Evaluator on all pages | No finding |
| Penetration test in Chromium: 16 ways to send data out, an injected script, an injected event handler and `eval`, on each of the three pages | Everything blocked, no request got out, nothing stored |
| About 38,000 random and hostile inputs to 15 functions that read or make text | No crash, no hang (slowest answer 33 ms), and no wrong letter accepted in the tested Bitcoin addresses |
| 14,168 addresses compared with Trust Wallet Core 4.11.2: 184 new random phrases on the 77 networks with published vectors | No difference. Rootstock and Harmony were compared as the same address in another notation, EOS and FIO by public key |
| 1,560 addresses and public keys compared with bip_utils 2.14.1 (13 kinds of address on 9 networks) | No difference |
| Wycheproof, commit cb2308f: ECDSA on secp256k1 and P-256, Ed25519, HMAC-SHA512, PBKDF2 with SHA-256 and SHA-512 | 1,926 tests without a mismatch. 29 of them allow either answer. ECDH is left out because the tool does not use it; the test script ignored curve parameters, so 8 of its cases did not fit |
| 540 addresses and keys compared with ethers and bitcoinjs | No difference |
| Lighthouse 13.9.1 on the live website (quality, not security) | Accessibility 100 and best practices 100 on all three pages. Speed 99, 99 and, for the tool itself, 80 |
| 20,000 new phrases, word frequency | No suspicious pattern |

CodeQL also runs on every pull request, and weekly. Any alert, old or new, fails that check.

These checks were made on 0.7. Version 0.7.1 changes only texts and the website. Version 0.8 changes the forms, the choice of paths to search and the website, not the code that makes keys and addresses. For 0.8 the unit tests, the penetration test and the browser tests were run again. The redesign in 0.9 changes the look and the forms and adds BIP38 for a whole table, which calls the same tested function once per key. It did not touch the files that make keys and addresses. The networks, corrections and kinds of words added later in 0.9 did, and each has tests with published examples or the project's own code. For the redesign the unit tests, a short penetration test (ten ways to send data out, an injected script, an event handler and `eval`, on the tool) and new browser tests were run; the other checks in the table were not repeated. The owners of the tools and names above have not endorsed V4Seed.

Also in 0.9, by the owner's decision, the website copy can also be used online once the visitor accepts a warning. This is less safe than working offline: a hacked website, a bad browser extension or a bad keyboard could steal the words at once. The content policy of the tool still blocks its own requests. The downloaded file has no such choice. The new online address check was tested by its maker only.

The files that make keys and addresses have changed since 0.7: more networks and kinds of words in 0.9, and in 0.13 the move to TypeScript and faster long searches. On 26 December 2026 the maker therefore compared the current code with the code of 0.7.1, whose key and address code is that of the tested 0.7: 184 new random phrases, some with a passphrase, on every network and address form of the old version. On the 78 networks that had published vectors then, all 19,136 rows had the same address, public key and private key. The only differences are 16 address forms on other networks, all corrected on purpose in 0.9 (see the changelog). The cryptography libraries in `vendor/` that Wycheproof tested are the same files. The other checks in the table were not repeated.

The parts added last in 0.9 (long word searches, passwords from pieces, damaged keys, the address overview, Keystore files, MetaMask stored data, the guessing-time estimate, the printable backup sheet, BIP38 of the EC-multiply kind, the install page and the help pages) were checked on 24 December 2026, again by the maker with an AI assistant that also wrote them:

| Check | Result |
| --- | --- |
| Keystore: the two examples of its document, and 20 random files made by ethers 6 | Same keys |
| MetaMask: a vault of the public example phrase made with MetaMask's own `@metamask/browser-passworder`, and the nine real storage files of the MetaMask vault-decryptor fixtures (10,000 to 900,000 rounds) | The phrase and keys came back correctly; eight of the nine storage files were read, one of them held the phrase in the clear |
| The guessing-time estimate, against patterns such as counting runs and repeats | Low rather than high; plain patterns counted as weak |
| BIP38 EC multiply: the four examples of its document, and 12 random keys made by bip_utils | Same keys |
| BIP38 for Groestlcoin, against the library inside iancoleman/bip39 0.5.6 | Same result for 2 keys |
| Random and hostile text to 24 functions that read input, now part of `bun test` | No crash, no answer slower than 2 seconds |
| Chromium: 16 ways to send data out, injected script, event handler and `eval`, on the tool, the install page and two help pages | Nothing reached the test server, nothing ran, nothing stored |
| Install page with a changed `v4seed.html` | Refused, nothing kept |
| Semgrep, public JavaScript, workflow and secrets rules; the JavaScript rules again after the long searches were added | 48 notes, then 19 in the changed files, on code style, templates and patterns of the project's own texts, read by hand, no real problem |
| zizmor on the GitHub workflows, offline rules | No finding |

Not covered: the NIST randomness suite (it could not be run), real phones, Safari on a real device, side channels, a review by a cryptographer, and a full real BEP2 recovery. The limits in the README still apply. In particular, a content policy cannot stop a hacked website from serving another page, which is why the checked file is the safer way.
