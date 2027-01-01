// The pictures of the 14 tools: each shows what the tool does, with real values from facts.json, story.js and tries.json.
import F from './facts.json';
import S from '../../src/story.js';
const cut = (a, n = 6, m = 4) => `${a.slice(0, n)}…${a.slice(-m)}`, net = (k) => S.nets.find((n) => n.k === k);
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const say = (x, y, text, c = '', at = 'start') => `<text x="${x}" y="${y}"${c && ` class="${c}"`} text-anchor="${at}">${text}</text>`;
const way = (d, c) => `<path class="${c}" d="${d}"/>`, coin = (k, x, y, r) => `<use href="#c-${k}" transform="translate(${x - r} ${y - r}) scale(${r / 12})"/>`;
const bend = (x1, y1, x2, y2, k = .5) => { const m = x1 + (x2 - x1) * k; return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`; };
const pad = (x, y, w, h, c, r = 8) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

const PICS = {
  // The words are right, the wallet looks at one path only; the money lies on another.
  find: () => { const paths = [0, 1, 2, 3, 6].map((i) => (i === 6 ? S.tries[25] : S.tries[i])), ys = [26, 60, 94, 128, 162];
    return svg(360, 188, [0, 1, 2].map((i) => way(`M0 ${88 + i * 6}H58`, 'g')).join('') + paths.map(([, a], i) => way(bend(58, 94, 176, ys[i], .55), i === 3 ? 'ok' : 'dim') + (i === 3 ? coin('eth', 192, ys[i], 13) + say(214, ys[i] + 5.5, cut(a), 'ok b') : `<circle class="ring" cx="188" cy="${ys[i]}" r="6"/>` + say(204, ys[i] + 5, cut(a), 'dim'))).join('')); },
  // The reel holds the real neighbours of the right word: all of them pass the checksum.
  repair: () => { const reel = ['task', 'tool', 'tooth', 'topic', 'trick'], ys = [22, 56, 96, 136, 170];
    return svg(360, 188, way('M0 96H16', 'g') + way('M344 96H360', 'g') + pad(122, 72, 116, 48, 'okb', 12) + say(24, 103, S.words[5], 'g b') + way('M94 96H122', 'g') + reel.map((w, i) => say(180, ys[i] + (i === 2 ? 8 : 6), w, i === 2 ? 'ok big' : i % 4 ? 'dim' : 'dim far', 'middle')).join('') + way('M238 96H266', 'g') + say(336, 103, S.words[7], 'g b', 'end')); },
  assets: () => { const k = ['btc', 'eth', 'trx', 'sol', 'xrp', 'doge'], ys = [18, 45, 72, 99, 126, 153].map((y) => y * .8 - .5);
    return svg(200, 136, k.map((c, i) => way(bend(0, 68 + (i - 2.5) * 3, 98, ys[i], .6), 'g')).join('') + k.map((c, i) => coin(c, 108, ys[i], 9.5) + say(124, ys[i] + 5, cut(net(c).a, 4, 3), 'lt')).join('')); },
  keys: () => svg(200, 136, F.addresses.map((a, i) => { const y = 25 + i * 30; return say(16, y + 5, i, 'dim') + say(38, y + 5, cut(a, 6, 4), 'lt') + `<rect class="hide" x="150" y="${y - 5}" width="36" height="10" rx="5"/>` + (i ? way(`M14 ${y - 15}H186`, 'hair') : ''); }).join('')),
  // Three parts, any two open the backup.
  shares: () => svg(200, 136, F.parts.map((p, i) => { const y = 22 + i * 46, on = i !== 1; return way(bend(on ? 92 : 92, y, on ? 154 : 126, on ? 68 : y, .6), on ? 'g' : 'dim dash') + pad(10, y - 16, 82, 32, on ? 'gb' : 'dimb') + say(51, y + 6, p[3], on ? 'g b' : 'dim', 'middle'); }).join('') + '<circle class="gf" cx="166" cy="68" r="13"/><path class="tick" d="M160 68l4.500 4.500 8-9"/>'),
  bip85: () => svg(200, 136, F.children.map((w, i) => { const y = 24 + i * 44; return way(bend(0, 68, 70, y, .6), 'g') + say(78, y + 5, w.slice(0, 2).join(' '), i ? 'g' : 'g') + `<circle class="gd" cx="70" cy="${y}" r="3.500"/>`; }).join('')),
  check: () => svg(360, 188, `<circle class="node" cx="52" cy="82" r="24"/>${coin('eth', 52, 82, 14)}` + say(52, 132, 'Ronin Bridge', 'lt', 'middle') + [-14, -7, 0, 7, 14].map((d) => way(`M78 ${82 + d * .5}C140 ${82 + d} 200 ${82 + d} 268 ${82 + d * .5}`, 'flow')).join('') + pad(116, 65, 114, 34, 'pill', 17) + say(173, 88, '173,600 ETH', 'wh b', 'middle') + '<circle class="bad" cx="294" cy="82" r="24"/><path class="badl" d="M294 70v14M294 92v.1"/>' + say(294, 132, '0x098B…2f96', 'bad b', 'middle') + say(284, 160, 'فهرست تحریم آمریکا', 'bad', 'middle')),
  bep2: () => svg(360, 188, `<g opacity=".35">${coin('bnb', 62, 84, 28)}</g>${way('M100 84H250', 'dash y')}${way('M238 73l12 11-12 11', 'y')}${coin('bnb', 296, 84, 36)}` + say(62, 148, 'BEP2', 'dim', 'middle') + say(296, 152, 'BNB Smart Chain', 'wh b', 'middle')),
  fixkey: () => { const k = F.wif.slice(0, 12), hole = 7; return svg(360, 188, `<g class="mono">${[...k].map((c, i) => (i === hole ? '' : `<text x="${32 + i * 27}" y="102" text-anchor="middle">${c}</text>`)).join('')}${pad(18 + hole * 27, 70, 28, 46, 'okb', 7)}<text class="ok" x="${32 + hole * 27}" y="102" text-anchor="middle">${k[hole]}</text><text class="dim sm" x="${32 + hole * 27}" y="50" text-anchor="middle">?</text></g>`); },
  key: () => svg(200, 136, say(14, 36, 'WIF', 'dim') + say(56, 37, cut(F.wif, 7, 4), 'wh b') + way('M84 56v24M78 74l6 6 6-6M112 80V56M106 62l6-6 6 6', 'bl') + say(14, 110, 'hex', 'dim') + say(56, 111, cut(F.hex, 7, 4), 'wh b')),
  bip38: () => svg(200, 136, say(100, 30, cut(F.wif, 7, 4), 'dim', 'middle') + way('M89 62v-6a11 11 0 0 1 22 0v6', 'bl') + pad(82, 61, 36, 28, 'blf', 7) + '<path class="tick" d="M100 71v8"/>' + say(100, 118, cut(F.lock, 7, 4), 'wh b', 'middle')),
  keystore: () => svg(360, 188, `<path class="file" d="M34 26h78l26 26v110a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8zM112 26v26h26"/><g class="mono xs"><text x="40" y="84">{"crypto":</text><text x="40" y="106">{"kdf":</text><text x="40" y="128">"scrypt"…</text></g>` + way('M150 98H204', 'bl') + way('M196 90l8 8-8 8', 'bl') + '<circle class="kring" cx="240" cy="98" r="19"/><path class="kbar" d="M259 98h72M312 98v16M328 98v12"/>'),
  multisig: () => svg(360, 188, [36, 94, 152].map((y, i) => { const on = i !== 2; return way(bend(74, y, on ? 196 : 130, on ? 94 : y, .6), on ? 'bl' : 'dim dash') + `<circle class="${on ? 'kring' : 'koff'}" cx="38" cy="${y}" r="11"/><path class="${on ? 'kbar' : 'koff'}" d="M49 ${y}h24M66 ${y}v8"/>`; }).join('') + coin('btc', 214, 94, 16) + say(238, 91, cut(F.multisig, 7, 4), 'wh b') + say(238, 113, '2 / 3', 'dim')),
  // The first words of the sample are these very bits.
  create: () => svg(360, 188, [0, 1, 2, 3].map((i) => { const y = 32 + i * 42; return `<text class="mono bits" x="18" y="${y + 5}">${S.bits[i]}</text>` + way(`M176 ${y}H232`, 'g') + say(244, y + 7, S.words[i], 'g big'); }).join('')),
};
// key: [title, line, wide]
const SAY = {
  find: ['پولم توی کیف پول نیست', 'کلمه‌ها درستن؟ بقیه‌ی مسیرها رو می‌گردیم.'], repair: ['یه کلمه‌م کمه یا اشتباهه', 'ترتیبش به هم خورده یا Passphrase یادت نیست؟ اون هم می‌شه.'],
  assets: ['این کلمه‌ها چی باز می‌کنن؟'], keys: ['همه‌ی آدرس‌ها و کلیدها'], shares: ['پشتیبان چند تکه'], bip85: ['چند کیف پول از یه پشتیبان'],
  check: ['این آدرس رو بررسی کن', 'موجودی، مسیر پول و ریسک. آنلاین، فقط با آدرس.'], bep2: ['توکن BEP2 مونده', 'شبکه‌ی قدیمی خاموش شده، ولی هنوز می‌شه منتقلش کرد.'],
  fixkey: ['چند حرفش ناخواناست', 'با آدرس همون کلید، حرف درست رو پیدا می‌کنیم.'], key: ['تبدیل WIF و hex'], bip38: ['قفل کردن با رمز'],
  keystore: ['فایل قفل‌شده دارم', 'Keystore، MetaMask یا Phantom. رمزش هم لازمه.'], multisig: ['کیف پولم چند امضا می‌خواد', 'آدرس‌هاش رو از کلیدهای عمومی بساز.'],
  create: ['یه کیف پول تازه می‌خوام', 'کلمه‌ها روی دستگاه خودت ساخته می‌شن، آفلاین.'],
};
const HAVE = [['words', 'کلمه‌هام', 'M4 8h9M19 8h9M4 16h9M19 16h9M4 24h9M19 24h9', ['find', 'repair', 'assets', 'keys', 'shares', 'bip85']], ['address', 'یه آدرس', 'M16 28c6-7 9-11 9-15a9 9 0 1 0-18 0c0 4 3 8 9 15zM16 10a3 3 0 1 0 .01 0', ['check', 'bep2']], ['key', 'کلید', 'M11 9a7 7 0 1 0 .01 0M18 16h11M25 16v5', ['fixkey', 'key', 'bip38']], ['file', 'فایل', 'M8 4h11l6 6v18H8zM19 4v6h6', ['keystore', 'multisig']], ['none', 'هیچی', 'M16 7v18M7 16h18', ['create']]];
export function jobs(site, all) {
  const mine = HAVE.flatMap((h) => h[3]); if (mine.length !== all.length || !all.every((k) => mine.includes(k) && PICS[k] && SAY[k])) throw 'a job is missing';
  const link = (k) => `${site}${k === 'check' || k === 'bep2' ? `${k}.html#fa` : `v4seed.html#${k},fa`}`;
  const tabs = HAVE.map(([id, name, d], i) => `<button type="button" role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg><span>${name}</span></button>`).join('');
  const panels = HAVE.map(([id, name, , list], i) => `<div class="panel n-${id}" role="tabpanel" id="p-${id}" aria-labelledby="t-${id}"${i ? ' hidden' : ''}>${list.map((k) => { const [b, line] = SAY[k]; return `<a class="tool${line ? ' wide' : ''} j-${k}" href="${link(k)}">${PICS[k]()}<span><span><b>${b}</b>${line ? `<small>${line}</small>` : ''}</span><svg class="open" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span></a>`; }).join('')}${i ? '' : '<p class="also">این‌ها رو هم می‌خونیم: <i>SeedQR</i><i>Xaman</i><i>SLIP39</i><i>Electrum</i><i>Monero</i><i>TON</i></p>'}</div>`).join('');
  return `<div class="tabs" role="tablist" aria-label="چی برات مونده؟">${tabs}</div><div class="panels">${panels}</div>`;
}
