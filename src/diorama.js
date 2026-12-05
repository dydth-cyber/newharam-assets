// 세계 지형관 전시 모형: 높이 지도로 깎은 땅 + 물 + 마을·논·나무·배 + 이름표
import { THREE, QUALITY } from './engine.js';
import { textTexture } from './maps.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 부드러운 잡음
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
const C = hex => new THREE.Color(hex);
const lerpC = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

// 땅 조각: hFn(u,v) → 높이(m), cFn(u,v,h,slope) → 색
function terrain(w, d, seg, hFn, cFn) {
  const g = new THREE.PlaneGeometry(w, d, seg, Math.round(seg * d / w)); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getZ(i) / d + 0.5; p.setY(i, hFn(u, v)); }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getZ(i) / d + 0.5; const c = cFn(u, v, p.getY(i), 1 - n.getY(i)); cols.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  // 옆면(흙 단면)
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: false }));
  m.receiveShadow = true; m.castShadow = false;
  return m;
}
function sides(w, d, H, n = 80, color = 0x6d4c33, bottom = -0.12) { // 땅 높이를 따라 만든 옆면
  const pos = [];
  const edge = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [x1, z1, h1] = pts[i], [x2, z2, h2] = pts[i + 1]; pos.push(x1, bottom, z1, x2, bottom, z2, x2, h2, z2, x1, bottom, z1, x2, h2, z2, x1, h1, z1); } };
  const line = (f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  edge(line(t => [(t - 0.5) * w, d / 2, H(t, 1)])); edge(line(t => [(0.5 - t) * w, -d / 2, H(1 - t, 0)])); edge(line(t => [w / 2, (0.5 - t) * d, H(1, 1 - t)])); edge(line(t => [-w / 2, (t - 0.5) * d, H(0, t)]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }));
}
function skirt(w, d, h, color = 0x6d4c33) { // 모형 테두리 단면
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  for (const [sx, sz, ww, dd] of [[0, d / 2, w, 0.03], [0, -d / 2, w, 0.03], [w / 2, 0, 0.03, d], [-w / 2, 0, 0.03, d]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(ww, h, dd), mat); b.position.set(sx, -h / 2 + 0.02, sz); g.add(b); }
  return g;
}
function water(w, d, color = 0x2f8fd0, opacity = 0.82) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.15, transparent: true, opacity, emissive: color, emissiveIntensity: 0.12 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
// 작은 것들 여러 개 (InstancedMesh)
function many(geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, mat, list.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach(([x, y, z, s = 1, ry = 0, col], i) => { q.setFromAxisAngle(V(0, 1, 0), ry); m4.compose(V(x, y, z), q, V(s, s, s)); im.setMatrixAt(i, m4); if (col != null) { c.set(col); im.setColorAt(i, c); } });
  im.castShadow = QUALITY.shadows; im.receiveShadow = true; return im;
}
function treeGeo() { const top = new THREE.ConeGeometry(0.05, 0.13, 7); top.translate(0, 0.11, 0); const trunk = new THREE.CylinderGeometry(0.008, 0.01, 0.06, 5); trunk.translate(0, 0.03, 0); return mergeTwo(top, trunk); }
function roundTreeGeo() { const top = new THREE.IcosahedronGeometry(0.055, 0); top.translate(0, 0.09, 0); const trunk = new THREE.CylinderGeometry(0.008, 0.01, 0.05, 5); trunk.translate(0, 0.025, 0); return mergeTwo(top, trunk); }
function addHouses(G, list) {
  const b = new THREE.BoxGeometry(0.07, 0.05, 0.055); b.translate(0, 0.025, 0);
  const r = new THREE.ConeGeometry(0.058, 0.04, 4); r.rotateY(Math.PI / 4); r.translate(0, 0.07, 0);
  G.add(many(b, new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.8 }), list.map(a => [...a.slice(0, 5), 0xffffff])));
  G.add(many(r, new THREE.MeshStandardMaterial({ roughness: 0.7 }), list));
}
function mergeTwo(a, b) { const g = new THREE.BufferGeometry(); const A = a.toNonIndexed(), Bn = b.toNonIndexed(); const pos = new Float32Array([...A.attributes.position.array, ...Bn.attributes.position.array]); const nor = new Float32Array([...A.attributes.normal.array, ...Bn.attributes.normal.array]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); const cols = new Float32Array(pos.length); const ca = A.attributes.position.count; for (let i = 0; i < pos.length / 3; i++) { const c = i < ca ? [1, 1, 1] : [0.45, 0.32, 0.22]; cols.set(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); return g; }
// 모형 위 이름표 (핀)
function pin(text, color = '#1d3557') {
  const g = new THREE.Group();
  const tex = textTexture([{ t: text, size: 84, color: '#ffffff' }], { w: 512, h: 160, bg: color });
  const w = 0.22 + text.length * 0.11;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); plate.position.y = 0.5; g.add(plate);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5), new THREE.MeshStandardMaterial({ color: 0xffffff })); stick.position.y = 0.17; g.add(stick);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color })); g.add(dot);
  return g;
}

