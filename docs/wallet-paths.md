# Where the wallet paths come from

Read on 24 December 2026 in the wallets' own code. `I` counts addresses, `C` is 0 (receive) or 1 (change). The standard paths (44, 49, 84, 86) are not repeated here.

A path in this list is one the wallet used at that commit. Other versions may differ. Only the Solana forms of Sollet, Exodus and the command line tool and the search itself have tests; the wallets were not run.

| Network | Path | Shown as | Source and commit |
| --- | --- | --- | --- |
| Bitcoin and its family | `m/0'/C/I`, also accounts 1 and up | BRD, Hodl Wallet or MultiBit HD | [breadwallet-core](https://github.com/breadwallet/breadwallet-core/blob/73566cb79f753954eccbf07d5ab25ca54741198e/support/BRBIP32Sequence.c), [multibit-hd](https://github.com/Multibit-Legacy/multibit-hd/tree/24a12b199a0103a5d8a5a3e4616362bf653993d8), [hodl-wallet-ios](https://github.com/hodlwallet/hodl-wallet-ios/tree/59e4eced7ed446b3527cfbbb8f77511fe9689809); further accounts as in Electrum's list |
| Bitcoin and its family | `m/0'/C'/I'` | Old Bitcoin Core | [bitcoin](https://github.com/bitcoin/bitcoin/blob/f53ba7ee780a5d49b8bdaf0339c8a8c40fd2f55b/src/wallet/scriptpubkeyman.cpp) |
| Bitcoin | `m/84'/0'/2147483644'` to `2147483646'`, and `m/44'`, `49'`, `84'/0'/2147483647'` | Samourai | [Electrum's wallet list](https://github.com/spesmilo/electrum/blob/397b390ddacdd891c4f7a284ee15598bde53299e/electrum/bip39_wallet_formats.json) |
| Ethereum family | `m/44'/60'/0'/I` | Old Ledger | [ledger-live](https://github.com/LedgerHQ/ledger-live/blob/0bf4816e536da0e1dbc1d2d3c1bf263ce0516114/libs/ledger-wallet-framework/src/derivation.ts) |
| Ethereum family | `m/44'/60'/160720'/0'/I` | Old Ledger for Ethereum Classic | ledger-live, same file; [etherwallet](https://github.com/kvhnuke/etherwallet/blob/9623a34d7bcd9892140d3d8f02745eade14e7415/app/scripts/controllers/decryptWalletCtrl.js) |
| Ethereum family | `m/0'/0'/0'/I` | SingularDTV | etherwallet, same file |
| Ethereum family | `m/44'/1'/0'/0/I` | Testnet path | [MyCrypto](https://github.com/MyCryptoHQ/wallets/blob/d92975d4a07217cfe7354725f41e9d27b35b0466/src/dpaths.ts) |
| Ethereum family | `m/44'/coin'/0'/0/I` with the coin number of every Ethereum-like network of the page, Celo's 52752 and Hedera's 3030 | Path of another Ethereum-like network | The page's own network list; Celo from [Trust Wallet Core](https://github.com/trustwallet/wallet-core/blob/71059267f03eaf5f4024da36aa9717857ebdadc7/registry.json) |
| Solana | `m/501'/I'/0/0`, a BIP32 key used as an ed25519 key | Old Sollet | [spl-token-wallet](https://github.com/project-serum/spl-token-wallet/blob/125d59f12b19db1a8df0d3894643756c1b62f0bf/src/utils/walletProvider/localStorage.js) |
| Solana | `m/44'/501'/I'/0/0`, a BIP32 key used as an ed25519 key | Exodus | The path from [Exodus's own help](https://www.exodus.com/support/en/articles/8598933-derivation-paths-in-exodus) (read on 26 December 2026); the kind of key from a [public example](https://gist.github.com/xianwen/00859c94b5877d3b8a022c1960a35685), because Exodus does not publish it. Not compared with the wallet itself |
| Solana | no path (first 32 bytes of the seed), and `m/44'/501'` | Solana command line tool | [solana](https://github.com/solana-labs/solana/blob/7700cb3128c1f19820de67b81aa45d18f73d2ac0/sdk/src/signer/keypair.rs) |
| Hedera | `m/44'/3030'/0'/0'/I'` (ed25519), `m/44'/3030'/0'/0/I` (the second key of a wallet, which has an Ethereum-like address) | Standard; the second under Ethereum | @hiero-ledger/cryptography as in [@hashgraph/sdk](https://github.com/hiero-ledger/hiero-sdk-js) 2.81.0, `Mnemonic` |
| Hedera | `m/44'/3030'/0'/0'` | Trust Wallet | Found from the published vector of Trust Wallet Core, whose answer has one step less than the standard |
| Tezos | `m/44'/1729'/I'`, `/0'/I'`, `/I'/0'/0'`, `/0'/0'/I'` | Another form on this network | ledger-live, same file |
| NEAR | `m/44'/397'/0'/0'/I'` | Ledger Live | ledger-live, same file |
| ICON | `m/44'/4801368'/0'/0'/I'` | Ledger Live | ledger-live, same file |
| Filecoin | `m/44'/1'/0'/0/I` | Old Glif | ledger-live, same file |

## Corrected

The old Sollet path was searched as `m/501'/I'/0'/0'` with SLIP-0010 keys. Sollet's code derives `m/501'/I'/0/0` with BIP32. Both are searched now.

Electrum, Cardano, Algorand, Polkadot, Kusama and TON have rules of their own: see `other-words.md`.

## Not covered

Wallets with keys shared between phone and server. Multisignature wallets have a task of their own, see `multisig.md`.
