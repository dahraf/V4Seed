// The whole tree as a drawing, and one scene of it for every task. Pure: gives SVG text, needs no DOM.
// One part, one meaning, everywhere: roots = the recovery words, seed = the Seed, trunk and branches = derivation path and networks,
// bud = a private key, leaf = an address, water = money. Movement is SMIL, so the policy of a page needs nothing for it.
const r1 = (x) => Math.round(x * 10) / 10;
const GOLD = '#ffc94d', RED = '#ff5a68', MINT = '#7ff0bd', WATER = '#5fd4ff', DRY = '#8088a3';
// [network, x and y of the end of its branch, colour]
export const BRANCHES = [
  ['ltc', 148, 372, '#a9c1ea'], ['doge', 172, 226, '#e0bd3c'], ['btc', 282, 122, '#ff9a1f'], ['xrp', 402, 176, '#dfe7f7'], ['eth', 500, 74, '#93a6ff'],
  ['trx', 604, 176, '#ff4256'], ['sol', 720, 122, '#35efb0'], ['ton', 830, 226, '#2fb0ff'], ['bnb', 852, 372, '#f3ba2f'],
];
const TOP = [500, 400], SOIL = 520, SEED = [500, 596];

/** @param {{ words: string[], bits: string[], logos?: Record<string, string>, text: Record<string, string>, still?: boolean }} from text: the few words inside the pictures */
export function makeTree({ words, bits, logos = {}, text, still = false }) {
  let uid = 0;
  // ---------- movement ----------
  const show = (what, t = 0, d = .5) => (still ? what : `<g opacity="0">${what}<animate attributeName="opacity" to="1" begin="${t}s" dur="${d}s" fill="freeze"/></g>`);
  const hide = (what, t = 0, d = .5) => (still ? '' : `<g>${what}<animate attributeName="opacity" to="0" begin="${t}s" dur="${d}s" fill="freeze"/></g>`);
  const pop = (what, x, y, t = 0, d = .5) => (still ? `<g transform="translate(${x} ${y})">${what}</g>` : `<g transform="translate(${x} ${y})"><g transform="scale(0)">${what}<animateTransform attributeName="transform" type="scale" values="0;1.18;1" keyTimes="0;.7;1" begin="${t}s" dur="${d}s" fill="freeze"/></g></g>`);
  const draw = (d, w, color, t = 0, dur = .8, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${more}${still ? '/>' : ` pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1.02"><animate attributeName="stroke-dashoffset" to="0" begin="${t}s" dur="${dur}s" fill="freeze"/></path>`}`;
  const travel = (d, what, t, dur, every = 0) => (still ? '' : `<g opacity="0">${what}<animateMotion path="${d}" begin="${t}s" dur="${dur}s" repeatCount="${every ? 'indefinite' : 1}" fill="freeze"/><set attributeName="opacity" to="1" begin="${t}s"/></g>`);
  const drift = (what, deg, dur) => (still ? what : `<g>${what}<animateTransform attributeName="transform" type="rotate" values="${-deg};${deg};${-deg}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" keyTimes="0;.5;1"/></g>`);
  const glow = (x, y, r, c, o = .55) => { const id = `g${++uid}`; return `<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r * 1.700}" fill="url(#${id})" opacity="${o}"/>`; };

  // ---------- wood ----------
  const bez = (p, u) => { const v = 1 - u; return [0, 1].map((i) => v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i]); };
  const nor = (p, u) => { const a = bez(p, Math.max(0, u - .01)), b = bez(p, Math.min(1, u + .01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const line = (p) => `M${p[0].map(r1)}C${p.slice(1).map((q) => q.map(r1)).join(' ')}`;
  // A branch gets thinner towards its end and shows the fibres in it.
  function wood(p, w0, w1, color, base = '#d9ddf2') {
    const left = [], right = [], N = 16, id = `w${++uid}`;
    for (let i = 0; i <= N; i++) { const u = i / N, [x, y] = bez(p, u), [a, b] = nor(p, u), w = (w0 + (w1 - w0) * Math.pow(u, .75)) / 2; left.push([r1(x + a * w), r1(y + b * w)]); right.unshift([r1(x - a * w), r1(y - b * w)]); }
    const fibre = (k, o) => { const pts = []; for (let i = 0; i <= N; i++) { const u = i / N, [x, y] = bez(p, u), [a, b] = nor(p, u), w = (w0 + (w1 - w0) * Math.pow(u, .75)) / 2 * k; pts.push(`${r1(x + a * w)} ${r1(y + b * w)}`); } return `<path d="M${pts.join('L')}" fill="none" stroke="${o > 0 ? '#fff' : '#0b1743'}" stroke-opacity="${Math.abs(o)}" stroke-width="${r1(Math.max(.8, w0 / 11))}"/>`; };
    const [a, b] = [p[0], p[3]];
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"><stop offset="0" stop-color="${base}"/><stop offset=".42" stop-color="${color}"/></linearGradient><path d="M${left.join('L')}L${right.join('L')}Z" fill="url(#${id})" stroke="url(#${id})" stroke-linejoin="round"/>${fibre(.55, .42)}${fibre(.05, -.2)}${fibre(-.5, -.34)}`;
  }

  // ---------- leaf, bud, drop ----------
  const LEAF = (l) => `M0 0C${-l * .16} ${-l * .12} ${-l * .5} ${-l * .3} ${-l * .44} ${-l * .62}C${-l * .39} ${-l * .86} ${-l * .14} ${-l * .95} 0 ${-l * 1.12}C${l * .14} ${-l * .95} ${l * .39} ${-l * .86} ${l * .44} ${-l * .62}C${l * .5} ${-l * .3} ${l * .16} ${-l * .12} 0 0Z`;
  const drop = (s = 1, c = WATER) => `<g transform="scale(${s})"><path d="M0-15C6-6 10-1 10 5A10 10 0 0 1-10 5C-10-1-6-6 0-15Z" fill="${c}"/><path d="M-5 5A5 5 0 0 0 0 10.500" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/></g>`;
  /** @param {string} color @param {number} l @param {number} deg @param {{ logo?: string, water?: number, empty?: boolean, dry?: boolean, move?: boolean }} [o] */
  function leaf(color, l, deg, { logo, water = 0, empty = false, dry = false, move = true } = {}) {
    const id = `l${++uid}`, c = dry ? DRY : color, a = (deg * Math.PI) / 180, m = l * .6, x = Math.sin(a) * m, y = -Math.cos(a) * m;
    const veins = [.34, .52, .7].map((k) => `<path d="M0 ${-l * k}L${-l * .27} ${-l * (k + .13)}M0 ${-l * k}L${l * .27} ${-l * (k + .13)}"/>`).join('');
    const shape = `<g transform="rotate(${r1(deg)})"><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".58"/></linearGradient><path d="${LEAF(l)}" fill="#0d1a4a"/><path d="${LEAF(l)}" fill="${empty ? 'none' : `url(#${id})`}" stroke="${c}" stroke-width="${empty ? 2.6 : 1.4}"${empty ? ' stroke-dasharray="5 5"' : ''}/>${empty ? '' : `<g fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="${r1(l / 46)}"><path d="M0 0V${-l}"/>${veins}</g>`}</g>`;
    const size = l * .5, badge = logo && logos[logo] ? `<g transform="translate(${r1(x)} ${r1(y)})"${dry ? ' opacity=".6"' : ''}><clipPath id="c${id}"><circle r="${r1(size / 2)}"/></clipPath><circle r="${r1(size / 2 + 2)}" fill="#fff"/><g clip-path="url(#c${id})">${logos[logo].replace(/<svg([^>]*?)>/, (_, at) => `<svg${at.replace(/ (width|height|x|y)="[^"]*"/g, '')} x="${r1(-size / 2)}" y="${r1(-size / 2)}" width="${r1(size)}" height="${r1(size)}">`).replace(/ id="([^"]+)"/g, ` id="$1-${uid}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${uid})`)}</g></g>` : '';
    const wet = water ? `<g transform="translate(${r1(x + size * .62)} ${r1(y + size * .5)})">${drop(water)}</g>` : '';
    return move ? drift(shape + badge + wet, 2.4, 5 + (uid % 4)) : shape + badge + wet;
  }
  const bud = (s = 1, c = RED) => `<g transform="scale(${s})"><path d="M0 11C-9 7-11-3-6-10C-4-14-1-17 0-20C1-17 4-14 6-10C11-3 9 7 0 11Z" fill="${c}"/><path d="M0 11C-5 4-5-6 0-20M0 11C5 4 5-6 0-20" fill="none" stroke="#7c1322" stroke-width="1.500" opacity=".6"/></g>`;
  const lock = (c = '#fff') => `<g fill="none" stroke="${c}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"><path d="M-8-3V-9A8 8 0 0 1 8-9V-3"/><rect x="-12" y="-3" width="24" height="18" rx="4" fill="#0b1743"/><path d="M0 4v4"/></g>`;
  const label = (x, y, text, c = '#fff', size = 21, anchor = 'middle') => `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}"${/[\u0600-\u06ff]/.test(text) ? ' direction="rtl"' : ' direction="ltr"'} class="t">${text}</text>`;

  // ---------- the parts of the tree ----------
  const curve = ([, x, y]) => { const s = Math.sign(x - 500), dx = x - 500, dy = y - TOP[1]; return [[TOP[0] + dx * .035, TOP[1] + 26], [TOP[0] + dx * .1, TOP[1] + dy * .34], [TOP[0] + dx * .62 - s * 8, TOP[1] + dy * .46], [x, y]]; };
  const angle = (b) => { const p = curve(b), a = bez(p, .93); return Math.atan2(b[1] - a[0], -(b[2] - a[1])) * 180 / Math.PI * .8; };
  /** One branch with its small twigs, its bud and its leaf. */
  function branch(b, { t = -1, leafOf = {}, twigs = true, dry = false, noLeaf = false, noBud = false } = {}) {
    const [k, x, y, own] = b, color = dry ? DRY : own, p = curve(b), deg = angle(b), out = [];
    if (twigs) [[.52, 1], [.68, -1], [.82, 1]].forEach(([u, side], i) => {
      const [px, py] = bez(p, u), [nx, ny] = nor(p, u), l = 48 - i * 6, ex = px + nx * side * l * .8 + (x - px) * .18, ey = py + ny * side * l * .8 - 16;
      out.push(wood([[px, py], [px + (ex - px) * .3, py - 6], [ex - (ex - px) * .3, ey + 8], [ex, ey]], 4.500 - i * .7, 1.600, color, color), `<g transform="translate(${r1(ex)} ${r1(ey)})">${leaf(color, 25 - i * 2, deg + side * 42, { dry })}</g>`);
    });
    const main = wood(p, 15, 4, color);
    if (!noBud) out.push(`<g transform="translate(${r1(x)} ${r1(y + 1)}) rotate(${r1(deg)})">${bud(.62, dry ? DRY : RED)}</g>`);
    const tip = noLeaf ? '' : `<g transform="translate(${x} ${y - 6})">${leaf(color, 74, deg, { logo: k, dry, ...leafOf })}</g>`;
    return t < 0 || still ? main + out.join('') + tip : show(main, t, .6) + show(out.join(''), t + .5, .5) + (tip && pop(leaf(color, 74, deg, { logo: k, dry, ...leafOf }), x, y - 6, t + .7));
  }
  const trunk = () => wood([[500, SOIL + 40], [494, SOIL - 24], [506, TOP[1] + 60], [500, TOP[1] + 8]], 76, 44, '#c9cfec', '#eef1ff') + `<path d="M462 ${SOIL + 6}C470 ${SOIL - 12} 474 ${SOIL - 30} 476 ${SOIL - 46}M538 ${SOIL + 6}C530 ${SOIL - 12} 526 ${SOIL - 30} 524 ${SOIL - 46}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`;
  // The seed: a cube of bits, front, top and side.
  function seed(x = SEED[0], y = SEED[1], s = 1) {
    const c = 11, cells = [];
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const one = +bits[(r * 8 + q) % 12][(r * 3 + q * 5) % 11]; cells.push(`<rect x="${-44 + q * c + (one ? .8 : 2.700)}" y="${-44 + r * c + (one ? .8 : 2.700)}" width="${one ? 9.400 : 5.600}" height="${one ? 9.400 : 5.600}" rx="2" fill="${one ? '#eef3ff' : '#5b7be6'}"/>`); }
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-48-48-30-66H66L48-48Z" fill="#8ea2e8"/><path d="M48-48 66-66V30L48 48Z" fill="#33479c"/><rect x="-48" y="-48" width="96" height="96" rx="6" fill="#1b2f7d"/>${cells.join('')}</g>`;
  }
  const rootLine = (i) => { const k = i - 5.500, far = i % 2, x = 500 + k * 74, y = 760 - Math.abs(k) * 11 + far * 34; return [[500 + k * 8, 640], [500 + k * 14, 690], [x - k * 14, y - 62], [x, y]]; };
  // A root is one word: its own eleven bits, thick for one and thin for zero.
  function root(i, { t = -1, name = true, lost = false, from = 0, to = 11, color = GOLD, place = rootLine(i) } = {}) {
    const out = [`<path d="${line(place)}" fill="none" stroke="${color}" stroke-width="3" stroke-opacity=".45"${from || to < 11 ? ` pathLength="11" stroke-dasharray="${from ? `0 ${from} ${11 - from}` : `${to} 11`}"` : ''}/>`];
    for (let b = from; b < to; b++) { const [x, y] = bez(place, (b + .6) / 11), one = +bits[i][b], s = one ? 13 : 7, [nx, ny] = nor(place, (b + .6) / 11); out.push(`<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${one ? 3 : 2}" fill="${lost ? 'none' : one ? color : '#5b7be6'}"${lost ? ` stroke="${color}" stroke-width="1.500"` : ''} transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(Math.atan2(ny, nx) * 180 / Math.PI)})"/>`); }
    const [ex, ey] = place[3];
    if (name) out.push(label(r1(ex), r1(ey + 26), words[i], color, 18));
    return t < 0 ? out.join('') : show(out.join(''), t, .35);
  }
  const roots = (skip = [], o = {}) => words.map((_, i) => (skip.includes(i) ? '' : root(i, o))).join('');
  const ground = `<path d="M-400 ${SOIL + 6}C-100 ${SOIL - 8} 260 ${SOIL + 12} 500 ${SOIL}S1100 ${SOIL - 6} 1400 ${SOIL + 8}V1400H-400Z" fill="url(#soil)"/><path d="M-400 ${SOIL + 6}C-100 ${SOIL - 8} 260 ${SOIL + 12} 500 ${SOIL}S1100 ${SOIL - 6} 1400 ${SOIL + 8}" fill="none" stroke="#6f8be0" stroke-opacity=".55" stroke-width="2.500"/>`;
  const crown = (o = {}) => BRANCHES.map((b) => branch(b, o[b[0]] ?? {})).join('');
  const dim = (what, o = .2) => `<g opacity="${o}">${what}</g>`;
  const whole = () => roots() + trunk() + seed() + crown();
  const by = (k) => /** @type {any} */ (BRANCHES.find((b) => b[0] === k));
  const rest = (...skip) => BRANCHES.filter((b) => !skip.includes(b[0]));
  // A small tree of its own, for scenes with more than one.
  const small = (x, y, s, color, { t = -1, seeded = true, bare = false } = {}) => {
    const g = `<g transform="translate(${x} ${y}) scale(${s})">${seeded ? seed(0, 46, .62) : ''}${wood([[0, 26], [-2, 0], [2, -36], [0, -70]], 26, 14, '#c9cfec', '#eef1ff')}${bare ? '' : [[-74, -150, -34], [0, -186, 0], [74, -150, 34]].map(([a, b, deg]) => wood([[0, -56], [a * .2, -92], [a * .7, b + 44], [a, b]], 11, 3.500, color) + `<g transform="translate(${a} ${b})">${leaf(color, 50, deg)}</g>`).join('')}</g>`;
    return t < 0 ? g : show(g, t, .7);
  };

  // ---------- scenes ----------
  /** @type {Record<string, () => [string, number[]?]>} [picture, the part to look at: x, y, width, height] */
  const SCENES = {
    whole: () => [roots() + trunk() + seed() + crown({ btc: { leafOf: { water: 1 } }, eth: { leafOf: { water: 1.200 } }, sol: { leafOf: { water: .9 } } })],
    roots: () => [dim(trunk() + seed() + crown(), .16) + glow(500, 730, 250, GOLD, .16) + roots(), [120, 500, 760, 380]],
    seed: () => [dim(roots() + trunk() + crown(), .16) + glow(500, 590, 150, '#8fb0ff', .5) + seed(), [240, 400, 520, 380]],
    trunk: () => [dim(roots() + seed(), .16) + trunk() + crown({ ...Object.fromEntries(BRANCHES.map((b) => [b[0], { noLeaf: true, noBud: true, twigs: false }])) })],
    bud: () => { const b = by('eth'); return [dim(roots() + trunk() + seed() + rest('eth').map((x) => branch(x)).join(''), .16) + branch(b, { noLeaf: true, noBud: true }) + glow(b[1], b[2] - 6, 44, RED, .6) + `<g transform="translate(${b[1]} ${b[2]})">${bud(1.700)}</g>`, [330, 0, 340, 260]]; },
    leaf: () => { const b = by('eth'); return [dim(roots() + trunk() + seed() + rest('eth').map((x) => branch(x)).join(''), .16) + branch(b), [330, -40, 340, 260]]; },
    water: () => [dim(roots() + trunk() + seed(), .16) + crown(Object.fromEntries(BRANCHES.map((b, i) => [b[0], { leafOf: { water: [0, .8, 1.300, 0, 1.500, .7, 1, 0, 1.200][i] } }])))],

    // The wallet looks at one branch, the money is on another one.
    find: () => {
      const look = by('xrp'), won = by('sol');
      const tries = ['ltc', 'doge', 'btc', 'eth', 'trx'].map((k, i) => { const [, x, y] = by(k); return still ? '' : `<circle cx="${x}" cy="${y - 34}" r="50" fill="none" stroke="#fff" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;1;0" begin="${.9 + i * .5}s" dur=".55s"/></circle>`; }).join('');
      return [dim(roots() + trunk() + seed(), .55) + dim(rest('xrp', 'sol').map((b) => branch(b)).join(''), .3) + branch(look, { twigs: false, leafOf: { empty: true, logo: '', move: false } }) + label(look[1] - 90, look[2] - 104 - 24, text.empty, '#dbe4ff', 22) + tries
        + show(glow(won[1] + 14, won[2] - 36, 74, MINT, .5), 3.500) + branch(won, { leafOf: { water: 1.700 } }) + show(label(won[1] + 30, won[2] - 108, text.here, MINT, 28), 3.600)];
    },
    assets: () => [dim(roots() + trunk() + seed(), .6) + BRANCHES.map((b, i) => branch(b, { t: .2 + i * .28, leafOf: { water: [0, 1.200, 1.500, 0, 0, 1.300, 0, 0, 1.100][i] } })).join('')],
    repair: () => {
      const i = 7, p = rootLine(i), [ax, ay] = bez(p, .5);
      return [dim(trunk() + seed() + crown(), .38) + roots([i]) + root(i, { name: false, to: 4 }) + hide(label(r1(p[3][0]), r1(p[3][1] + 26), '?', GOLD, 26), 2.200) + root(i, { t: 2.300, from: 4, color: MINT }) + show(glow(r1(ax), r1(ay), 40, MINT, .45), 2.300), [250, 490, 560, 380]];
    },
    // The same roots with one more, secret, word give another tree.
    passphrase: () => {
      const other = BRANCHES.map((b) => wood(curve(b), 12, 3, '#b99cff', '#b99cff') + `<g transform="translate(${b[1]} ${b[2]})">${leaf('#b99cff', 66, angle(b), { water: b[0] === 'trx' ? 1.700 : 0 })}</g>`).join('');
      const stem = (x, c, base) => wood([[500 + Math.sign(x - 500) * 14, SOIL + 44], [500 + (x - 500) * .3, SOIL - 30], [x - (x - 500) * .06, SOIL - 40], [x, 366]], 50, 32, c, base);
      return [roots() + `<g transform="translate(-65 60) scale(.72)">${dim(crown(), .45)}</g>` + stem(295, '#c9cfec', '#eef1ff') + show(stem(705, '#b99cff', '#e4d8ff'), .8, .7) + show(`<g transform="translate(345 60) scale(.72)">${other}</g>`, 1.300, .8) + seed() + show(label(770, 500, '+ Passphrase', '#d9c8ff', 26), .9)];
    },
    // A key with holes: the task fills them.
    fixkey: () => {
      const [, x, y] = by('eth'), cell = (n, on) => `<rect x="${-36 + (n % 4) * 18.500}" y="${-46 + Math.floor(n / 4) * 18.500}" width="16" height="16" rx="4" fill="${on ? '#ffd0d4' : 'none'}" stroke="#ffd0d4" stroke-width="1.800"${on ? '' : ' stroke-dasharray="3 3"'}/>`, gone = [5, 10, 14];
      return [dim(roots() + trunk() + seed() + rest('eth').map((b) => branch(b)).join(''), .16) + branch(by('eth'), { noLeaf: true, noBud: true }) + `<g transform="translate(${x} ${y - 18}) scale(.95)">${bud(5.200, '#d8283d')}<g transform="translate(0 -2) scale(.86)">${[...Array(16).keys()].map((n) => cell(n, !gone.includes(n))).join('')}${gone.map((n, i) => show(cell(n, true).replace('fill="#ffd0d4"', `fill="${MINT}"`), 1 + i * .6, .3)).join('')}</g></g>`, [330, -130, 340, 290]];
    },
    // Rain has nothing to do with it: words first, then the seed, then the tree.
    create: () => [words.map((_, i) => root(i, { t: .2 + i * .1 })).join('') + pop(seed(0, 0), SEED[0], SEED[1], 1.500, .7) + show(trunk(), 2.200) + BRANCHES.map((b, i) => branch(b, { t: 2.700 + i * .13 })).join('')],
    keys: () => {
      const arm = [[96, 560], [60, 330], [190, 262], [850, 236]], rows = [...Array(7).keys()].map((n) => { const goal = 230 + n * 92; let u = 0; while (bez(arm, u)[0] < goal || u < .4) u += .004; const [x, y] = bez(arm, u).map(r1); return pop(leaf('#ff9a1f', 80, 0, { logo: 'btc' }), x, y - 14, .4 + n * .22) + `<g transform="translate(${x} ${y - 2})">${bud(.8)}</g>` + show(label(x, y + 42, `…/${n}`, '#ffe0bd', 20), .5 + n * .22); }).join('');
      return [dim(roots() + trunk() + seed() + rest('btc').map((b) => branch(b)).join(''), .08) + wood(arm, 26, 7, '#ff9a1f') + rows, [130, 80, 760, 330]];
    },
    // Only one leaf: no roots, no bud, nothing secret.
    check: () => { const [, x, y] = by('trx'); return [dim(trunk() + rest('trx').map((b) => branch(b, { noBud: true })).join(''), .08) + dim(branch(by('trx'), { noLeaf: true, noBud: true }), .3) + glow(x + 4, y - 30, 90, WATER, .28) + `<g transform="translate(${x} ${y - 4})">${leaf('#ff4256', 96, 8, { logo: 'trx' })}</g>` + pop(drop(2.300), x + 56, y - 34, .7, .6) + show(label(x, y + 60, text.only, '#dbe4ff', 21), 1), [430, -10, 350, 270]]; },
    // Water goes from leaf to leaf, also to leaves of other trees. More money, a wider stream. A flagged address is red.
    trace: () => {
      const A = [500, 330], to = [[250, 200, '#35efb0', 'sol', 13, 0], [760, 176, '#ff9a1f', 'btc', 22, 0], [700, 418, '#ff5a68', '', 9, 1]], from = [[190, 420, '#93a6ff', 'eth', 24, 0]];
      const path = ([x, y], [u, v]) => `M${x} ${y}C${(x + u) / 2} ${y - 60} ${(x + u) / 2} ${v + 40} ${u} ${v}`;
      const stream = (d, w, t, c = WATER) => draw(d, w, c, t, .9, 'stroke-opacity=".34"') + draw(d, Math.max(2, w / 6), '#e8faff', t, .9, 'stroke-opacity=".5"') + [0, 1, 2].map((n) => travel(d, drop(.62 + w / 60, c), t + .8 + n * .7, 2.100, 1)).join('');
      const spot = ([x, y, c, logo, , bad], t) => pop((bad ? glow(0, -34, 58, RED, .45) : '') + leaf(c, 84, x < 500 ? -14 : 14, { logo }) + (bad ? `<g transform="translate(10 -50)"><path d="M0-18 20 16H-20Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M0-6V5M0 11v.1" stroke="#a3182b" stroke-width="4.500" stroke-linecap="round"/></g>` : ''), x, y, t);
      const others = [[250, 214, -70], [760, 190, 90], [700, 432, 16], [190, 434, -20]].map(([x, y, d]) => dim(wood([[x + d, SOIL + 3], [x + d, SOIL - (SOIL - y) * .5], [x, y + (SOIL - y) * .4], [x, y - 10]], 22, 4, '#7f98ea', '#5a74cf'), .55)).join('');
      return [others + stream(path([190, 382], [500, 292]), from[0][4], .3) + spot(from[0], 0) + to.map((q, i) => stream(path([500, 292], [q[0], q[1] - 34]), q[4], 1.300 + i * .5, q[5] ? RED : WATER)).join('') + wood([[500, SOIL + 3], [496, 470], [504, 400], [500, 326]], 28, 6, '#c9cfec', '#eef1ff') + `<g transform="translate(500 334)">${leaf('#ff9a1f', 104, 0, { logo: 'btc', water: 1.300 })}</g>` + to.map((q, i) => spot(q, 2 + i * .5)).join(''), [100, 40, 800, 500]];
    },
    // The old chain is a dry branch. Its token moves over a graft to the living one.
    bep2: () => {
      const dry = [[500, 426], [430, 380], [330, 300], [250, 222]], live = [[500, 426], [570, 380], [680, 300], [752, 222]], cut = [[322, 292], [420, 170], [590, 170], [684, 292]];
      return [dim(roots() + seed(), .5) + trunk() + wood(dry, 22, 6, DRY, '#a9aec4') + `<g transform="translate(250 216)">${leaf(DRY, 92, -24, { logo: 'bnb', dry: true, move: false })}</g>` + [[290, 330, 160], [226, 300, 205], [360, 372, 140]].map(([x, y, d], i) => `<g transform="translate(${x} ${y}) rotate(${d})">${leaf(DRY, 34, 0, { dry: true, move: false })}</g>`).join('') + wood(live, 22, 6, '#f3ba2f') + `<g transform="translate(752 216)">${leaf('#f3ba2f', 100, 22, { logo: 'bnb' })}</g>`
        + draw(line(cut), 12, '#f3ba2f', .5, 1) + draw(line(cut), 3, '#fff0c2', .5, 1, 'stroke-dasharray="4 8"').replace(' stroke-dasharray="4 8"', '') + travel(line(cut), drop(1.500), 1.700, 1.800) + [[210, text.off, '#c3cbe6', 'BNB Beacon Chain'], [778, text.on, '#ffe09a', 'BNB Smart Chain']].map(([x, state, c, name]) => label(x, 72, name, c, 23) + label(x, 100, state, c, 20)).join('') + show(`<g transform="translate(826 196)">${drop(1.700)}</g>`, 3.400, .3), [90, 30, 820, 520]];
    },
    // The roots in three pots. Any two of them bring the tree back.
    shares: () => {
      const pot = (n, x, on) => `<g transform="translate(${x} 730)"${on ? '' : ' opacity=".38"'}><path d="M-84-34H84L64 74H-64Z" fill="#26408f" stroke="#8fb0ff" stroke-width="3" stroke-linejoin="round"/><path d="M-92-52H92V-30H-92Z" fill="#33519f" stroke="#8fb0ff" stroke-width="3" stroke-linejoin="round"/>${[0, 1, 2, 3].map((q) => `<g transform="translate(${-51 + q * 34} 0)">${[0, 1, 2, 3, 4].map((b) => { const one = +bits[n * 4 + q][b * 2], s = one ? 13 : 7; return `<rect x="${-s / 2}" y="${-16 + b * 16 - s / 2}" width="${s}" height="${s}" rx="2.500" fill="${one ? GOLD : '#7f98ea'}"/>`; }).join('')}</g>`).join('')}</g>`;
      const link = (x, t) => draw(`M${x} 676C${x} 640 ${500 + (x - 500) * .3} 650 ${500 + (x - 500) * .12} 640`, 7, GOLD, t, .7);
      return [pot(0, 230, true) + pot(1, 500, true) + pot(2, 770, false) + link(230, .6) + link(500, .9) + show(seed(), 1.500) + show(trunk() + crown(), 2, .9) + show(label(500, 850, text.two, '#dbe4ff', 27), 2.600), [60, -30, 880, 910]];
    },
    // A shell with a lock around the bud.
    bip38: () => { const [, x, y] = by('btc'); return [dim(roots() + trunk() + seed() + rest('btc').map((b) => branch(b)).join(''), .14) + branch(by('btc'), { noLeaf: true, noBud: true }) + `<g transform="translate(${x} ${y})">${glow(0, -10, 60, RED, .4)}${bud(2.700)}</g>` + show(`<g transform="translate(${x} ${y - 10})"><path d="M0 48C-46 34-56-14-34-46C-22-62-8-70 0-84C8-70 22-62 34-46C56-14 46 34 0 48Z" fill="#31438f" fill-opacity=".93" stroke="#8fb0ff" stroke-width="4"/><path d="M0 48V-84" stroke="#8fb0ff" stroke-width="3"/><g transform="translate(0 -8) scale(1.350)"><circle cy="2" r="24" fill="#0b1743"/>${lock('#ffd573')}</g></g>`, 1, .7), [x - 170, y - 150, 340, 260]]; },
    // The seed in a chest. The password opens the lid.
    keystore: () => {
      const lid = `<path d="M-120-6V-34A34 34 0 0 1-86-68H86A34 34 0 0 1 120-34V-6Z" fill="#33519f" stroke="#8fb0ff" stroke-width="4"/>`;
      return [dim(crown() + trunk(), .1) + glow(500, 560, 130, MINT, .3) + `<g transform="translate(500 640)"><rect x="-120" y="-8" width="240" height="124" rx="12" fill="#26408f" stroke="#8fb0ff" stroke-width="4"/>${still ? '' : `<g>${lid}<g transform="translate(0 -14)">${lock('#ffd573')}</g><animateTransform attributeName="transform" type="rotate" from="0 -120 -6" to="-68 -120 -6" begin="1.200s" dur=".7s" fill="freeze"/></g>`}${still ? `<g transform="rotate(-68 -120 -6)">${lid}</g>` : ''}</g>` + show(seed(500, 556, .86) + `<g transform="translate(612 566)">${bud(1.500)}</g>`, 1.700) + `<g transform="translate(500 700)">${['•', '•', '•', '•', '•', '•'].map((_, i) => show(`<circle cx="${-60 + i * 24}" r="6.500" fill="#ffd573"/>`, .2 + i * .13, .1)).join('')}</g>`, [230, 400, 540, 400]];
    },
    // Cuttings: young trees from the same seed.
    bip85: () => [roots([], { name: false }) + seed() + trunk() + dim(crown(), .28) + [[130, 1, '#7ff0bd'], [320, 1.500, '#8fb0ff'], [690, 2, '#ff9a1f'], [880, 2.500, '#b99cff']].map(([x, t, c]) => draw(`M500 ${SOIL + 40}C${500 + (x - 500) * .4} ${SOIL + 62} ${x - Math.sign(x - 500) * 40} ${SOIL + 60} ${x} ${SOIL + 34}`, 5, '#c9cfec', t - .7, .7) + small(x, SOIL - 10, .92, c, { t })).join(''), [-10, 0, 1020, 860]],
    // Three trees hold one leaf together. Two are enough to open it.
    multisig: () => {
      const L = [500, 236], arm = (x, c, t, on) => { const p = [[x, 456], [x, 350], [500 + (x - 500) * .42, 290], [500 + (x - 500) * .06, L[1] + 8]]; const g = wood(p, 16, 5, c); return on ? show(g, t) : dim(g, .32); };
      return [[[230, '#8fb0ff', 1], [500, '#7ff0bd', 1], [770, '#b99cff', 0]].map(([x, c, on], i) => small(x, SOIL - 10, 1, c, { bare: true }) + arm(x, c, .4 + i * .5, on) + show(`<g transform="translate(${x} 700)">${on ? `<circle r="24" fill="#0b5a4c"/><path d="M-10 0l7 8 14-16" fill="none" stroke="${MINT}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle r="24" fill="none" stroke="#8fa2df" stroke-width="3" stroke-dasharray="6 6"/>`}</g>`, .8 + i * .5)).join('') + show(glow(500, 180, 90, MINT, .4), 1.700) + `<g transform="translate(${L})">${leaf('#ff9a1f', 124, 0, { logo: 'btc', water: 1.700 })}</g>` + show(label(500, 780, text.sign, '#dbe4ff', 26), 1.900), [110, 60, 780, 750]];
    },
    // One key, written in two ways.
    key: () => {
      const one = (x, text) => `<g transform="translate(${x} 200)">${glow(0, -16, 70, RED, .35)}${bud(4.200)}</g>` + label(x, 300, text, '#ffd0d4', 24);
      return [dim(trunk() + crown(), .07) + one(350, 'WIF') + show(one(650, 'hex'), 1.200) + draw('M424 170C470 130 530 130 572 164', 5, '#fff', .5, .7) + draw('M576 216C530 252 470 252 428 220', 5, '#fff', 1.500, .7) + show('<path d="M560 148 576 168 552 174" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>', 1.100, .2) + show('<path d="M440 236 424 216 448 210" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>', 2.100, .2), [220, 60, 560, 280]];
    },
  };
  // The part to look at is made as wide or as high as the frame, so that the picture always fills it.
  const fit = ([x, y, w, h], ratio) => { const W = Math.max(w, h * ratio), H = W / ratio; return [x + w / 2 - W / 2, y + h / 2 - H / 2, W, H].map(r1).join(' '); };
  const ALL = [20, -40, 960, 890];
  return Object.assign(/** @param {string} name @param {number} [ratio] @param {string} [before] */ (name, ratio = 1.08, before) => {
    const [what, box = ALL] = (SCENES[name] ?? SCENES.whole)(), end = fit(box, ratio), start = before ? fit(before === 'whole' ? ALL : (SCENES[before]?.()[1] ?? ALL), ratio) : end;
    return { box: end, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${still ? end : start}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="tree"><defs><linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1a2c78"/><stop offset=".28" stop-color="#0c1746"/><stop offset="1" stop-color="#091335"/></linearGradient></defs>${still || start === end ? '' : `<animate attributeName="viewBox" from="${start}" to="${end}" dur=".9s" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .1 1" fill="freeze"/>`}${ground}${what}</svg>` };
  }, { names: Object.keys(SCENES) });
}
