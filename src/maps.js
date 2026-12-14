// 장소: 넥서스 공장 교육실 / 뉴하람 순환센터 — KayKit 소품(CC0) + 직접 만든 건물·재질
import { THREE, QUALITY } from './engine.js';
import { loadProps, prop } from './props.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stall, bakeryStall, bookStall, vitrine, cubeStack, stringLights, planter, rainFx, lightningFx, floodWater, sandbags, beacon } from './deco.js';
import { skyDome, roadMaterials, pavingMaterial, streetDetails, car, nexusTruck, skylineRing, barricade } from './street.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FONT = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

/* ---------- 텍스처 (캔버스로 그림) ---------- */
function canvasTex(w, h, draw, repeat = [1, 1], color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function speckle(g, w, h, n, a = 0.06) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; const s = Math.random() * 6 + 1; g.fillRect(Math.random() * w, Math.random() * h, s, s); } }
export function textTexture(lines, { w = 1024, h = 512, bg = '#0e1621', fg = '#e8f2ff', size = 64, align = 'center', accent = null, pad = 48, weight = 700 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const draw = (ls) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (accent) { g.fillStyle = accent; g.fillRect(0, 0, w, 10); }
    g.textBaseline = 'middle';
    const arr = Array.isArray(ls) ? ls : [ls]; const lh = size * 1.35, top = h / 2 - (arr.length - 1) * lh / 2;
    arr.forEach((l, i) => { const s = typeof l === 'string' ? { t: l } : l; g.font = `${s.weight || weight} ${s.size || size}px ${FONT}`; g.fillStyle = s.color || fg; g.textAlign = s.align || align; g.fillText(s.t, (s.align || align) === 'left' ? pad : w / 2, top + i * lh); });
  };
  draw(lines);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = ls => { draw(ls); t.needsUpdate = true; }; return t;
}
const TEX = {
  corrugated: (base = '#a9b8b0') => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); } speckle(g, w, h, 300, 0.05); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(90,60,30,.06)'; g.fillRect(Math.random() * w, h * 0.7, 30, h * 0.3); } }),
  concrete: (base = '#b5b6b4', lines = []) => canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 4000, 0.07); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 90 + 20, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } lines.forEach(L => { g.fillStyle = L.c || '#e8b923'; g.fillRect(...L.r); }); }),
  asphalt: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4b4e52'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, 0.12); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }),
  tiles: (a = '#e9eef2', b = '#dfe5ea') => canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 128, y * 128, 128, 128); } g.strokeStyle = 'rgba(80,100,120,.25)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }),
  panel: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#eef1f4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,90,110,.28)'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = 'rgba(70,90,110,.12)'; for (const [x, y] of [[24, 24], [w - 32, 24], [24, h - 32], [w - 32, h - 32]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.fillStyle = 'rgba(111,195,255,.25)'; g.fillRect(0, h * 0.62, w, 8); }),
  hazard: () => canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e8b923'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let x = -64; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, h); g.fill(); } }),
  fence: () => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#c7ced4'; g.lineWidth = 3; for (let i = -w; i < w * 2; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }),
  windows: (lit = 0.55) => canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#16263a'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 20) for (let x = 8; x < w; x += 18) { const on = Math.random() < lit; g.fillStyle = on ? `rgba(${140 + Math.random() * 60 | 0},215,255,.95)` : 'rgba(255,255,255,.06)'; g.fillRect(x, y, 10, 12); } }),
  wood: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9b7148'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(60,35,15,${Math.random() * 0.15})`; g.fillRect(0, y, w, 2); } }),
};
// 맵을 바꿀 때 그래픽 메모리 비우기 (공유 소품은 남김)
export function disposeTree(root) {
  const seen = new Set();
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.keep && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.keep || seen.has(m)) continue; seen.add(m);
      for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap']) { const t = m[k]; if (t && !t.userData.keep && !seen.has(t)) { seen.add(t); t.dispose(); } }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value?.isTexture && !u.value.userData.keep) u.value.dispose();
      m.dispose();
    }
    if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; }
  });
}
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });

class Builder {
  constructor() { this.group = new THREE.Group(); this.colliders = []; this.points = {}; this.updaters = []; this.shots = {}; this.batching = false; this.batch = []; }
  // 이 사이에 만든 움직이지 않는 도형은 재질별로 하나로 합쳐 그리기 횟수를 줄임
  batchStart() { this.batching = true; } batchEnd() { this.batching = false; }
  _mark(m) { if (this.batching && !m.material.transparent) this.batch.push(m); return m; }
  mergeBatch() {
    const groups = new Map();
    for (const m of this.batch) { if (m.parent !== this.group) continue; const k = m.material.uuid + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    for (const list of groups.values()) {
      if (list.length < 3) continue;
      const geos = list.map(m => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrix); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; });
      const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose()); if (!merged) continue;
      const mm = new THREE.Mesh(merged, list[0].material); mm.castShadow = list[0].castShadow; mm.receiveShadow = list[0].receiveShadow;
      list.forEach(m => { this.group.remove(m); m.geometry.dispose(); }); this.group.add(mm);
    }
    this.batch = [];
  }
  box(w, h, d, mat, x, y, z, { collide = false, ry = 0, cast = true, recv = true, parent } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = cast && QUALITY.shadows; m.receiveShadow = recv;
    (parent || this.group).add(m); this._mark(m);
    if (collide) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2; this.colliders.push([x - hw, x + hw, z - hd, z + hd]); }
    return m;
  }
  cyl(rt, rb, h, mat, x, y, z, seg = 16, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = QUALITY.shadows && o.cast !== false; m.receiveShadow = true;
    if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    (o.parent || this.group).add(m); this._mark(m);
    if (o.collide) this.colliders.push([x - rb, x + rb, z - rb, z + rb]);
    return m;
  }
  plane(w, h, mat, x, y, z, ry = 0, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; this.group.add(m); return m; }
  sign(lines, w, h, x, y, z, ry = 0, opts = {}) { const tex = textTexture(lines, opts); const m = this.plane(w, h, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), x, y, z, ry); m.userData.tex = tex; return m; }
  prop(name, x, z, o = {}) { const p = prop(this.group, name, x, z, o); if (p && o.collide) { const b = p.userData.box, pad = o.pad ?? 0.05; this.colliders.push([b.min.x + pad, b.max.x - pad, b.min.z + pad, b.max.z - pad]); } return p; }
  light(sky, ground, hemiI, sunColor, sunI, sunPos, target = V(0, 0, 0), span = 24) {
    const hemi = new THREE.HemisphereLight(sky, ground, hemiI); this.group.add(hemi);
    const sun = new THREE.DirectionalLight(sunColor, sunI); sun.position.copy(sunPos); sun.target.position.copy(target);
    if (QUALITY.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(QUALITY.shadowSize, QUALITY.shadowSize); const s = sun.shadow.camera; s.left = -span; s.right = span; s.top = span; s.bottom = -span; s.near = 1; s.far = 90; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
    this.group.add(sun, sun.target); this.hemi = hemi; this.sun = sun; return { hemi, sun };
  }
  column(x, z, h, mat, ry = 0) { const g = new THREE.Group(); this.box(0.08, h, 0.32, mat, 0, 0, 0, { parent: g }); this.box(0.3, h, 0.06, mat, 0, 0, 0.14, { parent: g }); this.box(0.3, h, 0.06, mat, 0, 0, -0.14, { parent: g }); g.position.set(x, 0, z); g.rotation.y = ry; this.group.add(g); return g; }
  lamp(x, y, z) {
    this.cyl(0.01, 0.01, 1.2, M(0x333333), x, y, z, 4, { cast: false });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 16, 1, true), M(0x2f5f50, { side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 })); shade.position.set(x, y - 0.1, z); this.group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2cc })); bulb.position.set(x, y - 0.2, z); this.group.add(bulb); return bulb;
  }
  finish(extra) {
    this.mergeBatch();
    // 빛은 얼굴 초상 카메라(레이어 1)에서도 보이게
    this.group.traverse(o => { if (o.isLight) o.layers.enable(1); });
    return { group: this.group, colliders: this.colliders, points: this.points, shots: this.shots, update: (dt, t) => this.updaters.forEach(u => u(dt, t)), dispose: () => disposeTree(this.group), ...extra };
  }
}

