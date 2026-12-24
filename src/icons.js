// The tasks in their groups, and the line drawing of each (32 by 32).
export const GROUPS = [['gFix', ['find', 'repair']], ['gMake', ['create', 'keys']], ['gExpert', ['bip38', 'bip85', 'key', 'bep2']], ['gLearn', ['trust', 'terms']]];

// For tests without a logo of their own.
export const CHECK = 'M6 17l7 7L26 9';
export const LOCK = 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM12 21l3 3 5-5';

// The open lock, for the state of the page.
export const UNLOCKED = 'M8 15V10a8 8 0 0 1 15-4M5 15h22v13H5zM16 20v4';

export const ICONS = {
  find: 'M17 17a9 9 0 1 0-1 1l9 9M7 11h8M11 7v8', repair: 'M4 8h9v7H4zM19 8h9v7h-9zM4 20h9v7H4zM23.500 19v9M19 23.500h9',
  create: 'M6 6h20v20H6zM11 11h.01M21 11h.01M16 16h.01M11 21h.01M21 21h.01', keys: 'M4 7h24M4 13h24M4 19h12M4 25h10M22 19a4 4 0 1 0 .01 0M24.500 26l3 3',
  trust: 'M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7zM11 16l4 4 7-8', bip38: 'M8 15V10a8 8 0 0 1 16 0v5M5 15h22v13H5zM16 20v4',
  bip85: 'M16 4v8M16 12H7v6M16 12h9v6M16 12v6M4 18h6v7H4zM13 18h6v7h-6zM22 18h6v7h-6z', key: 'M20 4a8 8 0 1 0 .01 0M14.500 17.500 5 27v2h5v-4h4M22 10h.01', bep2: 'M4 11h22l-6-6M28 21H6l6 6',
  terms: 'M16 8C13 5 8 5 4 6v19c4-1 9-1 12 2 3-3 8-3 12-2V6c-4-1-9-1-12 2zM16 8v19',
};
