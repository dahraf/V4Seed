# Roadmap

Each stage ships only when its tests pass.

## 0.1 - done
Harmony and Ethereum paths, one file, Persian and English, offline lock.

## 0.2 - current: simple and advanced modes
- Simple mode: address plus phrase. Advanced mode: networks, custom paths and the address table.
- Word suggestions and spelling checks in both modes, from the built-in list only.
- Ethereum-format networks: Ethereum Classic (61), VeChain (818), Viction (889) and others.
- Not included: Wanchain. Trust Wallet Core has a vector, but how Wanchain's own wallets capitalize addresses is not confirmed yet.
- Address table with custom BIP32 paths, hardened addresses and CSV export.

## 0.3 - Bitcoin family
- BIP44, 49, 84, 86 and 141, extended keys (xprv/xpub), WIF, BIP38, Litecoin, Dogecoin.

## 0.4 - the rest of the original BIP39 tool's features
- Generate a phrase, custom entropy, all ten phrase languages, BIP85, QR codes, split cards (with a clear warning that splitting this way weakens the phrase).
- Tron, Cosmos-style networks, Solana and more.
- Each network needs an official test vector before it appears in the page.

## 0.5 - real devices
- Chrome, Firefox and Samsung Internet on Android, Safari on iPhone, keyboard and screen readers.

## 1.0 - public release
- Signed release tag and published SHA-256.
- Review by at least one independent person with cryptography experience.
- Until then the README keeps saying that no independent audit has been done.