/* ================= 넥서스 공장 교육실 ================= */
export async function buildFactory() {
  await loadProps();
  const B = new Builder();
  const white = M(0xe2e6ea, { map: TEX.panel(), roughness: 0.5 });
  const steel = M(0xa7b1bb, { roughness: 0.35, metalness: 0.6 }), dark = M(0x1f2833, { roughness: 0.4, metalness: 0.3 }), accent = M(0x6fc3ff, { emissive: 0x2a7fb8, emissiveIntensity: 0.8 });
  const floor = M(0xffffff, { map: TEX.tiles(), roughness: 0.22, metalness: 0.05 }); floor.map.repeat.set(10, 7);
  B.light(0xe6eef8, 0x6f7a86, 1.0, 0xfff6ea, 1.15, V(3, 9, 6), V(3, 0, 0), 14);
  B.plane(24, 14, floor, 3, 0, 0, 0, -Math.PI / 2);
  const H = 4.2;
  const wallTex = (w) => { const m = white.clone(); m.map = white.map.clone(); m.map.repeat.set(w / 2.1, 2); m.map.needsUpdate = true; return m; };
  B.box(14, H, 0.2, wallTex(14), 0, 0, -5, { collide: true }); B.box(14, H, 0.2, wallTex(14), 0, 0, 5, { collide: true }); B.box(0.2, H, 10, wallTex(10), -7, 0, 0, { collide: true });
  B.box(0.2, H, 3.6, wallTex(3.6), 7, 0, -3.2, { collide: true }); B.box(0.2, H, 3.6, wallTex(3.6), 7, 0, 3.2, { collide: true }); B.box(0.2, 1.2, 2.8, wallTex(2.8), 7, 3.0, 0);
  B.box(6, H, 0.2, wallTex(6), 10, 0, -3, { collide: true }); B.box(6, H, 0.2, wallTex(6), 10, 0, 3, { collide: true }); B.box(0.2, H, 6, wallTex(6), 13, 0, 0, { collide: true });
  for (const [w, x, z, ry] of [[14, 0, -4.88, 0], [14, 0, 4.88, 0], [10, -6.88, 0, Math.PI / 2]]) { B.box(w, 0.12, 0.04, dark, x, 0, z, { ry, cast: false }); B.box(w, 0.04, 0.03, accent, x, 1.25, z, { ry, cast: false }); }
  B.box(24, 0.12, 14, M(0xf6f8fa, { roughness: 0.9 }), 3, H, 0, { cast: false });
  for (let x = -5; x <= 11; x += 2.6) for (const z of [-2.6, 0, 2.6]) { if (x > 6.8 && Math.abs(z) > 2) continue; B.box(1.6, 0.04, 0.9, new THREE.MeshBasicMaterial({ color: 0xf4fbff }), x, H - 0.05, z, { cast: false }); }
  // 충전 요람 (오드리)
  B.cyl(0.62, 0.72, 0.14, steel, -4.5, 0, 0, 32);
  const ring = B.cyl(0.64, 0.64, 0.03, new THREE.MeshBasicMaterial({ color: 0x6fc3ff }), -4.5, 0.14, 0, 40, { cast: false });
  B.box(1.5, 3.3, 0.3, dark, -4.5, 0, -0.95); B.box(1.1, 2.6, 0.05, accent, -4.5, 0.4, -0.79, { cast: false });
  B.updaters.push((dt, t) => ring.material.color.setHSL(0.56, 0.9, 0.55 + Math.sin(t * 2) * 0.1));
  // 비어 있는 충전 요람 줄
  for (let i = 0; i < 3; i++) { const x = -1.8 + i * 2.2; B.cyl(0.5, 0.58, 0.1, steel, x, 0, 3.9, 24); B.box(1.2, 2.8, 0.22, dark, x, 0, 4.6); B.box(0.8, 0.08, 0.05, accent, x, 2.3, 4.48, { cast: false }); B.colliders.push([x - 0.6, x + 0.6, 3.5, 4.8]); }
  B.sign([{ t: 'AD 시리즈 · 출고 완료', size: 40, color: '#6fc3ff' }], 3, 0.4, 0.4, 3.35, 4.86, Math.PI, { w: 768, h: 100, bg: '#0c141d' });
  // 원칙 패널
  const panel = B.sign([' '], 6.4, 3.2, 0, 2.3, -4.86, 0, { w: 1280, h: 640, size: 52, align: 'left', bg: '#0c141d', fg: '#dcecff', accent: '#6fc3ff' });
  B.box(6.7, 3.5, 0.06, dark, 0, 0.55, -4.92, { cast: false });
  B.points.panelLook = V(0, 2.2, -4.8);
  // 작업대·모니터·장비
  for (const x of [3.2, 5.2]) { B.box(1.8, 0.86, 0.8, steel, x, 0, -4.2, { collide: true }); B.box(0.9, 0.55, 0.05, dark, x, 0.95, -4.5); B.box(0.8, 0.45, 0.01, accent, x, 1.0, -4.47, { cast: false }); }
  B.prop('structure_tall', -5.6, -3.4, { hgt: 3.6, collide: true });
  B.prop('lights', 6.2, 2.2, { hgt: 2.4, ry: -0.6 });
  B.prop('cargo_B_stacked', 6.1, -2.4, { hgt: 1.3, collide: true }); B.prop('cargo_A_packed', 5.4, -2.9, { hgt: 0.6, ry: 0.4 });
  B.prop('containers_C', -6.1, 2.6, { s: 2, ry: Math.PI / 2, collide: true });
  // 실습 칸
  B.box(1.2, 1.0, 1.2, steel, 12, 0, -1.6, { collide: true }); B.box(1.2, 2.0, 1.2, steel, 12, 0, 1.6, { collide: true });
  B.box(1.22, 0.05, 1.22, accent, 12, 1.0, -1.6, { cast: false }); B.box(1.22, 0.05, 1.22, accent, 12, 2.0, 1.6, { cast: false });
  B.sign([{ t: '낙하 높이', size: 36 }, { t: '1 m   ·   2 m', size: 44 }], 1.6, 0.6, 12.88, 2.9, 0, -Math.PI / 2, { w: 512, h: 200, bg: '#0c141d', accent: '#ffb74d' });
  const chute = (x, y, z, s, col) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.25 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(col, { side: THREE.DoubleSide }))); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.32 * s), M(0x666666)); const a = i * Math.PI / 2; l.position.set(Math.cos(a) * 0.12 * s, -0.15 * s, Math.sin(a) * 0.12 * s); l.rotation.z = Math.cos(a) * 0.4; l.rotation.x = -Math.sin(a) * 0.4; g.add(l); } const box = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), M(0x444444)); box.position.y = -0.32 * s; g.add(box); g.position.set(x, y, z); B.group.add(g); return g; };
  B.points.chuteA = chute(12, 1.45, -1.6, 1, 0xff8a65); B.points.chuteB = chute(12, 2.5, 1.6, 1.4, 0x4fc3f7);
  B.prop('Box_B', 10.2, 2.3, { hgt: 0.4 }); B.prop('cargo_A', 7.9, -2.3, { hgt: 0.5, ry: 0.3 });
  // 출구 문
  const door = B.box(1.8, 2.6, 0.1, M(0x3a7bd5, { emissive: 0x16345a, roughness: 0.3, metalness: 0.4 }), -4.5, 0, 4.9);
  B.box(2.1, 0.1, 0.12, accent, -4.5, 2.62, 4.88, { cast: false });
  B.sign(['출구 → 배치 차량'], 1.6, 0.4, -4.5, 3.0, 4.84, Math.PI, { w: 512, h: 128, size: 48, bg: '#103a66' });
  Object.assign(B.points, { wake: V(-4.5, 0.12, 0), panelStand: V(0, 0, -2.4), bitty: V(10.6, 0, 0), bittyTalk: V(9.2, 0, 0), door: V(-4.5, 0, 4.2), doorIn: V(-4.5, 0, 6.5), vernonIn: V(-3.4, 0, 3.4), center: V(0, 0, 0) });
  return B.finish({ music: 'day', bounds: [-6.8, 12.8, -4.8, 4.8], ceiling: 4.1, background: new THREE.Color(0xc4ccd4), panel, door, portraitBg: new THREE.Color(0xc9d1d9), envIntensity: 0.55, exposure: 0.8 });
}

