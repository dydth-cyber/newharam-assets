// 3장 장소: 미래 수직농장·세계 지형관 / 공장 품질 검사 라인 / 넥서스 기록 보관소
import { THREE, QUALITY } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, TEX, canvasTex, textTexture } from './maps.js';
import { skyDome, roadMaterials, pavingMaterial, nexusTruck, skylineRing, barricade, car } from './street.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

// 식물 덩어리를 한꺼번에 (InstancedMesh)
function plantField(B, spots, { color = 0x5fae4e, size = 0.16 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 0); const mat = M(color, { flatShading: true, roughness: 0.8 });
  const im = new THREE.InstancedMesh(geo, mat, spots.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color();
  spots.forEach(([x, y, z, k = 1], i) => { q.setFromEuler(new THREE.Euler(rnd(0, 3), rnd(0, 3), rnd(0, 3))); s.set(size * k * rnd(0.8, 1.3), size * k * rnd(0.6, 1.0), size * k * rnd(0.8, 1.3)); m4.compose(V(x, y, z), q, s); im.setMatrixAt(i, m4); c.setHSL(0.27 + rnd(-0.04, 0.05), 0.55, 0.36 + rnd(-0.06, 0.08)); im.setColorAt(i, c); });
  im.castShadow = false; im.receiveShadow = true; B.group.add(im); return im;
}

/* ================= 미래 수직농장 · 세계 지형관 (낮) ================= */
export async function buildFarmHall() {
  await loadProps();
  const B = new Builder();
  B.light(0xdfeaf2, 0x6b6a5e, 1.0, 0xfff1dc, 1.5, V(-10, 26, 14), V(0, 0, 0), 24);
  const sky = skyDome('day', { sunDir: V(-0.35, 0.6, 0.45) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  // 바깥 광장 (보도블록)
  const PV = pavingMaterial({ widthM: 4, lengthM: 4 }); const pav = M(0xffffff, { map: PV.map, bumpMap: PV.bump, bumpScale: 1.2, roughness: 0.9 }); pav.map.repeat.set(12, 2); pav.bumpMap.repeat.copy(pav.map.repeat);
  B.plane(48, 8, pav, 0, 0.001, 14, 0, -Math.PI / 2);
  const RD = roadMaterials(); RD.map.repeat.set(3, 1); RD.bump.repeat.copy(RD.map.repeat); B.plane(48, 8, M(0xd8d2c8, { map: RD.map, bumpMap: RD.bump, bumpScale: 1, roughness: 0.92 }), 0, -0.01, 22, 0, -Math.PI / 2);
  // 바깥 땅 (빈 곳이 없게)
  const lawn = M(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6f9a58'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${40 + Math.random() * 60},${90 + Math.random() * 70},${30 + Math.random() * 40},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }, [40, 40]), roughness: 1 });
  B.plane(240, 240, lawn, 0, -0.03, 0, 0, -Math.PI / 2).castShadow = false;
  // 실내 바닥: 큰 타일
  const floor = M(0xffffff, { map: TEX.tiles('#d9dbd6', '#cfd2cc'), roughness: 0.3, metalness: 0.05 }); floor.map.repeat.set(9, 6);
  B.plane(36, 22, floor, 0, 0.002, -1, 0, -Math.PI / 2);
  // 벽: 아래는 흰 벽, 위는 유리
  const wallM = M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#b98a5e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = `rgba(${90 + Math.random() * 40},${55 + Math.random() * 30},${30},.35)`; g.fillRect(x, 0, 30, h); g.fillStyle = 'rgba(40,25,15,.45)'; g.fillRect(x + 30, 0, 2, h); } }, [12, 1]), roughness: 0.7 }), frame = M(0x2b3a44, { roughness: 0.4, metalness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3ee, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const H = 7;
  B.batchStart();
  B.box(36, 2.2, 0.3, wallM, 0, 0, -12, { collide: true }); B.box(0.3, 2.2, 22, wallM, -18, 0, -1, { collide: true }); B.box(0.3, 2.2, 22, wallM, 18, 0, -1, { collide: true });
  B.box(15.5, 2.2, 0.3, wallM, -10.25, 0, 10, { collide: true }); B.box(15.5, 2.2, 0.3, wallM, 10.25, 0, 10, { collide: true });
  for (const [w, x, z, ry] of [[36, 0, -12, 0], [22, -18, -1, Math.PI / 2], [22, 18, -1, Math.PI / 2], [15.5, -10.25, 10, 0], [15.5, 10.25, 10, 0]]) {
    const g = B.plane(w, H - 2.2, glass, x, 2.2 + (H - 2.2) / 2, z, ry); g.castShadow = false;
    for (let k = -w / 2; k <= w / 2 + 0.01; k += 3) { const bx = Math.abs(Math.cos(ry)) > 0.5 ? x + k : x, bz = Math.abs(Math.cos(ry)) > 0.5 ? z : z + k; B.box(0.12, H - 2.2, 0.12, frame, bx, 2.2, bz, { cast: false }); }
  }
  B.box(4.5, 0.4, 0.4, frame, 0, H - 2.2 - 0.4, 10, { cast: false });
  // 지붕: 유리 + 보
  const roof = B.plane(36, 22, glass, 0, H, -1, 0, Math.PI / 2); roof.castShadow = false;
  for (let x = -18; x <= 18; x += 3) B.box(0.18, 0.3, 22, frame, x, H - 0.3, -1, { cast: true });
  for (let z = -12; z <= 10; z += 5.5) B.box(36, 0.22, 0.14, frame, 0, H - 0.25, z, { cast: true });
  // 간판
  B.batchEnd();
  B.sign([{ t: '뉴하람 미래 수직농장 · 세계 지형관', size: 54, color: '#e8fff0' }], 9, 0.9, 0, 6.0, 10.2, 0, { w: 1536, h: 150, bg: '#1f5a3c' });
  B.sign([{ t: '수직농장', size: 64, color: '#b6f5c3' }], 3.2, 0.7, -9, 4.4, -11.8, 0, { w: 512, h: 112, bg: '#163a28' });
  B.sign([{ t: '세계 지형관', size: 64, color: '#ffe3b0' }], 3.6, 0.7, 10, 4.4, -11.8, 0, { w: 560, h: 112, bg: '#4a3418' });

  // ----- 수직농장 탑 -----
  const steel = M(0xc8d0d6, { metalness: 0.6, roughness: 0.3 }), led = new THREE.MeshBasicMaterial({ color: 0xffa6ef }), ledGlow = new THREE.MeshBasicMaterial({ color: 0xff7ae6, transparent: true, opacity: 0.16, depthWrite: false }), tray = M(0xf4f6f6, { roughness: 0.5 });
  const plants = [];
  B.batchStart();
  for (const tx of [-15.5, -12, -8.5]) for (const tz of [-9, -5, -1, 3]) {
    for (const [dx, dz] of [[-0.55, -1.15], [0.55, -1.15], [-0.55, 1.15], [0.55, 1.15]]) B.box(0.06, 4.2, 0.06, steel, tx + dx, 0, tz + dz, { cast: false });
    for (let lv = 0; lv < 4; lv++) {
      const y = 0.45 + lv * 1.0;
      B.box(1.2, 0.08, 2.4, tray, tx, y, tz, { cast: false });
      for (const lx of [-0.3, 0.3]) B.box(0.06, 0.03, 2.2, led, tx + lx, y + 0.86, tz, { cast: false });
      B.box(1.0, 0.7, 2.2, ledGlow, tx, y + 0.12, tz, { cast: false, recv: false });
      for (let k = 0; k < 9; k++) plants.push([tx + rnd(-0.45, 0.45), y + 0.14, tz - 1.0 + k * 0.25, 1]);
    }
    B.colliders.push([tx - 0.65, tx + 0.65, tz - 1.25, tz + 1.25]);
  }
  B.batchEnd();
  plantField(B, plants);
  // 분홍 생장등 빛
  for (const [x, z] of [[-12, -7], [-12, 1]]) { const p = new THREE.PointLight(0xff7ae6, 6, 9, 2); p.position.set(x, 2.6, z); B.group.add(p); }
  // 양액 탱크와 관
  const blueLiquid = M(0x52b8e8, { transparent: true, opacity: 0.75, roughness: 0.1 });
  for (const x of [-5.5, -3.5]) { B.cyl(0.7, 0.7, 2.2, M(0xe8eef2, { transparent: true, opacity: 0.35, roughness: 0.1 }), x, 0, -10.2, 24, { collide: true }); B.cyl(0.64, 0.64, 1.4, blueLiquid, x, 0.05, -10.2, 24, { cast: false }); }
  const pipeM = M(0x4fa3c7, { metalness: 0.4, roughness: 0.3 });
  { const p = B.cyl(0.07, 0.07, 12, pipeM, -10.5, 2.4, -10.9, 10, { cast: false }); p.rotation.z = Math.PI / 2; p.position.y = 2.4; }
  B.sign([{ t: '양액 탱크', size: 44 }, { t: '물 + 영양분', size: 32, weight: 400 }], 1.6, 0.6, -4.5, 2.7, -11.8, 0, { w: 512, h: 190, bg: '#0f2a3a' });
  // 꽃 전시대
  const petal = [0xff6f91, 0xffc75f, 0xf9f871, 0xc493ff, 0xff9671];
  for (let i = 0; i < 10; i++) {
    const x = -16.5 + (i % 5) * 1.0, z = 6.4 + Math.floor(i / 5) * 1.1;
    B.cyl(0.22, 0.17, 0.4, M(0xa0583a), x, 0.7, z, 12); B.cyl(0.01, 0.01, 0.4, M(0x3f8a3a), x, 1.1, z, 4, { cast: false });
    const f = new THREE.Group(); const col = petal[i % petal.length];
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), M(col)); const a = k / 6 * Math.PI * 2; p.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09); p.scale.set(1, 0.4, 1.4); p.rotation.y = -a; f.add(p); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M(0xffe066)); f.add(c); f.position.set(x, 1.52, z); B.group.add(f);
  }
  B.box(5.6, 0.7, 2.4, M(0x8d6e52, { map: TEX.wood() }), -14.5, 0, 6.95, { collide: true });
  B.sign([{ t: '꽃 가게', size: 52, color: '#ffd1dc' }], 1.8, 0.5, -14.5, 2.5, 5.6, 0, { w: 512, h: 140, bg: '#4a2233' });
  // 현미경 부스
  B.box(2.4, 0.85, 1.0, M(0xf2f2f2), -3.5, 0, 6.2, { collide: true });
  { const g = new THREE.Group(); const dk = M(0x2a2f36, { metalness: 0.5, roughness: 0.3 }); const base = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.3), dk); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.08), dk); arm.position.set(0, 0.18, -0.08); const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), dk); tube.position.set(0, 0.3, 0.02); tube.rotation.x = 0.4; const stage = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.16), dk); stage.position.set(0, 0.12, 0.02); g.add(base, arm, tube, stage); g.position.set(-3.9, 0.86, 6.1); B.group.add(g); }
  const cellScr = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#0d1a14'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = 30 + i * 118, y = 22 + j * 96; g.fillStyle = '#9fd27f'; g.fillRect(x, y, 110, 88); g.fillStyle = '#d9efc8'; g.fillRect(x + 6, y + 6, 98, 76); g.fillStyle = '#7a5ab0'; g.beginPath(); g.arc(x + 74, y + 30, 13, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { g.fillStyle = '#3f9b46'; g.beginPath(); g.ellipse(x + 20 + k * 15, y + 60, 7, 4, k, 0, 7); g.fill(); } } });
  B.box(1.0, 0.65, 0.05, M(0x1b2026), -2.9, 1.0, 6.55); B.plane(0.92, 0.57, new THREE.MeshBasicMaterial({ map: cellScr, toneMapped: false }), -2.9, 1.33, 6.52, Math.PI);
  B.sign([{ t: '현미경 체험', size: 50 }], 1.6, 0.42, -3.5, 2.3, 6.7, Math.PI, { w: 512, h: 130, bg: '#14324a' });

  // ----- 세계 지형관 (모형) -----
  const table = (x, z, w, d) => { B.box(w + 0.3, 0.8, d + 0.3, M(0x3b2f28, { roughness: 0.6 }), x, 0, z, { collide: true }); };
  // 하천 모형
  table(6, -7, 5, 3.4);
  { const g = new THREE.Group(); const land = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 3.4), M(0x8fbf6a, { roughness: 0.9 })); g.add(land);
    const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(-2.5 + t * 5, 0.07, Math.sin(t * Math.PI * 2.2) * 0.8)); }
    const curve = new THREE.CatmullRomCurve3(pts); const river = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.18, 6, false), M(0x3d8fd1, { roughness: 0.15 })); river.scale.y = 0.25; g.add(river);
    for (let i = 0; i < 14; i++) { const x = rnd(-2.2, 2.2), z = rnd(-1.5, 1.5); const rz = Math.sin(((x + 2.5) / 5) * Math.PI * 2.2) * 0.8; if (Math.abs(z - rz) < 0.4) continue; if (i % 3 === 0) { const hm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), M(0xf1e3c8)); hm.position.set(x, 0.12, z); g.add(hm); const rf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 4), M(0xb5533c)); rf.position.set(x, 0.22, z); rf.rotation.y = Math.PI / 4; g.add(rf); } else { const fd = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), M(i % 2 ? 0xc9d66a : 0x9ccc65)); fd.position.set(x, 0.07, z); g.add(fd); } }
    g.position.set(6, 0.86, -7); B.group.add(g); }
  B.sign([{ t: '하천 주변의 모습', size: 48 }], 2.4, 0.5, 6, 2.6, -9.0, 0, { w: 640, h: 130, bg: '#14324a' });
  // 해안 모형 (갯벌 | 모래 해안)
  table(13, -7, 5, 3.4);
  { const g = new THREE.Group(); const sea = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 1.2), M(0x3b8ec4, { roughness: 0.1 })); sea.position.z = -1.1; g.add(sea);
    const mud = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 2.2), M(0x6b5a45, { roughness: 0.95 })); mud.position.set(-1.25, 0.01, 0.6); g.add(mud);
    const sand = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 2.2), M(0xe8d5a3, { roughness: 0.95 })); sand.position.set(1.25, 0.01, 0.6); g.add(sand);
    for (let i = 0; i < 12; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 4), M(0x3a2b1f)); st.position.set(-2.2 + (i % 6) * 0.35, 0.12, -0.1 + Math.floor(i / 6) * 0.5); g.add(st); }
    for (let i = 0; i < 4; i++) { const u = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.08, 8), M([0xff7043, 0x42a5f5, 0xffee58, 0x66bb6a][i])); u.position.set(0.5 + i * 0.5, 0.28, 0.7 + (i % 2) * 0.5); g.add(u); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 4), M(0xffffff)); pole.position.set(0.5 + i * 0.5, 0.16, 0.7 + (i % 2) * 0.5); g.add(pole); }
    g.position.set(13, 0.86, -7); B.group.add(g); }
  B.sign([{ t: '갯벌', size: 44 }], 1.0, 0.34, 11.75, 2.2, -5.1, Math.PI, { w: 300, h: 100, bg: '#3e2f22' });
  B.sign([{ t: '모래 해안', size: 44 }], 1.2, 0.34, 14.25, 2.2, -5.1, Math.PI, { w: 360, h: 100, bg: '#6b5427' });
  B.sign([{ t: '해안의 모습', size: 48 }], 2.4, 0.5, 13, 2.6, -9.0, 0, { w: 640, h: 130, bg: '#14324a' });
  // 산지 모형 (장식)
  table(10, 1.5, 3, 2.4);
  { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(0.4, 0.7), rnd(0.6, 1.1), 7), M(0x7d8f6a, { flatShading: true })); m.position.set(rnd(-1.1, 1.1), 0.3, rnd(-0.8, 0.8)); g.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 7), M(0xffffff)); cap.position.set(m.position.x, m.geometry.parameters.height + 0.15 - 0.1, m.position.z); g.add(cap); } g.position.set(10, 0.86, 1.5); B.group.add(g); }

  // ----- 미디어 체험 코너 -----
  B.box(3.4, 2.2, 0.15, M(0x1b2633), 6, 0, 6.6, { collide: true });
  const edit = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#10161d'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c3e50'; g.fillRect(40, 40, 600, 340); g.fillStyle = '#e8f2ff'; g.font = `700 36px sans-serif`; g.fillText('우리 동네 홍보 영상 ▶', 70, 220); const cols = ['#ff8a65', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8']; for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.fillRect(60 + i * 180, 460, 160, 60); } g.fillStyle = '#e8f2ff'; g.font = '28px sans-serif'; g.fillText('편집 타임라인', 60, 440); });
  B.plane(3.1, 1.9, new THREE.MeshBasicMaterial({ map: edit, toneMapped: false }), 6, 1.2, 6.52, Math.PI);
  B.sign([{ t: '미디어 체험', size: 50 }], 1.8, 0.42, 6, 2.6, 6.52, Math.PI, { w: 512, h: 120, bg: '#3a1f4a' });
  // 안내 데스크
  B.box(3.2, 1.0, 0.9, M(0xffffff, { roughness: 0.4 }), 0, 0, 7.4, { collide: true }); B.box(3.25, 0.06, 0.95, M(0x2e8b57), 0, 1.0, 7.4, { cast: false });
  // 매달린 화분 틀 (사건)
  const rig = new THREE.Group(); const boxM = M(0x7a5b3e, { map: TEX.wood() });
  const planter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.8), boxM); planter.castShadow = QUALITY.shadows; rig.add(planter);
  const leafy = []; for (let k = 0; k < 14; k++) leafy.push([rnd(-1, 1), 0.3, rnd(-0.3, 0.3), 1.2]);
  const cables = []; for (const [cx, cz] of [[-1, -0.3], [1, -0.3], [-1, 0.3], [1, 0.3]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.6, 4), M(0x333333)); c.position.set(cx, 1.5, cz); rig.add(c); cables.push(c); }
  rig.position.set(0.5, 4.2, 1.2); B.group.add(rig);
  { const sub = new Builder(); plantField(sub, leafy); sub.group.children.forEach(ch => rig.add(ch)); }
  // 벤치·화분·나무
  for (const [x, z] of [[2.5, -2], [-1.5, -6]]) B.prop('bench', x, z, { hgt: 0.8, ry: Math.PI / 2, collide: true });
  for (const [x, z] of [[16.5, 8.5], [-1, 9.2], [4, 9.2]]) B.prop('bush', x, z, { hgt: 1.1 });
  // 오늘의 수확 진열 + 체험 테이블
  [['crate_lettuce', -6.4, 4.2], ['crate_carrots', -5.5, 4.2], ['crate_tomatoes', -6.4, 3.4], ['crate_potatoes', -5.5, 3.4]].forEach(([n, x, z]) => B.prop(n, x, z, { hgt: 0.55, collide: true }));
  B.sign([{ t: '오늘의 수확', size: 48, color: '#2e7d32' }], 1.6, 0.4, -5.95, 1.4, 4.75, Math.PI, { w: 512, h: 128, bg: '#fff8e1' });
  B.prop('rug_rectangle_stripes_A', 1.6, -4.4, { s: 3.2, cast: false });
  B.prop('kitchentable_A_large_decorated', 1.6, -4.4, { hgt: 0.95, collide: true });
  for (const [x, z, r] of [[0.4, -5.3, 0], [2.8, -5.3, 0], [0.4, -3.5, Math.PI], [2.8, -3.5, Math.PI]]) B.prop('chair_C', x, z, { hgt: 0.9, ry: r });
  for (const [x, z] of [[-17.2, -11.2], [17.2, -11.2], [17.2, 9.2], [-6.6, 9.2], [6.6, 9.2]]) B.prop('cactus_medium_B', x, z, { hgt: 1.3 });
  for (const [x, n] of [[-2, 'pictureframe_large_B'], [2.4, 'pictureframe_large_A']]) B.prop(n, x, -11.82, { hgt: 1.0, y: 1.3 });
  B.prop('shelf_B_large_decorated', 16.9, 3.5, { hgt: 2.0, ry: -Math.PI / 2, collide: true });
  B.prop('lamp_standing', 16.9, 5.4, { hgt: 1.9 });
  // 바깥: 버스 정류장 + 광고판 + 트럭
  B.box(4, 0.08, 1.6, M(0x2b3a44, { metalness: 0.5 }), 9, 2.5, 13.6); for (const x of [7.2, 10.8]) B.box(0.08, 2.5, 0.08, M(0x2b3a44), x, 0, 14.3); B.box(3.6, 2.2, 0.04, glass, 9, 0.2, 14.3);
  const ad = B.sign([{ t: '키 쑥쑥 영양제', size: 64, color: '#ff4081' }, { t: '먹기만 하면 100% 키가 큰다!', size: 46 }], 1.3, 1.9, 11.2, 1.3, 13.6, -Math.PI / 2, { w: 512, h: 760, bg: '#fff8e1', fg: '#3e2723' });
  B.box(0.12, 2.1, 1.4, M(0x37474f), 11.3, 0.2, 13.6, { collide: true });
  B.sign([{ t: '🚏 미래농장 앞', size: 40 }], 1.8, 0.36, 9, 2.75, 12.82, Math.PI, { w: 512, h: 100, bg: '#1565c0' });
  nexusTruck(B, -8, 15.5, { ry: Math.PI / 2 });
  for (const x of [-16, 16]) B.prop('streetlight', x, 17.6, { hgt: 5 });
  // 길 건너 건물·먼 도시 (광장 너머 배경)
  ['building_A', 'building_F', 'building_D', 'building_B', 'building_G', 'building_E', 'building_C', 'building_H'].forEach((n, i) => B.prop(n, -36 + i * 10.3, 32, { s: 4.4, ry: Math.PI, cast: false }));
  for (const sx of [-1, 1]) { B.prop('building_C', sx * 28, 6, { s: 4.4, ry: -sx * Math.PI / 2, cast: false }); B.prop('building_E', sx * 28, -6, { s: 4.4, ry: -sx * Math.PI / 2, cast: false }); }
  car(B, 'NormalCar2', -20, 20.2, { ry: Math.PI / 2, color: 0x5d7f99, collide: false }); car(B, 'SUV', 14, 23.8, { ry: -Math.PI / 2, color: 0x3a3f44, collide: false });
  for (const sx of [-1, 1]) barricade(B, sx * 20.5, 14, { ry: Math.PI / 2, width: 7, label: '체험관 주차장 공사 중' });
  B.group.add(skylineRing('day', { radius: 110, z: 4 }));
  Object.assign(B.points, {
    spawn: V(-4.5, 0, 13.4), desk: V(0, 0, 8.4), staff: V(0, 0, 6.4), ad: V(10.2, 0, 13.6),
    farmbot: V(-4.5, 0, -8.4), florist: V(-14.5, 0, 5.0), micro: V(-3.5, 0, 5.2), riverGuide: V(6, 0, -4.6), coast: V(13, 0, -4.4),
    broadcast: V(-1, 0, -3.2), senior: V(6, 0, 5.4), olivia: V(0.2, 0, 1.6), riam: V(2.2, 0, 2.6), kidA: V(-1.8, 0, 2.4), kidB: V(3.6, 0, 0.4), teacher: V(-2.6, 0, -0.6),
    hang: V(0.5, 0, 1.2),
  });
  return B.finish({ bounds: [-17.6, 17.6, -11.6, 17.5], ceiling: 6.8, background: new THREE.Color(0xa9c1d3), fog: new THREE.Fog(0xa9c1d3, 50, 150), portraitBg: new THREE.Color(0xcfdccf), envIntensity: 0.5, exposure: 0.8, rig, cables, planter, adSign: ad });
}

