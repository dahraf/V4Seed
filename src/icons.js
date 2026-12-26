// The tasks in their groups, and the line drawing of each (32 by 32).
// The grid of all tasks, and the house of the website.
export const ALL = 'M5 5h9v9H5zM18 5h9v9h-9zM5 18h9v9H5zM18 18h9v9h-9z';
export const HOUSE = 'M4 15 16 5l12 10M8 12v15h16V12M13 27v-7h6v7';
/** @type {[string, string[]][]} */
export const GROUPS = [['gFix', ['check', 'find', 'assets', 'repair', 'fixkey']], ['gMake', ['create', 'keys']], ['gOld', ['bep2']], ['gExpert', ['shares', 'bip38', 'keystore', 'bip85', 'multisig', 'key']], ['gLearn', ['trust', 'terms']]];

// For tests without a logo of their own.
export const CHECK = 'M6 17l7 7L26 9';
export const LOCK = 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM12 21l3 3 5-5';

// The open lock, for the state of the page.
export const UNLOCKED = 'M8 15V10a8 8 0 0 1 15-4M5 15h22v13H5zM16 20v4';

// Closed lock of the page state, the eye that hides words, the way back and the two themes.
export const CLOSED = 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM16 20v4';
export const EYE = 'M3 16c3-6 8-9 13-9s10 3 13 9c-3 6-8 9-13 9S6 22 3 16zM12 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0';
export const EYE_OFF = EYE + 'M5 28 27 4';
export const SUN = 'M16 10a6 6 0 1 0 .01 0M16 3v3M16 26v3M3 16h3M26 16h3M6.800 6.800l2.100 2.100M23.100 23.100l2.100 2.100M6.800 25.200l2.100-2.100M23.100 8.900l2.100-2.100';
export const MOON = 'M27 19A12 12 0 1 1 13 5a9.500 9.500 0 0 0 14 14z';
export const MENU = 'M5 9h22M5 16h22M5 23h22';
export const CROSS = 'M7 7l18 18M25 7 7 25';

export const ICONS = {
  check: 'M16 4a12 12 0 1 0 .01 0M4.500 16h23M16 4c-4 4-5 8-5 12s1 8 5 12M16 4c4 4 5 8 5 12s-1 8-5 12',
  find: 'M17 17a9 9 0 1 0-1 1l9 9M7 11h8M11 7v8', repair: 'M4 8h9v7H4zM19 8h9v7h-9zM4 20h9v7H4zM23.500 19v9M19 23.500h9',
  create: 'M8 5h16a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM10.500 11a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M20.500 11a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M15.500 16a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M10.500 21a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M20.500 21a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0', keys: 'M4 7h24M4 13h24M4 19h12M4 25h10M22 19a4 4 0 1 0 .01 0M24.500 26l3 3',
  trust: 'M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7zM11 16l4 4 7-8', bip38: 'M12 4a6 6 0 1 0 .01 0M12 16v12M12 22h4M12 27h3M20 21v-2.500a3 3 0 0 1 6 0V21M18 21h10v7H18z',
  keystore: 'M7 4h12l6 6v18H7zM19 4v6h6M13 18v-2a3 3 0 0 1 6 0v2M11.500 18h9v6h-9z',
  shares: 'M5 4h13v9H5zM5 13h13v-9M14 19h13v9H14zM11 13v5M18 13l4 6M22 4h5v9h-5zM5 19h5v9H5z',
  bip85: 'M16 4v8M16 12H7v6M16 12h9v6M16 12v6M4 18h6v7H4zM13 18h6v7h-6zM22 18h6v7h-6z', key: 'M20 4a8 8 0 1 0 .01 0M14.500 17.500 5 27v2h5v-4h4M22 10h.01', bep2: 'M4 11h22l-6-6M28 21H6l6 6',
  assets: 'M16 4c6 0 11 2 11 4s-5 4-11 4S5 10 5 8s5-4 11-4M5 8v8c0 2 5 4 11 4s11-2 11-4V8M5 16v8c0 2 5 4 11 4s11-2 11-4v-8',
  multisig: 'M8 5a4 4 0 1 0 .01 0M24 5a4 4 0 1 0 .01 0M16 19a4 4 0 1 0 .01 0M8 13v3h16v-3M16 16v3',
  fixkey: 'M20 4a8 8 0 1 0 .01 0M14.500 17.500 11 21M8 24l-3 3v2h5v-4M22 10h.01M4 16h4M6 14v4',
  terms: 'M16 8C13 5 8 5 4 6v19c4-1 9-1 12 2 3-3 8-3 12-2V6c-4-1-9-1-12 2zM16 8v19',
};

