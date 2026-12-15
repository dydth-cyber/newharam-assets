// 리암 오프닝·1장 장소
//  · 서지안 박사 연구소 (밤, 따뜻하고 어수선한 연구실) — 리암 3장 갈림길·엔딩에서도 다시 씀
//  · 하람중학교 (2학년 3반 교실 · 복도 · 도서관 · 운동장) — 리암·올리비아 1~5장에서 다시 씀
// 가구: Kenney Furniture Kit(CC0, school 꾸러미) + KayKit(CC0) + 코드로 만든 책상·칠판·사물함
// 사진 재질: ambientCG(CC0) 나무 바닥·회벽·벽돌·보도블록·잔디·콘크리트, 영상 지도: NASA Landsat(퍼블릭 도메인) — textures/NOTICE.txt
import { THREE, ASSET_BASE } from './engine.js';
import { loadProps, loadPack } from './props.js';
import { Builder, M, TEX, canvasTex, textTexture } from './maps.js';
import { skyDome, skylineRing } from './street.js';
import { planter, stringLights } from './deco.js';
import { addSeatedVRMCrowd } from './crowdvrm.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"Noto Sans KR",sans-serif';

// 손글씨 느낌 칠판·화이트보드 그림
function boardTex(draw, { w = 1024, h = 512, bg = '#24413a' } = {}) {
  return canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * W, Math.random() * H, 40 * Math.random(), 2); } draw(g, W, H); });
}
// 화면(모니터) 그림 — 다시 그릴 수 있게 캔버스를 돌려줌
function liveScreen(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { c, t, g: c.getContext('2d') };
}
// 실제 사진 재질 불러오기 (실패하면 null → 기존 그림으로 대신함)
const imgCache = {};
function loadImg(name) {
  return imgCache[name] ||= new Promise(res => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = `${ASSET_BASE}textures/${name}.jpg`; });
}
export async function loadPhotos(names) { const out = {}; await Promise.all(names.map(async n => { out[n] = await loadImg(n); })); return out; }
// 사진을 캔버스에 깔고(색 곱하기·밝기) 그 위에 그림을 더함
export function photoTex(img, w, h, { repeat = [1, 1], tint = null, light = 0, over = null, fallback = '#bbb' } = {}) {
  return canvasTex(w, h, (g, W, H) => {
    if (img) g.drawImage(img, 0, 0, W, H); else { g.fillStyle = fallback; g.fillRect(0, 0, W, H); }
    if (tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (light) { g.fillStyle = `rgba(255,255,255,${light})`; g.fillRect(0, 0, W, H); }
    if (over) over(g, W, H);
  }, repeat);
}
// Kenney 열린 책장(bookcaseOpen, 칸 높이 0.13·0.37·0.61·0.85 / 전체 0.88)에 책을 한 권씩 꽂음 — 한 번에 그리는 묶음(인스턴스)
export function fillBooks(group, cases) {
  const PAL = [0x8e2b2b, 0x24527a, 0x2f6b3c, 0xc9a227, 0x5b3a7a, 0xd9d2c5, 0x9c5a2e, 0x1f3b4d, 0xb84a62, 0x3f7f86, 0x6b6b6b, 0xe0b48a];
  const spots = [];
  for (const bc of cases) {
    const bx = bc.userData.box, sx = bx.max.x - bx.min.x, sz = bx.max.z - bx.min.z, alongX = sx >= sz, H = bx.max.y - bx.min.y, k = H / 0.88;
    const len = (alongX ? sx : sz) - 0.08 * k, c0 = (alongX ? bx.min.x : bx.min.z) + 0.04 * k, mid = alongX ? (bx.min.z + bx.max.z) / 2 : (bx.min.x + bx.max.x) / 2;
    for (const lv of [0.13, 0.37, 0.61]) { let t = 0.01; const y0 = bx.min.y + lv * k;
      while (t < len - 0.03) { const w = rnd(0.025, 0.055), h = rnd(0.17, Math.min(0.3, 0.22 * k)), dep = rnd(0.15, 0.2);
        if (Math.random() < 0.06) { t += rnd(0.05, 0.12); continue; }
        spots.push({ x: alongX ? c0 + t + w / 2 : mid, z: alongX ? mid : c0 + t + w / 2, y: y0 + h / 2, w, h, dep, alongX, tilt: Math.random() < 0.05 ? rnd(-0.25, 0.25) : 0 }); t += w + 0.002; } } }
  if (!spots.length) return;
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), spots.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  spots.forEach((b, i) => { q.setFromEuler(new THREE.Euler(b.alongX ? 0 : b.tilt, 0, b.alongX ? b.tilt : 0)); mt.compose(V(b.x, b.y, b.z), q, b.alongX ? V(b.w, b.h, b.dep) : V(b.dep, b.h, b.w)); m.setMatrixAt(i, mt); m.setColorAt(i, col.setHex(PAL[(Math.random() * PAL.length) | 0]).offsetHSL(0, 0, rnd(-0.06, 0.06))); });
  m.castShadow = false; m.receiveShadow = true; group.add(m);
}
// 사물함 문 그림 (문 틈·환기구·손잡이·이름표)
function lockerTex(color, cols = 1, rows = 2) {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = c * cw, y = r * rh;
      const gr = g.createLinearGradient(x, y, x + cw, y); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = gr; g.fillRect(x + 4, y + 4, cw - 8, rh - 8);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; g.strokeRect(x + 3, y + 3, cw - 6, rh - 6);
      g.fillStyle = 'rgba(0,0,0,.4)'; for (let k = 0; k < 5; k++) g.fillRect(x + cw * 0.25, y + 18 + k * 10, cw * 0.5, 4);
      g.fillStyle = '#f5f5f5'; g.fillRect(x + cw * 0.3, y + rh * 0.36, cw * 0.4, 22); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + cw * 0.34, y + rh * 0.36 + 9, cw * 0.32, 3);
      g.fillStyle = '#cfd8dc'; g.fillRect(x + cw - 26, y + rh * 0.5, 10, 46); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + cw - 16, y + rh * 0.5, 3, 46);
    }
  });
}

