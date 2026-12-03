// 장소: 넥서스 공장 교육실 / 뉴하람 순환센터
import { THREE, QUALITY } from './engine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FONT = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// 글자 판 (간판·화면)
export function textTexture(lines, { w = 1024, h = 512, bg = '#0e1621', fg = '#e8f2ff', size = 64, align = 'center', accent = null, pad = 48, weight = 700 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const draw = (ls) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (accent) { g.fillStyle = accent; g.fillRect(0, 0, w, 10); }
    g.fillStyle = fg; g.textBaseline = 'middle';
    const arr = Array.isArray(ls) ? ls : [ls];
    const lh = size * 1.35, top = h / 2 - (arr.length - 1) * lh / 2;
    arr.forEach((l, i) => {
      const s = typeof l === 'string' ? { t: l } : l;
      g.font = `${s.weight || weight} ${s.size || size}px ${FONT}`; g.fillStyle = s.color || fg; g.textAlign = s.align || align;
      g.fillText(s.t, (s.align || align) === 'left' ? pad : w / 2, top + i * lh);
    });
  };
  draw(lines);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = (ls) => { draw(ls); t.needsUpdate = true; };
  return t;
}

function stripes(c1, c2, n = 8, w = 256) {
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * w / n, w, w / n); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function noiseTex(base, varAmt = 18, w = 256, cell = 4) {
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d');
  const col = new THREE.Color(base);
  for (let y = 0; y < w; y += cell) for (let x = 0; x < w; x += cell) {
    const v = (Math.random() - 0.5) * varAmt / 255;
    g.fillStyle = `rgb(${(col.r + v) * 255 | 0},${(col.g + v) * 255 | 0},${(col.b + v) * 255 | 0})`; g.fillRect(x, y, cell, cell);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });

class Builder {
  constructor() { this.group = new THREE.Group(); this.colliders = []; this.points = {}; this.updaters = []; }
  box(w, h, d, mat, x, y, z, { collide = false, ry = 0, cast = true, recv = true, parent } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = cast && QUALITY.shadows; m.receiveShadow = recv;
    (parent || this.group).add(m);
    if (collide) {
      const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
      const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
      this.colliders.push([x - hw, x + hw, z - hd, z + hd]);
    }
    return m;
  }
  cyl(rt, rb, h, mat, x, y, z, seg = 16, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = QUALITY.shadows; m.receiveShadow = true;
    if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    (o.parent || this.group).add(m);
    if (o.collide) this.colliders.push([x - rb, x + rb, z - rb, z + rb]);
    return m;
  }
  plane(w, h, mat, x, y, z, ry = 0, rx = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; this.group.add(m); return m;
  }
  sign(lines, w, h, x, y, z, ry = 0, opts = {}) {
    const tex = textTexture(lines, opts);
    const m = this.plane(w, h, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), x, y, z, ry); m.userData.tex = tex; return m;
  }
  light(sky, ground, hemiI, sunColor, sunI, sunPos, target = V(0, 0, 0)) {
    const hemi = new THREE.HemisphereLight(sky, ground, hemiI); this.group.add(hemi);
    const sun = new THREE.DirectionalLight(sunColor, sunI); sun.position.copy(sunPos); sun.target.position.copy(target);
    if (QUALITY.shadows) {
      sun.castShadow = true; sun.shadow.mapSize.set(QUALITY.shadowSize, QUALITY.shadowSize);
      const s = sun.shadow.camera; s.left = -22; s.right = 22; s.top = 22; s.bottom = -22; s.near = 1; s.far = 80; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
    }
    this.group.add(sun, sun.target); this.hemi = hemi; this.sun = sun; return { hemi, sun };
  }
  finish(extra) {
    return { group: this.group, colliders: this.colliders, points: this.points, update: (dt, t) => this.updaters.forEach(u => u(dt, t)), ...extra };
  }
}

