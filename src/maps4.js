// 4장 장소: 토니 수리점(안) / 옥상 (밤, 별)
import { THREE, QUALITY } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, TEX, canvasTex } from './maps.js';
import { skyDome, skylineRing } from './street.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ================= 토니 수리점 (밤, 따뜻한 조명) ================= */
export async function buildWorkshop() {
  await loadProps();
  const B = new Builder();
  B.light(0xffe2c2, 0x4a382a, 0.95, 0xffc890, 0.8, V(2, 6, 4), V(0, 0, 0), 8);
  const fill = new THREE.PointLight(0xffd2a0, 3.5, 8, 1.8); fill.position.set(-1.2, 2.9, 1.6); B.group.add(fill);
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
  const street = new THREE.PointLight(0xffb070, 4, 7, 2); street.position.set(0, 2.2, 5); B.group.add(street);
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
  const desk = new THREE.PointLight(0xffd59a, 6, 4, 2); desk.position.set(-2.2, 1.6, -3.0); B.group.add(desk);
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
  Object.assign(B.points, { door: V(0, 0, 3.2), tony: V(-2.4, 0, -2.4), audrey: V(0.4, 0, 0.8), stairs: V(4.2, 1.2, 2.0), olivia: V(4.2, 1.0, 1.7), rec: V(-2.4, 0.96, -3.1), photo: V(1.6, 1.9, -3.85), center: V(0, 0, 0) });
  return B.finish({ music: 'memory', bounds: [-4.7, 4.7, -3.7, 3.7], ceiling: 3.2, background: new THREE.Color(0x1a120d), portraitBg: new THREE.Color(0x2a1d15), envIntensity: 0.35, exposure: 0.95, rec, photo });
}

