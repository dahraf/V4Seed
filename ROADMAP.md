# Roadmap

Each stage ships only when its tests pass.

## 0.1 - current
Harmony and Ethereum paths, one file, Persian and English, offline lock.

## 0.2 - more networks
- Networks that share Ethereum's address format: Ethereum Classic (61), VeChain (818), Tomo/Viction (889) and others. Take each coin type from Trust Wallet Core's `registry.json` and test it against Wallet Core's own address vectors.
- Suggest BIP39 words while typing, from the built-in list only.

## 0.3 - other address formats
- Bitcoin (BIP44, 49, 84, 86), Litecoin, Dogecoin, Tron, Cosmos-style, Solana.
- Official test vectors for each one before it appears in the page.

## 0.4 - real devices
- Manual checks on Chrome, Firefox and Samsung Internet for Android, and Safari for iPhone.
- Keyboard and screen-reader checks.

## 1.0 - public release
- Signed release tag and published SHA-256.
- Review by at least one independent person with cryptography experience.
- Until then the README keeps saying that no independent audit has been done.
