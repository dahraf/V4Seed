// Sample for the new home page: one realistic tree, followed by the camera from the crown down to the roots.
// Everything is made here from numbers: no picture and no model is loaded.
import * as T from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let seedN = 20261;
const rnd = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();

// ---------- textures from noise ----------
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const vnoise = (x, y, px, py, s) => { // tiles every px, py
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const h = (a, b) => hash(((a % px) + px) % px, ((b % py) + py) % py, s);
  return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
};
const fbm = (x, y, px, py, s, n = 4) => { let a = .5, r = 0; for (let k = 0; k < n; k++) { r += a * vnoise(x, y, px, py, s + k); x *= 2; y *= 2; px *= 2; py *= 2; a *= .5; } return r; };
function maps(size, height, color, depth) {
  const H = new Float32Array(size * size), nor = new Uint8Array(size * size * 4), col = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = height(x / size, y / size);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, dx = (at(x - 1, y) - at(x + 1, y)) * depth, dy = (at(x, y - 1) - at(x, y + 1)) * depth, l = Math.hypot(dx, dy, 1);
    nor[i] = (dx / l * .5 + .5) * 255; nor[i + 1] = (dy / l * .5 + .5) * 255; nor[i + 2] = (1 / l * .5 + .5) * 255; nor[i + 3] = 255;
    const c = color(at(x, y), x / size, y / size); col[i] = c[0]; col[i + 1] = c[1]; col[i + 2] = c[2]; col[i + 3] = 255;
  }
  return [col, nor].map((d, k) => { const t = new T.DataTexture(d, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (!k) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; });
}
function bark(size) {
  const cells = (u, v, cx, cy, sd) => {
    const x = u * cx, y = v * cy, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const m = ((i + p) % cx + cx) % cx, n = ((j + q) % cy + cy) % cy, d = Math.hypot(i + p + hash(m, n, sd) - x, j + q + hash(m, n, sd + 1) - y);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return clamp((b - a) * 2.6);
  };
  const h = (u, v) => {
    const wu = u + (fbm(u * 7, v * 5, 7, 5, 3) - .5) * .13, wv = v + (fbm(u * 5, v * 5, 5, 5, 9) - .5) * .1;
    const big = cells(wu, wv, 13, 3, 1), little = cells(wu + .3, wv, 26, 9, 5), fib = fbm(u * 60, v * 9, 60, 9, 5, 3), fine = fbm(u * 40, v * 40, 40, 40, 8, 3);
    return Math.pow(big, .7) * .62 * (.55 + little * .5) + fib * .3 + fine * .16;
  };
  return maps(size, h, (H, u, v) => { const k = clamp(H * .95), m = clamp((fbm(u * 4, v * 4, 4, 4, 21) - .5) * 4) * k; return [mix(mix(20, 150, k), 86, m * .5), mix(mix(17, 138, k), 104, m * .5), mix(mix(16, 124, k), 84, m * .5)]; }, size / 90);
}
const soil = (size) => maps(size, (u, v) => fbm(u * 7, v * 7, 7, 7, 31, 5) + .5 * Math.pow(fbm(u * 26, v * 26, 26, 26, 41, 2), 2), (H, u, v) => { const k = clamp(H * 1.05 - .1), g = fbm(u * 5, v * 5, 5, 5, 55); return [mix(22, 104, k), mix(17, 78 + g * 14, k), mix(14, 58, k)]; }, size / 60);