/* ================= 하천 주변 모형 ================= */
export function riverDiorama(w = 5, d = 3.4) {
  const G = new THREE.Group();
  // 강 줄기 (u: 0~1 왼→오, 상류는 왼쪽 산지)
  const riverZ = u => Math.sin(u * Math.PI * 1.6 + 0.4) * 0.22 + (u - 0.5) * 0.12; // v 좌표(0~1)에서 강의 중심
  const H = (u, v) => {
    const dz = Math.abs(v - (0.5 + riverZ(u)));
    const valley = Math.min(1, Math.max(0, (dz - 0.07) / 0.28)); // 강에서 멀수록 높아짐
    const hills = fbm(u * 5 + 3, v * 4 + 1) * 0.32 * valley * valley + valley * 0.05;
    const upstream = Math.max(0, 0.35 - u) * 0.9 * valley; // 왼쪽 상류는 산지
    const bed = dz < 0.055 ? -0.035 * (1 - dz / 0.055) : 0;
    return 0.02 + hills + upstream + bed;
  };
  const deep = C(0x6b8f4e), field1 = C(0x9ccc65), field2 = C(0xd4c35c), forest = C(0x3f6f3a), rock = C(0x8d8479), snow = C(0xf2f2f2), sand = C(0xc9b78f);
  const col = (u, v, h, slope) => {
    const dz = Math.abs(v - (0.5 + riverZ(u)));
    if (dz < 0.075) return sand;
    if (h < 0.075) { const k = (Math.floor(u * 22) + Math.floor(v * 14)) % 3; return k === 0 ? field2 : lerpC(field1, deep, hash(Math.floor(u * 22), Math.floor(v * 14)) * 0.5); } // 논밭 조각
    if (h > 0.38) return lerpC(rock, snow, (h - 0.38) / 0.12);
    return lerpC(forest, rock, slope * 2.2);
  };
  const land = terrain(w, d, 120, H, col); G.add(land, sides(w, d, H));
  const wat = water(w - 0.01, d - 0.01, 0x2f86c9, 0.88); wat.position.y = 0.012; G.add(wat);
  // 나무 (언덕)
  const trees = [];
  for (let i = 0; i < 260; i++) { const u = Math.random(), v = Math.random(); const h = H(u, v); if (h < 0.09 || h > 0.36) continue; trees.push([(u - 0.5) * w, h, (v - 0.5) * d, 0.7 + Math.random() * 0.6, Math.random() * 6, Math.random() < 0.5 ? 0x2f6b34 : 0x3d7f3a]); }
  G.add(many(treeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), trees));
  // 마을 (강가 평야)
  const houses = [], roofs = [0xc0392b, 0x2e86de, 0xe67e22, 0x7f8c8d];
  for (let i = 0; i < 160 && houses.length < 46; i++) { const u = 0.35 + Math.random() * 0.6, v = Math.random(); const dz = Math.abs(v - (0.5 + riverZ(u))); if (dz < 0.09 || dz > 0.2) continue; if (H(u, v) > 0.08) continue; houses.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 0.9 + Math.random() * 0.4, Math.random() * 3, roofs[i % 4]]); }
  addHouses(G, houses);
  // 강 하류 도시 (높은 건물)
  const city = []; for (let i = 0; i < 18; i++) { const u = 0.86 + Math.random() * 0.12, v = 0.5 + riverZ(u) + (Math.random() < 0.5 ? -1 : 1) * (0.11 + Math.random() * 0.12); if (v < 0.03 || v > 0.97) continue; city.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 0.6 + Math.random(), 0, [0xb0bec5, 0x90a4ae, 0xcfd8dc][i % 3]]); }
  const bg = new THREE.BoxGeometry(0.08, 0.22, 0.08); bg.translate(0, 0.11, 0); G.add(many(bg, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }), city));
  // 다리 2개, 배
  for (const u of [0.55, 0.78]) { const v = 0.5 + riverZ(u); const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.36), new THREE.MeshStandardMaterial({ color: 0x9e9e9e })); br.position.set((u - 0.5) * w, 0.04, (v - 0.5) * d); G.add(br); }
  const boatG = new THREE.BoxGeometry(0.12, 0.02, 0.04); boatG.translate(0, 0.01, 0);
  G.add(many(boatG, new THREE.MeshStandardMaterial({ color: 0xffffff }), [0.62, 0.7, 0.92].map(u => [(u - 0.5) * w, 0.013, (0.5 + riverZ(u) - 0.5) * d, 1, -Math.atan(Math.cos(u * Math.PI * 1.6 + 0.4) * 0.22 * Math.PI * 1.6 * d / w), 0xffffff])));
  // 이름표
  const pins = [['강', 0.6, 0.5 + riverZ(0.6), '#1565c0'], ['논과 밭', 0.47, 0.5 + riverZ(0.47) + 0.2, '#2e7d32'], ['마을', 0.7, 0.5 + riverZ(0.7) - 0.15, '#c0392b'], ['도시', 0.92, 0.5 + riverZ(0.92) + 0.2, '#455a64'], ['산지(상류)', 0.1, 0.25, '#5d4037']];
  for (const [t, u, v, c] of pins) { const p = pin(t, c); p.position.set((u - 0.5) * w, H(u, v), (v - 0.5) * d); G.add(p); }
  G.userData.update = (dt, t) => { wat.material.emissiveIntensity = 0.12 + Math.sin(t * 1.6) * 0.03; };
  return G;
}