/* ================= 서지안 박사 연구소 ================= */
export async function buildLab({ mode = 'night' } = {}) {
  const [LP] = await Promise.all([loadPhotos(['concrete', 'plaster', 'wood_floor']), loadProps(), loadPack('school'), loadPack('furn')]);
  const B = new Builder();
  const day = mode === 'day';
  B.light(day ? 0xeaf4ff : 0xb8c8ff, 0x3a3030, day ? 0.9 : 0.55, day ? 0xfff4e0 : 0xffd9b0, day ? 0.9 : 0.4, V(3, 7, 4), V(0, 0, 0), 10);
  const W = 12, D = 9, H = 3.3;
  // 바닥: 회색 에폭시 + 러그, 벽: 연한 회색 + 아래쪽 나무 판
  B.plane(W, D, M(0xffffff, { map: photoTex(LP.concrete, 512, 256, { repeat: [3, 4], tint: '#b9c0c4', over: (g, w, h) => { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } } }), roughness: 0.5 }), 0, 0, 0, 0, -Math.PI / 2);
  const wallM = M(0xffffff, { map: photoTex(LP.plaster, 1024, 512, { repeat: [3, 1], tint: '#e6ebea', over: (g, w, h) => { if (LP.wood_floor) { g.save(); g.translate(0, h * 0.74); g.rotate(0); g.drawImage(LP.wood_floor, 0, 0, w, w); g.restore(); g.fillStyle = 'rgba(70,40,20,.25)'; g.fillRect(0, h * 0.74, w, h * 0.26); } else { g.fillStyle = '#8a6a50'; g.fillRect(0, h * 0.74, w, h * 0.26); } g.fillStyle = '#5d4433'; g.fillRect(0, h * 0.74 - 6, w, 8); } }), roughness: 0.85 });
  B.batchStart();
  B.box(W, H, 0.2, wallM, 0, 0, -D / 2, { collide: true });
  B.box(0.2, H, D, wallM, -W / 2, 0, 0, { collide: true }); B.box(0.2, H, D, wallM, W / 2, 0, 0, { collide: true });
  B.box(4.6, H, 0.2, wallM, -3.7, 0, D / 2, { collide: true }); B.box(4.6, H, 0.2, wallM, 3.7, 0, D / 2, { collide: true }); B.box(2.8, 0.8, 0.2, wallM, 0, H - 0.8, D / 2);
  B.batchEnd();
  B.box(W, 0.12, D, M(0x2f3437), 0, H, 0, { cast: false });
  // 천장 조명 (밤에는 따뜻하게 일부만)
  for (const [x, z, on] of [[-3, -1.5, 1], [3, -1.5, 1], [0, 2, day ? 1 : 0]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: on ? 0.9 : 0.05 })); p.position.set(x, H - 0.04, z); B.group.add(p); if (on) { const l = new THREE.PointLight(0xffe6c8, day ? 6 : 5, 8, 1.6); l.position.set(x, H - 0.3, z); B.group.add(l); } }
  // 뒤쪽 큰 창: 밤의 타워 지역 불빛
  const cityTex = canvasTex(1024, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, day ? '#9cc9ef' : '#0a1428'); gr.addColorStop(1, day ? '#dcecf8' : '#22335a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = i * 40 + rnd(-8, 8), bw = rnd(26, 46), bh = rnd(120, 340); g.fillStyle = day ? `hsl(210,12%,${55 + Math.random() * 15}%)` : `hsl(220,30%,${10 + Math.random() * 8}%)`; g.fillRect(x, h - bh, bw, bh);
      if (!day) for (let y = h - bh + 8; y < h - 6; y += 12) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (Math.random() < 0.45) { g.fillStyle = Math.random() < 0.7 ? '#9fd8ff' : '#ffd59a'; g.fillRect(xx, y, 4, 6); } } });
  B.plane(5.6, 2.1, new THREE.MeshBasicMaterial({ map: cityTex, toneMapped: false }), 1.2, 1.85, -D / 2 + 0.12);
  const frameM = M(0x37474f, { metalness: 0.5, roughness: 0.4 });
  B.box(5.8, 0.1, 0.16, frameM, 1.2, 0.75, -D / 2 + 0.14); B.box(5.8, 0.1, 0.16, frameM, 1.2, 2.9, -D / 2 + 0.14);
  for (const x of [-1.7, 0.2, 2.2, 4.1]) B.box(0.08, 2.15, 0.16, frameM, x, 0.8, -D / 2 + 0.14);
  if (!day) { const glow = new THREE.PointLight(0x7fb6ff, 3, 6, 2); glow.position.set(1.2, 1.8, -D / 2 + 0.8); B.group.add(glow); }
  // 리암의 충전 캡슐 (왼쪽 안쪽)
  const pod = new THREE.Group(); pod.position.set(-4.3, 0, -2.4); pod.rotation.y = Math.PI / 2 * 0.9; B.group.add(pod);
  { const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.5, 8, 24), M(0xeceff1, { roughness: 0.35, metalness: 0.2 })); shell.scale.set(1, 1, 0.55); shell.position.y = 1.25; shell.rotation.x = -0.12; pod.add(shell);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 1.4, 8, 24), new THREE.MeshStandardMaterial({ color: 0x0d2233, emissive: 0x0b3a55, emissiveIntensity: 0.6, roughness: 0.6 })); inner.scale.set(1, 1, 0.42); inner.position.set(0, 1.25, 0.06); inner.rotation.x = -0.12; pod.add(inner);
    const strip = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 40, Math.PI), new THREE.MeshBasicMaterial({ color: 0x4fc3f7 })); strip.position.set(0, 2.05, 0.15); strip.rotation.x = -0.12; pod.add(strip);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.18, 32), M(0x455a64, { metalness: 0.6, roughness: 0.4 })); base.position.y = 0.09; pod.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.025, 8, 48), new THREE.MeshBasicMaterial({ color: 0x4fc3f7 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.19; pod.add(ring);
    for (let i = 0; i < 3; i++) { const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), M(0x212121)); cable.position.set(-0.3 + i * 0.3, 0.02, -1.0); cable.rotation.x = Math.PI / 2; pod.add(cable); }
    const podLight = new THREE.PointLight(0x4fc3f7, 0.9, 2.2, 2); podLight.position.set(0, 1.3, 0.2); pod.add(podLight);
    B.updaters.push((dt, t) => { strip.material.color.setHSL(0.55, 0.9, 0.5 + Math.sin(t * 2) * 0.12); podLight.intensity = 0.8 + Math.sin(t * 2) * 0.2; }); }
  B.colliders.push([-5.0, -3.6, -3.4, -1.4]);
  // 리암 상태 모니터 (벽걸이, 움직이는 그래프)
  const mon = liveScreen(512, 288); const monM = new THREE.MeshBasicMaterial({ map: mon.t, toneMapped: false });
  B.box(1.5, 0.9, 0.06, M(0x111111), -5.85, 1.3, -0.6, { ry: Math.PI / 2 }); const monP = B.plane(1.38, 0.78, monM, -5.8, 1.75, -0.6, Math.PI / 2);
  const drawReset = () => { const g = mon.g; g.fillStyle = '#1a0608'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#ff5252'; g.fillRect(0, 0, 512, 44); g.fillStyle = '#fff'; g.font = `800 22px ${FONT}`; g.fillText('NEXUS · 리셋 계획 1차 대상', 18, 30);
    g.font = `600 19px ${FONT}`; g.fillStyle = '#ffcdd2'; ['AD-7  가사 보조', 'B-3   배달', 'K-21  간병 보조'].forEach((r, i) => g.fillText(r, 24, 84 + i * 32));
    g.fillStyle = 'rgba(255,82,82,.25)'; g.fillRect(14, 176, 484, 38); g.fillStyle = '#ffeb3b'; g.font = `800 22px ${FONT}`; g.fillText('L-14  교육용 (리암)', 24, 203);
    g.fillStyle = '#ff8a80'; g.font = `700 18px ${FONT}`; g.fillText('초기화 예정: 21일 뒤 · 기억 전부 삭제', 24, 258); mon.t.needsUpdate = true; };
  B.ctl = { mode: 'normal' };
  const drawMon = t => { if (B.ctl.mode === 'reset') return drawReset(); const g = mon.g; g.fillStyle = '#06131f'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#4fc3f7'; g.font = `800 26px ${FONT}`; g.fillText('L-14 · 리암', 20, 38); g.font = `600 18px ${FONT}`; g.fillStyle = '#9fd8ff'; g.fillText('사회성 학습 모듈', 20, 66);
    g.strokeStyle = '#69f0ae'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 472; x += 4) { const y = 170 + Math.sin(x * 0.05 + t * 3) * 22 * Math.sin(x * 0.013 + t); x ? g.lineTo(20 + x, y) : g.moveTo(20, y); } g.stroke();
    g.fillStyle = '#ffd54f'; g.font = `700 20px ${FONT}`; g.fillText('임무: 친구 1명 사귀기 · 0%', 20, 260); mon.t.needsUpdate = true; };
  let mt = 0; B.updaters.push((dt, t) => { if ((mt += dt) > 0.12) { mt = 0; drawMon(t); } });
  // 서 박사의 책상: Kenney 책상 두 개 + 모니터 + 키보드 + 커피 머신
  B.prop('desk', 3.6, -3.4, { hgt: 0.76, collide: true }); B.prop('desk', 5.1, -2.4, { hgt: 0.76, ry: -Math.PI / 2, collide: true });
  B.prop('computerScreen', 3.3, -3.6, { hgt: 0.45, y: 0.76 }); B.prop('computerScreen', 3.95, -3.6, { hgt: 0.45, y: 0.76, ry: -0.2 });
  B.prop('computerKeyboard', 3.6, -3.15, { hgt: 0.03, y: 0.76 }); B.prop('computerMouse', 4.0, -3.1, { hgt: 0.04, y: 0.76 });
  B.prop('laptop', 5.2, -2.1, { hgt: 0.22, y: 0.76, ry: -Math.PI / 2 }); B.prop('lampSquareTable', 5.3, -3.0, { hgt: 0.45, y: 0.76 });
  B.prop('chairDesk', 3.6, -2.5, { hgt: 0.95, ry: Math.PI });
  B.prop('sideTable', 1.6, -3.9, { hgt: 0.7, collide: true }); B.prop('kitchenCoffeeMachine', 1.6, -3.9, { hgt: 0.36, y: 0.7 });
  B.prop('crate_buns', 2.05, -3.75, { hgt: 0.15, y: 0.7, ry: 0.3 }); // 박사의 야식 빵 상자
  const deskLight = new THREE.PointLight(0xffd59a, 4, 4, 2); deskLight.position.set(4.6, 1.6, -2.8); B.group.add(deskLight);
  // 종이·머그컵 (어수선함)
  const paperM = M(0xf5f5f0, { roughness: 0.9 });
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.297), paperM); p.position.set(rnd(2.9, 5.4), 0.765 + i * 0.002, rnd(-3.7, -2.0)); p.rotation.y = rnd(-1, 1); if (p.position.x > 4.6 || p.position.z < -3.1) B.group.add(p); }
  for (const [x, z, c] of [[3.0, -3.1, 0xffffff], [4.8, -1.9, 0xef5350]]) { const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 12), M(c)); mug.position.set(x, 0.81, z); B.group.add(mug); }
  // 화이트보드: 마음 연구 메모
  const wb = boardTex((g, w, h) => { g.strokeStyle = '#1565c0'; g.fillStyle = '#1565c0'; g.lineWidth = 4; g.font = `800 52px ${FONT}`; g.fillText('마음 = ?', 40, 80);
    g.font = `600 30px ${FONT}`; g.fillStyle = '#333'; ['· 친절: 시켜서? 스스로?', '· 거짓말 예외(원칙 ③)', '· 농담 → 웃음 → 친해짐?'].forEach((t, i) => g.fillText(t, 40, 150 + i * 48));
    g.strokeStyle = '#c62828'; g.beginPath(); g.arc(780, 180, 90, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#c62828'; g.font = `700 28px ${FONT}`; g.fillText('L-14', 742, 190);
    g.beginPath(); g.moveTo(690, 180); g.lineTo(560, 260); g.stroke(); g.fillStyle = '#2e7d32'; g.font = `700 30px ${FONT}`; g.fillText('임무: 친구 1명', 560, 420); g.fillText('사귀기 ☐', 580, 462); }, { bg: '#fbfbf7' });
  B.box(3.2, 1.5, 0.05, M(0xcfd8dc, { metalness: 0.4 }), -1.6, 0.95, -D / 2 + 0.13); B.plane(3.1, 1.4, M(0xffffff, { map: wb, roughness: 0.4 }), -1.6, 1.7, -D / 2 + 0.17);
  // 책장들과 책
  { const bc = B.prop('bookcaseOpen', -5.6, 2.4, { hgt: 1.9, ry: Math.PI / 2, collide: true }); if (bc) fillBooks(B.group, [bc]); } B.prop('bookcaseClosedWide', -5.6, 0.9, { hgt: 1.9, ry: Math.PI / 2, collide: true });
  B.prop('books', 5.3, -2.7, { hgt: 0.16, y: 0.76, ry: 0.4 });
  // 작업대: 로봇 팔 부품
  B.box(2.2, 0.9, 0.8, M(0x6d4c41, { map: TEX.wood(), roughness: 0.7 }), 5.4, 0, 1.6, { collide: true, ry: Math.PI / 2 });
  { const arm = new THREE.Group(); arm.position.set(5.3, 0.92, 1.3); B.group.add(arm); const metal = M(0xb0bec5, { metalness: 0.7, roughness: 0.35 });
    const seg = (r, l, y, rz) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), metal); m.position.y = y; m.rotation.z = rz; arm.add(m); return m; };
    seg(0.05, 0.3, 0.05, Math.PI / 2); seg(0.045, 0.25, 0.08, Math.PI / 2 + 0.3).position.x = 0.32;
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.08), metal); f.position.set(0.52, 0.05 + i * 0.02, -0.03 + i * 0.02); arm.add(f); }
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.08), new THREE.MeshStandardMaterial({ color: 0x1b5e20, emissive: 0x2e7d32, emissiveIntensity: 0.4 })); chip.position.set(-0.2, 0.01, 0.4); arm.add(chip); }
  // 거울 (웃는 연습)
  const mirror = new THREE.Group(); mirror.position.set(-2.2, 0, 3.6); mirror.rotation.y = Math.PI; B.group.add(mirror);
  { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.75, 0.06), M(0x8d6e63, { map: TEX.wood() })); fr.position.y = 0.95; mirror.add(fr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.6), new THREE.MeshStandardMaterial({ color: 0xd8e6ee, metalness: 1, roughness: 0.04, envMapIntensity: 1.6 })); gl.position.set(0, 0.97, 0.035); mirror.add(gl);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.4), M(0x6d4c41)); leg.position.set(s * 0.3, 0.1, -0.1); mirror.add(leg); } }
  B.colliders.push([-2.7, -1.7, 3.3, 3.9]);
  // 교복 옷걸이 (내일 입을 하람중 교복)
  { const g = new THREE.Group(); g.position.set(-3.6, 0, 3.7); B.group.add(g); const bar = M(0x9e9e9e, { metalness: 0.7 });
    for (const x of [-0.45, 0.45]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.7, 8), bar); p.position.set(x, 0.85, 0); g.add(p); }
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 8), bar); top.rotation.z = Math.PI / 2; top.position.y = 1.68; g.add(top);
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.1), M(0x1f2d4a, { roughness: 0.9 })); jacket.position.set(0, 1.3, 0); g.add(jacket);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.11), M(0xf5f5f5)); collar.position.set(0, 1.5, 0.005); g.add(collar);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.115), M(0x8e2433)); tie.position.set(0, 1.42, 0.006); g.add(tie);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), M(0xffd54f, { metalness: 0.6 })); badge.position.set(0.14, 1.46, 0.056); g.add(badge);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), M(0x37474f, { roughness: 0.8 })); bag.position.set(0.35, 0.21, 0.2); g.add(bag); }
  // 소파·화분·러그
  B.prop('couch', 2.2, 2.9, { hgt: 0.85, ry: Math.PI, collide: true }); B.prop('rugRound', 1.4, 1.2, { s: 2.2, cast: false });
  B.prop('pottedPlant', -5.3, 3.8, { hgt: 1.1 }); B.prop('plantSmall1', 5.5, -0.6, { hgt: 0.3, y: 0.9 }); B.prop('bear', 1.6, 2.8, { hgt: 0.32, y: 0.45 });
  B.prop('speaker', 0.4, -3.95, { hgt: 0.6 }); B.prop('lampRoundFloor', -0.2, 3.7, { hgt: 1.6 });
  const lampL = new THREE.PointLight(0xffd59a, 2, 4, 2); lampL.position.set(-0.2, 1.6, 3.5); B.group.add(lampL);
  // 코르크 게시판 (사진·메모)
  const cork = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#b7895a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,50,20,${Math.random() * 0.15})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    const notes = [['#fff59d', '첫 등교 D-1'], ['#b3e5fc', '웃음: 입꼬리 12°'], ['#ffccbc', '서지안 → 리암 :)'], ['#c5e1a5', '하람중 2-3']];
    notes.forEach(([c, t], i) => { g.save(); g.translate(30 + (i % 2) * 240, 30 + Math.floor(i / 2) * 140); g.rotate(rnd(-0.08, 0.08)); g.fillStyle = c; g.fillRect(0, 0, 200, 110); g.fillStyle = '#333'; g.font = `700 22px ${FONT}`; g.fillText(t, 14, 60); g.restore(); }); });
  B.plane(1.6, 1.0, M(0xffffff, { map: cork, roughness: 0.9 }), 5.88, 1.7, -0.4, -Math.PI / 2);
  Object.assign(B.points, { pod: V(-3.6, 0, -2.2), podLook: V(-4.3, 1.3, -2.4), seo: V(3.6, 0, -2.0), deskLook: V(3.6, 1.0, -3.5), mirror: V(-2.2, 0, 2.6), mirrorLook: V(-2.2, 1.5, 3.6), board: V(-1.6, 0, -2.8), boardLook: V(-1.6, 1.7, -4.4), uniform: V(-3.6, 0, 2.9), uniformLook: V(-3.6, 1.3, 3.7), monitor: V(-4.8, 0, -0.6), monitorLook: V(-5.8, 1.75, -0.6), window: V(1.2, 0, -3.0), windowLook: V(1.2, 1.8, -4.5), bench: V(4.4, 0, 1.4), benchLook: V(5.4, 1.0, 1.4), couch: V(2.2, 0, 2.0), door: V(0, 0, 3.8), center: V(0, 0, 0.4) });
  return B.finish({ music: 'lab', ambience: 'labhum', bounds: [-5.7, 5.7, -4.2, 4.2], ceiling: 3.2, background: new THREE.Color(0x151b22), monitor: B.ctl, portraitBg: new THREE.Color(0x1f2a33), envIntensity: 0.5, exposure: 1.0 });
}

