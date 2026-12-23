// Published vectors only. Each block names its source file and the commit it was copied from.

// Trust Wallet Core, commit 71059267f03eaf5f4024da36aa9717857ebdadc7.
// Phrase and addresses: swift/Tests/CoinAddressDerivationTests.swift
// Paths: registry.json (field derivation[0].path of each coin)
export const TRUST_PHRASE = 'shoot island position soft burden budget tooth cruel issue economy destroy above';
export const TRUST = [
  ['Harmony', "m/44'/1023'/0'/0/0", 'one12fk20wmvgypdkn59n4hq8e3aa5899xfx4vsu09'],
  ['Ethereum', "m/44'/60'/0'/0/0", '0x8f348F300873Fd5DA36950B2aC75a26584584feE'],
  ['Ethereum Classic', "m/44'/61'/0'/0/0", '0x078bA3228F3E6C08bEEac9A005de0b7e7089aD1c'],
  ['VeChain', "m/44'/818'/0'/0/0", '0x1a553275dF34195eAf23942CB7328AcF9d48c160'],
  ['Viction', "m/44'/889'/0'/0/0", '0xC74b6D8897cBa9A4b659d43fEF73C9cA852cE424'],
  ['Rootstock', "m/44'/137'/0'/0/0", '0xA2D7065F94F838a3aB9C04D67B312056846424Df'],
  ['Theta', "m/44'/500'/0'/0/0", '0x0d1fa20c218Fec2f2C55d52aB267940485fa5DA4'],
  ['ThunderCore', "m/44'/1001'/0'/0/0", '0x4b92b3ED6d8b24575Bf5ce4C6a86ED261DA0C8d7'],
  ['Callisto', "m/44'/820'/0'/0/0", '0x3E6FFC80745E6669135a76F4A7ce6BCF02436e04'],
  ['GoChain', "m/44'/6060'/0'/0/0", '0x5940ce4A14210d4Ccd0ac206CE92F21828016aC2'],
  ['POA Network', "m/44'/178'/0'/0/0", '0xe8a3e8bE17E172B6926130eAfB521e9D2849aca9'],
  ['IoTeX EVM', "m/44'/304'/0'/0/0", '0x038B8C633873Ca0f06961100BE5d37676EADDD23'],
  ['Smart Chain Legacy', "m/44'/714'/0'/0/0", '0x49784f90176D8D9d4A3feCDE7C1373dAAb5b13b8'],
];

// vechain/vechain-sdk-js, commit 3d7da37695122d5afb0a7102a9fc1db6a2d27f4b.
// packages/core/tests/hdkey/HDKey.unit.test.ts, address sequence
export const VECHAIN = {
  phrase: 'ignore empty bird silly journey junior ripple have guard waste between tenant',
  base: "m/44'/818'/0'/0",
  addresses: [
    '0x339Fb3C438606519E2C75bbf531fb43a0F449A70',
    '0x5677099D06Bc72f9da1113aFA5e022feEc424c8E',
    '0x86231b5CDCBfE751B9DdCD4Bd981fC0A48afe921',
    '0xd6f184944335f26Ea59dbB603E38e2d434220fcD',
    '0x2AC1a0AeCd5C80Fb5524348130ab7cf92670470A',
  ],
};

// ethereum/ERCs, commit cff907d11e482c454d743698eee5d6e6b60d2d3b. ERCS/erc-1191.md, rsk_mainnet
export const ERC1191_ROOTSTOCK = [
  '0x27b1FdB04752BBc536007A920D24ACB045561c26',
  '0x3599689E6292B81B2D85451025146515070129Bb',
  '0x42712D45473476B98452f434E72461577d686318',
  '0x52908400098527886E0F7030069857D2E4169ee7',
  '0x5aaEB6053f3e94c9b9a09f33669435E7ef1bEAeD',
  '0x6549F4939460DE12611948B3F82B88C3C8975323',
  '0x66F9664f97f2B50F62d13EA064982F936de76657',
  '0x8617E340b3D01Fa5f11f306f4090fd50E238070D',
  '0x88021160c5C792225E4E5452585947470010289d',
  '0xD1220A0Cf47c7B9BE7a2e6ba89F429762E7B9adB',
  '0xDBF03B407c01E7CD3cBea99509D93F8Dddc8C6FB',
  '0xDe709F2102306220921060314715629080e2FB77',
  '0xFb6916095cA1Df60bb79ce92cE3EA74c37c5d359',
];

// bitcoin/bips, commit 79c931ea252c154f3afee2e2ca2c174f329e97cc. bip-0032.mediawiki, test vector 1
export const BIP32 = {
  seed: '000102030405060708090a0b0c0d0e0f',
  xprv: {
    "m/0'": 'xprv9uHRZZhk6KAJC1avXpDAp4MDc3sQKNxDiPvvkX8Br5ngLNv1TxvUxt4cV1rGL5hj6KCesnDYUhd7oWgT11eZG7XnxHrnYeSvkzY7d2bhkJ7',
    "m/0'/1/2'": 'xprv9z4pot5VBttmtdRTWfWQmoH1taj2axGVzFqSb8C9xaxKymcFzXBDptWmT7FwuEzG3ryjH4ktypQSAewRiNMjANTtpgP4mLTj34bhnZX7UiM',
    "m/0'/1/2'/2/1000000000": 'xprvA41z7zogVVwxVSgdKUHDy1SKmdb533PjDz7J6N6mV6uS3ze1ai8FHa8kmHScGpWmj4WggLyQjgPie1rFSruoUihUZREPSL39UNdE3BBDu76',
  },
};
