import { makeScene } from './scene.js';
import D from '../../src/story.js';

const $ = (/** @type {string} */ s) => /** @type {any} */ (document.querySelector(s)), way = $('#way'), stage = $('#stage'), canvas = $('canvas'), texts = [...document.querySelectorAll('.t')];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOST = 6; // the seventh word, as in the picture of the tool
const order = [0, 2, 8, 4, 6, 10, 1, 7, 3, 9, 5, 11];
let scene = null, small = false, dpr = 1, now = 0, last = 0, slow = 0, seen = true, W = 0, H = 0, mx = 0, tx = 0, mark = -1;
const part = () => clamp(-way.getBoundingClientRect().top / (way.offsetHeight - innerHeight));
const tags = D.words.map((w) => { const b = document.createElement('b'); b.textContent = w; $('#words').append(b); return b; });
function show(k) {
  for (const t of texts) { const a = +t.dataset.a, b = +t.dataset.b, o = Math.min(a < 0 ? 1 : clamp((k - a) / .025), b > 1 ? 1 : clamp((b - k) / .03)); t.style.opacity = o; t.style.visibility = o > .01 ? 'visible' : 'hidden'; }
}
function size() { W = stage.clientWidth; H = stage.clientHeight; if (scene) scene.size(W, H, dpr, small ? 0 : .17, small ? .13 : 0); }
let tmp;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, t - last); last = t;
  const want = part(); now = still ? want : now + (want - now) * (1 - Math.exp(-dt / 130)); if (Math.abs(want - now) < 1e-4) now = want;
  show(now);
  if (!scene || !seen || document.hidden) return;
  mx += (tx - mx) * .05;
  if (still && mark === now) return; mark = now;
  scene.draw(now, t / 1000, mx);
  const on = clamp((now - .5) / .06), lost = now > .68, found = now > .84;
  tags.forEach((b, i) => {
    const [x, y] = scene.put(scene.ends[order.indexOf(i)], tmp), o = on * clamp((on * 14 - i) / 2 + 0);
    if (i === LOST) { b.className = found ? 'ok' : lost ? 'lost' : ''; b.textContent = lost && !found ? '؟' : D.words[i]; }
    b.style.opacity = i === LOST || !lost ? o : found && small ? 0 : o * .6; b.style.transform = `translate(${x}px,${y + 8}px) translate(-50%,0)`;
  });
  // A slow device gets fewer points, not fewer frames.
  slow = dt > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 14 && dpr > .8) { dpr = Math.max(.8, dpr * .82); slow = 0; size(); }
}
$('#go').onclick = () => scrollTo({ top: way.offsetTop + (way.offsetHeight - innerHeight) * .58, behavior: still ? 'auto' : 'smooth' });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') tx = e.clientX / innerWidth - .5; });
new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(stage);
now = part(); show(now); requestAnimationFrame(frame);
requestAnimationFrame(() => setTimeout(() => { // the words of the page stand first, the picture follows
  small = innerWidth <= 820; dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75);
  try { scene = makeScene(canvas, { small, still }); } catch (e) { console.warn('No 3D here', e); return; }
  tmp = scene.cam.position.clone(); size(); scene.draw(now, 0); canvas.classList.add('on'); /** @type {any} */ (window).ready = 1;
}, 30));
addEventListener('resize', size);