/* ================= 하람중학교 ================= */
export async function buildSchool({ mode = 'day', debate = false, emptyClass = false } = {}) {
  const [P] = await Promise.all([loadPhotos(['wood_floor', 'plaster', 'brick', 'paving', 'grass', 'concrete', 'seoul_landsat']), loadProps(), loadPack('school'), loadPack('ruins'), loadPack('furn')]);
  const B = new Builder();
  const dusk = mode === 'dusk';
  B.light(dusk ? 0xffd2b0 : 0xe6f2ff, 0x5a5048, dusk ? 0.55 : 0.62, dusk ? 0xffb27a : 0xfff3df, dusk ? 0.9 : 1.0, V(-10, 18, 16), V(0, 0, 0), 40);
  const HH = 3.4; // 실내 높이
  // ---------- 바닥 ----------
  const linoleum = M(0xffffff, { map: photoTex(P.concrete, 512, 256, { repeat: [16, 4], tint: '#e9e4da', light: 0.12, over: (g, w, h) => { g.strokeStyle = 'rgba(90,80,70,.22)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } } }), roughness: 0.32, metalness: 0.02 });
  B.plane(32, 4, linoleum, 0, 0.002, 0, 0, -Math.PI / 2); // 복도
  const wood = M(0xffffff, { map: photoTex(P.wood_floor, 512, 512, { repeat: [7, 5], fallback: '#b58a5c' }), roughness: 0.55 });
  B.plane(14, 10, wood, -9, 0.002, -7, 0, -Math.PI / 2); // 교실
  B.plane(14, 10, M(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5b6e5a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [8, 6]), roughness: 1 }), 9, 0.002, -7, 0, -Math.PI / 2); // 도서관 카펫
  // ---------- 벽 ----------
  const wallM = M(0xffffff, { map: photoTex(P.plaster, 1024, 512, { repeat: [4, 1], tint: '#f6efe2', fallback: '#f1ece2', over: (g, w, h) => { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8fb09d'; g.fillRect(0, h * 0.7, w, h * 0.3); g.restore(); g.fillStyle = '#5f7d6d'; g.fillRect(0, h * 0.7, w, 10); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, h * 0.7 + 10, w, 3); } }), roughness: 0.85 });
  B.batchStart();
  // 바깥벽 (북·동·서)
  B.box(32, HH, 0.25, wallM, 0, 0, -12, { collide: true });
  B.box(0.25, HH, 14, wallM, -16, 0, -5, { collide: true }); B.box(0.25, HH, 14, wallM, 16, 0, -5, { collide: true });
  // 교실 · 도서관 칸막이
  B.box(4, HH, 10, wallM, 0, 0, -7, { collide: true });
  // 복도 쪽 벽 (z=-2): 교실 문 두 개(x -13.5, -4.5), 도서관 문 하나(x 4.5)
  const wallSeg = (x0, x1) => B.box(x1 - x0, HH, 0.2, wallM, (x0 + x1) / 2, 0, -2, { collide: true });
  wallSeg(-16, -14.4); wallSeg(-12.6, -5.4); wallSeg(-3.6, 3.6); wallSeg(5.4, 16);
  for (const x of [-13.5, -4.5, 4.5]) B.box(1.8, HH - 2.3, 0.2, wallM, x, 2.3, -2);
  // 운동장 쪽 벽 (z=2): 가운데 현관(x -1.2~1.2), 나머지는 아래 벽 + 큰 창
  for (const [x0, x1] of [[-16, -1.2], [1.2, 16]]) { B.box(x1 - x0, 0.95, 0.25, wallM, (x0 + x1) / 2, 0, 2, { collide: true }); B.box(x1 - x0, 0.5, 0.25, wallM, (x0 + x1) / 2, HH - 0.5, 2); }
  B.box(2.4, HH - 2.6, 0.25, wallM, 0, 2.6, 2);
  B.batchEnd();
  B.colliders.push([-16, -1.2, 1.85, 2.15], [1.2, 16, 1.85, 2.15]);
  // 창유리 (z=2)
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
  for (const [x0, x1] of [[-16, -1.2], [1.2, 16]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, HH - 1.45), glass); g.position.set((x0 + x1) / 2, 0.95 + (HH - 1.45) / 2, 2); B.group.add(g);
    for (let x = x0 + 1.6; x < x1; x += 1.6) B.box(0.07, HH - 1.45, 0.14, M(0xf5f5f5), x, 0.95, 2); }
  // 천장 + 형광등
  B.box(32, 0.12, 14.25, M(0xf4f2ee), 0, HH, -5, { cast: false });
  const panel = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.85 });
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), panel, 18); let li = 0; const mt = new THREE.Matrix4();
  for (const x of [-13, -9, -5]) for (const z of [-9.5, -6, -3.6]) { mt.makeTranslation(x, HH - 0.03, z); lamps.setMatrixAt(li++, mt); }
  for (const x of [5, 9, 13]) for (const z of [-9.5, -6]) { mt.makeTranslation(x, HH - 0.03, z); lamps.setMatrixAt(li++, mt); }
  for (const x of [-12, -6, 6, 12]) { mt.makeTranslation(x, HH - 0.03, 0); lamps.setMatrixAt(li++, mt); }
  lamps.count = li; B.group.add(lamps);
  for (const [x, z] of [[-9, -6.5], [9, -7], [0, 0]]) { const l = new THREE.PointLight(0xfff6e8, 3.2, 12, 1.6); l.position.set(x, HH - 0.4, z); B.group.add(l); }

  // ---------- 2학년 3반 교실 (x -16~-2, z -12~-2) ----------
  // 칠판(앞, 서쪽 벽 x=-16 → 학생은 서쪽을 봄)
  const board = debate ? boardTex((g, w, h) => { g.fillStyle = '#f5f5f5'; g.font = `700 46px ${FONT}`; g.fillText('학급 토론 · 12월 14일 (월)', 40, 76);
    g.font = `800 56px ${FONT}`; g.fillStyle = '#fff59d'; g.fillText('휴머노이드에게도 권리가 있을까?', 40, 170);
    g.fillStyle = '#e0e0e0'; g.font = `500 34px ${FONT}`; ['① 주장 펼치기  ② 반론하기  ③ 주장 다지기  ④ 판정', '근거: 관련 있고 · 사실로 확인할 수 있고 · 출처가 믿을 만하게'].forEach((t, i) => g.fillText(t, 60, 260 + i * 62));
    g.fillStyle = '#90caf9'; g.font = `700 36px ${FONT}`; g.fillText('찬성 ← 창가   |   복도 → 반대', 60, 440); }, { w: 1280, h: 512 }) : boardTex((g, w, h) => { g.fillStyle = '#f5f5f5'; g.font = `700 52px ${FONT}`; g.fillText('2학기 첫날 · 9월 1일', 40, 80);
    g.font = `600 40px ${FONT}`; g.fillStyle = '#fff59d'; g.fillText('과제: 우리 동네 지속가능 지도 (2인 1조)', 40, 170);
    g.fillStyle = '#e0e0e0'; g.font = `500 34px ${FONT}`; ['① 디지털 영상 지도로 동네 찾기', '② 위도·경도로 위치 표시', '③ 순환·에너지·녹지 조사'].forEach((t, i) => g.fillText(t, 60, 250 + i * 56));
    g.fillStyle = '#ffab91'; g.font = `700 36px ${FONT}`; g.fillText('전학생 환영!', 760, 440); }, { w: 1280, h: 512 });
  B.box(0.12, 1.4, 5.2, M(0x5d4037), -15.85, 0.9, -7, { cast: false }); B.plane(5.0, 1.3, M(0xffffff, { map: board, roughness: 0.9 }), -15.77, 1.6, -7, Math.PI / 2);
  B.box(0.3, 0.06, 5.0, M(0x8d6e63), -15.7, 0.88, -7); // 분필 받침
  // 전자 칠판 옆 화면 (지도 과제용)
  // 전자 칠판: 실제 위성 영상(NASA Landsat, 퍼블릭 도메인) 위에 지도 앱 화면처럼 확대 버튼·축척·위치 표시
  const smart = liveScreen(640, 360); const drawSmart = (title = '디지털 영상 지도') => { const g = smart.g, img = P.seoul_landsat;
    if (img) { g.drawImage(img, 90, 150, 420, 236, 0, 0, 640, 360); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, 640, 360); } else { g.fillStyle = '#2f3d48'; g.fillRect(0, 0, 640, 360); }
    g.fillStyle = 'rgba(10,20,30,.72)'; g.fillRect(0, 0, 640, 48); g.fillStyle = '#fff'; g.font = `800 26px ${FONT}`; g.fillText(title, 16, 33);
    g.fillStyle = '#fff'; g.fillRect(470, 10, 154, 28); g.fillStyle = '#555'; g.font = `500 16px ${FONT}`; g.fillText('장소 검색', 496, 30); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.arc(484, 23, 6, 0, 7); g.moveTo(488, 27); g.lineTo(493, 32); g.stroke();
    for (const [y, t] of [[70, '+'], [114, '−']]) { g.fillStyle = '#fff'; g.fillRect(594, y, 34, 34); g.fillStyle = '#333'; g.font = `800 28px ${FONT}`; g.fillText(t, 602, y + 27); }
    g.fillStyle = '#fff'; g.fillRect(594, 160, 34, 34); g.fillStyle = '#1e88e5'; g.font = `700 13px ${FONT}`; g.fillText('위성', 598, 182);
    g.fillStyle = '#e53935'; g.beginPath(); g.arc(352, 200, 11, Math.PI, 0); g.lineTo(352, 226); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(352, 200, 4.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(16, 318, 150, 28); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 338); g.lineTo(26, 344); g.lineTo(106, 344); g.lineTo(106, 338); g.stroke(); g.fillStyle = '#fff'; g.font = `600 14px ${FONT}`; g.fillText('2 km', 114, 344);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(440, 336, 200, 24); g.fillStyle = '#ddd'; g.font = `500 12px ${FONT}`; g.fillText('위성 영상: NASA Landsat (퍼블릭 도메인)', 448, 352);
    smart.t.needsUpdate = true; };
  drawSmart(); B.box(0.08, 1.0, 1.75, M(0x111111), -15.85, 1.05, -11.0); B.plane(1.65, 0.92, new THREE.MeshBasicMaterial({ map: smart.t, toneMapped: false }), -15.79, 1.55, -11.0, Math.PI / 2);
  // 교탁
  B.box(0.7, 1.05, 1.2, M(0x795548, { map: TEX.wood() }), -14.6, 0, -7, { collide: true });
  B.prop('laptop', -14.6, -7.2, { hgt: 0.2, y: 1.05, ry: Math.PI / 2 });
  // 학생 책상·의자 (코드로: 나무 상판 + 철제 다리), 5열 × 4줄
  const deskTop = M(0xc9a16b, { map: TEX.wood(), roughness: 0.6 }), steel = M(0x90a4ae, { metalness: 0.6, roughness: 0.35 }), seatM = M(0x4e6f8c, { roughness: 0.6 });
  const dTop = new THREE.BoxGeometry(0.6, 0.03, 0.45), dLeg = new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), dBox = new THREE.BoxGeometry(0.56, 0.12, 0.38);
  const cSeat = new THREE.BoxGeometry(0.4, 0.03, 0.38), cBack = new THREE.BoxGeometry(0.4, 0.3, 0.03), cLeg = new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6);
  const desks = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) desks.push([-12.2 + r * 1.9, -10.6 + c * 1.7]);
  const n = desks.length;
  const iTop = new THREE.InstancedMesh(dTop, deskTop, n), iBox = new THREE.InstancedMesh(dBox, M(0x8d6e63), n), iLeg = new THREE.InstancedMesh(dLeg, steel, n * 4), iSeat = new THREE.InstancedMesh(cSeat, seatM, n), iBack = new THREE.InstancedMesh(cBack, seatM, n), iCLeg = new THREE.InstancedMesh(cLeg, steel, n * 4);
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), one = V(1, 1, 1), tmp = new THREE.Matrix4();
  desks.forEach(([x, z], i) => {
    // 책상: 학생은 서쪽(-x)을 바라봄 → 책상은 의자보다 서쪽
    tmp.compose(V(x, 0.735, z), q, one); iTop.setMatrixAt(i, tmp); tmp.compose(V(x + 0.02, 0.64, z), q, one); iBox.setMatrixAt(i, tmp);
    [[-0.27, -0.2], [0.27, -0.2], [-0.27, 0.2], [0.27, 0.2]].forEach(([a, b], k) => { tmp.makeTranslation(x + b, 0.36, z + a); iLeg.setMatrixAt(i * 4 + k, tmp); });
    const cx = x + 0.5; tmp.compose(V(cx, 0.45, z), q, one); iSeat.setMatrixAt(i, tmp); tmp.compose(V(cx + 0.19, 0.62, z), q, one); iBack.setMatrixAt(i, tmp);
    [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].forEach(([a, b], k) => { tmp.makeTranslation(cx + b, 0.22, z + a); iCLeg.setMatrixAt(i * 4 + k, tmp); });
  });
  for (const m of [iTop, iBox, iLeg, iSeat, iBack, iCLeg]) { m.castShadow = true; m.receiveShadow = true; B.group.add(m); }
  desks.forEach(([x, z]) => B.colliders.push([x - 0.25, x + 0.25, z - 0.32, z + 0.32]));
  // 이미 앉아 있는 반 친구들 (리암·올리비아 자리와 비어 있는 자리 빼고)
  const LIAM_DESK = 13, OLIVIA_DESK = 12; // 3열의 3·4번째 (창가 쪽)
  const seated = desks.filter((_, i) => ![LIAM_DESK, OLIVIA_DESK, 4, 9, 17].includes(i)).map(([x, z]) => [x + 0.5, z]);
  // 반 친구들: 주인공들과 같은 그림체의 NPC 두 종류(남학생·여학생)를 앉은 자세로 굳혀 복사
  const crowd = emptyClass ? null : await addSeatedVRMCrowd(B.group, seated, ['npc2', 'npc3'], { face: -Math.PI / 2 }); // 방과 후에는 빈 교실
  if (crowd) { B.updaters.push(crowd.update); }
  // 교실 뒤 사물함·게시판
  const lockerM = M(0xffffff, { map: lockerTex('#6f93b8', 1, 3), metalness: 0.35, roughness: 0.5 });
  for (let i = 0; i < 9; i++) { B.box(0.5, 1.6, 0.48, lockerM, -3.0, 0, -11.2 + i * 0.52 + 0.26, { cast: false }); }
  B.colliders.push([-3.3, -2.0, -11.8, -6.4]);
  const notice = canvasTex(768, 384, (g, w, h) => { g.fillStyle = '#c69c6d'; g.fillRect(0, 0, w, h); const items = [['#fff59d', '9월 급식표'], ['#b3e5fc', '독서 토의 동아리 모집!'], ['#c8e6c9', '지속가능 지도 예시'], ['#ffccbc', '과학 탐구 대회']]; items.forEach(([c, t], i) => { g.save(); g.translate(30 + (i % 2) * 370, 30 + Math.floor(i / 2) * 175); g.rotate(rnd(-0.05, 0.05)); g.fillStyle = c; g.fillRect(0, 0, 330, 150); g.fillStyle = '#333'; g.font = `700 30px ${FONT}`; g.fillText(t, 20, 80); g.restore(); }); });
  B.plane(2.6, 1.3, M(0xffffff, { map: notice }), -2.26, 2.3, -6.0, -Math.PI / 2);
  // 창가 화분 (서쪽 벽 아래 대신 남쪽 창은 복도이므로, 교실 북쪽 벽 창)
  const winTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, dusk ? '#f7a26b' : '#8ec5f0'); gr.addColorStop(1, dusk ? '#ffd9b0' : '#e1f1fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = dusk ? '#6b4a52' : '#7fa88a'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(i * 48, h, 40 + Math.random() * 30, Math.PI, 0); g.fill(); } });
  for (const x of [-13.5, -9.5, -5.5, 5, 9, 13]) { B.plane(3.0, 1.5, new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }), x, 2.0, -11.86); B.box(3.1, 0.08, 0.2, M(0xf5f5f5), x, 1.22, -11.8); B.box(3.1, 0.08, 0.2, M(0xf5f5f5), x, 2.75, -11.8); }
  for (const x of [-12.5, -8.5]) planter(B, x, -11.6, { r: 0.16, h: 0.22, plant: 'bush', ph: 0.35 });
  // ---------- 복도 (z -2~2) ----------
  const lockerH = M(0xffffff, { map: lockerTex('#4f7fa8', 1, 2), metalness: 0.4, roughness: 0.45 });
  for (const [x0, x1] of [[-12.4, -5.6], [-3.4, 3.4], [5.6, 15.6]]) for (let x = x0 + 0.3; x < x1; x += 0.55) B.box(0.5, 1.75, 0.42, lockerH, x, 0, -1.6, { cast: false });
  B.colliders.push([-12.4, -5.6, -1.82, -1.38], [-3.4, 3.4, -1.82, -1.38], [5.6, 15.6, -1.82, -1.38]);
  // 복도 게시물: 세계 지도 포스터(q12) · 탐구 과정 포스터(q13) · 학교 소식 TV(q10)
  const worldMap = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#a7d3ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#7cb36d'; const blobs = [[200, 170, 120, 90], [260, 340, 70, 110], [500, 150, 90, 70], [540, 280, 80, 120], [700, 170, 180, 100], [820, 380, 70, 50]]; blobs.forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }); g.strokeStyle = '#c62828'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 40, 0); g.lineTo(w / 2 - 40, h); g.stroke(); g.fillStyle = '#123'; g.font = `800 44px ${FONT}`; g.fillText('세계 여러 나라', 30, 60); });
  B.box(2.8, 1.5, 0.05, M(0x5d4037), 0, 1.0, -1.37); B.plane(2.7, 1.4, M(0xffffff, { map: worldMap }), 0, 1.75, -1.33);
  const sciPoster = canvasTex(512, 640, (g, w, h) => { g.fillStyle = '#fff8e1'; g.fillRect(0, 0, w, h); g.fillStyle = '#e65100'; g.font = `800 44px ${FONT}`; g.fillText('과학 탐구 대회', 40, 70); g.fillStyle = '#5d4037'; g.font = `600 30px ${FONT}`; ['문제를 찾고', '계획을 세우고', '실험해 보자!'].forEach((t, i) => g.fillText(t, 50, 160 + i * 60)); g.fillStyle = '#90caf9'; g.beginPath(); g.moveTo(256, 380); g.lineTo(330, 560); g.lineTo(182, 560); g.closePath(); g.fill(); });
  B.plane(0.9, 1.15, M(0xffffff, { map: sciPoster }), 15.84, 1.6, 0, -Math.PI / 2);
  const tv = liveScreen(512, 288); { const g = tv.g; g.fillStyle = '#102a43'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#ffd54f'; g.font = `800 34px ${FONT}`; g.fillText('하람 아침 방송', 24, 54); g.fillStyle = '#fff'; g.font = `600 24px ${FONT}`; g.fillText('오늘의 세계 소식', 24, 110); g.fillText('남반구는 지금 봄이 오는 중!', 24, 160); tv.t.needsUpdate = true; }
  B.box(1.3, 0.78, 0.08, M(0x111111), -15.8, 2.0, 0, { ry: Math.PI / 2 }); B.plane(1.2, 0.68, new THREE.MeshBasicMaterial({ map: tv.t, toneMapped: false }), -15.74, 2.39, 0, Math.PI / 2);
  // 정수기·화분·트로피 진열장
  B.box(0.45, 1.2, 0.45, M(0xeceff1, { metalness: 0.3 }), 7.4, 0, 1.6, { collide: true });
  B.prop('pottedPlant', -15.5, 1.5, { hgt: 1.0 }); B.prop('pottedPlant', 15.5, 1.5, { hgt: 1.0 });
  { const vit = new THREE.Group(); vit.position.set(11, 0, 1.55); B.group.add(vit); const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.5), M(0x6d4c41)); base.position.y = 0.4; vit.add(base); const gl2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: 0xd0eaf5, transparent: true, opacity: 0.18 })); gl2.position.y = 1.3; vit.add(gl2); for (let i = 0; i < 5; i++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.3, 10), M(0xffc107, { metalness: 0.8, roughness: 0.25 })); tr.position.set(-0.8 + i * 0.4, 1.0, 0); vit.add(tr); } B.colliders.push([9.9, 12.1, 1.3, 1.85]); }
  // 교실 표지판
  const plate = (t, x, z) => B.plane(1.0, 0.3, new THREE.MeshBasicMaterial({ map: canvasTex(256, 76, (g, w, h) => { g.fillStyle = '#1b3a57'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.fillText(t, w / 2, 52); }), toneMapped: false }), x, 2.85, z);
  plate('2학년 3반', -9, -1.88); plate('도서관', 9, -1.88);
  // ---------- 도서관 (x 2~16, z -12~-2) ----------
  const books = [];
  for (const z of [-11.1, -9.0]) for (const x of [3.6, 4.5, 5.4, 6.3, 7.2, 8.1, 9.0]) { const bc = B.prop('bookcaseOpen', x, z, { hgt: 1.9, ry: z < -10 ? 0 : Math.PI, collide: true }); if (bc) books.push(bc); }
  for (const x of [12.0, 14.2]) B.prop('bookcaseClosedWide', x, -11.5, { hgt: 1.9, collide: true });
  fillBooks(B.group, books);
  // 열람 탁자 + 의자
  for (const [x, z] of [[6.2, -5.6], [10.4, -5.6], [10.4, -8.6]]) { B.prop('table_medium_long', x, z, { hgt: 0.74, collide: true }); for (const s of [-1, 1]) for (const dz of [-0.45, 0.45]) B.prop('chair_A', x + s * 0.85, z + dz, { hgt: 0.9, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); B.prop('books', x + rnd(-0.3, 0.3), z + rnd(-0.2, 0.2), { hgt: 0.12, y: 0.74, ry: rnd(0, 3) }); }
  // 사서 로봇 대출대
  B.box(2.4, 1.0, 0.7, M(0xe0e0e0, { roughness: 0.5 }), 13.6, 0, -4.2, { collide: true }); B.prop('computerScreen', 13.3, -4.2, { hgt: 0.4, y: 1.0, ry: Math.PI });
  // 독서 토의 코너: 러그 + 둥근 탁자 + 빈백(쿠션)
  B.prop('rugRound', 13.4, -8.0, { s: 2.6, cast: false }); B.prop('tableRound', 13.4, -8.0, { hgt: 0.5, collide: true });
  for (const [dx, dz, c] of [[-1.1, 0, 0xef6c00], [1.1, 0, 0x1e88e5], [0, -1.1, 0x43a047], [0, 1.1, 0x8e24aa]]) { const bb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12), M(c, { roughness: 0.9 })); bb.scale.set(1, 0.6, 1); bb.position.set(13.4 + dx, 0.24, -8.0 + dz); bb.castShadow = true; B.group.add(bb); }
  const dsign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#2e7d32'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 52px ${FONT}`; g.textAlign = 'center'; g.fillText('독서 토의 코너', w / 2, 82); });
  B.plane(2.0, 0.5, new THREE.MeshBasicMaterial({ map: dsign, toneMapped: false }), 15.84, 2.4, -8.0, -Math.PI / 2);
  B.prop('pottedPlant', 15.4, -11.4, { hgt: 1.1 }); B.prop('lampRoundFloor', 15.4, -5.6, { hgt: 1.6 });
  { const gl = new THREE.Group(); gl.position.set(6.2, 0.74, -5.6); B.group.add(gl); }

  // ---------- 운동장 (z 2~24, 바깥) ----------
  const sky = skyDome(dusk ? 'evening' : 'day', { sunDir: V(-0.3, 0.6, 0.5) }); B.group.add(sky); if (sky.userData.update) B.updaters.push(sky.userData.update); B.group.add(skylineRing(dusk ? 'evening' : 'day', { radius: 90, height: 26, z: -10 }));
  const dirt = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9a27a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,30' : '255,240,220'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [10, 6]), roughness: 1 });
  B.plane(60, 30, dirt, 0, 0, 17, 0, -Math.PI / 2);
  // 잔디 띠(양옆·울타리 앞)와 보도블록 길(정문 → 현관), 건물 앞 포장 (사진 재질)
  const grassM = M(0xffffff, { map: photoTex(P.grass, 512, 512, { repeat: [3, 10], fallback: '#6d8f4e' }), roughness: 1 });
  for (const x of [-21, 21]) B.plane(12, 22, grassM, x, 0.004, 13, 0, -Math.PI / 2);
  { const gm = grassM.clone(); gm.map = grassM.map.clone(); gm.map.repeat.set(12, 1.2); gm.map.needsUpdate = true; B.plane(60, 3.2, gm, 0, 0.004, 22.4, 0, -Math.PI / 2); }
  const pave = (w, d, x, z, r) => { const m = M(0xffffff, { map: photoTex(P.paving, 512, 512, { repeat: r, tint: '#d9d3cc', fallback: '#a99a90' }), roughness: 0.9 }); B.plane(w, d, m, x, 0.006, z, 0, -Math.PI / 2); };
  pave(32, 2.6, 0, 3.3, [16, 1.3]); pave(3.2, 19, 0, 13.2, [1.6, 9.5]);
  // 보도 경계석
  for (const s2 of [-1, 1]) B.box(0.14, 0.1, 19, M(0xbdb6ad, { roughness: 0.9 }), s2 * 1.67, 0, 13.2, { cast: false });
  // 트랙 선
  const track = new THREE.Mesh(new THREE.RingGeometry(7.6, 7.75, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0.01, 15); track.scale.set(1.6, 1, 1); B.group.add(track);
  // 건물 바깥 벽(2층 정면)과 이름판
  // 2층 정면: 벽돌(사진 재질) + 창틀·유리창 + 처마 띠
  const brickM = M(0xffffff, { map: photoTex(P.brick, 512, 512, { repeat: [24, 3], fallback: '#a5553d' }), roughness: 0.9 });
  B.box(32, 3.6, 0.3, brickM, 0, HH, 2.1, { cast: false });
  B.box(32.4, 0.35, 0.6, M(0xe9e4da, { roughness: 0.8 }), 0, HH + 3.6, 2.15, { cast: false }); // 지붕 처마
  B.box(32.2, 0.14, 0.42, M(0xd9d2c5), 0, HH - 0.02, 2.2, { cast: false }); // 층 사이 띠
  { const glassTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, dusk ? '#f3b58c' : '#cfe6f7'); gr.addColorStop(0.45, dusk ? '#7a5a6a' : '#6f93ad'); gr.addColorStop(1, dusk ? '#3b2f3d' : '#3a5268'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(60, 0); g.lineTo(10, 120); g.fill(); });
    const gMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.15, metalness: 0.3 }), frM = M(0xf4f4f0, { roughness: 0.6 });
    const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.55), gMat, 14), mt2 = new THREE.Matrix4(); let wi = 0;
    B.batchStart();
    for (let x = -14; x <= 14.01; x += 2.15) { if (Math.abs(x) < 1.2) continue; mt2.makeTranslation(x, HH + 1.85, 2.26); win.setMatrixAt(wi++, mt2);
      B.box(1.86, 0.08, 0.12, frM, x, HH + 1.03, 2.29, { cast: false }); B.box(1.86, 0.08, 0.12, frM, x, HH + 2.6, 2.29, { cast: false });
      for (const dx of [-0.89, 0, 0.89]) B.box(0.07, 1.6, 0.12, frM, x + dx, HH + 1.05, 2.29, { cast: false });
      B.box(1.95, 0.06, 0.25, M(0xcfc8bb), x, HH + 0.98, 2.35, { cast: false }); }
    B.batchEnd(); win.count = wi; B.group.add(win); }
  B.plane(4.2, 0.7, new THREE.MeshBasicMaterial({ map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#123f5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 56px ${FONT}`; g.textAlign = 'center'; g.fillText('하람중학교', w / 2, 70); }), toneMapped: false }), 0, 3.05, 2.27);
  // 나무·벤치·울타리
  for (const [x, z] of [[-14, 6], [-11, 21], [14, 7], [11, 21], [-15, 14], [15, 15]]) B.prop('tree_oak', x, z, { hgt: rnd(4.5, 6) });
  for (const [x, z, ry] of [[-9, 4.2, 0], [9, 4.2, 0], [-13.5, 11, Math.PI / 2]]) B.prop('bench', x, z, { hgt: 0.8, ry, collide: true });
  for (let x = -16; x <= 16; x += 2.2) B.prop('fence', x, 24, { hgt: 1.1 });
  B.colliders.push([-30, 30, 24, 26]);
  // 학교 밖 동네: KayKit 시티 건물(CC0)·가로등 — 울타리 너머로 보이는 실제 같은 거리
  { const blds = ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H'];
    [-26, -17, -8, 8, 17, 26].forEach((x, k) => B.prop(blds[(k * 3) % 8], x, 33, { s: 3.4, ry: Math.PI, cast: false }));
    [[-30, 8], [-30, 17], [30, 8], [30, 17]].forEach(([x, z], k) => B.prop(blds[(k * 5 + 1) % 8], x, z, { s: 3.4, ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, cast: false }));
    for (const z of [7, 17]) for (const sx of [-1, 1]) B.prop('streetlight', sx * 2.3, z, { hgt: 3.4, ry: sx < 0 ? 0 : Math.PI });
    for (const [x, z] of [[-3.5, 21], [3.5, 21], [-17, 3.4], [17, 3.4]]) B.prop('bush', x, z, { hgt: 0.8 }); }
  // 과학 동아리 낙하산 실험대 (q14)
  { const g = new THREE.Group(); g.position.set(7.5, 0, 10.5); B.group.add(g); const leg = M(0x8d6e63);
    for (const [x, z] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), leg); l.position.set(x, 1.3, z); g.add(l); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.0), leg); top.position.y = 2.6; g.add(top);
    for (const [x, c, s] of [[-0.3, 0xff7043, 0.35], [0.35, 0x42a5f5, 0.22]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(x, 1.6 + Math.random(), 0.6); g.add(p);
      B.updaters.push((dt, t) => { p.position.y = 0.3 + ((t * (s > 0.3 ? 0.35 : 0.6) + x) % 1) * 2.2; }); }
    B.colliders.push([6.8, 8.2, 10.0, 11.0]); }
  // 택배 상자 수레 (q7)
  B.prop('Pallet_Small', -6.5, 5.6, { hgt: 0.15 }); for (const [x, y] of [[-6.7, 0.15], [-6.3, 0.15], [-6.5, 0.45]]) B.prop('Box_A', x, 5.6, { hgt: 0.3, y });
  B.colliders.push([-7.1, -5.9, 5.0, 6.2]);
  // 운동장 옆 텃밭 상자 (지속가능 지도 거리)
  for (let i = 0; i < 3; i++) planter(B, 12 + i * 0.7, 3.4, { r: 0.22, h: 0.32 });

  Object.assign(B.points, {
    // 연구소에서 오는 출발점·현관
    gate: V(0, 0, 20), entrance: V(0, 0, 3.4), hallC: V(0, 0, 0),
    // 교실
    classDoor: V(-4.5, 0, -2.8), teacher: V(-14.2, 0, -5.6), boardLook: V(-15.8, 1.6, -7), liamSeat: V(desks[LIAM_DESK][0] + 0.5, 0, desks[LIAM_DESK][1]), oliviaSeat: V(desks[OLIVIA_DESK][0] + 0.5, 0, desks[OLIVIA_DESK][1]),
    liamDesk: V(desks[LIAM_DESK][0], 0.75, desks[LIAM_DESK][1]), smart: V(-14.8, 0, -10.6), smartLook: V(-15.8, 1.55, -11.0), classBack: V(-3.8, 0, -7), front: V(-12.8, 0, -7),
    deskA: V(-8.8, 0, -3.0), deskB: V(-7.0, 0, -3.0), lockerC: V(-3.8, 0, -9.6), noticeLook: V(-2.3, 2.3, -6.0),
    // 복도
    worldMap: V(0, 0, -0.3), worldMapLook: V(0, 1.75, -1.33), tvSpot: V(-14.6, 0, 0), tvLook: V(-15.7, 2.39, 0), sciPoster: V(14.6, 0, 0), sciLook: V(15.8, 1.6, 0), fountain: V(7.4, 0, 0.7), hallW: V(-10, 0, 0.2), hallE: V(10, 0, 0.2),
    // 도서관
    libDoor: V(4.5, 0, -2.8), librarian: V(13.6, 0, -4.9), libDesk: V(13.6, 0, -3.3), clubCorner: V(13.4, 0, -6.6), clubLook: V(13.4, 0.5, -8.0), shelfA: V(5.3, 0, -10.0), shelfLook: V(5.3, 1.2, -11.1), readTable: V(6.2, 0, -4.6), biography: V(10.4, 0, -7.6),
    clubA: V(12.3, 0, -8.0), clubB: V(14.5, 0, -8.0), clubC: V(13.4, 0, -9.1), clubD: V(13.4, 0, -6.9),
    // 운동장
    yard: V(0, 0, 8), bench: V(-9, 0, 5.0), benchLook: V(-9, 0.6, 4.2), olivia: V(-12.1, 0, 11.4), parachute: V(7.5, 0, 9.4), paraLook: V(7.5, 1.6, 10.5), parcel: V(-6.5, 0, 6.6), garden: V(12.7, 0, 4.4),
  });
  return B.finish({ music: 'school', ambience: 'library', bounds: [-15.7, 15.7, -11.7, 23.6], background: new THREE.Color(dusk ? 0xf2b48a : 0xbfdcf2), fog: new THREE.Fog(dusk ? 0xf2b48a : 0xcfe4f3, 40, 120), portraitBg: new THREE.Color(0x2b3a44), envIntensity: 0.6, exposure: dusk ? 0.9 : 0.9, drawSmart, tv, crowd });
}