/* ================= 뉴하람 순환센터 ================= */
export async function buildRecycleCenter(opts = {}) {
  await loadProps();
  const B = new Builder();
  const mode = opts.mode || 'day';
  const floorLines = [{ r: [470, 600, 10, 424] }, { r: [544, 600, 10, 424] }, { r: [150, 120, 724, 10] }, { r: [150, 310, 724, 10] }];
  const concrete = M(0xd6d6d2, { map: TEX.concrete('#b7b8b5', floorLines), roughness: 0.85 });
  const RD = roadMaterials({ lanes: false, lengthM: 16, widthM: 16, ppm: 48 }); RD.map.repeat.set(120 / 16, 90 / 16); RD.bump.repeat.copy(RD.map.repeat);
  const asphalt = M(0xe4e0da, { map: RD.map, bumpMap: RD.bump, bumpScale: 1.2, roughness: 0.92 });
  const wallM = M(0xffffff, { map: TEX.corrugated('#a8b9b1'), roughness: 0.7, metalness: 0.15 });
  const wainscot = M(0x46574f, { roughness: 0.8 });
  const steel = M(0x5a6a75, { roughness: 0.4, metalness: 0.6 });
  const wood = M(0xffffff, { map: TEX.wood() }), metal = M(0x8e979f, { roughness: 0.4, metalness: 0.6 }), rust = M(0x8a5a3c, { roughness: 0.95 });
  const hazard = M(0xffffff, { map: TEX.hazard() }); hazard.map.repeat.set(1, 6);
  const L = B.light(0xcfdfee, 0x6e6254, 1.1, 0xffeccf, 1.9, V(-8, 24, 12), V(0, 0, 2), 26);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.45); fill.position.set(10, 12, -8); B.group.add(fill);

  // 바닥
  B.plane(120, 90, asphalt, 0, -0.01, 20, 0, -Math.PI / 2);
  B.plane(34, 24, concrete, 0, 0.005, -2, 0, -Math.PI / 2);
  for (let x = 6; x <= 18; x += 3) B.box(0.1, 0.01, 4, M(0xf2f2f2, { roughness: 0.9 }), x, 0, 17.5, { cast: false });
  B.box(120, 0.05, 6, M(0x5f8f4e, { roughness: 1 }), 0, 0, 27, { cast: false });

  // 건물
  B.batchStart();
  const H = 6.5;
  const wallPiece = (w, x, z, ry = 0) => { const m = wallM.clone(); m.map = wallM.map.clone(); m.map.repeat.set(w / 3.2, 1.6); m.map.needsUpdate = true; B.box(w, H, 0.25, m, x, 0, z, { collide: true, ry }); B.box(w, 1.1, 0.3, wainscot, x, 0, z, { ry, cast: false }); };
  wallPiece(34, 0, -14); wallPiece(24, -17, -2, Math.PI / 2); wallPiece(24, 17, -2, Math.PI / 2);
  wallPiece(12, -11, 10); wallPiece(12, 11, 10);
  B.box(10, 1.6, 0.3, wallM, 0, H - 1.6, 10);
  const roll = B.cyl(0.35, 0.35, 10, M(0x6b7780, { metalness: 0.5, roughness: 0.4 }), 0, 0, 0, 20, { rz: Math.PI / 2 }); roll.position.set(0, H - 1.85, 10.3);
  for (const x of [-5, 5]) B.box(0.4, H - 1.6, 0.4, hazard, x, 0, 10.05);
  for (let x = -12; x <= 12; x += 6) B.column(x, -13.7, H, steel);
  for (let z = -10; z <= 6; z += 4) { B.column(-16.7, z, H, steel, Math.PI / 2); B.column(16.7, z, H, steel, Math.PI / 2); }
  for (let z = -12; z <= 8; z += 4) {
    B.box(34, 0.22, 0.18, steel, 0, H, z, { cast: false });
    for (let x = -15; x <= 15; x += 2.5) { const d = B.box(0.06, 1.3, 0.06, steel, x, H - 0.05, z, { cast: false }); d.rotation.z = (Math.round(x / 2.5) % 2 ? 0.6 : -0.6); }
    B.box(34, 0.12, 0.12, steel, 0, H + 1.2, z, { cast: false });
  }
  B.batchEnd();
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.28, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 24.4), roofMat); r.position.set(s * 8.6, H + 0.75, -2); r.rotation.set(-Math.PI / 2, 0, 0); r.rotateY(s * 0.09); B.group.add(r); }
  const bulbs = []; for (let x = -12; x <= 12; x += 6) for (let z = -10; z <= 6; z += 8) bulbs.push(B.lamp(x, H - 0.4, z));
  const pipe1 = B.cyl(0.08, 0.08, 34, M(0xc0392b, { roughness: 0.5 }), 0, 0, 0, 10, { rz: Math.PI / 2 }); pipe1.position.set(0, 4.6, -13.75);
  const pipe2 = B.cyl(0.06, 0.06, 24, M(0x7f8c8d, { metalness: 0.5 }), 0, 0, 0, 10, { rx: Math.PI / 2 }); pipe2.position.set(16.75, 5.0, -2);
  for (const [x, z] of [[-16.7, 8], [16.7, -12], [-3, -13.7]]) B.cyl(0.1, 0.1, 0.5, M(0xd32f2f, { roughness: 0.4 }), x, 1.0, z, 12);
  B.sign([{ t: '안전모 착용', size: 52 }, { t: '지게차 통행 주의', size: 40, weight: 500 }], 1.3, 0.75, -16.82, 2.6, 7.2, Math.PI / 2, { w: 512, h: 300, bg: '#f4f4f4', fg: '#1a5e3a', accent: '#1a5e3a' });
  B.sign([{ t: '뉴하람 순환센터', size: 92 }, { t: '버리는 곳이 아니라, 다시 쓰는 곳', size: 46, weight: 500, color: '#cfeede' }], 7.2, 1.5, 0, H + 0.05, 10.2, 0, { w: 1440, h: 300, bg: '#1f5a48' });

  // 바깥
  const fenceMat = new THREE.MeshStandardMaterial({ map: TEX.fence(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  const fenceSeg = (len, x, z, ry) => { const m = fenceMat.clone(); m.map = fenceMat.map.clone(); m.map.repeat.set(len / 1.2, 1.5); m.map.needsUpdate = true; B.plane(len, 1.8, m, x, 0.9, z, ry); };
  fenceSeg(40, 0, 22, 0); fenceSeg(12, -20, 16, Math.PI / 2); fenceSeg(12, 20, 16, Math.PI / 2);
  for (let x = -20; x <= 20; x += 2.5) B.cyl(0.04, 0.04, 1.9, steel, x, 0, 22, 6);
  B.colliders.push([-21, 21, 21.9, 22.1], [-20.1, -19.9, 10, 22], [19.9, 20.1, 10, 22]);
  // 울타리 너머 이웃 건물들과 먼 도시 (갈 수 없지만 보이는 배경)
  for (const sx of [-1, 1]) {
    [['building_G', 26, -6], ['building_C', 26, 3], ['building_E', 27, 13], ['building_H', 35, -2], ['building_B', 35, 9]].forEach(([n, x, z], i) => B.prop(n, sx * x, z, { s: 4.2, ry: sx > 0 ? -Math.PI / 2 : Math.PI / 2, cast: false }));
    B.prop('watertower', sx * 31, 22, { s: 4, cast: false });
    for (let z = -12; z <= 20; z += 8) B.prop('bush', sx * 21.6, z, { s: 3, cast: false });
  }
  B.group.add(skylineRing(mode === 'night' ? 'night' : mode === 'heat' ? 'heat' : 'day', { radius: 105, z: 6 }));
  nexusTruck(B, -9, 15.5, { ry: -Math.PI / 2 });
  const truckScreen = B.sign([{ t: '수거 경로 안내', size: 40 }, { t: '▶ 3구역 → 순환센터', size: 34, weight: 500 }], 1.0, 0.45, -5.77, 1.65, 15.5, Math.PI / 2, { w: 512, h: 220, bg: '#0d2236', accent: '#4fc3f7' });
  B.box(0.06, 0.6, 1.15, M(0x1b2530), -6.02, 1.35, 15.5);
  for (const x of [-14, 14]) B.prop('dumpster', x, 12.2, { s: 3.4, collide: true });
  B.prop('trash_A', -12, 12.4, { s: 4 }); B.prop('trash_B', 12.2, 12.5, { s: 4 });
  for (const x of [-7, 7]) B.prop('streetlight', x, 20.8, { s: 5.5, ry: Math.PI });
  B.prop('bench', 4, 20.6, { s: 4, ry: Math.PI }); B.prop('firehydrant', 9.5, 20.6, { s: 4 });
  for (const x of [-17, -12, 12, 17]) B.prop('bush', x, 21, { s: 3 });
  car(B, 'NormalCar1', 7.5, 17.5, { color: 0x3f6f9a }); car(B, 'SUV', 13.5, 17.5, { ry: Math.PI, color: 0xe2e2dc });
  for (let i = 0; i < 4; i++) B.prop('solarpanel', -17.5 + i * 2.1, 19.6, { s: 2.3, ry: Math.PI });
  const blds = ['building_A', 'building_B', 'building_E', 'building_F', 'building_C', 'building_D', 'building_G', 'building_H'];
  for (let i = 0; i < 12; i++) B.prop(blds[i % blds.length], -44 + i * 8, 36 + (i % 3) * 3, { s: 4.2, ry: Math.PI + (i % 2) * Math.PI / 2 });
  B.prop('watertower', -24, 33, { s: 7 }); B.prop('trafficlight_A', 2, 25.2, { s: 5, ry: Math.PI });
  for (const [x, z] of [[-60, -40], [-48, -62], [55, -55]]) B.prop('windturbine_tall', x, z, { s: 6, ry: 0.4 });
  // 타워 지역 (북쪽 멀리)
  const towers = [];
  for (let i = 0; i < 16; i++) {
    const w = 8 + (i * 7) % 7, hgt = 40 + (i * 37) % 70, x = -80 + i * 11 + (i % 3) * 3, z = -70 - (i * 13) % 40;
    const t = TEX.windows([0.5, 0.7, 0.4][i % 3]); t.repeat.set(w / 8, hgt / 16);
    const m = new THREE.MeshStandardMaterial({ color: 0x9fb6cc, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.5 });
    const tw = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, w), m); tw.position.set(x, hgt / 2, z); B.group.add(tw); towers.push(m);
    if (i % 4 === 0) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12), new THREE.MeshBasicMaterial({ color: 0x9fe3ff })); sp.position.set(x, hgt + 6, z); B.group.add(sp); }
  }

  // 1) 분류장
  const scrap = [['Barrel_A', 0.9], ['Barrel_C', 0.9], ['Can_A', 0.5], ['Can_B', 0.5], ['cargo_B', 0.6], ['Box_C', 0.5], ['cargo_A', 0.55], ['Barrel_B', 0.85]];
  for (let i = 0; i < 14; i++) { const [n, h] = scrap[i % scrap.length]; B.prop(n, -12.6 + (i % 5) * 0.85 + Math.random() * 0.2, 4.6 + (i / 5 | 0) * 1.0 + Math.random() * 0.2, { hgt: h * (0.8 + Math.random() * 0.3), ry: Math.random() * 6, tint: i % 3 === 0 ? 0xb08060 : null }); }
  for (let i = 0; i < 10; i++) { const m = B.box(0.12 + Math.random() * 0.2, 0.06, 1 + Math.random() * 1.2, i % 2 ? rust : metal, -12.4 + Math.random() * 3.6, 0.5 + Math.random() * 0.5, 4.8 + Math.random() * 2.4, { ry: Math.random() * 3 }); m.rotation.x = Math.random() - 0.5; }
  B.colliders.push([-13.4, -8.9, 4.2, 7.9]);
  const hexPart = B.cyl(0.22, 0.22, 0.4, M(0xc0c8d0, { metalness: 0.8, roughness: 0.25, emissive: 0x1b2d3c }), -8.3, 0.0, 5.8, 6);
  B.points.hexPart = hexPart.position.clone();
  const flatBox = B.box(0.9, 0.02, 0.7, M(0xc9a66b), -8.4, 0.0, 4.4); B.points.flatBox = flatBox.position.clone();
  [['containers_D', '금속'], ['containers_B', '플라스틱'], ['containers_A', '유리'], ['containers_C', '종이']].forEach(([n, lab], i) => { const x = -16, z = 4.6 + i * 1.3; B.prop(n, x, z, { s: 2.4, ry: Math.PI / 2, collide: true }); B.sign([lab], 0.7, 0.22, x + 0.62, 0.75, z, Math.PI / 2, { w: 256, h: 80, size: 44, bg: '#f4f4f4', fg: '#222' }); });
  B.sign(['분류장'], 2.2, 0.55, -11, 3.8, 9.82, Math.PI, { w: 512, h: 128, size: 60, bg: '#2f6b57' });

  // 2) 폐가전 코너
  const rack = (x, z, w) => { const g = new THREE.Group(); for (const dx of [-w / 2, w / 2]) for (const dz of [-0.3, 0.3]) B.box(0.06, 2.4, 0.06, M(0xd9822b, { metalness: 0.3 }), dx, 0, dz, { parent: g }); for (const y of [0.15, 1.05, 1.95]) B.box(w, 0.05, 0.7, M(0x4a5a66, { metalness: 0.4 }), 0, y, 0, { parent: g }); g.position.set(x, 0, z); B.group.add(g); };
  for (let i = 0; i < 3; i++) {
    const z = -12.9 + i * 2.4; rack(-14.8, z, 3.6); B.colliders.push([-16.7, -12.9, z - 0.4, z + 0.4]);
    B.prop(['oven', 'stove_single', 'stove_multi'][i], -15.8, z, { hgt: 0.75, y: 0.2 }); B.prop(['jar_A_large', 'jar_B_medium', 'jar_A_large'][i], -14.4, z, { hgt: 0.45, y: 1.1 });
    B.prop(['stove_single', 'oven', 'kitchencabinet'][i], -13.7, z, { hgt: 0.7, y: 1.1 }); B.prop('Box_B', -15.4, z, { hgt: 0.4, y: 2.0 });
  }
  B.prop('fridge_A', -12.6, -6.2, { hgt: 1.8, ry: Math.PI / 2, collide: true }); B.prop('fridge_B', -14.0, -6.0, { hgt: 1.75, ry: Math.PI / 2 + 0.2, collide: true });
  B.box(1.6, 0.08, 0.9, wood, -11.4, 0.74, -10.5); for (const [dx, dz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) B.box(0.06, 0.74, 0.06, steel, -11.4 + dx, 0, -10.5 + dz); B.colliders.push([-12.2, -10.6, -10.95, -10.05]);
  const radio = new THREE.Group(); B.group.add(radio);
  const grille = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#555'; for (let y = 6; y < h; y += 10) for (let x = 6; x < w; x += 10) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
  B.box(0.44, 0.26, 0.15, M(0x8b2f2a, { roughness: 0.45 }), 0, 0, 0, { parent: radio });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.18), M(0xffffff, { map: grille })); gr.position.set(-0.08, 0.13, 0.077); radio.add(gr);
  B.box(0.14, 0.05, 0.01, M(0xe8d9b0, { emissive: 0x222211 }), 0.11, 0.17, 0.076, { parent: radio });
  for (const dx of [0.07, 0.15]) B.cyl(0.025, 0.025, 0.02, M(0xcccccc, { metalness: 0.7 }), dx, 0.06, 0.08, 12, { parent: radio, rx: Math.PI / 2 });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 16, Math.PI), M(0x777777, { metalness: 0.7 })); handle.position.y = 0.26; radio.add(handle);
  radio.position.set(-11.4, 0.82, -10.5); B.points.radio = radio.position.clone();
  B.prop('book_set', -10.9, -10.3, { hgt: 0.2, y: 0.82, ry: 0.4 });
  for (const y of [0.6, 1.2, 1.8]) B.box(2.0, 0.06, 0.5, wood, -8.6, y, -13.4);
  for (const dx of [-0.95, 0.95]) B.box(0.06, 1.86, 0.5, wood, -8.6 + dx, 0, -13.4); B.colliders.push([-9.7, -7.5, -13.7, -13.1]);
  B.prop('Can_A', -9.2, -13.4, { hgt: 0.3, y: 0.66 }); B.prop('cargo_A', -8.1, -13.4, { hgt: 0.35, y: 1.26 });
  B.sign(['수리 대기'], 1.4, 0.35, -8.6, 2.1, -13.13, 0, { w: 512, h: 128, size: 64, bg: '#e3b23c', fg: '#2a2a2a' });
  B.points.repairShelf = V(-8.6, 1.25, -13.2);
  B.prop('dumpster', -12.9, -8.6, { s: 2.0, ry: Math.PI / 2, collide: true }); B.points.trashBin = V(-12.9, 0, -8.6);
  B.sign(['폐기'], 0.7, 0.28, -12.9, 0.95, -8.0, 0, { w: 256, h: 96, size: 56, bg: '#b84a3a' });
  B.prop('Box_C', -9.8, -7.2, { hgt: 0.75, collide: true });
  B.sign([{ t: '원산지: 칠레', size: 54 }, { t: '구리선 재활용분', size: 36, weight: 500 }], 0.8, 0.4, -9.8, 0.42, -6.84, 0, { w: 512, h: 256, bg: '#f1e7d0', fg: '#3b2f22' });
  B.points.label = V(-9.8, 0.45, -6.6);
  B.sign(['폐가전 코너'], 2.6, 0.55, -13, 3.8, -13.83, 0, { w: 512, h: 128, size: 60, bg: '#2f6b57' });

  // 3) 폐도서 코너
  // 키 큰 책장 3개 (서쪽 벽) — 칸마다 책 묶음
  const bookcase = (z) => { const g = new THREE.Group(); const wd = M(0x8a5a36, { roughness: 0.7 });
    for (const dz of [-0.95, 0.95]) B.box(0.45, 2.3, 0.06, wd, 0, 0, dz, { parent: g });
    for (const y of [0, 0.55, 1.1, 1.65, 2.25]) B.box(0.45, 0.05, 1.96, wd, 0, y, 0, { parent: g });
    B.box(0.04, 2.3, 1.96, M(0x5e3d24), -0.21, 0, 0, { parent: g });
    g.position.set(-16.5, 0, z); B.group.add(g);
    for (const y of [0.05, 0.6, 1.15, 1.7]) for (let k = 0; k < 3; k++) if ((k + y * 10 | 0) % 4 !== 3) B.prop(k % 2 ? 'book_set' : 'book_single', -16.5, z - 0.6 + k * 0.6, { hgt: 0.42, y, ry: Math.PI / 2 + (k === 2 ? 0.15 : 0) });
    B.colliders.push([-16.75, -16.25, z - 1, z + 1]); };
  for (let i = 0; i < 3; i++) bookcase(-3.0 + i * 2.1);
  B.prop('Pallet_Small', -12.7, -1.3, { s: 0.6 }); for (let k = 0; k < 4; k++) B.prop('book_set', -13.1 + (k % 2) * 0.7, -1.5 + (k >> 1) * 0.5, { hgt: 0.25, y: 0.15 + (k % 3) * 0.12, ry: k });
  B.colliders.push([-13.4, -12.0, -2.0, -0.6]);
  B.prop('table_medium', -12.2, 2.8, { hgt: 0.75, collide: true }); B.prop('chair_A', -12.2, 3.6, { hgt: 0.9, ry: Math.PI }); B.prop('lamp_standing', -13.9, 3.2, { hgt: 1.7 });
  B.sign(['폐도서 코너'], 2.6, 0.55, -16.82, 3.8, -1, Math.PI / 2, { w: 512, h: 128, size: 60, bg: '#2f6b57' });
  B.points.books = V(-12.6, 0, 0.2); B.points.bookRobot = V(-14.8, 0, 0.6); B.points.bittyScreen = V(-15.8, 1.6, 2.4);
  B.box(0.08, 1.0, 1.6, M(0x111111), -16.84, 1.2, 2.6);
  const bittyPanel = B.sign([{ t: '영상 통화', size: 40 }, { t: 'B-3 (비티)', size: 56 }], 1.4, 0.8, -16.79, 1.7, 2.6, Math.PI / 2, { w: 640, h: 360, bg: '#0d2236', accent: '#ffb74d' });

  // 4) 컨베이어
  const beltTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#2b2f33'; g.fillRect(0, 0, w, h); g.fillStyle = '#3d444b'; g.fillRect(0, 0, w, 6); }, [1, 8]);
  const belt = M(0xffffff, { map: beltTex, roughness: 0.7 });
  const conv = B.box(1.4, 0.06, 12, belt, 0, 0.86, -7, { cast: false }); conv.rotation.y = Math.PI / 2;
  for (const dz of [-0.78, 0.78]) B.box(12.2, 0.18, 0.08, M(0xe3b23c, { metalness: 0.3 }), 0, 0.84, -7 + dz);
  for (let x = -5.8; x <= 5.8; x += 1.45) for (const dz of [-0.65, 0.65]) B.box(0.1, 0.84, 0.1, steel, x, 0, -7 + dz);
  B.box(12.2, 0.14, 1.4, steel, 0, 0.7, -7);
  B.box(1.2, 1.3, 1.0, M(0x2f6b57), -6.6, 0, -7); B.box(1.22, 0.18, 1.02, hazard, -6.6, 1.1, -7); B.cyl(0.25, 0.25, 0.4, metal, -6.6, 1.3, -7, 16);
  B.colliders.push([-7.3, 6.2, -7.8, -6.2]);
  B.updaters.push(dt => { beltTex.offset.y -= dt * 0.6; });
  B.prop('containers_B', 7.4, -6.1, { s: 2.6, ry: Math.PI / 2, collide: true }); B.prop('containers_D', 7.4, -7.9, { s: 2.6, ry: Math.PI / 2, collide: true });
  B.sign(['컨베이어 1번 라인'], 3.2, 0.55, 0, 3.6, -13.83, 0, { w: 768, h: 128, size: 60, bg: '#2f6b57' });
  const parts = []; for (let i = 0; i < 6; i++) parts.push(B.cyl(0.18, i % 2 ? 0.01 : 0.18, 0.35, M(0xb7c4cf, { metalness: 0.6, roughness: 0.3 }), -5 + i * 1.8, 0.89, -7, i % 2 ? 4 : 6));
  B.updaters.push(dt => parts.forEach(s => { s.position.x += dt * 0.6; if (s.position.x > 6) s.position.x = -6; }));
  B.box(1.0, 1.1, 0.6, M(0x37474f), 3.2, 0, -8.4); B.box(0.7, 0.4, 0.04, M(0x80deea, { emissive: 0x2a6f78 }), 3.2, 0.95, -8.09, { cast: false });
  B.points.conveyor = V(0, 0, -5.4); B.points.vernonConv = V(3.2, 0, -4.6);

  // 5) 상하차장
  const shutter = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#7d8a94'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 3); } }, [3, 3]);
  B.box(0.15, 4.2, 5.2, M(0xffffff, { map: shutter, metalness: 0.4, roughness: 0.5 }), 16.8, 0, 5.2);
  B.box(0.2, 0.25, 5.6, hazard, 16.75, 4.2, 5.2);
  B.prop('Pallet_Small_Decorated_B', 14.0, 3.2, { s: 0.6, collide: true }); B.prop('Pallet_Small_Decorated_A', 15.5, 3.2, { s: 0.6, collide: true });
  B.prop('cargo_A_stacked', 14.2, 4.8, { hgt: 1.2, collide: true }); B.prop('cargo_B_stacked', 15.5, 4.9, { hgt: 1.2, ry: 0.3, collide: true });
  B.prop('spacetruck_trailer', 13.8, 7.8, { s: 3.2, ry: Math.PI / 2, collide: true });
  B.sign(['상하차장'], 2.2, 0.55, 12.5, 3.8, 9.82, Math.PI, { w: 512, h: 128, size: 60, bg: '#2f6b57' });
  B.points.dock = V(11.4, 0, 6.2);

  // 6) 창고
  for (let r = 0; r < 3; r++) {
    const x = 10 + r * 2.4, g = new THREE.Group();
    for (const dz of [-2.5, -0.8, 0.8, 2.5]) for (const dx of [-0.35, 0.35]) B.box(0.08, 3.0, 0.08, M(0x2f62a8, { metalness: 0.3 }), dx, 0, dz, { parent: g });
    for (const y of [0.1, 1.15, 2.2]) for (const dx of [-0.38, 0.38]) B.box(0.06, 0.12, 5.1, M(0xe07b28, { metalness: 0.3 }), dx, y, 0, { parent: g });
    g.position.set(x, 0, -10.5); B.group.add(g); B.colliders.push([x - 0.45, x + 0.45, -13.1, -7.9]);
    for (let k = 0; k < 9; k++) B.prop(['cargo_A', 'Box_A', 'cargo_B_packed', 'Box_B'][(k + r) % 4], x, -12.4 + (k / 3 | 0) * 1.75, { hgt: 0.5 + ((k + r) % 3) * 0.1, y: 0.22 + (k % 3) * 1.05, ry: (k * 0.7) % 1 });
  }
  B.sign(['창고'], 1.6, 0.55, 12.4, 3.8, -13.83, 0, { w: 384, h: 128, size: 60, bg: '#2f6b57' });
  B.points.warehouse = V(11.2, 0, -6.6);

  // 7) 휴게실
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
  B.box(7, 2.6, 0.06, glass, 13.5, 0, -3.2, { collide: true, cast: false }); B.box(0.06, 2.6, 2.6, glass, 10, 0, -1.9, { collide: true, cast: false });
  B.box(7, 0.08, 0.1, steel, 13.5, 2.6, -3.2); B.box(0.1, 0.08, 2.6, steel, 10, 2.6, -1.9); B.box(0.08, 2.6, 0.08, steel, 10, 0, -3.2);
  B.prop('rug_rectangle_A', 13.6, 0.2, { s: 0.9, cast: false });
  B.prop('couch_pillows', 15.6, 1.0, { hgt: 0.85, ry: -Math.PI / 2, collide: true }); B.prop('armchair', 13.4, 2.1, { hgt: 0.85, ry: Math.PI, collide: true });
  B.prop('table_low', 13.9, 0.2, { hgt: 0.4, collide: true }); B.prop('cactus_medium_A', 16.2, -2.6, { hgt: 0.7 });
  B.prop('kitchencounter_straight_A', 12.0, -2.7, { hgt: 0.9, collide: true }); B.prop('papertowel', 12.0, -2.7, { hgt: 0.3, y: 0.9 });
  B.prop('fridge_B', 13.2, -2.7, { hgt: 1.7, collide: true });
  const vend = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#c62828'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3f2fd'; g.fillRect(20, 20, 160, 360); for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#ff7043', '#29b6f6', '#66bb6a', '#ffca28'][(x + y) % 4]; g.fillRect(30 + x * 38, 34 + y * 58, 24, 40); } g.fillStyle = '#212121'; g.fillRect(196, 60, 44, 120); g.fillRect(40, 410, 140, 50); });
  const vm = B.box(0.9, 1.9, 0.75, M(0xb71c1c), 11, 0, -2.6, { collide: true });
  const vf = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.86), M(0xffffff, { map: vend, emissive: 0xffffff, emissiveMap: vend, emissiveIntensity: 0.3 })); vf.position.set(11, 0.95, -2.22); B.group.add(vf);
  B.prop('pictureframe_large_A', 16.75, 1.9, { hgt: 0.9, ry: -Math.PI / 2, y: 1.3 });
  const tv = B.sign([{ t: '세계 소식', size: 46 }, { t: '남반구는 지금 한여름', size: 38, weight: 500 }], 2.0, 1.15, 16.78, 2.0, -0.6, -Math.PI / 2, { w: 768, h: 440, bg: '#1b2b44', accent: '#ef5350' });
  B.box(0.06, 1.25, 2.12, M(0x111111), 16.82, 1.38, -0.6);
  B.sign(['휴게실'], 1.8, 0.45, 13.5, 2.95, -3.15, 0, { w: 384, h: 96, size: 52, bg: '#2f6b57' });
  B.points.lounge = V(12.6, 0, 0.6); B.points.tv = V(15.6, 0, -0.6);

  // 8) 옛 여행 광고판
  B.sign([{ t: '대륙을 넘는 기차 여행!', size: 60 }, { t: '유럽과 아시아의 경계를 지나 —', size: 40, weight: 500 }, { t: '뉴하람 여행사 구간 특가 (2041)', size: 30, weight: 400, color: '#ffe0b2' }], 3.0, 1.6, 4.2, 2.2, -13.82, 0, { w: 1024, h: 560, bg: '#6a3d8f', fg: '#fff' });
  B.box(3.15, 1.75, 0.06, M(0x3e2a52), 4.2, 1.38, -13.86);
  B.prop('Pallet_Large', 6.6, -12.6, { s: 0.55 }); B.prop('Barrel_A', 6.2, -12.7, { hgt: 0.9, y: 0.25 }); B.prop('Barrel_B', 7.1, -12.5, { hgt: 0.9, y: 0.25 });
  B.colliders.push([5.4, 7.8, -13.8, -11.4]);
  B.points.poster = V(4.2, 0, -12.6);

  // 전자석 크레인 (분류장 바깥 쪽, 정문 서쪽 마당)
  const crane = new THREE.Group(); B.group.add(crane);
  const yel = M(0xe3b23c, { metalness: 0.3, roughness: 0.5 });
  B.box(0.5, 5.2, 0.5, yel, 0, 0, 0, { parent: crane }); B.box(4.2, 0.4, 0.4, yel, 1.9, 5.0, 0, { parent: crane }); B.box(1.2, 1.0, 1.2, M(0x37474f), 0, 0, 0, { parent: crane });
  B.cyl(0.02, 0.02, 2.2, M(0x222222), 3.6, 2.8, 0, 4, { parent: crane, cast: false });
  const magnet = B.cyl(0.7, 0.7, 0.3, M(0x4a4f55, { metalness: 0.7, roughness: 0.35 }), 3.6, 2.5, 0, 24, { parent: crane });
  crane.position.set(-15.2, 0, 15); crane.rotation.y = -0.6; B.colliders.push([-15.8, -14.6, 14.4, 15.6]);
  for (let i = 0; i < 5; i++) B.prop(i % 2 ? 'Can_B' : 'cargo_B', -13.4 + Math.random() * 1.2, 16.6 + Math.random(), { hgt: 0.4, ry: i, tint: 0x9a7a5a });
  B.points.crane = V(-13.6, 0, 13.4);
  // 전력 회사 홍보판 (원그래프) — 동쪽 바깥 벽
  const pie = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#0d2236'; g.fillRect(0, 0, w, h); g.fillStyle = '#4fc3f7'; g.fillRect(0, 0, w, 8); g.font = `700 30px ${FONT}`; g.fillStyle = '#e8f2ff'; g.fillText('여름철 가정 전력 사용', 24, 50);
    const d = [[35, '#ff8a65', '냉방'], [30, '#4fc3f7', '가전'], [20, '#ffd54f', '기타'], [15, '#81c784', '조명']]; let a = -Math.PI / 2;
    d.forEach(([v, c, n], i) => { const b = a + v / 100 * Math.PI * 2; g.fillStyle = c; g.beginPath(); g.moveTo(140, 190); g.arc(140, 190, 105, a, b); g.closePath(); g.fill(); a = b; g.fillRect(300, 110 + i * 42, 22, 22); g.fillStyle = '#e8f2ff'; g.font = `500 26px ${FONT}`; g.fillText(n, 334, 130 + i * 42); }); g.font = `400 18px ${FONT}`; g.fillStyle = '#9fb3c8'; g.fillText('헬리오스 에너지 공사', 300, 300); }, [1, 1]);
  B.plane(2.4, 1.5, new THREE.MeshBasicMaterial({ map: pie, toneMapped: false }), 17.2, 2.2, 13.2, -Math.PI / 2);
  B.box(0.08, 1.6, 2.5, M(0x1b2530), 17.18, 1.42, 13.2); B.points.powerBoard = V(16.0, 0, 13.2);
  // 에너지 절약 캠페인 띠그래프 현수막 — 정문 오른쪽 벽
  B.sign([{ t: '전기 아끼기, 우리 반은 몇 %?', size: 40 }, { t: '■ 불 끄기 40%  ■ 플러그 뽑기 25%  ■ 냉방 26도 20%  ■ 기타 15%', size: 26, weight: 500 }], 3.4, 1.0, 6.6, 3.2, 10.18, 0, { w: 1024, h: 300, bg: '#f4f1e8', fg: '#1f3b2e', accent: '#81c784' });
  B.points.banner = V(6.6, 0, 11.6);
  // 냉각실 문 (창고 뒤 벽)
  B.box(1.4, 2.4, 0.1, M(0x90caf9, { metalness: 0.4, roughness: 0.3 }), 15.0, 0, -13.84);
  B.sign(['냉각실'], 1.0, 0.3, 15.0, 2.6, -13.82, 0, { w: 256, h: 80, size: 48, bg: '#1565c0' });
  B.points.coldDoor = V(15.0, 0, -12.8);

  // 하늘 (모드별)
  const sky = skyDome(mode === 'heat' ? 'heat' : mode === 'night' ? 'night' : 'day', { sunDir: V(-0.35, 0.55, 0.45) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  const fogObj = new THREE.Fog(0xa9c1d3, 45, 150);
  // 저녁 노을
  B.bgColor = new THREE.Color(0xa9c1d3);
  const setEvening = () => {
    L.sun.color.set(0xffa25a); L.sun.intensity = 1.7; L.sun.position.set(-20, 7, 12);
    L.hemi.color.set(0xffc9a3); L.hemi.groundColor.set(0x5a4250); L.hemi.intensity = 1.1; fill.color.set(0x8f8cc9); fill.intensity = 0.5;
    B.bgColor.set(0xd89a74); fogObj.color.set(0xd89a74); sky.userData.set('evening'); sky.material.uniforms.sunDir.value.set(-0.8, 0.12, 0.45).normalize(); bulbs.forEach(b => b.material.color.set(0xffe0a0)); towers.forEach(m => m.emissiveIntensity = 1.0);
  };
  // 모드: 폭염 낮 / 정전의 밤
  const extra = {};
  if (mode === 'heat') {
    L.sun.color.set(0xffe0b0); L.sun.intensity = 2.2; L.sun.position.set(-4, 30, 8); L.hemi.color.set(0xf0dcc0); L.hemi.groundColor.set(0x7a5e44); L.hemi.intensity = 1.0;
    B.bgColor.set(0xd9c7a8); fogObj.color.set(0xd9c7a8); fogObj.near = 30; fogObj.far = 120; extra.exposure = 0.8;
  }
  if (mode === 'night') {
    L.sun.color.set(0x8fa8d8); L.sun.intensity = 0.35; L.sun.position.set(10, 20, -10); L.hemi.color.set(0x3a4a6a); L.hemi.groundColor.set(0x111418); L.hemi.intensity = 0.45; fill.intensity = 0.1;
    B.bgColor.set(0x141f33); fogObj.color.set(0x141f33); fogObj.near = 40; fogObj.far = 160; extra.exposure = 0.95;
    towers.forEach(m => { m.emissiveIntensity = 1.6; m.color.set(0x445566); });
    bulbs.forEach(b => b.material.color.set(0xffe6a8));
    for (const [x, z] of [[0, 3], [-8, -4], [8, -4]]) { const pl = new THREE.PointLight(0xffd9a0, 18, 16, 1.6); pl.position.set(x, 5.4, z); B.group.add(pl); }
    for (const x of [-7, 7]) { const pl = new THREE.PointLight(0xfff0c8, 10, 12, 1.6); pl.position.set(x, 5.2, 20.6); B.group.add(pl); const glow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); glow.position.set(x + 0.9, 5.3, 20.8); B.group.add(glow); }
  }
  Object.assign(B.points, { spawn: V(0, 0, 18), gate: V(0, 0, 12.4), tonyStart: V(-1.4, 0, 8.4), junior: V(1.2, 0, 8.6), scrap: V(-8.2, 0, 6.6), radioStand: V(-11.4, 0, -9.4), exitGate: V(0, 0, 13.8), sunsetSpot: V(0, 0, 13.2) });
  return B.finish({ music: mode === 'night' ? 'memory' : 'day', bounds: [-19.8, 19.8, -13.8, 21.8], background: B.bgColor, fog: fogObj, setEvening, radio, tv, truckScreen, bittyPanel, magnet, portraitBg: new THREE.Color(0x2a3a33), envIntensity: mode === 'night' ? 0.25 : 0.45, exposure: extra.exposure || 0.8 });
}

