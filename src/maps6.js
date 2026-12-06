// 6장 장소: 하람 초등학교 돔 체육관 = 임시 대피소 (폭풍 밤, 비상등)
import { THREE } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, canvasTex } from './maps.js';
import { stringLights } from './deco.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const R = 14; // 돔 반지름

export async function buildShelter() {
  await loadProps();
  const B = new Builder();
  const L = B.light(0xffe1bd, 0x3a3128, 0.7, 0xffd4a0, 0.35, V(4, 12, 6), V(0, 0, 0), 14);
  // 바닥: 체육관 마루 + 코트 선
  const floor = M(0xffffff, { roughness: 0.55, map: canvasTex(1024, 1024, (g, w, h) => {
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 64; x < w + 128; x += 128) { g.fillStyle = `hsl(${30 + rnd(-3, 3)},${48 + rnd(-6, 6)}%,${52 + rnd(-6, 5)}%)`; g.fillRect(x - 128, y, 128, 32); g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(x - 128, y + 31, 128, 1); g.fillRect(x - 1, y, 1, 32); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, 150, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w / 2, h - 40); g.stroke();
    g.strokeStyle = 'rgba(30,136,229,.9)'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45, 0, 7); g.stroke();
  }) });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(R, 64), floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; B.group.add(fl);
  // 둥근 벽 (창문 띠) + 돔 지붕 (갈빗대)
  const wallTex = canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b7ab96'; g.fillRect(0, h - 40, w, 40);
    for (let i = 0; i < 16; i++) { const x = i * w / 16 + 30; const gr = g.createLinearGradient(0, 40, 0, 150); gr.addColorStop(0, '#1c2a36'); gr.addColorStop(1, '#0e151c'); g.fillStyle = gr; g.fillRect(x, 40, w / 16 - 60, 110); g.strokeStyle = '#6d6455'; g.lineWidth = 6; g.strokeRect(x, 40, w / 16 - 60, 110);
      g.strokeStyle = 'rgba(160,190,220,.35)'; g.lineWidth = 1.2; for (let k = 0; k < 14; k++) { const rx = x + rnd(4, w / 16 - 64), ry = 44 + rnd(0, 60); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + rnd(-3, 3), ry + rnd(20, 50)); g.stroke(); } }
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 4.2, 64, 1, true), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: 0.85 })); wall.position.y = 2.1; wall.receiveShadow = true; B.group.add(wall);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8e8778, side: THREE.BackSide, roughness: 0.9 })); dome.scale.y = 0.55; dome.position.y = 4.2; B.group.add(dome);
  const ribM = M(0xcfc8b8, { roughness: 0.6 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * Math.PI / 2; pts.push(V(Math.cos(a) * Math.cos(t) * (R - 0.15), 4.2 + Math.sin(t) * R * 0.55 - 0.1, Math.sin(a) * Math.cos(t) * (R - 0.15))); } const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 6), ribM); B.group.add(tube); }
  // 꺼진 큰 조명 + 비상등 (따뜻한 랜턴)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.cyl(0.6, 0.6, 0.12, M(0x555555), Math.cos(a) * 6, 9.6, Math.sin(a) * 6, 16); }
  const lantern = (x, z, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); B.group.add(g); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffc86b, emissiveIntensity: 1.4 })); body.position.y = 0.14; g.add(body); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.06, 10), M(0x263238)); cap.position.y = 0.29; g.add(cap); return g; };
  for (const [x, z, y] of [[-5.6, -3.6, 0.48], [5.2, 4.2, 0.48], [-6.4, 5.6, 0.82], [7.8, -5.4, 0.82], [0.6, -8.8, 1.0], [-10, -1, 0.82]]) lantern(x, z, y);
  for (const [x, z] of [[-5, -3], [5, 4], [-7, 6], [7, -6], [0, -8], [-9.5, -1]]) { const l = new THREE.PointLight(0xffc27a, 7, 9, 1.8); l.position.set(x, 1.6, z); B.group.add(l); }
  stringLights(B, V(-9, 3.6, -8), V(0, 3.4, -11), { n: 12 }); stringLights(B, V(0, 3.4, -11), V(9, 3.6, -8), { n: 12 });
  // 간이 침대 (접이식 틀 + 매트 + 담요 + 베개)
  const frameM = M(0x546e7a, { metalness: 0.5, roughness: 0.4 }), padM = M(0x90a4ae, { roughness: 0.9 });
  const blanketM = [0xc62828, 0x1565c0, 0x2e7d32, 0xf9a825, 0x6a1b9a, 0x00838f].map(c => M(c, { roughness: 1 }));
  const cot = (x, z, ry, k) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
    for (const sx of [-0.88, 0.88]) for (const sz of [-0.3, 0.3]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.04), frameM); leg.position.set(sx, 0.18, sz); g.add(leg); }
    const pad = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.12, 0.72, 3, 0.05), padM); pad.position.y = 0.42; pad.castShadow = pad.receiveShadow = true; g.add(pad);
    const bl = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.08, 0.78, 3, 0.04), blanketM[k % 6]); bl.position.set(0.3, 0.52, 0); bl.rotation.z = 0.03; bl.castShadow = true; g.add(bl);
    const pil = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.12, 0.56, 3, 0.06), M(0xf5f5f5)); pil.position.set(-0.68, 0.54, 0); g.add(pil);
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hw = (2 * c + 0.8 * s) / 2, hd = (2 * s + 0.8 * c) / 2; B.colliders.push([x - hw, x + hw, z - hd, z + hd]);
  };
  let k = 0;
  for (const ring of [{ r: 11.6, n: 14, skip: [3, 4, 10, 11] }]) for (let i = 0; i < ring.n; i++) { if (ring.skip.includes(i)) continue; const a = i / ring.n * Math.PI * 2 + 0.1; cot(Math.cos(a) * ring.r, Math.sin(a) * ring.r, -a + Math.PI / 2, k++); }
  for (const [x, z, ry] of [[-6.2, -4.2, 0.2], [-6.6, -2.4, 0.1], [5.6, 3.6, -0.3], [6.2, 5.2, -0.2], [-3.8, 6.4, 1.4]]) cot(x, z, ry, k++);
  // 담요 더미 + 구호품 탁자 (물병, 상자)
  const table = (x, z, ry, w = 2.2) => { B.box(w, 0.06, 0.8, M(0xeeeeee, { roughness: 0.5 }), x, 0.74, z, { ry, collide: true }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = x + Math.cos(ry) * sx * (w / 2 - 0.1) + Math.sin(ry) * sz * 0.32, lz = z - Math.sin(ry) * sx * (w / 2 - 0.1) + Math.cos(ry) * sz * 0.32; B.box(0.04, 0.74, 0.04, frameM, lx, 0, lz); } };
  table(-7.2, -0.4, Math.PI / 2 + 0.4);
  const fold = [0xc62828, 0x1565c0, 0x2e7d32, 0xf9a825, 0x8d6e63];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.1, 0.44, 3, 0.04), M(fold[i % 5], { roughness: 1 })); b.position.set(-7.3 + rnd(-0.05, 0.05), 0.83 + i * 0.1, -0.6 + rnd(-0.04, 0.04)); b.rotation.y = 0.4 + rnd(-0.1, 0.1); b.castShadow = true; B.group.add(b); }
  B.prop('kitchentable_A_large', 4.0, 8.4, { hgt: 0.78, ry: 0.25, collide: true });
  B.prop('stew_pot', 5.1, 8.7, { hgt: 0.4, y: 0.8, ry: 0.4 });
  for (const [x, z] of [[4.6, 8.1], [4.8, 8.25]]) B.prop('bowl', x, z, { hgt: 0.08, y: 0.8, ry: Math.random() * 3 });
  B.prop('pot_large', 6.3, 8.0, { hgt: 0.42, ry: 0.6 });
  for (const [n, x, z, ry] of [['crate_buns', 2.0, 9.4, 0.2], ['crate_carrots', 2.9, 9.9, -0.3], ['crate_potatoes', 6.0, 9.6, 0.5], ['crate_tomatoes', 1.6, 8.6, 1.2]]) B.prop(n, x, z, { hgt: 0.42, ry, collide: true });
  const bottle = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.55, roughness: 0.1 }), capM = M(0x1565c0);
  for (let i = 0; i < 14; i++) { const x = 2.6 + (i % 7) * 0.2, z = 8.2 + Math.floor(i / 7) * 0.26; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10), bottle); b.position.set(x, 0.93, z); B.group.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), capM); c.position.set(x, 1.065, z); B.group.add(c); }
  B.sign([{ t: '구호품 나눔', size: 50, color: '#fff' }, { t: '물 · 담요 · 배터리', size: 30, weight: 500 }], 1.8, 0.55, 4.0, 1.9, 8.95, Math.PI + 0.25, { w: 640, h: 200, bg: '#00796b' });
  // 확성기 연단
  B.box(2.6, 0.3, 1.6, M(0x5d4037), 0, 0, -10.4, { collide: true });
  B.box(0.5, 1.0, 0.4, M(0x3e2723), 0, 0.3, -10.1, { collide: true });
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.06, 0.4, 14, 1, true), M(0xeeeeee, { side: THREE.DoubleSide })); horn.rotation.x = Math.PI / 2; horn.position.set(0.5, 2.6, -10.6); B.group.add(horn);
  B.box(0.06, 2.4, 0.06, frameM, 0.5, 0.3, -10.8);
  B.sign([{ t: '하람 임시 대피소', size: 56, color: '#fff' }, { t: '서로를 지켜요', size: 34, weight: 500, color: '#ffe082' }], 3.2, 0.8, 0, 3.4, -12.9, 0, { w: 1024, h: 260, bg: '#1a237e' });
  // 구호 단체 지도 게시판 (세계 지도 + 인구 피라미드)
  const mapBoard = canvasTex(1024, 640, (g, w, h) => {
    g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d47a1'; g.font = '700 54px "Noto Sans KR",sans-serif'; g.fillText('세계 구호 단체 · 활동 지도', 40, 76);
    g.fillStyle = '#b3d4ea'; g.fillRect(40, 110, 620, 380); g.fillStyle = '#8bb174';
    for (const [x, y, rw, rh] of [[110, 170, 140, 90], [150, 280, 80, 140], [330, 160, 110, 80], [340, 260, 90, 120], [450, 150, 170, 120], [540, 330, 80, 60]]) { g.beginPath(); g.ellipse(x + rw / 2, y + rh / 2, rw / 2, rh / 2, 0.2, 0, 7); g.fill(); }
    g.fillStyle = '#e53935'; for (const [x, y] of [[180, 220], [190, 350], [380, 200], [380, 320], [520, 200], [580, 350]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    g.fillStyle = '#263238'; g.font = '500 30px "Noto Sans KR",sans-serif'; g.fillText('나라별 인구 피라미드', 700, 150);
    for (let j = 0; j < 2; j++) { const cx = 790 + j * 140, base = 460; for (let i = 0; i < 8; i++) { const v = j ? [3, 4, 5, 6, 7, 8, 7, 5][i] : [12, 11, 10, 8, 6, 4, 3, 2][i]; g.fillStyle = '#64b5f6'; g.fillRect(cx - v * 6, base - i * 30, v * 6, 24); g.fillStyle = '#f48fb1'; g.fillRect(cx, base - i * 30, v * 6, 24); } g.fillStyle = '#37474f'; g.fillText(j ? '나라 B' : '나라 A', cx - 46, base + 70); }
  });
  B.box(4.2, 2.8, 0.1, M(0x4e342e), -11.4, 0.9, -4.6, { ry: Math.PI / 2 - 0.45, collide: true });
  const mb = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), new THREE.MeshStandardMaterial({ map: mapBoard, roughness: 0.8 })); mb.position.set(-11.3, 2.3, -4.6); mb.rotation.y = Math.PI / 2 - 0.45; mb.position.x += Math.cos(-0.45) * 0.07; mb.position.z += Math.sin(0.45) * 0.07; B.group.add(mb);
  // 배치 담당 책상 (명단·클립보드)
  B.prop('table_round_A', -8.4, 6.0, { hgt: 0.76, ry: 0.9, collide: true });
  B.sign([{ t: '대피소 배치 안내', size: 44, color: '#fff' }, { t: '구역별 정원을 지켜 주세요', size: 28, weight: 500 }], 1.6, 0.5, -8.6, 1.55, 6.4, Math.PI + 0.9, { w: 640, h: 200, bg: '#4527a0' });
  // 안전 띠 (기둥 + 노랑·검정 띠) — 한쪽은 아직 비어 있음
  const tape = M(0xffffff, { map: canvasTex(256, 32, (g, w, h) => { for (let x = -h; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#212121' : '#fdd835'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 16 + h, h); g.lineTo(x + h, h); g.fill(); } }), side: THREE.DoubleSide });
  tape.map.wrapS = THREE.RepeatWrapping; tape.map.repeat.set(4, 1);
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.25; const x = Math.cos(a) * 9.2, z = Math.sin(a) * 9.2; B.cyl(0.05, 0.07, 1.0, M(0xff6f00), x, 0, z, 10); if (i < 6) { const a2 = a + 0.25; const x2 = Math.cos(a2) * 9.2, z2 = Math.sin(a2) * 9.2; const p = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(x2 - x, z2 - z), 0.09), tape); p.position.set((x + x2) / 2, 0.9, (z + z2) / 2); p.rotation.y = -Math.atan2(z2 - z, x2 - x); B.group.add(p); } }
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.07, 10, 20), M(0xfdd835)); roll.rotation.x = Math.PI / 2; roll.position.set(Math.cos(0.65) * 9.6, 0.07, Math.sin(0.65) * 9.6); B.group.add(roll);
  // 의료 구석 (산소 발생기) + 발전기 (출입문 옆)
  B.box(0.5, 0.9, 0.4, M(0xe0e0e0, { roughness: 0.4 }), 9.2, 0, -6.6, { collide: true }); B.box(0.36, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0x4caf50 }), 9.2, 0.62, -6.38);
  B.sign([{ t: '+ 의료 구역', size: 50, color: '#c62828' }], 1.2, 0.36, 9.6, 1.7, -7.4, -0.9, { w: 512, h: 150, bg: '#ffffff' });
  B.prop('generator', -3.4, 11.2, { hgt: 0.9, ry: 0.3, collide: true });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-3.0, 0.2, 10.9), V(-1.5, 0.03, 9.5), V(2, 0.03, 9.6), V(8.6, 0.03, -2), V(9.1, 0.3, -6.3)]), 40, 0.025, 6), M(0x212121)); B.group.add(cable);
  // 출입문 (비 오는 밖)
  B.box(2.8, 2.6, 0.2, M(0x37474f, { metalness: 0.5, roughness: 0.4 }), 0, 0, 13.85);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), new THREE.MeshBasicMaterial({ color: 0x0b1218 })); doorGlass.position.set(0, 1.25, 13.72); doorGlass.rotation.y = Math.PI; B.group.add(doorGlass);
  B.sign([{ t: '비상구', size: 50, color: '#fff' }], 0.9, 0.3, 0, 2.95, 13.7, Math.PI, { w: 384, h: 128, bg: '#2e7d32' });
  // 아이들 그림 (벽)
  const draw = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#fffde7'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb300'; g.beginPath(); g.arc(90, 80, 40, 0, 7); g.fill(); g.fillStyle = '#43a047'; g.fillRect(0, 190, w, 66); g.fillStyle = '#e53935'; g.fillRect(220, 110, 90, 80); g.fillStyle = '#6d4c41'; g.beginPath(); g.moveTo(205, 112); g.lineTo(265, 60); g.lineTo(325, 112); g.fill(); g.fillStyle = '#1e88e5'; g.font = '700 34px "Noto Sans KR",sans-serif'; g.fillText('비 그치면 집에 가요', 150, 240); });
  const dp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: draw })); const da = 2.2; dp.position.set(Math.cos(da) * 13.8, 1.7, Math.sin(da) * 13.8); dp.lookAt(0, 1.7, 0); B.group.add(dp);
  // 바닥 담요 깔개·가방
  for (const [n, x, z, ry] of [['rug_rectangle_stripes_A', 2.4, -4.2, 0.3], ['rug_oval_A', -2, 3.2, -0.4], ['rug_rectangle_stripes_A', 3.6, 0.6, 1.2]]) B.prop(n, x, z, { s: 0.9, ry });
  for (const [n, x, z] of [['pillow_A', 2.0, -4.0], ['pillow_B', -2.3, 3.0], ['pillow_A', 3.9, 0.9]]) B.prop(n, x, z, { hgt: 0.16, ry: Math.random() * 3 });
  for (const [x, z] of [[-6.6, -5.2], [6.8, 3.0], [2.0, -4.6]]) B.prop('Box_B', x, z, { hgt: 0.3, ry: rnd(0, 3) });
  // 천둥 때 창문이 번쩍
  let next = 4; const flash = new THREE.PointLight(0xcfe3ff, 0, 40, 1); flash.position.set(0, 6, 0); B.group.add(flash);
  B.updaters.push((dt, t) => { if (t > next) { next = t + rnd(6, 12); flash.intensity = 60; } flash.intensity *= Math.pow(0.02, dt); });
  Object.assign(B.points, {
    spawn: V(0, 0, 11.6), door: V(0, 0, 12.6), speaker: V(0, 0.3, -10.4), blanket: V(-6.4, 0, -0.9), manager: V(7.4, 0, 5.0),
    band: V(6.6, 0, 6.4), placement: V(-7.8, 0, 5.0), board: V(-9.6, 0, -3.6), olivia: V(4.8, 0, -6.2), generator: V(-3.0, 0, 10.0),
    medical: V(8.0, 0, -5.6), oxygen: V(9.2, 0, -6.6), tony: V(-1.6, 0, 9.4), bitty: V(1.6, 0, 9.6), center: V(0, 0, 0), relief: V(4.0, 0, 7.6),
  });
  return B.finish({ ambience: 'shelter', music: 'shelter', bounds: [-9.6, 9.6, -9.6, 12.6], background: new THREE.Color(0x14100c), fog: new THREE.Fog(0x14100c, 30, 60), portraitBg: new THREE.Color(0x3a2c20), envIntensity: 0.2, exposure: 1.0, ceiling: 9, lights: L });
}
