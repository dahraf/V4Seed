// The 3D part: the real 512 bits, and the key tree that grows out of them.
import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import D from './story.js';
import LOGOS from 'home-logos'; // the logos of the networks in story.js, put in by build.js

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const bitsOf = (hex) => Uint8Array.from([...hex].flatMap((h) => [...parseInt(h, 16).toString(2).padStart(4, '0')].map(Number)));
let seedN = 7;
const rnd = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647);

const MINT = new T.Color('#7ff0bd');
const phraseBits = Uint8Array.from(D.bits.join('').split('').map(Number)); // 132 bits, the others wait out of sight
const roundBits = D.rounds.map((r) => bitsOf(r[1]));
const masterBits = bitsOf(D.master), otherBits = bitsOf(D.master2);
// The colour each project uses for itself
const TINT = { btc: '#ff9a1f', btcw: '#ff9a1f', btct: '#ff9a1f', ltc: '#a9c1ea', doge: '#e0bd3c', eth: '#93a6ff', dash: '#35a5ff', xrp: '#f2f5fb', bch: '#8bd450', trx: '#ff4256', zec: '#ffc233', sol: '#35efb0', atom: '#b77bff', ton: '#2fb0ff', etc: '#5cc97c', xlm: '#f2f5fb', near: '#19f0a4', algo: '#dfe7f7', xtz: '#b4ee1c' };

// Which branch goes where: [key, angle in degrees, shell 0..1, depth]
/** @type {[string, number, number, number][]} */
const PLACE = [
  ['btcw', -88, .72, .5], ['ltc', -74, 1, -.7], ['btct', -60, .74, 1.1], ['btc', -47, 1.02, .5],
  ['doge', -33, .72, -.9], ['eth', -13, .98, 1.5], ['dash', 3, .6, .2], ['xrp', 9, 1.06, -.7], ['bch', 27, .66, 1.3],
  ['trx', 27, 1.05, .3], ['zec', 42, .7, -.6], ['sol', 47, 1.04, 1.0], ['atom', 58, .72, .9], ['ton', 66, 1.03, -.4],
  ['etc', 76, .68, .7], ['xlm', 84, 1, .6], ['near', 97, .7, -.5], ['algo', 117, .8, -.2], ['xtz', 105, .95, .5],
];

