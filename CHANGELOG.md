# Changelog

## Not published yet

- New task: a Bitcoin wallet with several signers (multisig). From its descriptor, exported file or the public keys it shows the addresses, says whether an address belongs to it, and gives the text to keep with every backup. Public keys only.
- Monero's 16 words (Polyseed) of wallets such as Feather and Cake Wallet are recognized and opened, also with a password, and the page says from which month the wallet can be.
- SeedQR: the digits of a scanned code turn into words, and the details of a phrase show its SeedQR.
- Three new networks: Stacks, Kaspa and Hedera (keys only, because the network gives out the account number). "Find" also looks for Ethereum-like addresses on Hedera's path.
- The Keystore task also opens the stored data of the Phantom extension with its password and shows the words and keys inside. Several files can be chosen together, and the compressed storage files of Chrome (.ldb) are now read in full, also for MetaMask.
- "Convert a key" also reads the secrets of XRP: the eight groups of numbers of Xaman and the family seed that starts with s. It shows both accounts they open and names a group that is wrong. The online address check clears such secrets.
- The penetration test runs with every change: 18 ways to send data out and five ways to run foreign code, on the tool and the website. Other security checks were repeated on the current version, see SECURITY.md.
- The online address check also asks about Tron (with USDT), Solana, Polygon and Base. PublicNode answers for them. The page may reach four more of its hosts.
- The address check draws where the money of an address came from and where it went, on a map whose branches open with + and close with −. It works on Bitcoin, Litecoin, Tron, Solana, Ethereum, BNB Smart Chain, Base, OP Mainnet, Avalanche, Polygon, Arbitrum and 18 more networks. The visitor's own Etherscan API key is asked for only if our relay gives no answer.
- It says whether an address was frozen by Tether or Circle or is on the sanctions list of Chainalysis, marks such addresses on the map, and shows what GoPlus Security says. It shows the risk score of Public AML with its reasons, and the owner it names, on the map too.
- A small relay at Cloudflare (`relay/worker.js`) holds the keys of Etherscan, Alchemy and Public AML. It answers our website only, passes on public addresses and is set to keep nothing.
- The map can also start from the link of a transaction, on BNB Smart Chain and Base too.
- Litecoin balances.
- Transfers of nothing and false USDT are left out, since they are used as bait.
- Every result links to the explorer of its network.
- The address check finds old tokens that their project replaced (MATIC, MKR, GNT, RNDR and LEND), tells how the exchange works and links to that project's own page.
- New help page: wallets that made words which can be guessed (Coldcard, Trust Wallet, Bexo and others), and what to do.
- Corrected: Solana addresses of the Exodus wallet were not found, not even with their path typed by hand, because Exodus makes these keys in its own way.

## 0.15 - 26 December 2026

- Corrected: on the page for installing, the button "Open the tool" was empty once the tool was ready. Its text had the colour of the button.
- The tool's page about security shows the same tests as the website: with logos, the eleven other checks and links to the results. Both now name the newer parts that these tests did not include.
- The home page says that it goes on below, with a sign that leads to the next part. A Mac and phones show no scroll bar.
- "How it works" on the home page stops where the whole text can be seen.
- Corrected: on the donation page, the text beside the code was squeezed in windows of medium width.
- New tests look at every page before and after its buttons are pressed: names, contrast, width, and the same texts on the website and in the tool.

## 0.14 - 26 December 2026

- The side menu on computers has room: wider, with larger lines and signs, and it uses the height of the window. In a low window it scrolls and shows the chosen task.
- The page about V4Seed shows all checks at once instead of folding half of them away.
- The second kind of button ("Full test report", "Code on GitHub" and others) has a clear edge on every page. It was hard to see, above all in the dark theme.
- Corrected: the pages said that the code that makes keys and addresses had not changed since the tests of 24 December 2026. It had. They now say so, and that the current code was compared with the tested version.
- Corrected: signs beside the wallet choices were squeezed in some languages, and in Russian on phones the word "Change" touched the name of the network.
- "Which addresses do my words have?" shows each address with its copy button beside it, so the list is shorter.
- Corrected: in Persian, stray numbers stood on the line between the steps of a derivation path.
- Corrected: on phones, the text of the home page ran over the picture while scrolling.
- Corrected: on phones without 3D, the drawing on the home page lay over two buttons.
- The twelve tasks and the main pages were run in Firefox and in WebKit, the engine of Safari, at phone size, with sample data. Both also locked and cleared the words when the connection returned.
- Menus to choose from have their own arrow, which no longer sticks to the edge. Loose lines under "Three steps for safe work" are gone, and spacing in some forms is even.

