// The first screen of the new home page as a still: a steel plate with the twelve public sample words, coins on its lines, and money going on from one address.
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
  const face = new T.MeshPhysicalMaterial({ map: picture(c, true), normalMap: normals(h, 9), normalScale: new T.Vector2(1, 1), metalness: .92, roughness: .3, clearcoat: .15, clearcoatRoughness: .2, emissive: '#fff', emissiveMap: picture(c, true), emissiveIntensity: .05 });
  const edge = new T.MeshStandardMaterial({ color, metalness: .95, roughness: .3 }), o = new T.Group();
  const pts = [[0, -.09], [.94, -.09], [1, -.045], [1, .045], [.94, .09], [.9, .075], [0, .075]].map(([x, y]) => new T.Vector2(x * r, y * r * 1.7));
  const body = new T.Mesh(new T.LatheGeometry(pts, 128), edge); body.rotation.x = Math.PI / 2; o.add(body);
  const mill = new T.InstancedMesh(new T.BoxGeometry(.012 * r, .012 * r * 2, .15 * r), edge, 150), M = new T.Matrix4();
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; M.makeRotationZ(a - Math.PI / 2).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0); mill.setMatrixAt(i, M); } o.add(mill);
  const fg = new T.CircleGeometry(r * .925, 96, 0, Math.PI * 2), fp = fg.attributes.position, fn = fg.attributes.normal; for (let i = 0; i < fp.count; i++) { const v = V(fp.getX(i) / r * .42, fp.getY(i) / r * .42, 1).normalize(); fn.setXYZ(i, v.x, v.y, v.z); } const f = new T.Mesh(fg, face); f.position.z = .075 * r * 1.7 + .012; o.add(f);
  o.traverse((n) => { n.castShadow = true; }); return o;
}
function studio(renderer) { // soft boxes of light, for the metal to mirror
  const s = new T.Scene(); s.background = new T.Color('#0a1129');
  const lamp = (c, k, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  lamp('#f4f7ff', 16, 6, 1.5, [-5, 7, 6]); lamp('#a9c0ff', 12, .8, 9, [-9, 2, 1]); lamp('#ffffff', 11, .7, 9, [8, 3, 4]); lamp('#6f92ff', 5, 12, 1.6, [0, 4, -9]); lamp('#dfe8ff', 5, 1.1, 5, [-4.4, 2, 9]); lamp('#c9d6ff', 1.6, 2.4, 3, [3.4, 4, 9]); lamp('#fff3dd', 5, 5, .5, [3, 6, 8]);
  return new T.PMREMGenerator(renderer).fromScene(s, .012).texture;
}
function glow(color, size, k) { const c = canvas(256, 256), g = c.getContext('2d'), f = g.createRadialGradient(128, 128, 0, 128, 128, 128); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#ffffff66'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, 256, 256); const s = new T.Sprite(new T.SpriteMaterial({ map: picture(c), color, transparent: true, opacity: k, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }

export async function draw(el, under, { words, lost, logos, phone }) {
  const w = el.clientWidth, h = el.clientHeight, r = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(devicePixelRatio); r.setSize(w, h, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene(); s.environment = studio(r);
  const key = new T.DirectionalLight('#f2f5ff', .9); key.position.set(-5, 8, 10); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -5 }); key.shadow.radius = 12; key.shadow.intensity = .62; key.shadow.bias = -.0004; key.shadow.normalBias = .02; s.add(key);
  const spot = (c, k, p, t, a) => { const l = new T.SpotLight(c, k, 0, a, .9, 1.6); l.position.set(...p); l.target.position.set(...t); s.add(l, l.target); return l; };
  spot('#fff6e6', 130, [-4.5, 5.5, 6.5], [-1, 1, 0], .42); spot('#7da0ff', 90, [6, 4, -3], [.5, 2, 0], .6); spot('#ffffff', 60, [2.5, 7, 7], [.8, 3.6, 0], .3);

  // the plate
  const f = plateFace(words, lost), q = new T.Shape(), x = W / 2, y = H / 2, k = .2;
  q.moveTo(-x + k, -y); q.lineTo(x - k, -y); q.absarc(x - k, -y + k, k, -Math.PI / 2, 0); q.lineTo(x, y - k); q.absarc(x - k, y - k, k, 0, Math.PI / 2); q.lineTo(-x + k, y); q.absarc(-x + k, y - k, k, Math.PI / 2, Math.PI); q.lineTo(-x, -y + k); q.absarc(-x + k, -y + k, k, Math.PI, Math.PI * 1.5);
  const front = new T.MeshPhysicalMaterial({ map: f.map, normalMap: f.normalMap, roughnessMap: f.rm, metalnessMap: f.rm, metalness: 1, roughness: 1, anisotropy: .5 });
  const plate = new T.Mesh(new T.ExtrudeGeometry(q, { depth: .2, bevelSize: .035, bevelThickness: .035, bevelSegments: 5, curveSegments: 20 }), [front, new T.MeshStandardMaterial({ color: '#8893ab', metalness: 1, roughness: .28 })]);
  plate.castShadow = plate.receiveShadow = true; const base = new T.Group(); base.add(plate); base.rotation.set(-.42, .3, .02, 'YXZ'); s.add(base);
  const steel = new T.MeshStandardMaterial({ color: '#aab4ca', metalness: 1, roughness: .25 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new T.Mesh(new T.CylinderGeometry(.075, .085, .05, 6), steel); p.rotation.set(Math.PI / 2, rnd() * 3, 0); p.position.set(a * (x - .14), b * (y - .14), .25); p.castShadow = true; base.add(p); }
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.47; floor.receiveShadow = true; s.add(floor); base.updateMatrixWorld(true);

  // lines from the plate to the coins, and on from the Bitcoin address
  const rod = (from, up, to, down, rad, color, em = .12) => { // leaves one end straight, reaches the other straight
    const l = from.distanceTo(to), m = new T.Mesh(new T.TubeGeometry(new T.CubicBezierCurve3(from, from.clone().addScaledVector(up, l * .42), to.clone().addScaledVector(down, l * .42), to), 140, rad, 24), new T.MeshPhysicalMaterial({ color, metalness: .8, roughness: .24, clearcoat: .5, clearcoatRoughness: .2, emissive: color, emissiveIntensity: em })); m.castShadow = m.receiveShadow = true; s.add(m);
  };
  const spots = {}, coins = [['sol', '#66F9A1', -1.72, 2.95, -.35, .4, -1.62], ['eth', '#627EEA', -.7, 3.95, -.3, .52, -.62], ['btc', '#F7931A', .62, 3.5, .3, .76, .55], ['trx', '#EF0027', 1.84, 2.75, -.1, .42, 1.74]];
  for (const [id, color, cx, cy, cz, cr, px] of coins) {
    const a = plate.localToWorld(V(px, y + .02, .1)), n = V(0, 1, 0).transformDirection(plate.matrixWorld), z = V(cx, cy - cr * .96, cz - .04);
    const socket = new T.Mesh(new T.CylinderGeometry(cr * .11 + .035, cr * .11 + .055, .12, 40), steel); socket.position.copy(a).addScaledVector(n, .04); socket.quaternion.setFromUnitVectors(V(0, 1, 0), n); socket.castShadow = true; s.add(socket);
    rod(a, n, z, V(0, -1, 0), cr * .03 + .016, color);
    const o = await coin(logos[id], color, cr); o.position.set(cx, cy, cz); o.rotation.set(-.08, .26 + (cx < 0 ? .16 : -.12), 0); s.add(o);
    const g = glow(color, cr * 4.4, .1); g.position.set(cx, cy, cz - .5); s.add(g); spots[id] = V(cx, cy, cz);
  }
  const amber = '#F7931A', red = '#ff3b4e', node = (id, p, rad, color, danger) => {
    const o = new T.Group(); const ring = new T.Mesh(new T.TorusGeometry(rad, rad * .13, 24, 90), new T.MeshPhysicalMaterial({ color, metalness: .8, roughness: .24, clearcoat: .5, emissive: color, emissiveIntensity: danger ? .5 : .12 })); o.add(ring);
    const disc = new T.Mesh(new T.SphereGeometry(rad, 64, 40), new T.MeshPhysicalMaterial({ color: danger ? '#8c1023' : '#8f9bb8', metalness: .7, roughness: .3, clearcoat: 1 })); disc.scale.z = .22; o.add(disc);
    if (danger) { const m = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .7 }), a = new T.Mesh(new T.CapsuleGeometry(rad * .1, rad * .55, 8, 16), m), b = new T.Mesh(new T.SphereGeometry(rad * .12, 20, 20), m); a.position.set(0, rad * .2, rad * .24); b.position.set(0, -rad * .48, rad * .22); o.add(a, b); }
    o.position.copy(p); o.rotation.set(-.08, .2, 0); o.traverse((n) => { n.castShadow = true; }); s.add(o); const g = glow(color, rad * 7, danger ? .3 : .08); g.position.copy(p).add(V(0, 0, -.3)); s.add(g); spots[id] = p;
  };
  const B = spots.btc, A = V(.98, 5.02, .15), C = V(.2, 5.62, 0), D = V(1.95, 5.55, .1), to = (a, b, k) => b.clone().sub(a).setLength(k);
  rod(B.clone().add(V(.12, .74, -.02)), V(0, 1, 0), A.clone().add(V(0, -.2, -.02)), V(0, -1, 0), .042, amber);
  rod(A.clone().add(to(A, V(.7, 5.4, 0), .2)), V(-.5, 1, 0).normalize(), C.clone().add(V(.02, -.16, 0)), V(.35, -1, 0).normalize(), .028, amber);
  rod(A.clone().add(to(A, V(1.8, 5.3, 0), .2)), V(.8, 1, 0).normalize(), D.clone().add(V(-.18, -.2, 0)), V(-.8, -1, 0).normalize(), .026, red, .5);
  node('path', A, .23, amber); node('end', C, .18, amber); node('risk', D, .29, red, true);

  const cam = new T.PerspectiveCamera(26, w / h, .1, 100), mid = V(.1, 1.95, 0), see = phone ? { hgt: 8.7, cx: .47, cy: .312, scale: .52 } : { hgt: 8.7, cx: .3, cy: .54, scale: .92 };
  const tall = see.hgt / see.scale, dist = tall / 2 / Math.tan(13 * Math.PI / 180); cam.position.set(mid.x + dist * .02, mid.y + dist * .1, dist); cam.lookAt(mid);
  cam.setViewOffset(w, h, (.5 - see.cx) * w, (.5 - see.cy) * h, w, h); cam.updateProjectionMatrix(); r.render(s, cam);
  floor.visible = false; const all = new T.Group(); all.add(...s.children); all.scale.y = -1; all.position.y = -2.94; s.add(all);
  r.shadowMap.autoUpdate = false; r.render(s, cam); under.width = el.width; under.height = el.height; under.getContext('2d').drawImage(el, 0, 0); // a still: draw once more for the page
  s.add(...all.children); s.remove(all); floor.visible = true; r.shadowMap.autoUpdate = true; r.render(s, cam);
  const at = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  spots.words = plate.localToWorld(V(-x, -y - .25, .2)); return Object.fromEntries(Object.entries(spots).map(([i, p]) => [i, at(p)]));
}