/* ================= 옛 주거구역 거리 (폭염 · 정전) ================= */
export async function buildOldTown(opts = {}) {
  await loadProps();
  const B = new Builder();
  const RL = 170; const RD = roadMaterials(); RD.map.repeat.set(RL / 16, 1); RD.bump.repeat.copy(RD.map.repeat);
  const asphalt = M(0xd8d2c8, { map: RD.map, bumpMap: RD.bump, bumpScale: 1.2, roughness: 0.92 });
  const PV = pavingMaterial(); const walkN = M(0xffffff, { map: PV.map, bumpMap: PV.bump, bumpScale: 1.5, roughness: 0.88 }); walkN.map.repeat.set(RL / 4, 1); walkN.bumpMap.repeat.copy(walkN.map.repeat);
  const walkS = walkN.clone(); walkS.map = PV.map.clone(); walkS.map.repeat.set(RL / 4, -1); walkS.bumpMap = PV.bump.clone(); walkS.bumpMap.repeat.set(RL / 4, -1); walkS.map.needsUpdate = walkS.bumpMap.needsUpdate = true;
  const curb = M(0xc2bdb4, { roughness: 0.7 }), steel = M(0x5a6a75, { roughness: 0.4, metalness: 0.6 }), wood = M(0xffffff, { map: TEX.wood() });
  const dusk = opts.mode === 'dusk', flood = opts.mode === 'flood';
  const L = flood ? B.light(0x61748a, 0x151b22, 0.8, 0x9fb4cc, 0.3, V(-30, 30, 14), V(0, 0, 0), 30) : dusk ? B.light(0xb7a6c8, 0x4a3a30, 0.75, 0xffa060, 1.35, V(-30, 9, 14), V(0, 0, 0), 30) : B.light(0xf3dcc0, 0x7a5e44, 1.0, 0xffe2b8, 2.1, V(-6, 28, 10), V(0, 0, 0), 30);
  // 길·인도
  B.plane(RL, 8, asphalt, 0, 0, 0, 0, -Math.PI / 2);
  for (const s of [-1, 1]) { B.box(RL, 0.15, 0.25, curb, 0, 0, s * 4.05, { cast: false }); B.box(RL, 0.12, 3.4, s > 0 ? walkN : walkS, 0, 0, s * 5.85, { cast: false }); }
  // 길 끝: 공사 통제 (그 너머로도 거리가 이어져 보이게)
  for (const ex of [-38.8, 38.8]) { barricade(B, ex, 0, { ry: Math.PI / 2, width: 8.4, label: ex < 0 ? '공사 중 · 통행 금지' : '도로 통제 · 우회하세요' }); for (const s of [-1, 1]) barricade(B, ex, s * 5.85, { ry: Math.PI / 2, width: 3.4, label: '보행 통제' }); }
  B.group.add(skylineRing(flood ? 'night' : dusk ? 'evening' : 'heat', { radius: 110 }));
  streetDetails(B.group, { manholes: [[-22, 1.6], [-6, -1.8], [19, 2.0], [30, -1.5]], drains: [[-34, 3.6], [-14, -3.6], [6, 3.6], [24, -3.6], [36, 3.6]], crosswalks: [{ x: 14, z0: -3.8, z1: 3.8, w: 3 }] });
  const sky = skyDome(flood ? 'night' : dusk ? 'evening' : 'heat', { sunDir: dusk ? V(-0.85, 0.1, 0.4) : V(-0.3, 0.6, 0.5) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  // 건물 (양쪽)
  const blds = ['building_A', 'building_B', 'building_E', 'building_F', 'building_C', 'building_D', 'building_G', 'building_H'];
  const slots = [];
  for (let i = -5; i < 14; i++) for (const s of [-1, 1]) slots.push([-36 + i * 9, s]);
  slots.forEach(([x, s], k) => { const name = blds[((k + 40) * 3 + (s > 0 ? 1 : 0)) % blds.length]; B.prop(name, x, s * 11.9, { s: 4.2, ry: s > 0 ? Math.PI : 0, cast: Math.abs(x) < 45 }); if (Math.abs(x) < 42) B.colliders.push([x - 4.3, x + 4.3, s > 0 ? 7.7 : -16, s > 0 ? 16 : -7.7]); });
  for (const x of [-60, -48, 48, 60]) { B.cyl(0.13, 0.16, 8.5, M(0x6b5b4b), x, 0.12, -4.5, 8); B.box(1.6, 0.12, 0.12, M(0x3e3e3e), x, 8.0, -4.5); }
  // 토니의 공방 간판 (북쪽 x=-9 건물)
  B.sign([{ t: '고쳐서 다시 씁니다', size: 46 }, { t: '토니 수리점', size: 34, weight: 500, color: '#ffe0b2' }], 3.0, 0.8, -9, 3.6, 7.62, Math.PI, { w: 768, h: 210, bg: '#3e2a1e' });
  B.box(1.2, 0.7, 0.8, wood, -10.4, 0.12, 6.6, { collide: true }); B.prop('Box_B', -10.6, 6.6, { hgt: 0.35, y: 0.82 });
  // 전봇대와 전선
  const poles = [];
  for (let x = -36; x <= 36; x += 12) { B.cyl(0.13, 0.16, 8.5, M(0x6b5b4b), x, 0.12, -4.5, 8, { collide: true }); B.box(1.6, 0.12, 0.12, M(0x3e3e3e), x, 8.0, -4.5); poles.push(x); }
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1b1b1b });
  for (let i = 0; i < poles.length - 1; i++) for (const dz of [-0.7, 0, 0.7]) { const pts = []; for (let t = 0; t <= 12; t++) { const x = poles[i] + (poles[i + 1] - poles[i]) * t / 12; pts.push(new THREE.Vector3(x, 8.05 - Math.sin(t / 12 * Math.PI) * 0.7, -4.5 + dz)); } B.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat)); }
  B.box(0.8, 1.2, 0.6, M(0x7d8790, { metalness: 0.4 }), -26, 0.12, -4.9, { collide: true }); B.sign(['⚡ 변압기'], 0.6, 0.2, -26, 1.0, -4.58, 0, { w: 256, h: 80, size: 40, bg: '#e3b23c', fg: '#222' });
  // 가로수·벤치·차·쓰레기통
  const leaf = M(0x5d8b49, { roughness: 1 }), trunk = M(0x6b4f35);
  const tree = (x, z, s = 1) => { B.cyl(0.15 * s, 0.2 * s, 2.4 * s, trunk, x, 0.12, z, 8, { collide: true }); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry((1.1 + k * 0.15) * s, 1), leaf); f.position.set(x + Math.sin(k * 2) * 0.6 * s, (2.6 + k * 0.45) * s, z + Math.cos(k * 2) * 0.6 * s); f.castShadow = QUALITY.shadows; B.group.add(f); } };
  for (const x of [-31, -17, 4, 16, 28]) tree(x, 6.4, 0.9);
  tree(33, -5.6, 1.4); // 공원의 큰 그늘 나무
  for (const [x, z, ry] of [[2, -6.6, 0], [31.4, -6.4, 0], [-22, 6.7, Math.PI]]) B.prop('bench', x, z, { s: 4.2, ry, collide: true });
  car(B, 'NormalCar2', 10, 2.3, { ry: Math.PI / 2, color: 0x8da4b8 }); car(B, 'NormalCar1', -18, -2.3, { ry: -Math.PI / 2, color: 0x9c3b32 }); car(B, 'SUV', 24.5, 2.4, { ry: Math.PI / 2, color: 0xd8d8d2 });
  for (const [x, z] of [[-12, -6.8], [21, 6.8], [-33, 6.8]]) B.prop('trash_A', x, z, { s: 4 });
  B.prop('firehydrant', 12, -6.6, { s: 4 }); B.prop('dumpster', -4, -6.7, { s: 3.2, collide: true });
  // 수거 차량
  nexusTruck(B, -31.5, -1.8, { ry: Math.PI / 2 });
  // 정전 안내문 게시판
  B.box(1.3, 1.6, 0.08, M(0x5d4037), -20, 0.9, -7.6); B.sign([{ t: '정전 안내', size: 44, color: '#c62828' }, { t: '오늘 14시~22시 순환 정전', size: 28, weight: 500 }, { t: '- 헬리오스 에너지 공사', size: 22, weight: 400 }], 1.2, 0.9, -20, 1.9, -7.54, 0, { w: 512, h: 384, bg: '#fffdf4', fg: '#2a2a2a' });
  // 학교 담장 + 신문 게시판
  B.sign([{ t: '뉴하람 초등학교 신문', size: 38 }, { t: '「폭염 속 우리 동네」', size: 30, weight: 500 }], 1.6, 0.8, 14, 1.8, 7.62, Math.PI, { w: 512, h: 256, bg: '#e8f0fe', fg: '#1a237e' });
  // 세계 기후 여행 포스터
  B.sign([{ t: '세계 기후 여행', size: 52 }, { t: '사막 · 초원 · 고산 · 툰드라', size: 32, weight: 500 }], 2.4, 1.3, 8, 2.2, 7.62, Math.PI, { w: 1024, h: 560, bg: '#00695c', fg: '#fff' });
  // 무더위 쉼터 (자원봉사 탁자 + 물)
  B.box(1.8, 0.75, 0.7, M(0xeeeeee), 29, 0.12, -6.4, { collide: true }); B.prop('jar_B_medium', 28.5, -6.4, { hgt: 0.35, y: 0.87 }); B.prop('jar_A_large', 29.4, -6.4, { hgt: 0.4, y: 0.87 });
  B.sign([{ t: '무더위 쉼터', size: 48, color: '#0277bd' }, { t: '물 · 부채 나눔', size: 30, weight: 500 }], 1.6, 0.6, 29, 1.7, -7.55, 0, { w: 512, h: 190, bg: '#e1f5fe', fg: '#01579b' });
  // 가게 간판 불빛 (정전 때 꺼짐)
  const neon = [];
  for (const [x, s, t, c] of [[-27, 1, '편의점', '#4fc3f7'], [-0, -1, '세탁소', '#ffb74d'], [18, -1, '분식', '#ef5350'], [27, 1, '약국', '#81c784']]) { const m = B.sign([t], 1.4, 0.4, x, 3.0, s * 7.62, s > 0 ? Math.PI : 0, { w: 384, h: 110, size: 60, bg: '#111', fg: c }); neon.push(m); }
  const fans = [];
  // 하늘·빛 모드
  B.bgColor = new THREE.Color(flood ? 0x10161c : dusk ? 0xd89a74 : 0xd9c7a8);
  if (dusk) dressDusk(B, poles);
  let storm = null;
  if (flood) { neon.forEach(n => n.material.color.set(0x222222)); storm = dressFlood(B, poles, L); }
  if (flood && opts.bike) { const bk = bicycle({ bent: true }); bk.position.set(-20.6, 0.08, -5.7); bk.rotation.set(0, 0.6, Math.PI / 2 - 0.12); B.group.add(bk); B.points.bike = V(-20.6, 0, -4.6); B.points.bikeLook = V(-20.6, 0.4, -5.7); }
  const blackout = () => { neon.forEach(n => n.material.color.set(0x333333)); L.hemi.intensity = 0.85; };
  Object.assign(B.points, {
    spawn: V(-27.5, 0, 2.2), truck: V(-29.5, 0, 1.2), tony: V(-9, 0, 5.6), tonyFan: V(-10.4, 0.82, 6.6),
    student: V(14, 0, 5.6), manager: V(-20, 0, -6.2), fanner: V(2, 0, -6.0), writer: V(24, 0, 5.6), immigrant: V(-14, 0, 5.6),
    poster: V(8, 0, 5.8), volunteer: V(29, 0, -5.4), caster: V(20, 0, -5.8), courier: V(33.6, 0, -4.6), repair: V(-26, 0, -6.0),
    bittyFall: V(4, 0, 1.0), center: V(0, 0, 0),
  });
  const nightfall = dusk ? (k => { L.hemi.intensity = 0.75 - 0.4 * k; L.sun.intensity = 1.35 - 1.0 * k; L.sun.color.setHex(0xffa060).lerp(new THREE.Color(0x8fa4d8), k); }) : null;
  if (dusk) Object.assign(B.points, { painter: V(-2, 0, 5.6), bookseller: V(17.6, 0, 6.0), reporter: V(-8, 0, -5.4), kid: V(6.4, 0, 5.4), customer: V(-11.6, 0, 5.4), baker: V(-22.8, 0, 6.0), toyshop: V(33, 0, 5.5), model: V(10, 0, -5.6), refugee: V(2, 0, -5.4), museum: V(-14.5, 0, -5.6), guide: V(24, 0, -5.4), album: V(21.2, 0, -5.8), shopDoor: V(-9, 0, 6.6) });
  if (flood) return B.finish({ ambience: 'storm', music: 'flood', bounds: [-38, 38, -7.2, 7.2], background: B.bgColor, fog: new THREE.Fog(0x141b22, 16, 75), storm, portraitBg: new THREE.Color(0x1e2a34), envIntensity: 0.2, exposure: 1.05 });
  return B.finish({ groundAt: (x, z) => (Math.abs(z) > 4.0 ? 0.12 : 0), ambience: dusk ? 'citynight' : null, music: dusk ? 'memory' : 'day', bounds: [-38, 38, -7.2, 7.2], background: B.bgColor, fog: new THREE.Fog(dusk ? 0xc98a6c : 0xd9c7a8, dusk ? 35 : 45, dusk ? 160 : 175), blackout, nightfall, portraitBg: new THREE.Color(0x4a3a2c), envIntensity: dusk ? 0.3 : 0.4, exposure: dusk ? 0.9 : 0.8 });
}