/* ================= 넥서스 공장 교육실 ================= */
export function buildFactory() {
  const B = new Builder();
  const white = M(0xe9edf1, { roughness: 0.6 }), steel = M(0x9aa6b2, { roughness: 0.4, metalness: 0.5 }), dark = M(0x26303b, { roughness: 0.5 });
  const floor = M(0xd5dbe1, { map: stripes('#cfd6dd', '#d8dee4', 2), roughness: 0.35 }); floor.map.repeat.set(14, 14);
  B.light(0xf2f7ff, 0x8a96a3, 1.1, 0xffffff, 1.3, V(3, 9, 6));
  // 교육실 14×10 + 실습 칸 6×6 (동쪽)
  B.plane(24, 14, floor, 3, 0, 0, 0, -Math.PI / 2);
  const wallH = 4.2;
  B.box(14, wallH, 0.2, white, 0, 0, -5, { collide: true });          // 북
  B.box(14, wallH, 0.2, white, 0, 0, 5, { collide: true });           // 남
  B.box(0.2, wallH, 10, white, -7, 0, 0, { collide: true });          // 서
  B.box(0.2, wallH, 3.6, white, 7, 0, -3.2, { collide: true });       // 동(문 위쪽)
  B.box(0.2, wallH, 3.6, white, 7, 0, 3.2, { collide: true });        // 동(문 아래쪽)
  B.box(0.2, 1.2, 2.8, white, 7, 3.0, 0);                               // 문 위 상인방
  // 실습 칸
  B.box(6, wallH, 0.2, white, 10, 0, -3, { collide: true }); B.box(6, wallH, 0.2, white, 10, 0, 3, { collide: true }); B.box(0.2, wallH, 6, white, 13, 0, 0, { collide: true });
  // 천장 조명줄
  for (let x = -5; x <= 5; x += 2.5) { const l = B.box(0.25, 0.06, 8.5, new THREE.MeshBasicMaterial({ color: 0xf4fbff }), x, 4.1, 0, { cast: false }); }
  B.box(24, 0.1, 14, M(0xf4f6f8), 3, wallH, 0, { cast: false });
  // 충전 요람 (오드리가 깨어나는 곳)
  B.cyl(0.6, 0.7, 0.12, steel, -4.5, 0, 0);
  const ring = B.cyl(0.62, 0.62, 0.03, new THREE.MeshBasicMaterial({ color: 0x6fc3ff }), -4.5, 0.12, 0, 32);
  B.box(1.4, 3.2, 0.25, dark, -4.5, 0, -0.9);
  B.updaters.push((dt, t) => { ring.material.color.setHSL(0.56, 0.9, 0.55 + Math.sin(t * 2) * 0.1); });
  // 원칙 패널 (북쪽 벽)
  const panel = B.sign([' '], 6.4, 3.2, 0, 2.3, -4.88, 0, { w: 1280, h: 640, size: 52, align: 'left', bg: '#0c141d', fg: '#dcecff', accent: '#6fc3ff' });
  B.points.panelLook = V(0, 2.2, -4.8);
  // 작업대·모니터
  for (const x of [2, 4.5]) { B.box(1.8, 0.9, 0.8, steel, x, 0, -3.8, { collide: true }); B.box(1.0, 0.6, 0.06, dark, x, 0.95, -4.1); }
  // 실습 칸: 비티의 낙하산 실험대 + 계단 발판
  B.box(1.2, 1.0, 1.2, steel, 12, 0, -1.6, { collide: true }); B.box(1.2, 2.0, 1.2, steel, 12, 0, 1.6, { collide: true });
  const chute = (x, y, z, s, col) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.SphereGeometry(0.25 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(col, { side: THREE.DoubleSide })); g.add(c); const box = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), M(0x444444)); box.position.y = -0.3 * s; g.add(box); g.position.set(x, y, z); B.group.add(g); return g; };
  B.points.chuteA = chute(12, 1.4, -1.6, 1, 0xff8a65); B.points.chuteB = chute(12, 2.4, 1.6, 1.4, 0x4fc3f7);
  // 문 (출구) — 남서쪽
  const door = B.box(1.8, 2.6, 0.1, M(0x3a7bd5, { emissive: 0x16345a }), -4.5, 0, 4.9);
  B.sign(['출구 → 배치 차량'], 1.6, 0.4, -4.5, 2.9, 4.84, Math.PI, { w: 512, h: 128, size: 48, bg: '#103a66' });
  Object.assign(B.points, { wake: V(-4.5, 0.12, 0), panelStand: V(0, 0, -2.4), bitty: V(10.6, 0, 0), bittyTalk: V(9.2, 0, 0), door: V(-4.5, 0, 4.2), doorIn: V(-4.5, 0, 6.5), vernonIn: V(-3.4, 0, 3.6), center: V(0, 0, 0) });
  return B.finish({ bounds: [-6.8, 12.8, -4.8, 4.8], ceiling: 4.1, background: new THREE.Color(0xe4e9ee), panel, door, portraitBg: new THREE.Color(0xdfe6ee) });
}

