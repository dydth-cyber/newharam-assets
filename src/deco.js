// 거리 노점·옥상 소품 (코드 모델링 + CC0 소품). 둥근 모서리, 천·나뭇결·분필 글씨 텍스처로 '도형 이어 붙인' 느낌을 줄임
import { THREE } from './engine.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { prop } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) { const v = f(); cache.set(k, v); } return cache.get(k); };
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
const std = (o) => new THREE.MeshStandardMaterial(o);
const mesh = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; };
const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

/* ---------- 재질 ---------- */
export const MAT = {
  plank: () => once('plank', () => std({ map: ctex(256, 256, (g, w, h) => {
    for (let i = 0; i < 4; i++) { const y = i * 64; g.fillStyle = `hsl(${26 + rnd(-3, 3)},${42 + rnd(-6, 6)}%,${36 + rnd(-5, 5)}%)`; g.fillRect(0, y, w, 64);
      for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(40,22,10,${rnd(0.08, 0.22)})`; g.lineWidth = rnd(0.6, 1.6); g.beginPath(); const yy = y + rnd(4, 60); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + rnd(-4, 4), w * 0.7, yy + rnd(-4, 4), w, yy + rnd(-3, 3)); g.stroke(); }
      g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(0, y + 62, w, 2); for (const x of [18, w - 18]) { g.fillStyle = '#2b1d12'; g.beginPath(); g.arc(x, y + 32, 2.2, 0, 7); g.fill(); } }
  }), roughness: 0.82 })),
  darkwood: () => once('dw', () => std({ color: 0x5a3d28, roughness: 0.6 })),
  metal: () => once('metal', () => std({ color: 0x8a949c, metalness: 0.7, roughness: 0.35 })),
  black: () => once('blk', () => std({ color: 0x2a2d31, metalness: 0.4, roughness: 0.5 })),
  glass: () => once('glass', () => new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide })),
  cloth: (c) => once('cloth' + c, () => std({ color: c, roughness: 0.95 })),
};

/* ---------- 줄무늬 천 차양 ---------- */
function stripeTex(a, b, scallop = false) {
  return ctex(512, scallop ? 128 : 256, (g, w, h) => {
    const n = 8, sw = w / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * sw, 0, sw, h); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    if (scallop) { // 아래쪽 물결 모양 (투명하게 오려냄)
      g.globalCompositeOperation = 'destination-out'; const r = sw / 2;
      for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(i * sw, h, r, h * 0.42, 0, 0, Math.PI * 2); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    }
  });
}
export function awning(parent, { w = 2.4, d = 1.2, y = 2.3, drop = 0.42, a = '#c62828', b = '#f5efe1' } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const top = std({ map: stripeTex(a, b), roughness: 0.9, side: THREE.DoubleSide });
  const val = std({ map: stripeTex(a, b, true), roughness: 0.9, alphaTest: 0.5, side: THREE.DoubleSide });
  // 살짝 처진 천 (세그먼트로 휘게)
  const geo = new THREE.PlaneGeometry(w, d, 12, 6); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i); p.setZ(i, -Math.sin((x / w + 0.5) * Math.PI * 4) * 0.012 - (0.5 - Math.abs(x / w)) * 0.03 * (yy / d + 0.5)); }
  geo.computeVertexNormals();
  const cloth = mesh(geo, top); cloth.rotation.x = -Math.PI / 2 + 0.38; cloth.position.set(0, y + Math.sin(0.38) * d / 2 - 0.02, d / 2 * Math.cos(0.38) - 0.02); g.add(cloth);
  const front = mesh(new THREE.PlaneGeometry(w, 0.26), val); front.position.set(0, y - 0.11, d * Math.cos(0.38)); g.add(front);
  for (const s of [-1, 1]) { const side = mesh(new THREE.PlaneGeometry(d * Math.cos(0.38), 0.22), val); side.rotation.y = Math.PI / 2; side.position.set(s * w / 2, y - 0.09, d * Math.cos(0.38) / 2); g.add(side); }
  // 프레임
  const fr = MAT.black();
  const bar = mesh(new THREE.CylinderGeometry(0.018, 0.018, w, 8), fr); bar.rotation.z = Math.PI / 2; bar.position.set(0, y + 0.02, d * Math.cos(0.38)); g.add(bar);
  for (const s of [-1, 1]) { const post = mesh(new THREE.CylinderGeometry(0.025, 0.03, y + 0.02, 10), fr); post.position.set(s * (w / 2 - 0.04), (y + 0.02) / 2, d * Math.cos(0.38)); g.add(post); }
  return g;
}

/* ---------- 노점 매대 ---------- */
// 로컬 좌표: 앞(+z)이 손님 쪽. 반환: { g, top(높이) }
export function stall(B, x, z, ry, { w = 2.2, d = 0.8, h = 0.86, a, b, cover = 0xf3eee4 } = {}) {
  const g = new THREE.Group(); at(g, x, 0, z, ry); B.group.add(g);
  const body = mesh(rbox(w, h - 0.05, d, 0.035), MAT.plank()); body.position.y = (h - 0.05) / 2; g.add(body);
  const topB = mesh(rbox(w + 0.12, 0.06, d + 0.12, 0.025), MAT.darkwood()); topB.position.y = h - 0.03; g.add(topB);
  const cloth = mesh(new THREE.BoxGeometry(w + 0.14, 0.012, d + 0.14), MAT.cloth(cover), { cast: false }); cloth.position.y = h + 0.006; g.add(cloth);
  const skirt = mesh(new THREE.PlaneGeometry(w + 0.14, 0.22), std({ color: cover, roughness: 0.95, side: THREE.DoubleSide }), { cast: false }); skirt.position.set(0, h - 0.1, d / 2 + 0.071); g.add(skirt);
  for (const s of [-1, 1]) { const leg = mesh(rbox(0.08, 0.08, d - 0.1, 0.02), MAT.darkwood()); leg.position.set(s * (w / 2 - 0.1), 0.04, 0); g.add(leg); }
  // 뒤쪽 기둥 + 차양
  const aw = awning(g, { w: w + 0.3, d: d + 0.55, y: 2.25, a, b }); aw.position.z = -d / 2 - 0.2;
  const wp = new THREE.Vector3(); g.updateMatrixWorld(true);
  const corners = [[-w / 2, -d / 2], [w / 2, d / 2]].map(([lx, lz]) => V(lx, 0, lz).applyMatrix4(g.matrixWorld));
  B.colliders.push([Math.min(corners[0].x, corners[1].x) - 0.08, Math.max(corners[0].x, corners[1].x) + 0.08, Math.min(corners[0].z, corners[1].z) - 0.08, Math.max(corners[0].z, corners[1].z) + 0.08]);
  return { g, top: h + 0.012, w, d };
}

/* ---------- 분필 입간판 ---------- */
export function chalkboard(B, x, z, ry, lines) {
  const g = new THREE.Group(); at(g, x, 0, z, ry); B.group.add(g);
  const tex = ctex(256, 360, (c, w, h) => {
    c.fillStyle = '#23302a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; c.fillRect(Math.random() * w, Math.random() * h, rnd(4, 30), 1); }
    c.textAlign = 'center'; c.fillStyle = '#f4f1e6'; c.font = '700 34px sans-serif';
    lines.forEach((t, i) => { c.fillStyle = i === 0 ? '#ffe082' : i % 2 ? '#f4f1e6' : '#a5d6a7'; c.font = `${i === 0 ? 700 : 500} ${i === 0 ? 38 : 28}px sans-serif`; c.fillText(t, w / 2, 70 + i * 62); });
    c.strokeStyle = 'rgba(244,241,230,.5)'; c.setLineDash([6, 6]); c.strokeRect(14, 14, w - 28, h - 28);
  });
  const frame = MAT.darkwood(), board = std({ map: tex, roughness: 0.95 });
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.rotation.x = s * 0.2; p.position.z = s * 0.04; g.add(p);
    const fr = mesh(rbox(0.5, 0.82, 0.03, 0.012), frame); fr.position.y = 0.42; p.add(fr);
    const bd = mesh(new THREE.PlaneGeometry(0.44, 0.62), board, { cast: false }); bd.position.set(0, 0.46, s * 0.017); if (s < 0) bd.rotation.y = Math.PI; p.add(bd); }
  return g;
}

/* ---------- 빵 ---------- */
const breadMats = () => once('bread', () => {
  const crust = ctex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b8692c'); gr.addColorStop(0.6, '#d9934a'); gr.addColorStop(1, '#e8b877'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { g.strokeStyle = '#f2d59c'; g.lineWidth = 5; g.beginPath(); g.moveTo(30 + i * 60, 20); g.quadraticCurveTo(50 + i * 60, 50, 40 + i * 60, 95); g.stroke(); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,40,10,${Math.random() * 0.15})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  return { loaf: std({ map: crust, roughness: 0.75 }), plain: std({ color: 0xcf8a44, roughness: 0.7 }), dark: std({ color: 0x8a4d22, roughness: 0.7 }), sesame: std({ color: 0xe4b06a, roughness: 0.7 }) };
});
function loaf() { const m = mesh(new THREE.SphereGeometry(0.1, 18, 12), breadMats().loaf); m.scale.set(1.5, 0.62, 0.9); return m; }
function baguette() { const m = mesh(new THREE.CapsuleGeometry(0.035, 0.42, 6, 12), breadMats().loaf); m.rotation.z = Math.PI / 2; return m; }
function bun(mat) { const m = mesh(new THREE.SphereGeometry(0.06, 14, 10), mat); m.scale.y = 0.62; return m; }
function croissant() {
  const g = new THREE.Group(); const t = new THREE.TorusGeometry(0.06, 0.028, 10, 18, Math.PI * 1.15); const p = t.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); const k = 0.55 + 0.45 * Math.sin(Math.max(0, Math.min(Math.PI, a + 0.08))); const cx = Math.cos(a) * 0.06, cy = Math.sin(a) * 0.06; p.setXYZ(i, cx + (p.getX(i) - cx) * k, cy + (p.getY(i) - cy) * k, p.getZ(i) * k); }
  t.computeVertexNormals(); const m = mesh(t, breadMats().plain); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; g.add(m); return g;
}
function basket(w = 0.5, d = 0.34, h = 0.12) {
  const g = new THREE.Group();
  const weave = ctex(128, 64, (c, W, H) => { c.fillStyle = '#9c6b38'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 16) { c.fillStyle = (x / 16 + y / 8) % 2 ? '#c08a4c' : '#8a5a2c'; c.fillRect(x, y, 15, 7); } }, [4, 1]);
  const mt = std({ map: weave, roughness: 0.9, side: THREE.DoubleSide });
  const base = mesh(rbox(w, 0.03, d, 0.012), mt); base.position.y = 0.015; g.add(base);
  for (const [sw, sd, px, pz] of [[w, 0.02, 0, d / 2], [w, 0.02, 0, -d / 2], [0.02, d, w / 2, 0], [0.02, d, -w / 2, 0]]) { const s = mesh(new THREE.BoxGeometry(sw, h, sd), mt); s.position.set(px, h / 2, pz); g.add(s); }
  const cloth = mesh(new THREE.PlaneGeometry(w * 0.9, d * 0.8), std({ color: 0xf1e6d2, roughness: 1 }), { cast: false }); cloth.rotation.x = -Math.PI / 2; cloth.position.y = 0.035; g.add(cloth);
  return g;
}
export function bakeryStall(B, x, z, ry) {
  const s = stall(B, x, z, ry, { w: 2.3, a: '#b23a3a', b: '#f6e7c8' });
  const T = s.top;
  // 바구니 3개: 식빵 · 바게트 · 크루아상과 동그란 빵
  const b1 = basket(); b1.position.set(-0.72, T, 0.05); s.g.add(b1);
  for (let i = 0; i < 3; i++) { const l = loaf(); l.position.set(-0.86 + i * 0.14, T + 0.08, 0.05 + (i % 2) * 0.04); l.rotation.y = rnd(-0.3, 0.3); s.g.add(l); }
  const b2 = basket(0.55, 0.3); b2.position.set(0, T, -0.1); s.g.add(b2);
  for (let i = 0; i < 4; i++) { const bg = baguette(); bg.position.set(rnd(-0.05, 0.05), T + 0.07 + i * 0.03, -0.2 + i * 0.07); bg.rotation.y = rnd(-0.25, 0.25); s.g.add(bg); }
  const b3 = basket(0.5, 0.34); b3.position.set(0.72, T, 0.05); s.g.add(b3);
  const M = breadMats();
  for (let i = 0; i < 6; i++) { const c = i % 2 ? croissant() : bun([M.plain, M.dark, M.sesame][i % 3]); c.position.set(0.56 + (i % 3) * 0.15, T + 0.06, -0.05 + Math.floor(i / 3) * 0.15); c.rotation.y = rnd(0, 6); s.g.add(c); }
  // 케이크 진열 (유리 덮개)
  const cake = prop(s.g, 'cake', 0.0, 0.25, { hgt: 0.18, y: T }); const cup = prop(s.g, 'cupcake', -0.32, 0.27, { hgt: 0.1, y: T }); prop(s.g, 'donut', 0.3, 0.27, { hgt: 0.05, y: T });
  const dome = mesh(new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.glass(), { cast: false }); dome.position.set(0, T, 0.25); s.g.add(dome);
  // 가격표
  for (const [px, t] of [[-0.72, '식빵 3,000'], [0, '바게트 2,500'], [0.72, '크루아상 2,000']]) { const tag = mesh(new THREE.PlaneGeometry(0.22, 0.08), new THREE.MeshBasicMaterial({ map: ctex(220, 80, (c, w, h) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#5d4037'; c.font = '700 26px sans-serif'; c.textAlign = 'center'; c.fillText(t, w / 2, 52); }) }), { cast: false }); tag.position.set(px, T + 0.05, s.d / 2 + 0.02); tag.rotation.x = -0.4; s.g.add(tag); }
  chalkboard(B, x + Math.cos(ry) * 1.6 + Math.sin(ry) * 0.9, z - Math.sin(ry) * 1.6 + Math.cos(ry) * 0.9, ry - 0.3, ['오늘의 빵', '단팥빵', '우유 식빵', '갓 구움!']);
  return s;
}

/* ---------- 헌책 ---------- */
const spineAtlas = () => once('spines', () => ctex(512, 256, (c, w, h) => {
  const cols = ['#7b2d26', '#1f4e79', '#2e6b4f', '#8a6d1f', '#5b3a6e', '#a1452c', '#304b5e', '#6b5b45', '#9b2f4f', '#3e5f3a'];
  for (let i = 0; i < 16; i++) { const x = i * 32; c.fillStyle = cols[i % cols.length]; c.fillRect(x, 0, 32, h); c.fillStyle = 'rgba(255,230,170,.85)'; c.fillRect(x + 4, 30, 24, 4); c.fillRect(x + 4, h - 40, 24, 4); for (let k = 0; k < 5; k++) c.fillRect(x + 10, 60 + k * 22, 12, 10); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 30, 0, 2, h); }
}));
function bookRow(n, { maxH = 0.26 } = {}) {
  const g = new THREE.Group(); let x = 0;
  for (let i = 0; i < n; i++) {
    const th = rnd(0.03, 0.06), hh = rnd(0.18, maxH), dd = rnd(0.13, 0.17);
    const geo = new THREE.BoxGeometry(th, hh, dd); const u = (i % 16) / 16; const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, u + uv.getX(k) / 16);
    const mats = [std({ color: 0xf2ead8, roughness: 1 }), std({ color: 0xf2ead8, roughness: 1 }), std({ color: 0xe9dfc8 }), std({ color: 0xe9dfc8 }), std({ map: spineAtlas(), roughness: 0.8 }), std({ map: spineAtlas(), roughness: 0.8 })];
    const m = mesh(geo, mats); m.position.set(x + th / 2, hh / 2, 0); m.rotation.z = i === n - 1 ? -0.25 : rnd(-0.03, 0.03); g.add(m); x += th + 0.004;
  }
  g.userData.len = x; return g;
}
export function bookStall(B, x, z, ry) {
  const s = stall(B, x, z, ry, { w: 2.3, a: '#2e5e4e', b: '#efe6cf', cover: 0x3b4a3f });
  const T = s.top;
  // 나무 상자 세 개에 책을 세워 꽂음
  for (const px of [-0.72, 0, 0.72]) {
    const crate = new THREE.Group(); crate.position.set(px, T, 0); s.g.add(crate);
    for (const [w, d, cx, cz] of [[0.62, 0.02, 0, 0.2], [0.62, 0.02, 0, -0.2], [0.02, 0.4, 0.3, 0], [0.02, 0.4, -0.3, 0]]) { const sd = mesh(new THREE.BoxGeometry(w, 0.14, d), MAT.plank()); sd.position.set(cx, 0.07, cz); crate.add(sd); }
    for (const rz of [-0.09, 0.09]) { const row = bookRow(11, { maxH: 0.22 }); while (row.userData.len > 0.56) { const last = row.children.pop(); row.userData.len -= 0.05; } row.position.set(-row.userData.len / 2, 0.012, rz); crate.add(row); }
  }
  // 펼친 책 한 권
  const open = new THREE.Group(); open.position.set(0.0, T + 0.16, 0.33); open.rotation.x = -0.5; s.g.add(open);
  const page = std({ map: ctex(256, 160, (c, w, h) => { c.fillStyle = '#f7f1e3'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,50,40,.55)'; for (let y = 22; y < h - 12; y += 12) { c.fillRect(14, y, w / 2 - 26, 3); c.fillRect(w / 2 + 12, y, w / 2 - 26, 3); } c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(w / 2 - 2, 0, 4, h); }), roughness: 1 });
  for (const s2 of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(0.18, 0.22), page, { cast: false }); p.position.x = s2 * 0.09; p.rotation.y = -s2 * 0.18; open.add(p); }
  chalkboard(B, x + Math.cos(ry) * -1.55 + Math.sin(ry) * 0.9, z + Math.sin(ry) * 1.55 + Math.cos(ry) * 0.9, ry + 0.3, ['두 번째 책장', '한 권 1,000원', '세 권 2,500원']);
  return s;
}

/* ---------- 유리 진열장 ---------- */
export function vitrine(B, x, z, ry, { w = 1.6, d = 0.6, base = 0.8, glassH = 0.55 } = {}) {
  const g = new THREE.Group(); at(g, x, 0, z, ry); B.group.add(g);
  const cab = mesh(rbox(w, base, d, 0.03), std({ color: 0xf2f0ea, roughness: 0.5 })); cab.position.y = base / 2; g.add(cab);
  const trim = mesh(rbox(w + 0.04, 0.04, d + 0.04, 0.015), MAT.darkwood()); trim.position.y = base; g.add(trim);
  const gl = mesh(new THREE.BoxGeometry(w - 0.02, glassH, d - 0.02), MAT.glass(), { cast: false }); gl.position.y = base + glassH / 2 + 0.02; g.add(gl);
  const fm = MAT.black();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.02, glassH, 0.02), fm); p.position.set(sx * (w / 2 - 0.01), base + glassH / 2 + 0.02, sz * (d / 2 - 0.01)); g.add(p); }
  const cap = mesh(new THREE.BoxGeometry(w, 0.02, d), fm); cap.position.y = base + glassH + 0.03; g.add(cap);
  const light = mesh(new THREE.PlaneGeometry(w - 0.1, d - 0.1), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), { cast: false }); light.rotation.x = Math.PI / 2; light.position.y = base + glassH + 0.015; g.add(light);
  g.updateMatrixWorld(true);
  const c = [[-w / 2, -d / 2], [w / 2, d / 2]].map(([lx, lz]) => V(lx, 0, lz).applyMatrix4(g.matrixWorld));
  B.colliders.push([Math.min(c[0].x, c[1].x), Math.max(c[0].x, c[1].x), Math.min(c[0].z, c[1].z), Math.max(c[0].z, c[1].z)]);
  return { g, top: base + 0.02 };
}

/* ---------- 쌓기나무 (모서리 둥근 나무 블록) ---------- */
export function cubeStack(parent, heights, { s = 0.14, x = 0, y = 0, z = 0, colors = [0xe57373, 0x64b5f6, 0xffd54f, 0x81c784, 0xba68c8] } = {}) {
  const geo = once('cube' + s, () => rbox(s * 0.97, s * 0.97, s * 0.97, s * 0.12));
  let k = 0; const R = heights.length, C = heights[0].length;
  heights.forEach((row, r) => row.forEach((hh, c) => { for (let i = 0; i < hh; i++) { const m = mesh(geo, once('cm' + colors[(r + c + i) % colors.length], () => std({ color: colors[(r + c + i) % colors.length], roughness: 0.55 }))); m.position.set(x + (c - (C - 1) / 2) * s, y + s / 2 + i * s, z + (r - (R - 1) / 2) * s); parent.add(m); } }));
}

/* ---------- 줄전구 ---------- */
export function stringLights(B, a, b, { n = 14, sag = 0.35, color = 0xffd9a0 } = {}) {
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(a.clone().lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * sag, 0))); }
  B.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x222222 })));
  const bulb = once('bulbG', () => new THREE.SphereGeometry(0.045, 10, 8)), bm = new THREE.MeshBasicMaterial({ color });
  const glowTex = once('glow', () => ctex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,160,.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
  const sm = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (let i = 1; i < n; i++) { const t = i / n; const p = a.clone().lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * sag - 0.06, 0)); const m = new THREE.Mesh(bulb, bm); m.position.copy(p); B.group.add(m); const sp = new THREE.Sprite(sm); sp.position.copy(p); sp.scale.setScalar(0.24); B.group.add(sp); }
}

/* ---------- 화분 ---------- */
export function planter(B, x, z, { r = 0.22, h = 0.34, color = 0xb5673d, plant = 'bush', ph = 0.6 } = {}) {
  const pts = [V(0, 0, 0), V(r * 0.72, 0, 0), V(r, h * 0.92, 0), V(r * 1.08, h * 0.95, 0), V(r * 1.08, h, 0), V(r * 0.9, h, 0)].map(p => new THREE.Vector2(p.x, p.y));
  const pot = mesh(new THREE.LatheGeometry(pts, 20), std({ color, roughness: 0.85 })); pot.position.set(x, 0, z); B.group.add(pot);
  const soil = mesh(new THREE.CircleGeometry(r * 0.9, 16), std({ color: 0x3b2a1e, roughness: 1 }), { cast: false }); soil.rotation.x = -Math.PI / 2; soil.position.set(x, h - 0.03, z); B.group.add(soil);
  if (plant) prop(B.group, plant, x, z, { hgt: ph, y: h - 0.04, ry: rnd(0, 6) });
}

/* ---------- 옥상 물탱크 ---------- */
export function waterTank(B, x, z, { r = 1.05, h = 1.8 } = {}) {
  const g = new THREE.Group(); at(g, x, 0, z); B.group.add(g);
  const steel = std({ color: 0x5f8fa8, metalness: 0.45, roughness: 0.45 });
  const shell = mesh(new THREE.CylinderGeometry(r, r, h, 32, 1), steel); shell.position.y = 0.55 + h / 2; g.add(shell);
  for (let i = 0; i <= 4; i++) { const band = mesh(new THREE.TorusGeometry(r + 0.012, 0.022, 6, 40), MAT.metal()); band.rotation.x = Math.PI / 2; band.position.y = 0.58 + i * h / 4.1; g.add(band); }
  const lid = mesh(new THREE.ConeGeometry(r * 1.02, 0.3, 32), steel); lid.position.y = 0.55 + h + 0.15; g.add(lid);
  const hatch = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), MAT.metal()); hatch.position.set(0.2, 0.55 + h + 0.22, 0.25); g.add(hatch);
  // 받침대
  for (const [px, pz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const l = mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), MAT.black()); l.position.set(px, 0.275, pz); g.add(l); }
  for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(1.5, 0.08, 0.1), MAT.black()); b.position.set(0, 0.5, s * 0.7); g.add(b); const b2 = b.clone(); b2.rotation.y = Math.PI / 2; b2.position.set(s * 0.7, 0.5, 0); g.add(b2); }
  // 사다리
  const lad = new THREE.Group(); lad.position.set(0, 0, r + 0.08); g.add(lad);
  for (const s of [-1, 1]) { const rail = mesh(new THREE.CylinderGeometry(0.018, 0.018, h + 0.6, 6), MAT.metal()); rail.position.set(s * 0.18, (h + 0.6) / 2, 0); lad.add(rail); }
  for (let i = 0; i < 8; i++) { const rung = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), MAT.metal()); rung.rotation.z = Math.PI / 2; rung.position.y = 0.3 + i * 0.27; lad.add(rung); }
  // 배관
  const pipe = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), MAT.metal()); pipe.rotation.z = Math.PI / 2; pipe.position.set(-r - 0.4, 0.35, 0); g.add(pipe);
  const elbow = mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 12, Math.PI / 2), MAT.metal()); elbow.position.set(-r + 0.05, 0.5, 0); elbow.rotation.z = -Math.PI / 2; g.add(elbow);
  B.colliders.push([x - r - 0.1, x + r + 0.1, z - r - 0.1, z + r + 0.25]);
  return g;
}

/* ---------- 실외기 ---------- */
export function acUnit(B, x, z, ry = 0) {
  const g = new THREE.Group(); at(g, x, 0, z, ry); B.group.add(g);
  const body = mesh(rbox(0.9, 0.66, 0.36, 0.04), std({ color: 0xe8eaec, roughness: 0.5 })); body.position.y = 0.4; g.add(body);
  const grille = mesh(new THREE.CircleGeometry(0.24, 32), std({ map: ctex(128, 128, (c, w, h) => { c.fillStyle = '#3a3f44'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9aa2a8'; c.lineWidth = 3; for (let r = 10; r < 64; r += 9) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(0, 64); c.lineTo(w, 64); c.moveTo(64, 0); c.lineTo(64, h); c.stroke(); }), roughness: 0.6 }), { cast: false });
  grille.position.set(-0.12, 0.4, 0.181); g.add(grille);
  const fan = new THREE.Group(); fan.position.set(-0.12, 0.4, 0.15); g.add(fan);
  for (let k = 0; k < 4; k++) { const bl = mesh(new THREE.BoxGeometry(0.06, 0.2, 0.01), MAT.black()); bl.position.y = 0.1; const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 2; piv.add(bl); bl.rotation.y = 0.5; fan.add(piv); }
  for (let i = 0; i < 6; i++) { const v = mesh(new THREE.BoxGeometry(0.2, 0.012, 0.01), MAT.black()); v.position.set(0.28, 0.24 + i * 0.06, 0.182); g.add(v); }
  for (const s of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.06, 0.08, 0.4), MAT.black()); f.position.set(s * 0.36, 0.04, 0); g.add(f); }
  const hose = mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 16, Math.PI), std({ color: 0xd0d0d0 })); hose.position.set(0.45, 0.35, 0); hose.rotation.y = Math.PI / 2; g.add(hose);
  B.colliders.push([x - 0.5, x + 0.5, z - 0.25, z + 0.25]);
  return fan;
}

/* ---------- 빨랫줄 ---------- */
export function laundry(B, a, b, colors) {
  for (const p of [a, b]) { const pole = mesh(new THREE.CylinderGeometry(0.03, 0.035, p.y + 0.05, 8), MAT.metal()); pole.position.set(p.x, (p.y + 0.05) / 2, p.z); B.group.add(pole); }
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(a.clone().lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * 0.12, 0))); }
  B.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd7dde2 })));
  const cloths = [];
  colors.forEach((c, i) => {
    const t = (i + 1) / (colors.length + 1); const p = a.clone().lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * 0.12, 0));
    const w = rnd(0.45, 0.7), hh = rnd(0.5, 0.75); const geo = new THREE.PlaneGeometry(w, hh, 8, 8); const pp = geo.attributes.position;
    for (let k = 0; k < pp.count; k++) pp.setZ(k, Math.sin(pp.getX(k) * 9) * 0.02 + (0.5 - pp.getY(k) / hh) * 0.05);
    geo.computeVertexNormals(); geo.translate(0, -hh / 2, 0);
    const m = mesh(geo, std({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
    m.position.copy(p); m.lookAt(p.clone().add(V(-(b.z - a.z), 0, b.x - a.x))); B.group.add(m); cloths.push(m);
    for (const s of [-1, 1]) { const pin = mesh(new THREE.BoxGeometry(0.02, 0.06, 0.02), std({ color: 0xffcc80 })); pin.position.copy(p).add(V(0, 0.01, 0)); pin.position.x += s * w * 0.35 * (b.x - a.x) / a.distanceTo(b); pin.position.z += s * w * 0.35 * (b.z - a.z) / a.distanceTo(b); B.group.add(pin); }
  });
  B.updaters.push((dt, t) => cloths.forEach((m, i) => { m.rotation.x = Math.sin(t * 1.3 + i) * 0.08; }));
}

/* ---------- 망원경 ---------- */
export function telescope(B, x, z, ry = 0) {
  const g = new THREE.Group(); at(g, x, 0, z, ry); B.group.add(g);
  const white = std({ color: 0xf2f4f5, metalness: 0.2, roughness: 0.3 });
  const head = new THREE.Group(); head.position.y = 1.18; g.add(head);
  const tube = mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.95, 24), white); tube.rotation.z = 1.0; head.add(tube);
  const dew = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 24, 1, true), MAT.black()); dew.position.set(-Math.sin(1.0) * 0.55, Math.cos(1.0) * 0.55, 0); dew.rotation.z = 1.0; head.add(dew);
  const lens = mesh(new THREE.CircleGeometry(0.085, 20), std({ color: 0x1a2a4a, metalness: 0.9, roughness: 0.1 })); lens.position.copy(dew.position).multiplyScalar(1.02); lens.rotation.set(0, -Math.PI / 2, 1.0 - Math.PI / 2); head.add(lens);
  const finder = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 10), MAT.black()); finder.rotation.z = 1.0; finder.position.set(0.0, 0.1, 0.1); head.add(finder);
  const eye = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 10), MAT.black()); eye.position.set(Math.sin(1.0) * 0.5, -Math.cos(1.0) * 0.5 + 0.05, 0); head.add(eye);
  const mount = mesh(rbox(0.12, 0.14, 0.12, 0.02), MAT.black()); mount.position.y = 1.08; g.add(mount);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const leg = mesh(new THREE.CylinderGeometry(0.016, 0.02, 1.15, 8), MAT.metal()); leg.position.set(Math.cos(a) * 0.22, 0.52, Math.sin(a) * 0.22); leg.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38); g.add(leg); }
  const tray = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.015, 3), MAT.black()); tray.position.y = 0.55; g.add(tray);
  B.colliders.push([x - 0.35, x + 0.35, z - 0.35, z + 0.35]);
}

/* ---------- 폭풍·침수 (6장) ---------- */
// 비줄기: 선분 묶음 하나, 카메라와 상관없이 일정 구역에 내림
export function rainFx(B, { x0 = -30, x1 = 30, z0 = -18, z1 = 20, top = 22, n = 2600, opacity = 0.36 } = {}) {
  const pos = new Float32Array(n * 6), spd = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = rnd(x0, x1), y = rnd(0, top), z = rnd(z0, z1); pos.set([x, y, z, x + 0.06, y - 0.7, z + 0.03], i * 6); spd[i] = rnd(16, 24); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4dd, transparent: true, opacity, depthWrite: false })); rain.frustumCulled = false; B.group.add(rain);
  B.updaters.push((dt) => { const a = g.attributes.position.array; for (let i = 0; i < n; i++) { const o = i * 6, dy = spd[i] * dt; a[o + 1] -= dy; a[o + 4] -= dy; if (a[o + 4] < 0) { a[o + 1] += top; a[o + 4] += top; } } g.attributes.position.needsUpdate = true; });
  return rain;
}
// 번개: 먼 곳의 강한 빛 + 반구광 밝히기
export function lightningFx(B, L, { base = 0.8, every = [5, 11], pos = V(-10, 40, -30) } = {}) {
  const flash = new THREE.PointLight(0xdfe9ff, 0, 140, 1.1); flash.position.copy(pos); B.group.add(flash);
  let next = 3, dbl = 0;
  const api = { strike() { flash.intensity = 1100; dbl = 0.12; } };
  B.updaters.push((dt, t) => {
    if (t > next) { next = t + rnd(every[0], every[1]); api.strike(); api.onStrike?.(); }
    if (dbl > 0) { dbl -= dt; if (dbl <= 0) flash.intensity = Math.max(flash.intensity, 700); }
    flash.intensity *= Math.pow(0.015, dt);
    if (L?.hemi) L.hemi.intensity = base + flash.intensity / 1100 * 1.1;
  });
  return api;
}
// 흐르는 물: 잘게 나눈 평면을 사인파로 출렁이게
export function floodWater(B, { w = 90, d = 16, x = 0, z = 0, y = 0.42, color = 0x3d3a2b, seg = [90, 18], walls = null } = {}) {
  // 흙탕물: 도로 선이 비치지 않을 만큼 탁하게, 잔물결 노멀맵으로 불빛이 번쩍이게
  const nrm = once('ripN', () => { const t = ctex(256, 256, (g, W, H) => {
    const img = g.createImageData(W, H); const hgt = new Float32Array(W * H);
    for (let k = 0; k < 7; k++) { const fx = (1 + k * 2) * Math.PI * 2 / W, fy = (2 + k * 3) * Math.PI * 2 / H, ph = Math.random() * 6; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) hgt[j * W + i] += Math.sin(i * fx + j * fy * 0.6 + ph) / (k + 1); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = hgt[j * W + i], dx = hgt[j * W + (i + 1) % W] - a, dy = hgt[((j + 1) % H) * W + i] - a, o = (j * W + i) * 4; img.data[o] = 128 + dx * 90; img.data[o + 1] = 128 + dy * 90; img.data[o + 2] = 255; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0);
  }); t.colorSpace = THREE.NoColorSpace; return t; });
  nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(w / 6, d / 6);
  const g = new THREE.PlaneGeometry(w, d, seg[0], seg[1]); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.94, normalMap: nrm, normalScale: new THREE.Vector2(0.45, 0.45), depthWrite: false });
  const water = new THREE.Mesh(g, m); water.position.set(x, y, z); water.receiveShadow = true; water.renderOrder = 2; B.group.add(water);
  const p = g.attributes.position, base = Float32Array.from(p.array);
  // 빗방울 동심원 (인스턴스 하나로)
  const N = 70, ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.7, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.22, depthWrite: false }), N);
  ring.renderOrder = 3; ring.frustumCulled = false; B.group.add(ring);
  const drops = Array.from({ length: N }, () => ({ x: x + rnd(-w / 2, w / 2), z: z + rnd(-d / 2, d / 2), t: rnd(0, 1), sp: rnd(0.9, 1.5) }));
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  // 물이 벽·모래주머니에 닿는 자리: 거품 띠 + 벽의 젖은 띠
  if (walls) for (const wz of walls) {
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8dccf, transparent: true, opacity: 0.18, depthWrite: false }));
    foam.position.set(x, y + 0.03, wz - Math.sign(wz) * 0.2); foam.renderOrder = 3; B.group.add(foam);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.0), new THREE.MeshBasicMaterial({ color: 0x0c0d0a, transparent: true, opacity: 0.45, depthWrite: false, map: once('wetBand', () => ctex(16, 64, (g2, W2, H2) => { const gr = g2.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,.8)'); gr.addColorStop(1, '#fff'); g2.fillStyle = gr; g2.fillRect(0, 0, W2, H2); })) }));
    wet.position.set(x, y + 0.2, wz - Math.sign(wz) * 0.02); if (wz > 0) wet.rotation.y = Math.PI; B.group.add(wet);
  }
  B.updaters.push((dt, t) => {
    for (let i = 0; i < p.count; i++) { const bx = base[i * 3], bz = base[i * 3 + 2]; p.array[i * 3 + 1] = Math.sin(bx * 0.55 + t * 1.6) * 0.05 + Math.sin(bz * 1.3 - t * 2.1 + bx * 0.2) * 0.035; } p.needsUpdate = true;
    nrm.offset.set(t * 0.02, t * 0.035);
    for (let i = 0; i < N; i++) { const dr = drops[i]; dr.t += dt * dr.sp; if (dr.t > 1) { dr.t = 0; dr.x = x + rnd(-w / 2, w / 2); dr.z = z + rnd(-d / 2, d / 2); } const r = 0.05 + dr.t * 0.45; ps.set(dr.x, y + 0.04, dr.z); sc.set(r, 1, r); mtx.compose(ps, q, sc); ring.setMatrixAt(i, mtx); }
    ring.instanceMatrix.needsUpdate = true; ring.material.opacity = 0.22;
  });
  return water;
}
// 모래주머니 벽: 납작한 둥근 자루를 벽돌처럼 엇갈려 쌓음
export function sandbags(B, x, z, ry, { len = 2.4, rows = 3 } = {}) {
  const g = at(new THREE.Group(), x, 0, z, ry); B.group.add(g);
  const geo = once('sbag', () => { const b = new RoundedBoxGeometry(0.62, 0.2, 0.36, 4, 0.09); return b; });
  const mats = once('sbagm', () => [0xb39b72, 0xa68c63, 0xc0a97f].map(c => std({ color: c, roughness: 0.95 })));
  for (let r = 0; r < rows; r++) { const n = Math.floor(len / 0.6) - (r % 2); for (let i = 0; i < n; i++) { const m = mesh(geo, mats[(i + r) % 3]); m.position.set(-len / 2 + 0.31 + i * 0.6 + (r % 2) * 0.3, 0.1 + r * 0.19, rnd(-0.02, 0.02)); m.rotation.y = rnd(-0.06, 0.06); m.scale.y = rnd(0.9, 1.1); g.add(m); } }
  { const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), hw = (len * c + 0.4 * sn) / 2, hd = (len * sn + 0.4 * c) / 2; B.colliders.push([x - hw, x + hw, z - hd, z + hd]); }
  return g;
}
// 깜빡이는 경광등
export function beacon(B, x, y, z, color = 0xff6d00, hz = 1.4) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); B.group.add(m);
  const l = new THREE.PointLight(color, 0, 9, 2); l.position.set(x, y + 0.1, z); B.group.add(l);
  const ph = rnd(0, 6);
  B.updaters.push((dt, t) => { const on = Math.sin(t * hz * Math.PI * 2 + ph) > 0.2; l.intensity = on ? 9 : 0; m.material.color.setHex(on ? color : 0x331a00); });
  return m;
}
