// The seed, its twelve roots and its branches as a drawing (SVG text), for pages without the 3D picture. Pure, no DOM.
// Gold: the recovery words. Silver: the seed. Every branch: the colour of its coin. Green: found. Red: danger.
const COINS = ['#ff9a1f', '#a9c1ea', '#e0bd3c', '#93a6ff', '#f3ba2f', '#ff4256', '#35efb0', '#2fb0ff', '#b77bff'];
const n1 = (x) => Math.round(x * 10) / 10;

// What a picture shows: missing = numbers of lost words, mixed = words out of order, lit = the branch that counts, away = the branch a wallet looks at by mistake,
// coin = colour of that branch, ghost = a second tree from a passphrase, taken = the words are in wrong hands, cut = pieces of the words, from = tokens that leave a grey branch.
/** @param {{ missing?: number[], mixed?: boolean, lit?: number, away?: number, coin?: string, ghost?: boolean, taken?: boolean, cut?: boolean, from?: number, key?: string }} [what] */
export function treeArt({ missing = [], mixed = false, lit = -1, away = -1, coin, ghost = false, taken = false, cut = false, from = -1, key = '' } = {}) {
  const out = [], gold = taken ? '#ff6b6b' : '#ffc94d';
  const cx = 200, base = 232;
  const branch = (i, dx, tone) => {
    const a = ((-76 + i * 19) * Math.PI) / 180, len = i % 2 ? 150 : 118, x = cx + dx + Math.sin(a) * len * 1.12, y = 176 - Math.cos(a) * len;
    const mx = cx + dx + (x - cx - dx) * .46, my = 176 + (y - 176) * .52 - 6;
    const color = tone ?? (i === lit ? (coin ?? '#43d99a') : COINS[i]);
    const strong = lit < 0 && away < 0 && from < 0 ? 1 : i === lit || i === away ? 1 : .32;
    const line = `<path d="M${cx + dx} 214C${cx + dx} 190 ${n1(cx + dx + (mx - cx - dx) * .35)} ${n1(my + 26)} ${n1(mx)} ${n1(my)}S${n1(x - (x - mx) * .3)} ${n1(y + 14)} ${n1(x)} ${n1(y)}" fill="none" stroke="${color}" stroke-width="${i === lit ? 5 : 2.6}" stroke-linecap="round"${i === away || i === from ? ' stroke-dasharray="1 8"' : ''}/>`;
    const fork = `<rect x="${n1(mx - 5)}" y="${n1(my - 5)}" width="10" height="10" rx="2" fill="${color}" transform="rotate(18 ${n1(mx)} ${n1(my)})"/>`;
    const tip = i === away ? `<circle cx="${n1(x)}" cy="${n1(y)}" r="11" fill="#0d1a4a" stroke="${color}" stroke-width="2.6"/>`
      : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${i === lit ? 14 : 8}" fill="${color}"/>${i === lit ? `<path d="M${n1(x - 6)} ${n1(y)}l4.500 4.500 8-9" fill="none" stroke="#08261b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`;
    return `<g opacity="${tone ? .3 : strong}">${line}${fork}${tip}</g>`;
  };
  if (ghost) for (let i = 1; i < 8; i++) out.push(branch(i, 26, '#dfe7ff'));
  for (let i = 0; i < 9; i++) if (i !== lit) out.push(branch(i, 0));
  if (lit >= 0) out.push(branch(lit, 0));
  for (let i = 0; i < 12; i++) {
    const x = 42 + i * 28.7, s = 182 + i * 3.3, y = 338 - Math.abs(i - 5.5) * 7;
    const far = mixed ? 42 + ((i * 5 + 3) % 12) * 28.7 : x;
    const lost = missing.includes(i), drop = cut ? [0, -9, 0][Math.floor(i / 4)] : 0;
    out.push(`<path d="M${n1(s)} ${base + 20}C${n1(s)} ${base + 52} ${n1(far)} ${base + 44} ${n1(far)} ${n1(y - 12 + drop)}" fill="none" stroke="${gold}" stroke-width="2.6"${lost ? ' stroke-dasharray="1 7" stroke-linecap="round" opacity=".7"' : ''}/>`,
      `<rect x="${n1(far - 9)}" y="${n1(y - 9 + drop)}" width="18" height="12" rx="3" ${lost ? `fill="none" stroke="${gold}" stroke-width="2" stroke-dasharray="3 3"` : `fill="${gold}"`}/>`);
  }
  // the seed: a cube of bits
  let bits = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) bits += (r * 7 + c * 5 + r * c) % 3 ? `<rect x="${179.500 + c * 7}" y="${212 + r * 7}" width="5.500" height="5.500" rx="1.200" fill="#eef3ff"/>` : `<rect x="${181 + c * 7}" y="${213.500 + r * 7}" width="2.500" height="2.500" fill="#6f8be0"/>`;
  out.push(`<rect x="174" y="206.500" width="52" height="52" rx="7" fill="#1b2f7d"/>${bits}`);
  if (key) out.push(`<g transform="translate(318 52)" fill="none" stroke="#ff8c8c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle r="13"/><path d="M-9 10-42 43v11h13v-10h10"${key === 'broken' ? ' stroke-dasharray="7 9"' : ''}/></g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tree" viewBox="0 0 400 350" aria-hidden="true">${out.join('')}</svg>`;
}
// The picture of every help page: the same tree, showing where its problem sits.
export const HELP_ART = {
  '': {}, 'missing-word': { missing: [7] }, 'word-order': { mixed: true }, passphrase: { ghost: true }, 'password-strength': { ghost: true }, 'weak-words': { taken: true }, 'backup-parts': { cut: true, missing: [4, 5, 6, 7] }, electrum: { lit: 0, coin: '#ff9a1f' },
  'zero-balance': { lit: 6, away: 3 }, 'unknown-coin': {}, keystore: { lit: 3, coin: '#93a6ff', key: 'whole' }, 'damaged-key': { lit: 7, key: 'broken' }, compare: { lit: 4 }, scams: { taken: true }, blockchain: { lit: 0, coin: '#ff9a1f' },
  bep2: { lit: 4, coin: '#f3ba2f', from: 5 }, cardano: { lit: 7, coin: '#4d8dff' }, ton: { lit: 7, coin: '#2fb0ff' }, polkadot: { lit: 7, coin: '#ff4fa3' }, algorand: { lit: 7, coin: '#dfe7f7' }, monero: { lit: 7, coin: '#ff7a2f' }, lightning: { lit: 1, coin: '#ffd23d' },
};