/* ================= 해안 모형: 갯벌 | 모래 해안 ================= */
export function coastDiorama(w = 5, d = 3.4) {
  const G = new THREE.Group();
  // v=0 쪽(뒤)이 바다, v=1 쪽(앞)이 육지. u<0.5 갯벌, u>0.5 모래 해안 + 오른쪽 끝 바위 절벽
  const shore = u => 0.42 + Math.sin(u * 7) * 0.03 + (u < 0.5 ? 0.06 : -0.04);
  const H = (u, v) => {
    const s = shore(u), land = (v - s);
    if (u < 0.5) { // 갯벌: 썰물 때 드러난 넓고 평평한 진흙, 구불구불한 물골
      if (v < 0.13) return -0.03;
      if (land < 0) { const ch = Math.abs(Math.sin(u * 18 + v * 9) * 0.04 + Math.sin(u * 7 + 1) * 0.03 - (v - 0.13) * 0.0) ; const channel = Math.abs((v - 0.13 - (s - 0.13) * 0.5) - Math.sin(u * 16) * 0.06) < 0.018 || Math.abs(u - 0.18 - Math.sin(v * 20) * 0.02) < 0.012; return channel ? -0.016 : 0.004 + fbm(u * 30, v * 30, 2) * 0.006; }
      return 0.008 + land * 0.12 + (land > 0.2 ? fbm(u * 4, v * 4) * 0.25 * (land - 0.2) * 3 : 0);
    }
    const beach = land < 0 ? -0.03 + land * 0.15 : land * 0.12 + (land > 0.16 ? (land - 0.16) * 0.9 : 0);
    const cliff = u > 0.86 ? Math.max(0, (u - 0.86) / 0.14) * 0.42 * Math.min(1, Math.max(0, v - 0.08) * 3) + fbm(u * 20, v * 20) * 0.06 * (u - 0.86) * 7 : 0;
    return beach + Math.max(0, cliff);
  };
  const mud = C(0x6a5843), mudWet = C(0x4d4033), sandC = C(0xead7a6), sandWet = C(0xc8b385), grass = C(0x6e9b4f), rock = C(0x857d74), pine = C(0x3d6b3a);
  const col = (u, v, h, slope) => {
    const land = v - shore(u);
    if (u > 0.86 && h > 0.06) return lerpC(rock, C(0x6d665f), slope);
    if (u < 0.5) { if (v < 0.13) return mudWet; if (land < 0.02) return lerpC(mudWet, mud, fbm(u * 40, v * 40, 2) * 0.8); if (land < 0.12) return mud; return lerpC(grass, pine, fbm(u * 6, v * 6)); }
    if (land < 0.01) return sandWet; if (land < 0.18) return sandC; return lerpC(grass, pine, fbm(u * 6, v * 6) + 0.2);
  };
  const land = terrain(w, d, 130, H, col); G.add(land, sides(w, d, (u, v) => Math.max(H(u, v), -0.006)));
  const sea = water(w - 0.01, d - 0.01, 0x1f6fa8, 0.86); sea.position.y = -0.006; G.add(sea);
  // 밀려오는 파도 (모래 해안 앞 흰 거품)
  const foamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false });
  const foams = []; for (let k = 0; k < 2; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.4, 0.03), foamM.clone()); f.rotation.x = -Math.PI / 2; G.add(f); foams.push(f); }
  // 갯벌: 양식장 말뚝 줄, 작은 배
  const posts = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) { const u = 0.05 + k * 0.03, v = 0.2 + r * 0.06; posts.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 1, 0, 0x3e2b1f]); }
  const postG = new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4); postG.translate(0, 0.04, 0);
  G.add(many(postG, new THREE.MeshStandardMaterial({ color: 0xffffff }), posts));
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xf0e0b0 }); for (let r = 0; r < 4; r++) { const v = 0.2 + r * 0.06; const rope = new THREE.Mesh(new THREE.BoxGeometry(0.4 * w * 0.97, 0.004, 0.004), ropeM); rope.position.set((0.245 - 0.5) * w, H(0.25, v) + 0.06, (v - 0.5) * d); G.add(rope); }
  // 갯벌 사람(작은 점) — 조개 캐기
  const ppl = []; for (let i = 0; i < 9; i++) { const u = 0.08 + Math.random() * 0.35, v = shore(u) - 0.02 - Math.random() * 0.1; ppl.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 1, 0, [0xff7043, 0xffee58, 0x42a5f5][i % 3]]); }
  const pg = new THREE.CapsuleGeometry(0.008, 0.02, 2, 6); pg.translate(0, 0.02, 0);
  G.add(many(pg, new THREE.MeshStandardMaterial({ color: 0xffffff }), ppl));
  // 어촌 집, 해변 호텔, 소나무
  const houses = []; for (let i = 0; i < 12; i++) { const u = 0.05 + Math.random() * 0.4, v = 0.78 + Math.random() * 0.18; houses.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 1, Math.random() * 3, [0xc0392b, 0x2e86de, 0x16a085][i % 3]]); }
  addHouses(G, houses);
  const hotels = []; for (let i = 0; i < 5; i++) { const u = 0.56 + i * 0.06, v = 0.86; hotels.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 1 + (i % 2) * 0.5, 0, [0xeceff1, 0xffe0b2][i % 2]]); }
  const hg = new THREE.BoxGeometry(0.16, 0.2, 0.1); hg.translate(0, 0.1, 0); G.add(many(hg, new THREE.MeshStandardMaterial({ roughness: 0.5 }), hotels));
  const pines = []; for (let i = 0; i < 70; i++) { const u = 0.52 + Math.random() * 0.34, v = 0.72 + Math.random() * 0.12; pines.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 0.8 + Math.random() * 0.4, Math.random() * 6, 0x2f6034]); }
  G.add(many(treeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), pines));
  // 파라솔
  const umb = []; const umbCol = [0xff7043, 0x42a5f5, 0xffee58, 0x66bb6a, 0xec407a];
  for (let i = 0; i < 16; i++) { const u = 0.55 + Math.random() * 0.28, v = shore(u) + 0.04 + Math.random() * 0.1; umb.push([(u - 0.5) * w, H(u, v), (v - 0.5) * d, 1, 0, umbCol[i % 5]]); }
  const ug = new THREE.ConeGeometry(0.05, 0.025, 10); ug.translate(0, 0.07, 0); const ust = new THREE.CylinderGeometry(0.003, 0.003, 0.07, 4); ust.translate(0, 0.035, 0);
  G.add(many(ug, new THREE.MeshStandardMaterial({ roughness: 0.6 }), umb)); G.add(many(ust, new THREE.MeshStandardMaterial({ color: 0xffffff }), umb.map(a => [...a.slice(0, 5), 0xffffff])));
  // 가운데 경계선 + 이름표
  const div = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.5, d), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); div.position.set(0, 0.25, 0); G.add(div);
  const pins = [['갯벌', 0.25, shore(0.25) - 0.08, '#6d4c41'], ['양식장', 0.12, 0.26, '#00838f'], ['모래 해안', 0.7, shore(0.7) + 0.06, '#c49000'], ['해수욕장·관광', 0.62, 0.86, '#ef6c00'], ['바다', 0.5, 0.08, '#1565c0'], ['바위 절벽', 0.94, 0.55, '#616161']];
  for (const [t, u, v, c] of pins) { const p = pin(t, c); p.position.set((u - 0.5) * w, Math.max(0, H(u, v)), (v - 0.5) * d); G.add(p); }
  G.userData.update = (dt, t) => {
    foams.forEach((f, k) => { const ph = (t * 0.25 + k * 0.5) % 1; const u = 0.7; const v = shore(u) - 0.06 + ph * 0.06; f.position.set((u - 0.5) * w, 0.004, (v - 0.5) * d); f.material.opacity = Math.sin(ph * Math.PI) * 0.75; });
    sea.material.emissiveIntensity = 0.1 + Math.sin(t * 1.3) * 0.03;
  };
  return G;
}