/* ================= 공장 품질 검사 라인 (낮) ================= */
export async function buildQCLine() {
  await loadProps();
  const B = new Builder();
  B.light(0xe6eef8, 0x6f7a86, 0.95, 0xfff4e6, 1.0, V(4, 14, 8), V(0, 0, 0), 20);
  const floor = M(0xffffff, { map: TEX.concrete('#b9bdbd', [{ r: [0, 470, 1024, 14] }, { r: [0, 560, 1024, 14] }]), roughness: 0.5 }); floor.map.repeat.set(3, 2);
  B.plane(34, 18, floor, 0, 0, 0, 0, -Math.PI / 2);
  const wall = M(0xffffff, { map: TEX.corrugated('#c3ccd2'), roughness: 0.7 }); wall.map.repeat.set(8, 1.5);
  const H = 6;
  B.box(34, H, 0.3, wall, 0, 0, -9, { collide: true }); B.box(34, H, 0.3, wall, 0, 0, 9, { collide: true }); B.box(0.3, H, 18, wall, -17, 0, 0, { collide: true }); B.box(0.3, H, 18, wall, 17, 0, 0, { collide: true });
  B.box(34, 0.2, 18, M(0x9aa4ab), 0, H, 0, { cast: false });
  for (let x = -14; x <= 14; x += 4) B.box(1.8, 0.05, 0.6, new THREE.MeshBasicMaterial({ color: 0xf4fbff }), x, H - 0.1, 0, { cast: false });
  for (let x = -16; x <= 16; x += 8) B.column(x, -8.7, H, M(0x55616b, { metalness: 0.5 }));
  // 컨베이어
  const belt = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2a2d31'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3e43'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, h); }, [24, 1]);
  const beltM = M(0xffffff, { map: belt, roughness: 0.8 });
  B.box(26, 0.8, 1.4, M(0x6b7780, { metalness: 0.5 }), -1, 0, 0, { collide: true }); B.box(26, 0.04, 1.2, beltM, -1, 0.8, 0, { cast: false });
  B.updaters.push(dt => { belt.offset.x -= dt * 0.35; });
  const boxes = []; for (let i = 0; i < 12; i++) { const b = B.prop(i % 2 ? 'Box_A' : 'Box_B', -13 + i * 2.2, 0, { hgt: 0.36, y: 0.84 }); if (b) boxes.push(b); }
  B.updaters.push(dt => boxes.forEach(b => { b.position.x += dt * 0.7; if (b.position.x > 11.5) b.position.x -= 25; }));
  // 검사대 4개
  const stationNames = ['A', 'B', 'C', 'D'];
  B.batchStart();
  stationNames.forEach((n, i) => {
    const x = -10 + i * 6;
    B.box(0.2, 2.4, 0.2, M(0x37474f), x - 0.9, 0, -0.85); B.box(0.2, 2.4, 0.2, M(0x37474f), x + 0.9, 0, -0.85); B.box(0.2, 2.4, 0.2, M(0x37474f), x - 0.9, 0, 0.85); B.box(0.2, 2.4, 0.2, M(0x37474f), x + 0.9, 0, 0.85);
    B.box(2.0, 0.3, 1.9, M(0x263238), x, 2.4, 0); B.box(1.7, 0.05, 1.6, new THREE.MeshBasicMaterial({ color: i === 2 ? 0xff8a65 : 0x6fd3ff }), x, 2.37, 0, { cast: false });
    B.sign([{ t: `${n} 라인`, size: 64 }], 1.0, 0.36, x, 2.9, 0.96, 0, { w: 320, h: 110, bg: '#0e1621' });
    B.box(0.8, 1.1, 0.5, M(0xd8dee3), x, 0, -2.2, { collide: true }); B.box(0.6, 0.4, 0.04, M(0x111111), x, 1.15, -2.0);
  });
  B.batchEnd();
  // 버논의 사무실 (유리)
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3ee, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
  B.box(0.12, 3, 5, glass, 11.5, 0, -6, { collide: true }); B.box(3.2, 3, 0.12, glass, 13.1, 0, -3.5, { collide: false });
  B.box(1.6, 3, 0.12, glass, 15.9, 0, -3.5, { collide: true }); B.box(5.5, 0.12, 5.4, M(0x8796a0), 14.25, 3, -6.2, { cast: false });
  B.colliders.push([11.5, 13.3, -3.6, -3.4]);
  B.box(2.0, 0.8, 0.9, M(0x5d4037, { map: TEX.wood() }), 14.4, 0, -7.4, { collide: true });
  B.box(0.7, 0.45, 0.05, M(0x1b2026), 14.4, 0.82, -7.7); const term = B.plane(0.64, 0.4, new THREE.MeshBasicMaterial({ color: 0x4fc3f7 }), 14.4, 1.05, -7.67);
  B.prop('pictureframe_standing_A', 15.2, -7.5, { hgt: 0.3, y: 0.8, ry: -0.3 }); B.prop('lamp_table', 13.5, -7.6, { hgt: 0.45, y: 0.8 });
  B.prop('cabinet_small', 16.3, -5.2, { hgt: 1.0, ry: -Math.PI / 2, collide: true }); B.prop('shelf_B_large_decorated', 16.3, -8.0, { hgt: 2.0, ry: -Math.PI / 2, collide: true }); B.prop('cactus_small_A', 16.3, -5.2, { hgt: 0.35, y: 1.0 });
  B.prop('chair_A', 14.4, -8.2, { hgt: 0.9 });
  B.sign([{ t: '감독관실', size: 50 }], 1.4, 0.36, 13.1, 2.6, -3.42, 0, { w: 420, h: 110, bg: '#263238' });
  // 휴게실 (왼쪽 아래)
  B.box(0.15, 2.6, 6, M(0xe0e4e6), -9.5, 0, 6, { collide: true });
  B.prop('table_medium_long', -13.4, 6.2, { hgt: 0.78, collide: true }); for (const [x, z, r] of [[-14.6, 5.4, 0], [-12.2, 5.4, 0], [-14.6, 7.0, Math.PI], [-12.2, 7.0, Math.PI]]) B.prop('chair_B', x, z, { hgt: 0.9, ry: r });
  B.prop('fridge_A', -16.3, 3.6, { hgt: 2, ry: Math.PI / 2, collide: true });
  const tv = B.sign([{ t: '뉴하람 뉴스', size: 52 }, { t: '시민의 눈과 귀', size: 36, weight: 400 }], 2.0, 1.15, -16.8, 1.9, 6.4, Math.PI / 2, { w: 768, h: 440, bg: '#0d2338' });
  const board = B.sign([{ t: '게시판', size: 40, color: '#5d4037' }, { t: ' ', size: 20 }, { t: '[휴먼 퍼스트] 로봇은 모두 위험합니다!', size: 30, color: '#c62828' }, { t: '사내 소식지 · 학급 대표 선거 결과', size: 30, color: '#1e3a5f' }], 2.6, 1.5, -12.8, 1.7, 8.8, Math.PI, { w: 900, h: 520, bg: '#f2e7cf', fg: '#3e2723' });
  B.prop('rug_oval_A', -13.4, 6.2, { s: 3, cast: false }); B.prop('lamp_standing', -16.3, 8.3, { hgt: 1.9 }); B.prop('cactus_medium_B', -10.2, 8.3, { hgt: 1.2 }); B.prop('pictureframe_large_B', -16.82, 3.6, { hgt: 0.9, y: 1.6, ry: Math.PI / 2 });
  // 기계 설비 (뒤쪽 벽)
  for (const [n, x] of [['cargodepot_B', -12], ['cargodepot_C', -4], ['cargodepot_B', 5]]) B.prop(n, x, -7.2, { hgt: 2.8, collide: true });
  for (const [x, z] of [[9, -7.6], [9.9, -7.6], [-15.6, -7.6]]) B.prop('Barrel_A', x, z, { hgt: 1.0, collide: true });
  // 미니 농구 골대
  B.box(0.9, 0.6, 0.04, M(0xffffff), -9.62, 2.3, 4.2, { ry: Math.PI / 2 }); const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20), M(0xff6d00)); hoop.rotation.x = Math.PI / 2; hoop.position.set(-9.85, 2.35, 4.2); B.group.add(hoop);
  // 짐·팔레트
  B.prop('Pallet_Large', 6, 6.5, { s: 1.5, collide: true }); B.prop('cargo_B_stacked', 9, 7, { hgt: 1.4, collide: true }); B.prop('containers_B', -4, 7, { s: 2, ry: Math.PI / 2, collide: true });
  Object.assign(B.points, {
    spawn: V(-3, 0, 4), vernon: V(-1, 0, 2.6), office: V(13.6, 0, -6.4), terminal: V(14.4, 0, -6.7), termLook: V(14.4, 1, -7.7),
    tv: V(-15.6, 0, 6.4), board: V(-12.8, 0, 7.8), hoop: V(-10.8, 0, 4.2), worker1: V(-13.2, 0, 4.6), worker2: V(-11, 0, 4.8), worker3: V(-14.8, 0, 2.6), worker4: V(4, 0, -3.2), stationC: V(2, 0, -1.6),
  });
  return B.finish({ bounds: [-16.6, 16.6, -8.6, 8.6], ceiling: 5.8, background: new THREE.Color(0xc4ccd4), portraitBg: new THREE.Color(0xc9d1d9), envIntensity: 0.5, exposure: 0.8, tv, board, term });
}

