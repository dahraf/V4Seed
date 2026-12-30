import { draw } from './scene.js';
import STORY from '../../src/story.js';
const phone = innerWidth <= 820, cut = (a) => `${a.slice(0, 6)}…${a.slice(-5)}`, net = (k) => cut(STORY.nets.find((n) => n.id === k || n.k === k).a ?? STORY.nets.find((n) => n.k === k).address);
await Promise.all(['500', '600', '800'].map((w) => document.fonts.load(`${w} 40px Vazirmatn`, 'tooth 7'))); await document.fonts.ready;
const at = await draw(document.getElementById('top'), document.getElementById('under'), { words: STORY.words, lost: 6, logos: LOGO, phone });
const tag = (id, html, dx, dy, c = '') => { const e = document.createElement('p'); e.className = `tag ${c}`; e.innerHTML = html; document.body.append(e); const [x, y] = at[id]; e.style.left = `${x + dx * (phone ? .66 : 1) - (dx < 0 ? e.offsetWidth : 0)}px`; e.style.top = `${y + dy * (phone ? .66 : 1) - e.offsetHeight / 2}px`; };
tag('btc', `آدرس<i>${net('btc')}</i>`, 86, -26); tag('path', 'مسیر پول', -38, 0); tag('risk', 'پرخطر', 42, 0, 'r');
document.body.dataset.ready = '1';
