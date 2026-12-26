// The owner's public donation addresses, given on purpose. The only addresses of a person allowed in this repository; see CLAUDE.md.
// `network`: its name in wallets. `net`: its id in networks.js, which the tests use to check the address; TON has none there.
// `logo`: a key for logoFile() in logos.js. `coins`: what this address accepts, each with its logo; without one it gets its first letter.
// The same list stands in README.md and README.fa.md. When it is empty, the website has no donation page. The tool links to that page, so remove its lines in app/page.js too.
const usdt = ['USDT', 'cc/usdt'];
export const DONATIONS = [
  { network: 'Tron (TRC20)', net: 'TRX Tron', logo: 'cc/trx', coins: [usdt, ['TRX', 'cc/trx']], address: 'TRpF6YcwF7i93BRbk5QyNhbBEPn9wuRhWT' },
  { network: 'BNB Smart Chain (BEP20)', net: 'BSC Binance Smart Chain', logo: 'w3/networks/binance-smart-chain', coins: [usdt, ['BNB', 'cc/bnb']], address: '0xC09Be1DD12bc5EE2A72A0b24B6b27A999936Df70' },
  { network: 'Ethereum (ERC20)', net: 'ETH Ethereum', logo: 'cc/eth', coins: [usdt, ['ETH', 'cc/eth']], address: '0xC09Be1DD12bc5EE2A72A0b24B6b27A999936Df70' },
  { network: 'TON', logo: 'w3/networks/ton', coins: [usdt, ['Gram (Toncoin)']], address: 'UQAkISB8Xmi5ZmA_zkkP8pTQXdpAM-dnQ7Jzk6exQAM-o_Jb' },
  { network: 'Bitcoin', net: 'BTC Bitcoin', logo: 'cc/btc', coins: [['BTC', 'cc/btc']], address: 'bc1qsffygs9naxg7z6wa0qv8tplnmnlm3252td8ykr' },
];