/* ================= 넥서스 기록 보관소 (밤, 잠입) ================= */
export async function buildArchive() {
  await loadProps();
  const B = new Builder();
  const L = B.light(0x4a5d82, 0x10141c, 0.75, 0xb7c8ff, 0.35, V(4, 12, 6), V(0, 0, 0), 16);
  const floor = M(0xffffff, { map: TEX.tiles('#3a414a', '#343b44'), roughness: 0.35, metalness: 0.2 }); floor.map.repeat.set(8, 6);
  B.plane(30, 22, floor, 0, 0, 0, 0, -Math.PI / 2);
  const wall = M(0x2b323b, { roughness: 0.8 }); const H = 5;
  B.box(30, H, 0.3, wall, 0, 0, -11, { collide: true }); B.box(30, H, 0.3, wall, 0, 0, 11, { collide: true }); B.box(0.3, H, 22, wall, -15, 0, 0, { collide: true }); B.box(0.3, H, 22, wall, 15, 0, 0, { collide: true });
  B.box(30, 0.2, 22, M(0x1a1f26), 0, H, 0, { cast: false });
  // 서가 줄 (가운데 통로를 두고)
  const shelfM = M(0x59636d, { metalness: 0.6, roughness: 0.45 }), backM = M(0x232a31, { roughness: 0.9 });
  // 상자 무늬 (종이 상자 + 테이프 + 이름표)
  const boxTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c39b6b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,60,30,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } g.fillStyle = 'rgba(210,180,130,.9)'; g.fillRect(w * 0.44, 0, w * 0.12, h); g.fillStyle = '#f4f1ea'; g.fillRect(28, 150, 110, 64); g.fillStyle = '#333'; g.font = 'bold 22px monospace'; g.fillText('NX-' + (100 + Math.random() * 900 | 0), 36, 180); g.fillRect(36, 192, 80, 4); g.fillRect(36, 200, 60, 4); });
  const boxMat = M(0xffffff, { map: boxTex, roughness: 0.85 });
  const boxSpots = [];
  const shelf = (x0, x1, z) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    B.box(w, 3.0, 0.08, backM, cx, 0, z, { cast: false });
    for (let lv = 0; lv < 4; lv++) B.box(w, 0.05, 0.9, shelfM, cx, 0.08 + lv * 0.75, z, { cast: false });
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 1.6)) for (const sd of [-1, 1]) B.box(0.06, 3.1, 0.06, shelfM, x, 0, z + sd * 0.42, { cast: false });
    B.colliders.push([x0, x1, z - 0.45, z + 0.45]);
    for (let lv = 0; lv < 4; lv++) for (let x = x0 + 0.35; x < x1 - 0.3; x += 0.62) for (const side of [-1, 1]) { if (Math.random() < 0.15) continue; boxSpots.push([x, 0.33 + lv * 0.75, z + side * 0.22, 0.4 + Math.random() * 0.18]); }
  };
  B.batchStart(); for (const z of [-7, -3, 1, 5]) { shelf(-12, -1.6, z); shelf(1.6, 11, z); } B.batchEnd();
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, boxSpots.length); const m4 = new THREE.Matrix4(), c = new THREE.Color();
    boxSpots.forEach(([x, y, z, hh], i) => { const ww = 0.48 + Math.random() * 0.06; m4.compose(V(x, y - 0.21 + hh / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (Math.random() - 0.5) * 0.12, 0)), V(ww, hh, 0.36)); im.setMatrixAt(i, m4); c.setHSL(0.08, 0.25 + Math.random() * 0.2, 0.62 + Math.random() * 0.2); im.setColorAt(i, c); });
    im.receiveShadow = true; B.group.add(im); }
  // 바닥의 짐과 책상
  for (const [n, x, z, r] of [['cargo_A_stacked', -13.2, -9.6, 0], ['cargo_B_packed', 13.2, 9.4, 0], ['Pallet_Small_Decorated_A', -13.4, 3, 0.3], ['Barrel_B', 13.6, -9.6, 0]]) B.prop(n, x, z, { hgt: n.startsWith('Barrel') ? 1 : 1.2, ry: r, collide: true });
  B.prop('lamp_table', 0.6, 9.6, { hgt: 0.45, y: 0.8 }); B.prop('cabinet_small', -1.4, 10.5, { hgt: 1.0, ry: Math.PI, collide: true });
  // 경고등·조명 (어두운 파란빛)
  const lights = [];
  for (const [x, z] of [[-8, -9.5], [6, -9.5], [-13, 8.5], [12, 8.5]]) { const p = new THREE.PointLight(0x7fa6ff, 5, 9, 2); p.position.set(x, 3.6, z); B.group.add(p); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.2), new THREE.MeshBasicMaterial({ color: 0xbcd0ff })); lamp.position.set(x, 4.2, z); B.group.add(lamp); lights.push(p); }
  // 단말 (끝)
  B.box(0.06, 0.7, 1.2, M(0x111418), 13.6, 1.0, 0);
  const term = B.plane(1.0, 0.6, new THREE.MeshBasicMaterial({ color: 0x5fe3c0, toneMapped: false }), 13.56, 1.35, 0, -Math.PI / 2);
  const termLight = new THREE.PointLight(0x5fe3c0, 3, 5, 2); termLight.position.set(12.6, 1.6, 0); B.group.add(termLight);
  B.sign([{ t: '부품 이력 단말', size: 46, color: '#5fe3c0' }], 1.6, 0.36, 13.55, 2.3, 0, -Math.PI / 2, { w: 512, h: 110, bg: '#08131a' });
  // 들어온 통풍구 (입구)
  B.box(1.4, 1.0, 0.1, M(0x111418), -14.8, 0.2, 9, { ry: Math.PI / 2 });
  for (let k = 0; k < 5; k++) B.box(1.2, 0.04, 0.05, M(0x5a6570), -14.75, 0.32 + k * 0.17, 9, { ry: Math.PI / 2, cast: false });
  // 문서 자리 표시 (빛나는 상자)
  const docGlow = new THREE.MeshBasicMaterial({ color: 0xffd36b });
  const docs = { flyer: V(-6, 0, -0.9), paper: V(-12.6, 0, -5), memo: V(-13.6, 0, 9.6), sports: V(6, 0, 3), vote: V(9, 0, -9.6), tablet: V(0, 0, 7.6) };
  for (const p of Object.values(docs)) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.22), docGlow); m.position.set(p.x, 0.95, p.z); B.group.add(m); B.box(0.7, 0.9, 0.5, M(0x3a434d), p.x, 0, p.z, { collide: false }); }
  // 경비 책상
  B.box(1.8, 0.8, 0.8, M(0x3e4650), 0, 0, 9.6, { collide: true }); B.prop('chair_A', 0, 10.3, { hgt: 0.9, ry: Math.PI });
  Object.assign(B.points, { spawn: V(-13.6, 0, 9), terminal: V(12.2, 0, 0), termLook: V(13.6, 1.3, 0), ...docs });
  // 순찰 경로 (드론 3대)
  const routes = [
    [V(-12.5, 0, -5), V(-1, 0, -5), V(-1, 0, -9.4), V(-12.5, 0, -9.4)],
    [V(0, 0, -9.5), V(0, 0, 9), V(0, 0, -9.5)],
    [V(12.8, 0, 3), V(2, 0, 3), V(2, 0, 7), V(12.8, 0, 7)],
  ];
  return B.finish({ bounds: [-14.6, 14.6, -10.6, 10.6], ceiling: 4.8, background: new THREE.Color(0x07090d), fog: new THREE.Fog(0x07090d, 14, 40), portraitBg: new THREE.Color(0x10151d), envIntensity: 0.25, exposure: 0.95, routes, term });
}