/* ================= 옥상 (밤, 별이 보이는 곳) ================= */
export async function buildRooftop() {
  await loadProps();
  const B = new Builder();
  B.light(0x5a6f9a, 0x1a1a26, 0.7, 0xaac4ff, 0.45, V(-6, 12, 4), V(0, 0, 0), 14);
  const sky = skyDome('night', { sunDir: V(0.2, -0.5, 0.5) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  B.group.add(skylineRing('night', { radius: 100 }));
  const roof = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5b6470'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '200,200,210'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [4, 3]), roughness: 0.85 });
  B.plane(16, 12, roof, 0, 0, 0, 0, -Math.PI / 2);
  // 아래로 보이는 동네 (건물 지붕들, 깜깜한 옛 주거구역)
  const below = M(0x1e2430, { roughness: 1 });
  B.box(70, 0.2, 70, below, 0, -12, 0, { cast: false });
  const roofs = []; for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 26; roofs.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const winM = new THREE.MeshBasicMaterial({ color: 0xffc77a });
  roofs.forEach(([x, z], i) => { const hgt = rnd(4, 10); B.box(rnd(4, 7), hgt, rnd(4, 7), M([0x3a3f4a, 0x2e333d, 0x444a55][i % 3], { roughness: 0.9 }), x, -12, z, { cast: false }); if (i % 3 === 0) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), winM); w.position.set(x, -12 + hgt * 0.6, z + 2.1); B.group.add(w); } });
  // 난간
  const rail = M(0x8a93a0, { metalness: 0.5, roughness: 0.4 });
  B.batchStart();
  for (const [w, d, x, z] of [[16, 0.15, 0, -6], [16, 0.15, 0, 6], [0.15, 12, -8, 0], [0.15, 12, 8, 0]]) { B.box(w, 0.6, d, M(0x6c7480), x, 0, z, { collide: true }); B.box(w, 0.06, d + 0.05, rail, x, 1.05, z); }
  for (let x = -8; x <= 8; x += 1) for (const z of [-6, 6]) B.box(0.04, 1.05, 0.04, rail, x, 0, z, { cast: false });
  for (let z = -6; z <= 6; z += 1) for (const x of [-8, 8]) B.box(0.04, 1.05, 0.04, rail, x, 0, z, { cast: false });
  B.batchEnd();
  // 물탱크, 실외기, 빨랫줄, 위성 안테나, 화분
  B.cyl(1.1, 1.1, 2.0, M(0x4f7f9a, { metalness: 0.3, roughness: 0.5 }), -5.6, 0.6, -3.8, 20, { collide: true }); for (const [x, z] of [[-6.3, -4.4], [-4.9, -4.4], [-6.3, -3.2], [-4.9, -3.2]]) B.box(0.1, 0.6, 0.1, rail, x, 0, z);
  for (const x of [4.4, 5.8]) { B.box(1.1, 0.8, 0.6, M(0xd0d4d8), x, 0, -5.4, { collide: true }); const f = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), M(0x37474f)); f.position.set(x, 0.42, -5.09); B.group.add(f); }
  const lineMat = new THREE.LineBasicMaterial({ color: 0xcfd8dc }); { const pts = [V(-7.6, 1.9, 2), V(-2, 1.75, 2.3)]; B.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat)); for (const x of [-7.6, -2]) B.cyl(0.03, 0.03, 1.9, rail, x, 0, x < -5 ? 2 : 2.3, 6); }
  for (const [x, c] of [[-6.6, 0xffffff], [-5.6, 0xffcdd2], [-4.4, 0xbbdefb], [-3.2, 0xfff9c4]]) { const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 })); cl.position.set(x, 1.45, 2.1 + (x + 7.6) * 0.05); B.group.add(cl); }
  { const g = new THREE.Group(); const dish = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, 1.0), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, side: THREE.DoubleSide, metalness: 0.4 })); dish.rotation.x = -2.2; dish.position.y = 1.2; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 8), rail); st.position.y = 0.6; g.add(dish, st); g.position.set(6.6, 0, 4.6); B.group.add(g); }
  for (const [x, z] of [[-7.2, 5.2], [-6.4, 5.3], [7.2, -1], [7.2, 0.4]]) B.prop(Math.random() < 0.5 ? 'cactus_medium_B' : 'cactus_small_A', x, z, { hgt: 0.8 });
  // 망원경(관측소 관리인 자리) + 의자 + 줄전구
  { const g = new THREE.Group(); const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 14), M(0xeceff1, { metalness: 0.4, roughness: 0.3 })); tube.rotation.z = 0.9; tube.position.set(0, 1.35, 0); g.add(tube); for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6), M(0x424242)); const a = k / 3 * Math.PI * 2; leg.position.set(Math.cos(a) * 0.28, 0.65, Math.sin(a) * 0.28); leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(leg); } g.position.set(3.2, 0, -2.2); B.group.add(g); }
  B.prop('chair_C', 1.8, 1.8, { hgt: 0.9, ry: -0.6 }); B.prop('table_small', 2.6, 2.6, { hgt: 0.55 });
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffe0a3 }); for (let i = 0; i <= 14; i++) { const t = i / 14; const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), bulbM); b.position.set(-7.8 + t * 15.6, 2.4 - Math.sin(t * Math.PI) * 0.4, 5.6); B.group.add(b); }
  const glow = new THREE.PointLight(0xffd28a, 6, 9, 2); glow.position.set(0, 2.2, 4.6); B.group.add(glow);
  // 문 (계단실)
  B.box(2.4, 2.6, 2.0, M(0x5f6874), 6.2, 0, 4.6, { collide: true }); B.box(0.9, 2.0, 0.05, M(0x37474f), 5.6, 0, 3.58);
  Object.assign(B.points, { spawn: V(5.6, 0, 2.8), keeper: V(3.2, 0, -1.2), kid: V(-2.4, 0, -4.4), olivia: V(-1.2, 0, -5.0), edge: V(-1.2, 0, -5.2), center: V(0, 0, 0) });
  return B.finish({ music: 'memory', bounds: [-7.6, 7.6, -5.6, 5.6], background: new THREE.Color(0x050a16), fog: new THREE.Fog(0x0a1220, 30, 120), portraitBg: new THREE.Color(0x0e1626), envIntensity: 0.25, exposure: 1.0 });
}
