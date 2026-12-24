# Words and networks with rules of their own

Read on 24 December 2026. The cryptography is in `vendor/` (versions in `vendor/VERSIONS.txt`); the published examples are in `test/vectors.js`. No wallet was run and no real funds were moved.

## Words that are not BIP39

| Words | How they are opened | Source |
| --- | --- | --- |
| Electrum, from version 2 | Recognized by Electrum's "Seed version" mark. Legacy `m/C/I`, SegWit `m/0'/C/I` | [electrum](https://github.com/spesmilo/electrum/tree/397b390ddacdd891c4f7a284ee15598bde53299e), `mnemonic.py` |
| Electrum, before 2014 | Own list of 1626 words, 12 or 24 words | electrum, `old_mnemonic.py`, `keystore.py` |
| TON, 24 words | One key, with or without a TON password | [@ton/crypto](https://github.com/ton-org/ton-crypto), [@ton/ton](https://github.com/ton-org/ton) 16.3.0 |
| Algorand, 25 words | One key; the last word is a check | [js-algorand-sdk](https://github.com/algorand/js-algorand-sdk) |

These checks are short, so a phrase can by chance be valid in two ways. The search then tries each way.

## Networks

| Network | How keys are made | Checked with |
| --- | --- | --- |
| Cardano | From the entropy of the words ([CIP-3](https://github.com/cardano-foundation/CIPs/tree/master/CIP-0003), [CIP-1852](https://github.com/cardano-foundation/CIPs/tree/master/CIP-1852)). Trezor (24 words) and Ledger differ | Trust Wallet Core and Trezor's test data |
| Polkadot, Kusama | sr25519 from the entropy, with `//name` paths. Ledger uses ed25519 | subkey's README and Zondax's Ledger tests |
| Algorand | `m/44'/283'/I'/0'/0'` (SLIP-0010). Ledger has its own way | Zondax's Ledger tests. The path without Ledger has no published example here |
| TON | `m/44'/607'/I'` (SLIP-0010), or 24 TON words. The address depends on the wallet version | Trust Wallet Core; for TON words the answers of @ton/ton |

## Backups in parts

- **SLIP39**: [slip39-js](https://github.com/ilap/slip39-js), all 45 vectors of [python-shamir-mnemonic](https://github.com/trezor/python-shamir-mnemonic). A Trezor uses the joined secret directly as the seed. Parts made here from BIP39 words hold the entropy of those words, so a Trezor would open another wallet from them.
- **Seed XOR**: [Coldcard's description](https://github.com/Coldcard/firmware/blob/8ba875bd8c253572133be3b560c5309b1b1dcafc/docs/seed-xor.md) and its 24-word example. A missing part cannot be noticed.

## Not covered

Electrum words with 2FA, Aezeed (LND), Daedalus addresses that start with `Ddz`, Algorand accounts of the newer ARC-52 kind, and Ledger's own recovery service.
