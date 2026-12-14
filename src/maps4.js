// 4장 장소: 토니 수리점(안) / 옥상 (밤, 별)
import { THREE, QUALITY } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, TEX, canvasTex } from './maps.js';
import { skyDome, skylineRing } from './street.js';
import { waterTank, acUnit, laundry, telescope, planter, stringLights } from './deco.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ================= 토니 수리점 (밤, 따뜻한 조명) ================= */
export async function buildWorkshop({ mode = 'night', dinner = false, momBox = false } = {}) {
  const dawn = mode === 'dawn', dark = mode === 'blackout'; // blackout: 정전된 밤 (전등 꺼짐, 건전지 랜턴만)
  await loadProps();
  const B = new Builder();
  B.light(dark ? 0x8a8fb0 : 0xffe2c2, dark ? 0x241c18 : 0x4a382a, dark ? 0.42 : 0.95, dark ? 0x9fb2d8 : 0xffc890, dark ? 0.25 : 0.8, V(2, 6, 4), V(0, 0, 0), 8);
  const fill = new THREE.PointLight(0xffd2a0, dark ? 0 : 3.5, 8, 1.8); fill.position.set(-1.2, 2.9, 1.6); B.group.add(fill);
  const floor = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) { g.fillStyle = `hsl(28,${30 + Math.random() * 10}%,${30 + Math.random() * 8}%)`; g.fillRect(x + ((y / 64) % 2) * 64, y, 126, 62); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; g.fillRect(Math.random() * w, Math.random() * h, 8, 1); } }, [3, 2]), roughness: 0.75 });
  B.plane(10, 8, floor, 0, 0, 0, 0, -Math.PI / 2);
  const wall = M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#c9b79c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,70,50,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = 'rgba(60,40,25,.25)'; g.fillRect(0, h - 40, w, 40); }, [3, 1]), roughness: 0.9 });
  const H = 3.4;
  B.batchStart();
  B.box(10, H, 0.2, wall, 0, 0, -4, { collide: true }); B.box(0.2, H, 8, wall, -5, 0, 0, { collide: true }); B.box(0.2, H, 8, wall, 5, 0, 0, { collide: true });
  B.box(3.6, H, 0.2, wall, -3.2, 0, 4, { collide: true }); B.box(3.6, H, 0.2, wall, 3.2, 0, 4, { collide: true }); B.box(2.8, 0.9, 0.2, wall, 0, H - 0.9, 4);
  B.batchEnd();
  B.box(10, 0.15, 8, M(0x3e2c20), 0, H, 0, { cast: false });
  for (let x = -4; x <= 4; x += 2) B.box(0.18, 0.22, 8, M(0x5d4030), x, H - 0.22, 0, { cast: false });
  // 유리문 (바깥 골목 불빛)
  B.box(2.4, 2.5, 0.05, new THREE.MeshStandardMaterial({ color: 0x9ec7d8, transparent: true, opacity: 0.3, roughness: 0.05 }), 0, 0, 4.02);
  const street = new THREE.PointLight(dawn ? 0x9cc3ff : dark ? 0x7f95c8 : 0xffb070, dawn ? 7 : dark ? 1.6 : 4, dawn ? 9 : 7, 2); street.position.set(0, 2.2, 5); B.group.add(street);
  if (dawn) { const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide })); shaft.position.set(0, 1.3, 2.6); shaft.rotation.x = -0.75; B.group.add(shaft); }
  // 작업대
  const bench = M(0x7a5638, { map: TEX.wood(), roughness: 0.7 });
  B.box(3.4, 0.92, 1.1, bench, -2.6, 0, -3.25, { collide: true });
  B.box(3.4, 1.4, 0.06, M(0x6b5544), -2.6, 1.0, -3.78); // 공구판
  for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, rnd(0.18, 0.4), 0.02), M([0x9e9e9e, 0xc62828, 0x1565c0, 0x424242][i % 4], { metalness: 0.6, roughness: 0.4 })); t.position.set(-4.0 + i * 0.25, rnd(1.4, 1.9), -3.73); t.rotation.z = rnd(-0.2, 0.2); B.group.add(t); }
  // 작업대 위: 라디오 몸통, 녹음기, 납땜기, 스탠드 조명
  const radio = (x, z, c, s = 1) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.28 * s, 0.18 * s), M(c, { roughness: 0.6 })); g.add(b); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.09 * s, 16), M(0x2b2b2b)); sp.position.set(-0.12 * s, 0, 0.091 * s); g.add(sp); const dial = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.07 * s, 0.01), M(0xf5e6c8)); dial.position.set(0.12 * s, 0.05 * s, 0.091 * s); g.add(dial); g.position.set(x, 0.92 + 0.14 * s, z); g.castShadow = true; B.group.add(g); return g; };
  radio(-3.7, -3.2, 0x8d6e63); radio(-1.4, -3.45, 0x546e7a, 0.8);
  const rec = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.22), M(0x37474f, { metalness: 0.3, roughness: 0.5 })); rec.add(b); for (const x of [-0.07, 0.07]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16), M(0xbdbdbd, { metalness: 0.7 })); r.position.set(x, 0.04, 0); rec.add(r); } const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff5252 })); led.position.set(0.14, 0.04, 0.09); rec.add(led); rec.position.set(-2.4, 0.96, -3.1); B.group.add(rec); }
  B.prop('lamp_table', -1.3, -3.55, { hgt: 0.36, y: 0.92 });
  const desk = new THREE.PointLight(0xffd59a, dark ? 0 : 6, 4, 2); desk.position.set(-2.2, 1.6, -3.0); B.group.add(desk);
  // 선반: 고친 물건들
  // 선반 두 개 (직접 짠 나무 선반): 고친 물건들
  const shelfM = M(0x7b5a3e, { map: TEX.wood(), roughness: 0.75 });
  const shelf = (x, z, ry, len) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
    const add = (w, h, d, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), shelfM); m.position.set(px, py + h / 2, pz); m.castShadow = m.receiveShadow = true; g.add(m); };
    for (const sx of [-len / 2, len / 2]) add(0.06, 2.1, 0.42, sx, 0, 0);
    for (const y of [0.05, 0.6, 1.15, 1.7]) add(len, 0.04, 0.42, 0, y, 0);
    add(len, 2.1, 0.02, 0, 0, -0.2);
    return g; };
  const sh1 = shelf(4.72, -2.0, -Math.PI / 2, 2.2), sh2 = shelf(-4.72, 0.4, Math.PI / 2, 1.8);
  B.colliders.push([4.45, 5, -3.1, -0.9], [-5, -4.45, -0.5, 1.3]);
  const onShelf = (g, x, y, obj) => { obj.position.set(x, y, 0.02); g.add(obj); };
  const smallRadio = (c, sc) => { const r = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.4 * sc, 0.24 * sc, 0.16 * sc), M(c, { roughness: 0.6 })); b.position.y = 0.12 * sc; r.add(b); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.07 * sc, 14), M(0x2b2b2b)); sp.position.set(-0.09 * sc, 0.12 * sc, 0.081 * sc); r.add(sp); return r; };
  [[0xa1887f, -0.7, 0.64], [0x90a4ae, 0.1, 0.64], [0xffb74d, 0.7, 1.19], [0x81c784, -0.4, 1.19], [0xd7ccc8, 0.5, 1.74]].forEach(([c, x, y]) => onShelf(sh1, x, y, smallRadio(c, 1)));
  for (const [x, y, c] of [[-0.5, 0.09, 0x8d6e63], [0.3, 0.09, 0x6d4c41], [0.0, 1.19, 0x455a64]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.3), M(c, { roughness: 0.9 })); b.position.y = 0.15; const gg = new THREE.Group(); gg.add(b); onShelf(sh1, x, y, gg); }
  [[0xffcc80, -0.5, 0.64], [0x80cbc4, 0.4, 0.64], [0xbcaaa4, -0.2, 1.19], [0x9fa8da, 0.5, 1.74]].forEach(([c, x, y]) => onShelf(sh2, x, y, smallRadio(c, 0.9)));
  for (const [x, y] of [[-0.4, 1.74], [0.2, 0.09]]) { const clock = new THREE.Group(); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20), M(0xf5f5f5)); f.rotation.x = Math.PI / 2; f.position.y = 0.15; clock.add(f); onShelf(sh2, x, y, clock); }
  // 선풍기들
  for (const [x, z] of [[-4.3, 2.4], [-3.7, 3.1]]) { const g = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), M(0xe0e0e0)); pole.position.y = 0.5; const head = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 20), M(0xe0e0e0)); head.position.set(0, 1.12, 0); head.rotation.y = Math.PI / 2; const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 16), M(0xe0e0e0)); g.add(pole, head, base); g.position.set(x, 0, z); B.group.add(g); }
  // 벽의 액자: 엘라와 아기
  const photo = canvasTex(512, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f3c99a'); gr.addColorStop(1, '#c98f6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#6d4c41'; g.beginPath(); g.ellipse(210, 170, 70, 85, 0, 0, 7); g.fill(); g.fillStyle = '#f1d3b8'; g.beginPath(); g.ellipse(210, 190, 52, 62, 0, 0, 7); g.fill(); g.fillStyle = '#5c4033'; g.fillRect(150, 110, 120, 40); g.fillStyle = '#90caf9'; g.fillRect(130, 250, 170, 140); g.fillStyle = '#fff3e0'; g.beginPath(); g.ellipse(320, 290, 46, 40, 0, 0, 7); g.fill(); g.fillStyle = '#f1d3b8'; g.beginPath(); g.arc(320, 270, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 60); g.fillStyle = '#3e2723'; g.font = 'italic 26px serif'; g.fillText('엘라 & 올리비아', 300, 370); });
  B.box(0.95, 0.75, 0.05, M(0x4e342e), 1.6, 1.55, -3.88); B.plane(0.82, 0.62, M(0xffffff, { map: photo, roughness: 0.6 }), 1.6, 1.92, -3.85);
  // 계단 (2층 집으로)
  const stepM = M(0x9a7552, { map: TEX.wood() });
  for (let i = 0; i < 9; i++) B.box(1.2, (i + 1) * 0.2, 0.32, stepM, 4.2, 0, 3.6 - i * 0.32, { cast: false });
  B.box(0.06, 1.0, 2.9, M(0x3e2a1e), 3.58, 1.0, 2.2, { cast: false }); // 난간
  B.colliders.push([3.6, 4.8, 0.7, 3.8]);
  // 의자, 상자, 깔개
  B.prop('chair_C', -3.6, -2.3, { hgt: 0.85, ry: Math.PI * 0.85 }); B.prop('chair_stool', 1.4, -2.6, { hgt: 0.6 }); B.prop('rug_oval_A', 0, 0.6, { s: 1.5, cast: false });
  for (const [x, z] of [[2.9, -3.45], [3.4, -3.1]]) B.prop('Box_B', x, z, { hgt: 0.45, collide: true });
  // 엘라의 상자 (작업대 위): 나무 상자 + 시가 적힌 공책 + 누렇게 바랜 신문 + 사진 한 장
  if (momBox) {
    B.prop('Box_A', -1.75, -3.35, { hgt: 0.2, y: 0.92, ry: 0.2 });
    const nb = canvasTex(256, 340, (g, w, h) => { g.fillStyle = '#f7efd9'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,120,170,.25)'; for (let y = 50; y < h; y += 22) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); } g.fillStyle = '#4a3a2a'; g.font = '700 22px serif'; g.fillText('불빛 하나', 70, 36); g.font = '15px serif'; ['골목 끝 창문에', '불빛 하나 켜 둔다', '', '늦게 오는 사람', '길 잃지 말라고'].forEach((t, i) => g.fillText(t, 24, 70 + i * 22)); g.fillText('— 엘라', 170, 320); });
    const np = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26), M(0xffffff, { map: nb, roughness: 0.9 })); np.rotation.x = -Math.PI / 2; np.rotation.z = -0.2; np.position.set(-3.05, 0.925, -2.95); B.group.add(np);
    const nw = canvasTex(320, 240, (g, w, h) => { g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.font = '800 24px serif'; g.fillText('하람 타워 화재', 20, 40); g.fillStyle = 'rgba(40,40,40,.55)'; for (let y = 60; y < h - 10; y += 14) g.fillRect(20, y, w - 40 - (y % 3) * 20, 6); g.fillStyle = '#7a6a50'; g.fillRect(200, 60, 100, 70); });
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), M(0xffffff, { map: nw, roughness: 0.95 })); wp.rotation.x = -Math.PI / 2; wp.rotation.z = 0.15; wp.position.set(-2.0, 0.926, -2.92); B.group.add(wp);
    B.points.box = V(-2.2, 0, -2.3); B.points.boxLook = V(-2.2, 0.95, -3.1);
  }
  // 정전된 밤의 저녁상 (2층이 찜통이라 가게 바닥에 차림): KayKit 식탁·의자(CC0) + 건전지 랜턴 + 반찬 + 건전지 라디오
  if (dinner) {
    const tbl = B.prop('table_medium', 0.2, 0.9, { hgt: 0.74, collide: true }); const tb = tbl.userData.box; const cx = (tb.min.x + tb.max.x) / 2, cz = (tb.min.z + tb.max.z) / 2, ty = tb.max.y;
    const seats = { tonySeat: V(cx - 1.0, 0, cz), oliviaSeat: V(cx, 0, cz + 0.95), riamSeat: V(cx + 1.0, 0, cz) };
    for (const [k, p] of Object.entries(seats)) { const ry = k === 'oliviaSeat' ? Math.PI : k === 'tonySeat' ? Math.PI / 2 : -Math.PI / 2; /* 의자 앞면이 식탁 쪽 */ B.prop('chair_A', p.x, p.z, { hgt: 0.9, ry }); B.points[k] = p; }
    const bowlM = M(0xf4efe6, { roughness: 0.4 }), riceM = M(0xfbfbf6, { roughness: 0.9 }), dishC = [0xc0392b, 0x6b8e23, 0xd4a017, 0x8d5524];
    const bowl = (x, z, r, fill) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.65, r * 0.8, 18, 1, true), bowlM); b.position.y = r * 0.4; g.add(b); const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 18), M(fill, { roughness: 0.9 })); f.rotation.x = -Math.PI / 2; f.position.y = r * 0.68; g.add(f); g.position.set(x, ty, z); B.group.add(g); };
    for (const [k, p] of Object.entries(seats)) { const dx = Math.sign(cx - p.x) * 0.38, dz = Math.sign(cz - p.z) * 0.32; bowl(p.x + dx, p.z + dz, 0.065, 0xfbfbf6); bowl(p.x + dx + (dz ? 0.16 : 0), p.z + dz + (dx ? 0.16 : 0), 0.06, 0xb5651d); }
    dishC.forEach((c, i) => bowl(cx - 0.3 + (i % 2) * 0.45, cz - 0.18 + Math.floor(i / 2) * 0.3, 0.09, c));
    // 건전지 랜턴 (따뜻한 흰빛) — 정전 밤의 유일한 불빛
    const lan = new THREE.Group(); lan.position.set(cx + 0.15, ty, cz - 0.05); B.group.add(lan);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 14), new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe2a8, emissiveIntensity: 1.4 })); body.position.y = 0.13; lan.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), M(0x2e7d32)); cap.position.y = 0.255; lan.add(cap); const base2 = cap.clone(); base2.position.y = 0.015; lan.add(base2);
    const lanL = new THREE.PointLight(0xffdcae, 5.5, 6, 1.6); lanL.position.set(cx + 0.15, ty + 0.4, cz - 0.05); B.group.add(lanL);
    B.updaters.push((dt, t) => { lanL.intensity = 5.3 + Math.sin(t * 7.3) * 0.15; });
    // 고장 난 선풍기와 고물 상자 (전자석으로 나사 찾기), 작업대 위 건전지 라디오
    B.prop('Box_B', 2.5, -1.6, { hgt: 0.4, collide: true }); B.points.junk = V(2.5, 0, -1.0); B.points.junkLook = V(2.5, 0.4, -1.6);
    B.points.radioLook = V(-3.7, 1.06, -3.2); B.points.radioSpot = V(-3.2, 0, -2.2);
    B.points.table = V(cx, ty, cz);
  }
  Object.assign(B.points, { door: V(0, 0, 3.2), tony: V(-2.4, 0, -2.4), audrey: V(0.4, 0, 0.8), stairs: V(4.2, 1.2, 2.0), olivia: V(4.2, 1.0, 1.7), rec: V(-2.4, 0.96, -3.1), photo: V(1.6, 1.9, -3.85), center: V(0, 0, 0) });
  return B.finish({ music: dawn ? 'dawn' : dark ? undefined : 'memory', ambience: dawn ? 'morning' : dark ? 'nightbugs' : undefined, bounds: [-4.7, 4.7, -3.7, 3.7], ceiling: 3.2, background: new THREE.Color(dark ? 0x0b0a0d : 0x1a120d), portraitBg: new THREE.Color(0x2a1d15), envIntensity: dark ? 0.15 : 0.35, exposure: dark ? 1.05 : 0.95, rec, photo });
}

