# How the 281 networks were checked

Checked on 24 December 2026. Three levels, which the page shows next to each network:

1. **Published vector (112).** A published phrase, path and address give the same answer. See `test/vectors.js`.
2. **Project's own code (126).** The address prefix and the private key (WIF) prefix equal those in the project's source code. Where the page offers SegWit, its prefixes are equal too. This does not prove the derivation path. The values and exact commits are in `test/sources.json`, and a test compares them.
3. **Older tool only (43).** The same output as [iancoleman/bip39](https://github.com/iancoleman/bip39) 0.5.6. For these no source was found that clearly belongs to the project, its code was gone or said something else, or the format needs another kind of check.

A program read the values, and the repositories were chosen by hand from names, owners and content. Some projects are abandoned, and nobody from them confirmed the choice.

Stacks, Kaspa and Hedera were added on 26 December 2026. Besides their published vectors, 600 answers for 60 made-up phrases and keys were compared with @stacks/wallet-sdk 7.8.0, kaspa-wasm 0.13.0 and @hashgraph/sdk 2.81.0, without a difference. Kaspa's old web and KDX wallets (coin number 972) and its addresses for ECDSA keys are not covered.

## Corrected mistakes of the older tool

| Network | Was | Is now, as in the project's code |
| --- | --- | --- |
| Bitcoin Atom | SegWit addresses `atom1…` | `bca1…` |
| Bitcore | SegWit addresses `bitcore1…` | `btx1…` |
| Litecoin Testnet | SegWit `litecointestnet1…`, wrapped `2…` | `tltc1…`, wrapped with prefix 58 |
| Dogecoin Testnet | Offered SegWit addresses | Not offered: Dogecoin's code has no SegWit prefix |
| Aryacoin, Auroracoin, Defcoin, Einsteinium | WIF prefix 151, 151, 158, 161 | 176 |
| Bata | WIF prefix 164 | 188 |
| Gulden | WIF prefix 98 | 166 |
| Kobocoin | WIF prefix 163 | 153 |
| Okcash | WIF prefix 3 | 183 |
| Smileycoin | WIF prefix 5 | 153 |
| Slimcoin, Slimcoin Testnet | WIF prefix 70, 87 | 191, 239 |
| Stratis Testnet | WIF prefix 191 | 193 |

A wrong WIF prefix does not change the address or the key itself, but the project's own wallet refuses to import it. Older versions of some wallets used 128 plus the address prefix; a key shown in hex works for both.

## Known differences left as they are

- **Extended keys.** The code of BlackCoin, Clams, Digitalcoin, LitecoinZ, NewYorkCoin, Ritocoin, Safecoin, Solarcoin, Stratis, Stratis Testnet, Sugarchain Testnet, Verge and Xuez uses another prefix for xprv and xpub than this page. Addresses and WIF keys are not affected.
- **Derivation paths.** The number in the path stays as in the older tool, so that funds made with it are found. For some coins the [SLIP-44 list](https://github.com/satoshilabs/slips/blob/master/slip-0044.md) gives that number to another coin: Cryptoescudo (111), Energi (204), ExchangeCoin (0), GCRCoin (79), Salus and Slimcoin (63), Thought (1618). A wallet of those coins may use another path. Try **I do not know** or a path of your own.

## Sources

Litecoin's code reads two prefixes for wrapped addresses on its testnet, 196 and 58, and writes 58. The test uses 58.

| Network | Code | Address prefix | WIF prefix | SegWit |
| --- | --- | --- | --- | --- |
| Asiacoin | [AsiaCoin/AsiaCoinFix](https://github.com/AsiaCoin/AsiaCoinFix/blob/0254e1eb545364ee463e081833f281c509351ada/src/base58.h) | 23 | 151 |  |
| Adcoin | [adcoin-project/AdCoin-old](https://github.com/adcoin-project/AdCoin-old/blob/ab202457b17ec7014e0afc862edfc3f6da88fb67/src/chainparams.cpp) | 23 | 176 |  |
| Argoneum | [Argoneum/argoneum](https://github.com/Argoneum/argoneum/blob/5c18f9d8551c9dff9e3dcf56e83c66021e291b72/src/chainparams.cpp) | 50 | 191 |  |
| ANON | [anonymousbitcoin/anon](https://github.com/anonymousbitcoin/anon/blob/ca3bf29cf625c00dc55dc687f3b6f5a1a993f7d8/src/chainparams.cpp) | 1410 | 128 |  |
| Aryacoin | [Aryacoin/Aryacoin](https://github.com/Aryacoin/Aryacoin/blob/ff8af6d1ff3ce9aa227270f06a75066ed531626c/src/chainparams.cpp) | 23 | 176 | aya |
| Auroracoin | [aurarad/Auroracoin](https://github.com/aurarad/Auroracoin/blob/150c14c8975ff4110ad7aace214c7d1bd26ab540/src/chainparams.cpp) | 23 | 176 | aur |
| Axe | [AXErunners/axe](https://github.com/AXErunners/axe/blob/ec11e42c4e1a41b7caa71803c6187acec97ebcf4/src/chainparams.cpp) | 55 | 204 |  |
| Bitcoin Atom | [bitcoin-atom/bitcoin-atom](https://github.com/bitcoin-atom/bitcoin-atom/blob/bf50f93ae11893e28e12ea0a5b06b9284b1b0fe9/src/chainparams.cpp) | 23 | 128 | bca |
| Belacoin | [TheAmbiaFund/Belacoin](https://github.com/TheAmbiaFund/Belacoin/blob/8767fe49855a2265fe5ed687ac90fb6c401d847d/src/base58.h) | 25 | 153 |  |
| Bitcoin Green | [bitcoin-green/bitgreenold](https://github.com/bitcoin-green/bitgreenold/blob/0fa57d4106f9ea0ca24eb527ccdae5af7cba4ce4/src/chainparams.cpp) | 38 | 46 |  |
| BlackCoin | [CoinBlack/blackcoin-more](https://github.com/CoinBlack/blackcoin-more/blob/ddde56b9eabe58a9e760b1fd9e4240793a946e77/src/kernel/chainparams.cpp) | 25 | 153 | blk |
| Blocknode | [blocknodetech/blocknode](https://github.com/blocknodetech/blocknode/blob/5cdda801056b968c4f940c68fc6b3566b108a5cd/src/chainparams.cpp) | 25 | 75 |  |
| Bolivarcoin | [BOLI-Project/BolivarCoin](https://github.com/BOLI-Project/BolivarCoin/blob/21eebfb1f1b301bc443721513b469dc51b7d3347/src/chainparams.cpp) | 85 | 213 |  |
| Britcoin | [britcoin3/britcoin3.3](https://github.com/britcoin3/britcoin3.3/blob/fbbc2eb014e37379722bb0951577b7e0ea67570c/src/base58.h) | 25 | 153 |  |
| Bitsend | [LIMXTEC/BitSend](https://github.com/LIMXTEC/BitSend/blob/23102048a50646c8929e131fa11395cc7c686c5a/src/chainparams.cpp) | 102 | 204 | bsd |
| BitcoinSV | [bitcoin-sv/bitcoin-sv](https://github.com/bitcoin-sv/bitcoin-sv/blob/6504a3aff65ba97c0f6c80962b033e35ecbfed4b/src/chainparams.cpp) | 0 | 128 |  |
| Bata | [BTA-BATA/BATA-old](https://github.com/BTA-BATA/BATA-old/blob/96dfa1f0f46424bc96c221a73cb147093882046a/src/chainparams.cpp) | 25 | 188 |  |
| Bitcoin RegTest | [bitcoin/bitcoin](https://github.com/bitcoin/bitcoin/blob/f53ba7ee780a5d49b8bdaf0339c8a8c40fd2f55b/src/kernel/chainparams.cpp) | 111 | 239 | bcrt |
| Bitcoin Private | [BTCPrivate/BitcoinPrivate-legacy](https://github.com/BTCPrivate/BitcoinPrivate-legacy/blob/70282894fcd3b1560adf9b36c9b4b74baaf5996e/src/chainparams.cpp) | 4901 | 128 |  |
| Bitcoin Private Testnet | [BTCPrivate/BitcoinPrivate-legacy](https://github.com/BTCPrivate/BitcoinPrivate-legacy/blob/70282894fcd3b1560adf9b36c9b4b74baaf5996e/src/chainparams.cpp) | 6487 | 239 |  |
| Bitcoinz | [btcz/bitcoinz](https://github.com/btcz/bitcoinz/blob/a25305eec6cd18d4f5b61f67c655743503093b1f/src/chainparams.cpp) | 7352 | 128 |  |
| BitCloud | [LIMXTEC/Bitcloud](https://github.com/LIMXTEC/Bitcloud/blob/53b26cd4bdea84ff6d9943632b0ea44d7054f5c0/src/chainparams.cpp) | 25 | 153 |  |
| Bitcore | [LIMXTEC/BitCore](https://github.com/LIMXTEC/BitCore/blob/73fd5abeae154483854b53a97216a61a616ebc74/src/chainparams.cpp) | 3 | 128 | btx |
| Cannacoin | [Cannacoin-Project/Cannacoin](https://github.com/Cannacoin-Project/Cannacoin/blob/0eb7a9abaea5e5a59b74fb978e2df0c333ce20e4/src/base58.h) | 28 | 156 |  |
| Canadaecoin | [Canada-eCoin/eCoinCore](https://github.com/Canada-eCoin/eCoinCore/blob/0a6b8bfa6b38c703f20b26120fa340eb51414c72/src/chainparams.cpp) | 28 | 156 | cdn |
| Clams | [nochowderforyou/clams](https://github.com/nochowderforyou/clams/blob/ac5c8cc04661eb181cda8651e931fcda3ad11a00/src/chainparams.cpp) | 137 | 133 |  |
| Clubcoin | [BitClubDev/ClubCoin](https://github.com/BitClubDev/ClubCoin/blob/354fbbea61c4d7c1beeda00e50f06ba9ffa9a270/src/chainparams.cpp) | 28 | 153 |  |
| Compcoin | [compcoinproof/CompCoin](https://github.com/compcoinproof/CompCoin/blob/614cd2bf146ff4d6b65e372905824f66b0d967ce/src/base58.h) | 28 | 156 |  |
| CPUchain | [cpuchain/cpuchain](https://github.com/cpuchain/cpuchain/blob/1c055a902573bf9b0fbd440695f7235d93d5127e/src/kernel/chainparams.cpp) | 28 | 128 | cpu |
| Crave | [Crave-Project/Crave-NG](https://github.com/Crave-Project/Crave-NG/blob/b3ef37b9bc492d2cccda3afe4c9b962056c3765a/src/chainparams.cpp) | 70 | 153 |  |
| CranePay | [cranepay/cranepay-core](https://github.com/cranepay/cranepay-core/blob/9536611322ded14492ce4af778e432fbd851d364/src/chainparams.cpp) | 28 | 123 | cp |
| Dash Testnet | [dashpay/dash](https://github.com/dashpay/dash/blob/be074308605835bf80b866a1e7ed0e090ad4b2a7/src/kernel/chainparams.cpp) | 140 | 239 |  |
| Defcoin | [mspicer/Defcoin](https://github.com/mspicer/Defcoin/blob/1f56b05426ed7069b633afe66e877fdd4f46b08f/src/chainparams.cpp) | 30 | 176 |  |
| Digitalcoin | [DGCDev/digitalcoin](https://github.com/DGCDev/digitalcoin/blob/1f964fb0493f3ea1008dd6ca0f7ef986d1835865/src/chainparams.cpp) | 30 | 158 |  |
| DIVI | [DiviProject/Divi](https://github.com/DiviProject/Divi/blob/9e2f76c4408380e72f6e369fff3882ed13667a42/divi/src/chainparams.cpp) | 30 | 212 |  |
| DIVI Testnet | [DiviProject/Divi](https://github.com/DiviProject/Divi/blob/9e2f76c4408380e72f6e369fff3882ed13667a42/divi/src/chainparams.cpp) | 139 | 239 |  |
| Denarius | [metaspartan/denarius](https://github.com/metaspartan/denarius/blob/fac80b73e59d59a978c1ce40bd86952e95b16c11/src/base58.h) | 30 | 158 |  |
| Dogecoin Testnet | [dogecoin/dogecoin](https://github.com/dogecoin/dogecoin/blob/13ab626ec4d18fdf4e6c82eac8b84e8831cbc667/src/chainparams.cpp) | 113 | 241 |  |
| Ecoin | [ecoinclub/ecoin](https://github.com/ecoinclub/ecoin/blob/0a39bf109e59837d66d99c4f774ab09f6f33d567/src/base58.h) | 92 | 220 |  |
| Edrcoin | [EDRCoin/EDRcoin-src](https://github.com/EDRCoin/EDRcoin-src/blob/4b9cafa0b8c681c94d8942dce565dd3ef7705877/src/base58.h) | 93 | 221 |  |
| Egulden | [Electronic-Gulden-Foundation/egulden](https://github.com/Electronic-Gulden-Foundation/egulden/blob/15fd73f772e301f86c426b9d872ae7ec555b801b/src/chainparams.cpp) | 48 | 176 |  |
| Einsteinium | [emc2foundation/einsteinium](https://github.com/emc2foundation/einsteinium/blob/8d988f05a5ccafed5cf4c16493ef30cf3125f7a9/src/chainparams.cpp) | 33 | 176 |  |
| Europecoin | [EuropecoinEUORG/Europecoin-V3](https://github.com/EuropecoinEUORG/Europecoin-V3/blob/cd75cae731e037632ab7f0fcbe7ab557eec64640/src/chainparams.cpp) | 33 | 168 |  |
| FIX | [NewCapital/FIX-Core](https://github.com/NewCapital/FIX-Core/blob/34f85eef95597e5004c45deac08bb97b2dbb85f7/src/chainparams.cpp) | 35 | 60 |  |
| FIX Testnet | [NewCapital/FIX-Core](https://github.com/NewCapital/FIX-Core/blob/34f85eef95597e5004c45deac08bb97b2dbb85f7/src/chainparams.cpp) | 76 | 237 |  |
| Fujicoin | [fujicoin/fujicoin-22.0](https://github.com/fujicoin/fujicoin-22.0/blob/acdf52ee4b54ba24e904fb2ed0cb578b2d755e48/src/chainparams.cpp) | 36 | 164 | fc |
| Firstcoin | [firstcoinofficial/firstcoin](https://github.com/firstcoinofficial/firstcoin/blob/8088d7295121b3279d4cf0b8ac271d99a3196cbb/src/base58.h) | 35 | 163 |  |
| Feathercoin | [FeatherCoin/Feathercoin](https://github.com/FeatherCoin/Feathercoin/blob/d091d80b8b8eb0ac8cf9f8915b85d5b2eaf2aaca/src/chainparams.cpp) | 14 | 142 | fc |
| GameCredits | [gamecredits-project/GameCredits](https://github.com/gamecredits-project/GameCredits/blob/5e0fdbb22a6c150ee71f605ab872f99ca2496feb/src/chainparams.cpp) | 38 | 166 |  |
| Gobyte | [gobytecoin/gobyte](https://github.com/gobytecoin/gobyte/blob/b2241c32a2b918facca33f30f5cf205ba164eee7/src/chainparams.cpp) | 38 | 198 |  |
| Gridcoin | [gridcoin-community/Gridcoin-Research](https://github.com/gridcoin-community/Gridcoin-Research/blob/42a505cbb1451deb91b6ec0256cfb5c8aca80d0f/src/chainparams.cpp) | 62 | 190 |  |
| Groestlcoin Testnet | [Groestlcoin/groestlcoin](https://github.com/Groestlcoin/groestlcoin/blob/f5424fa98c9a2848f3f360392e4e3dda4a301558/src/kernel/chainparams.cpp) | 111 | 239 | tgrs |
| Hush (Legacy) | [MyHush/hush](https://github.com/MyHush/hush/blob/7ec15c6cf958bc44b386f96f5c5afbf832f9fda8/src/chainparams.cpp) | 7352 | 128 |  |
| Hush3 | [hushmirror/hush3](https://github.com/hushmirror/hush3/blob/d8481722ad2784f4197de45ea67e596ba0c50c12/src/chainparams.cpp) | 60 | 188 |  |
| Insane | [CryptoCoderz/INSN](https://github.com/CryptoCoderz/INSN/blob/c83dfd76eb5a21bd1a0c1ec0c0839b98dc8681e3/src/chainparams.cpp) | 102 | 55 |  |
| Iop | [Internet-of-People/iop-blockchain](https://github.com/Internet-of-People/iop-blockchain/blob/6f43ca5d66534aad5a17daddd5e43eae895468a4/src/chainparams.cpp) | 117 | 49 |  |
| Ixcoin | [IXCore/IXCoin](https://github.com/IXCore/IXCoin/blob/2453f1eb5ebe4b613c28dcdfdb588fae2953bfd3/src/chainparams.cpp) | 138 | 128 |  |
| Jumbucks | [jyap808/jumbucks](https://github.com/jyap808/jumbucks/blob/3aa0af1b72b30f5cbbaa20c2f9a5bd8658f2170f/src/base58.h) | 43 | 171 |  |
| Kobocoin | [kobocoin/Kobocoin](https://github.com/kobocoin/Kobocoin/blob/962c26a4495c5df0f6a9659a7b5c9ad1a17332af/src/chainparams.cpp) | 35 | 153 |  |
| Library Credits | [lbryio/lbrycrd](https://github.com/lbryio/lbrycrd/blob/71fc94b1dea1c7818f84a09832ec3db736481e0f/src/chainparams.cpp) | 85 | 28 | lbc |
| Litecoincash | [litecoincash-project/litecoincash](https://github.com/litecoincash-project/litecoincash/blob/cf67257a008252ed283de4538bb5e4582036aaab/src/chainparams.cpp) | 28 | 176 | lcc |
| Landcoin | [landcoin-ldc/landcoin](https://github.com/landcoin-ldc/landcoin/blob/8f47d17dfe6a55b8fafec69ee88c91278ab69cbc/src/chainparams.cpp) | 48 | 176 |  |
| Linx | [linX-project/linX](https://github.com/linX-project/linX/blob/4f8952fd1d658081329d2ff824c55ad0d55d0a0b/src/base58.h) | 75 | 203 |  |
| Lkrcoin | [LKRcoin/lkrcoin](https://github.com/LKRcoin/lkrcoin/blob/4c97d7551a37ecf05ed7a2858e5bac8afb163905/src/base58.h) | 48 | 176 |  |
| Litecoin Testnet | [litecoin-project/litecoin](https://github.com/litecoin-project/litecoin/blob/1d639849d0e88e0b0f971d0bdaab9035ff0d4160/src/chainparams.cpp) | 111 | 239 | tltc |
| LitecoinZ | [litecoinz-core/litecoinz](https://github.com/litecoinz-core/litecoinz/blob/9d375679009f60e7e443fd50b305f35f9fd3c14c/src/chainparams.cpp) | 2739 | 128 | ltz |
| Maza | [MazaCoin/maza](https://github.com/MazaCoin/maza/blob/03e8f72746757b603d9855d3130cbffcd5100430/src/chainparams.cpp) | 50 | 224 | maza |
| Megacoin | [LIMXTEC/Megacoin](https://github.com/LIMXTEC/Megacoin/blob/2cfad2e904b6394bd7b2e5aba75c588cf589b27a/src/chainparams.cpp) | 50 | 178 | mec |
| Minexcoin | [minexcoin/minexcoin](https://github.com/minexcoin/minexcoin/blob/d58fc01c289a677b58f667b65942a1ff0bb0ad1e/src/chainparams.cpp) | 75 | 128 |  |
| Navcoin | [navcoin/navcoin-core](https://github.com/navcoin/navcoin-core/blob/baf2287239a1b8f69445c959e28737276f9d68a6/src/chainparams.cpp) | 53 | 150 |  |
| Neoscoin | [neoscoin/neos-classic](https://github.com/neoscoin/neos-classic/blob/6f86de1450775aba45f4caef24e6ff0bc8c66826/src/chainparams.cpp) | 53 | 177 |  |
| NIX Platform | [NixPlatform/NixCore](https://github.com/NixPlatform/NixCore/blob/3ed3d628b0dd717710f8c4d3421643fecbd77bf5/src/chainparams.cpp) | 38 | 128 | nix |
| Gulden | [Gulden/gulden-official](https://github.com/Gulden/gulden-official/blob/5a3896fbe7ece9754949a730c54fb4e1936d6e3b/src/chainparams.cpp) | 38 | 166 |  |
| Namecoin | [namecoin/namecoin-core](https://github.com/namecoin/namecoin-core/blob/a3b1241b936c509398bd7c340c17bb4d1af07e0a/src/kernel/chainparams.cpp) | 52 | 180 | nc |
| Energi | [energicryptocurrency/gen2-energi](https://github.com/energicryptocurrency/gen2-energi/blob/c9af4a435cc5ac56ae59cc4d7baf1ad3bc06d972/src/chainparams.cpp) | 33 | 106 |  |
| Neurocoin | [neurocoin/neurocoin](https://github.com/neurocoin/neurocoin/blob/481b5880b550bb45c34e028a186515776bd0ed30/src/base58.h) | 53 | 181 |  |
| Novacoin | [CryptoManiac/novacoin](https://github.com/CryptoManiac/novacoin/blob/f1cc3f2b7b56686389a1deeaf0c7868a019d840e/src/base58.h) | 8 | 136 |  |
| Newyorkc | [NewYorkCoinNYC/newyorkcoin](https://github.com/NewYorkCoinNYC/newyorkcoin/blob/5353884cef4ea7b3a17c5f7e182db5b2e731c7f7/src/chainparams.cpp) | 60 | 188 |  |
| Okcash | [okcashpro/okcash-oldsrc-history](https://github.com/okcashpro/okcash-oldsrc-history/blob/f5bcf7b0f881acc363a30e477987d143ac3a305c/src/chainparams.cpp) | 55 | 183 |  |
| Omnicore | [OmniLayer/omnicore](https://github.com/OmniLayer/omnicore/blob/1c0ae8ae01ed79ae3715a16124e8acb98cb67800/src/chainparams.cpp) | 0 | 128 | bc |
| DeepOnion | [deeponion/deeponion](https://github.com/deeponion/deeponion/blob/4c952a844017125cb88727eae906362822e09993/src/chainparams.cpp) | 31 | 159 | dpn |
| Onixcoin | [onix-project/onixcoin](https://github.com/onix-project/onixcoin/blob/6d53222cf10066d34ce55ff4fa55b115295fda0c/src/base58.h) | 75 | 203 |  |
| Particl | [particl/particl-core](https://github.com/particl/particl-core/blob/f2682c25f4ac6e202f0361620717d6482916e628/src/kernel/chainparams.cpp) | 56 | 108 | pw |
| Phore | [phoreproject/Phore](https://github.com/phoreproject/Phore/blob/0e345720c8ae97398df91ccdfb9a87d9e99faaa9/src/chainparams.cpp) | 55 | 212 | ph |
| Pinkcoin | [Pink2Dev/Pink2](https://github.com/Pink2Dev/Pink2/blob/948dbb9e159afdbd329928af683d204c34ae8b8f/src/base58.h) | 3 | 131 |  |
| PIVX Testnet | [PIVX-Project/PIVX](https://github.com/PIVX-Project/PIVX/blob/21415de22c8b85b784e1e080cd1a6f78a4aa9b3b/src/chainparams.cpp) | 139 | 239 |  |
| Potcoin | [potcoin/Potcoin](https://github.com/potcoin/Potcoin/blob/24b987951186417af909a9cf1ea4da736e782c0f/src/base58.h) | 55 | 183 |  |
| Peercoin | [peercoin/peercoin](https://github.com/peercoin/peercoin/blob/5de7471cba3e0244fa31346639f50a25f0b101f1/src/kernel/chainparams.cpp) | 55 | 183 | pc |
| ProjectCoin | [projectcoincore/ProjectCoin](https://github.com/projectcoincore/ProjectCoin/blob/768f483a019b65ff8127714d7304e50c83d1536c/src/chainparams.cpp) | 55 | 117 |  |
| Pesobit | [pesobitph/pesobit-source](https://github.com/pesobitph/pesobit-source/blob/d8d271a41b643878d0015c0b8a045f8162585794/src/base58.h) | 55 | 183 |  |
| Reddcoin | [reddcoin-project/reddcoin](https://github.com/reddcoin-project/reddcoin/blob/aed6af74e77a70a22bab697fcd744cfc73bce4ac/src/chainparams.cpp) | 61 | 189 | rdd |
| Ritocoin | [RitoProject/Ritocoin](https://github.com/RitoProject/Ritocoin/blob/6950104b40ca6bec36ec98ea2046ea2fdcf4e92a/src/chainparams.cpp) | 25 | 139 |  |
| Safecoin | [SafeCoins/SafeCoin](https://github.com/SafeCoins/SafeCoin/blob/2f97b83ca83eb82a008a57bdf5756cea51db92c5/src/chainparams.cpp) | 61 | 189 |  |
| Scribe | [scribenetwork/scribe](https://github.com/scribenetwork/scribe/blob/42227b7b20d3c336f322f514148f61e0393ab8ed/src/chainparams.cpp) | 60 | 110 |  |
| ShadowCash | [shadowproject/shadow](https://github.com/shadowproject/shadow/blob/b961ca39bf5af3f88ea2af2b50f2b8ee77923881/src/chainparams.cpp) | 63 | 191 |  |
| ShadowCash Testnet | [shadowproject/shadow](https://github.com/shadowproject/shadow/blob/b961ca39bf5af3f88ea2af2b50f2b8ee77923881/src/chainparams.cpp) | 127 | 255 |  |
| Slimcoin | [slimcoin-project/Slimcoin](https://github.com/slimcoin-project/Slimcoin/blob/03db2063a0a19b613004b4d18a6fe53445801dac/src/base58.h) | 63 | 191 |  |
| Slimcoin Testnet | [slimcoin-project/Slimcoin](https://github.com/slimcoin-project/Slimcoin/blob/03db2063a0a19b613004b4d18a6fe53445801dac/src/base58.h) | 111 | 239 |  |
| Solarcoin | [onsightit/solarcoin](https://github.com/onsightit/solarcoin/blob/364c0b5cda5854f95d4b310c9e0805f96ca660f5/src/chainparams.cpp) | 18 | 146 |  |
| Salus | [saluscoin/salus](https://github.com/saluscoin/salus/blob/2bf32fd75ac6d7f0bf8d41cc86798ef1eb62418f/src/chainparams.cpp) | 63 | 191 |  |
| Smileycoin | [smileycoin/smileyCoin](https://github.com/smileycoin/smileyCoin/blob/204badcf54c9e2329b38fbf38d97d9803bb2fdfc/src/chainparams.cpp) | 25 | 153 |  |
| Stratis | [stratisproject/stratisX](https://github.com/stratisproject/stratisX/blob/f9ef7fbb76a385b207c92c3de1fecb31047e441a/src/chainparams.cpp) | 63 | 191 |  |
| Sugarchain | [sugarchain-project/sugarchain](https://github.com/sugarchain-project/sugarchain/blob/64bc05ccc1dc2dcd4db9e86715c14dee12be6460/src/chainparams.cpp) | 63 | 128 | sugar |
| Hempcoin | [hempcoin-project/THC](https://github.com/hempcoin-project/THC/blob/e7a0c7f548cfba9fc1ec1b7b75cb2a014888798c/src/base58.h) | 40 | 168 |  |
| Thought | [thoughtnetwork/thought](https://github.com/thoughtnetwork/thought/blob/ef1de5dc5df55876a9b258553bed0285769e5233/src/chainparams.cpp) | 7 | 123 |  |
| Toa | [toacoin/TOA](https://github.com/toacoin/TOA/blob/887b713fe0fa68e3405208ecd50b6db0075c5b95/src/base58.h) | 65 | 193 |  |
| Stratis Testnet | [stratisproject/stratisX](https://github.com/stratisproject/stratisX/blob/f9ef7fbb76a385b207c92c3de1fecb31047e441a/src/chainparams.cpp) | 65 | 193 |  |
| Sugarchain Testnet | [sugarchain-project/sugarchain](https://github.com/sugarchain-project/sugarchain/blob/64bc05ccc1dc2dcd4db9e86715c14dee12be6460/src/chainparams.cpp) | 66 | 239 | tugar |
| TWINS | [NewCapital/TWINS-Core](https://github.com/NewCapital/TWINS-Core/blob/50e3f477acf4ec5cfe8f83ebdefeef4e3cc95ccd/src/chainparams.cpp) | 73 | 66 |  |
| TWINS Testnet | [NewCapital/TWINS-Core](https://github.com/NewCapital/TWINS-Core/blob/50e3f477acf4ec5cfe8f83ebdefeef4e3cc95ccd/src/chainparams.cpp) | 76 | 237 |  |
| Unobtanium | [unobtanium-official/Unobtanium](https://github.com/unobtanium-official/Unobtanium/blob/54d68b08cddae640182da29a4ff75a6d2c0c755b/src/chainparams.cpp) | 130 | 224 |  |
| Ultimatesecurecash | [justinvforvendetta/UltimateSecureCash](https://github.com/justinvforvendetta/UltimateSecureCash/blob/4c2e1b61a84b6330eb116106d3f2e20e11445342/src/chainparams.cpp) | 68 | 191 |  |
| Vpncoin | [Bit-Net/VpnCoin](https://github.com/Bit-Net/VpnCoin/blob/c9e5c423ff42b96a8c70380318bc6df387a9e81c/src/base58.h) | 71 | 199 |  |
| Viacoin Testnet | [viacoin/viacoin](https://github.com/viacoin/viacoin/blob/86c938e7d63fab376818e8e0192a044a8da13d5b/src/kernel/chainparams.cpp) | 127 | 255 | tvia |
| Vivo | [vivocoin/vivo](https://github.com/vivocoin/vivo/blob/fa7eaae9dc540537a230c67b2e2906738ac4b170/src/chainparams.cpp) | 70 | 198 |  |
| Vertcoin | [vertcoin-project/vertcoin-core](https://github.com/vertcoin-project/vertcoin-core/blob/cfcd9698dc508c1d98e93ad46c2780e294c5402a/src/chainparams.cpp) | 71 | 128 | vtc |
| Wagerr | [wagerr/wagerr](https://github.com/wagerr/wagerr/blob/6bc216c12d4622a1b9e0ca3649a27dd22a9e1e5c/src/chainparams.cpp) | 73 | 199 |  |
| Artax | [artax-committee/Artax](https://github.com/artax-committee/Artax/blob/82c91d49d6c99bff64663889948663d8283a7f80/src/chainparams.cpp) | 23 | 151 | qc |
| Bitcoinplus | [bitcoinplusorg/xbcwalletsource](https://github.com/bitcoinplusorg/xbcwalletsource/blob/ff3be4a029e9f2a2b9ae0440c8a6ad39d4b51d89/src/chainparams.cpp) | 25 | 153 |  |
| Myriadcoin | [myriadteam/myriadcoin](https://github.com/myriadteam/myriadcoin/blob/35fa3b702864d9ac9e1fa257403f58b4f452fc3b/src/chainparams.cpp) | 50 | 178 | my |
| Xuez | [XUEZ/Xuez-Core](https://github.com/XUEZ/Xuez-Core/blob/7a6f0aa74f00bf0daf0919caf02c10c6b0c31887/src/chainparams.cpp) | 75 | 212 | xz |
| Verge | [vergecurrency/verge](https://github.com/vergecurrency/verge/blob/5db8ec45663f7248bfc568f9506e1e3610a14449/src/chainparams.cpp) | 30 | 158 | vg |
| Whitecoin Classic | [WhitecoinCore/whitecoin](https://github.com/WhitecoinCore/whitecoin/blob/25b08bbb0dc6de3ab72c806b02725e62d0a51bfb/src/chainparams.cpp) | 73 | 201 |  |
| Zcoin (rebranded to Firo) | [firoorg/firo](https://github.com/firoorg/firo/blob/001f74e4feb1e1f48da2975ce5b1da38a4949bc3/src/chainparams.cpp) | 82 | 210 |  |
| Zclassic | [ZclassicCommunity/zclassic](https://github.com/ZclassicCommunity/zclassic/blob/a174b1bf6e7eca2b7f56455f625106b94871a5b0/src/chainparams.cpp) | 7352 | 128 |  |
| Blocknode Testnet | [blocknodetech/blocknode](https://github.com/blocknodetech/blocknode/blob/5cdda801056b968c4f940c68fc6b3566b108a5cd/src/chainparams.cpp) | 85 | 137 |  |
