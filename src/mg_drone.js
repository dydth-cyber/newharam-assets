// 6장 주요 퀘스트 「구조 드론」 (과학 6-1-2 물체의 운동) — 침수된 밤 도시를 3D로 날며 주민 구조
// 1단계 정찰 기록으로 길마다 속력 구하고 가장 빠른 길 고르기 → 2단계 고른 길로 비행(링, 속도 제한 구역) → 3단계 두 곳 구조(돌풍·제한 구역)
// 결과: 실제로 난 거리·시간으로 구간별 평균 속력 표
import { THREE, IS_MOBILE } from './engine.js';
import { stage, introHtml, resultHtml, fx, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { PROPS, loadPack } from './props.js';
import { sfx, esc } from './ui.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const MAXV = 16, ALT = 11;

/* ---------- 도시 만들기 ---------- */
const GRID = [-120, -80, -40, 0, 40, 80, 120]; // 길 가운데 선 (x, z 모두)
function facadeTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#3b434c'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#4a535d'; g.fillRect(0, 0, 8, 8); // 지붕용 단색 (uv 0.01,0.99)
  for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
    const x = fx * 64 + 14, y = fy * 64 + 16; const lit = Math.random() < 0.07;
    g.fillStyle = lit ? `hsl(${rnd(32, 44)},90%,${rnd(55, 68)}%)` : `hsl(210,${rnd(10, 20)}%,${rnd(10, 18)}%)`; g.fillRect(x, y, 36, 34);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, 36, 4);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { t, c };
}
function emissiveFrom(c) {
  const e = document.createElement('canvas'); e.width = e.height = 256; const g = e.getContext('2d'); g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2]; const warm = r > 150 && gg > 90 && b < 140; if (!warm) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; } }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function boxUV(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  // 면 순서: +x -x +y -y +z -z (각 4개 꼭짓점)
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; let u = uv.getX(i), v = uv.getY(i);
    if (f === 2 || f === 3) { uv.setXY(i, 0.01, 0.99); continue; }
    const sw = f < 2 ? d : w; uv.setXY(i, u * sw / 12, v * h / 12); }
  return g;
}
// 야경 건물: Kenney City Kit 모델(CC0)을 블록마다 나눠 세우고, 파란 창문 칸만 골라 불을 켬
const SKY = { tall: ['skyscraper_a', 'skyscraper_b', 'skyscraper_c'], mid: ['building_a', 'building_b', 'building_d', 'building_f', 'building_g', 'building_h'], low: ['building_c', 'building_e'] };
const LIT = [{ c: '#ffb04a', k: 1.0 }, { c: '#7cc8ff', k: 0.85 }, { c: '#ffcf7a', k: 0.35 }];
function windowGlow(map, color) {
  const img = map.image, w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), px = d.data, [cr, cg, cb] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < px.length; i += 4) { const r = px[i], gg = px[i + 1], b = px[i + 2]; const win = b - r > 80 && b > 180; px[i] = win ? cr : 0; px[i + 1] = win ? cg : 0; px[i + 2] = win ? cb : 0; px[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = map.flipY; t.colorSpace = THREE.SRGBColorSpace; t.channel = map.channel || 0; return t;
}
function buildSkyline(scene, layout) {
  const info = {}; for (const n of [...SKY.tall, ...SKY.mid, ...SKY.low]) { const t = PROPS[n]; if (!t) return null; t.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(t); const parts = []; t.traverse(m => { if (m.isMesh) parts.push({ geo: m.geometry, mat: m.material, mtx: m.matrixWorld.clone() }); }); info[n] = { box, size: box.getSize(V(0, 0, 0)), ctr: box.getCenter(V(0, 0, 0)), parts }; }
  const mats = new Map(); const matOf = (base, v) => { const k = base.uuid + v; if (!mats.has(k)) { const m = base.clone(); m.emissiveMap = windowGlow(base.map, LIT[v].c); m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = LIT[v].k; m.roughness = 0.7; m.color = new THREE.Color(0x6c7792); mats.set(k, m); } return mats.get(k); };
  const inst = new Map(), blds = [];
  const place = (name, cx, cz, fw, fd, h, ry, v) => {
    const I = info[name], swap = Math.abs(Math.sin(ry)) > 0.5; const sx = (swap ? fd : fw) / I.size.x, sz = (swap ? fw : fd) / I.size.z, sy = h / I.size.y;
    const M = new THREE.Matrix4().makeTranslation(cx, -0.6, cz).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)).multiply(new THREE.Matrix4().makeTranslation(-I.ctr.x, -I.box.min.y, -I.ctr.z));
    I.parts.forEach((pt, k) => { const key = `${name}|${k}|${v}`; if (!inst.has(key)) inst.set(key, { pt, v, list: [] }); inst.get(key).list.push(M.clone().multiply(pt.mtx)); });
    blds.push({ x0: cx - fw / 2, x1: cx + fw / 2, z0: cz - fd / 2, z1: cz + fd / 2, h: h - 0.6, cx, cz });
  };
  for (let i = 0; i < GRID.length - 1; i++) for (let j = 0; j < GRID.length - 1; j++) {
    const x0 = GRID[i] + 7, x1 = GRID[i + 1] - 7, z0 = GRID[j] + 7, z1 = GRID[j + 1] - 7;
    const alongX = Math.random() < 0.5, tall = layout.tallBlocks.has(`${i},${j}`);
    const halves = alongX ? [[x0, x1, z0, (z0 + z1) / 2 - 0.8], [x0, x1, (z0 + z1) / 2 + 0.8, z1]] : [[x0, (x0 + x1) / 2 - 0.8, z0, z1], [(x0 + x1) / 2 + 0.8, x1, z0, z1]];
    for (const [a, b, cc, dd] of halves) {
      const len = alongX ? b - a : dd - cc, n = Math.max(1, Math.round(len / (tall ? 13 : 9))), gap = 1.2, tw = (len - gap * (n - 1)) / n;
      for (let k = 0; k < n; k++) {
        const s0 = (alongX ? a : cc) + k * (tw + gap), mid = s0 + tw / 2;
        const cx = alongX ? mid : (a + b) / 2, cz = alongX ? (cc + dd) / 2 : mid, fw = alongX ? tw : b - a, fd = alongX ? dd - cc : tw;
        const low = layout.low.some(([px, pz]) => Math.abs(px - cx) < fw / 2 + 0.5 && Math.abs(pz - cz) < fd / 2 + 0.5);
        const kind = low ? 'low' : tall && k % 2 === 0 ? 'tall' : 'mid';
        const h = low ? rnd(5.5, 7) : kind === 'tall' ? rnd(24, 38) : rnd(10, 17);
        place(pick(SKY[kind]), cx, cz, fw, fd, h, pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), Math.random() < 0.18 ? 2 : Math.random() < 0.5 ? 1 : 0);
      }
    }
  }
  for (const { pt, v, list } of inst.values()) { const m = new THREE.InstancedMesh(pt.geo, matOf(pt.mat, v), list.length); list.forEach((M, i) => m.setMatrixAt(i, M)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.frustumCulled = false; scene.add(m); }
  return blds;
}
function buildCity(scene, layout) {
  try { const b = buildSkyline(scene, layout); if (b) return b; } catch (e) { console.warn('야경 건물 실패, 기본 건물 사용', e); }
  const { t, c } = facadeTex(); const em = emissiveFrom(c);
  const geos = [], blds = [];
  const roofG = [];
  for (let i = 0; i < GRID.length - 1; i++) for (let j = 0; j < GRID.length - 1; j++) {
    const x0 = GRID[i] + 7, x1 = GRID[i + 1] - 7, z0 = GRID[j] + 7, z1 = GRID[j + 1] - 7; // 블록 26 m
    const halves = Math.random() < 0.5 ? [[x0, x1, z0, (z0 + z1) / 2 - 1], [x0, x1, (z0 + z1) / 2 + 1, z1]] : [[x0, (x0 + x1) / 2 - 1, z0, z1], [(x0 + x1) / 2 + 1, x1, z0, z1]];
    for (const [a, b, cc, dd] of halves) {
      const w = b - a, d = dd - cc; const tall = layout.tallBlocks.has(`${i},${j}`);
      const low = layout.low.some(([px, pz]) => px > a && px < b && pz > cc && pz < dd);
      const h = low ? rnd(5, 6.5) : tall ? rnd(24, 38) : rnd(10, 16);
      const g = boxUV(w, h + 6, d); g.translate((a + b) / 2, (h + 6) / 2 - 6, (cc + dd) / 2); geos.push(g);
      blds.push({ x0: a, x1: b, z0: cc, z1: dd, h, cx: (a + b) / 2, cz: (cc + dd) / 2 });
      // 지붕 소품: 물탱크·안테나·난간
      const r1 = new THREE.CylinderGeometry(0.9, 0.9, 1.6, 10); r1.translate(a + 2 + Math.random() * (w - 4), h + 0.8, cc + 2 + Math.random() * (d - 4)); roofG.push(r1);
      const r2 = new THREE.BoxGeometry(0.12, 3, 0.12); r2.translate(b - 1.5, h + 1.5, dd - 1.5); roofG.push(r2);
      for (const [px, pz, pw, pd] of [[(a + b) / 2, cc + 0.1, w, 0.15], [(a + b) / 2, dd - 0.1, w, 0.15], [a + 0.1, (cc + dd) / 2, 0.15, d], [b - 0.1, (cc + dd) / 2, 0.15, d]]) { const p = new THREE.BoxGeometry(pw, 0.7, pd); p.translate(px, h + 0.35, pz); roofG.push(p); }
    }
  }
  const city = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: t, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.85 }));
  scene.add(city);
  const roofs = new THREE.Mesh(mergeGeometries(roofG.map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({ color: 0x59616a, roughness: 0.7, metalness: 0.3 }));
  scene.add(roofs);
  return blds;
}
function water(scene) {
  const g = new THREE.PlaneGeometry(420, 420, 70, 70); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x1a2a30, roughness: 0.35, metalness: 0.25 });
  const w = new THREE.Mesh(g, m); scene.add(w); const p = g.attributes.position, base = Float32Array.from(p.array);
  return t => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.array[i * 3 + 1] = Math.sin(x * 0.12 + t * 1.3) * 0.18 + Math.sin(z * 0.17 - t * 1.7) * 0.14; } p.needsUpdate = true; g.computeVertexNormals(); };
}
function makeDrone() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xeceff1, roughness: 0.4, metalness: 0.2 }), red = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5, metalness: 0.5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), white); body.scale.set(1.2, 0.45, 1.5); g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 1.5), red); stripe.position.y = 0.24; g.add(stripe);
  const props = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.35), dark); arm.position.set(x * 0.48, 0.02, z * 0.48); arm.rotation.y = Math.atan2(x, z); g.add(arm);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 10), dark); hub.position.set(x * 0.95, 0.1, z * 0.95); g.add(hub);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial({ color: 0xb0bec5, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(x * 0.95, 0.21, z * 0.95); g.add(disc);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.09), dark); blade.position.set(x * 0.95, 0.22, z * 0.95); g.add(blade); props.push(blade);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: z > 0 ? 0x00e676 : 0xff1744 })); led.position.set(x * 0.95, 0.0, z * 0.95); g.add(led);
  }
  const cam = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), dark); cam.position.set(0, -0.22, 0.6); g.add(cam);
  const spot = new THREE.SpotLight(0xeaf6ff, 26, 34, 0.42, 0.6, 1.6); spot.position.set(0, -0.2, 0.5); const tgt = new THREE.Object3D(); tgt.position.set(0, -10, 9); g.add(tgt); spot.target = tgt; g.add(spot);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false }));
  cone.position.set(0, -5.6, 4.0); cone.rotation.x = -0.72; g.add(cone);
  return { g, props };
}
function person(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.8, 4, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.8 })); body.position.y = 0.75; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf1c7a0 })); head.position.y = 1.45; g.add(head);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.6, 3, 6), body.material); arm.position.set(0.36, 1.45, 0); arm.rotation.z = 0.3; g.add(arm);
  const torch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); torch.position.set(0.5, 1.95, 0); g.add(torch);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 21; g.add(beam);
  return { g, arm, torch, beam };
}
function ring(color = 0x18ffff) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.2, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  return m;
}
function label(text, { bg = '#c62828', fg = '#fff', w = 6, h = 1.5 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.font = '700 60px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(w, h, 1); return s;
}

/* ---------- 경로·문제 ---------- */
// 길 위의 점(교차로)을 이어 만든 경로. 기지 (0, 120) → 1차 구조 지점 근처 교차로 (-80, -40)
const ROUTES = {
  A: [[0, 120], [0, 80], [-40, 80], [-40, 40], [-80, 40], [-80, 0], [-80, -40]],
  B: [[0, 120], [0, 40], [0, 0], [-40, 0], [-40, -40], [-80, -40]],
  C: [[0, 120], [40, 120], [40, 80], [-120, 80], [-120, -40], [-80, -40]],
};
const COLORS = { A: '#ffb74d', B: '#4fc3f7', C: '#ba68c8' };
function reconData() {
  // 정찰 드론이 길마다 일부 구간을 날아 본 기록 (거리 m, 시간 s) → 속력 m/s
  for (;;) {
    const sp = [8, 9, 10, 12, 14, 15]; const vs = []; while (vs.length < 3) { const v = pick(sp); if (!vs.includes(v)) vs.push(v); }
    const rows = ['A', 'B', 'C'].map((k, i) => { const t = pick([10, 12, 15, 16, 18, 20, 24, 25]); return { k, d: vs[i] * t, t, v: vs[i] }; });
    const fast = rows.reduce((a, b) => (b.v > a.v ? b : a)), minT = rows.reduce((a, b) => (b.t < a.t ? b : a)), maxD = rows.reduce((a, b) => (b.d > a.d ? b : a));
    if (fast !== minT && rows.filter(r => r.t === fast.t).length === 1) return { rows, fast: fast.k, maxD: maxD.k };
  }
}

export { makeDrone };
export function playDrone(E) {
  return new Promise(async resolve => {
    const S = stage('mgd drone'); const F = fx();
    if (E) E.paused = true;
    // 3D 캔버스 (HUD 캔버스 아래)
    const glc = document.createElement('canvas'); glc.className = 'dglc'; S.wrap.insertBefore(glc, S.cv);
    const R = new THREE.WebGLRenderer({ canvas: glc, antialias: !S.mobile, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, S.mobile ? 1.2 : 1.5)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1117); scene.fog = new THREE.FogExp2(0x0b1117, 0.0125);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 400);
    const hemi = new THREE.HemisphereLight(0x7a94b2, 0x10161c, 1.5); scene.add(hemi);
    const moon = new THREE.DirectionalLight(0x9db4d6, 1.05); moon.position.set(-60, 90, 40); scene.add(moon);
    const tall = new Set(['1,1', '4,1', '2,4', '5,4', '1,5', '3,2']);
    const LOW = [[-62, -56], [60, 60], [100, -60]];
    await loadPack('skyline');
    const blds = buildCity(scene, { tallBlocks: tall, low: LOW });
    const waveFn = water(scene);
    // 기지 (구조대 바지선 + H 착륙장)
    const base = new THREE.Group(); base.position.set(0, 0, 120); scene.add(base);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.6 })); deck.position.y = 0.4; base.add(deck);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ color: 0xffca28 })); pad.rotation.x = -Math.PI / 2; pad.position.y = 1.12; base.add(pad);
    const hl = label('H', { bg: '#ffca28', fg: '#263238', w: 2.2, h: 0.55 }); hl.position.set(0, 1.4, 0); base.add(hl);
    const bl = label('구조대 기지', { bg: '#c62828', w: 3.6, h: 0.9 }); bl.position.set(0, 3.2, 4.2); base.add(bl);
    const bLight = new THREE.PointLight(0xff5252, 30, 30, 2); bLight.position.set(0, 4, 0); base.add(bLight);
    // 비
    const RN = S.mobile ? 1400 : 2600; const rpos = new Float32Array(RN * 6), rv = new Float32Array(RN);
    for (let i = 0; i < RN; i++) { const x = rnd(-40, 40), y = rnd(-10, 30), z = rnd(-40, 40); rpos.set([x, y, z, x + 0.15, y - 1.2, z + 0.1], i * 6); rv[i] = rnd(26, 34); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb8d0, transparent: true, opacity: 0.32, depthWrite: false })); rain.frustumCulled = false; scene.add(rain);
    const flash = new THREE.PointLight(0xdbe7ff, 0, 600, 0.6); flash.position.set(60, 160, -120); scene.add(flash);
    // 드론
    const D = makeDrone(); scene.add(D.g);
    // 링·구역·주민 (단계마다 다시 만듦)
    let stageObjs = [];
    const add = o => { scene.add(o); stageObjs.push(o); return o; };
    const clearStage = () => { stageObjs.forEach(o => scene.remove(o)); stageObjs = []; };

    // WebAudio: 로터 소리 (속력에 따라 높아짐)
    let ac = null, rotor = null;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.createBufferSource(); const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = buf; n.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 180; bp.Q.value = 2.4; const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 90; const og = ac.createGain(); og.gain.value = 0.03; const ng = ac.createGain(); ng.gain.value = 0.0;
      n.connect(bp); bp.connect(ng); o.connect(og); og.connect(ng); const vol = ac.createGain(); vol.gain.value = 0.16; ng.connect(vol); vol.connect(ac.destination); n.start(); o.start(); rotor = { bp, o, ng }; } catch (e) { /* 소리 없이 진행 */ }
    const rotorSet = (v, on = true) => { if (!rotor || !ac) return; const k = v / MAXV; rotor.o.frequency.setTargetAtTime(80 + k * 90, ac.currentTime, 0.1); rotor.bp.frequency.setTargetAtTime(160 + k * 260, ac.currentTime, 0.1); rotor.ng.gain.setTargetAtTime(on ? 0.6 + k * 0.4 : 0, ac.currentTime, 0.15); };

    /* ---------- 상태 ---------- */
    const st = { pos: V(0, 2, 120), yaw: Math.PI, v: 0, tv: 0, vy: 0, drift: V(0, 0, 0), t: 0, mistakes: 0, crashes: 0, over: 0, overT: 0, timeouts: 0, calcWrong: 0, flying: false, legs: [], legD: 0, legT: 0, steer: 0, thr: null };
    const resetDrone = (p, yaw) => { st.pos.copy(p); st.yaw = yaw; st.v = 0; st.tv = 0; st.drift.set(0, 0, 0); st.alt = ALT; };
    resetDrone(V(0, 2, 120), Math.PI);
    let mission = null; // { title, rings:[{p,mesh}], ri, zones:[], gusts:[], targets:[{p,obj,done}], limit, t }
    const T0 = performance.now();

    /* ---------- 입력 ---------- */
    const ctl = { steerTouch: null, thrTouch: null, upTouch: null, dnTouch: null };
    S.onDown = (p, e) => { if (!st.flying) return; const AB = altBtns(); if (st.altOn && inBtn(p, AB.up)) { ctl.upTouch = e.pointerId; return; } if (st.altOn && inBtn(p, AB.dn)) { ctl.dnTouch = e.pointerId; return; } const right = p.x > S.W * 0.62; if (right) { ctl.thrTouch = e.pointerId; setThrFromY(p.y); } else { ctl.steerTouch = { id: e.pointerId, x0: p.x }; } };
    S.onMove = (t, e) => { if (ctl.thrTouch === e.pointerId) setThrFromY(t.y); else if (ctl.steerTouch && ctl.steerTouch.id === e.pointerId) st.steer = clamp((t.x - ctl.steerTouch.x0) / 70, -1, 1); };
    S.onUp = (t, e) => { if (ctl.upTouch === e.pointerId) ctl.upTouch = null; if (ctl.dnTouch === e.pointerId) ctl.dnTouch = null; if (ctl.thrTouch === e.pointerId) ctl.thrTouch = null; if (ctl.steerTouch && ctl.steerTouch.id === e.pointerId) { ctl.steerTouch = null; st.steer = 0; } };
    const altBtns = () => { const b = thrBox(); const r = 30; return { up: { x: b.x - 52, y: b.y + r + 4, r }, dn: { x: b.x - 52, y: b.y + b.h - r - 4, r } }; };
    const inBtn = (p, c) => Math.hypot(p.x - c.x, p.y - c.y) < c.r + 10;
    const thrBox = () => { const h = Math.min(S.H * 0.5, 260); return { x: S.W - 78, y: S.H - h - 40, w: 54, h }; };
    const setThrFromY = y => { const b = thrBox(); st.tv = clamp((b.y + b.h - y) / b.h, 0, 1) * MAXV; };

    /* ---------- 미션 만들기 ---------- */
    const makeRings = (pts) => pts.map(([x, z], i) => { const m = add(ring()); m.position.set(x, ALT, z); if (i < pts.length - 1) { const [nx, nz] = pts[i + 1]; m.rotation.y = Math.atan2(nx - x, nz - z); } return { p: V(x, ALT, z), m }; });
    const makeZone = (x0, z0, x1, z1, limit) => {
      const w = Math.abs(x1 - x0) || 10, d = Math.abs(z1 - z0) || 10; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const box = add(new THREE.Mesh(new THREE.BoxGeometry(w, 14, d), new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.09, depthWrite: false }))); box.position.set(cx, 7, cz);
      const edge = add(new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: 0xff8a80, transparent: true, opacity: 0.6 }))); edge.position.copy(box.position);
      // 늘어진 전선
      for (let k = 0; k < 3; k++) { const pts = []; const along = w > d; for (let s = 0; s <= 10; s++) { const tt = s / 10; pts.push(along ? V(cx - w / 2 + 2 + k * (w - 4) / 2, 9 + Math.sin(tt * Math.PI) * -1.2 + k * 0.4, cz - d / 2 + tt * d) : V(cx - w / 2 + tt * w, 9 + Math.sin(tt * Math.PI) * -1.2 + k * 0.4, cz - d / 2 + 2 + k * (d - 4) / 2)); } add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x111111 }))); }
      const lb = add(label(`전선 구역 · 최고 ${limit} m/s`, { bg: '#b71c1c', w: 9, h: 2.2 })); lb.position.set(cx, 16, cz);
      return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), limit };
    };
    const makeGust = (x0, z0, x1, z1, dir) => {
      const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const box = add(new THREE.Mesh(new THREE.BoxGeometry(w, 14, d), new THREE.MeshBasicMaterial({ color: 0x40c4ff, transparent: true, opacity: 0.06, depthWrite: false }))); box.position.set(cx, 7, cz);
      const lb = add(label('돌풍 주의 →', { bg: '#01579b', w: 7, h: 1.8 })); lb.position.set(cx, 15, cz);
      const streaks = []; for (let k = 0; k < 18; k++) { const s = add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xb3e5fc, transparent: true, opacity: 0.5 }))); s.position.set(rnd(cx - w / 2, cx + w / 2), rnd(5, 15), rnd(cz - d / 2, cz + d / 2)); s.rotation.y = -Math.atan2(dir[1], dir[0]); streaks.push(s); }
      return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), dir: V(dir[0], 0, dir[1]).normalize(), streaks, cx, cz, w, d };
    };
    const roofOf = (x, z) => blds.find(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
    const makeTarget = (bx, bz, name, color) => {
      const b = roofOf(bx, bz) || blds.reduce((a, c) => (Math.hypot(c.cx - bx, c.cz - bz) < Math.hypot(a.cx - bx, a.cz - bz) ? c : a));
      const P = person(color); P.g.position.set(b.cx, b.h, b.cz); add(P.g);
      const lb = add(label(name, { bg: '#e65100', w: 5, h: 1.25 })); lb.position.set(b.cx, b.h + 4.2, b.cz);
      const pr = add(new THREE.Mesh(new THREE.RingGeometry(3.2, 3.8, 32), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.0, side: THREE.DoubleSide }))); pr.rotation.x = -Math.PI / 2; pr.position.set(b.cx, b.h + 0.1, b.cz);
      return { p: V(b.cx, b.h, b.cz), roof: b.h, P, lb, pr, done: false, hold: 0, name };
    };

    /* ---------- 1단계: 정찰 기록 (표) ---------- */
    async function stage1() {
      const rec = reconData();
      const mapSvg = () => { const sc = 0.7, ox = 110, oz = 100; const P = ([x, z]) => `${ox + x * sc},${oz + z * sc}`;
        let s = `<svg viewBox="0 0 220 200" class="dmap"><rect width="220" height="200" fill="#10202b"/>`;
        for (let i = 0; i < GRID.length - 1; i++) for (let j = 0; j < GRID.length - 1; j++) s += `<rect x="${ox + (GRID[i] + 7) * sc}" y="${oz + (GRID[j] + 7) * sc}" width="${26 * sc}" height="${26 * sc}" fill="#2c3e4c" rx="2"/>`;
        for (const k of ['A', 'B', 'C']) s += `<polyline points="${ROUTES[k].map(P).join(' ')}" fill="none" stroke="${COLORS[k]}" stroke-width="3.2" stroke-linejoin="round" opacity=".9"/><text x="${ox + ROUTES[k][2][0] * sc + 4}" y="${oz + ROUTES[k][2][1] * sc - 4}" fill="${COLORS[k]}" font-size="13" font-weight="700">${k}</text>`;
        s += `<circle cx="${ox}" cy="${oz + 120 * sc}" r="6" fill="#ffca28"/><text x="${ox + 8}" y="${oz + 120 * sc + 4}" fill="#ffe082" font-size="11">기지</text><circle cx="${ox - 80 * sc}" cy="${oz - 52 * sc}" r="6" fill="#ff7043"/><text x="${ox - 80 * sc - 10}" y="${oz - 52 * sc - 9}" fill="#ffab91" font-size="11">구조 요청</text></svg>`; return s; };
      let wrong = 0;
      for (;;) {
        const html = `<small>1단계 · 정찰 기록</small><h1>가장 빠르게 날 수 있는 길은?</h1>
          <div class="drec"><div>${mapSvg()}</div><div>
          <p>세 길은 모두 길이가 비슷해요. 그런데 길마다 <b>바람</b>이 달라서 드론이 낼 수 있는 속력이 달라요. 정찰 드론이 길마다 일부를 날아 본 기록이에요.</p>
          <table class="dtab"><tr><th>길</th><th>이동 거리</th><th>걸린 시간</th><th>속력</th></tr>
          ${rec.rows.map((r, i) => `<tr><td style="color:${COLORS[r.k]}"><b>${r.k}</b></td><td>${r.d} m</td><td>${r.t} 초</td><td><input data-i="${i}" inputmode="numeric" pattern="[0-9]*" autocomplete="off"> m/s</td></tr>`).join('')}</table>
          ${wrong ? `<p class="dhint">${wrong === 1 ? '속력 = 이동 거리 ÷ 걸린 시간' : `예: ${rec.rows[0].d} ÷ ${rec.rows[0].t} = ${rec.rows[0].v}. 나머지도 같은 방법으로 나눠 봐.`}</p>` : ''}
          <div class="dpick">가장 빠른 길: ${['A', 'B', 'C'].map(k => `<button class="btn ghost dk" data-k="${k}" style="border-color:${COLORS[k]};color:${COLORS[k]}">${k}</button>`).join('')}</div></div></div>`;
        const p = S.wrap.querySelector('#aPanel'); p.innerHTML = `<div class="mgcard wide">${html}</div>`; p.classList.add('show');
        if (window.__MGD) window.__MGD.rec = rec;
        const ans = await new Promise(res => { let chosen = null; p.querySelectorAll('.dk').forEach(b => b.onclick = () => { chosen = b.dataset.k; res({ k: chosen, vals: [...p.querySelectorAll('input')].map(x => Number(x.value)) }); }); if (window.__MGD) window.__MGD.answer = () => res({ k: rec.fast, vals: rec.rows.map(r => r.v) }); });
        const okVals = ans.vals.every((v, i) => v === rec.rows[i].v), okPick = ans.k === rec.fast;
        if (okVals && okPick) { sfx('good'); p.classList.remove('show'); return rec; }
        wrong++; st.calcWrong++; st.mistakes++; sfx('bad');
        const msg = !okVals ? '속력 칸을 다시 확인해 봐.' : `속력은 맞았어! 가장 빠른 길은 속력이 <b>가장 큰</b> 길이야.${ans.k === rec.rows.reduce((a, b) => (b.t < a.t ? b : a)).k ? ' (시간이 가장 짧은 기록이 꼭 가장 빠른 건 아니야. 거리도 함께 봐야 해.)' : ''}`;
        await new Promise(r => { p.querySelector('.mgcard').insertAdjacentHTML('beforeend', `<p class="dhint bad">${msg}</p><div class="mgbtns"><button class="btn" data-o="1">다시</button></div>`); p.querySelector('[data-o="1"]').onclick = r; });
      }
    }

    /* ---------- 비행 미션 ---------- */
    function setupFlight2(routeKey) {
      clearStage();
      const pts = ROUTES[routeKey].slice(1);
      const rings = makeRings(pts);
      const zones = [];
      // 경로 가운데 구간 하나에 전선 구역
      const [a, b] = [ROUTES[routeKey][2], ROUTES[routeKey][3]];
      zones.push(makeZone(a[0] - (a[0] === b[0] ? 6 : 0), a[1] - (a[1] === b[1] ? 6 : 0), b[0] + (a[0] === b[0] ? 6 : 0), b[1] + (a[1] === b[1] ? 6 : 0), 6));
      const tg = makeTarget(-62, -56, '구조 요청 · 중학생의 동생', 0x1e88e5);
      mission = { title: `2단계 · ${routeKey} 길로 구조 출동`, rings, ri: 0, zones, gusts: [], targets: [tg], limit: 90, t: 0, leg: '1차 구조' };
      resetDrone(V(0, 2, 118), Math.PI);
    }
    function setupFlight3() {
      clearStage();
      const zones = [makeZone(-6, -40, 6, 40, 5), makeZone(40, -46, 80, -34, 6)];
      const gusts = [makeGust(34, 0, 46, 80, [-1, 0.2]), makeGust(80, -6, 120, 6, [0.1, 1])];
      const t1 = makeTarget(60, 60, '구조 요청 · 강아지와 아이', 0x43a047), t2 = makeTarget(100, -60, '구조 요청 · 휠체어 주민', 0x8e24aa);
      // 안내 링 (선택: 지나가면 길 안내)
      const rings = makeRings([[-40, -40], [-40, 0], [0, 0], [40, 0], [40, 40], [60, 40]]);
      mission = { title: '3단계 · 두 곳을 모두 구조', rings, ri: 0, zones, gusts, targets: [t1, t2], limit: 160, t: 0, leg: '2차 구조', free: true };
      resetDrone(V(-80, ALT, -40), Math.PI / 2);
    }

    /* ---------- 물리·판정 ---------- */
    const fwd = V(0, 0, 0);
    function step(dt) {
      st.t += dt; const M = mission; if (!M) return;
      M.t += dt;
      // 입력
      const kL = S.down('arrowleft', 'a'), kR = S.down('arrowright', 'd'), kU = S.down('arrowup', 'w'), kD = S.down('arrowdown', 's');
      if (!ctl.steerTouch) st.steer = (kL ? 1 : 0) - (kR ? 1 : 0); else st.steer = -st.steer * 0 + st.steer; // 터치 값 유지
      const steer = ctl.steerTouch ? -st.steer : st.steer;
      if (kU) st.tv = Math.min(MAXV, st.tv + 9 * dt); if (kD) st.tv = Math.max(0, st.tv - 12 * dt); if (S.down(' ')) st.tv = Math.max(0, st.tv - 30 * dt);
      st.v += clamp(st.tv - st.v, -10 * dt, 6 * dt);
      st.yaw += steer * dt * lerp(1.9, 1.15, st.v / MAXV);
      fwd.set(Math.sin(st.yaw), 0, Math.cos(st.yaw));
      // 목표 고도: 다음 링 높이 / 구조 지점 위 / 기본
      const near = M.targets.find(t => !t.done && Math.hypot(t.p.x - st.pos.x, t.p.z - st.pos.z) < 9);
      // 높이 조절은 구조 지점 가까이(18 m 안)에서만. 그 밖에서는 정해진 비행 높이로 돌아가 건물은 돌아서 가야 함
      const nearAlt = M.targets.find(t => !t.done && Math.hypot(t.p.x - st.pos.x, t.p.z - st.pos.z) < 18);
      st.altOn = !!nearAlt; if (!st.altOn) { ctl.upTouch = null; ctl.dnTouch = null; }
      const aUp = st.altOn && (S.down('q') || ctl.upTouch != null), aDn = st.altOn && (S.down('e') || ctl.dnTouch != null);
      if (st.altOn) {
        const top = Math.max(ALT, nearAlt.roof + 10);
        if (aUp) st.alt = Math.min(top, st.alt + 8 * dt); if (aDn) st.alt = Math.max(3, st.alt - 8 * dt);
        if (!aUp && !aDn) st.alt = lerp(st.alt, near ? nearAlt.roof + 3.2 : Math.max(st.alt, nearAlt.roof + 3.2), 1 - Math.pow(0.3, dt)); // 구조 지점 쪽으로 가면 지붕 높이에 맞춰 저절로 오르내림
      } else st.alt = lerp(st.alt, ALT, 1 - Math.pow(0.3, dt));
      st.pos.y = lerp(st.pos.y, st.alt, 1 - Math.pow(st.altOn ? 0.01 : 0.08, dt));
      // 앞에 더 높은 건물이 있으면 알려 줌
      const ax = st.pos.x + fwd.x * 9, az = st.pos.z + fwd.z * 9;
      st.tallAhead = st.v > 1 && blds.some(b => ax > b.x0 - 1 && ax < b.x1 + 1 && az > b.z0 - 1 && az < b.z1 + 1 && b.h + 1.2 > st.pos.y);
      // 돌풍
      let gust = null; for (const g of M.gusts) if (st.pos.x > g.x0 && st.pos.x < g.x1 && st.pos.z > g.z0 && st.pos.z < g.z1) gust = g;
      if (gust) { st.drift.lerp(gust.dir.clone().multiplyScalar(3.2), 1 - Math.pow(0.3, dt)); if (!st.inGust) { st.inGust = true; sfx('whoosh'); } } else { st.drift.multiplyScalar(Math.pow(0.2, dt)); st.inGust = false; }
      const old = st.pos.clone();
      st.pos.addScaledVector(fwd, st.v * dt).addScaledVector(st.drift, dt);
      // 건물 충돌
      for (const b of blds) {
        if (st.pos.y > b.h + 1.2) continue; const r = 1.3;
        if (nearAlt && nearAlt.p.x > b.x0 && nearAlt.p.x < b.x1 && nearAlt.p.z > b.z0 && nearAlt.p.z < b.z1) continue; // 구조할 건물은 올라가는 동안 부딪히지 않게
        if (st.pos.x > b.x0 - r && st.pos.x < b.x1 + r && st.pos.z > b.z0 - r && st.pos.z < b.z1 + r) {
          st.pos.copy(old); st.pos.addScaledVector(fwd, -0.8); st.v = 0; st.tv = Math.min(st.tv, 4); st.drift.set(0, 0, 0);
          if (st.bumpCd <= 0 || st.bumpCd == null) { st.crashes++; st.mistakes++; S.shake = 14; sfx('bad'); F.text(S.W / 2, S.H * 0.42, '쾅! 건물에 부딪혔어', '#ff8a80', 26); st.bumpCd = 1.2; }
        }
      }
      st.bumpCd = (st.bumpCd || 0) - dt;
      st.pos.x = clamp(st.pos.x, -150, 150); st.pos.z = clamp(st.pos.z, -150, 150);
      // 기록 (실제 난 거리·시간)
      st.legD += Math.hypot(st.pos.x - old.x, st.pos.z - old.z); st.legT += dt;
      // 속도 제한 구역
      let zone = null; for (const z of M.zones) if (st.pos.x > z.x0 && st.pos.x < z.x1 && st.pos.z > z.z0 && st.pos.z < z.z1) zone = z;
      st.zone = zone;
      if (zone && st.v > zone.limit + 0.4) { st.overT += dt; if (st.overT > 1.0) { st.over++; st.mistakes++; st.overT = -1.2; sfx('warn'); S.shake = 6; F.text(S.W / 2, S.H * 0.36, `과속! 이 구역은 ${zone.limit} m/s 이하`, '#ff8a80', 24); st.v = zone.limit; st.tv = Math.min(st.tv, zone.limit); } }
      else st.overT = Math.max(0, st.overT - dt);
      // 링
      if (M.ri < M.rings.length) { const R0 = M.rings[M.ri]; if ((Math.hypot(R0.p.x - st.pos.x, R0.p.z - st.pos.z) < 5.2 && Math.abs(R0.p.y - st.pos.y) < 9) || (M.free && Math.hypot(R0.p.x - st.pos.x, R0.p.z - st.pos.z) < 6)) { R0.m.material.color.setHex(0x69f0ae); R0.m.material.opacity = 0.25; M.ri++; sfx('tick'); } }
      M.rings.forEach((r, i) => { r.m.visible = i >= M.ri - 1; if (i === M.ri) { r.m.material.opacity = 0.65 + Math.sin(st.t * 6) * 0.3; r.m.scale.setScalar(1 + Math.sin(st.t * 4) * 0.05); } });
      // 구조
      for (const tg of M.targets) {
        if (tg.done) continue; const dh = Math.hypot(tg.p.x - st.pos.x, tg.p.z - st.pos.z);
        const can = dh < 4.2 && st.v < 2.6;
        tg.hold = can ? tg.hold + dt : Math.max(0, tg.hold - dt * 2);
        tg.pr.material.opacity = dh < 12 ? 0.35 + tg.hold / 1.5 * 0.6 : 0;
        if (tg.hold >= 1.5) {
          tg.done = true; tg.P.g.visible = false; tg.lb.visible = false; tg.pr.visible = false; sfx('rescue'); F.text(S.W / 2, S.H * 0.38, '구조 완료!', '#b9f6ca', 34); F.burst(S.W / 2, S.H * 0.5, '#69f0ae', 26, 260);
          st.legs.push({ name: `${M.leg} · ${tg.name.replace('구조 요청 · ', '')}`, d: st.legD, t: st.legT }); st.legD = 0; st.legT = 0;
        }
      }
      if (M.targets.every(t => t.done)) { S.end('done'); return; }
      if (M.t > M.limit) { S.end('timeout'); return; }
      rotorSet(st.v);
    }

    /* ---------- 그리기 (3D + HUD) ---------- */
    let lastFrame = performance.now(), alive = true, nextBolt = 3;
    const camPos = V(0, 8, 130), camLook = V(0, 2, 110);
    const resize = () => { const w = S.wrap.clientWidth, h = S.wrap.clientHeight; R.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(S.wrap);
    const render = now => {
      if (!alive) return; const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now; const t = (now - T0) / 1000;
      // 드론 모습
      D.g.position.copy(st.pos); D.g.rotation.set(0, st.yaw, 0); D.g.rotateX(st.v / MAXV * 0.32); D.g.rotateZ(-(st.steer || 0) * 0.25 * (ctl.steerTouch ? -1 : 1));
      D.props.forEach((p, i) => p.rotation.y += dt * (25 + st.v * 4) * (i % 2 ? 1 : -1));
      // 카메라: 뒤에서 따라감
      const back = V(-Math.sin(st.yaw), 0, -Math.cos(st.yaw));
      const want = st.pos.clone().addScaledVector(back, 9 + st.v * 0.25).add(V(0, 4.2, 0));
      camPos.lerp(want, 1 - Math.pow(0.02, dt)); camLook.lerp(st.pos.clone().addScaledVector(back, -6).add(V(0, 0.5, 0)), 1 - Math.pow(0.01, dt));
      camera.position.copy(camPos); camera.lookAt(camLook); camera.fov = lerp(camera.fov, 60 + st.v * 0.9, 0.05); camera.updateProjectionMatrix();
      // 비: 드론 주위에서 내림
      const a = rg.attributes.position.array;
      for (let i = 0; i < RN; i++) { const o = i * 6, dy = rv[i] * dt; a[o + 1] -= dy; a[o + 4] -= dy; if (a[o + 4] < st.pos.y - 14) { const x = st.pos.x + rnd(-40, 40), z = st.pos.z + rnd(-40, 40), y = st.pos.y + rnd(14, 26); a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x + 0.15; a[o + 4] = y - 1.2; a[o + 5] = z + 0.1; } }
      rg.attributes.position.needsUpdate = true;
      // 번개
      if (t > nextBolt && !window.__NOBOLT) { nextBolt = t + rnd(6, 12); flash.intensity = 1.6e4; setTimeout(() => sfx('thunder'), rnd(300, 1200)); }
      flash.intensity *= Math.pow(0.0004, Math.min(dt, 0.05)); hemi.intensity = 1.15 + flash.intensity / 1.6e4 * 1.0;
      waveFn(t);
      // 돌풍 줄무늬
      if (mission) for (const g of mission.gusts) for (const s of g.streaks) { s.position.addScaledVector(g.dir, dt * 14); if (s.position.x > g.x1 || s.position.x < g.x0 || s.position.z > g.z1 || s.position.z < g.z0) { s.position.x = g.dir.x > 0.5 ? g.x0 : g.dir.x < -0.5 ? g.x1 : rnd(g.x0, g.x1); s.position.z = g.dir.z > 0.5 ? g.z0 : g.dir.z < -0.5 ? g.z1 : rnd(g.z0, g.z1); } }
      // 주민 손전등 깜빡임
      if (mission) for (const tg of mission.targets) { tg.P.arm.rotation.z = 0.3 + Math.sin(t * 6) * 0.5; tg.P.torch.visible = Math.sin(t * 8) > -0.3; }
      bLight.intensity = Math.sin(t * 5) > 0 ? 30 : 4;
      R.render(scene, camera);
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);

    const minimap = (g, x, y, s) => {
      const sc = s / 300; const P = (wx, wz) => [x + s / 2 + wx * sc, y + s / 2 + wz * sc];
      g.save(); rrect(g, x - 4, y - 4, s + 8, s + 8, 10); g.fillStyle = 'rgba(8,16,22,.78)'; g.fill(); g.beginPath(); g.rect(x, y, s, s); g.clip();
      g.fillStyle = '#1b2f3a'; g.fillRect(x, y, s, s);
      g.fillStyle = '#3d5363'; for (const b of blds) { const [ax, az] = P(b.x0, b.z0); g.fillRect(ax, az, (b.x1 - b.x0) * sc, (b.z1 - b.z0) * sc); }
      if (mission) {
        g.fillStyle = 'rgba(255,82,82,.35)'; for (const z of mission.zones) { const [ax, az] = P(z.x0, z.z0); g.fillRect(ax, az, (z.x1 - z.x0) * sc, (z.z1 - z.z0) * sc); }
        g.fillStyle = 'rgba(64,196,255,.3)'; for (const z of mission.gusts) { const [ax, az] = P(z.x0, z.z0); g.fillRect(ax, az, (z.x1 - z.x0) * sc, (z.z1 - z.z0) * sc); }
        g.strokeStyle = '#18ffff'; g.lineWidth = 1.5; g.beginPath(); mission.rings.slice(Math.max(0, mission.ri - 1)).forEach((r, i) => { const [px, pz] = P(r.p.x, r.p.z); i ? g.lineTo(px, pz) : g.moveTo(px, pz); }); g.stroke();
        for (const tg of mission.targets) if (!tg.done) { const [px, pz] = P(tg.p.x, tg.p.z); g.fillStyle = '#ff7043'; g.beginPath(); g.arc(px, pz, 4.5, 0, 7); g.fill(); }
      }
      const [bx, bz] = P(0, 120); g.fillStyle = '#ffca28'; g.fillRect(bx - 3, bz - 3, 6, 6);
      const [dx, dz] = P(st.pos.x, st.pos.z); g.translate(dx, dz); g.rotate(-st.yaw + Math.PI); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4.5, 5); g.lineTo(-4.5, 5); g.closePath(); g.fill();
      g.restore();
    };
    const hud = (g, W, H) => {
      g.clearRect(0, 0, W, H); const M = mission; if (!M) return;
      const mm = Math.min(150, W * 0.28); minimap(g, 12, 12, mm);
      // 제목·시간
      g.textAlign = 'center'; g.fillStyle = 'rgba(8,16,22,.7)'; rrect(g, W / 2 - 170, 10, 340, 52, 12); g.fill();
      g.fillStyle = '#e1f5fe'; g.font = '700 16px "Noto Sans KR",sans-serif'; g.fillText(M.title, W / 2, 31);
      const left = Math.max(0, M.limit - M.t); g.font = '600 14px "Noto Sans KR",sans-serif'; g.fillStyle = left < 15 ? '#ff8a80' : '#b0bec5';
      g.fillText(`남은 시간 ${Math.ceil(left)}초 · 구조 ${M.targets.filter(t => t.done).length} / ${M.targets.length}`, W / 2, 52);
      // 다음 목표 방향 화살표
      const goal = M.ri < M.rings.length && !M.free ? M.rings[M.ri].p : (M.targets.find(t => !t.done) || {}).p;
      if (goal) { const ang = Math.atan2(goal.x - st.pos.x, goal.z - st.pos.z) - st.yaw; const dist = Math.hypot(goal.x - st.pos.x, goal.z - st.pos.z);
        g.save(); g.translate(W / 2, 92); g.rotate(-ang); g.fillStyle = '#ffd54f'; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 8); g.lineTo(0, 3); g.lineTo(-11, 8); g.closePath(); g.fill(); g.restore();
        g.fillStyle = '#ffe082'; g.font = '600 13px "Noto Sans KR",sans-serif'; g.fillText(`${Math.round(dist)} m`, W / 2, 122); }
      // 속도계
      const cx = W / 2, cy = H - 56, r = 44;
      g.fillStyle = 'rgba(8,16,22,.75)'; g.beginPath(); g.arc(cx, cy, r + 10, Math.PI, 0); g.fill(); g.fillRect(cx - r - 10, cy, 2 * r + 20, 34);
      g.lineWidth = 8; g.strokeStyle = '#37474f'; g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke();
      const k = st.v / MAXV; g.strokeStyle = st.zone && st.v > st.zone.limit + 0.4 ? '#ff5252' : '#4fc3f7'; g.beginPath(); g.arc(cx, cy, r, Math.PI, Math.PI + k * Math.PI); g.stroke();
      if (st.zone) { const lk = st.zone.limit / MAXV; const aa = Math.PI + lk * Math.PI; g.strokeStyle = '#ff8a80'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(aa) * (r - 10), cy + Math.sin(aa) * (r - 10)); g.lineTo(cx + Math.cos(aa) * (r + 10), cy + Math.sin(aa) * (r + 10)); g.stroke(); }
      g.fillStyle = '#fff'; g.font = '800 26px "Noto Sans KR",sans-serif'; g.fillText(st.v.toFixed(1), cx, cy + 6); g.font = '600 12px "Noto Sans KR",sans-serif'; g.fillStyle = '#b0bec5'; g.fillText('속력 m/s', cx, cy + 24);
      if (st.zone) { g.fillStyle = '#ff8a80'; g.font = '700 14px "Noto Sans KR",sans-serif'; g.fillText(`전선 구역 · 최고 ${st.zone.limit} m/s`, cx, cy - r - 18); }
      // 구조 안내
      const near = M.targets.find(t => !t.done && Math.hypot(t.p.x - st.pos.x, t.p.z - st.pos.z) < 14);
      if (near) { g.fillStyle = 'rgba(8,16,22,.75)'; rrect(g, W / 2 - 150, H * 0.62 - 26, 300, 40, 10); g.fill(); g.fillStyle = near.hold > 0 ? '#b9f6ca' : '#ffe082'; g.font = '700 15px "Noto Sans KR",sans-serif'; g.fillText(near.hold > 0 ? `구조 중… ${Math.round(near.hold / 1.5 * 100)}%` : '속력을 2 m/s 아래로 줄이고 머물러!', W / 2, H * 0.62); }
      // 이번 구간 기록
      g.textAlign = 'left'; g.fillStyle = 'rgba(8,16,22,.7)'; rrect(g, 12, mm + 26, 150, 52, 10); g.fill(); g.fillStyle = '#cfd8dc'; g.font = '600 12px "Noto Sans KR",sans-serif';
      g.fillText(`이번 구간 ${Math.round(st.legD)} m`, 22, mm + 46); g.fillText(`걸린 시간 ${st.legT.toFixed(0)} 초`, 22, mm + 66);
      // 높이 표시 + 높은 건물 경고 + 처음 몇 초 조작 안내
      { const gx = S.mobile ? W - 78 - 52 - 34 : W - 64, gy = S.mobile ? 70 : H * 0.3, gh = S.mobile ? 0 : 150;
        if (!S.mobile) { g.fillStyle = 'rgba(8,16,22,.7)'; rrect(g, gx - 14, gy - 26, 52, gh + 52, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(gx + 9, gy, 4, gh); const ky = gy + gh - clamp(st.pos.y / 44, 0, 1) * gh; g.fillStyle = '#4fc3f7'; g.beginPath(); g.arc(gx + 11, ky, 7, 0, 7); g.fill(); }
        g.textAlign = 'center'; g.fillStyle = '#cfd8dc'; g.font = '700 12px "Noto Sans KR",sans-serif'; g.fillText('높이', gx + 11, gy - 10); g.font = '800 14px "Noto Sans KR",sans-serif'; g.fillStyle = '#fff'; g.fillText(`${Math.round(st.pos.y)} m`, gx + 11, S.mobile ? gy + 8 : gy + gh + 18); }
      if (st.tallAhead) { const msg = !st.altOn ? '앞에 높은 건물! 옆으로 돌아서 가요' : S.mobile ? '앞에 높은 건물! ▲ 버튼을 눌러 올라가요' : '앞에 높은 건물! Q 를 눌러 올라가요'; g.font = '800 17px "Noto Sans KR",sans-serif'; const tw = g.measureText(msg).width + 36; g.fillStyle = `rgba(183,28,28,${0.75 + Math.sin(st.t * 10) * 0.15})`; rrect(g, W / 2 - tw / 2, H * 0.24 - 22, tw, 38, 10); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(msg, W / 2, H * 0.24 + 3); }
      else if (mission && mission.t < 9) { const msg = S.mobile ? '왼쪽 끌기: 방향 · 오른쪽 막대: 속력 · 구조 지점 근처에서 ▲▼: 높이' : '↑↓ 속력 · ←→ 방향 · 구조 지점 근처에서 Q 위로 · E 아래로 · 스페이스 브레이크'; g.font = '700 14px "Noto Sans KR",sans-serif'; const tw = g.measureText(msg).width + 30; g.fillStyle = 'rgba(8,16,22,.72)'; rrect(g, W / 2 - tw / 2, H * 0.24 - 18, tw, 32, 10); g.fill(); g.fillStyle = '#e1f5fe'; g.textAlign = 'center'; g.fillText(msg, W / 2, H * 0.24 + 3); }
      // 모바일 조작
      if (S.mobile) {
        const AB = altBtns(); if (st.altOn) for (const [c, t, on] of [[AB.up, '▲', ctl.upTouch != null], [AB.dn, '▼', ctl.dnTouch != null]]) { g.fillStyle = on ? 'rgba(79,195,247,.7)' : 'rgba(8,16,22,.6)'; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '800 20px sans-serif'; g.textAlign = 'center'; g.fillText(t, c.x, c.y + 7); }
        const b = thrBox(); g.fillStyle = 'rgba(8,16,22,.6)'; rrect(g, b.x, b.y, b.w, b.h, 14); g.fill(); const fy = b.y + b.h - st.tv / MAXV * b.h; g.fillStyle = 'rgba(79,195,247,.5)'; rrect(g, b.x, fy, b.w, b.y + b.h - fy, 14); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 12px "Noto Sans KR",sans-serif'; g.fillText('속력', b.x + b.w / 2, b.y - 8);
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(90, H - 90, 54, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(90 + (ctl.steerTouch ? st.steer * 40 : 0), H - 90, 22, 0, 7); g.fill(); g.font = '600 12px "Noto Sans KR",sans-serif'; g.fillText('방향', 90, H - 150);
      }
      F.update(1 / 60, 0); F.draw(g);
    };

    window.__MGD = { solve: () => { if (mission) { mission.targets.forEach(t => { if (!t.done) { t.done = true; st.legs.push({ name: `${mission.leg} · ${t.name.replace('구조 요청 · ', '')}`, d: rnd(180, 260), t: rnd(18, 26) }); } }); S.end?.('done'); } } };

    /* ---------- 진행 ---------- */
    const intro = introHtml({ tag: '주요 퀘스트 · 과학 물체의 운동', title: '구조 드론', mobile: S.mobile,
      story: '전기가 끊긴 옛 주거구역이 물에 잠겼어요. 지붕 위에서 손전등을 흔드는 사람들이 있어요. 구조대 드론을 조종해 주민들을 구해 주세요.',
      rules: ['<b>1단계</b> 정찰 기록으로 길마다 <b>속력 = 이동 거리 ÷ 걸린 시간</b>을 구하고, 가장 빠른 길을 골라요.', '<b>2단계</b> 고른 길의 고리를 따라 날아요. 빨간 <b>전선 구역</b>에서는 속력을 제한 속력 아래로!', '<b>3단계</b> 두 곳을 모두 구조해요. 파란 돌풍 구역은 옆으로 밀려요.', '구조할 때는 지붕 위에서 속력을 <b>2 m/s 아래</b>로 줄이고 잠깐 머물러요.'],
      kb: '↑↓(W·S) 속력, ←→(A·D) 방향, 스페이스 브레이크 · <b>구조 지점 근처에서만 Q 위로 · E 아래로</b> (높은 건물은 돌아서 가요)', touch: '왼쪽을 끌어 방향, 오른쪽 막대로 속력 · <b>구조 지점 근처에서만 ▲▼ 버튼으로 높이</b> (높은 건물은 돌아서 가요)' });
    await S.panel(intro);
    try { ac?.resume(); } catch {}
    const rec = await stage1();
    const run = async (setup) => {
      for (;;) {
        setup(); st.legD = 0; st.legT = 0; st.flying = true;
        await S.countdown((g, W, H) => hud(g, W, H));
        window.__ARC = { win: () => window.__MGD.solve() };
        const r = await S.loop(step, hud);
        st.flying = false; rotorSet(0, false);
        if (r === 'done') return;
        st.timeouts++; st.mistakes++; sfx('bad');
        await S.panel(`<small>시간 초과</small><h1>조금 더 서둘러 볼까?</h1><p>물이 계속 차오르고 있어요. 직선 구간에서는 속력을 올리고, 전선 구역에서만 줄여 봐요.</p><div class="mgbtns"><button class="btn" data-o="1">다시 출동</button></div>`);
      }
    };
    await run(() => setupFlight2(rec.fast));
    await S.panel(`<small>1차 구조 완료</small><h1>보트가 두 사람을 태웠어요</h1><p>무전: "동쪽에도 구조 요청이 두 곳 더 있어요! 돌풍과 전선 구역을 조심해요."</p><div class="mgbtns"><button class="btn" data-o="1">계속 출동</button></div>`);
    await run(setupFlight3);
    // 결과: 실제 비행 기록으로 평균 속력
    const stars = st.mistakes <= 10 ? 3 : st.mistakes <= 30 ? 2 : 1; // 실수 10번까지 ★★★, 30번까지 ★★
    const rows = st.legs.map(l => `<tr><td>${esc(l.name)}</td><td>${Math.round(l.d)} m</td><td>${Math.round(l.t)} 초</td><td><b>${(Math.round(l.d) / Math.max(1, Math.round(l.t))).toFixed(1)}</b> m/s</td></tr>`).join('');
    setGate(stars);
    const again = await S.panel(resultHtml({ stars, title: '구조 결과', lines: [
      `<table class="dtab"><tr><th>구간</th><th>난 거리</th><th>걸린 시간</th><th>평균 속력</th></tr>${rows}</table>`,
      '평균 속력 = 난 거리 ÷ 걸린 시간. 멈춰서 구조한 시간까지 들어가서, 계기판의 가장 빠른 속력보다 작게 나와요.',
      `정찰 계산 실수 ${st.calcWrong} · 과속 ${st.over} · 충돌 ${st.crashes} · 시간 초과 ${st.timeouts}`, '★★★: 실수 10번 이하 · ★★: 30번 이하'] }));
    alive = false; ro.disconnect(); try { ac?.close(); } catch {}
    scene.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.emissiveMap?.dispose?.(); m.dispose?.(); }); }); R.dispose(); R.forceContextLoss();
    S.close(); if (E) E.paused = false; delete window.__MGD;
    if (again === 0) { resolve(await playDrone(E)); return; }
    resolve({ stars, mistakes: st.mistakes, legs: st.legs });
  });
}