/* ================= 옥상 (밤, 별이 보이는 곳) ================= */
export async function buildRooftop({ towers = false, dark = false } = {}) { // towers: 멀리 불 밝힌 타워 지역 + 헬리오스 광고판, dark: 옛 주거구역 정전
  await loadProps();
  const B = new Builder();
  B.light(0x5a6f9a, 0x1a1a26, 0.7, 0xaac4ff, 0.45, V(-6, 12, 4), V(0, 0, 0), 14);
  const sky = skyDome('night', { sunDir: V(0.2, -0.5, 0.5) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  if (!dark) B.group.add(skylineRing('night', { radius: 100 })); // 정전 밤: 둘레 도시 불빛 없이 타워 쪽만 밝게
  const roof = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5b6470'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '200,200,210'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [4, 3]), roughness: 0.85 });
  B.plane(16, 12, roof, 0, 0, 0, 0, -Math.PI / 2);
  // 아래로 보이는 동네 (건물 지붕들, 깜깜한 옛 주거구역)
  const below = M(0x1e2430, { roughness: 1 });
  B.box(70, 0.2, 70, below, 0, -12, 0, { cast: false });
  const roofs = []; for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 26; roofs.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const winM = new THREE.MeshBasicMaterial({ color: dark ? 0x3a2c1c : 0xffc77a });
  roofs.forEach(([x, z], i) => { const hgt = rnd(4, 10); B.box(rnd(4, 7), hgt, rnd(4, 7), M([0x3a3f4a, 0x2e333d, 0x444a55][i % 3], { roughness: 0.9 }), x, -12, z, { cast: false }); if (i % 3 === 0) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), winM); w.position.set(x, -12 + hgt * 0.6, z + 2.1); B.group.add(w); } });
  // 파라펫(낮은 벽) + 갓돌 + 난간
  const rail = M(0x8a93a0, { metalness: 0.5, roughness: 0.4 });
  const wallM = M(0xffffff, { map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#7d848c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '30,30,35' : '200,200,205'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = 'rgba(40,30,20,.25)'; for (let x = 0; x < w; x += 23) g.fillRect(x, h * 0.6, 3, h * 0.4); }, [6, 1]), roughness: 0.9 });
  const capM = M(0xa8aeb4, { roughness: 0.7 });
  B.batchStart();
  for (const [w, d, x, z] of [[16.3, 0.22, 0, -6], [16.3, 0.22, 0, 6], [0.22, 12, -8, 0], [0.22, 12, 8, 0]]) { B.box(w, 0.62, d, wallM, x, 0, z, { collide: true }); B.box(w + 0.08, 0.07, d + 0.12, capM, x, 0.62, z); B.box(w, 0.05, d * 0.3, rail, x, 1.12, z); }
  for (let x = -8; x <= 8; x += 1.6) for (const z of [-6, 6]) B.box(0.04, 0.45, 0.04, rail, x, 0.69, z, { cast: false });
  for (let z = -6; z <= 6; z += 1.6) for (const x of [-8, 8]) B.box(0.04, 0.45, 0.04, rail, x, 0.69, z, { cast: false });
  // 바닥 배수 홈, 방수 이음매
  B.box(15.6, 0.02, 0.18, M(0x4a5058), 0, 0, -5.75, { cast: false }); B.box(0.18, 0.02, 11.4, M(0x4a5058), -7.75, 0, 0, { cast: false });
  B.batchEnd();
  // 물탱크 · 실외기 · 태양광 패널 · 위성 안테나
  waterTank(B, -5.6, -3.6);
  const fans = [acUnit(B, 4.3, -5.45), acUnit(B, 5.5, -5.45)];
  B.updaters.push(dt => fans.forEach((f, i) => f.rotation.z += dt * (7 + i)));
  const solar = M(0xffffff, { map: canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#132a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6f8fb8'; g.lineWidth = 2; for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), metalness: 0.5, roughness: 0.25 });
  for (const z of [-3.2, -1.6]) { const pg = new THREE.Group(); pg.position.set(5.6, 0, z); B.group.add(pg);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.1), [rail, rail, solar, rail, rail, rail]); panel.position.y = 0.62; panel.rotation.x = -0.45; panel.castShadow = true; pg.add(panel);
    for (const [px, pz, ph] of [[-0.85, -0.4, 0.86], [0.85, -0.4, 0.86], [-0.85, 0.4, 0.42], [0.85, 0.4, 0.42]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, ph, 0.05), rail); l.position.set(px, ph / 2, pz); pg.add(l); } }
  B.colliders.push([4.6, 6.6, -3.9, -0.9]);
  B.prop('satellite_dish', 6.8, 4.4, { hgt: 1.3, ry: -2.2, collide: true });
  // 빨랫줄
  laundry(B, V(-7.5, 1.85, 2.2), V(-2.2, 1.85, 2.5), [0xffffff, 0xf8bbd0, 0x90caf9, 0xfff59d, 0xc5e1a5]);
  // 텃밭 상자 + 화분
  for (const [x, z, name] of [[-7.2, -0.6, 'crate_lettuce'], [-7.2, 0.4, 'crate_tomatoes'], [-6.3, -0.6, 'crate_carrots']]) B.prop(name, x, z, { hgt: 0.42, ry: Math.PI / 2, collide: true });
  for (const [x, z, c, pl] of [[-7.2, 5.3, 0xb5673d, 'bush'], [-6.4, 5.35, 0x8d6e63, 'flower_red'], [7.2, -0.6, 0xa0522d, 'cactus_medium_B'], [7.25, 0.4, 0xc0703f, 'bush']]) planter(B, x, z, { color: c, plant: pl, ph: 0.55 });
  // 관측 자리: 망원경, 접이식 의자, 작은 탁자(보온병·별자리 책)
  telescope(B, 3.2, -2.2, -0.6);
  B.prop('chair_A', 1.6, 1.6, { hgt: 0.95, ry: -0.7 }); B.prop('chair_B', 3.0, 2.9, { hgt: 0.95, ry: 2.5 });
  const rtable = B.prop(towers ? 'table_round_A' : 'table_round_A_decorated', 2.4, 2.3, { hgt: 0.75, collide: true });
  // 줄전구 두 줄
  if (!dark) { stringLights(B, V(-7.8, 2.5, 5.6), V(7.8, 2.5, 5.6), { n: 22, sag: 0.45 }); stringLights(B, V(-2.0, 2.4, 5.6), V(-2.0, 2.4, -5.8), { n: 16, sag: 0.4 }); }
  for (const [x, z] of [[-7.8, 5.6], [7.8, 5.6], [-2.0, -5.8]]) B.cyl(0.03, 0.035, 2.5, rail, x, 0, z, 8);
  const glow = new THREE.PointLight(0xffd28a, dark ? 2.2 : 6, 9, 2); glow.position.set(0, 2.2, 4.6); B.group.add(glow);
  // 계단실 (문, 비상등, 환기구)
  const hut = M(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6b737c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = 'rgba(30,20,10,.18)'; g.fillRect(0, h - 30, w, 30); }), roughness: 0.9 });
  B.box(2.4, 2.6, 2.0, hut, 6.2, 0, 4.6, { collide: true }); B.box(2.6, 0.12, 2.2, capM, 6.2, 2.6, 4.6);
  B.box(1.0, 2.05, 0.05, M(0x3e4a56, { metalness: 0.5, roughness: 0.4 }), 5.6, 0, 3.58); B.box(0.04, 0.04, 0.08, M(0xd0d0d0, { metalness: 0.8 }), 5.95, 1.0, 3.54);
  B.sign(['비상구'], 0.42, 0.16, 5.6, 2.28, 3.57, 0, { w: 256, h: 96, size: 52, bg: '#1b5e20', fg: '#ffffff' });
  const lamp = new THREE.PointLight(0xfff0d0, 3, 5, 2); lamp.position.set(5.6, 2.3, 3.3); B.group.add(lamp);
  B.box(0.5, 0.3, 0.5, M(0x8a949c, { metalness: 0.6 }), 6.8, 2.72, 5.0);
  if (towers) {
    // 타워 지역: 정전된 옛 주거구역 너머로 대낮처럼 밝은 고층 건물들 (창문 불빛 그림 + 꼭대기 경고등)
    const winTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#0d1628'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 4; y += 10) for (let x = 6; x < w - 4; x += 12) { const r = Math.random(); g.fillStyle = r < 0.8 ? (Math.random() < 0.7 ? '#bfe4ff' : '#ffe6b0') : '#1d2a40'; g.fillRect(x, y, 7, 6); } });
    const towerM = new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }), roofM = new THREE.MeshBasicMaterial({ color: 0x0d1628 });
    const blinks = [];
    [[-34, -70, 9, 62], [-22, -62, 7, 48], [-12, -78, 10, 80], [-1, -66, 8, 58], [10, -74, 9, 72], [21, -60, 7, 44], [32, -72, 10, 66], [44, -64, 8, 50], [-46, -66, 8, 40]].forEach(([x, z, w, hgt]) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, w), [towerM, towerM, roofM, roofM, towerM, towerM]); t.position.set(x, -12 + hgt / 2, z); B.group.add(t);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b3b })); bl.position.set(x, -12 + hgt + 0.6, z); B.group.add(bl); blinks.push(bl); });
    B.updaters.push((dt, t) => blinks.forEach((b, i) => b.visible = Math.sin(t * 2.4 + i) > 0));
    const glowT = new THREE.Mesh(new THREE.PlaneGeometry(140, 40), new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.12, depthWrite: false })); glowT.position.set(0, 10, -80); B.group.add(glowT);
    // 헬리오스 에너지 공사 광고판 (원그래프 + 절약 문구) — 숫자는 문제 화면에서 자세히 봄
    const ad = canvasTex(1024, 576, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0b3d6e'); gr.addColorStop(1, '#1b6aa5'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd54f'; g.font = '800 64px "Noto Sans KR",sans-serif'; g.fillText('HELIOS', 48, 92); g.fillStyle = '#fff'; g.font = '700 40px "Noto Sans KR",sans-serif'; g.fillText('여름철 가정 전력 사용', 48, 160);
      const cx = 760, cy = 330, r = 190; const parts = [[0.38, '#ff7043'], [0.27, '#42a5f5'], [0.2, '#9ccc65'], [0.15, '#ffca28']]; let a0 = -Math.PI / 2; parts.forEach(([v, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a0 + v * Math.PI * 2); g.closePath(); g.fill(); a0 += v * Math.PI * 2; });
      g.strokeStyle = '#0b3d6e'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.font = '800 54px "Noto Sans KR",sans-serif'; g.fillText('냉방을 줄이면', 48, 330); g.fillText('도시가 숨 쉽니다', 48, 400); g.font = '500 30px "Noto Sans KR",sans-serif'; g.fillStyle = '#cfe8ff'; g.fillText('- 헬리오스 에너지 공사', 48, 470); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(32, 18), new THREE.MeshBasicMaterial({ map: ad, toneMapped: false })); board.position.set(-6, 13, -55); board.scale.setScalar(0.8); B.group.add(board);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(1.2, 30, 1.2), roofM); pole.position.set(-6, -10, -55.8); B.group.add(pole);
    B.points.adLook = V(-6, 13, -55);
    // 올리비아의 지도 과제 수첩 (탁자 위, 띠그래프 밑그림)
    const note = canvasTex(512, 360, (g, w, h) => { g.fillStyle = '#fffdf3'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,120,200,.25)'; for (let y = 40; y < h; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#333'; g.font = '700 30px "Noto Sans KR",sans-serif'; g.fillText('우리 동네 하루 전기 (띠그래프)', 24, 52);
      const cols = ['#ef5350', '#ffa726', '#66bb6a', '#42a5f5']; let x = 30; [0.25, 0.35, 0.15, 0.25].forEach((v, i) => { g.fillStyle = cols[i]; g.fillRect(x, 120, v * 440, 70); x += v * 440; }); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(30, 120, 440, 70);
      g.font = '500 24px "Noto Sans KR",sans-serif'; g.fillText('정전 / 냉방 / 조명 / 기타', 30, 240); g.fillStyle = '#c62828'; g.fillText('← 띠 길이를 몇 cm로 그리지?', 30, 300); });
    const np = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), M(0xffffff, { map: note, roughness: 0.9 })); np.rotation.x = -Math.PI / 2; np.rotation.z = 0.3; const tbx = rtable.userData.box; const ncx = (tbx.min.x + tbx.max.x) / 2 - 0.08, ncz = (tbx.min.z + tbx.max.z) / 2 + 0.12; np.position.set(ncx, tbx.max.y + 0.006, ncz); B.group.add(np);
    B.points.notebook = V(ncx, tbx.max.y, ncz);
  }
  Object.assign(B.points, { spawn: V(5.6, 0, 2.8), keeper: V(3.2, 0, -1.2), kid: V(-2.4, 0, -4.4), olivia: V(-1.2, 0, -5.0), edge: V(-1.2, 0, -5.2), center: V(0, 0, 0) });
  return B.finish({ ambience: dark ? 'nightbugs' : 'citynight', music: dark ? undefined : 'memory', bounds: [-7.6, 7.6, -5.6, 5.6], background: new THREE.Color(0x050a16), fog: new THREE.Fog(0x0a1220, 30, 120), portraitBg: new THREE.Color(0x0e1626), envIntensity: 0.25, exposure: 1.0 });
}