export function makeScene(canvas, { small, still }) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.NeutralToneMapping;
  gl.toneMappingExposure = 1.06;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(34, 1, .1, 120);
  scene.fog = new T.Fog('#172a70', 10, 40);

  // Studio light for the metal: a blue room with a few warm and white panels.
  {
    const room = new T.Scene();
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#2447a8', side: T.BackSide })));
    const panel = (x, y, z, w, h, c, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(-9, 8, 8, 9, 5, '#fff3e6', 9); panel(10, 5, 6, 3, 12, '#ffd9b8', 7); panel(0, 13, -3, 14, 4, '#ffffff', 6); panel(-11, -2, -4, 4, 10, '#ff9d66', 4); panel(3, -11, 5, 12, 5, '#6d8cff', 2);
panel(-6, 5, 12, 5, 9, '#ffe2c8', 2.6); panel(4, 1, 14, 2.2, 14, '#ffc79c', 1.5); panel(8, -5, 10, 5, 4, '#ff9a5e', 1.3); panel(13, 3, 1, 5, 9, '#ffcfa8', 1.9); panel(-13, 2, 1, 5, 9, '#ffd9bd', 1.5); panel(2, -9, 9, 16, 5, '#8a3d17', 1.6);
    const p = new T.PMREMGenerator(gl);
    scene.environment = p.fromScene(room, .03).texture;
  }
  const key = new T.DirectionalLight('#fff0e0', 2.2); key.position.set(-5, 10, 9); scene.add(key);

  // ---------- the bits ----------
  const N = 512;
  const bitGeo = new RoundedBoxGeometry(1, 1, 1, small ? 2 : 3, .13);
  const bitMat = new T.MeshStandardMaterial({ metalness: .74, roughness: .33, envMapIntensity: 1.25 });
  const bits = new T.InstancedMesh(bitGeo, bitMat, N);
  bits.frustumCulled = false;
  scene.add(bits);
  const ONE = new T.Color('#eef3ff'), ZERO = new T.Color('#3350a8');
  const WORD = new T.Color('#ffc94d');
  const cube = [], rows = [], far = [], late = new Float32Array(N), on = new Float32Array(N), spin = [];
  for (let i = 0; i < N; i++) {
    const y = Math.floor(i / 64), z = Math.floor((i % 64) / 8), x = i % 8;
    cube.push(V((x - 3.5) * .27, (3.5 - y) * .27, (3.5 - z) * .27));
    const r = Math.floor(i / 11), c = i % 11;
    rows.push(i < 132 ? V((c - 5) * .33 + .9, (5.5 - r) * .43, 0) : V((c - 5) * .33 + .9, (5.5 - (r % 12)) * .43, -.6));
    const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), d = 3 + rnd() * 3;
    far.push(V(Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * .8, Math.sin(b) * Math.sin(a) * d));
    late[i] = rnd(); spin.push((rnd() - .5) * 5);
    on[i] = masterBits[i];
  }
  let K = 1; // on a wide screen the whole tree stays in view, so key, address and blocks are drawn larger
  const dummy = new T.Object3D(), col = new T.Color(), p1 = V();

  function drawBits(s, dt) {
    const want = s.data === 'phrase' ? phraseBits : s.data === 'master' ? (s.other ? otherBits : masterBits) : roundBits[s.round];
    const pull = still ? 1 : 1 - Math.exp(-dt * 11);
    for (let i = 0; i < N; i++) {
      const used = i < 132;
      const w = step(late[i] * .45, .55 + late[i] * .45, s.words);
      on[i] += ((want[i] ?? on[i]) - on[i]) * pull;
      const o = on[i];
      p1.copy(cube[i]);
      p1.y += (i < 256 ? 1 : -1) * s.split;
      const intro = step(late[i] * .5, .5 + late[i] * .5, s.intro);
      const bow = Math.sin(w * Math.PI) * .8 + (1 - intro);
      p1.lerp(rows[i], w).addScaledVector(far[i], bow * (K > 1 ? .34 : .55));
      dummy.position.copy(p1);
      dummy.rotation.set(o * Math.PI + bow * spin[i], bow * spin[i] * .7, 0);
      const big = mix(.13, .235, o), flat = mix(.12, .27, o);
      dummy.scale.setScalar(Math.max(.0001, mix(big, used ? flat : 0, w) * (intro * .8 + .2) * s.show));
      dummy.updateMatrix();
      bits.setMatrixAt(i, dummy.matrix);
      col.copy(ONE).lerp(WORD, used ? w : 0); col.lerp(ZERO, 1 - o);
      if (i >= 128 && used && s.check > 0) col.lerp(MINT, s.check * w * mix(.35, 1, o));
      bits.setColorAt(i, col);
    }
    bits.instanceMatrix.needsUpdate = true;
    bits.instanceColor.needsUpdate = true;
  }

  // ---------- the key tree ----------
  const netOf = Object.fromEntries(D.nets.map((n) => [n.k, n]));
  // Networks with ed25519 keys (Solana and others) make their master key with another formula, so they get a trunk of their own.
  const M = V(-.12, 2.05, 0), M2 = V(.92, 1.72, .3), ED = new Set(['sol', 'ton', 'near', 'xlm', 'algo', 'xtz']), trunk = (c) => (ED.has(c.k) ? M2 : M);
  /** @type {any[]} */
  const coins = PLACE.map(([k, deg, shell, z], i) => {
    const a = (deg * Math.PI) / 180, R = 4.7 * shell;
    return { k, i, tip: V(Math.sin(a) * R, 3.35 + Math.cos(a) * R * 1.05, z), purpose: ED.has(k) ? 'ed' : netOf[k].path.split('/')[1] };
  });
  const byKey = Object.fromEntries(coins.map((c) => [c.k, c]));
  const forks = {};
  for (const c of coins) (forks[c.purpose] ??= []).push(c.tip);
  for (const p in forks) { const mid = forks[p].reduce((s, t) => s.add(t), V()).divideScalar(forks[p].length); const from = p === 'ed' ? M2 : M; forks[p] = from.clone().lerp(mid, .27); forks[p].y = Math.max(forks[p].y, p === 'ed' ? 2.1 : 2.65); }

  const strands = []; // { pts, coin, leaf }
  const side = V(), up = V(), dir = V();
  const around = (c, r, a, out = 0) => { // a point on the disc across a branch
    dir.copy(c.tip).sub(c.node).normalize(); side.set(0, 0, 1).cross(dir).normalize(); up.copy(dir).cross(side);
    return V().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).addScaledVector(dir, out);
  };
  const G = 2.39996;
  for (const c of coins) {
    const P = forks[c.purpose];
    c.node = P.clone().lerp(c.tip, .5); c.node.y += .16;
    c.acct = P.clone().lerp(c.tip, .72); c.acct.y += .1;
    c.change = P.clone().lerp(c.tip, .86); c.change.y += .04;
    const eth = c.k === 'eth', n = eth ? D.tries.length : small ? 8 : 12, zero = eth ? 20 : Math.ceil(n * .6);
    c.leaves = [];
    for (let j = 0; j < n; j++) {
      const first = j < zero;
      const r = j === 0 ? 0 : first ? (eth ? .2 + .17 * Math.sqrt(j) : .1 + .13 * Math.sqrt(j)) : (eth ? 1.12 : .62) + .06 * (j % 3);
      const end = c.tip.clone().add(around(c, r, j * G + c.i, j === 0 ? .12 : first ? -.05 - r * .28 : -.42 - .05 * (j % 3)));
      const q = (rad, k) => V(Math.cos(j * G + k + c.i * 1.7) * rad, 0, Math.sin(j * G + k + c.i * 1.7) * rad);
      const A = first ? c.acct.clone() : c.acct.clone().lerp(end, .24);
      const B = first ? c.change.clone() : A.clone().lerp(end, .45);
      const g = ((c.i * 7 + j * 3) % 64), start = V(((g % 8) - 3.5) * .25, .98, (Math.floor(g / 8) - 3.5) * .25);
      const turn = c.i * 2.1;
      const pts = [start, V(start.x * .42 + (ED.has(c.k) ? .45 : 0), 1.45, start.z * .42), trunk(c).clone().add(V(Math.cos(turn) * .12, 0, Math.sin(turn) * .12)).add(q(.03, 0)),
        P.clone().add(V(Math.cos(turn) * .07, 0, Math.sin(turn) * .07)).add(q(.028, 1)), c.node.clone().add(q(.026, 2)), A.add(q(first ? .02 : .006, 3)), B.add(q(first ? .012 : 0, 4)), end];
      strands.push({ pts, coin: c.i, leaf: eth ? j : -1, first });
      c.leaves.push(end);
    }
    c.end = c.leaves[0];
  }

  const SEG = small ? 46 : 64, RAD = small ? 4 : 5, count = strands.length * (SEG + 1) * RAD;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), mid = new Float32Array(count * 3), info = new Float32Array(count * 4);
  const index = new Uint32Array(strands.length * SEG * RAD * 6);
  let v = 0, e = 0;
  const pt = V(), tan = V(), n1 = V(), b1 = V(), nrm = V();
  strands.forEach((s, si) => {
    const curve = new T.CatmullRomCurve3(s.pts, false, 'catmullrom', .16);
    const base = v; n1.set(1, 0, .3).normalize();
    const lag = rnd() * .14;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG; curve.getPointAt(u, pt); curve.getTangentAt(u, tan);
      n1.addScaledVector(tan, -n1.dot(tan)).normalize(); b1.crossVectors(tan, n1);
      const r = mix(.021, .0075, Math.pow(u, .8)) * (s.leaf === 0 || s.first ? 1 : .85);
      for (let j = 0; j < RAD; j++, v++) {
        const a = (j / RAD) * 6.2832; nrm.copy(n1).multiplyScalar(Math.cos(a)).addScaledVector(b1, Math.sin(a));
        pos.set([pt.x + nrm.x * r, pt.y + nrm.y * r, pt.z + nrm.z * r], v * 3); nor.set([nrm.x, nrm.y, nrm.z], v * 3); mid.set([pt.x, pt.y, pt.z], v * 3);
        info.set([u, s.coin, s.leaf, lag], v * 4);
        if (i < SEG) { const k = base + i * RAD + j, l = base + i * RAD + ((j + 1) % RAD); index.set([k, l, k + RAD, l, l + RAD, k + RAD], e); e += 6; }
      }
    }
  });
  const tint = new Float32Array(count * 3), tc = new T.Color();
  { let k = 0; for (const s of strands) { tc.set(TINT[coins[s.coin].k]); for (let i = 0; i < (SEG + 1) * RAD; i++, k += 3) tint.set([tc.r, tc.g, tc.b], k); } }
  const treeGeo = new T.BufferGeometry();
  treeGeo.setAttribute('tint', new T.BufferAttribute(tint, 3));
  treeGeo.setAttribute('position', new T.BufferAttribute(pos, 3)); treeGeo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  treeGeo.setAttribute('mid', new T.BufferAttribute(mid, 3)); treeGeo.setAttribute('info', new T.BufferAttribute(info, 4)); treeGeo.setIndex(new T.BufferAttribute(index, 1));
  const U = { uT: { value: 0 }, uGrow: { value: 0 }, uSel: { value: -1 }, uSelA: { value: 0 }, uOld: { value: -1 }, uOldA: { value: 0 }, uAll: { value: 0 }, uTry: { value: -9 }, uFound: { value: 0 }, uDim: { value: 0 }, uReach: { value: 2 }, uHide: { value: 0 }, uEth: { value: byKey.eth.i }, uWin: { value: D.lost - 1 }, uSway: { value: still ? 0 : 1 } };
  const treeMat = new T.MeshStandardMaterial({ color: '#ffffff', metalness: .8, roughness: .34, envMapIntensity: 1.45 });
  treeMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 tint;varying vec3 vTint;attribute vec3 mid;attribute vec4 info;uniform float uT,uGrow,uSel,uSelA,uOld,uOldA,uTry,uFound,uWin,uAll,uSway,uHide,uEth;varying vec4 vI;varying float vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      float g=clamp((uGrow*1.2-info.w-info.x)/.07,0.,1.);
      float lit=max(step(abs(info.y-uSel),.1)*uSelA,step(abs(info.y-uOld),.1)*uOldA); lit=max(lit,uAll*.55);
      float win=step(abs(info.z-uWin),.1)*uFound; float now=step(-.5,info.z)*step(abs(info.z-uTry),.6);
      vec3 transformed=mid+(position-mid)*g*(1.-uHide*step(.1,abs(info.y-uEth)))*(1.+lit*.35+now*.9+win*1.9);
      transformed.x+=uSway*sin(uT*.6+mid.y*.5)*.045*info.x*info.x; transformed.z+=uSway*cos(uT*.47+mid.x*.4)*.045*info.x*info.x;
      vI=info; vLit=lit; vTint=tint;`);
    sh.fragmentShader = 'varying vec3 vTint;uniform float uT,uTry,uFound,uWin,uDim,uReach;varying vec4 vI;varying float vLit;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      float win=step(abs(vI.z-uWin),.1)*uFound; float now=step(-.5,vI.z)*step(abs(vI.z-uTry),.6);
      float reach=smoothstep(0.,.03,uReach-vI.x);
      float lit=vLit*reach;
      vec3 own=mix(vec3(.8,.87,1.),vTint,smoothstep(.14,.36,vI.x));
      diffuseColor.rgb*=own*mix(1.,.36,uDim*(1.-max(max(lit,win),now)));`).replace('#include <emissivemap_fragment>', `
      float run=fract(uT*.28-vI.w*2.); float d=vI.x-run*1.25; float pulse=exp(-d*d*900.)*lit;
      totalEmissiveRadiance+=own*lit*.42+vec3(1.)*pulse*1.5+vec3(1.)*now*.85+vec3(.33,.94,.66)*win*1.15;`);
  };
  const tree = new T.Mesh(treeGeo, treeMat); tree.frustumCulled = false; scene.add(tree);

  const beads = new T.InstancedMesh(new RoundedBoxGeometry(1.7, 1.7, 1.7, 2, .3), new T.MeshStandardMaterial({ metalness: .85, roughness: .25, envMapIntensity: 1.3 }), strands.length);
  beads.frustumCulled = false; scene.add(beads);
  const HOT = new T.Color('#fff0dd'), own = coins.map((c) => new T.Color(TINT[c.k]));
  // a small block at every fork: purpose, coin, account, change
  const forkAt = [{ p: M, r: .13, u: .16, coin: -1 }, { p: M2, r: .11, u: .16, coin: -1 }];
  for (const k in forks) forkAt.push({ p: forks[k], r: .1, u: .3, coin: -1 });
  for (const c of coins) forkAt.push({ p: c.node, r: .085, u: .55, coin: c.i }, { p: c.acct, r: .068, u: .72, coin: c.i }, { p: c.change, r: .055, u: .86, coin: c.i });
  const knots = new T.InstancedMesh(beads.geometry, beads.material, forkAt.length); knots.frustumCulled = false; scene.add(knots);

  // ---------- coins: the projects' own logos ----------
  const discGeo = new T.CircleGeometry(1, 48), rimGeo = new T.TorusGeometry(1.02, .055, 10, 56);
  const rimMat = new T.MeshStandardMaterial({ color: '#eef3ff', metalness: .95, roughness: .25 });
  const hits = [];
  for (const c of coins) {
    const g = new T.Group();
    const cv = document.createElement('canvas'); cv.width = cv.height = 192;
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const img = new Image();
    img.onload = () => { const x = cv.getContext('2d'); x.beginPath(); x.arc(96, 96, 96, 0, 7); x.clip(); x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); x.drawImage(img, 0, 0, 192, 192); tex.needsUpdate = true; };
    img.src = 'data:image/svg+xml,' + encodeURIComponent(LOGOS[c.k].replace(/<svg/, '<svg data-x=""').replace(/(<svg[^>]*?) width="[^"]*"/, '$1').replace(/(<svg[^>]*?) height="[^"]*"/, '$1').replace('<svg', '<svg width="192" height="192"'));
    const face = new T.Mesh(discGeo, new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
    face.userData.k = c.k; hits.push(face);
    g.add(face, new T.Mesh(rimGeo, rimMat)); scene.add(g); c.group = g; c.size = 0;
  }
  const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(.35, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(cv); })();
  const halo = () => { const h = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); scene.add(h); return h; };
  const glow = halo(), winGlow = halo(), heart = halo();
  heart.position.set(0, 0, -1.6); heart.material.color.set('#4f78ff');

  const sway = (p, t) => still ? p : p1.copy(p).add(V(Math.sin(t * .6 + p.y * .5) * .045, 0, Math.cos(t * .47 + p.x * .4) * .045));

  function drawTree(s, t, dt) {
    const pull = still ? 1 : 1 - Math.exp(-dt * 7);
    U.uT.value = still ? 1.3 : t; U.uGrow.value = s.grow; U.uTry.value = s.tryAt; U.uFound.value = s.found; U.uDim.value = s.dim; U.uAll.value = s.all; U.uHide.value = s.hide; U.uReach.value = s.reach;
    const sel = byKey[s.sel]?.i ?? -1;
    if (sel !== U.uSel.value) { U.uOld.value = U.uSel.value; U.uOldA.value = U.uSelA.value; U.uSel.value = sel; U.uSelA.value = 0; }
    U.uSelA.value += ((sel < 0 ? 0 : s.selA) - U.uSelA.value) * pull; U.uOldA.value += (0 - U.uOldA.value) * pull;
    tree.visible = beads.visible = s.grow > .001;
    let i = 0;
    for (const c of coins) for (const p of c.leaves) {
      const st = strands[i], g = step(.86, 1.02, s.grow * 1.2 - .1);
      const now = st.leaf >= 0 && Math.abs(st.leaf - s.tryAt) < .6, win = st.leaf === D.lost - 1 ? s.found : 0, past = st.leaf >= 0 && st.leaf < s.tryAt;
      dummy.position.copy(sway(p, t)); dummy.rotation.set(i * .7, i * 1.3 + (win && !still ? t * .8 : 0), 0);
      dummy.scale.setScalar(Math.max(.0001, g * (st.coin === byKey.eth.i ? 1 : 1 - s.hide) * (.034 + ((now ? .06 : 0) + win * .1) * K)));
      dummy.updateMatrix(); beads.setMatrixAt(i, dummy.matrix);
      col.copy(own[c.i]); if (s.dim && st.coin !== byKey.eth.i) col.multiplyScalar(mix(1, .4, s.dim)); if (past && !win) col.multiplyScalar(.45); if (now) col.copy(HOT).multiplyScalar(1.6); if (win) col.lerp(MINT, win);
      beads.setColorAt(i, col); i++;
    }
    forkAt.forEach((f, n) => {
      const other = f.coin !== byKey.eth.i && !(f.coin < 0 && (f.p === M || f.p === forks["44'"]));
      dummy.position.copy(sway(f.p, t)); dummy.rotation.set(.5, .7 + n, 0);
      dummy.scale.setScalar(Math.max(.0001, f.r * .62 * step(f.u - .04, f.u + .06, s.grow * 1.2 - .1) * (other ? 1 - s.hide : 1)));
      dummy.updateMatrix(); knots.setMatrixAt(n, dummy.matrix);
      col.copy(f.coin < 0 ? ONE : own[f.coin]); if (s.dim && other) col.multiplyScalar(mix(1, .4, s.dim)); knots.setColorAt(n, col);
    });
    knots.visible = s.grow > .001; knots.instanceMatrix.needsUpdate = true; knots.instanceColor.needsUpdate = true;
    beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true;
    for (const c of coins) {
      const isSel = c.i === sel ? U.uSelA.value : 0;
      const g = step(.7 + (c.i % 5) * .02, .95 + (c.i % 5) * .02, s.grow);
      const want = g * (.285 + isSel * .13) * (c.k === 'eth' ? 1 : mix(1, s.others, 1)) * (c.k === 'eth' ? s.ethLogo : 1);
      c.size += (want - c.size) * (still ? 1 : 1 - Math.exp(-dt * 9));
      c.group.visible = c.size > .004;
      c.group.position.copy(sway(c.end, t)); c.group.scale.setScalar(c.size); c.group.quaternion.copy(cam.quaternion);
      c.group.position.addScaledVector(dir.set(0, 0, 1).applyQuaternion(cam.quaternion), .12);
      if (c.i === sel) { glow.position.copy(c.group.position).addScaledVector(dir, -.3); glow.scale.setScalar(2.6); glow.material.color.set(TINT[c.k]); glow.material.opacity = isSel * .8 * g * s.ethLogo; }
    }
    glow.visible = sel >= 0 && s.grow > .5;
    winGlow.visible = s.found > .01; winGlow.position.copy(byKey.eth.leaves[D.lost - 1]); winGlow.scale.setScalar(1.5); winGlow.material.color.copy(MINT); winGlow.material.opacity = s.found * .9;
    heart.material.opacity = .5 * (1 - s.words) * s.intro; heart.scale.setScalar(8);
  }

  // ---------- twelve roots: every word is a string of its own 11 bits ----------
  const rootAt = [], rootEnd = [];
  for (let w = 0; w < 12; w++) {
    const a = (w / 12) * 6.2832 + .26, R = 3.1 + (w % 2) * .75, x = Math.cos(a), z = Math.sin(a);
    const c = new T.CatmullRomCurve3([V(x * .55, -1.12, z * .55), V(x * 1.05, -1.62, z * .95), V(x * R * .62, -2.0 - (w % 2) * .12, z * R * .5), V(x * R, -2.35 - (w % 2) * .3, z * R * .66)]);
    for (let b = 0; b < 11; b++) rootAt.push({ p: c.getPointAt((b + .6) / 11), on: phraseBits[w * 11 + b], u: b / 11, w });
    rootEnd.push(c.getPointAt(1).add(V(x * .3, -.1, z * .2)));
  }
  const roots = new T.InstancedMesh(bitGeo, bitMat, 132); roots.frustumCulled = false; scene.add(roots);
  let hot = 0;
  function drawRoots(s, t) {
    hot += (s.rootsHot - hot) * (still ? 1 : .08);
    roots.visible = s.roots > .001; if (!roots.visible) return;
    rootAt.forEach((o, i) => {
      const g = step(o.u * .6, .4 + o.u * .6, s.roots), run = still ? 0 : Math.exp(-(((1 - o.u) - ((t * .32 + o.w * .27) % 1.6)) ** 2) * 60);
      dummy.position.copy(o.p); dummy.rotation.set(.4 + i, .5 + i * .3, 0); dummy.scale.setScalar(Math.max(.0001, g * ((o.on ? .2 : .1) + run * .06) * (1 + hot * .28))); dummy.updateMatrix(); roots.setMatrixAt(i, dummy.matrix);
      col.copy(o.on ? WORD : ZERO).multiplyScalar(1 + run * .9 + hot * .45); roots.setColorAt(i, col);
    });
    roots.instanceMatrix.needsUpdate = roots.instanceColor.needsUpdate = true;
  }

  // ---------- the address on two blockchains ----------
  // A picture of how chains grow, not a record of real blocks: every block is tied to the one before it.
  const chains = [{ k: 'eth', y: 1.8, c: TINT.eth, at: 0 }, { k: 'bnb', y: 2.68, c: '#f3ba2f', at: 2 }];
  const SLOTS = 9, GAP = .98, blockGeo = new RoundedBoxGeometry(.56, .56, .56, 3, .06), linkGeo = new RoundedBoxGeometry(GAP - .56, .07, .07, 2, .02);
  for (const ch of chains) {
    ch.g = new T.Group(); scene.add(ch.g);
    ch.color = new T.Color(ch.c);
    ch.body = new T.InstancedMesh(blockGeo, new T.MeshStandardMaterial({ metalness: .75, roughness: .32, envMapIntensity: 1.3 }), SLOTS);
    ch.link = new T.InstancedMesh(linkGeo, new T.MeshStandardMaterial({ color: '#eef3ff', metalness: .9, roughness: .3 }), SLOTS);
    ch.body.frustumCulled = ch.link.frustumCulled = false; ch.g.add(ch.body, ch.link);
    ch.beam = new T.Mesh(new T.CylinderGeometry(.014, .014, 1, 8), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false })); scene.add(ch.beam);
    ch.glow = halo();
  }
  // The end of a branch is a private key. The address is made from it, one way only: the arrow.
  const LIFT = .84, metal = (c) => new T.MeshStandardMaterial({ color: c, metalness: .7, roughness: .3, envMapIntensity: 1.3 });
  const pairOf = new T.Group(), keyCube = new T.Mesh(blockGeo, metal('#ff2f45')), addrCube = new T.Mesh(blockGeo, metal('#4fe0a4')), white = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const stem = new T.Mesh(new T.CylinderGeometry(.018, .018, .22, 8), white), head = new T.Mesh(new T.ConeGeometry(.065, .13, 16), white);
  keyCube.scale.setScalar(.62); addrCube.scale.setScalar(.62); addrCube.position.y = LIFT; stem.position.y = LIFT / 2 - .05; head.position.y = LIFT / 2 + .1;
  pairOf.add(keyCube, addrCube, stem, head); scene.add(pairOf);
  const high = (ch) => ch.y + (K > 1 && ch.at ? .55 : 0); // room for the name between the two chains
  function drawChains(s, t) {
    pairOf.visible = s.addr > .01; pairOf.position.copy(byKey.eth.end); pairOf.scale.setScalar(Math.max(.0001, s.addr * K));
    const E = byKey.eth.end, p = still ? 0 : t / 2.1, k = Math.floor(p), fr = still ? 0 : step(.45, 1, p - k);
    for (const ch of chains) {
      ch.g.visible = ch.beam.visible = ch.glow.visible = s.chain > .01;
      if (!ch.g.visible) continue;
      let hit = 0;
      for (let n = 0; n < SLOTS; n++) {
        const j = k + n - 4, slot = j - k - fr, x = slot * GAP, mine = (((j + ch.at) % 3) + 3) % 3 === 0;
        const vis = (1 - step(1.7, 2.5, Math.abs(slot))) * step(n / SLOTS * .5, .5 + n / SLOTS * .5, s.chain);
        if (mine) hit = Math.max(hit, 1 - step(.12, .5, Math.abs(slot)));
        dummy.position.set(E.x + x * K, E.y + high(ch) * K, E.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(.0001, vis * K)); dummy.updateMatrix(); ch.body.setMatrixAt(n, dummy.matrix);
        col.copy(ch.color).multiplyScalar(mine ? 1 : .34); ch.body.setColorAt(n, col);
        dummy.position.x += GAP / 2 * K; dummy.scale.set(Math.max(.0001, K * vis * (1 - step(1.5, 2.1, Math.abs(slot + .5)))), Math.max(.0001, K * vis), Math.max(.0001, K * vis)); dummy.updateMatrix(); ch.link.setMatrixAt(n, dummy.matrix);
      }
      ch.body.instanceMatrix.needsUpdate = ch.link.instanceMatrix.needsUpdate = ch.body.instanceColor.needsUpdate = true;
      const a = (LIFT + .17) * K, b = (high(ch) - .28) * K, on = hit * s.chain, back = ch.k === 'bnb' ? -.42 : 0;
      ch.beam.position.set(E.x, E.y + (a + b) / 2, E.z + back); ch.beam.scale.set(1, b - a, 1); ch.beam.material.opacity = on;
      ch.glow.position.set(E.x, E.y + high(ch) * K, E.z + .34); ch.glow.scale.setScalar(1.5 * K); ch.glow.material.color.copy(ch.color); ch.glow.material.opacity = on * .75;
    }
  }

  // ---------- camera ----------
  const E = byKey.eth.end;
  const eye = V(), look = V(), ray = new T.Raycaster(), mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let W = 1, H = 1;
  function size(w, h) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); gl.setSize(w, h, false); cam.aspect = w / h; }
  // shots: eye, look, the width and height that must stay visible
  /** @type {{ e: any, l: any, w?: number, h?: number }[]} */
  const narrowShots = [
    { e: V(5.6, 6.2, 17), l: V(.1, 2.9, 0), w: 10.8, h: 13.9 },
    { e: V(0, 0, 12), l: V(0, 0, 0), w: 6.6, h: 6.4 },
    { e: V(4.2, 3.4, 8.2), l: V(0, 0, 0), w: 4.2, h: 4.6 },
    { e: V(-2.2, 3.4, 11), l: V(-.2, 3.6, .4), w: 8.6, h: 10.6 },
    { e: E.clone().add(V(-1.5, 1.7, 8)), l: E.clone().add(V(0, 1.12, 0)), w: 5.2, h: 4.7 },
    { e: E.clone().add(V(1.5, 1.2, 7)), l: E.clone().add(V(0, -.5, 0)), w: 3.4, h: 4.1 },
    { e: V(-6, 5, 16.5), l: V(0, 2.8, 0), w: 10.8, h: 13.2 },
  ];
  // On a wide screen every shot is measured from what it shows, so nothing is cut off and nothing runs under the text.
  const crown = coins.flatMap((c) => [[-1, 0], [1, 0], [0, 1]].map(([x, y]) => c.end.clone().add(V(x * .42, y * .42, 0)))), foot = rootEnd.map((p) => p.clone().add(V(0, -.15, 0)));
  const box = (x, y, z) => [V(-x, -y, -z), V(x, -y, -z), V(-x, y, -z), V(x, y, -z), V(-x, -y, z), V(x, -y, z), V(-x, y, z), V(x, y, z)];
  const whole = [...crown, ...foot, ...box(1.15, 1.15, 1.15)], above = [[-2.3, 3.95], [2.3, 3.95]].map(([x, y]) => E.clone().add(V(x * 1.5, y * 1.5, 0)));
  const shows = [whole, [V(-3.15, 2.65, 0), V(2.8, 2.65, 0), V(-3.15, -2.65, 0), V(2.8, -2.65, 0)], box(1.35, 1.35, 1.35), whole, [...whole, ...above], whole, whole];
  const wide = narrowShots.map((s, i) => {
    if (i > 2 && i < 6) s = { e: V(-1.5, 4.6, 17), l: V(0, 3, 0) };
    const back = s.e.clone().sub(s.l).normalize(), right = V(0, 1, 0).cross(back).normalize(), upward = back.clone().cross(right), far = 17;
    const at = (p) => { const d = p.clone().sub(s.l), k = far / (far - d.dot(back)); return [d.dot(right) * k, d.dot(upward) * k]; };
    const xy = shows[i].map(at), x = xy.map((p) => p[0]), y = xy.map((p) => p[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
    const mid = right.multiplyScalar((x0 + x1) / 2).addScaledVector(upward, (y0 + y1) / 2);
    return { e: s.e.clone().add(mid), l: s.l.clone().add(mid), w: (x1 - x0) * 1.04, h: (y1 - y0) * 1.03 };
  });
  narrowShots[6] = wide[6];
  const tmpE = V(), tmpL = V();
  function aim(q, off, t) {
    const shots = off.wide ? wide : narrowShots; K = off.wide ? 1.5 : 1;
    const i = Math.min(shots.length - 1, Math.floor(q)), k = i === shots.length - 1 ? 0 : step(.5, 1, q - i), a = shots[i], b = shots[Math.min(shots.length - 1, i + 1)];
    const place = (s) => { // move back until the shot fits the free part of the screen
      const fit = Math.max(s.h / off.h, (s.w / off.w) / cam.aspect) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      return tmpE.copy(s.e).sub(s.l).normalize().multiplyScalar(fit).add(s.l);
    };
    eye.copy(place(a)); const eb = place(b).clone(); eye.lerp(eb, k); look.copy(a.l).lerp(b.l, k);
    if (!still) { mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05; const d = eye.distanceTo(look); const drift = Math.sin(t * .16) * .05; tmpL.copy(eye).sub(look).applyAxisAngle(V(0, 1, 0), mouse.sx * .12 + drift); eye.copy(look).add(tmpL); eye.y += -mouse.sy * d * .03; }
    cam.position.copy(eye); cam.lookAt(look);
    cam.setViewOffset(W, H, -off.x * W, -off.y * H, W, H);
    const d = eye.distanceTo(look); scene.fog.near = d + .5; scene.fog.far = d + 13;
  }

  const out = V();
  const project = (p) => { out.copy(p).project(cam); return [(out.x * .5 + .5) * W, (.5 - out.y * .5) * H, out.z < 1]; };
  const ethC = byKey.eth;
  const marks = { m: M, purpose: forks["44'"], coin: ethC.node, account: ethC.acct, change: ethC.change, index: ethC.end };
  return {
    size, mouse, project, marks, rootEnd, chainAt: (n) => E.clone().add(V(0, high(chains[n]) * K + (K > 1 ? .28 * K : 0), 0)), tipOf: (k) => byKey[k].end, addrAt: () => E.clone().add(V(0, LIFT * K, 0)), keyAt: E, row: (r) => V(-1.05, (5.5 - r) * .43, 0), bitRow: (r) => V(2.75, (5.5 - r) * .43, 0),
    half: (up, split, out) => out ? V(0, (up ? 1 : -1) * (1.15 + split), 0) : V(1.15, (up ? 1 : -1) * (.54 + split), 1), winAt: ethC.leaves[D.lost - 1],
    pick(x, y) { ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam); return ray.intersectObjects(hits.filter((h) => h.parent.visible))[0]?.object.userData.k; },
    draw(s, off, t, dt) { aim(s.q, off, t); drawBits(s, dt); drawTree(s, t, dt); drawChains(s, t); drawRoots(s, t); gl.render(scene, cam); },
  };
}