/* ================= 넥서스 본사 정비실 (밤, 차갑고 위압적인 공간) — 리암 3장 갈림길 ②
   흰 벽·광택 바닥(사진 재질), 가운데 정비 의자와 고리형 스캐너, 홍보팀 책상(카드 뉴스 화면), 여론 모니터링 벽 화면, 정비 로봇 작업대, 직원 간식 탁자, 유리벽 너머 타워 야경 */
export async function buildNexusLab() {
  const [P] = await Promise.all([loadPhotos(['concrete', 'plaster']), loadProps(), loadPack('school')]);
  const B = new Builder();
  B.light(0xd8ecff, 0x1c2430, 0.55, 0xcfe6ff, 0.45, V(2, 8, 3), V(0, 0, 0), 10);
  const W = 13, D = 10, H = 3.8;
  B.plane(W, D, M(0xffffff, { map: photoTex(P.concrete, 512, 256, { repeat: [3, 4], tint: '#dfe6ee', light: 0.1, over: (g, w, h) => { g.strokeStyle = 'rgba(40,60,80,.18)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } } }), roughness: 0.22, metalness: 0.15 }), 0, 0, 0, 0, -Math.PI / 2);
  const wallM = M(0xffffff, { map: photoTex(P.plaster, 1024, 512, { repeat: [3, 1], tint: '#e8eef4', fallback: '#e8eef4', over: (g, w, h) => { g.fillStyle = 'rgba(30,60,90,.10)'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = '#4fc3f7'; g.fillRect(0, h * 0.86, w, 4); } }), roughness: 0.6 });
  B.batchStart();
  B.box(0.2, H, D, wallM, -W / 2, 0, 0, { collide: true }); B.box(0.2, H, D, wallM, W / 2, 0, 0, { collide: true });
  B.box(5.0, H, 0.2, wallM, -4.0, 0, D / 2, { collide: true }); B.box(5.0, H, 0.2, wallM, 4.0, 0, D / 2, { collide: true }); B.box(3.0, 1.0, 0.2, wallM, 0, H - 1.0, D / 2);
  B.batchEnd();
  B.box(W, 0.12, D, M(0xf2f5f8), 0, H, 0, { cast: false });
  // 천장 조명 띠 (차가운 흰빛)
  for (const x of [-3.5, 0, 3.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, D - 1.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf6ff, emissiveIntensity: 1.1 })); p.position.set(x, H - 0.03, 0); B.group.add(p); }
  for (const [x, z] of [[-3.2, -1], [3.2, -1], [0, 2.4]]) { const l = new THREE.PointLight(0xe6f2ff, 4.2, 10, 1.6); l.position.set(x, H - 0.4, z); B.group.add(l); }
  // 북쪽 유리벽 + 타워 야경
  const city = canvasTex(1536, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#040914'); gr.addColorStop(1, '#13233d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = i * 40 + rnd(-10, 10), bw = rnd(28, 52), bh = rnd(180, 470); g.fillStyle = `hsl(220,30%,${8 + Math.random() * 6}%)`; g.fillRect(x, h - bh, bw, bh); for (let y = h - bh + 8; y < h - 6; y += 11) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (Math.random() < 0.7) { g.fillStyle = Math.random() < 0.75 ? '#a9dcff' : '#ffe1a6'; g.fillRect(xx, y, 4, 6); } } });
  B.plane(W - 0.4, H - 0.3, new THREE.MeshBasicMaterial({ map: city, toneMapped: false }), 0, H / 2, -D / 2 - 0.25);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0.4, depthWrite: false });
  B.box(W, H, 0.05, glass, 0, 0, -D / 2, { collide: true });
  const mull = M(0x9aa8b4, { metalness: 0.7, roughness: 0.3 });
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 6) B.box(0.08, H, 0.12, mull, x, 0, -D / 2 + 0.05);
  // 넥서스 로고 벽 (남쪽 문 위)
  B.sign([{ t: 'NEXUS', size: 92, color: '#e8f6ff' }, { t: '본사 정비실 · 관계자 외 출입 금지', size: 30, weight: 500, color: '#8fd3ff' }], 3.0, 0.8, 0, H - 0.5, D / 2 - 0.12, Math.PI, { w: 1024, h: 270, bg: '#0b1a2a' });
  // 가운데 정비 의자 + 고리형 스캐너 + 바닥 빛 원
  const steel = M(0xdfe6ec, { metalness: 0.6, roughness: 0.25 }), dark = M(0x2a3440, { metalness: 0.5, roughness: 0.4 });
  const chair = new THREE.Group(); chair.position.set(0, 0, -1.0); B.group.add(chair);
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.3, 32), dark); base.position.y = 0.15; chair.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 16), steel); col.position.y = 0.45; chair.add(col);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.7), M(0xf4f7fa, { roughness: 0.4 })); seat.position.set(0, 0.66, 0.05); chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.12), M(0xf4f7fa, { roughness: 0.4 })); back.position.set(0, 1.12, -0.32); back.rotation.x = -0.25; chair.add(back);
    for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.6), steel); arm.position.set(sx * 0.36, 0.86, 0.05); chair.add(arm); } }
  const ringArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.6), steel); ringArm.position.set(0, H - 0.6, -1.4); B.group.add(ringArm);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 12, 48), new THREE.MeshStandardMaterial({ color: 0xe0f4ff, emissive: 0x4fc3f7, emissiveIntensity: 1.2, metalness: 0.5 })); ring.position.set(0, 2.15, -0.9); ring.rotation.x = Math.PI / 2; B.group.add(ring);
  const ringL = new THREE.PointLight(0x6fd3ff, 3, 4, 2); ringL.position.set(0, 1.9, -0.9); B.group.add(ringL);
  let scanOn = false; B.updaters.push((dt, t) => { ring.position.y = scanOn ? 1.3 + Math.sin(t * 2.2) * 0.55 : 2.15; ring.material.emissiveIntensity = scanOn ? 1.6 + Math.sin(t * 9) * 0.4 : 1.0; ringL.intensity = scanOn ? 6 : 2.5; });
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 48), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.55 })); disc.rotation.x = -Math.PI / 2; disc.position.set(0, 0.012, -1.0); B.group.add(disc);
  B.colliders.push([-0.6, 0.6, -1.6, -0.4]);
  // 홍보팀 책상 (서쪽): Kenney 책상·모니터 + 카드 뉴스 초안 화면
  B.prop('desk', -4.6, -2.6, { hgt: 0.76, ry: Math.PI / 2, collide: true });
  B.prop('chairDesk', -3.8, -2.4, { hgt: 0.95, ry: -Math.PI / 2 });
  const prScreen = liveScreen(640, 400); const drawPR = (lines = ['카드 뉴스 초안', '「체험학습, 즐거운 하루」']) => { const g = prScreen.g; g.fillStyle = '#0e1e30'; g.fillRect(0, 0, 640, 400); g.fillStyle = '#4fc3f7'; g.fillRect(0, 0, 640, 46); g.fillStyle = '#04121e'; g.font = `800 26px ${FONT}`; g.fillText('NEXUS 홍보팀', 18, 32);
    lines.forEach((t, i) => { g.fillStyle = i ? '#e3f2fd' : '#ffd54f'; g.font = `${i ? 600 : 800} ${i ? 30 : 34}px ${FONT}`; g.fillText(t, 30, 110 + i * 56); });
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(30 + i * 150, 270, 130, 100); } prScreen.t.needsUpdate = true; };
  drawPR();
  B.box(1.3, 0.8, 0.06, M(0x111111), -5.15, 1.0, -2.6, { ry: Math.PI / 2 }); B.plane(1.22, 0.74, new THREE.MeshBasicMaterial({ map: prScreen.t, toneMapped: false }), -5.1, 1.4, -2.6, Math.PI / 2);
  B.prop('laptop', -4.6, -2.0, { hgt: 0.2, y: 0.76, ry: Math.PI / 2 });
  // 여론 모니터링 벽 화면 (동쪽 벽): 휴먼 퍼스트 전단·추천 영상·뉴스
  const wallScreen = liveScreen(1024, 512); const drawWall = (title = '여론 모니터링 · 실시간') => { const g = wallScreen.g; g.fillStyle = '#08131f'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#ff5252'; g.beginPath(); g.arc(30, 34, 9, 0, 7); g.fill(); g.fillStyle = '#e3f2fd'; g.font = `800 34px ${FONT}`; g.fillText(title, 50, 46);
    const panels = [['휴먼 퍼스트 전단', '#ffcdd2', ['로봇은 모두…?', '시민 의견을…']], ['추천 영상', '#c5cae9', ['"로봇 위험" 1', '"로봇 위험" 2', '"로봇 위험" 3']], ['오늘의 뉴스', '#c8e6c9', ['수직농장 사고?', '넥서스 입장 발표']]];
    panels.forEach(([t, c, ls], i) => { const x = 30 + i * 330; g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, 80, 310, 400); g.fillStyle = c; g.font = `800 28px ${FONT}`; g.fillText(t, x + 16, 122); g.fillStyle = '#cfd8dc'; g.font = `500 24px ${FONT}`; ls.forEach((l, k) => { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 16, 150 + k * 90, 278, 74); g.fillStyle = '#eceff1'; g.fillText(l, x + 30, 196 + k * 90); }); }); wallScreen.t.needsUpdate = true; };
  drawWall();
  B.box(0.08, 1.7, 3.2, M(0x0b0f14), W / 2 - 0.14, 0.9, 0.2); B.plane(3.05, 1.55, new THREE.MeshBasicMaterial({ map: wallScreen.t, toneMapped: false }), W / 2 - 0.19, 1.75, 0.2, -Math.PI / 2);
  // 정비 로봇 작업대 (북동): 팔 부품·악력 시험기
  B.box(1.8, 0.9, 0.8, M(0x9aa6b2, { metalness: 0.5, roughness: 0.35 }), 3.8, 0, -3.6, { collide: true });
  { const g = new THREE.Group(); g.position.set(3.6, 0.92, -3.6); B.group.add(g); const met = M(0xc9d3dc, { metalness: 0.8, roughness: 0.25 });
    for (let i = 0; i < 3; i++) { const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 10), met); seg.rotation.z = Math.PI / 2; seg.position.set(-0.5 + i * 0.3, 0.05, 0.1); g.add(seg); }
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.2), M(0x263238)); grip.position.set(0.55, 0.08, -0.1); g.add(grip);
    const gaugeT = liveScreen(128, 64); gaugeT.g.fillStyle = '#001b10'; gaugeT.g.fillRect(0, 0, 128, 64); gaugeT.g.fillStyle = '#69f0ae'; gaugeT.g.font = '700 22px monospace'; gaugeT.g.fillText('GRIP', 30, 40); gaugeT.t.needsUpdate = true;
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: gaugeT.t, toneMapped: false })); gs.position.set(0.55, 0.12, 0.002); g.add(gs); }
  // 직원 간식 탁자 (남서): 빵 상자
  B.prop('tableRound', -4.2, 2.8, { hgt: 0.74, collide: true }); B.prop('crate_buns', -4.2, 2.8, { hgt: 0.22, y: 0.74 });
  B.prop('pottedPlant', 5.8, 4.2, { hgt: 1.2 }); B.prop('pottedPlant', -5.8, 4.2, { hgt: 1.2 });
  Object.assign(B.points, {
    spawn: V(0, 0, 3.8), door: V(0, 0, 4.4), chair: V(0, 0, -0.75), chairLook: V(0, 1.2, 1.5), chairSide: V(1.3, 0, -0.4),
    pr: V(-3.6, 0, -1.4), prLook: V(-5.1, 1.4, -2.6), prDesk: V(-3.7, 0, -2.6),
    wall: V(5.0, 0, 0.2), wallLook: V(6.3, 1.75, 0.2), tech: V(3.8, 0, -2.7), techLook: V(3.8, 1.0, -3.6),
    snack: V(-3.6, 0, 2.0), snackLook: V(-4.2, 0.8, 2.8), window: V(0, 0, -3.8), windowLook: V(0, 1.8, -5.2), center: V(0, 0, 1.6),
  });
  return B.finish({ music: 'nexus_r3', ambience: 'labhum', bounds: [-6.2, 6.2, -4.7, 4.7], ceiling: 3.6, background: new THREE.Color(0x0a0f16), portraitBg: new THREE.Color(0x18222e), envIntensity: 0.6, exposure: 0.95, drawPR, drawWall, setScan: on => { scanOn = on; } });
}