// Small signs in front of links, buttons, warnings and list items, drawn like the rest.
export const SIGNS = {
  guide: 'M16 4a12 12 0 1 0 .01 0M16 11a5 5 0 1 0 .01 0M7.500 7.500l5 5M24.500 7.500l-5 5M7.500 24.500l5-5M24.500 24.500l-5-5', clock: 'M16 4a12 12 0 1 0 .01 0M16 9v7l5 3',
  link: 'M4 12h9v9H4zM19 12h9v9h-9zM13 16.500h6',
  home: 'M4 15 16 5l12 10M8 12v15h16V12',
  copy: 'M12 11h15v17H12zM20 11V4H5v17h7', qr: 'M5 5h8v8H5zM19 5h8v8h-8zM5 19h8v8H5zM19 19h3v3M27 19v3M19 27h3M26 26h1v1',
  trash: 'M5 9h22M12 9V5h8v4M8 9l1.500 19h13L24 9M13 14v9M19 14v9', download: 'M16 4v17M9 15l7 7 7-7M5 28h22', print: 'M9 12V4h14v8M9 23H4V12h24v11h-5M9 19h14v9H9z',
  practice: 'M16 4a12 12 0 1 0 .01 0M13 11l8 5-8 5z', stop: 'M16 4a12 12 0 1 0 .01 0M12 12h8v8h-8z', again: 'M26 12A11 11 0 1 0 27 18M27 5v7h-7', more: 'M16 6v20M6 16h20',
  warn: 'M16 4 29 27H3zM16 13v6M16 23h.01', yes: CHECK, no: 'M8 8l16 16M24 8 8 24', help: 'M16 4a12 12 0 1 0 .01 0M12.500 13a3.500 3.500 0 1 1 5 3c-1 .6-1.500 1.200-1.500 2.500M16 22.500h.01',
  lock: CLOSED, unlock: UNLOCKED, plane: 'M14 13V6a2 2 0 0 1 4 0v7l10 6v3l-10-3v5l3 2v2l-5-1.500L11 28v-2l3-2v-5L4 22v-3z',
  bug: 'M11 12a5 5 0 0 1 10 0M10 12h12v8a6 6 0 0 1-12 0zM16 12v14M10 16H4M28 16h-6M10 22l-5 3M22 22l5 3M12 8 9 4M20 8l3-4', heart: 'M16 27C8 21 4 16.500 4 11.500A6 6 0 0 1 16 9a6 6 0 0 1 12 2.500C28 16.500 24 21 16 27z',
  report: 'M8 4h11l6 6v18H8zM19 4v6h6M12 19l3 3 6-6', license: 'M8 4h11l6 6v18H8zM19 4v6h6M12 15h8M12 19h8M12 23h5', hash: 'M12 5 9 27M23 5l-3 22M5 12h23M4 20h23',
  pen: 'M5 27l2-7L21 6l5 5-14 14zM18 9l5 5', send: 'M28 4 3 14l10 5 5 10zM28 4 13 19', star: 'M16 4l3.700 7.800 8.300 1.100-6 5.900 1.500 8.400L16 23l-7.500 4.200 1.500-8.400-6-5.900 8.300-1.100z',
  wallet: 'M5 9h20a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h15v4M22 18.500h.01', phone: 'M10 3h12a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 24h4',
  order: 'M10 5v22M5 22l5 5 5-5M22 27V5M17 10l5-5 5 5', path: 'M7 4a3 3 0 1 0 .01 0M25 22a3 3 0 1 0 .01 0M7 10v6a4 4 0 0 0 4 4h6a4 4 0 0 1 4 4v1', shuffle: 'M4 10h5l13 13h6M4 23h5l4-4M18 14l4-4h6M24 6l4 4-4 4M24 19l4 4-4 4',
  columns: 'M5 6h22v20H5zM12.500 6v20M19.500 6v20',
  meter: 'M5 24a12 12 0 1 1 22 0M16 20l6-7M15 21a1 1 0 1 0 2 0 1 1 0 1 0-2 0', scale: 'M16 5v22M10 27h12M6 9h20M6 9l-4 10h8zM26 9l-4 10h8z', bolt: 'M18 3 6 18h9l-1 11 12-15h-9z', chat: 'M5 6h22v16H15l-7 6v-6H5z',
};
