// 토니 7장 새 장소
//  ① 넥서스 본사 로비 — 반짝이는 돌바닥, 로고 벽과 리셋 카운트다운 전광판, 안내 데스크(안내 로봇), 보안 게이트, 승강기, 유리벽 너머 타워 지역
//  ② 본사 지하 3층 B-7 리셋 서버실 — 둥근 방, 벽을 따라 선 서버 랙, 가운데 리셋 코어(원기둥), 바닥의 동심원 빛줄
import { THREE } from './engine.js';
import { loadProps, loadPack } from './props.js';
import { Builder, M, canvasTex } from './maps.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Noto Sans KR",sans-serif';

function screenCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return { c, g, tex };
}

/* ================= ① 넥서스 본사 로비 ================= */
export async function buildNexusLobby() {
  await Promise.all([loadProps(), loadPack('furn'), loadPack('school')]);
  const B = new Builder();
  B.light(0xe6f0ff, 0x30363e, 0.8, 0xffffff, 0.9, V(-8, 12, 6), V(0, 0, 0), 14);
  const W = 22, D = 17, H = 6.2;
  // 바닥: 짙은 돌(결 무늬) + 큰 줄눈, 살짝 반사
  const floor = M(0xffffff, { map: canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#2c3036'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(200,210,220,${0.04 + Math.random() * 0.06})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - 0.3) * 120; y += (Math.random() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; for (let x = 0; x <= w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
  }, [3, 2.4]), roughness: 0.18, metalness: 0.35 });
  B.plane(W, D, floor, 0, 0, 0, 0, -Math.PI / 2);
  // 가운데 길: 밝은 띠
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, D - 2), new THREE.MeshStandardMaterial({ color: 0x9fb4c8, roughness: 0.3, metalness: 0.4 })); runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.005, 1); B.group.add(runner);
  const wallM = M(0xe8ecef, { roughness: 0.55 }), darkM = M(0x1d232a, { roughness: 0.4, metalness: 0.4 }), steel = M(0xb0bec5, { metalness: 0.8, roughness: 0.25 });
  B.batchStart();
  B.box(W, H, 0.3, darkM, 0, 0, -D / 2, { collide: true });
  B.box(0.3, H, D, wallM, W / 2, 0, 0, { collide: true });
  B.box(W, 0.3, D, M(0xf4f6f8), 0, H, 0, { cast: false });
  // 앞쪽 유리 출입구 양옆 벽
  B.box(8, H, 0.3, wallM, -7, 0, D / 2, { collide: true }); B.box(8, H, 0.3, wallM, 7, 0, D / 2, { collide: true }); B.box(6, 1.6, 0.3, wallM, 0, H - 1.6, D / 2);
  B.batchEnd();
  // 왼쪽: 통유리 벽 + 기둥, 밖에는 타워 지역
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2 });
  B.box(0.06, H, D, glass, -W / 2, 0, 0); B.colliders.push([-W / 2 - 0.2, -W / 2 + 0.15, -D / 2, D / 2]);
  for (const z of [-6, -2, 2, 6]) B.box(0.4, H, 0.4, steel, -W / 2 + 0.2, 0, z, { collide: true });
  const sky = new THREE.MeshBasicMaterial({ map: canvasTex(1536, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fb8d8'); gr.addColorStop(0.7, '#dfe9ee'); gr.addColorStop(1, '#c6ced3'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const bw = 50 + Math.random() * 90, bh = 160 + Math.random() * 420, x = i * 60 + Math.random() * 30; g.fillStyle = ['#6f8496', '#8a9fb0', '#54677a', '#a3b4c2'][i % 4]; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.25)'; for (let y = h - bh + 12; y < h - 10; y += 18) for (let xx = x + 6; xx < x + bw - 6; xx += 12) if (Math.random() < 0.55) g.fillRect(xx, y, 6, 8); }
  }) });
  B.plane(D * 2.2, 13, sky, -W / 2 - 7, 5, 0, Math.PI / 2);
  const sunL = new THREE.SpotLight(0xfff4dc, 18, 26, 0.8, 0.6, 1.3); sunL.position.set(-W / 2 - 1, 5.5, 2); sunL.target.position.set(-2, 0, 0); B.group.add(sunL, sunL.target);
  // 정면 출입 유리문
  B.box(6, H - 1.6, 0.06, glass, 0, 0, D / 2); B.colliders.push([-3, 3, D / 2 - 0.15, D / 2 + 0.2]);
  // 천장 조명 줄
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2f8ff, emissiveIntensity: 1.2 });
  for (const x of [-6, 0, 6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, D - 3), lampM); l.position.set(x, H - 0.05, 0); B.group.add(l); }
  for (const [x, z] of [[-5, -3], [5, -3], [0, 4]]) { const p = new THREE.PointLight(0xeef6ff, 14, 16, 1.6); p.position.set(x, H - 1, z); B.group.add(p); }
  // 뒷벽: NEXUS 로고(빛나는 글씨) + 리셋 카운트다운 전광판
  B.sign([{ t: 'NEXUS', size: 150, color: '#7fd6ff', weight: 900 }], 6.4, 1.5, -4.6, 4.6, -D / 2 + 0.17, 0, { w: 1024, h: 240, bg: '#1d232a' });
  B.sign([{ t: '사람을 위한 기술, 모두의 내일', size: 44, color: '#cfd8dc', weight: 500 }], 6.4, 0.5, -4.6, 3.7, -D / 2 + 0.17, 0, { w: 1024, h: 80, bg: '#1d232a' });
  const S = screenCanvas(1024, 576);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.5), new THREE.MeshBasicMaterial({ map: S.tex, toneMapped: false })); scr.position.set(5.2, 3.8, -D / 2 + 0.2); B.group.add(scr);
  B.box(6.5, 3.8, 0.12, M(0x0e1216, { metalness: 0.6 }), 5.2, 1.9, -D / 2 + 0.12);
  const drawScreen = (lines, { bg = '#160a0a', accent = '#ff5252' } = {}) => {
    const g = S.g, w = 1024, h = 576; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    g.textAlign = 'center'; lines.forEach((l, i) => { g.fillStyle = l.c || '#fff'; g.font = `${l.w || 800} ${l.s || 54}px ${FONT}`; g.fillText(l.t, w / 2, 160 + i * 120); });
    g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); S.tex.needsUpdate = true;
  };
  drawScreen([{ t: '원격 리셋 집행까지', s: 50, c: '#ffcc80' }, { t: '02:31:00', s: 130, c: '#ff8a80' }, { t: '넥서스 · 시민 안전을 위한 조치', s: 34, c: '#cfd8dc' }]);
  // 안내 데스크 (둥근 앞판) + 뒤에 선 안내 로봇 자리
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.05, 40, 1, false, -Math.PI * 0.32, Math.PI * 0.64), M(0xf5f7f9, { roughness: 0.3 }));
  desk.position.set(0, 0.525, -2.4); desk.castShadow = true; B.group.add(desk);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.06, 40, 1, false, -Math.PI * 0.34, Math.PI * 0.68), M(0x37474f, { metalness: 0.5 })); top.position.set(0, 1.08, -2.4); B.group.add(top);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 0.05, 40, 1, true, -Math.PI * 0.32, Math.PI * 0.64), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, side: THREE.DoubleSide })); band.position.set(0, 0.3, -2.4); B.group.add(band);
  B.colliders.push([-1.6, 1.6, -4.9, -0.1]);
  B.prop('computerScreen', -0.6, -4.3, { hgt: 0.4, y: 1.1, ry: Math.PI });
  // 보안 게이트 (가운데 통로를 두고 양쪽 차단대 + 스캐너 기둥)
  const gateM = M(0xeceff1, { metalness: 0.3, roughness: 0.3 }), red = new THREE.MeshBasicMaterial({ color: 0xff5252 }), cyan = new THREE.MeshBasicMaterial({ color: 0x4fc3f7 });
  for (const x of [-5.4, -3.6, 3.6, 5.4]) {
    B.box(0.35, 1.0, 1.3, gateM, x, 0, 2.2, { collide: true });
    const lt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 1.2), x > 0 ? red : cyan); lt.position.set(x, 1.0, 2.2); B.group.add(lt);
  }
  for (const x of [-1.5, 1.5]) { B.box(0.3, 2.4, 0.3, steel, x, 0, 2.2, { collide: true }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.2), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })); sc.position.set(0, 1.1, 2.2); if (x < 0) { B.group.add(sc); B.updaters.push((dt, t) => sc.material.opacity = 0.07 + Math.sin(t * 5) * 0.04); } }
  B.box(3.3, 0.25, 0.4, steel, 0, 2.4, 2.2);
  for (const [x0, x1] of [[-8.2, -5.6], [5.6, 8.2]]) B.box(x1 - x0, 1.0, 0.08, glass, (x0 + x1) / 2, 0, 2.2, { collide: true });
  // 오른쪽 벽: 승강기 세 대 + 화물 통로 문 + 층 안내
  for (const [i, z] of [-5, -1.8, 1.4].entries()) {
    B.box(0.12, 3.0, 1.8, M(0x263238), W / 2 - 0.2, 0, z);
    for (const s of [-1, 1]) B.box(0.06, 2.8, 0.86, steel, W / 2 - 0.28, 0, z + s * 0.44);
    B.sign([{ t: ['1', '2', 'B'][i], size: 120, color: '#7fd6ff' }], 0.4, 0.3, W / 2 - 0.25, 3.3, z, -Math.PI / 2, { w: 256, h: 192, bg: '#0e1216' });
  }
  B.sign([{ t: '층별 안내', size: 50, color: '#7fd6ff' }, { t: 'B-4  기록 보관소', size: 40, weight: 500 }, { t: 'B-7  리셋 서버실', size: 40, weight: 500, color: '#ff8a80' }, { t: '관계자 외 출입 금지', size: 34, weight: 500, color: '#ffcc80' }], 1.4, 1.5, W / 2 - 0.2, 2.0, 4.0, -Math.PI / 2, { w: 512, h: 560, bg: '#0e1216' });
  B.box(0.1, 2.6, 1.6, M(0x546e7a, { metalness: 0.5 }), W / 2 - 0.2, 0, 6.2);
  B.sign([{ t: '화물 통로', size: 56, color: '#ffca28' }, { t: '협력 업체 출입', size: 34, weight: 500 }], 1.2, 0.5, W / 2 - 0.26, 2.85, 6.2, -Math.PI / 2, { w: 512, h: 210, bg: '#263238' });
  // 왼쪽 앞: 대기 소파 + 화분
  B.prop('couch', -7.4, 5.0, { hgt: 0.85, ry: Math.PI / 2, collide: true });
  B.prop('couch', -5.0, 7.0, { hgt: 0.85, ry: Math.PI, collide: true });
  B.prop('table_low', -5.6, 5.2, { hgt: 0.42, collide: true });
  for (const [x, z] of [[-9.6, 7.6], [-9.6, -7.4], [9.4, -7.4], [3.4, 7.4], [-3.4, 7.4]]) B.prop('pottedPlant', x, z, { hgt: 1.5, collide: true });
  // 제품 전시대: 「케어봇 시리즈」 + 빈 받침대 「A 시리즈 · 단종」
  const ped = M(0xf5f5f5, { roughness: 0.2 });
  B.cyl(0.7, 0.75, 0.5, ped, -6.8, 0, -4.4, 32, { collide: true });
  const bot = new THREE.Group(); const bm = M(0xeef2f5, { metalness: 0.3, roughness: 0.3 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 4, 12), bm); torso.position.y = 1.35; bot.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), bm); head.position.y = 1.9; bot.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), cyan); visor.position.set(0, 1.92, 0.15); bot.add(visor);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 3, 8), bm); leg.position.set(s * 0.11, 0.85, 0); bot.add(leg); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 3, 8), bm); arm.position.set(s * 0.32, 1.32, 0); bot.add(arm); }
  bot.position.set(-6.8, 0, -4.4); bot.rotation.y = 0.5; B.group.add(bot); bot.traverse(o => { if (o.isMesh) o.castShadow = true; });
  B.sign([{ t: '케어봇 시리즈', size: 48, color: '#263238' }, { t: '당신의 가족을 지키는 손', size: 30, weight: 500, color: '#546e7a' }], 1.3, 0.5, -6.8, 0.25, -3.62, 0, { w: 512, h: 200, bg: '#f5f5f5' });
  B.cyl(0.55, 0.6, 0.5, ped, -8.6, 0, -1.6, 32, { collide: true });
  B.sign([{ t: 'A 시리즈', size: 48, color: '#263238' }, { t: '단종', size: 34, weight: 500, color: '#c62828' }], 1.0, 0.42, -8.6, 0.25, -1.02, 0, { w: 512, h: 210, bg: '#f5f5f5' });
  // 「새 로봇 이름 공모」 게시판 (c7q1)
  B.box(2.0, 1.4, 0.08, M(0x37474f), -9.0, 0.8, 1.0, { ry: Math.PI / 2 });
  B.sign([{ t: '새 로봇 이름 공모', size: 52, color: '#4fc3f7' }, { t: '도담 · 가온 · 해솔 · 안전', size: 36, weight: 500 }, { t: '미래 · 케어봇 · 스마트', size: 36, weight: 500 }, { t: '여러분의 한 표를!', size: 30, weight: 500, color: '#ffcc80' }], 1.9, 1.3, -8.94, 1.5, 1.0, Math.PI / 2, { w: 768, h: 520, bg: '#102027' });
  B.box(0.06, 0.9, 0.06, steel, -9.0, 0, 1.0);
  B.colliders.push([-9.2, -8.8, 0, 2]);
  // 외래어 안내판 (c7q2): 게이트 앞 세움 간판
  B.box(1.1, 1.6, 0.06, M(0x263238), -3.0, 0.1, 4.0, { ry: 0.25 });
  B.sign([{ t: '안내', size: 52, color: '#4fc3f7' }, { t: '시큐리티 체크 후', size: 34, weight: 500 }, { t: '엘리베이터를 이용하세요', size: 34, weight: 500 }, { t: '메인 서버 룸 —', size: 30, weight: 500, color: '#ff8a80' }, { t: '오소라이즈드 스태프 온리', size: 30, weight: 500, color: '#ff8a80' }], 1.0, 1.45, -2.99, 0.95, 4.04, 0.25, { w: 512, h: 740, bg: '#102027' });
  B.colliders.push([-3.6, -2.4, 3.8, 4.2]);
  Object.assign(B.points, {
    spawn: V(0, 0, 7.2), reception: V(0, 0, 0.4), receptionist: V(0, 0, -3.6), notice: V(-2.8, 0, 5.0), noticeLook: V(-3.0, 1.0, 4.0),
    board: V(-7.6, 0, 1.0), boardLook: V(-9.0, 1.5, 1.0), guard: V(2.6, 0, 3.2), park: V(7.6, 0, 6.4), cargo: V(9.6, 0, 6.2),
    elevator: V(9.2, 0, -1.8), display: V(-7.4, 0, -2.6), screen: V(5.2, 0, -5.4), lounge: V(-5.6, 0, 6.4),
  });
  return B.finish({ ambience: 'hall', music: 'lobby_t7', bounds: [-W / 2 + 0.4, W / 2 - 0.4, -D / 2 + 0.4, D / 2 - 0.3], ceiling: H, background: new THREE.Color(0xdde6ee), portraitBg: new THREE.Color(0x3a4652), envIntensity: 0.7, exposure: 1.0, drawScreen });
}

