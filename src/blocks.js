// The first three Bitcoin blocks on the help page about the blockchain. Change one digit and the chain breaks. Page only, connects to nothing.
import D from './story.js';
import { CHAIN_TEXT } from './text.js';
import { at } from './lang.js';
import { settle } from './mosaic.js';

const $ = (id) => document.getElementById(id);
const t = (k) => CHAIN_TEXT[k][at(document.documentElement.lang)];
const flip = (h) => h.match(/../g).reverse().join(''), le = (n) => flip((n >>> 0).toString(16).padStart(8, '0'));
// SHA-256, twice, over the 80 bytes of the header, by the browser itself.
async function hashOf(b, nonce) {
  let d = Uint8Array.from((le(1) + flip(b.prev) + flip(b.merkle) + le(b.time) + le(0x1d00ffff) + le(nonce)).match(/../g), (x) => parseInt(x, 16));
  for (let i = 0; i < 2; i++) d = new Uint8Array(await crypto.subtle.digest('SHA-256', d));
  return [...d].reverse().map((x) => x.toString(16).padStart(2, '0')).join('');
}
let broken = false;
$('tamper').hidden = !globalThis.crypto?.subtle;
$('tamper').onclick = async () => {
  broken = !broken;
  const real = String(D.blocks[0].nonce), digit = broken ? String((+real[5] + 1) % 10) : real[5];
  const spot = document.createElement(broken ? 'mark' : 'span');
  spot.textContent = digit;
  $('nonce').replaceChildren(real.slice(0, 5), spot, real.slice(6));
  settle($('hash'), await hashOf(D.blocks[0], +(real.slice(0, 5) + digit + real.slice(6))), 600);
  $('first').classList.toggle('bad', broken);
  for (const j of document.querySelectorAll('.joint')) j.classList.toggle('cut', broken);
  $('tamper').textContent = t(broken ? 'repair' : 'tamper');
  $('chain-state').textContent = t(broken ? 'broken' : 'whole');
};
