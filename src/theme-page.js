// Light and dark on the home page, the help pages and the page about the project. These have no frame that draws itself.
// The choice travels in the addresses of the links and is stored nowhere. Pages only.
import { at, langIn, siteFile, themed } from './lang.js';

const root = document.documentElement;
// The first page of the website asks the browser for its language. The page of a language never does, so a choice in the menu stays.
if (root.dataset.ask) {
  const lang = langIn([], navigator.languages);
  if (lang !== 'en') location.replace(siteFile('index', at(lang)) + location.search + location.hash);
}
const device = matchMedia('(prefers-color-scheme:dark)');
let chosen = ['light', 'dark'].find((x) => new URLSearchParams(location.search).has(x)) ?? '';
function show() {
  root.dataset.theme = chosen || (device.matches ? 'dark' : 'light');
  for (const b of document.querySelectorAll('button.theme')) { b.hidden = false; b.title = b.dataset[root.dataset.theme]; b.setAttribute('aria-label', b.title); }
  if (chosen) for (const a of document.querySelectorAll('a[href]')) if (!a.download && /^[\w-]+\.html/.test(a.getAttribute('href'))) a.setAttribute('href', themed(a.getAttribute('href'), chosen));
  dispatchEvent(new Event('theme'));
}
show();
device.addEventListener('change', show);
document.addEventListener('DOMContentLoaded', () => {
  show();
  for (const b of document.querySelectorAll('button.theme')) b.addEventListener('click', () => { chosen = root.dataset.theme === 'dark' ? 'light' : 'dark'; show(); });
});
