// 8장 장소: 시민회관 — 앞쪽 로비(부스 10곳) + 뒤쪽 대강당(무대·대형 화면·객석). 공청회 「뉴하람 미래 회의」
// 좌표: 입구 z=17 → 로비(z 5~17) → 큰 문(z=4, x -2.6~2.6) → 대강당(z -22~4), 무대는 z=-18 쪽
// 객석 의자와 앉은 청중은 인스턴스로 한 번에 그려 가볍게
import { THREE } from './engine.js';
import { loadProps, loadPack } from './props.js';
import { Builder, M, canvasTex } from './maps.js';
import { stall, planter, stringLights } from './deco.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

function signTex(lines, { bg = '#1f3a56', fg = '#fff', accent = '#ffd54f', w = 1024, h = 256 } = {}) {
  return canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = accent; g.fillRect(0, H - 14, W, 14); g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.fillStyle = l.c || fg; g.font = `${l.b ? 800 : 600} ${l.s || 60}px "Noto Sans KR",sans-serif`; g.fillText(l.t, W / 2, H * (lines.length === 1 ? 0.48 : 0.3 + i * 0.4)); }); });
}

export async function buildHall({ mode = 'day' } = {}) {
  await loadProps(); await Promise.all([loadPack('ruins')]);
  const B = new Builder();
  B.light(0xfff1e0, 0x4b4038, 0.9, 0xfff2dc, 1.1, V(-4, 14, 12), V(0, 0, -4), 26);
  // 바닥: 로비는 밝은 석재, 강당은 짙은 카펫
  const stone = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d9d2c6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 128) { g.fillStyle = `hsl(36,${10 + Math.random() * 6}%,${80 + Math.random() * 6}%)`; g.fillRect(x + 2, y + 2, 124, 124); } }, [8, 4]), roughness: 0.5 });
  B.plane(32, 13, stone, 0, 0, 11, 0, -Math.PI / 2);
  const carpet = M(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a2a2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,220,200'},${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [12, 12]), roughness: 1 });
  B.plane(32, 26, carpet, 0, 0.005, -9, 0, -Math.PI / 2);
  const wallM = M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#e8e0d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a4c'; g.fillRect(0, h * 0.72, w, h * 0.28); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, h * 0.72, 3, h * 0.28); } }, [6, 1]), roughness: 0.85 });
  const hallWall = M(0x3b2f33, { roughness: 0.9 });
  const H1 = 5.2, H2 = 8.5;
  B.batchStart();
  // 로비 벽
  B.box(32, H1, 0.3, wallM, 0, 0, 17.6, { collide: true }); B.box(0.3, H1, 13.6, wallM, -16, 0, 11, { collide: true }); B.box(0.3, H1, 13.6, wallM, 16, 0, 11, { collide: true });
  // 로비 ↔ 강당 사이 벽 (가운데 큰 문)
  B.box(13.4, H1, 0.4, wallM, -9.3, 0, 4.2, { collide: true }); B.box(13.4, H1, 0.4, wallM, 9.3, 0, 4.2, { collide: true }); B.box(5.2, H1 - 3.4, 0.4, wallM, 0, 3.4, 4.2);
  // 강당 벽
  B.box(0.3, H2, 26.4, hallWall, -16, 0, -9, { collide: true }); B.box(0.3, H2, 26.4, hallWall, 16, 0, -9, { collide: true }); B.box(32, H2, 0.3, hallWall, 0, 0, -22.2, { collide: true });
  B.batchEnd();
  B.box(32, 0.2, 13.6, M(0xf3eee6), 0, H1, 11, { cast: false }); B.box(32, 0.2, 26.4, M(0x231c1f), 0, H2, -9, { cast: false });
  // 문틀과 문 위 안내판
  B.box(0.3, 3.4, 0.6, M(0x6d4c41), -2.75, 0, 4.2); B.box(0.3, 3.4, 0.6, M(0x6d4c41), 2.75, 0, 4.2); B.box(5.8, 0.3, 0.6, M(0x6d4c41), 0, 3.3, 4.2);
  B.plane(4.8, 1.1, M(0xffffff, { map: signTex([{ t: '대강당', s: 70, b: true }], { bg: '#2c3e50', w: 512, h: 128 }) }), 0, 4.4, 4.43);
  // 입구 현수막
  B.plane(10, 1.6, M(0xffffff, { map: signTex([{ t: '뉴하람 미래 회의', s: 84, b: true }, { t: '사람과 로봇, 옛 동네와 새 도시가 함께 정하는 내일', s: 40, c: '#ffe082' }], { bg: '#1b5e20' }) }), 0, 4.0, 17.4, Math.PI);

  // ---------- 로비 부스 (왼쪽: 읽고 쓰는 곳 / 오른쪽: 지구촌·미래 / 앞쪽: 매점·농부) ----------
  // 사서: 자료집 탁자 + 책장
  B.prop('shelf_B_large_decorated', -15.4, 8.0, { hgt: 2.2, ry: Math.PI / 2, collide: true });
  B.prop('shelf_B_large_decorated', -15.4, 10.4, { hgt: 2.2, ry: Math.PI / 2, collide: true });
  B.prop('table_medium_long', -12.6, 9.2, { hgt: 0.78, ry: Math.PI / 2, collide: true });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.42), M([0x1565c0, 0x2e7d32, 0xef6c00][i % 3], { roughness: 0.7 })); b.position.set(-12.6 + rnd(-0.25, 0.25), 0.8 + i * 0.04, 8.4 + (i % 3) * 0.7); b.rotation.y = rnd(-0.3, 0.3); B.group.add(b); }
  B.plane(2.2, 0.55, M(0xffffff, { map: signTex([{ t: '공청회 자료집', s: 76, b: true }], { bg: '#37474f', w: 512, h: 128 }) }), -14.2, 2.6, 9.2, Math.PI / 2);
  // 아이디어 게시판 (포스트잇)
  const board = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#c8a46e'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d4037'; g.font = '800 54px "Noto Sans KR",sans-serif'; g.fillText('시민 아이디어 게시판', 40, 70);
    const notes = ['옥상 태양광 같이 달아요!', '고쳐 쓰는 공방 만들기', '로봇과 함께 하는 돌봄', '밤에도 켜지는 동네 가로등', '대피소 지도 만들기', '어린이 의회도 열어요', '배터리 재활용 센터', '나무 심는 날'];
    notes.forEach((t, i) => { const x = 40 + (i % 4) * 245, y = 120 + Math.floor(i / 4) * 250; g.save(); g.translate(x + 105, y + 100); g.rotate((Math.random() - 0.5) * 0.12); g.fillStyle = ['#fff59d', '#ffccbc', '#c5e1a5', '#b3e5fc'][i % 4]; g.fillRect(-105, -95, 210, 190); g.fillStyle = '#37474f'; g.font = '600 26px "Noto Sans KR",sans-serif'; const words = t.split(' '); let line = '', yy = -50; for (const w2 of words) { if (g.measureText(line + w2).width > 180) { g.fillText(line, -92, yy); line = ''; yy += 36; } line += w2 + ' '; } g.fillText(line, -92, yy); g.restore(); }); });
  B.box(4.2, 2.6, 0.12, M(0x6d4c41), -12.4, 0.5, 5.0, { collide: true }); B.plane(4.0, 2.5, M(0xffffff, { map: board, roughness: 0.8 }), -12.4, 1.8, 5.08);
  // 학교 신문부 탁자 + 의자
  B.prop('table_medium', -8.0, 12.6, { hgt: 0.76, collide: true }); B.prop('chair_A', -8.9, 12.6, { hgt: 0.9, ry: Math.PI / 2 }); B.prop('chair_A', -7.1, 12.6, { hgt: 0.9, ry: -Math.PI / 2 });
  B.plane(2.4, 0.55, M(0xffffff, { map: signTex([{ t: '하람초 신문부', s: 72, b: true }], { bg: '#ad1457', w: 512, h: 128 }) }), -8.0, 1.75, 12.0);
  // 생중계 기자: 삼각대 카메라
  { const g = new THREE.Group(); g.position.set(-4.6, 0, 8.6); B.group.add(g); for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), M(0x212121)); const a = k * Math.PI * 2 / 3; leg.position.set(Math.cos(a) * 0.25, 0.72, Math.sin(a) * 0.25); leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(leg); } const cam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.6), M(0x263238, { metalness: 0.4, roughness: 0.5 })); cam.position.y = 1.55; g.add(cam); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.25, 16), M(0x111111)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.55, -0.4); g.add(lens); const rec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff1744 })); rec.position.set(0.15, 1.72, -0.2); g.add(rec); B.updaters.push((dt, t) => { rec.visible = Math.sin(t * 5) > 0; }); B.colliders.push([-4.9, -4.3, 8.3, 8.9]); }
  // 매점: 조리대 + 냉장고 + 주스병
  const shop = stall(B, 12.2, 14.2, Math.PI, { w: 3.6, d: 1.4, a: 0xc62828, b: 0xfff3e0 });
  B.prop('fridge_A', 14.8, 15.6, { hgt: 2.0, ry: Math.PI, collide: true });
  for (let i = 0; i < 9; i++) { const c = [0xffa726, 0xef5350, 0x9ccc65][i % 3]; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 10), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.85, roughness: 0.2 })); b.position.set(shop.top ? 10.9 + i * 0.28 : 11 + i * 0.28, (shop.top || 0.95) + 0.15, 13.9); B.group.add(b); }
  B.plane(2.6, 0.6, M(0xffffff, { map: signTex([{ t: '매점', s: 84, b: true }], { bg: '#b71c1c', w: 512, h: 128 }) }), 12.2, 2.9, 13.4, Math.PI);
  // 도시 농부: 퇴비 자루 + 상자 + 화분
  for (const [x, z] of [[7.2, 14.8], [7.8, 15.3], [6.6, 15.4]]) { const sack = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.35, 4, 10), M(0x8d6e63, { roughness: 1 })); sack.position.set(x, 0.45, z); sack.rotation.z = rnd(-0.2, 0.2); sack.castShadow = true; B.group.add(sack); }
  B.prop('crate', 8.6, 14.6, { hgt: 0.5, collide: true }); B.prop('crate_lid', 8.6, 15.4, { hgt: 0.5, collide: true });
  for (const x of [5.4, 5.9, 6.4]) planter(B, x, 13.6, { r: 0.2, h: 0.3 });
  B.colliders.push([6.2, 8.2, 14.4, 15.8]);
  // 환경 단체 부스: 태양광 패널·풍력 발전기 모형
  B.prop('solarpanel', 12.6, 7.2, { hgt: 1.3, ry: -Math.PI / 2, collide: true });
  B.prop('windturbine_low', 14.6, 9.2, { hgt: 2.6, ry: -Math.PI / 2, collide: true });
  B.plane(3.0, 0.7, M(0xffffff, { map: signTex([{ t: '지속가능한 뉴하람', s: 66, b: true }], { bg: '#2e7d32', w: 512, h: 128 }) }), 15.8, 3.0, 8.2, -Math.PI / 2);
  // 국제 구호 단체 부스
  B.prop('table_medium_long', 9.0, 9.4, { hgt: 0.78, ry: Math.PI / 2, collide: true });
  B.plane(2.8, 1.6, M(0xffffff, { map: canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#0d47a1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(120, 150, 80, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(120, 150, 34, 80, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(40, 150); g.lineTo(200, 150); g.stroke(); g.fillStyle = '#fff'; g.font = '800 38px "Noto Sans KR",sans-serif'; g.fillText('함께 사는', 230, 130); g.fillText('지구촌', 230, 185); }) }), 9.0, 1.9, 8.2, 0);
  // 미래 직업 전시: 받침대 위 로봇 + 액자
  B.cyl(0.6, 0.7, 0.4, M(0xeceff1, { roughness: 0.4 }), 5.2, 0, 6.6, 24, { collide: true });
  B.prop('pictureframe_large_A', 3.6, 5.0, { hgt: 1.4, y: 0.9 }); B.prop('pictureframe_medium', 6.6, 5.0, { hgt: 1.0, y: 1.1 });
  // 로비 쉼터: 소파·화분·조명
  B.prop('couch_pillows', -2.6, 15.6, { hgt: 0.9, ry: Math.PI, collide: true }); B.prop('armchair', -5.0, 15.2, { hgt: 0.9, ry: Math.PI * 0.8, collide: true }); B.prop('lamp_standing', -6.2, 16.4, { hgt: 1.7 });
  for (const [x, z] of [[-15.2, 12.8], [15.2, 16.6], [-3.4, 5.0], [3.4, 13.6]]) B.prop('cactus_medium_A', x, z, { hgt: 1.0 });
  stringLights(B, V(-15.5, 4.7, 16.9), V(0, 4.7, 16.9), { n: 16 }); stringLights(B, V(0, 4.7, 16.9), V(15.5, 4.7, 16.9), { n: 16 });
  // 로비 조명
  for (const [x, z] of [[-9, 11], [0, 11], [9, 11]]) { const l = new THREE.PointLight(0xffe8c8, 10, 14, 1.6); l.position.set(x, 4.6, z); B.group.add(l); const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff3e0, emissive: 0xffe0b2, emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.set(x, 4.85, z); B.group.add(shade); }

  // ---------- 대강당 ----------
  // 무대
  const stageM = M(0x6d4c41, { roughness: 0.6 });
  B.box(20, 0.8, 5.2, stageM, 0, 0, -19.4, { collide: true });
  for (let i = 0; i < 3; i++) B.box(3, 0.27 * (i + 1), 0.4, stageM, 0, 0, -16.6 + i * 0.4);
  // 연단
  B.box(1.0, 0.95, 0.6, M(0x4e342e, { roughness: 0.5 }), 0, 0.8, -18.2);
  B.plane(0.8, 0.4, M(0xffffff, { map: signTex([{ t: '증언대', s: 80, b: true }], { bg: '#3e2723', w: 256, h: 128 }) }), 0, 1.45, -17.89);
  // 대형 화면 (나중에 그리기)
  const scrC = document.createElement('canvas'); scrC.width = 1280; scrC.height = 560; const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const drawScreen = (lines, { bg = '#0f2a44', accent = '#4fc3f7' } = {}) => { const g = scrC.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 560); g.fillStyle = accent; g.fillRect(0, 0, 1280, 16); g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { g.fillStyle = l.c || '#fff'; g.font = `${l.b === false ? 600 : 800} ${l.s || 72}px "Noto Sans KR",sans-serif`; g.fillText(l.t, 640, 560 * (0.5 + (i - (lines.length - 1) / 2) * 0.22)); }); scrT.needsUpdate = true; };
  drawScreen([{ t: '뉴하람 미래 회의', s: 100 }, { t: '시민 공청회 · 오전 10시', s: 54, c: '#b3e5fc', b: false }]);
  B.box(11.4, 5.4, 0.2, M(0x111111), 0, 2.3, -21.9);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.8), new THREE.MeshBasicMaterial({ map: scrT })); scr.position.set(0, 4.95, -21.78); B.group.add(scr);
  // 무대 양옆 현수막·커튼
  const curtainT = canvasTex(256, 512, (g, w, h) => { for (let x = 0; x < w; x++) { const k = 0.55 + 0.45 * Math.sin(x / w * Math.PI * 10); g.fillStyle = `rgb(${Math.round(70 + 70 * k)},${Math.round(14 + 16 * k)},${Math.round(26 + 20 * k)})`; g.fillRect(x, 0, 1, h); } const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.15, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, 14); });
  for (const x of [-8.4, 8.4]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.8, 24, 1), M(0xffffff, { map: curtainT, roughness: 0.95, side: THREE.DoubleSide })); const pa = c.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 6) * 0.12); c.geometry.computeVertexNormals(); c.position.set(x, 4.7, -21.4); B.group.add(c); }
  B.box(20, 0.6, 0.3, M(0x5a1420, { roughness: 0.9 }), 0, 7.9, -21.5);
  // 무대 조명
  for (const x of [-4, 0, 4]) { const sp = new THREE.SpotLight(0xfff2d8, 90, 26, 0.45, 0.5, 1.4); sp.position.set(x, 7.6, -10); sp.target.position.set(x * 0.4, 0.8, -18.6); B.group.add(sp, sp.target); }
  const hallFill = new THREE.PointLight(0xffd8b0, 14, 30, 1.2); hallFill.position.set(0, 7, -6); B.group.add(hallFill);
  for (const x of [-15.7, 15.7]) for (const z of [-16, -9, -2]) { const sc = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0xffe0b2, emissive: 0xffcc80, emissiveIntensity: 0.9 })); sc.position.set(x, 3.6, z); B.group.add(sc); }
  // 객석 (가운데 통로 x∈[-1.6,1.6], 양옆 통로) — 의자·청중 인스턴스
  const seats = [], people = [];
  for (let r = 0; r < 9; r++) { const z = -14.2 + r * 1.35; for (let c = 0; c < 12; c++) { const side = c < 6 ? -1 : 1; const x = side * (2.3 + (c % 6) * 0.95); seats.push([x, z]); if (Math.random() < (r < 6 ? 0.72 : 0.45)) people.push([x, z]); } }
  const seatG = new THREE.BoxGeometry(0.78, 0.5, 0.62); seatG.translate(0, 0.25, 0);
  const backG = new THREE.BoxGeometry(0.78, 0.62, 0.1); backG.translate(0, 0.8, 0.28);
  const seatM = M(0x8e2433, { roughness: 0.85 }), backM = M(0x6f1b28, { roughness: 0.85 });
  const iS = new THREE.InstancedMesh(seatG, seatM, seats.length), iB = new THREE.InstancedMesh(backG, backM, seats.length);
  const mtx = new THREE.Matrix4(); seats.forEach(([x, z], i) => { mtx.makeTranslation(x, 0, z); iS.setMatrixAt(i, mtx); iB.setMatrixAt(i, mtx); });
  iS.castShadow = iB.castShadow = true; B.group.add(iS, iB);
  B.colliders.push([-8.4, -1.85, -14.6, -2.8], [1.85, 8.4, -14.6, -2.8]);
  // 앉은 청중: 몸통(캡슐) + 머리(구) + 머리카락 색 다양
  const bodyG = new THREE.CapsuleGeometry(0.22, 0.42, 4, 10); bodyG.translate(0, 0.86, 0.05);
  const headG = new THREE.SphereGeometry(0.15, 14, 10); headG.translate(0, 1.36, 0.02);
  const hairG = new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6); hairG.translate(0, 1.4, 0.05);
  const iBody = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), people.length);
  const iHead = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ roughness: 0.7 }), people.length);
  const iHair = new THREE.InstancedMesh(hairG, new THREE.MeshStandardMaterial({ roughness: 0.9 }), people.length);
  const cloth = [0x3f51b5, 0x607d8b, 0xf5f5f5, 0x8d6e63, 0x2e7d32, 0xad1457, 0xff8f00, 0x37474f, 0x90a4ae], skin = [0xf2c9a8, 0xe0ac86, 0xc68e6a, 0xf6d7c0], hair = [0x2b2018, 0x4e342e, 0x111111, 0x8d6e63, 0xbdbdbd, 0x5d4037];
  const col = new THREE.Color();
  people.forEach(([x, z], i) => { const s = rnd(0.88, 1.06), ry = rnd(-0.15, 0.15); mtx.compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + ry, 0)), V(s, s, s)); iBody.setMatrixAt(i, mtx); iHead.setMatrixAt(i, mtx); iHair.setMatrixAt(i, mtx);
    iBody.setColorAt(i, col.setHex(cloth[i % cloth.length])); iHead.setColorAt(i, col.setHex(skin[(i * 7) % skin.length])); iHair.setColorAt(i, col.setHex(hair[(i * 5) % hair.length])); });
  [iBody, iHead, iHair].forEach(m => { m.instanceColor.needsUpdate = true; m.castShadow = true; B.group.add(m); });
  // 청중이 조금씩 움직임 (고개)
  const crowdBase = people.map(() => rnd(0, 6));
  B.updaters.push((dt, t) => { if (Math.floor(t * 4) % 3) return; people.forEach(([x, z], i) => { const s = 1, ry = Math.sin(t * 0.6 + crowdBase[i]) * 0.12; mtx.compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + ry, 0)), V(s, s, s)); iHead.setMatrixAt(i, mtx); iHair.setMatrixAt(i, mtx); }); iHead.instanceMatrix.needsUpdate = iHair.instanceMatrix.needsUpdate = true; });
  // 대강당 옆 현수막
  for (const [x, ry, t] of [[-15.8, Math.PI / 2, '사람과 로봇이 함께'], [15.8, -Math.PI / 2, '옛 동네와 새 도시가 함께']]) B.plane(1.4, 5.0, M(0xffffff, { map: canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#1b5e20'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 44px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; [...t.replace(/ /g, '')].forEach((ch, i) => g.fillText(ch, w / 2, 60 + i * 52)); }) }), x, 3.4, -12, ry);

  Object.assign(B.points, {
    spawn: V(0, 0, 15.8), lobby: V(0, 0, 10.5), door: V(0, 0, 4.8),
    librarian: V(-11.6, 0, 9.2), ideaBoard: V(-12.4, 0, 6.0), reporter: V(-4.0, 0, 9.4), newspaper: V(-8.0, 0, 13.6), shopkeeper: V(12.2, 0, 15.2), farmer: V(7.4, 0, 13.6),
    envBooth: V(12.6, 0, 8.6), ngo: V(9.9, 0, 9.4), jobsRobot: V(5.2, 0.4, 6.6), kids: V(1.8, 0, 7.4),
    victor: V(-14.2, 0, 15.8), tony: V(-1.2, 0, 14.6), olivia: V(1.4, 0, 14.4), bitty: V(-2.8, 0, 13.6),
    aisle: V(0, 0, -6), aisleNear: V(0, 0, -12.8), podium: V(0, 0.8, -19.0), stageLook: V(0, 1.6, -18.6), chair: V(-5.2, 0.8, -18.6), heckler: V(-9.0, 0, -7.4), witness: V(9.0, 0, -10.6), front: V(0, 0, -15.4),
  });
  return B.finish({ ambience: 'crowdhall', music: 'hearing', bounds: [-15.6, 15.6, -21.6, 17.2], ceiling: 8.2, background: new THREE.Color(0x2a2226), portraitBg: new THREE.Color(0x3a2e2a), envIntensity: 0.45, exposure: 0.95, drawScreen });
}