/* ----- 옛 주거구역 · 폭풍 침수 밤 (6장): 물에 잠긴 길, 비, 번개, 모래주머니, 멈춘 이송차, 구조대 천막 ----- */
function dressFlood(B, poles, L) {
  floodWater(B, { w: 84, d: 15.2, y: 0.42, walls: [-7.62, 7.62] });
  rainFx(B, { x0: -40, x1: 40, z0: -9, z1: 9, top: 20, n: 3200, opacity: 0.34 });
  const storm = lightningFx(B, L, { base: 0.8, pos: V(10, 42, -40) });
  // 비상등 몇 개만: 손전등·촛불 창문
  const cand = new THREE.MeshBasicMaterial({ color: 0xffc46b });
  for (const [x, s, y] of [[-27, 1, 4.6], [-9, 1, 5.2], [3, -1, 4.8], [15, 1, 6.2], [21, -1, 4.4], [33, -1, 6.0]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), cand); w.position.set(x, y, s * 7.66); w.rotation.y = s > 0 ? Math.PI : 0; B.group.add(w); }
  const warm = new THREE.PointLight(0xffb070, 8, 9, 2); warm.position.set(-9, 2.6, 5.4); B.group.add(warm);
  // 멈춘 이송차 (기존 수거 차량 자리) + 경광등
  beacon(B, -31.5, 3.25, -1.0, 0xff6d00, 1.2); beacon(B, -31.5, 3.25, -2.6, 0xff6d00, 1.2);
  B.sign([{ t: '넥서스 이송 3호', size: 40, color: '#ffccbc' }, { t: '운행 중지', size: 34, weight: 500 }], 1.6, 0.5, -31.5, 2.6, 0.02, Math.PI / 2, { w: 512, h: 160, bg: '#3e2723' });
  // 모래주머니 벽 (가게 앞)
  for (const [x, z, ry, len] of [[-24.5, 7.2, 0, 3.6], [-20, 7.2, 0, 2.4], [12.6, 7.2, 0, 3.0], [15.6, 7.2, 0, 2.4], [-2, -7.2, 0, 3.0], [21, -7.2, 0, 2.4]]) sandbags(B, x, z, ry, { len, rows: 3 });
  for (let i = 0; i < 5; i++) sandbags(B, 13.4 + i * 0.7, 5.2 + (i % 2) * 0.4, 0.3 * i, { len: 0.7, rows: 1 });
  // 끊어진 전선과 불꽃 (전력망 붕괴)
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0.6, 8, -4.5), V(1.6, 5.5, -3.6), V(2.6, 2.2, -2.8), V(3.0, 0.5, -2.6)]), new THREE.LineBasicMaterial({ color: 0x111111 })); B.group.add(wire);
  const spark = new THREE.PointLight(0x9fd8ff, 0, 7, 2); spark.position.set(3.0, 0.9, -2.6); B.group.add(spark);
  const sparkM = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xcfefff })); sparkM.position.copy(spark.position); B.group.add(sparkM);
  B.updaters.push((dt, t) => { const on = Math.random() < 0.18; spark.intensity = on ? 12 * Math.random() : spark.intensity * 0.6; sparkM.visible = spark.intensity > 2; });
  B.sign([{ t: '⚡ 감전 위험', size: 50, color: '#212121' }, { t: '가까이 가지 마세요', size: 30, weight: 500, color: '#212121' }], 1.0, 0.55, 4.2, 1.2, -4.0, -0.4, { w: 384, h: 210, bg: '#ffd54f' });
  // 둥둥 떠 있는 것들
  const floats = [];
  for (const [x, z, k] of [[-16, 1.4, 'Box_B'], [-3, 2.6, 'barrel'], [7.5, -1.2, 'Box_B'], [19.5, 2.8, 'log'], [29, 1.2, 'barrel'], [-8, -2.4, 'log']]) { const o = B.prop(k, x, z, { hgt: 0.42, y: 0.32, ry: Math.random() * 6 }); if (o) floats.push([o, Math.random() * 6]); }
  B.updaters.push((dt, t) => floats.forEach(([o, ph]) => { o.position.y = 0.3 + Math.sin(t * 1.4 + ph) * 0.06; o.rotation.z = Math.sin(t * 0.9 + ph) * 0.12; o.position.x += dt * 0.12; if (o.position.x > 36) o.position.x = -36; }));
  // 구조대 임시 본부 천막 + 발전기 + 구조 드론
  B.prop('tent', -12.4, -6.3, { s: 2.6, ry: 0 });
  B.prop('generator', -14.6, -6.6, { hgt: 0.8, collide: true });
  B.box(1.2, 0.7, 0.8, M(0x37474f, { roughness: 0.6 }), -12, 0.12, -5.0, { collide: true });
  B.prop('robot_flyer', -12, -5.0, { hgt: 0.42, y: 0.82, ry: Math.PI / 2 });
  beacon(B, -10.8, 2.2, -6.9, 0x29b6f6, 0.8);
  B.sign([{ t: '구조대 임시 본부', size: 46, color: '#ffffff' }, { t: '드론 출동 대기', size: 30, weight: 500 }], 2.0, 0.55, -12.4, 2.7, -7.5, 0, { w: 640, h: 180, bg: '#c62828' });
  const ftl = new THREE.PointLight(0xe3f2fd, 10, 10, 2); ftl.position.set(-12.4, 2.4, -5.4); B.group.add(ftl);
  // 구급차·경찰차 (물에 잠김)
  B.prop('ambulance', 27.5, -2.4, { hgt: 1.9, ry: Math.PI / 2, collide: true }); beacon(B, 27.5, 2.05, -2.4, 0xff1744, 2.2);
  B.prop('police_car', 22.6, 2.6, { hgt: 1.3, ry: -Math.PI / 2 + 0.2, collide: true }); beacon(B, 22.6, 1.45, 2.6, 0x2979ff, 2.6);
  // 물에 잠겨 멈춘 차들 (KayKit City Builder Bits, CC0) + 비상등
  for (const [n, x, z, ry] of [['car_taxi', -17, -3.9, -0.15], ['car_sedan', 8.8, -3.5, 0.35], ['car_hatchback', 31, 3.7, 2.8]]) { B.prop(n, x, z, { s: 1.05, y: -0.12, ry, collide: true }); if (n === 'car_taxi') beacon(B, x, 1.0, z, 0xffab00, 0.6); }
  B.prop('dumpster', 1.4, 6.3, { hgt: 1.2, ry: 0.15, collide: true });
  for (const [n, x, z] of [['trash_A', -13.2, 6.1], ['trash_B', 3.0, 6.5], ['firehydrant', -4.4, 6.4]]) B.prop(n, x, z, { hgt: n === 'firehydrant' ? 0.75 : 0.6, ry: Math.random() * 3 });
  // 교통 통제 표지
  for (const z of [-1.2, 1.2]) B.cyl(0.04, 0.16, 0.7, M(0xff6d00), 18, 0.12, z, 10);
  B.sign([{ t: '침수 · 차량 통제', size: 44, color: '#fff' }], 1.6, 0.45, 18, 1.4, -0.0, Math.PI / 2, { w: 512, h: 140, bg: '#e65100' });
  // 대피소 안내
  B.sign([{ t: '임시 대피소 →', size: 50, color: '#fff' }, { t: '하람 초등학교 돔 체육관', size: 30, weight: 500 }], 2.4, 0.7, 36, 2.4, -6.9, -Math.PI / 2 + 0.6, { w: 768, h: 220, bg: '#1565c0' });
  Object.assign(B.points, {
    spawn: V(-29.4, 0, 2.6), bitty: V(-28.2, 0, 3.6), tony: V(-25, 0, 5.2), drone: V(-12, 0, -3.8),
    rumor: V(-20, 0, 6.0), cardnews: V(-6, 0, -5.8), teen: V(6.4, 0, 5.8), volunteer: V(12, 0, 5.8),
    driver: V(25.4, 0, -5.4), traffic: V(18, 0, 2.4), exit: V(35, 0, -4.6), wire: V(3, 0, -2.6),
  });
  return storm;
}