function leafCard() { // a small twig with leaves, so that few cards make a dense crown
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.translate(S / 2, S); g.strokeStyle = '#3a3a2c'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -S * .5, 0, -S * .82); g.stroke();
  const one = (x, y, a, l, k) => {
    g.save(); g.translate(x, y); g.rotate(a); const w = l * .34, f = g.createLinearGradient(-w, 0, w, 0), q = (n) => Math.round(n * k);
    f.addColorStop(0, `rgb(${q(78)},${q(104)},${q(66)})`); f.addColorStop(.49, `rgb(${q(96)},${q(124)},${q(76)})`); f.addColorStop(.51, `rgb(${q(62)},${q(88)},${q(56)})`); f.addColorStop(1, `rgb(${q(74)},${q(100)},${q(62)})`);
    g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 1.3, -l * .25, -w * 1.05, -l * .72, 0, -l); g.bezierCurveTo(w * 1.05, -l * .72, w * 1.3, -l * .25, 0, 0); g.fill();
    g.strokeStyle = `rgba(190,215,160,.5)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .92); for (let n = 1; n < 5; n++) { const yy = -l * n * .18; g.moveTo(0, yy); g.lineTo(-w * .7, yy - l * .13); g.moveTo(0, yy); g.lineTo(w * .7, yy - l * .13); } g.stroke(); g.restore();
  };
  const sprig = (x, y, a, len, n) => { // a side shoot with small leaves on both sides
    g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len); g.stroke();
    for (let k = 1; k <= n; k++) { const q = -len * k / n, l = S * rr(.135, .175); one(0, q, -.95 + rr(-.3, .3), l, rr(.72, 1.15)); one(0, q + 5, .95 + rr(-.3, .3), l, rr(.72, 1.15)); }
    one(0, -len, rr(-.2, .2), S * .16, 1.1); g.restore();
  };
  sprig(0, -S * .16, -.95, S * .27, 3); sprig(0, -S * .24, .9, S * .28, 3); sprig(0, -S * .42, -.62, S * .26, 3); sprig(0, -S * .5, .66, S * .24, 3); sprig(0, -S * .56, 0, S * .25, 3);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- the shape ----------
// Branches reach for free space (space colonization), as real crowns do; the thickness follows da Vinci's rule.
function grow() {
  const N = [], add = (p, up) => { N.push({ p, up, kids: [], r: 0 }); if (up >= 0) N[up].kids.push(N.length - 1); return N.length - 1; };
  let at = add(V(0, .1, 0), -1);
  for (let y = .3; y < 2.35; y += .2) at = add(V(Math.sin(y * 1.25) * .16, y, Math.cos(y * 1.6) * .09 - .09), at);
  let far = [];
  while (far.length < 1500) {
    const p = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)), l = p.length(); if (l > 1 || l < .28) continue;
    p.set(p.x * 4.5, 5.35 + p.y * 2.75, p.z * 3.6); if (p.y < 3.1 + Math.abs(p.x) * .12) continue;
    if (fbm(p.x * .7 + 9, p.y * .8 + p.z * .5 + 9, 99, 99, 4, 2) < .3) continue; // gaps where the sky shows
    far.push(p);
  }
  const d = V();
  for (let it = 0; it < 90 && far.length; it++) {
    const pull = new Map();
    for (const a of far) { let best = -1, bd = 7; for (let i = 0; i < N.length; i++) { const q = N[i].p.distanceToSquared(a); if (q < bd) { bd = q; best = i; } } if (best >= 0) { const v = pull.get(best) ?? V(); v.add(d.copy(a).sub(N[best].p).normalize()); pull.set(best, v); } }
    if (!pull.size) break;
    const fresh = [];
    for (const [i, v] of pull) { const n = N[i]; if (n.kids.length > 2) continue; const old = n.up >= 0 ? V().copy(n.p).sub(N[n.up].p).normalize() : V(0, 1, 0); v.normalize().addScaledVector(old, .75).add(V(rr(-.3, .3), rr(-.22, .26), rr(-.3, .3))).normalize(); fresh.push(add(n.p.clone().addScaledVector(v, .2), i)); }
    far = far.filter((a) => !fresh.some((i) => N[i].p.distanceToSquared(a) < .115));
  }
  const E = 2.02;
  for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.r = n.kids.length ? Math.pow(n.kids.reduce((s, k) => s + Math.pow(N[k].r, E), 0), 1 / E) : .011; }
  const top = N[0].r, tips = [], lines = [];
  for (const n of N) n.r = Math.max(.009, n.r * mix(.46, .6, clamp(1 - n.p.y / 1.3)) / top);
  const walk = (from, first) => { const pts = [], rs = []; if (from >= 0) { pts.push(N[from].p); rs.push(Math.min(N[from].r * .8, N[first].r * 1.25)); } let i = first; for (;;) { const n = N[i]; pts.push(n.p); rs.push(n.r); if (!n.kids.length) break; const k = [...n.kids].sort((a, b) => N[b].r - N[a].r); for (const o of k.slice(1)) walk(i, o); i = k[0]; } lines.push({ pts, rs }); };
  walk(-1, 0);
  const twig = (from, v0, r, n, lvl) => {
    const q = [from], w = [r]; let p = from; const v = v0.clone();
    for (let k = 0; k < n; k++) { v.add(V(rr(-.38, .38), rr(-.22, .34), rr(-.38, .38))).normalize(); p = p.clone().addScaledVector(v, .13); q.push(p); w.push(Math.max(.0035, r * (1 - (k + .6) / n))); if (lvl || k > 0) tips.push([p, v.clone()]); if (lvl && k && rnd() < .75) twig(p, V(v.x + rr(-1, 1), v.y + rr(-.6, .7), v.z + rr(-1, 1)).normalize(), w[k + 1] * .8, 3, 0); }
    lines.push({ pts: q, rs: w });
  };
  for (const n of N) if (n.up >= 0 && n.p.y > 2.9) { const v = V().copy(n.p).sub(N[n.up].p).normalize(); if (!n.kids.length) twig(n.p, v, n.r * .95, 5, 1); else if (n.r < .06 && rnd() < .42) twig(n.p, V(v.x + rr(-1, 1), v.y + rr(-.4, .8), v.z + rr(-1, 1)).normalize(), Math.min(.016, n.r * .7), 4, 1); }
  return { lines, tips };
}
function rootLines(small) {
  const lines = [], ends = [], wide = small ? .41 : .64, deep = [2.05, 3.15, 2.5, 3.75, 2.95, 4.15, 3.5, 4.3, 3.0, 3.8, 2.45, 3.2];
  for (let i = 0; i < 12; i++) {
    const t = (i - 5.5) / 5.5, end = V(t * 4.7 * wide + (small ? 0 : rr(-.1, .1)), -deep[i] * (small ? 1.12 : 1), (i % 2 ? 1.05 : -.35) * (1 - Math.abs(t) * .3)), a = Math.atan2(end.z + (i % 2 ? .5 : -.7), t || .1);
    const pts = [V(Math.cos(a) * .2, .95, Math.sin(a) * .2), V(Math.cos(a) * .36, .42, Math.sin(a) * .36), V(Math.cos(a) * .66, .02, Math.sin(a) * .62)], rs = [.12, .21, .19];
    const s = pts[2], M = 22, p1 = rr(0, 6), p2 = rr(0, 6);
    for (let k = 1; k <= M; k++) { const u = k / M, w = Math.sin(u * Math.PI); pts.push(V(mix(s.x, end.x, Math.pow(u, .82)) + (Math.sin(u * 9 + p1) * .13 + Math.sin(u * 21 + p2) * .05) * w, mix(s.y, end.y, Math.pow(u, 1.12)) + Math.sin(u * 12 + p2) * .09 * w, mix(s.z, end.z, u) + Math.cos(u * 10 + p1) * .14 * w)); rs.push(mix(.17, .024, Math.pow(u, .62))); }
    lines.push({ pts, rs }); ends.push(end);
    const shoot = (from, dir, r, n, lvl) => { const q = [from], w = [r * .8]; let p = from.clone(); const v = dir.clone(); for (let k = 0; k < n; k++) { v.add(V(rr(-.42, .42), rr(-.36, .2), rr(-.42, .42))).normalize(); p = p.clone().addScaledVector(v, .1 + .03 * lvl); q.push(p); w.push(Math.max(.0035, r * (1 - (k + 1) / n) + .003)); if (lvl > 0 && rnd() < .42) shoot(p, V(v.x + rr(-1, 1), v.y - rr(0, .7), v.z + rr(-1, 1)).normalize(), r * .5, Math.ceil(n * .6), lvl - 1); } lines.push({ pts: q, rs: w }); };
    for (let k = 6; k < pts.length - 1; k++) if (rnd() < (small ? .5 : .72)) { const v = V().copy(pts[k + 1]).sub(pts[k]).normalize(); shoot(pts[k], V(v.x * .5 + rr(-.9, .9), v.y * .5 - rr(.1, .9), v.z + rr(-.9, .9)).normalize(), rs[k] * .42, 7 + Math.floor(rnd() * 6), small ? 1 : 2); }
  }
  return { lines, ends };
}
// One skin over all lines. The surface itself is uneven, not only the picture on it.
function skin(lines, { min = 4, rough = .16, tile = 1.15 }) {
  const P = [], U = [], I = [], A = [], X = V(), Y = V(), D = V(), Q = V(), c = V();
  for (const { pts, rs } of lines) {
    if (pts.length < 2) continue;
    const big = Math.max(...rs), seg = big > .3 ? 40 : big > .1 ? 18 : big > .04 ? 9 : big > .015 ? 6 : min, cuts = big > .1 ? 4 : big > .03 ? 2 : 1;
    const curve = pts.length > 2 ? new T.CatmullRomCurve3(pts) : null, n = (pts.length - 1) * cuts, base = P.length / 3; X.set(1, 0, .01); let len = 0, last = pts[0];
    const turns = Math.max(1, Math.round(big * 6.28 / tile * 1.6)), off = rnd();
    for (let i = 0; i <= n; i++) {
      const u = i / n; curve ? curve.getPoint(u, c) : c.copy(pts[0]).lerp(pts[1], u); curve ? curve.getTangent(u, D) : D.copy(pts[1]).sub(pts[0]).normalize();
      X.addScaledVector(D, -X.dot(D)).normalize(); Y.crossVectors(D, X); len += c.distanceTo(last); last = c.clone();
      const f = u * (rs.length - 1), j = Math.min(rs.length - 2, Math.floor(f)), r0 = mix(rs[j], rs[j + 1], f - j);
      for (let s = 0; s <= seg; s++) {
        const a = s / seg * Math.PI * 2, k = big > .06 ? 1 + rough * (fbm(Math.cos(a) * 1.5 + 5 + off * 9, len * .9 + Math.sin(a) * 1.5 + 5, 99, 99, 7, 3) * 2 - .95) + (big > .3 ? (.09 * Math.sin(a * 5 + len * .5) + .05 * Math.sin(a * 8 - len * .8)) * clamp(1.5 - len * .28) : 0) : 1;
        Q.copy(c).addScaledVector(X, Math.cos(a) * r0 * k).addScaledVector(Y, Math.sin(a) * r0 * k); P.push(Q.x, Q.y, Q.z); U.push(s / seg * turns + off, len / tile);
        A.push(1);
      }
      if (i) for (let s = 0; s < seg; s++) { const p = base + (i - 1) * (seg + 1) + s, q = p + seg + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function makeScene(canvas, { small, still }) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200);
  scene.fog = new T.FogExp2('#1b3479', .018);
  const time = { value: 0 }, under = { value: 0 };

  // Sky after sunset: deep blue, a pale glow low behind the tree, far hills, a few stars.
  const sky = new T.Mesh(new T.SphereGeometry(120, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { under }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float under;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.13+n(p*9.)*.07;}
void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z);vec3 c=mix(vec3(.022,.055,.19),vec3(.0035,.009,.045),smoothstep(-.02,.75,y));
float g=exp(-pow(a*1.15+.12,2.)*2.4)*exp(-max(y,0.)*5.5);c+=vec3(.12,.18,.36)*g*.8;c+=vec3(.5,.34,.22)*exp(-pow(a+.12,2.)*4.)*exp(-max(y,0.)*17.)*.4;
float cl=smoothstep(.42,.75,b(vec2(a*2.4,y*11.)+3.));c+=vec3(.05,.075,.16)*cl*exp(-abs(y-.17)*7.)*.55;
vec2 q=vec2(a*70.,y*70.),s=floor(q);float r=h(s);c+=step(.987,r)*smoothstep(.16,.0,length(fract(q)-.5))*smoothstep(.12,.45,y)*vec3(.55,.62,.8)*r;
float h1=.045+.06*b(vec2(a*2.6,1.)),h2=.008+.04*b(vec2(a*5.,7.))+.011*n(vec2(a*60.,2.))+.007*n(vec2(a*170.,4.))+.004*n(vec2(a*420.,6.));c=mix(c,vec3(.014,.034,.11)+vec3(.04,.055,.1)*g,smoothstep(h1+.003,h1-.003,y));c=mix(c,vec3(.004,.011,.036),smoothstep(h2+.002,h2-.002,y));
vec3 e=mix(vec3(.007,.008,.016),vec3(.032,.026,.03),smoothstep(-.7,.5,y))*(.6+.8*b(v.xy*7.+v.z*5.));gl_FragColor=vec4(mix(c,e,under),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  sky.renderOrder = -1; scene.add(sky);
  { const room = new T.Scene(), s = (c, p, pos, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m); }; room.add(new T.Mesh(new T.SphereGeometry(20), new T.MeshBasicMaterial({ color: '#14265c', side: T.BackSide }))); s('#9db8ff', 2.2, [0, 14, 2], 22, 16); s('#c4d4ff', 3, [-10, 5, -9], 10, 9); s('#ffd9b0', .7, [11, 3, 9], 8, 7); s('#1a1410', 1, [0, -12, 0], 40, 40); const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(room, .05).texture; scene.environmentIntensity = .62; }
  const moon = new T.DirectionalLight('#c3d4ff', 3.7); moon.position.set(-9, 13, -5.5); moon.target.position.set(0, 3.5, 0); moon.castShadow = true; moon.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .035; moon.shadow.radius = 4;
  const warm = new T.DirectionalLight('#ffdcb8', 1.15); warm.position.set(7, 4.5, 10); scene.add(moon, moon.target, warm);
  const lamp = new T.PointLight('#ffe6c8', 0, 16, 1.6); lamp.position.set(1.2, -1.2, 5.2); const lamp2 = new T.PointLight('#8fb0ff', 0, 14, 1.7); lamp2.position.set(-3.2, -2, -2.6); scene.add(lamp, lamp2);

  const size = small ? 256 : 512, [bc, bn] = bark(size), [sc, sn] = soil(size);
  const { lines, tips } = grow(), roots = rootLines(small);
  const barkMat = new T.MeshStandardMaterial({ map: bc, normalMap: bn, normalScale: new T.Vector2(1.5, 1.5), roughness: .92 });
  const wood = new T.Mesh(skin(lines, {}), barkMat); wood.castShadow = wood.receiveShadow = true; scene.add(wood);
  const rootMat = barkMat.clone(); rootMat.color.set('#c4b8aa'); rootMat.normalScale.set(1.2, 1.2);
  const rootMesh = new T.Mesh(skin(roots.lines, { rough: .3, tile: .8 }), rootMat); rootMesh.receiveShadow = true; scene.add(rootMesh);

  // Leaves: cards with a few leaves each, shaded as one round crown, darker inside, light shining through from behind.
  const per = small ? 5 : 9, count = Math.min(small ? 9000 : 22000, tips.length * per), card = new T.PlaneGeometry(.42, .42); card.translate(0, .19, 0);
  const leafMat = new T.MeshStandardMaterial({ map: leafCard(), alphaTest: .4, side: T.DoubleSide, roughness: .95, envMapIntensity: .55 });
  leafMat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;varying vec3 vW;')
      .replace('#include <beginnormal_vertex>', 'vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 objectNormal=normalize(normalize(at-vec3(0.,4.6,0.))*1.25+vec3(sin(at.x*7.),cos(at.y*9.),sin(at.z*8.))*.45);')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*objectNormal;')
      .replace('#include <project_vertex>', 'vec4 mvPosition=instanceMatrix*vec4(transformed,1.);float sw=position.y*.35;mvPosition.xyz+=vec3(sin(time*1.1+at.x*1.7+at.y),sin(time*1.7+at.z*2.3)*.5,cos(time*.9+at.y*2.))*(.012+sw*.12);vW=mvPosition.xyz;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>', 'vec3 toC=normalize(cameraPosition-vW);float thru=pow(max(dot(toC,normalize(vec3(9.,-9.5,5.5))),0.),2.);outgoingLight+=diffuseColor.rgb*vec3(.75,.95,.6)*thru*.32;\n#include <opaque_fragment>');
  };
  const leaves = new T.InstancedMesh(card, leafMat, count), o = new T.Object3D(), c = new T.Color(), mid = V(0, 5, 0), dir = V();
  for (let i = 0; i < count; i++) {
    const [p, d] = tips[Math.floor(rnd() * tips.length)]; o.position.copy(p).add(V(rr(-.17, .17), rr(-.13, .15), rr(-.17, .17)));
    dir.copy(d).add(V(rr(-1, 1), rr(-.7, .8), rr(-1, 1))).normalize(); o.quaternion.setFromUnitVectors(V(0, 1, 0), dir); o.rotateY(rr(0, 6.28)); o.scale.setScalar(rr(.62, 1.18)); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix);
    const out = clamp(V().copy(p).sub(mid).divide(V(4.5, 2.7, 3.6)).length()), up = clamp((p.y - 3) / 4.5), k = mix(.2, .95, out * out * out) * mix(.62, 1.05, up) * rr(.7, 1.2);
    c.setRGB(k * rr(.8, 1.12), k, k * rr(.82, 1.05)); leaves.setColorAt(i, c);
  }
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false; scene.add(leaves);

  // The ground, seen from above and, once the camera goes under it, from below.
  const lift = (x, z) => .16 * Math.exp(-(x * x + z * z) * .45) + (fbm(x * .5 + 50, z * .5 + 50, 199, 199, 12, 3) - .45) * .42 * clamp(Math.hypot(x, z) * .25);
  const gg = new T.PlaneGeometry(90, 90, small ? 90 : 150, small ? 90 : 150); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const f = 45, x = Math.sign(p.getX(i)) * Math.pow(Math.abs(p.getX(i)) / f, 1.9) * f, z = Math.sign(p.getZ(i)) * Math.pow(Math.abs(p.getZ(i)) / f, 1.9) * f; p.setXYZ(i, x, lift(x, z), z); gg.attributes.uv.setXY(i, x / 2.3, z / 2.3); } gg.computeVertexNormals(); }
  const ground = new T.Mesh(gg, new T.MeshStandardMaterial({ map: sc, normalMap: sn, normalScale: new T.Vector2(.3, .3), roughness: 1, color: '#1f2b2a', side: T.DoubleSide })); ground.receiveShadow = true; scene.add(ground);
  const blade = new T.BufferGeometry(); blade.setAttribute('position', new T.Float32BufferAttribute([-.006, 0, 0, .006, 0, 0, -.0045, .1, .014, .0045, .1, .014, 0, .2, .06], 3)); blade.setAttribute('normal', new T.Float32BufferAttribute([0, .5, .85, 0, .5, .85, 0, .7, .7, 0, .7, .7, 0, .95, .3], 3)); blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const gn = small ? 34000 : 90000, gm = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, envMapIntensity: .35 }), grass = new T.InstancedMesh(blade, gm, gn);
  gm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  for (let i = 0; i < gn; i++) { const a = rr(0, 6.283), r = .45 + Math.pow(rnd(), .85) * (small ? 17 : 15), x = Math.cos(a) * r * .9, z = Math.sin(a) * r + 1.5, t = fbm(x * .8 + 40, z * .8 + 40, 199, 199, 3, 3); o.position.set(x, lift(x, z) - .01, z); o.rotation.set(rr(-.35, .35), rr(0, 6.28), rr(-.35, .35)); o.scale.set(rr(.8, 1.7) * (1 + r * .05), rr(.4, 1.25) * mix(.3, 1.7, t), 1); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); const k = rr(.5, 1.1) * mix(.5, 1.1, t); c.setRGB(.05 * k, .092 * k, .05 * k); grass.setColorAt(i, c); }
  grass.receiveShadow = true; grass.frustumCulled = false; scene.add(grass);

  // Under the ground: stones, crumbs of soil and slow dust in the light.
  const stone = new T.IcosahedronGeometry(1, 2); { const p = stone.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = 1 + (fbm(v.x * 1.4 + 9, v.y * 1.4 + v.z * 1.9 + 9, 99, 99, 6, 3) - .45) * .8; p.setXYZ(i, v.x * k, v.y * k * .72, v.z * k); } stone.computeVertexNormals(); }
  const sm = small ? 220 : 520, stones = new T.InstancedMesh(stone, new T.MeshStandardMaterial({ map: sc, normalMap: sn, roughness: 1 }), sm);
  for (let i = 0; i < sm; i++) { const big = i < sm * .16, z = big ? rr(-7, -2.2) : rr(-6, 1.6); o.position.set(rr(-9, 9), -rr(.25, 7.5), z); o.rotation.set(rr(0, 6), rr(0, 6), rr(0, 6)); o.scale.setScalar(big ? rr(.12, .5) : rr(.012, .06)); o.updateMatrix(); stones.setMatrixAt(i, o.matrix); const k = rr(.5, 1.25); c.setRGB(k, k * .95, k * .92); stones.setColorAt(i, c); }
  stones.frustumCulled = false; scene.add(stones);
  const back = new T.Mesh(new T.PlaneGeometry(60, 26, 90, 40), new T.MeshStandardMaterial({ map: sc.clone(), normalMap: sn.clone(), normalScale: new T.Vector2(2, 2), roughness: 1, color: '#7b7480' })); for (const t of [back.material.map, back.material.normalMap]) t.repeat.set(16, 7); { const p = back.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (fbm(p.getX(i) * .5 + 60, p.getY(i) * .5 + 60, 299, 299, 17, 4) - .5) * 3.2); back.geometry.computeVertexNormals(); } back.position.set(0, -13.2, -4.6); scene.add(back);
  const dn = small ? 160 : 380, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dp[i * 3] = rr(-6, 6); dp[i * 3 + 1] = -rr(.1, 6); dp[i * 3 + 2] = rr(-2.5, 5); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const g = dot.getContext('2d'), f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); }
  const dust = new T.Points(dg, new T.PointsMaterial({ map: new T.CanvasTexture(dot), size: .035, transparent: true, opacity: 0, depthWrite: false, color: '#ffe3bd', blending: T.AdditiveBlending })); scene.add(dust);

  const FOG = new T.Color('#0d1c4a'), EARTH = new T.Color('#0b0a10');
  // Way of the camera: [part of the way, place, point it looks at]
  const WAY = small
    ? [[0, V(0, 1.8, 31), V(0, 3.3, 0)], [.17, V(-.4, 1.0, 13), V(0, 1.7, 0)], [.28, V(-.2, .42, 7.2), V(0, .15, 0)], [.38, V(0, -1.1, 9.2), V(0, -1.7, 0)], [.56, V(0, -1.9, 17.6), V(0, -2.75, 0)], [1, V(.5, -2, 17.2), V(0, -2.75, 0)]]
    : [[0, V(1.4, 1.5, 21.5), V(0, 3.75, 0)], [.17, V(-1.6, .95, 10.5), V(0, 1.5, 0)], [.28, V(-1.2, .42, 6.2), V(0, .15, 0)], [.38, V(-.5, -.9, 7.6), V(0, -1.35, 0)], [.56, V(.4, -2.05, 12), V(0, -2.15, 0)], [1, V(-.7, -2.15, 11.3), V(0, -2.2, 0)]];
  const px = new T.CatmullRomCurve3(WAY.map((w) => w[1]), false, 'centripetal'), lx = new T.CatmullRomCurve3(WAY.map((w) => w[2]), false, 'centripetal'), look = V();
  const along = (k) => { let i = 0; while (i < WAY.length - 2 && k > WAY[i + 1][0]) i++; const f = clamp((k - WAY[i][0]) / (WAY[i + 1][0] - WAY[i][0])); return (i + f) / (WAY.length - 1); };
  let w = 1, h = 1, sx = 0, sy = 0;
  return {
    ends: roots.ends, cam, info: () => gl.info.render,
    size(W, H, dpr, shiftX, shiftY) { w = W; h = H; sx = shiftX; sy = shiftY; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, W * sx, H * sy, W, H); cam.updateProjectionMatrix(); },
    draw(k, t, mx = 0) {
      const u = along(k); px.getPoint(u, cam.position); lx.getPoint(u, look); cam.position.x += mx * .5; cam.lookAt(look);
      const below = step(.12, -.45, cam.position.y); under.value = below; scene.fog.color.copy(FOG).lerp(EARTH, below); scene.fog.density = mix(.014, small ? .022 : .032, below);
      lamp.intensity = (small ? 105 : 84) * below; lamp2.intensity = 15 * below; warm.intensity = 1.0 * (1 - below * .85); moon.intensity = 3.7 * (1 - below * .97); scene.environmentIntensity = mix(.62, .13, below); dust.material.opacity = .55 * below; dust.position.y = Math.sin(t * .1) * .15; dust.position.x = Math.sin(t * .07) * .2;
      leaves.visible = below < 1; grass.visible = cam.position.y > .16; stones.visible = back.visible = dust.visible = cam.position.y < .6; if (!still) time.value = t; gl.render(scene, cam);
    },
    put(p, out) { out.copy(p).project(cam); return [(out.x + 1) / 2 * w, (1 - out.y) / 2 * h]; },
  };
}
