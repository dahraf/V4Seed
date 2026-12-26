# Multisig wallets

The task works with public keys only and refuses private ones. It covers Bitcoin and its testnet.

| Read | Rules |
| --- | --- |
| Output descriptor | `sh`, `wsh` and `sh(wsh())` around `multi` or `sortedmulti`, with or without checksum: [BIP380](https://github.com/bitcoin/bips/blob/master/bip-0380.mediawiki), [BIP383](https://github.com/bitcoin/bips/blob/master/bip-0383.mediawiki). Steps `/0/*`, `/<0;1>/*` ([BIP389](https://github.com/bitcoin/bips/blob/master/bip-0389.mediawiki)) and `/**` ([BIP129](https://github.com/bitcoin/bips/blob/master/bip-0129.mediawiki)) |
| JSON with a `descriptor` field | The descriptor inside |
| Text file with `Policy`, `Format`, `Derivation` and `fingerprint: xpub` | The kind Coldcard and BlueWallet save. Keys sorted, addresses at `/0/*` and `/1/*` |
| Bare xpub, Ypub or Zpub of each signer | Keys sorted, addresses at `/0/*` and `/1/*`. The visitor says how many signatures are needed |

Checked with the published wallets of BIP67 and BIP129 and the checksum of BIP380 (`MULTISIG` in `test/vectors.js`), and once with 200 random wallets against `@scure/btc-signer` 2.5.0: all 200 addresses were equal.

## Not covered

Signing, Taproot multisig (`multi_a`, MuSig2), miniscript with time locks, other coins, and wallets with 2FA such as Electrum's. Not yet compared with a real wallet's exported file.
