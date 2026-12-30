// The first screen of the new home page as a still: a steel plate with the twelve public sample words on a dark table, lines let into the table that lead to coins, and money going on from one address.
// All lies in one plane (x, y), z is up from the table. Nothing floats and nothing hangs on a string.
// Everything is made here from numbers and the project's own logos: no picture and no model is loaded.
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const picture = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);

function normals(c, depth, bend = 0) { // grey picture of heights to a normal map
  const { width: w, height: h } = c, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = canvas(w, h), g = o.getContext('2d'), d = g.createImageData(w, h);
  const at = (x, y) => s[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = (at(x - 1, y) - at(x + 1, y)) * depth + (x / w - .5) * bend, b = (at(x, y + 1) - at(x, y - 1)) * depth - (y / h - .5) * bend * .7, l = Math.hypot(a, b, 1);
    d.data[i] = (a / l * .5 + .5) * 255; d.data[i + 1] = (b / l * .5 + .5) * 255; d.data[i + 2] = (1 / l * .5 + .5) * 255; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return picture(o);
}
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

const W = 4.6, H = 3.1; // the plate
function plateFace(words, lost) {
  const w = 2300, h = 1550, hi = canvas(w, h), col = canvas(w, h), rgh = canvas(w, h), a = hi.getContext('2d'), b = col.getContext('2d'), c = rgh.getContext('2d');
  a.fillStyle = '#b4b4b4'; a.fillRect(0, 0, w, h); b.fillStyle = '#98a0b2'; b.fillRect(0, 0, w, h); c.fillStyle = 'rgb(0,92,255)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { // brushed along its length
    const y = rnd() * h, x = rnd() * w - 300, l = 60 + rnd() * 500, k = rnd() < .5;
    a.fillStyle = k ? '#ffffff07' : '#00000007'; a.fillRect(x, y, l, 1); b.fillStyle = k ? '#ffffff0a' : '#0008200c'; b.fillRect(x, y, l, 1.3); c.fillStyle = k ? 'rgba(0,150,255,.08)' : 'rgba(0,40,255,.08)'; c.fillRect(x, y, l, 1.5);
  }
  const X = 130, Y = 215, gx = 40, gy = 34, cw = (w - 2 * X - 2 * gx) / 3, ch = (h - Y - 120 - 3 * gy) / 4;
  const deep = (g, f, blur) => { g.save(); g.filter = `blur(${blur}px)`; f(g); g.restore(); };
  a.font = b.font = c.font = '600 58px Vazirmatn'; a.letterSpacing = b.letterSpacing = c.letterSpacing = '10px';
  const cut = (t, x, y, gold) => {
    deep(a, (g) => { g.fillStyle = '#141414'; g.fillText(t, x, y); }, 1.6);
    b.fillStyle = gold ? '#ffcf5a' : gold === null ? '#1c2338' : '#cdd6ee'; b.fillText(t, x, y); c.fillStyle = gold ? 'rgb(0,84,225)' : 'rgb(0,120,60)'; c.fillText(t, x, y);
  };
  a.textBaseline = b.textBaseline = c.textBaseline = 'middle';
  b.fillStyle = '#39425a'; cut('RECOVERY PHRASE', X + 6, 128, null);
  words.forEach((word, i) => {
    const x = X + (i % 3) * (cw + gx), y = Y + Math.floor(i / 3) * (ch + gy), none = i === lost;
    deep(a, (g) => { g.fillStyle = none ? '#1c1c1c' : '#8a8a8a'; box(g, x, y, cw, ch, 26); g.fill(); }, none ? 5 : 3);
    b.fillStyle = none ? '#05070f' : '#2b344b'; box(b, x, y, cw, ch, 26); b.fill(); c.fillStyle = none ? 'rgb(0,200,90)' : 'rgb(0,96,235)'; box(c, x, y, cw, ch, 26); c.fill();
    a.font = b.font = c.font = '500 50px Vazirmatn'; a.letterSpacing = b.letterSpacing = c.letterSpacing = '0px';
    if (!none) cut(String(i + 1), x + 34, y + ch / 2 + 4, false);
    a.font = b.font = c.font = '800 112px Vazirmatn'; a.letterSpacing = b.letterSpacing = c.letterSpacing = '2px';
    if (!none) cut(word, x + 124, y + ch / 2 + 6, true);
    else { b.strokeStyle = '#dfe7ff'; b.lineWidth = 7; b.setLineDash([30, 22]); box(b, x + 14, y + 14, cw - 28, ch - 28, 18); b.stroke(); b.setLineDash([]); b.textAlign = 'center'; b.fillStyle = '#fff'; b.fillText('?', x + cw / 2, y + ch / 2 + 6); b.textAlign = 'left'; }
  });
  const fit = (t) => { t.repeat.set(1 / W, 1 / H); t.offset.set(.5, .5); return t; };
  return { map: fit(picture(col, true)), normalMap: fit(normals(hi, 5, .75)), rm: fit(picture(rgh)) };
}

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function coin(svg, color, r) {
  const S = 1024, img = await load(svg), c = canvas(S, S), g = c.getContext('2d'), h = canvas(S, S), k = h.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, S, S); const m = S * .1; g.drawImage(img, m, m, S - 2 * m, S - 2 * m);
  const s = g.getImageData(0, 0, S, S), d = k.createImageData(S, S), C = new T.Color(color), base = [C.getStyle().match(/\d+/g)].flat().map(Number);
  for (let i = 0; i < s.data.length; i += 4) { // what differs from the coin's own colour stands out
    const v = Math.min(1, Math.hypot(s.data[i] - base[0], s.data[i + 1] - base[1], s.data[i + 2] - base[2]) / 170) * 150 + 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  k.putImageData(d, 0, 0); k.filter = 'blur(3px)'; k.drawImage(h, 0, 0); k.filter = 'none';
  k.lineWidth = 30; k.strokeStyle = '#d8d8d8'; k.beginPath(); k.arc(S / 2, S / 2, S * .465, 0, 7); k.stroke();
  const face = new T.MeshPhysicalMaterial({ map: picture(c, true), normalMap: normals(h, 12), normalScale: new T.Vector2(1, 1), metalness: .92, roughness: .3, clearcoat: .15, clearcoatRoughness: .2, emissive: '#fff', emissiveMap: picture(c, true), emissiveIntensity: .05 });
  const edge = new T.MeshStandardMaterial({ color, metalness: .95, roughness: .3 }), o = new T.Group();
  const pts = [[0, -.09], [.94, -.09], [1, -.045], [1, .045], [.94, .09], [.9, .075], [0, .075]].map(([x, y]) => new T.Vector2(x * r, y * r * 1.7));
  const body = new T.Mesh(new T.LatheGeometry(pts, 128), edge); body.rotation.x = Math.PI / 2; o.add(body);
  const mill = new T.InstancedMesh(new T.BoxGeometry(.012 * r, .012 * r * 2, .15 * r), edge, 150), M = new T.Matrix4();
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; M.makeRotationZ(a - Math.PI / 2).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0); mill.setMatrixAt(i, M); } o.add(mill);
  const fg = new T.CircleGeometry(r * .925, 96, 0, Math.PI * 2), fp = fg.attributes.position, fn = fg.attributes.normal; for (let i = 0; i < fp.count; i++) { const v = V(fp.getX(i) / r * .1, fp.getY(i) / r * .1, 1).normalize(); fn.setXYZ(i, v.x, v.y, v.z); } const f = new T.Mesh(fg, face); f.position.z = .075 * r * 1.7 + .012; o.add(f);
  o.traverse((n) => { n.castShadow = true; }); return o;
}
function studio(renderer) { // soft boxes of light, for the metal to mirror
  const s = new T.Scene(); s.background = new T.Color('#0a1129');
  const lamp = (c, k, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  lamp('#f4f7ff', 16, 6, 1.5, [-5, 7, 6]); lamp('#a9c0ff', 12, .8, 9, [-9, 2, 1]); lamp('#ffffff', 11, .7, 9, [8, 3, 4]); lamp('#6f92ff', 5, 12, 1.6, [0, 4, -9]); lamp('#dfe8ff', 5, 1.1, 5, [-4.4, 2, 9]); lamp('#c9d6ff', 1.6, 2.4, 3, [3.4, 4, 9]); lamp('#fff3dd', 5, 5, .5, [3, 6, 8]);
  const c = canvas(256, 256), g = c.getContext('2d'), f = g.createLinearGradient(0, 40, 256, 216); f.addColorStop(0, '#fff'); f.addColorStop(.35, '#9a9a9a'); f.addColorStop(.6, '#3c3c3c'); f.addColorStop(1, '#161616'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
  const roof = new T.Mesh(new T.PlaneGeometry(11, 11), new T.MeshBasicMaterial({ map: picture(c, true), color: new T.Color(2.3, 2.4, 2.7), side: T.DoubleSide })); roof.position.set(0, 8, 0); roof.rotation.x = Math.PI / 2; s.add(roof); // what flat things on the table mirror
  return new T.PMREMGenerator(renderer).fromScene(s, .012).texture;
}
function glow(color, size, k) { const c = canvas(256, 256), g = c.getContext('2d'), f = g.createRadialGradient(128, 128, 0, 128, 128, 128); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#ffffff66'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, 256, 256); const s = new T.Sprite(new T.SpriteMaterial({ map: picture(c), color, transparent: true, opacity: k, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }

function tag(text, kind) { // a small metal sign with an address on it
  const w = 1.42, h = .56, S = 640, c = canvas(S * w, S * h), b = canvas(S * w, S * h), g = c.getContext('2d'), k = b.getContext('2d'), danger = kind === 'risk';
  g.fillStyle = danger ? '#a30f26' : '#8d97ac'; g.fillRect(0, 0, c.width, c.height); k.fillStyle = '#b0b0b0'; k.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 2500; i++) { const y = rnd() * c.height, x = rnd() * c.width - 100, l = 40 + rnd() * 300, o = rnd() < .5; g.fillStyle = o ? '#ffffff0c' : '#0000000e'; g.fillRect(x, y, l, 1); }
  const put = (q, col, blur) => { q.save(); if (blur) q.filter = 'blur(1.5px)'; q.fillStyle = q.strokeStyle = col; q.lineWidth = 7; box(q, 22, 22, c.width - 44, c.height - 44, 34); q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `${danger ? 900 : 700} ${danger ? 270 : 116}px Vazirmatn`; q.fillText(text, c.width / 2, c.height / 2 + (danger ? 18 : 6)); q.restore(); };
  put(g, danger ? '#fff' : '#121a30'); put(k, '#222', true);
  const q = new T.Shape(), x = w / 2, y = h / 2, r = .09; q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.absarc(x - r, -y + r, r, -Math.PI / 2, 0); q.lineTo(x, y - r); q.absarc(x - r, y - r, r, 0, Math.PI / 2); q.lineTo(-x + r, y); q.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); q.lineTo(-x, -y + r); q.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const fit = (t) => { t.repeat.set(1 / w, 1 / h); t.offset.set(.5, .5); return t; }, map = fit(picture(c, true));
  const m = new T.Mesh(new T.ExtrudeGeometry(q, { depth: .1, bevelSize: .02, bevelThickness: .02, bevelSegments: 4 }), [new T.MeshStandardMaterial({ map, normalMap: fit(normals(b, 5)), metalness: danger ? .6 : .95, roughness: .34, emissive: danger ? '#ff2a45' : '#000', emissiveIntensity: danger ? .22 : 0 }), new T.MeshStandardMaterial({ color: danger ? '#b3152d' : '#98a3ba', metalness: .95, roughness: .28 })]);
  m.castShadow = m.receiveShadow = true; return m;
}

export async function draw(el, { words, lost, logos, address, phone }) {
  const w = el.clientWidth, h = el.clientHeight, r = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(devicePixelRatio); r.setSize(w, h, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene(); s.environment = studio(r);
  const table = new T.Group(); table.rotation.set(-.7, 0, .07, 'XYZ'); s.add(table); table.updateMatrixWorld(true);
  const lamp = (c, k, p, t, a, shade) => { const l = new T.SpotLight(c, k, 0, a, .95, 1.5); l.position.set(...p); l.target.position.set(...t); if (shade) { l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.radius = 9; l.shadow.bias = -.0003; l.shadow.normalBias = .015; l.shadow.camera.near = 3; l.shadow.camera.far = 30; } table.add(l, l.target); };
  lamp('#fff4e4', 105, [-5.5, 7.5, 7], [0, 1, 0], .62, true); lamp('#86a6ff', 34, [7, 3, 4.5], [.5, 1.5, 0], .8); lamp('#ffffff', 12, [1, -5, 7], [0, 0, 0], .5);

  // the plate
  const f = plateFace(words, lost), q = new T.Shape(), x = W / 2, y = H / 2, k = .2;
  q.moveTo(-x + k, -y); q.lineTo(x - k, -y); q.absarc(x - k, -y + k, k, -Math.PI / 2, 0); q.lineTo(x, y - k); q.absarc(x - k, y - k, k, 0, Math.PI / 2); q.lineTo(-x + k, y); q.absarc(-x + k, y - k, k, Math.PI / 2, Math.PI); q.lineTo(-x, -y + k); q.absarc(-x + k, -y + k, k, Math.PI, Math.PI * 1.5);
  const front = new T.MeshPhysicalMaterial({ map: f.map, normalMap: f.normalMap, roughnessMap: f.rm, metalnessMap: f.rm, metalness: 1, roughness: 1, anisotropy: .5 });
  const plate = new T.Mesh(new T.ExtrudeGeometry(q, { depth: .2, bevelSize: .035, bevelThickness: .035, bevelSegments: 5, curveSegments: 20 }), [front, new T.MeshStandardMaterial({ color: '#8893ab', metalness: 1, roughness: .28 })]);
  plate.castShadow = plate.receiveShadow = true; const base = new T.Group(); base.add(plate); base.position.z = .035; table.add(base);
  const steel = new T.MeshStandardMaterial({ color: '#aab4ca', metalness: 1, roughness: .25 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new T.Mesh(new T.CylinderGeometry(.075, .085, .05, 6), steel); p.rotation.set(Math.PI / 2, rnd() * 3, 0); p.position.set(a * (x - .14), b * (y - .14), .25); p.castShadow = true; base.add(p); }

  // the table: dark, fine grained, fading out to the page
  const gr = canvas(1024, 1024), gg = gr.getContext('2d'); gg.fillStyle = '#808080'; gg.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 90000; i++) { const v = 90 + rnd() * 80; gg.fillStyle = `rgba(${v},${v},${v},.5)`; gg.fillRect(rnd() * 1024, rnd() * 1024, 1.6, 1.6); }
  const gn = normals(gr, 1.1); gn.wrapS = gn.wrapT = T.RepeatWrapping; gn.repeat.set(7, 7);
  const fa = canvas(512, 512), fg = fa.getContext('2d'), fr = fg.createRadialGradient(256, 256, 60, 256, 256, 256); fr.addColorStop(0, '#fff'); fr.addColorStop(.55, '#bbb'); fr.addColorStop(1, '#000'); fg.fillStyle = fr; fg.fillRect(0, 0, 512, 512);
  const top = new T.Mesh(new T.PlaneGeometry(17, 17), new T.MeshStandardMaterial({ color: '#0a1538', metalness: 0, roughness: .82, normalMap: gn, alphaMap: picture(fa), transparent: true })); top.position.set(.2, 1.7, 0); top.receiveShadow = true; table.add(top);

  // lines let into the table, with corners of 45 degrees
  const line = (pts, wide, color, em = .35) => {
    const path = new T.CurvePath(), P = pts.map((p) => V(...p, 0)), cut = .16; let last = P[0];
    for (let i = 1; i < P.length; i++) { const end = i === P.length - 1, a = P[i].clone().sub(P[i - 1]).normalize(), stop = end ? P[i] : P[i].clone().addScaledVector(a, -cut); path.add(new T.LineCurve3(last, stop)); if (!end) { const n = P[i + 1].clone().sub(P[i]).normalize(); last = P[i].clone().addScaledVector(n, cut); path.add(new T.QuadraticBezierCurve3(stop, P[i], last)); } }
    const bed = new T.Mesh(new T.TubeGeometry(path, 260, wide * 1.7, 14), new T.MeshStandardMaterial({ color: '#040817', metalness: .6, roughness: .5 })), wire = new T.Mesh(new T.TubeGeometry(path, 260, wide, 16), new T.MeshPhysicalMaterial({ color, metalness: .6, roughness: .28, clearcoat: .6, emissive: color, emissiveIntensity: em }));
    bed.scale.z = .12; wire.scale.z = .42; bed.receiveShadow = wire.receiveShadow = true; table.add(bed, wire);
  };
  const spots = {}, put = (o, x, y, z, turn = 0) => { o.position.set(x, y, z); o.rotation.z = turn; table.add(o); };
  const coins = [['sol', '#66F9A1', -1.74, .06], ['eth', '#627EEA', -.58, -.04], ['btc', '#F7931A', .58, .05], ['trx', '#EF0027', 1.74, -.08]], cr = .46, cy = 2.56; // one straight row, one size
  for (const [id, color, cx, turn] of coins) { line([[cx, y - .1], [cx, cy]], .017, color, .6);
    const seat = new T.Mesh(new T.CircleGeometry(cr * 1.17, 96), new T.MeshStandardMaterial({ color: '#03060f', roughness: .7 })), rim = new T.Mesh(new T.TorusGeometry(cr * 1.17, .014, 16, 128), steel); seat.position.set(cx, cy, .012); rim.position.set(cx, cy, .012); seat.receiveShadow = true; table.add(seat, rim); // each coin lies in a seat cut into the table
    put(await coin(logos[id], color, cr), cx, cy, cr * .1, turn); }
  const amber = '#F7931A';
  line([[.58, cy], [.58, 4.1]], .024, amber, .6); line([[.58, 4.1], [.58, 4.72], [-.52, 5.35], [-.52, 5.6]], .02, amber, .6); line([[.58, 4.1], [.58, 4.72], [1.68, 5.35], [1.68, 5.6]], .017, '#ff3048', 1.1);
  put(tag(address, 'address'), .58, 4.05, .02); put(tag('bc1q …', 'end'), -.52, 5.75, .02); put(tag('!', 'risk'), 1.68, 5.75, .02);
  const g = glow('#ff3048', 3, .16); g.position.set(1.68, 5.75, .05); table.add(g); Object.assign(spots, { address: V(1.29, 4.05, .1), path: V(0, 5.05, 0), risk: V(2.39, 5.75, .1) });

  const cam = new T.PerspectiveCamera(24, w / h, .1, 100), mid = table.localToWorld(V(.1, 2.1, 0)), see = phone ? { hgt: 6.5, cx: .49, cy: .3, scale: .475 } : { hgt: 6.5, cx: .305, cy: .515, scale: .81 };
  const tall = see.hgt / see.scale, dist = tall / 2 / Math.tan(12 * Math.PI / 180); cam.position.set(mid.x, mid.y + dist * .03, mid.z + dist); cam.lookAt(mid);
  cam.setViewOffset(w, h, (.5 - see.cx) * w, (.5 - see.cy) * h, w, h); cam.updateProjectionMatrix(); r.render(s, cam);
  const at = (p) => { const v = table.localToWorld(p.clone()).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  return Object.fromEntries(Object.entries(spots).map(([i, p]) => [i, at(p)]));
}
