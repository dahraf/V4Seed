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

## 0.3 - current: everything the original BIP39 tool does, and more
- Six tasks instead of two modes, laid out for phones, tablets and computers.
- All 205 networks of iancoleman/bip39 0.5.6 and 42 more, with extended keys, BIP38, BIP85, ten languages, entropy, QR and split cards.
- Phrase repair, passphrase guesses, address recognition and a paper-copy quiz.
- Not included: Cardano, Polkadot, TON, Algorand, Hedera, Wanchain, and BIP38 keys of the EC-multiply kind.

## 0.4 - more proof
- Published vectors for the 170 networks that are only compared with the older tool.
- A website copy for introduction, practice and download.

## 0.5 - real devices
- Chrome, Firefox and Samsung Internet on Android, Safari on iPhone, keyboard and screen readers.

## 1.0 - public release
- Signed release tag and published SHA-256.
- Review by at least one independent person with cryptography experience.
- Until then the README keeps saying that no independent audit has been done.