## 0.13 - 26 December 2026

- Corrected: if the self-test at the start fails, the page again says that the device gave a wrong answer and must not be used. It said "Damaged key". The fields stayed locked in both cases.
- Corrected: the QR button on the online BEP2 page works.
- Long searches in "Repair" are faster: on a computer with four cores nearly twice as fast for Bitcoin and Ethereum, about a quarter faster for Solana, and about seven times as fast for Cardano. The CSP is the same as before.

## 0.12 - 25 December 2026

- The V4 logo stands in the tab of the browser, on every page and in the downloaded file. The icon is inside the page, so nothing is loaded for it. For this the CSP allows `img-src data:`, pictures that are part of the page itself. No page can reach the network through it.

## 0.11 - 25 December 2026

- English is the default language. The website, the online pages and the downloaded file open in the language of the browser if they have it: Persian, Arabic, Portuguese, Spanish, Turkish or Russian. A language chosen in the menu or named in a link always wins. Nothing is stored or sent for this.
- The Persian home page has its own address, `fa.html`. Old links to the Persian help pages still work.
- Light and dark have a button in every header, a sun or a moon next to the flag, instead of a line in the menu. The choice goes along to the next page.
- The language button shows only the flag.
- The home page and the help pages follow the dark theme from top to bottom.
- Corrected: on phones the text of the home page could lie on the picture, because the bar with the address makes the window shorter than the browser first says.
- Corrected: links and buttons that broke into two lines on phones, among them "What was checked?" and the button that accepts the risk. The footer of the tool stands in two columns there.

## 0.10 - 25 December 2026

- New look on every page, with the V4 logo and slogan: a seed with twelve roots, the recovery words, and a branch for every coin. Deep blue ground, gold only for the words, green only for found or safe, red only for danger, every branch in the colour of its coin.
- New home page. A 3D picture follows the scroll and shows with real sample data how words become a seed, keys and addresses, where the money is, and how a lost address is found. It respects reduced motion, and a still drawing takes its place without WebGL. The sample private key is shown beside the address with a clear warning.
- All tasks stand on the home page in the words of a visitor. The task groups have clearer names there and in the menu.
- The questions of the home page are a list with picture answers and the way to the right tool, seven instead of ten. Every page of the website has the same links on top, next to the logo.
- Going offline stands in three steps on top of the tool and turns green once the internet is off. The side menu fits into the window of a laptop.
- Arabic, Portuguese (Brazil), Spanish, Turkish and Russian, for the tool and every page of the website, and a menu of languages with flags in every header. No native speaker has read these five translations yet; a line on top of their pages says so and links to the English page.
- New page "About and trust": who made it, what was checked and what not, and how to check the file in three steps that are always open. It also says how to reach the maker: Telegram, a public report or a private one, and that nobody writes first or asks for words.
- Installing and contact are in the menus of the website, and the start of the home page links to the difference between opening, installing and downloading.
- Links are buttons or stand on a coloured ground instead of being underlined. The help pages, the list of terms, the security page and the page about the project consist of boxes with their own signs.
- New help page about the blockchain with the first three Bitcoin blocks, whose chain breaks when one digit is changed. Every help page has a drawing of where its problem sits.
- A found path is shown in the tool as a branch that ends at the address.
- The donation page shows a larger code in the colour of the network and stresses the first and last characters of the address.
- The menus, the task list and the help pages show every group of tasks in its own colour, with signs on blocks that go down when pressed. The logo and a link in every menu lead back to the home page, and phones have a menu on every page.
- The menu of the tool links to the donation page while no words, keys or result are on the page.
- The picture on the home page shows the sample private key as a red cube at the end of its branch and the address made from it as a green one.
- The BEP2 page explains itself with a picture, three steps, short facts on coloured blocks and a clear state for every token, instead of long lists of text. On a phone it no longer asks about an extension that only a computer has.
- The warning before typing words online is shorter and has signs. It still names every risk.
- The address check, donation and install pages have less text too; the install page opens the steps of the visitor's own device.
- After "I am done, clear everything" the tool offers the donation page. It is also in every menu, in the footer and at the end of the help pages, never next to words, keys or a result.
- three.js (home page only) takes the ids of its objects from the browser's secure random source. A test checks that nothing else in the file differs from the original.
- Headings are smaller, the slogan stands on one line, and the first page of the tool is shorter.
- Persian texts in everyday spoken language.
- Corrected: a version such as 0.10 would have been shown as 0.1.
- On a wide screen the picture on the home page has its own part of the window: the whole tree with its roots stays in view in every step, and no text lies on it. Names in the picture stand on dark plates.
- The menu opens on the side where reading starts, next to the logo: right in Persian and Arabic, left in the other languages, the same side as the fixed menu of a wide window. It stands under the header, which stays in its place, and its button turns into a cross.
- Signs and real logos on every page: Telegram, GitHub, Trust Wallet, MetaMask, Ledger, Trezor, Windows, Apple, Linux and Android, and signs in front of links, buttons, warnings and steps.
- Wide screens are used in full, in the tool and on the online pages. No card stands alone in its row.
- Addresses and keys: the columns are chosen above the table, not below it. The other parts stand in two groups, keys and details, and keeping the words.
- Private keys enter the table and the CSV only after a warning is shown and answered with a button. The warning no longer shows while they are off.
- Website: the common questions are one panel, the help pages stand in three groups, and a help page has the related ones beside it.
- Website: opening, downloading and installing are compared side by side, under the same names as the buttons.
- The install page also covers computers: Chrome, Edge, and Safari on a Mac.