/* ================= 뉴하람 순환센터 ================= */
export function buildRecycleCenter() {
  const B = new Builder();
  const asphalt = M(0x4a4d52, { map: noiseTex('#4a4d52', 20) }); asphalt.map.repeat.set(10, 10);
  const concrete = M(0xb4b6b8, { map: noiseTex('#b4b6b8', 14) }); concrete.map.repeat.set(12, 12);
  const wallM = M(0xaab8b0, { roughness: 0.9 }), trim = M(0x2f6b57), rust = M(0x8a5a3c, { roughness: 0.95 }), metal = M(0x8e979f, { roughness: 0.45, metalness: 0.55 });
  const wood = M(0xa47b4f), yellow = M(0xe3b23c), blue = M(0x3d6ea8), red = M(0xb84a3a), green = M(0x4f8a4a);
  const L = B.light(0xdcecff, 0x8a7a68, 1.9, 0xfff0d8, 2.4, V(-6, 22, 10));
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.9); fill.position.set(10, 12, -8); B.group.add(fill);
  // 바닥: 바깥(아스팔트) z 10~22, 안(콘크리트) z -14~10
  B.plane(40, 14, asphalt, 0, 0, 16, 0, -Math.PI / 2);
  B.plane(34, 24, concrete, 0, 0.005, -2, 0, -Math.PI / 2);
  // 건물 벽 (지붕 없이 높은 벽 + 철골 보: 위에서 빛이 들어와 밝음)
  const H = 6;
  B.box(34, H, 0.3, wallM, 0, 0, -14, { collide: true });
  B.box(0.3, H, 24, wallM, -17, 0, -2, { collide: true }); B.box(0.3, H, 24, wallM, 17, 0, -2, { collide: true });
  B.box(13, H, 0.3, wallM, -10.5, 0, 10, { collide: true }); B.box(13, H, 0.3, wallM, 10.5, 0, 10, { collide: true });
  B.box(8, 1.4, 0.3, wallM, 0, H - 1.4, 10);
  for (let z = -12; z <= 8; z += 4) B.box(34, 0.35, 0.3, M(0x3d4650, { metalness: 0.4 }), 0, H - 0.35, z, { cast: false });
  B.box(34, 0.4, 0.4, trim, 0, H, 10); B.box(0.4, 0.4, 24, trim, -17, H, -2); B.box(0.4, 0.4, 24, trim, 17, H, -2);
  // 정문 간판
  B.sign([{ t: '뉴하람 순환센터', size: 92 }, { t: '버리는 곳이 아니라, 다시 쓰는 곳', size: 46, weight: 500, color: '#cfeede' }], 7.2, 1.5, 0, H - 0.75, 10.17, 0, { w: 1440, h: 300, bg: '#1f5a48' });
  // 바깥: 울타리, 수거 차량, 나무
  for (const x of [-20, 20]) B.box(0.15, 1.6, 12, metal, x, 0, 16, { collide: true });
  B.box(40, 1.6, 0.15, metal, 0, 0, 22, { collide: true });
  const truck = new THREE.Group(); B.group.add(truck);
  B.box(2.4, 2.2, 5.0, M(0x2f6b57), 0, 0.5, 0, { parent: truck }); B.box(2.4, 1.6, 1.8, M(0xdfe5ea), 0, 0.5, 3.4, { parent: truck });
  B.box(2.0, 0.7, 0.05, M(0x223344, { emissive: 0x112233 }), 0, 1.3, 4.31, { parent: truck });
  for (const [x, z] of [[-1.2, -1.6], [1.2, -1.6], [-1.2, 3.2], [1.2, 3.2]]) { const w = B.cyl(0.45, 0.45, 0.35, M(0x1d1d1d), 0, 0, 0, 16, { parent: truck }); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); }
  truck.position.set(-9, 0, 15.5); truck.rotation.y = Math.PI / 2;
  B.colliders.push([-12.5, -5.5, 14.2, 16.8]);
  const truckScreen = B.sign([{ t: '수거 경로 안내', size: 40 }, { t: '▶ 3구역 → 순환센터', size: 34, weight: 500 }], 1.2, 0.5, -5.62, 1.65, 15.5, Math.PI / 2, { w: 512, h: 220, bg: '#0d2236', accent: '#4fc3f7' });
  for (const [x, z] of [[14, 19], [17, 14], [-16, 20]]) { B.cyl(0.18, 0.22, 1.6, M(0x6b4f35), x, 0, z, 8, { collide: true }); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), green); f.position.set(x, 2.4, z); f.castShadow = QUALITY.shadows; B.group.add(f); }

  // ── 안쪽 구역들 ──
  // 1) 분류장 고철 더미 (서쪽 앞)
  const pileMat = [rust, metal, M(0x6e6255), M(0x5b6670, { metalness: 0.5 })];
  for (let i = 0; i < 26; i++) {
    const s = 0.25 + Math.random() * 0.6, x = -13 + Math.random() * 4, z = 4 + Math.random() * 3.5;
    const m = Math.random() < 0.5 ? B.box(s, s * 0.7, s * 1.2, pileMat[i % 4], x, Math.random() * 0.3, z, { ry: Math.random() * 3 }) : B.cyl(s * 0.4, s * 0.4, s, pileMat[i % 4], x, 0, z, 6);
    m.rotation.x = (Math.random() - 0.5) * 0.6;
  }
  B.colliders.push([-13.4, -8.6, 3.8, 7.8]);
  const hexPart = B.cyl(0.22, 0.22, 0.4, M(0xc0c8d0, { metalness: 0.7, roughness: 0.3, emissive: 0x223344 }), -8.3, 0.0, 5.8, 6);
  B.points.hexPart = hexPart.position.clone();
  const flatBox = B.box(0.9, 0.02, 0.7, M(0xc9a66b), -8.4, 0.0, 4.4); B.points.flatBox = flatBox.position.clone();
  B.sign(['분류장'], 2.2, 0.55, -11, 3.6, 9.82, Math.PI, { w: 512, h: 128, size: 60, bg: '#2f6b57' });

  // 2) 폐가전 코너 (서쪽 뒤) — 선반, 라디오, 수리 대기 선반
  for (let i = 0; i < 3; i++) {
    const z = -12.5 + i * 2.4; B.box(4, 2.2, 0.6, M(0x5e6a74, { metalness: 0.3 }), -14.6, 0, z, { collide: true });
    for (let j = 0; j < 5; j++) B.box(0.55 + Math.random() * 0.2, 0.4 + Math.random() * 0.3, 0.45, [M(0xd8d2c4), M(0x34393e), M(0xb7bcc0), M(0x8f7a64)][j % 4], -16.2 + j * 0.8, 0.9 + (j % 2) * 0.6, z);
  }
  B.box(1.6, 0.8, 0.9, wood, -11.4, 0, -10.5, { collide: true });
  const radio = new THREE.Group(); B.group.add(radio);
  B.box(0.42, 0.26, 0.14, M(0x8b2f2a, { roughness: 0.5 }), 0, 0, 0, { parent: radio });
  B.cyl(0.08, 0.08, 0.02, M(0x222222), 0.1, 0.13, 0.075, 16, { parent: radio, rx: Math.PI / 2 });
  B.box(0.02, 0.18, 0.02, metal, -0.15, 0.26, 0, { parent: radio });
  radio.position.set(-11.4, 0.8, -10.5); B.points.radio = radio.position.clone(); B.radio = radio;
  B.box(2.0, 1.8, 0.5, wood, -8.6, 0, -13.4, { collide: true });
  B.sign(['수리 대기'], 1.4, 0.35, -8.6, 2.05, -13.13, 0, { w: 512, h: 128, size: 64, bg: '#e3b23c', fg: '#2a2a2a' });
  B.points.repairShelf = V(-8.6, 1.25, -13.2); B.points.trashBin = V(-12.9, 0, -8.6);
  B.box(1.0, 1.0, 1.0, M(0x3a3f44), -12.9, 0, -8.6, { collide: true });
  B.sign(['폐기'], 0.9, 0.3, -12.9, 1.25, -8.09, 0, { w: 256, h: 96, size: 56, bg: '#b84a3a' });
  // 원산지 라벨 상자
  B.box(1.1, 0.8, 0.8, M(0xb8935a), -9.8, 0, -7.2, { collide: true });
  B.sign([{ t: '원산지: 칠레', size: 54 }, { t: '구리선 재활용분', size: 36, weight: 500 }], 0.9, 0.45, -9.8, 0.45, -6.79, 0, { w: 512, h: 256, bg: '#f1e7d0', fg: '#3b2f22' });
  B.points.label = V(-9.8, 0.45, -6.6);
  B.sign(['폐가전 코너'], 2.6, 0.55, -13, 3.6, -13.83, 0, { w: 512, h: 128, size: 60, bg: '#2f6b57' });

  // 3) 폐도서 코너 (서쪽 가운데)
  for (let i = 0; i < 3; i++) B.box(2.2, 1.9, 0.45, wood, -16.5, 0, -3.2 + i * 2.2, { ry: Math.PI / 2, collide: true });
  for (let i = 0; i < 40; i++) B.box(0.05 + Math.random() * 0.05, 0.28 + Math.random() * 0.1, 0.36, M(new THREE.Color().setHSL(Math.random(), 0.4, 0.45)), -16.35, 0.3 + (i % 4) * 0.45, -4.1 + (i / 4 | 0) * 0.45 + Math.random() * 0.1);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) B.box(0.5, 0.08, 0.36, M(new THREE.Color().setHSL(Math.random(), 0.35, 0.5)), -13.2 + k * 0.9, i * 0.08, -1.6 + (k % 2) * 0.6, { ry: Math.random() * 0.5 });
  B.colliders.push([-13.6, -10.2, -2, -0.6]);
  B.sign(['폐도서 코너'], 2.6, 0.55, -16.8, 3.6, -1, Math.PI / 2, { w: 512, h: 128, size: 60, bg: '#2f6b57' });
  B.points.books = V(-12.6, 0, 0.2); B.points.bookRobot = V(-14.8, 0, 0.6); B.points.bittyScreen = V(-15.8, 1.6, 2.4);
  const bittyPanel = B.sign([{ t: '영상 통화', size: 40 }, { t: 'B-3 (비티)', size: 56 }], 1.4, 0.8, -16.82, 1.7, 2.6, Math.PI / 2, { w: 640, h: 360, bg: '#0d2236', accent: '#ffb74d' });

  // 4) 컨베이어 (가운데 뒤)
  const belt = M(0x2b2f33, { map: stripes('#2b2f33', '#3a3f45', 12), roughness: 0.6 }); belt.map.repeat.set(1, 8);
  const conv = B.box(1.4, 0.08, 12, belt, 0, 0.85, -7, { cast: false });
  conv.rotation.y = Math.PI / 2;
  B.box(12.4, 0.85, 1.6, metal, 0, 0, -7, { collide: true });
  B.updaters.push(dt => { belt.map.offset.y -= dt * 0.6; });
  for (const [x, c] of [[6.8, blue], [6.8, red]]) {}
  B.box(1.2, 1.0, 1.2, blue, 7.4, 0, -6.2, { collide: true }); B.box(1.2, 1.0, 1.2, red, 7.4, 0, -7.8, { collide: true });
  B.sign(['컨베이어 1번 라인'], 3.2, 0.55, 0, 3.4, -13.83, 0, { w: 768, h: 128, size: 60, bg: '#2f6b57' });
  for (let i = 0; i < 6; i++) { const s = B.cyl(0.18, i % 2 ? 0.01 : 0.18, 0.35, M(0xb7c4cf, { metalness: 0.6 }), -5 + i * 1.8, 0.93, -7, i % 2 ? 4 : 6); B.updaters.push(dt => { s.position.x += dt * 0.6; if (s.position.x > 6) s.position.x = -6; }); }
  B.points.conveyor = V(0, 0, -5.4); B.points.vernonConv = V(3.2, 0, -4.6);

  // 5) 상하차장 (동쪽 앞) — 셔터, 팔레트, 택배 로봇 자리
  B.box(0.15, 4, 5, M(0x5a6570, { map: stripes('#5a6570', '#4d5761', 16) }), 16.8, 0, 5.2);
  for (let i = 0; i < 4; i++) { B.box(1.2, 0.15, 1.0, wood, 13.5 + (i % 2) * 1.4, 0, 3 + (i >> 1) * 1.4, { collide: true }); B.box(0.9, 0.6, 0.7, M(0xc9a66b), 13.5 + (i % 2) * 1.4, 0.15, 3 + (i >> 1) * 1.4); }
  B.sign(['상하차장'], 2.2, 0.55, 12.5, 3.6, 9.82, Math.PI, { w: 512, h: 128, size: 60, bg: '#2f6b57' });
  B.points.dock = V(11.4, 0, 6.2);

  // 6) 창고 (동쪽 뒤) — 선반 랙
  for (let r = 0; r < 3; r++) {
    const x = 10 + r * 2.4; B.box(0.6, 2.6, 5, M(0x3d6ea8, { metalness: 0.3 }), x, 0, -10.5, { collide: true });
    for (let k = 0; k < 9; k++) B.box(0.5, 0.45, 0.5, M(0xc9a66b), x, 0.1 + (k % 3) * 0.85, -12.5 + (k / 3 | 0) * 1.8);
  }
  B.sign(['창고'], 1.6, 0.55, 12.4, 3.6, -13.83, 0, { w: 384, h: 128, size: 60, bg: '#2f6b57' });
  B.points.warehouse = V(11.2, 0, -6.6);

  // 7) 휴게실 (동쪽 가운데, 유리 칸막이)
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.25, roughness: 0.1 });
  B.box(7, 2.6, 0.08, glass, 13.5, 0, -3.2, { collide: true, cast: false });
  B.box(0.08, 2.6, 2.6, glass, 10, 0, -1.9, { collide: true, cast: false });
  B.box(1.6, 0.75, 0.9, wood, 13.4, 0, -0.4, { collide: true });
  B.box(2.0, 0.45, 0.8, M(0x5d4037), 15.6, 0, 0.9, { collide: true });
  const tv = B.sign([{ t: '세계 소식', size: 46 }, { t: '남반구는 지금 한여름', size: 38, weight: 500 }], 2.0, 1.15, 16.8, 2.0, -0.6, -Math.PI / 2, { w: 768, h: 440, bg: '#1b2b44', accent: '#ef5350' });
  B.box(0.8, 1.9, 0.7, red, 11, 0, -2.6, { collide: true });
  B.sign(['휴게실'], 1.8, 0.45, 13.5, 2.9, -3.15, 0, { w: 384, h: 96, size: 52, bg: '#2f6b57' });
  B.points.lounge = V(12.6, 0, 0.6); B.points.tv = V(15.6, 0, -0.6);

  // 8) 폐기물 벽의 옛 여행 광고판
  B.sign([{ t: '대륙을 넘는 기차 여행!', size: 60 }, { t: '유럽과 아시아의 경계를 지나 —', size: 40, weight: 500 }, { t: '하나투어 구간 특가 (2041)', size: 30, weight: 400, color: '#ffe0b2' }], 3.0, 1.6, 4.2, 2.2, -13.82, 0, { w: 1024, h: 560, bg: '#6a3d8f', fg: '#fff' });
  B.points.poster = V(4.2, 0, -12.6);

  // 시간대 바꾸기 (저녁 노을)
  const setEvening = () => {
    L.sun.color.set(0xffa25a); L.sun.intensity = 1.6; L.sun.position.set(-18, 6, 10);
    L.hemi.color.set(0xffc9a3); L.hemi.groundColor.set(0x5a4250); L.hemi.intensity = 1.3; fill.color.set(0x8f8cc9); fill.intensity = 0.6;
    B.bgColor.set(0xe39a6d);
  };
  B.bgColor = new THREE.Color(0xa9d1ee);
  Object.assign(B.points, {
    spawn: V(0, 0, 18), gate: V(0, 0, 12.4), tonyStart: V(-1.4, 0, 8.4), junior: V(1.2, 0, 8.6), scrap: V(-8.2, 0, 6.6),
    radioStand: V(-11.4, 0, -9.4), exitGate: V(0, 0, 13.8), sunsetSpot: V(0, 0, 13.2),
  });
  return B.finish({ bounds: [-16.8, 19.8, -13.8, 21.8], background: B.bgColor, fog: new THREE.Fog(0xa9d1ee, 30, 60), setEvening, radio: B.radio, tv, truckScreen, bittyPanel, portraitBg: new THREE.Color(0x2a3a33) });
}
