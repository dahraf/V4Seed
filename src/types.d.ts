// Types for the check of the JavaScript (`bun test/types.js`). Nothing here reaches a page.

// Texts that build.js puts in: pictures as SVG text, licenses as [name, text].
declare module 'pictures' { const x: Record<string, string>; export default x; }
declare module 'donation-pictures' { const x: Record<string, string>; export default x; }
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
  hrp?: string; wrapped?: number;
  [option: string]: any;
}
// An opened phrase, seed or key. wipeTree clears it.
interface Tree { root?: import('@scure/bip32').HDKey; parent?: import('@scure/bip32').HDKey; seed?: Uint8Array; entropy?: Uint8Array; only?: Uint8Array; pass?: string; kind?: string; [part: string]: any; }