## 0.9 - 24 December 2026

- New look in steel and charcoal on all pages. Colour now only tells a state: amber for not safe yet, green for ready, red for deleting and warnings. A button switches between light and dark.
- One menu in separate groups, on every page and also on phones. The first page of the tool shows the most common task first.
- Forms are shorter: rare address types and paths are folded under "Other choices".
- BEP2 is shown as three steps, and the tool now links to the online page and back. The online page notices the Trust Wallet extension and otherwise starts with the offline way.
- All keys of an address table can be locked with BIP38, with progress and a stop button. The CSV then holds the locked keys.
- The address table appears by itself once the words are complete and correct. This can be turned off.
- Hiding words and keys from people nearby has a clear name and stands next to them, not in the header.
- Footer with version, hash, contact (Telegram and GitHub) and licenses. The full license texts of iancoleman/bip39 and of all libraries are now in the repository and in the tool.
- 25 networks more, 278 in all, each with a published example: Monero, eCash, Qtum, Decred, Bittensor, Internet Computer, Nervos, Ronin, Flux, Oasis, Aeternity, Aion, Nimiq, Pactus, NULS, Acala, Polymesh, ZetaChain, Crescent, Comdex, Sommelier, Umee, Mars Hub, Quasar and Bluzelle.
- Aezeed words of LND (Lightning) wallets and the 25 or 13 words of Monero wallets are recognized and opened.
- Searching the network list for Polygon, Base, Arbitrum, Avalanche and similar networks finds Ethereum, whose addresses they share.
- Bitcoin Cash addresses are recognized only if their checksum is right.
- Repair finds up to three unknown words at known places, two at unknown places, and the order of the words. `ab?` stands for a word that begins with ab.
- Passphrase, BIP38 and Keystore passwords can be guessed from remembered pieces, such as a name and a year.
- Long searches go over one network and one path, show their time before they start, and can go on later from a number.
- New task "Which addresses do my words have?" for words whose coins are not known.
- New task "Repair a damaged private key" for WIF, BIP38 and hex keys with a few unreadable or wrong characters.
- New task "Open a Keystore file" for the password-locked JSON files of Ethereum wallets. It also opens MetaMask's stored data (its browser storage, such as a `.log` file, or the text starting with `iv` and `data`) with the MetaMask password, and shows the recovery phrase and private keys it holds.
- A rough, deliberately low estimate of how long guessing would take is shown under a chosen password, passphrase, BIP38 password, and under dice or coins typed by hand.
- A backup sheet to print: a filled one with the words, or a blank one with only the numbers to write by hand. The passphrase is never printed.
- BIP38 keys made without knowing the password (EC multiply, 6Pf and 6Pn) can be opened. BIP38 and WIF use Groestlcoin's own checksum on that network, as the older tool does.
- The address table holds up to 5,000 rows instead of 500.
- New page `app.html` that keeps the tool on a phone for use without internet. It stores only the tool's own files, each checked against its hash.
- Help pages in Persian and English, one per problem, and a sitemap. Among them pages for Electrum, Algorand, Monero and Aezeed words, backups in parts, Cardano, TON and Polkadot, and how to compare the tool with your own wallet.
- Corrected: the card "Check an address online" on the home page showed the wrong text.
- Random and hostile input is tested on every run, and published copies carry a build record from GitHub.
- Electrum words, from before 2014 and new, are recognized and opened with Electrum's own rules. So are the 24 words of TON wallets and the 25 words of Algorand wallets.
- Five networks more, 253 in all: Cardano, Algorand, Polkadot, Kusama and TON, with the separate ways of Ledger, Trezor and Trust Wallet where they have one.
- New task "Backup in parts": joins the parts of a SLIP39 or Seed XOR backup, or splits words into parts. Parts are shown only after they gave the words back. Sources in `docs/other-words.md`.
- Two versions to choose from. Online: the website copy can be used with the internet on, after the visitor reads a warning and accepts the risk. The choice is forgotten when the page closes. Offline: the downloaded file stays locked while the internet is on, as before.
- New online page that shows what an address holds on Bitcoin, Ethereum, BNB Smart Chain and Arbitrum One, with USDT and USDC. It takes addresses only and clears words or keys that are pasted.
- 126 more networks were compared with the project's own code. The page names three levels of checking instead of two.
- Corrected, because the older tool had them wrong: SegWit addresses of Bitcoin Atom, Bitcore and Litecoin Testnet; SegWit no longer offered for Dogecoin Testnet; the WIF form of private keys for Aryacoin, Auroracoin, Bata, Defcoin, Einsteinium, Gulden, Kobocoin, Okcash, Slimcoin and its testnet, Smileycoin and Stratis Testnet. The keys themselves and their legacy addresses are the same as before. Details in `docs/networks.md`.
- "Find missing funds" searches more wallet paths, taken from the wallets' own code: change addresses and further accounts of BRD, Hodl Wallet and MultiBit HD, change addresses of old Bitcoin Core, Samourai's separate accounts, Ledger for Ethereum Classic, SingularDTV, funds under the coin number of another Ethereum-like network, the Solana command line tool, and more forms for Tezos, NEAR, ICON and Filecoin. Sources in `docs/wallet-paths.md`.
- Corrected: addresses of the old Sollet wallet for Solana were not found, because its path was derived the wrong way.
- Donation page with a copy button and QR codes, linked from the home page. The same addresses are in the README. The tool holds no address; it links to the page only after Clear everything.

## 0.8

- The network of an address appears with its logo as soon as you paste it. If several networks share the address, you can choose one or leave it open.
- Find and Repair offer ready-made wallet paths (standard, Ledger Live, old Ledger, Bitcoin Core and others) with a line of explanation. "I do not know" searches them all.
- Every derivation path is cut into named parts: standard, coin, account, receive or change, address number.
- Numbered steps, a check mark when a step is complete, and short instructions next to the form on wide screens.
- The website is now a landing page: what the tool is for, how it works, why to trust it and common questions. Its links open the right task directly.
- Small movements show what changed. They are off when the device asks for less motion.

## 0.7

- New design in three groups of tasks, a network picker with logos, an explanation next to every technical field, and the test results on the website.

## 0.6

- The website copy unlocks after you go offline, and clears everything when the connection returns.

## 0.5

- Online page for moving BEP2 tokens to BSC, without any field for words or keys.

## 0.4

- Website copy, and the offline signature for BEP2 tokens.

## 0.3

- All networks and functions of iancoleman/bip39, 42 more networks, and phrase repair.
