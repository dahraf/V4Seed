// The first screen as a still, drawn from real data only: twelve public sample words that lead to one address, and a famous theft that leads to a flagged one.
// Words and address: src/story.js. Theft: Ronin bridge, 23 March 2022, 173,600 ETH to 0x098B…2f96, on the US sanctions list since 14 April 2022
// (blockworks.com, elliptic.co; isSanctioned of the Chainalysis contract said yes on 31 December 2026).
import STORY from '../../src/story.js';
const phone = innerWidth <= 820, W = innerWidth, H = innerHeight, NS = 'http://www.w3.org/2000/svg', svg = document.querySelector('#art'), box = document.querySelector('#marks');
await document.fonts.ready; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
const g = phone ? { x: 20, w: 350, top: 98, row: 25.5, colL: 92, colR: 278, addr: 294, cut: 332, flow: 388, mid: 185 } : { x: 88, w: 640, top: 158, row: 46, colL: 232, colR: 584, addr: 526, cut: 606, flow: 718, mid: 408 };
const path = (d, color, w, o, blur) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke', color); p.setAttribute('stroke-width', w); p.setAttribute('opacity', o); p.setAttribute('fill', 'none'); p.setAttribute('stroke-linecap', 'round'); if (blur) p.setAttribute('filter', 'url(#soft)'); svg.append(p); };
const mark = (html, x, y, c, how = 'center') => { const e = document.createElement('div'); e.className = c; e.innerHTML = html; box.append(e); e.style.left = `${x - (how === 'center' ? e.offsetWidth / 2 : how === 'end' ? e.offsetWidth : 0)}px`; e.style.top = `${y - e.offsetHeight / 2}px`; return e; };
const lost = 6, net = STORY.nets.find((n) => n.k === 'btc'), address = net.a ?? net.address;

// the words: six on each side, each with a thread of its own to the middle, all together down to the address
STORY.words.forEach((word, i) => {
  const left = i < 6, y = g.top + (i % 6) * g.row, x = left ? g.colL : g.colR, found = i === lost, dir = left ? 1 : -1, slot = (left ? -1 : 1) * (6 - (i % 6)) * (phone ? 1.5 : 2.6) + (left ? .8 : -.8), end = g.mid + slot;
  mark(left ? `<small>${i + 1}</small>${word}` : `${word}<small>${i + 1}</small>`, x, y, `word${found ? ' found' : ''}`, left ? 'end' : 'start');
  const a = x + dir * (phone ? 8 : 14), turn = y + g.row * .95, d = `M${a} ${y}C${a + (end - a) * .72} ${y} ${end} ${y + g.row * .1} ${end} ${turn}V${g.addr - g.row * 1.5}C${end} ${g.addr - g.row * .9} ${g.mid} ${g.addr - g.row * .9} ${g.mid} ${g.addr - (phone ? 15 : 27)}`;
  const c = found ? '#5fe3aa' : '#f3bd4e'; path(d, c, phone ? 3 : 6, found ? .5 : .2, true); path(d, c, found ? (phone ? 1.6 : 2.2) : phone ? .9 : 1.3, found ? 1 : .8);
});
mark(phone ? 'کلمه‌ی ۷ پیدا شد' : 'کلمه‌ی گم‌شده پیدا شد', g.colR, g.top - g.row * (phone ? .9 : .8), 'note ok', 'start');
mark(`<img src="${LOGO.btc}" alt=""><b>${phone ? `${address.slice(0, 12)}…${address.slice(-8)}` : address}</b>`, g.mid, g.addr, 'addr');
mark('روی دستگاه خودت', g.x + g.w, g.cut - (phone ? 9 : 15), 'side', 'end'); mark('روی بلاکچین', g.x + g.w, g.cut + (phone ? 10 : 16), 'side', 'end'); path(`M${g.x} ${g.cut}H${g.x + g.w}`, '#7f9cf5', 1, .35);

// the money: many threads from one address to the other, as wide as the only payment there is
const a = mark('<b>Ronin Bridge</b>', g.x, g.flow, 'end', 'start'), b = mark(`<img src="${LOGO.eth}" alt=""><b>0x098B…2f96</b>`, g.x + g.w, g.flow, 'end bad', 'end'), from = g.x + a.offsetWidth + 6, to = g.x + g.w - b.offsetWidth - 6, n = phone ? 11 : 21, mid = (from + to) / 2;
for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, near = k * (phone ? 9 : 17), far = k * (phone ? 15 : 34), d = `M${from} ${g.flow + near}C${from + (mid - from) * .5} ${g.flow + near} ${from + (mid - from) * .5} ${g.flow + far} ${mid} ${g.flow + far}S${to - (to - mid) * .5} ${g.flow + near} ${to} ${g.flow + near}`; path(d, 'url(#money)', phone ? 1 : 1.3, .35 + .5 * (1 - Math.abs(k))); if (i % 4 === 0) path(d, 'url(#money)', 7, .14, true); }
mark(`<b>173,600 ETH</b>${'<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'}`, mid, g.flow, 'sum');
mark('توی فهرست تحریم آمریکا', g.x + g.w, g.flow + (phone ? 31 : 52), 'note bad', 'end'); mark('سرقت واقعی، مارس ۲۰۲۲', g.x, g.flow + (phone ? 31 : 52), 'note', 'start');
document.body.dataset.ready = '1';
