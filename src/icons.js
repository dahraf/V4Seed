// The tasks in their groups, and the line drawing of each (32 by 32).
export const GROUPS = [['gFix', ['check', 'find', 'assets', 'repair', 'fixkey']], ['gMake', ['create', 'keys']], ['gOld', ['bep2']], ['gExpert', ['shares', 'bip38', 'keystore', 'bip85', 'key']], ['gLearn', ['trust', 'terms']]];

// For tests without a logo of their own.
export const CHECK = 'M6 17l7 7L26 9';
export const LOCK = 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM12 21l3 3 5-5';

// The open lock, for the state of the page.
export const UNLOCKED = 'M8 15V10a8 8 0 0 1 15-4M5 15h22v13H5zM16 20v4';

// Closed lock of the page state, the eye that hides words, the way back and the two themes.
export const CLOSED = 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM16 20v4';
export const EYE = 'M3 16c3-6 8-9 13-9s10 3 13 9c-3 6-8 9-13 9S6 22 3 16zM12 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0';
export const EYE_OFF = EYE + 'M5 28 27 4';
export const THEME = 'M16 4a12 12 0 1 0 .01 0M16 4v24M16 9h6M16 14h11M16 19h11M16 24h7';
export const MENU = 'M5 9h22M5 16h22M5 23h22';

export const ICONS = {
  check: 'M16 4a12 12 0 1 0 .01 0M4.500 16h23M16 4c-4 4-5 8-5 12s1 8 5 12M16 4c4 4 5 8 5 12s-1 8-5 12',
  find: 'M17 17a9 9 0 1 0-1 1l9 9M7 11h8M11 7v8', repair: 'M4 8h9v7H4zM19 8h9v7h-9zM4 20h9v7H4zM23.500 19v9M19 23.500h9',
  create: 'M8 5h16a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM10.500 11a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M20.500 11a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M15.500 16a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M10.500 21a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M20.500 21a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0', keys: 'M4 7h24M4 13h24M4 19h12M4 25h10M22 19a4 4 0 1 0 .01 0M24.500 26l3 3',
  trust: 'M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7zM11 16l4 4 7-8', bip38: 'M12 4a6 6 0 1 0 .01 0M12 16v12M12 22h4M12 27h3M20 21v-2.500a3 3 0 0 1 6 0V21M18 21h10v7H18z',
  keystore: 'M7 4h12l6 6v18H7zM19 4v6h6M13 18v-2a3 3 0 0 1 6 0v2M11.500 18h9v6h-9z',
  shares: 'M5 4h13v9H5zM5 13h13v-9M14 19h13v9H14zM11 13v5M18 13l4 6M22 4h5v9h-5zM5 19h5v9H5z',
  bip85: 'M16 4v8M16 12H7v6M16 12h9v6M16 12v6M4 18h6v7H4zM13 18h6v7h-6zM22 18h6v7h-6z', key: 'M20 4a8 8 0 1 0 .01 0M14.500 17.500 5 27v2h5v-4h4M22 10h.01', bep2: 'M4 11h22l-6-6M28 21H6l6 6',
  assets: 'M16 4c6 0 11 2 11 4s-5 4-11 4S5 10 5 8s5-4 11-4M5 8v8c0 2 5 4 11 4s11-2 11-4V8M5 16v8c0 2 5 4 11 4s11-2 11-4v-8',
  fixkey: 'M20 4a8 8 0 1 0 .01 0M14.500 17.500 11 21M8 24l-3 3v2h5v-4M22 10h.01M4 16h4M6 14v4',
  terms: 'M16 8C13 5 8 5 4 6v19c4-1 9-1 12 2 3-3 8-3 12-2V6c-4-1-9-1-12 2zM16 8v19',
};