/* ================= 산지 모형 ================= */
export function mountainDiorama(w = 3, d = 2.4) {
  const G = new THREE.Group();
  const peaks = [[0.3, 0.45, 0.55], [0.62, 0.35, 0.7], [0.8, 0.65, 0.45]];
  const H = (u, v) => { let h = 0.02; for (const [pu, pv, ph] of peaks) { const r = Math.hypot(u - pu, v - pv); h = Math.max(h, ph * Math.exp(-r * r * 22)); } return h + fbm(u * 8, v * 8) * 0.08; };
  const col = (u, v, h, slope) => h > 0.45 ? C(0xf5f5f5) : h > 0.3 ? lerpC(C(0x8d8479), C(0xf5f5f5), (h - 0.3) * 5 * (1 - slope)) : lerpC(C(0x3f6f3a), C(0x8d8479), slope * 1.8 + h);
  G.add(terrain(w, d, 90, H, col), sides(w, d, H));
  const trees = []; for (let i = 0; i < 140; i++) { const u = Math.random(), v = Math.random(), h = H(u, v); if (h > 0.26) continue; trees.push([(u - 0.5) * w, h, (v - 0.5) * d, 0.8 + Math.random() * 0.5, 0, 0x2e5f33]); }
  G.add(many(treeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), trees));
  const p = pin('높은 산지', '#5d4037'); p.position.set((0.62 - 0.5) * w, H(0.62, 0.35), (0.35 - 0.5) * d); G.add(p);
  return G;
}
