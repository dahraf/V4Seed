// Types shared by the files in src/, for `bun test/types.js`. Nothing here reaches a page.

// Texts that build.js puts in: pictures as SVG text, licenses as [name, text].
declare module 'pictures' { const x: Record<string, string>; export default x; }
declare module 'donation-pictures' { const x: Record<string, string>; export default x; }
declare module 'tests' { const x: Record<string, string>; export default x; }
declare module 'brands' { const x: Record<string, string>; export default x; }
declare module 'home-logos' { const x: Record<string, string>; export default x; }
declare module 'licenses' { const x: [string, string][]; export default x; }
declare module 'three'; // comes without types

// The pages know their own elements by id, so what belongs to a field, a dialog or a link may be asked of any element.
// A misspelled name is still found.
interface HTMLElement {
  checked: any; close: any; disabled: any; download: any; files: any; href: any; open: any; max: any; options: any; placeholder: any; readOnly: any;
  selectionEnd: any; selectionStart: any; setRangeText: any; show: any; showModal: any; style: any; type: any; value: any;
}
interface EventTarget { closest?: any; id?: any; name?: any; }
interface ParentNode {
  querySelector(selectors: string): HTMLElement | null;
  querySelectorAll(selectors: string): NodeListOf<HTMLElement>;
}
interface HTMLCanvasElement { run?: number; } // kept by mosaic.js, like bits and opt

interface Element { bits?: number[]; dataset: DOMStringMap; focus: any; inert: boolean; opt?: any[]; setAttribute(name: string, value: any): void; } // the browser turns numbers and yes or no into text

// Put into the page by wallets, and by Safari on an iPhone.
interface Window { ethereum?: any; trustwallet?: any; BinanceChain?: any; TrustBinanceChain?: any; }
interface WindowEventMap { 'eip6963:announceProvider': CustomEvent; }
interface Navigator { standalone?: boolean; }

// One entry of NETWORKS. The options depend on the type of the network.
interface Network {
  id: string; ticker: string; name: string; coin: number; type: string; args: string[]; classic: boolean;
  published: boolean; sourced: boolean; popular: boolean; same: string[];
  x: number[];
  v?: number[]; // prefixes: address, script address, private key
  hrp?: string; wrapped?: number; taproot?: boolean;
  y?: number[]; z?: number[]; Y?: number[]; Z?: number[]; // prefixes of extended keys, by address form
  path?: string; // the only path it uses
  master?: string; // another way from the words to the first key
}
// An opened phrase, seed or key. wipeTree clears it.
interface Tree {
  root?: import('@scure/bip32').HDKey;
  seed?: Uint8Array; entropy?: Uint8Array; pass?: string;
  only?: Uint8Array; // words that hold one single key
  old?: { secret: bigint; master: Uint8Array }; // Electrum before 2014
  kind?: string; // words that are not BIP39
  parent?: import('@scure/bip32').HDKey; parentPath?: string; // kept from the last row, to save work
  kept?: Map<string, import('@stricahq/bip32ed25519').Bip32PrivateKey>;
}
// Address and keys as the network writes them. privateKey is null for a tree without private keys.
interface KeyTexts { address: string; publicKey: string; privateKey: string | null; }
interface Row extends KeyTexts { path: string; raw?: Uint8Array; }
// A network and form an address can belong to.
interface Target { net: Network; form: string; address: string; }