/* ----- 옛 주거구역 · 해질녘 (4장): 가로등, 골목 시, 노점(빵·헌책), 진열장, 역사관 ----- */
function framedSign(B, lines, w, h, x, y, z, ry, opts) {
  const f = B.box(w + 0.16, h + 0.16, 0.08, M(0x3b2a1e, { roughness: 0.6 }), 0, 0, 0, { cast: false });
  f.position.set(x - Math.sin(ry) * 0.03, y, z - Math.cos(ry) * 0.03); f.rotation.y = ry;
  return B.sign(lines, w, h, x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02, ry, opts);
}
function dressDusk(B, poles) {
  // 가로등 불빛 (몇 개만 진짜 빛, 나머지는 빛나는 전구)
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  poles.forEach((x, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbM); b.position.set(x + 0.6, 7.7, -4.5); B.group.add(b); if (i % 2 === 0) { const l = new THREE.PointLight(0xffc27a, 14, 14, 1.8); l.position.set(x + 0.6, 7.2, -4.0); B.group.add(l); } });
  const warm = new THREE.PointLight(0xffb070, 10, 10, 2); warm.position.set(-9, 2.6, 5.4); B.group.add(warm); // 수리점 앞
  // 골목 벽의 시 (벽화 + 사다리 + 페인트 통)
  framedSign(B, [{ t: '불이 꺼져도', size: 54, color: '#fff3e0' }, { t: '불이 꺼져도', size: 54, color: '#fff3e0' }, { t: '우리 골목은 서로를 비춘다', size: 44, color: '#ffe0b2' }], 3.2, 1.7, -2, 3.25, 7.6, Math.PI, { w: 1024, h: 540, bg: '#3b2f4a' });
  const lad = new THREE.Group(); lad.position.set(-0.2, 0, 7.15); lad.rotation.x = -0.22; B.group.add(lad);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 0.05), M(0xb0b7bd, { metalness: 0.6, roughness: 0.4 })); r.position.set(s * 0.22, 1.2, 0); r.castShadow = true; lad.add(r); }
  for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.05), M(0xb0b7bd, { metalness: 0.6 })); r.position.set(0, 0.25 + k * 0.32, 0); lad.add(r); }
  for (const [x, c] of [[-3.3, 0xff8a65], [-3.0, 0x4fc3f7], [-1.0, 0xffd54f]]) { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 18), M(0xc9ced2, { metalness: 0.6, roughness: 0.35 })); can.position.set(x, 0.22, 7.0); can.castShadow = true; B.group.add(can); const paint = new THREE.Mesh(new THREE.CircleGeometry(0.09, 18), M(c, { roughness: 0.3 })); paint.rotation.x = -Math.PI / 2; paint.position.set(x, 0.321, 7.0); B.group.add(paint); const drip = new THREE.Mesh(new THREE.CircleGeometry(0.18, 18), M(c, { roughness: 0.25 })); drip.rotation.x = -Math.PI / 2; drip.position.set(x + 0.15, 0.125, 6.9); B.group.add(drip); }
  // 헌책방 노점
  bookStall(B, 19.2, 6.75, Math.PI);
  framedSign(B, [{ t: '헌책방 「두 번째 책장」', size: 44, color: '#fff8e1' }], 2.4, 0.5, 19.2, 3.35, 7.6, Math.PI, { w: 768, h: 160, bg: '#4e342e' });
  // 하람 빵집 노점
  bakeryStall(B, -24.5, 6.75, Math.PI);
  framedSign(B, [{ t: '하람 빵집', size: 56, color: '#ffe082' }, { t: '갓 구운 밀가루 빵', size: 30, weight: 500 }], 2.4, 0.65, -24.5, 3.4, 7.6, Math.PI, { w: 768, h: 210, bg: '#5d4037' });
  // 블록 장난감 가게 진열장
  const toy = vitrine(B, 33, 6.95, Math.PI, { w: 1.7, d: 0.62 });
  cubeStack(toy.g, [[3, 1, 2], [2, 2, 1], [1, 1, 1]], { s: 0.13, x: -0.35, y: toy.top });
  cubeStack(toy.g, [[1, 2], [2, 3]], { s: 0.13, x: 0.42, y: toy.top });
  framedSign(B, [{ t: '블록 장난감 가게', size: 50, color: '#ffffff' }], 2.2, 0.5, 33, 3.35, 7.6, Math.PI, { w: 768, h: 160, bg: '#1e88e5' });
  // 건축 모형 전시 (옛 하람 타워 복원 모형)
  const mdl = vitrine(B, 10, -6.95, 0, { w: 1.7, d: 0.62, glassH: 0.62 });
  prop(mdl.g, 'building_E', -0.38, 0, { hgt: 0.52, y: mdl.top });
  cubeStack(mdl.g, [[3, 2, 3], [2, 1, 1]], { s: 0.11, x: 0.38, y: mdl.top, colors: [0xd7ccc8, 0xbcaaa4, 0xefebe9] });
  framedSign(B, [{ t: '건축 모형 전시', size: 50, color: '#263238' }], 2.0, 0.45, 10, 3.2, -7.6, 0, { w: 640, h: 150, bg: '#cfd8dc', fg: '#263238' });
  // 통일 박물관 안내판 (지붕 달린 게시대)
  const post = M(0x37474f, { metalness: 0.5, roughness: 0.4 });
  for (const px of [-15.3, -13.7]) B.box(0.1, 2.3, 0.1, post, px, 0, -6.62, { cast: true });
  B.box(1.9, 0.08, 0.36, post, -14.5, 2.3, -6.55); B.box(1.75, 1.15, 0.06, M(0x263238), -14.5, 1.12, -6.65);
  B.sign([{ t: '뉴하람 통일 박물관', size: 46, color: '#ffffff' }, { t: '남과 북이 함께한 발자취', size: 30, weight: 500 }, { t: '→ 100 m', size: 28, weight: 400 }], 1.55, 0.98, -14.5, 1.69, -6.6, 0, { w: 640, h: 420, bg: '#1b5e20' });
  // 동네 역사관 + 사진첩 탁자 (식탁보 + 펼친 앨범)
  framedSign(B, [{ t: '동네 역사관', size: 56, color: '#fff' }, { t: '우리 동네 100년', size: 32, weight: 500 }], 2.4, 0.7, 24, 3.4, -7.6, 0, { w: 768, h: 220, bg: '#6a1b9a' });
  const tbl = stall(B, 21.2, -6.85, 0, { w: 1.5, d: 0.7, a: '#6a1b9a', b: '#efe6f5', cover: 0xf4efe6 });
  const album = new THREE.Group(); album.position.set(0, tbl.top + 0.02, 0.05); album.rotation.x = -0.12; tbl.g.add(album);
  const photo = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#e9dfc9'; g.fillRect(0, 0, w, h); const shots = [['#8d7f6b', '#5d5244'], ['#7a8a8f', '#4e5d62'], ['#9c8c74', '#6b5d4a'], ['#7d7468', '#4c463f']]; shots.forEach(([a, b], k) => { const x = 20 + (k % 2) * 120 + (k >= 2 ? 0 : 0) + (k % 2 ? 0 : 0), y = 20 + Math.floor(k / 2) * 145; for (const ox of [0, 256]) { g.fillStyle = '#efe6d2'; g.fillRect(x + ox, y, 104, 130); const gr = g.createLinearGradient(0, y, 0, y + 110); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x + ox + 6, y + 6, 92, 100); g.fillStyle = 'rgba(30,25,20,.6)'; g.fillRect(x + ox + 20, y + 50, 60, 40); } }); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(w / 2 - 2, 0, 4, h); });
  for (const s2 of [-1, 1]) { const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshStandardMaterial({ map: photo, roughness: 0.9 })); pg.geometry.attributes.uv.array.forEach((v, k, arr) => { if (k % 2 === 0) arr[k] = s2 < 0 ? v * 0.5 : 0.5 + v * 0.5; }); pg.rotation.set(-Math.PI / 2, 0, s2 * 0.06); pg.position.x = s2 * 0.212; album.add(pg); }
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.56), M(0x5d2e46, { roughness: 0.6 })); cover.position.y = -0.012; album.add(cover);
  // 창문 불빛 몇 개
  const winM = new THREE.MeshBasicMaterial({ color: 0xffd08a });
  for (const [x, y, z, ry] of [[-31, 4.8, 7.65, Math.PI], [-14, 5.6, 7.65, Math.PI], [5, 4.8, 7.65, Math.PI], [17, 6.4, 7.65, Math.PI], [-25, 5.0, -7.65, 0], [3, 6.2, -7.65, 0], [15, 4.9, -7.65, 0], [35, 5.6, -7.65, 0]]) { const w = B.plane(0.9, 0.7, winM, x, y, z, ry); w.castShadow = false; }
  // 골목 위 줄전구 (빵집 쪽과 헌책방 쪽)
  stringLights(B, V(-27.4, 2.9, 7.2), V(-21.6, 2.9, 7.2), { n: 12, sag: 0.25 });
  stringLights(B, V(16.4, 2.9, 7.2), V(22.0, 2.9, 7.2), { n: 12, sag: 0.25 });
  // 화분들
  for (const [x, z, c] of [[-21.6, 7.05, 0xa0522d], [-27.5, 7.05, 0x8d6e63], [21.9, 7.05, 0x6d4c41], [-6.4, 7.0, 0xb5673d]]) planter(B, x, z, { color: c, plant: Math.random() < 0.5 ? 'bush' : 'flower_red', ph: 0.5 });
}
/* ================= 냉각실 ================= */
export async function buildColdRoom() {
  await loadProps();
  const B = new Builder();
  const frost = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9d6ea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(80,120,150,.3)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, [3, 1.2]);
  const wall = M(0xffffff, { map: frost, roughness: 0.4, metalness: 0.2 }), floorM = M(0x8fa7b8, { roughness: 0.3, metalness: 0.3 }), steel = M(0x9aa7b2, { metalness: 0.6, roughness: 0.3 });
  const L = B.light(0x9fd0ff, 0x2a3a4a, 0.9, 0xcfe8ff, 0.8, V(2, 6, 3), V(0, 0, 0), 8);
  B.plane(8, 7, floorM, 0, 0, 0, 0, -Math.PI / 2);
  B.box(8, 3.2, 0.2, wall, 0, 0, -3.4, { collide: true }); B.box(8, 3.2, 0.2, wall, 0, 0, 3.4, { collide: true }); B.box(0.2, 3.2, 7, wall, -3.9, 0, 0, { collide: true }); B.box(0.2, 3.2, 7, wall, 3.9, 0, 0, { collide: true });
  B.box(8, 0.1, 7, M(0xdde8f0), 0, 3.2, 0, { cast: false });
  for (const x of [-2.4, 0, 2.4]) B.box(1.4, 0.05, 0.3, new THREE.MeshBasicMaterial({ color: 0xdff4ff }), x, 3.12, 0, { cast: false });
  // 냉각 장치 (돌아가는 팬)
  const fans = [];
  for (const x of [-2.2, 0.2, 2.6]) { B.box(1.6, 1.6, 0.6, steel, x, 1.2, -3.0); const f = new THREE.Group(); for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.02), M(0x37474f)); bl.rotation.z = k * Math.PI / 2; bl.position.set(Math.sin(k * Math.PI / 2) * 0.28, Math.cos(k * Math.PI / 2) * 0.28, 0); bl.rotation.z = -k * Math.PI / 2; f.add(bl); } f.position.set(x, 2.0, -2.68); B.group.add(f); fans.push(f); }
  B.updaters.push(dt => fans.forEach(f => f.rotation.z += dt * 9));
  // 선반·상자
  for (const z of [-1.2, 1.2]) { B.box(0.6, 2.2, 1.6, steel, -3.4, 0, z, { collide: true }); B.prop('cargo_A_stacked', -3.4, z, { hgt: 0.8, y: 0.05 }); }
  B.prop('containers_A', 3.2, 2.4, { s: 2, ry: Math.PI / 2 });
  // 입김 같은 안개 입자
  const mg = new THREE.BufferGeometry(); const mp = []; for (let i = 0; i < 160; i++) mp.push((Math.random() - 0.5) * 7, Math.random() * 0.8, (Math.random() - 0.5) * 6);
  mg.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); const mist = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.45, depthWrite: false })); B.group.add(mist);
  B.updaters.push((dt, t) => { mist.rotation.y = t * 0.05; });
  Object.assign(B.points, { door: V(0, 0, 2.6), bittyLay: V(0.2, 0, -1.4), audreyStand: V(0.9, 0, 0.2), center: V(0, 0, 0) });
  return B.finish({ music: 'memory', bounds: [-3.6, 3.6, -3.1, 3.1], ceiling: 3.1, background: new THREE.Color(0x0e1a24), portraitBg: new THREE.Color(0x1a2a38), envIntensity: 0.6, exposure: 0.82 });
}