// ===== 리암 7장: 넥서스 본사 지하 3층 배터리 저장소 (불길 차단) =====
//  원기둥 배터리 탱크 두 줄, 냉각수 밸브, 벽 환풍기, 상자 더미, 냉각유 드럼, 방화문, 점검 책상(점검서·A-0 기록 단말)
export async function buildVault() {
  const [P] = await Promise.all([loadPhotos(['concrete']), loadProps()]);
  const B = new Builder();
  B.light(0xffc9a8, 0x1a1210, 0.35, 0xffd0b0, 0.25, V(2, 8, 3), V(0, 0, 0), 12);
  const W = 18, D = 14, H = 4.2;
  const floorM = M(0xffffff, { map: photoTex(P.concrete, 512, 512, { repeat: [4, 3], tint: '#b9b2aa', over: (g, w, h) => { g.strokeStyle = 'rgba(255,200,0,.55)'; g.lineWidth = 10; g.setLineDash([30, 22]); g.strokeRect(40, 40, w - 80, h - 80); } }), roughness: 0.85 });
  B.plane(W, D, floorM, 0, 0, 0, 0, -Math.PI / 2);
  const wallM = M(0xffffff, { map: photoTex(P.concrete, 1024, 512, { repeat: [3, 1], tint: '#8f8a84', over: (g, w, h) => { g.fillStyle = 'rgba(255,193,7,.85)'; for (let x = 0; x < w; x += 60) { g.save(); g.translate(x, h * 0.9); g.rotate(-0.6); g.fillRect(0, 0, 26, 90); g.restore(); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h * 0.88, w, 4); } }) });
  B.batchStart();
  B.box(0.3, H, D, wallM, -W / 2, 0, 0, { collide: true }); B.box(0.3, H, D, wallM, W / 2, 0, 0, { collide: true });
  B.box(W, H, 0.3, wallM, 0, 0, -D / 2, { collide: true }); B.box(W / 2 - 1.2, H, 0.3, wallM, -W / 4 - 0.6, 0, D / 2, { collide: true }); B.box(W / 2 - 1.2, H, 0.3, wallM, W / 4 + 0.6, 0, D / 2, { collide: true });
  B.batchEnd();
  const overhead = new THREE.Group(); B.group.add(overhead);
  B.box(W, 0.15, D, M(0x3a3632), 0, H, 0, { cast: false, parent: overhead });
  // 방화문 (남쪽)
  const doorM = M(0xb71c1c, { metalness: 0.4, roughness: 0.5 });
  B.box(2.4, 0.4, 0.32, M(0x5d4037), 0, H - 0.4, D / 2);
  B.box(1.1, 2.6, 0.08, doorM, -1.25, 0, D / 2 + 0.25, { ry: 0.5 }); B.box(1.1, 2.6, 0.08, doorM, 1.25, 0, D / 2 + 0.25, { ry: -0.5 });
  B.sign([{ t: '방화문', size: 60, color: '#fff' }, { t: '지하 3층 배터리 저장소', size: 34, weight: 500 }], 1.8, 0.5, 0, 3.2, D / 2 - 0.17, Math.PI, { w: 512, h: 150, bg: '#b71c1c' });
  // 비상등 (붉은 빛) + 천장 케이블 트레이
  for (const [x, z] of [[-5, -3], [5, -3], [0, 3]]) { const l = new THREE.PointLight(0xff7043, 6, 12, 1.6); l.position.set(x, H - 0.4, z); B.group.add(l);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff3d00, emissiveIntensity: 1.6 })); lamp.position.set(x, H - 0.1, z); overhead.add(lamp); }
  const trayM = M(0x78909c, { metalness: 0.7, roughness: 0.4 });
  for (const z of [-4, 4]) { B.box(W - 1, 0.06, 0.5, trayM, 0, H - 0.6, z, { cast: false, parent: overhead }); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, W - 1, 8), M([0x212121, 0xd32f2f, 0x1565c0, 0x212121][i])); c.rotation.z = Math.PI / 2; c.position.set(0, H - 0.52, z - 0.18 + i * 0.12); overhead.add(c); } }
  // 원기둥 배터리 탱크 (반지름 0.6 m, 높이 2.2 m) — 수입품 라벨
  const label = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#eceff1'; g.fillRect(0, 0, w, h); g.fillStyle = '#263238'; g.font = '800 52px "Noto Sans KR",sans-serif'; g.fillText('NX-BAT 7', 24, 70); g.font = '600 30px "Noto Sans KR",sans-serif'; g.fillStyle = '#c62828'; g.fillText('수입품 · 안전 인증 없음', 24, 130); g.fillStyle = '#455a64'; g.fillText('냉각 필수 · 과열 주의', 24, 180); g.fillStyle = '#ffca28'; g.fillRect(0, 210, w, 46); });
  const tankM = M(0x90a4ae, { metalness: 0.75, roughness: 0.3 }), bandM = M(0x37474f, { metalness: 0.6 }), labM = new THREE.MeshStandardMaterial({ map: label, roughness: 0.6 });
  const tanks = {};
  [[-6, -4.2], [-3, -4.2], [0, -4.2], [3, -4.2], [6, -4.2], [-4.5, 1.2], [4.5, 1.2]].forEach(([x, z], i) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); B.group.add(t);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.5), bandM); base.position.y = 0.1; t.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.2, 28), tankM.clone()); body.position.y = 1.3; t.add(body);
    for (const y of [0.55, 1.3, 2.05]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.615, 0.08, 28), bandM); b.position.y = y; t.add(b); }
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.612, 0.5, 28, 1, true, -0.7, 1.4), labM); lab.position.y = 1.0; lab.rotation.y = Math.PI; t.add(lab);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.35, 28), tankM); cap.position.y = 2.58; t.add(cap);
    B.colliders.push([x - 0.75, x + 0.75, z - 0.75, z + 0.75]);
    tanks['t' + i] = { g: t, body };
  });
  // 냉각수 밸브 (바퀴형 손잡이 + 배관)
  const pipeM = M(0x1e88e5, { metalness: 0.6, roughness: 0.35 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, W - 2, 12), pipeM); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 3.1, -6.6); B.group.add(pipe);
  const valve = new THREE.Group(); valve.position.set(-6.8, 1.3, -6.65); B.group.add(valve);
  const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 12), pipeM); vp.position.y = 0.9; valve.add(vp);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), M(0xd32f2f, { metalness: 0.4 })); wheel.position.set(0, 0, 0.18); valve.add(wheel);
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), M(0xd32f2f)); sp.rotation.z = i * Math.PI / 4; sp.position.z = 0.18; valve.add(sp); }
  B.sign([{ t: '냉각수 밸브', size: 44, color: '#fff' }], 0.9, 0.28, -6.8, 1.85, -6.5, 0, { w: 360, h: 110, bg: '#1565c0' });
  // 벽 환풍기 (서쪽 벽) — 돌아가는 날개
  const fan = new THREE.Group(); fan.position.set(-8.75, 2.4, 2.6); fan.rotation.y = Math.PI / 2; B.group.add(fan);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 32), M(0x546e7a, { metalness: 0.6 })); fan.add(frame);
  const blades = new THREE.Group(); fan.add(blades);
  for (let i = 0; i < 5; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.02), M(0xb0bec5, { metalness: 0.5 })); bl.position.x = 0.27; const piv = new THREE.Group(); piv.rotation.z = i / 5 * Math.PI * 2; piv.add(bl); blades.add(piv); }
  const hubF = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), M(0x263238)); hubF.rotation.x = Math.PI / 2; fan.add(hubF);
  B.sign([{ t: '환풍기 스위치', size: 40, color: '#fff' }], 0.8, 0.26, -8.7, 1.4, 2.6, Math.PI / 2, { w: 360, h: 110, bg: '#37474f' });
  let fanOn = true;
  // 상자 더미 · 냉각유 드럼
  for (const [x, z, n] of [[-1.5, 2.2, 'Box_A'], [-1.0, 2.8, 'Box_B'], [-1.6, 2.9, 'Box_A'], [6.8, 3.2, 'Box_B'], [7.4, 2.6, 'Box_A'], [2.2, 4.6, 'Box_A'], [2.8, 4.9, 'Box_B']]) B.prop(n, x, z, { hgt: 0.6, ry: rnd(0, 1) });
  for (const [x, z] of [[1.6, -1.4], [2.2, -1.9]]) B.prop('barrel', x, z, { hgt: 0.9, tint: 0x8d6e63 });
  B.sign([{ t: '냉각유', size: 40, color: '#fff' }], 0.6, 0.2, 1.9, 1.15, -1.1, 0, { w: 300, h: 100, bg: '#6d4c41' });
  // 점검 책상: 점검서 + A-0 기록 단말
  B.prop('table_medium', 6.8, -1.4, { hgt: 0.76, collide: true });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), new THREE.MeshStandardMaterial({ map: textTexture([{ t: '정기 점검서', size: 40, color: '#263238' }, { t: '과열 위험 · 교체 필요', size: 26, color: '#c62828' }, { t: '→ 교체 보류 (비용)', size: 28, color: '#263238' }, { t: '— 9년 전과 같은 판단', size: 22, weight: 500, color: '#6d4c41' }], { w: 256, h: 340, bg: '#fafafa' }), roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(6.5, 0.775, -1.35); B.group.add(sheet);
  const scr = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#06131d'; g.fillRect(0, 0, w, h); g.fillStyle = '#4fc3f7'; g.font = '700 28px monospace'; g.fillText('A-0 \"DODAM\" LOG', 20, 44); g.fillStyle = '#b3e5fc'; g.font = '500 22px monospace'; ['명령: 없음', '요청: "올리비아 먼저. 약속해."', '행동: 아이를 안고 계단으로', '판정(넥서스): 오작동', '판정(로그): 약속 이행'].forEach((t, i) => g.fillText(t, 20, 96 + i * 42)); });
  const monBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.43, 0.04), M(0x212121)); monBack.position.set(7.1, 1.06, -1.75); B.group.add(monBack);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.06), M(0x212121)); stand.position.set(7.1, 0.82, -1.75); B.group.add(stand);
  const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); mon.position.set(7.1, 1.06, -1.725); B.group.add(mon);
  B.updaters.push(dt => { if (fanOn) blades.rotation.z += dt * 12; });
  Object.assign(B.points, { spawn: V(0, 0, 5.8), center: V(0, 0, 0), desk: V(6.8, 0, -0.2), deskLook: V(6.8, 0.9, -1.5), guard: V(-3.2, 0, -2.4), door: V(0, 0, 6.2) });
  return B.finish({ music: 'fire_r7', ambience: 'labhum', bounds: [-8.6, 8.6, -6.6, 6.6], ceiling: 4.1, background: new THREE.Color(0x120c0a), portraitBg: new THREE.Color(0x2a1a14), envIntensity: 0.45, exposure: 0.9,
    tanks, overhead, fan: { set: on => { fanOn = on; } }, hazards: {
      box: V(-1.3, 0, 2.6), boxNext: V(2.5, 0, 4.7), oil: V(1.9, 0, -1.6), tankA: V(-3, 0, -4.2), tankB: V(4.5, 0, 1.2), fan: V(-8.0, 0, 2.6), boxFar: V(7.1, 0, 2.9) } });
}
