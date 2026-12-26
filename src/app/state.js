// What the whole page shares: the state in `app`, the texts of the chosen language, and whether real words may be typed.
import * as core from '../core.js';
import { at as langAt, LANGS, siteFile, themed } from '../lang.js';
import { TEXT } from '../text.js';

export const app = {
  lang: 'en',
  theme: '', // 'light' or 'dark' once the visitor chose, else the device decides
  healthy: false,
  practice: false,
  view: 'home',
  picked: '', // the network chosen for the typed address, or every fitting one
  typing: false, // the word at the cursor is unfinished, so it is not a mistake yet
  run: 0, // grows on every wipe or change, so work in progress stops
  busy: null, // { text, value, max }
  output: null, // { view, draw, wipe } for the current answer
  showKeys: false,
  notice: '', // key of the message at the top
  sealing: false, // the keys of a table are being locked, which can take longer than the idle limit
  unseen: false, // a long search ended while nobody was there
  whenStopped: null, // what a long search says when it is stopped
  agreed: false, // the visitor saw how long the search takes and started it
  // Only the website copy may be used online, and only after the visitor accepted the warning on this very page. The downloaded file never offers it.
  accepted: false,
  // What the typed words can be. Kept until they change, because every key press asks for it.
  kindsOf: { text: '', kinds: [] },
};

export const $ = (id) => document.getElementById(id);
export const hosted = /^https?:$/.test(location.protocol);
// Another site must not show this page in a frame, and an unencrypted copy could have been changed on its way.
export const exposed = self !== top || (hosted && !isSecureContext);
export const SECRETS = ['phrase', 'pass', 'seed', 'xkey', 'guesses', 'entropy', 'key', 'sealed', 'vault', 'password', 'share-in', 'share-pass', 'tries', 'broken', 'cosigners'];
export const IDLE = 10 * 60 * 1000;
export const REPO = 'https://github.com/dahraf/V4Seed';
// The two pages with network access. This file never opens it by itself, the visitor presses a link.
export const online = (page = 'bep2') => `${hosted ? '' : 'https://dahraf.github.io/V4Seed/'}${page}.html#${[app.lang, app.theme].filter(Boolean).join()}`;

// The page about the project says how to reach the maker, next to the warning about impostors.
export const contact = () => (hosted ? '' : 'https://dahraf.github.io/V4Seed/') + themed(`${siteFile('about', langAt(app.lang))}#contact`, app.theme);
export const siteHome = () => (hosted ? '' : 'https://dahraf.github.io/V4Seed/') + themed(siteFile('index', langAt(app.lang)), app.theme);

export const num = (n) => Number(n).toLocaleString(LANGS[langAt(app.lang)].num);
/** @type {(k: string, ...args: any[]) => any} */
export const t = (k, ...args) => { const v = TEXT[k][langAt(app.lang)]; return typeof v === 'function' ? v(...args) : v; };
export const list = (items) => items.join(`${LANGS[langAt(app.lang)].comma} `);

try { app.healthy = core.selfTest(); } catch { app.healthy = false; }
export const risky = () => app.accepted && navigator.onLine;
export const unlocked = () => app.healthy && !exposed && (!navigator.onLine || app.accepted);
export const usable = () => app.healthy && (app.practice || unlocked());
export const holdsSecret = () => !app.practice && (!!app.output || !!app.busy || SECRETS.some((id) => $(id).value));