export { Builder, M, TEX, canvasTex };

// 자전거 (리암 6장 침수 골목) — 바퀴 테·바큇살·타이어·삼각 프레임·핸들·안장·체인링을 실제 비율로 (바퀴 지름 약 60 cm)
export function bicycle({ bent = false, color = 0x1e88e5 } = {}) {
  const g = new THREE.Group();
  const tireM = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 }), rimM = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.85, roughness: 0.25 });
  const frameM = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.5, roughness: 0.5 });
  const R = 0.3, wb = 1.02;
  const wheel = (x, bendIt) => {
    const w = new THREE.Group(); w.position.set(x, R, 0);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(R, 0.028, 10, 40), tireM); w.add(tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.03, 0.01, 6, 40), rimM); w.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 10), rimM); hub.rotation.x = Math.PI / 2; w.add(hub);
    const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, side = i % 2 ? 0.035 : -0.035; pts.push(new THREE.Vector3(0, 0, side), new THREE.Vector3(Math.cos(a) * (R - 0.035), Math.sin(a) * (R - 0.035), 0)); }
    w.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xcfd8dc })));
    if (bendIt) { w.scale.set(1, 0.82, 1); w.rotation.x = 0.25; }
    g.add(w); return w;
  };
  wheel(-wb / 2, false); wheel(wb / 2, bent);
  const tube = (a, b, r = 0.018, m = frameM) => { const d = b.clone().sub(a), L = d.length(); const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m); t.position.copy(a).add(b).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(t); return t; };
  const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const rear = V3(-wb / 2, R), crank = V3(-0.06, R - 0.02), seatTop = V3(-0.2, R + 0.5), head = V3(wb / 2 - 0.16, R + 0.46), headLow = V3(wb / 2 - 0.12, R + 0.36), front = V3(wb / 2, R);
  tube(crank, seatTop); tube(seatTop, head); tube(crank, headLow, 0.022); tube(rear, crank, 0.012); tube(rear, seatTop, 0.012); tube(head, front, 0.016); tube(headLow, head, 0.022);
  for (const z of [-0.05, 0.05]) { tube(V3(-wb / 2, R, z), V3(-0.06, R - 0.02, z * 0.4), 0.01); }
  tube(head, V3(wb / 2 - 0.2, R + 0.6), 0.016, dark);
  const bar = tube(V3(wb / 2 - 0.2, R + 0.6, -0.26), V3(wb / 2 - 0.2, R + 0.6, 0.26), 0.014, dark);
  for (const z of [-0.26, 0.26]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), tireM); grip.rotation.x = Math.PI / 2; grip.position.set(wb / 2 - 0.2, R + 0.6, z + Math.sign(z) * 0.04); g.add(grip); }
  tube(seatTop, V3(-0.24, R + 0.6), 0.014, dark);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.12), new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.8 })); seat.position.set(-0.22, R + 0.63, 0); g.add(seat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 24), rimM); ring.position.copy(crank); ring.position.z = 0.05; g.add(ring);
  for (const s of [-1, 1]) { const arm = tube(V3(-0.06, R - 0.02, 0.07 * s), V3(-0.06 + 0.06 * s, R - 0.18, 0.07 * s), 0.01, dark); const ped = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.06), dark); ped.position.set(-0.06 + 0.06 * s, R - 0.18, 0.11 * s); g.add(ped); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