/* ================= ② 본사 지하 3층 B-7 리셋 서버실 ================= */
export const SERVER = { R: 9.2, rackR: 8.1, core: 1.3, racks: 12 };
export async function buildServerRoom() {
  await loadProps();
  const B = new Builder();
  B.light(0x7fa6d8, 0x0a0d12, 0.55, 0xbfd6ff, 0.35, V(3, 14, 5), V(0, 0, 0), 12);
  const { R, rackR, core, racks } = SERVER, H = 5.2;
  // 바닥: 짙은 판 + 동심원·방사 빛줄
  const floor = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#13181f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
    const cx = w / 2, cy = h / 2, k = w / (2 * R);
    g.strokeStyle = 'rgba(79,195,247,.55)'; g.lineWidth = 3; for (const r of [2.2, 4.4, 6.6]) { g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(79,195,247,.22)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 1.5 * k, cy + Math.sin(a) * 1.5 * k); g.lineTo(cx + Math.cos(a) * 7.4 * k, cy + Math.sin(a) * 7.4 * k); g.stroke(); }
  }), roughness: 0.35, metalness: 0.5 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 64), floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; B.group.add(fl);
  // 둥근 벽 (안쪽 면) + 천장
  const wallTex = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#1e252d'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = '#252d36'; g.fillRect(x + 4, 8, 56, h - 16); g.fillStyle = 'rgba(79,195,247,.25)'; g.fillRect(x + 8, h - 40, 48, 3); } });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(4, 1);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.4, R + 0.4, H, 64, 1, true), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: 0.7, metalness: 0.3 })); wall.position.y = H / 2; B.group.add(wall);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 48), M(0x0d1116)); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; B.group.add(ceil);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; B.colliders.push([Math.cos(a) * (R + 0.2) - 0.8, Math.cos(a) * (R + 0.2) + 0.8, Math.sin(a) * (R + 0.2) - 0.8, Math.sin(a) * (R + 0.2) + 0.8]); }
  // 천장 링 조명
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const p = new THREE.PointLight(0x6fc8ff, 9, 12, 1.6); p.position.set(Math.cos(a) * 5, H - 0.8, Math.sin(a) * 5); B.group.add(p); }
  // 서버 랙: 문 쪽(+z, 남쪽)은 비워 둠
  const rackM = M(0x1b2128, { metalness: 0.6, roughness: 0.35 });
  const ledTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h); for (let y = 16; y < h - 10; y += 22) { g.fillStyle = '#20262e'; g.fillRect(14, y, w - 28, 16); for (let x = 26; x < w - 30; x += 16) { g.fillStyle = Math.random() < 0.5 ? '#4fc3f7' : Math.random() < 0.6 ? '#69f0ae' : '#263238'; g.fillRect(x, y + 6, 6, 4); } } });
  const ledM = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
  const rackPos = [];
  for (let i = 0; i < racks; i++) {
    const a = Math.PI / 2 + (i + 1) / (racks + 1) * Math.PI * 2; // 남쪽(+z) 문 자리를 건너뜀
    const x = Math.cos(a) * rackR, z = Math.sin(a) * rackR;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); B.group.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 0.9), rackM); body.position.y = 1.2; body.castShadow = true; g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 2.2), ledM); face.position.set(0, 1.2, 0.451); g.add(face);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x4fc3f7 })); lamp.position.set(0, 2.45, 0.42); g.add(lamp);
    B.colliders.push([x - 0.6, x + 0.6, z - 0.6, z + 0.6]);
    rackPos.push({ x, z, a, g, lamp });
  }
  // 가운데 리셋 코어
  const coreM = M(0x263238, { metalness: 0.8, roughness: 0.25 });
  B.cyl(core, core + 0.15, 0.4, coreM, 0, 0, 0, 40);
  const glassC = new THREE.Mesh(new THREE.CylinderGeometry(core * 0.8, core * 0.8, 3.6, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xff5252, emissive: 0xff1744, emissiveIntensity: 0.6, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); glassC.position.y = 2.2; B.group.add(glassC);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.6, 16), new THREE.MeshBasicMaterial({ color: 0xffcdd2 })); inner.position.y = 2.2; B.group.add(inner);
  const rings = [0.9, 2.0, 3.1].map(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(core * 0.86, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff8a80 })); r.rotation.x = Math.PI / 2; r.position.y = y; B.group.add(r); return r; });
  B.cyl(core * 0.9, core, 0.5, coreM, 0, 4.0, 0, 40);
  const coreLight = new THREE.PointLight(0xff3d00, 14, 12, 1.5); coreLight.position.set(0, 2.2, 0); B.group.add(coreLight);
  B.colliders.push([-core, core, -core, core]);
  let coreOn = 1;
  B.updaters.push((dt, t) => { rings.forEach((r, i) => { r.position.y = 0.9 + ((t * 0.6 + i / 3) % 1) * 2.8; }); glassC.material.emissiveIntensity = (0.4 + Math.sin(t * 3) * 0.2) * coreOn; coreLight.intensity = (11 + Math.sin(t * 3) * 3) * coreOn + 2; });
  // 코어 앞 단말 (화물 송장 데이터)
  B.box(0.9, 1.0, 0.5, M(0x111418, { metalness: 0.5 }), 0, 0, 3.0, { collide: true });
  const term = B.plane(0.8, 0.5, new THREE.MeshBasicMaterial({ color: 0x5fe3c0, toneMapped: false }), 0, 1.25, 3.26, 0, -0.5);
  B.sign([{ t: 'B-7 · 리셋 서버실', size: 56, color: '#ff8a80' }, { t: '허가받은 직원만', size: 34, weight: 500 }], 2.6, 0.8, 0, 3.6, R + 0.25, Math.PI, { w: 768, h: 240, bg: '#1a0d0d' });
  // 남쪽 문
  B.box(2.4, 3.0, 0.2, M(0x37474f, { metalness: 0.6 }), 0, 0, R + 0.35);
  // 바닥 안개
  const mist = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.05, depthWrite: false })); mist.rotation.x = -Math.PI / 2; mist.position.y = 0.25; B.group.add(mist);
  Object.assign(B.points, { spawn: V(0, 0, 8.2), door: V(0, 0, 8.6), terminal: V(0, 0, 4.0), termLook: V(0, 1.2, 3.0), core: V(0, 0, 0), cool: V(-5.2, 0, 5.4), printer: V(5.2, 0, 5.4) });
  // 냉각 정비 로봇 자리·송장 출력기 표시
  B.box(0.8, 1.1, 0.6, M(0xcfd8dc), 6.2, 0, 6.0, { collide: true, ry: -0.7 });
  B.sign([{ t: '송장 출력', size: 40, color: '#263238' }], 0.7, 0.24, 6.0, 1.25, 5.75, -0.7, { w: 384, h: 130, bg: '#eceff1', fg: '#263238' });
  return B.finish({ ambience: 'hall', music: 'server_t7', bounds: [-R, R, -R, R], ceiling: H, background: new THREE.Color(0x0a0d12), portraitBg: new THREE.Color(0x1a222c), envIntensity: 0.35, exposure: 1.05, racks: rackPos, setCore: v => { coreOn = v; } });
}
