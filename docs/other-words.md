# Words and networks with rules of their own

Read on 24 December 2026. The cryptography is in `vendor/` (versions in `vendor/VERSIONS.txt`); the published examples are in `test/vectors.js`. No wallet was run and no real funds were moved.

## Words that are not BIP39

| Words | How they are opened | Source |
| --- | --- | --- |
| Electrum, from version 2 | Recognized by Electrum's "Seed version" mark. Legacy `m/C/I`, SegWit `m/0'/C/I` | [electrum](https://github.com/spesmilo/electrum/tree/397b390ddacdd891c4f7a284ee15598bde53299e), `mnemonic.py` |
| Electrum, before 2014 | Own list of 1626 words, 12 or 24 words | electrum, `old_mnemonic.py`, `keystore.py` |
| TON, 24 words | One key, with or without a TON password | [@ton/crypto](https://github.com/ton-org/ton-crypto), [@ton/ton](https://github.com/ton-org/ton) 16.3.0 |
| Algorand, 25 words | One key; the last word is a check | [js-algorand-sdk](https://github.com/algorand/js-algorand-sdk) |
| Aezeed (LND), 24 words | Words of the BIP39 list, but locked with AEZ and a password. Version 0 only. Opens Bitcoin's paths `m/49'`, `m/84'` and `m/86'` with coin 0 | [aezeed](https://github.com/bitcoinjs/aezeed) and its copies of LND's examples; the cipher is [aez](https://github.com/bitcoinjs/aez) |
| Monero, 25 words; MyMonero, 13 words | Own list of 1626 words; the last word is a check. Only the first address (starts with 4), not subaddresses | [monero-python](https://github.com/monero-ecosystem/monero-python/tree/3f3a4cdc2a92a088172266d1916fbf2f59c23f2d) and its tests |
| Polyseed (Monero), 16 words | The lists of BIP39 in ten languages, three of them in another order; the first word is a check. May be locked with a password, which cannot be checked. Also holds the month the wallet was made. A passphrase that a wallet adds on its own (seed offset) is not covered | [polyseed](https://github.com/tevador/polyseed) for the format; examples and keys from [polyseed_dart](https://github.com/cake-tech/polyseed_dart) 0.0.8 and the crate polyseed-mirror 0.1.0 |

A SeedQR of [SeedSigner](https://github.com/SeedSigner/seedsigner/blob/dev/docs/seed_qr/README.md) is not another kind of words: four digits for each English BIP39 word, counted from 0. Its digits can be pasted in the field for the words, and the details of a phrase show them. The binary kind, CompactSeedQR, is not read.

## Secrets of XRP that are not words

"Convert a key" reads the eight groups of numbers of Xaman ([XLS-12](https://xls.xrpl.org/xls/XLS-0012-secret-numbers.html)) and the family seed that starts with `s`. Both are 16 bytes. They open two accounts, one on secp256k1 and one on ed25519, and programs differ: older ones take the first, version 4 of [@xrplf/secret-numbers](https://www.npmjs.com/package/@xrplf/secret-numbers) the second. So both are shown. A seed that starts with `sEd` names ed25519. Compared with ripple-keypairs 4.0.0 on 200 random secrets, no difference.

The sixth digit of a group does not notice every mistake: in the fifth group it is always 0. An account whose master key was replaced ("regular key") cannot be recognised here.

## Checks by chance

These checks are short, so a phrase can by chance be valid in two ways. The search then tries each way.

## Networks

| Network | How keys are made | Checked with |
| --- | --- | --- |
| Cardano | From the entropy of the words ([CIP-3](https://github.com/cardano-foundation/CIPs/tree/master/CIP-0003), [CIP-1852](https://github.com/cardano-foundation/CIPs/tree/master/CIP-1852)). Trezor (24 words) and Ledger differ | Trust Wallet Core and Trezor's test data |
| Polkadot, Kusama | sr25519 from the entropy, with `//name` paths. Ledger uses ed25519 | subkey's README and Zondax's Ledger tests |
| Algorand | `m/44'/283'/I'/0'/0'` (SLIP-0010). Ledger has its own way | Trust Wallet Core; Zondax's tests for Ledger |
| TON | `m/44'/607'/I'` (SLIP-0010), or 24 TON words. The address depends on the wallet version | Trust Wallet Core; for TON words the answers of @ton/ton |
| Bittensor | As Polkadot, with the general address number 42 | subkey's README |
| Acala, Polymesh | As Polkadot. Only the ed25519 way of Trust Wallet has a published example here | Trust Wallet Core |
| Monero | Only from Monero's own words | monero-python |
| Decred, Nervos, Internet Computer, NULS, Nimiq, Aion, Aeternity, Oasis, Pactus, Ronin, eCash, Qtum, Flux, ZetaChain, Bluzelle, Crescent, Comdex, Sommelier, Umee, Mars Hub, Quasar | The path and address form of Trust Wallet. Other wallets of these networks may use other paths | [Trust Wallet Core](https://github.com/trustwallet/wallet-core/blob/71059267f03eaf5f4024da36aa9717857ebdadc7/swift/Tests/CoinAddressDerivationTests.swift) |

Decred keys are shown in hex, because Decred's own WIF form was not checked. A search for Polygon, Base, Avalanche C-Chain and similar networks leads to Ethereum: they use the same addresses and keys.

## Backups in parts

- **SLIP39**: [slip39-js](https://github.com/ilap/slip39-js), all 45 vectors of [python-shamir-mnemonic](https://github.com/trezor/python-shamir-mnemonic). A Trezor uses the joined secret directly as the seed. Parts made here from BIP39 words hold the entropy of those words, so a Trezor would open another wallet from them.
- **Seed XOR**: [Coldcard's description](https://github.com/Coldcard/firmware/blob/8ba875bd8c253572133be3b560c5309b1b1dcafc/docs/seed-xor.md) and its 24-word example. A missing part cannot be noticed.

## Not covered

Electrum words with 2FA, funds inside Lightning channels (they need LND's channel backup), Monero subaddresses, Daedalus addresses that start with `Ddz`, Algorand accounts of the newer ARC-52 kind, and Ledger's own recovery service.
