// 토니 2장 새 장소: 뉴하람 일자리 센터 (주말 특별 상담일, 폭염 아침)
// 사진 재질(ambientCG CC0: 콘크리트·회벽·나무) + Kenney 가구(CC0: 책상·모니터·소파·책장·화분·커피 머신·TV)
// 상담 창구는 낮은 책상(0.76 m)이라 뒤에 선 상담 로봇이 잘 보임 · 오른쪽 벽 큰 창으로 아침 햇빛
import { THREE } from './engine.js';
import { loadProps, loadPack } from './props.js';
import { Builder, M, canvasTex } from './maps.js';
import { loadPhotos, photoTex, fillBooks } from './maps_r1.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function paper(lines, { w = 512, h = 384, bg = '#fdfbf4', fg = '#222', accent = '#1f6fb2', title, big } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (title) { g.fillStyle = accent; g.fillRect(0, 0, w, Math.round(h * 0.18)); g.fillStyle = '#fff'; g.font = `800 ${Math.round(h * 0.1)}px "Noto Sans KR",sans-serif`; g.fillText(title, 18, Math.round(h * 0.13)); }
    if (big) { g.fillStyle = accent; g.font = `900 ${Math.round(h * 0.16)}px "Noto Sans KR",sans-serif`; g.fillText(big, 18, Math.round(h * 0.42)); }
    g.fillStyle = fg; g.font = `600 ${Math.round(h * 0.065)}px "Noto Sans KR",sans-serif`;
    lines.forEach((t, i) => g.fillText(t, 18, Math.round(h * (big ? 0.6 : 0.3)) + i * Math.round(h * 0.1)));
    g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  });
}

export async function buildJobCenter() {
  const [LP] = await Promise.all([loadPhotos(['concrete', 'plaster', 'wood_floor', 'paving']), loadProps(), loadPack('school'), loadPack('furn')]);
  const B = new Builder();
  B.light(0xffffff, 0x8f8a80, 0.8, 0xfff1d6, 1.15, V(9, 7, 3), V(0, 0, 0), 9);
  const W = 15, D = 11, H = 3.4;
  // 바닥: 광택 있는 큰 타일(사진 콘크리트 + 줄눈)
  const floor = new THREE.MeshStandardMaterial({ map: photoTex(LP.concrete, 1024, 1024, { repeat: [3, 2.2], tint: '#d9dcd8', light: 0.12, over: (g, w, h) => { g.strokeStyle = 'rgba(60,60,60,.22)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } } }), roughness: 0.38, metalness: 0.05 });
  B.plane(W, D, floor, 0, 0, 0, 0, -Math.PI / 2);
  // 대기 구역 러그
  B.prop('rugRectangle', -1.0, 1.3, { hgt: 0.02, s: 3.2 });
  // 벽: 회벽 사진 + 아래 나무 징두리판 + 걸레받이
  const wallM = M(0xffffff, { map: photoTex(LP.plaster, 1024, 512, { repeat: [3, 1], tint: '#ece6da' }), roughness: 0.95 });
  const woodM = M(0xffffff, { map: photoTex(LP.wood_floor, 512, 256, { repeat: [4, 1], tint: '#b8875a' }), roughness: 0.7 });
  B.batchStart();
  B.box(W, H, 0.2, wallM, 0, 0, -D / 2, { collide: true });
  B.box(0.2, H, D, wallM, -W / 2, 0, 0, { collide: true });
  B.box(4.6, H, 0.2, wallM, -5.2, 0, D / 2, { collide: true }); B.box(4.6, H, 0.2, wallM, 5.2, 0, D / 2, { collide: true }); B.box(5.8, 0.6, 0.2, wallM, 0, H - 0.6, D / 2);
  // 오른쪽 벽은 큰 창 (아래 벽 + 위 벽 + 기둥)
  B.box(0.2, 0.9, D, wallM, W / 2, 0, 0, { collide: true }); B.box(0.2, 0.6, D, wallM, W / 2, H - 0.6, 0);
  for (const z of [-5.4, -1.8, 1.8, 5.4]) B.box(0.22, H, 0.3, wallM, W / 2, 0, z);
  B.batchEnd();
  for (const [x, z, w, d] of [[0, -D / 2 + 0.11, W, 0.02], [-W / 2 + 0.11, 0, 0.02, D]]) B.box(w || 0.02, 0.9, d || 0.02, woodM, x, 0, z, { cast: false });
  B.box(W, 0.1, 0.04, M(0x5d4037), 0, 0.9, -D / 2 + 0.13, { cast: false }); B.box(0.04, 0.1, D, M(0x5d4037), -W / 2 + 0.13, 0.9, 0, { cast: false });
  // 창: 유리 + 블라인드 + 밖의 밝은 하늘·건물
  const glass = new THREE.MeshStandardMaterial({ color: 0xd8eef7, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1 });
  B.box(0.04, H - 1.5, D, glass, W / 2 - 0.02, 0.9, 0);
  for (const z of [-3.6, 0, 3.6]) for (let k = 0; k < 9; k++) B.box(0.03, 0.03, 3.2, M(0xf5f1e8), W / 2 - 0.12, 2.75 - k * 0.07, z, { cast: false });
  const outTex = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd3f0'); gr.addColorStop(1, '#fff2d6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const bw = 50 + Math.random() * 70, bh = 120 + Math.random() * 300, x = i * 76; g.fillStyle = `hsl(210,12%,${62 + Math.random() * 15}%)`; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = h - bh + 10; y < h - 8; y += 18) for (let xx = x + 6; xx < x + bw - 6; xx += 14) g.fillRect(xx, y, 8, 10); } });
  B.plane(D * 1.6, 5.5, new THREE.MeshBasicMaterial({ map: outTex }), W / 2 + 3, 2.4, 0, -Math.PI / 2);
  const sunL = new THREE.SpotLight(0xfff0cc, 14, 16, 0.9, 0.6, 1.4); sunL.position.set(W / 2 + 1.5, 3.2, 0); sunL.target.position.set(1, 0, 0); B.group.add(sunL, sunL.target);
  // 천장 텍스 + 매입 조명
  B.box(W, 0.08, D, M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c9c4'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); } }, [2, 1.5]) }), 0, H, 0, { cast: false });
  for (let x = -5.4; x <= 5.4; x += 3.6) for (const z of [-3, 0.6, 3.6]) B.box(1.2, 0.03, 0.6, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffaf0, emissiveIntensity: 1.1 }), x, H - 0.04, z, { cast: false });
  // 출입문 (유리 자동문)
  B.box(5.8, 2.8, 0.05, glass, 0, 0, D / 2);
  B.box(0.06, 2.8, 0.08, M(0x90a4ae, { metalness: 0.7 }), 0, 0, D / 2);
  // 상담 창구 3개: 낮은 책상 + 모니터 + 손님 의자 + 낮은 칸막이 + 번호 전광판
  const NUM = [109, 112, 121];
  for (const [i, x] of [-4.2, 0, 4.2].entries()) {
    B.prop('desk', x, -3.55, { hgt: 0.76, s: 1.5, collide: true });
    B.prop('computerScreen', x - 0.45, -3.7, { hgt: 0.45, y: 0.76, ry: Math.PI });
    B.prop('computerKeyboard', x - 0.45, -3.3, { hgt: 0.03, y: 0.76, ry: Math.PI });
    B.prop('lampSquareTable', x + 0.75, -3.75, { hgt: 0.45, y: 0.76 });
    B.prop('chairDesk', x + 0.75, -2.35, { hgt: 0.95, ry: 0.5 });
    B.box(0.05, 0.55, 1.2, new THREE.MeshStandardMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.35, roughness: 0.05 }), x + 1.85, 0.76, -3.5);
    B.box(0.05, 1.4, 1.4, M(0x6d8a96), x + 1.95, 0, -4.4);
    B.sign([{ t: `${i + 1}번 창구`, size: 40 }, { t: String(NUM[i]), size: 70 }], 0.95, 0.5, x, 2.45, -D / 2 + 0.13, 0, { w: 360, h: 190, bg: '#0d1117', accent: '#ff5252' });
    B.sign([{ t: ['취업 상담', '직업 전환 교육', '실업 급여'][i], size: 44 }], 1.2, 0.28, x, 1.75, -D / 2 + 0.13, 0, { w: 420, h: 100, bg: '#1565c0', accent: '#ffffff' });
  }
  // 대기 구역: 소파·안락의자·낮은 탁자(잡지)
  B.prop('couch', -3.2, 0.2, { hgt: 0.85, ry: Math.PI, collide: true });
  B.prop('couch', 0.4, 0.2, { hgt: 0.85, ry: Math.PI, collide: true });
  B.prop('armchair', -5.4, 1.6, { hgt: 0.85, ry: Math.PI / 2, collide: true });
  B.prop('table_low', -1.4, 1.6, { hgt: 0.42, collide: true }); B.prop('book_set', -1.4, 1.6, { hgt: 0.12, y: 0.42 });
  B.prop('couch', -1.5, 3.0, { hgt: 0.85, collide: true });
  // 번호표 기계 (둥근 모서리 + 화면 + 종이 나오는 입구)
  { const g = new THREE.Group(); g.position.set(-5.9, 0, 4.4);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.42), M(0x2e7d32, { roughness: 0.35, metalness: 0.2 })); body.position.y = 0.65; g.add(body);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), new THREE.MeshStandardMaterial({ map: paper(['원하는 업무를', '누르세요'], { w: 256, h: 180, bg: '#0b2716', fg: '#c8e6c9', accent: '#66bb6a', title: '번호표' }), emissive: 0xffffff, emissiveIntensity: 0.4, emissiveMap: null })); sc.position.set(0, 1.05, 0.212); g.add(sc);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), M(0x111111)); slot.position.set(0, 0.72, 0.22); g.add(slot);
    const tk = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.1), M(0xffffff)); tk.position.set(0, 0.66, 0.24); tk.rotation.x = -0.4; g.add(tk);
    B.group.add(g); B.colliders.push([-6.2, -5.6, 4.15, 4.65]); }
  // 왼쪽 벽: 구인 게시판 (코르크 + 압정 + 공고문)
  B.box(0.05, 1.6, 3.6, M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#b58a5a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '80,50,20' : '230,200,150'},.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }) }), -W / 2 + 0.14, 0.95, -1.0);
  B.box(0.06, 1.7, 0.06, M(0x5d4037), -W / 2 + 0.16, 0.9, 0.85); B.box(0.06, 1.7, 0.06, M(0x5d4037), -W / 2 + 0.16, 0.9, -2.85);
  const ads = [['정비공 모집', '로봇 정비 자격증 필수', '#c62828'], ['배달원 모집', '로봇 배달 보조 · 야간', '#c62828'], ['청소원 모집', '— 마감 —', '#9e9e9e'], ['수리 기사', '경력 10년↑ · 1명', '#c62828'], ['데이터 라벨러', '컴퓨터 교육 수료자', '#6a1b9a'], ['넥서스 하청', '야간 분류 보조', '#0d47a1']];
  ads.forEach(([t, s2, c], i) => { const r = (i * 37 % 9 - 4) * 0.02; const pl = B.plane(0.55, 0.42, M(0xffffff, { map: paper([s2], { w: 320, h: 240, title: t, accent: c }) }), -W / 2 + 0.18, 1.2 + (i % 2) * 0.55, -2.4 + Math.floor(i / 2) * 0.62 + (i % 2) * 0.25, Math.PI / 2); if (pl) pl.rotation.x = r;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), M(0xe53935)); pin.position.set(-W / 2 + 0.2, 1.38 + (i % 2) * 0.55, -2.4 + Math.floor(i / 2) * 0.62 + (i % 2) * 0.25); B.group.add(pin); });
  B.sign([{ t: '구인 게시판', size: 46 }], 1.4, 0.3, -W / 2 + 0.16, 1.92, -1.0, Math.PI / 2, { w: 420, h: 100, bg: '#3e2723', accent: '#ffcc80' });
  // 안내 책장(브로슈어)
  { const bc = B.prop('bookcaseOpen', -6.9, -4.4, { hgt: 1.7, ry: Math.PI / 2, collide: true }); if (bc) fillBooks(B.group, [bc]); }
  // 오른쪽 창가: TV 장식장 + 홍보 TV, 해외 일자리 박람회 입간판
  B.prop('cabinetTelevisionDoors', 6.6, -1.6, { hgt: 0.55, ry: -Math.PI / 2, collide: true });
  B.box(0.08, 0.66, 1.12, M(0x111111, { roughness: 0.3 }), 6.62, 0.62, -1.6); B.box(0.2, 0.05, 0.4, M(0x222222), 6.62, 0.55, -1.6);
  const tvTex = paper(['로봇 정비 · 데이터 · 돌봄', '4주 과정 · 교육비 지원'], { w: 640, h: 360, bg: '#0d2236', fg: '#e3f2fd', accent: '#29b6f6', title: '직업 전환 교육 안내' });
  { const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.55), new THREE.MeshStandardMaterial({ map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.7 })); scr.position.set(6.57, 0.95, -1.6); scr.rotation.y = -Math.PI / 2; B.group.add(scr); }
  { const g = new THREE.Group(); g.position.set(6.2, 0, 2.6); g.rotation.y = -Math.PI / 2 - 0.35;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 0.05), M(0x37474f)); leg.position.set(0, 0.75, -0.12); leg.rotation.x = 0.15; g.add(leg);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.03), M(0xffffff, { map: paper(['열대 · 건조 · 한대 · 고산', '기후별 일자리와', '생활 안내'], { w: 360, h: 500, title: '해외 일자리 박람회', accent: '#00897b', big: '세계로!' }) })); board.position.set(0, 1.05, 0.05); board.rotation.x = -0.12; g.add(board);
    B.group.add(g); B.colliders.push([5.8, 6.6, 2.2, 3.0]); }
  // 커피 머신·정수기·화분·스탠드
  B.prop('sideTable', 5.9, 4.6, { hgt: 0.75, collide: true }); B.prop('kitchenCoffeeMachine', 5.9, 4.6, { hgt: 0.4, y: 0.75 });
  B.box(0.34, 1.05, 0.34, M(0xeceff1), 4.9, 0, 4.7, { collide: true }); B.cyl(0.13, 0.13, 0.36, new THREE.MeshStandardMaterial({ color: 0x81d4fa, transparent: true, opacity: 0.7 }), 4.9, 1.05, 4.7, 14);
  for (const [x, z] of [[-6.8, 4.8], [6.8, -4.8], [-6.8, -2.9], [2.3, -4.8], [-2.3, -4.8], [6.8, 4.9]]) B.prop('pottedPlant', x, z, { hgt: 1.1 });
  B.prop('lampRoundFloor', -6.6, 3.2, { hgt: 1.6 });
  // 벽 시계 · 기관 간판
  { const c = canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 10; g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50 * Math.cos(-Math.PI / 2 + Math.PI * 2 * 8.5 / 12), 128 + 50 * Math.sin(-Math.PI / 2 + Math.PI * 2 * 8.5 / 12)); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 30); g.stroke(); });
    const cl = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshStandardMaterial({ map: c })); cl.position.set(-2.3, 2.75, -D / 2 + 0.12); B.group.add(cl); }
  B.sign([{ t: '뉴하람 일자리 센터', size: 48 }, { t: '주말 특별 상담일', size: 30, weight: 500 }], 2.8, 0.62, 2.2, 2.85, -D / 2 + 0.13, 0, { w: 760, h: 170, bg: '#0d47a1', accent: '#ffffff' });
  Object.assign(B.points, {
    spawn: V(0, 0, 4.4), ticket: V(-5.9, 0, 3.5), ticketLook: V(-5.9, 1.0, 4.4), counter: V(0, 0, -1.9), counselor: V(0, 0, -4.35),
    board: V(-6.2, 0, -1.0), boardLook: V(-7.4, 1.4, -1.0), tv: V(5.4, 0, -1.6), tvLook: V(6.48, 0.98, -1.6), fair: V(5.2, 0, 2.3), fairLook: V(6.2, 1.1, 2.6),
    door: V(0, 0, 5.0),
  });
  return B.finish({ music: 'day', bounds: [-7.2, 7.2, -5.2, 5.2], ceiling: H, background: new THREE.Color(0xdfe6ea), portraitBg: new THREE.Color(0xcfd8dc), envIntensity: 0.65, exposure: 1.0 });
}

// 토니 3장 갈림길 ②: 휴먼 퍼스트 지하 아지트 (옛 지하철 창고, 밤)
// 둥근 콘크리트 천장 · 버려진 승강장과 선로(터널 입구) · 팔레트 무대와 프로젝터 화면 · 접이식 의자에 앉은 회원들(같은 그림체 VRM 군중)
import { addSeatedVRMCrowd, foldingChairs } from './crowdvrm.js';
export async function buildHideout() {
  const [LP] = await Promise.all([loadPhotos(['concrete', 'brick', 'plaster']), loadProps(), loadPack('furn')]);
  const B = new Builder();
  B.light(0x6f7c8c, 0x1a1410, 0.45, 0xffcf8a, 0.35, V(-4, 7, 6), V(0, 0, 0), 14);
  const W = 22, D = 13, H = 5.2;
  const conc = M(0xffffff, { map: photoTex(LP.concrete, 1024, 1024, { repeat: [4, 3], tint: '#8a8f8c', over: (g, w, h) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,25,20,${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 60, 0, 7); g.fill(); } } }), roughness: 0.95 });
  B.plane(W, D, conc, 0, 0, 0, 0, -Math.PI / 2);
  const brick = M(0xffffff, { map: photoTex(LP.brick, 1024, 512, { repeat: [5, 1.3], tint: '#7a6a5e', over: (g, w, h) => { g.fillStyle = 'rgba(30,30,30,.25)'; g.fillRect(0, h * 0.7, w, h * 0.3); } }), roughness: 1 });
  B.batchStart();
  B.box(W, H, 0.3, brick, 0, 0, -D / 2, { collide: true }); B.box(0.3, H, D, brick, W / 2, 0, 0, { collide: true });
  B.box(W, H, 0.3, brick, 0, 0, D / 2, { collide: true });
  B.batchEnd();
  // 둥근 천장(반원통)
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, W, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ map: photoTex(LP.concrete, 1024, 512, { repeat: [3, 2], tint: '#6f7470' }), side: THREE.BackSide, roughness: 1 }));
  vault.rotation.z = Math.PI / 2; vault.position.set(0, H - D / 2 * 0.45, 0); vault.scale.set(0.45, 1, 1); B.group.add(vault);
  for (let x = -9; x <= 9; x += 4.5) { const rib = new THREE.Mesh(new THREE.TorusGeometry(D / 2 - 0.05, 0.12, 6, 24, Math.PI), M(0x5f625f)); rib.position.set(x, H - D / 2 * 0.45, 0); rib.rotation.y = Math.PI / 2; rib.scale.set(1, 0.45, 1); B.group.add(rib); }
  // 왼쪽: 버려진 승강장 가장자리와 선로, 어두운 터널 입구
  B.box(1.0, 0.9, D, M(0x55595c), -W / 2 + 2.6, -0.9 + 0.01, 0);
  B.box(0.25, 0.06, D, M(0xe0c341), -W / 2 + 3.05, 0, 0, { cast: false });
  const pit = M(0x1d1f20); B.box(2.6, 0.02, D, pit, -W / 2 + 1.3, -0.01, 0, { cast: false });
  for (const x of [-W / 2 + 0.7, -W / 2 + 1.9]) B.box(0.08, 0.12, D, M(0x8d8d8d, { metalness: 0.8, roughness: 0.35 }), x, 0, 0, { cast: false });
  for (let z = -D / 2 + 0.4; z < D / 2; z += 0.7) B.box(2.0, 0.06, 0.22, M(0x4e3b2a), -W / 2 + 1.3, 0, z, { cast: false });
  B.colliders.push([-W / 2, -W / 2 + 3.1, -D / 2, D / 2]);
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.2), new THREE.MeshBasicMaterial({ color: 0x050505 })); mouth.position.set(-W / 2 + 1.3, 1.6, -D / 2 + 0.17); B.group.add(mouth);
  B.sign([{ t: '하람역 ← 폐선', size: 44 }], 1.6, 0.36, -W / 2 + 1.3, 3.6, -D / 2 + 0.17, 0, { w: 480, h: 110, bg: '#12324a', accent: '#ffffff' });
  // 핸드카(선로 위 수동 수레)
  { const g = new THREE.Group(); g.position.set(-W / 2 + 1.3, 0.12, 3.6);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.0), M(0x6d4c2f)); deck.position.y = 0.35; g.add(deck);
    for (const x of [-0.6, 0.6]) for (const z of [-0.7, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), M(0x333333, { metalness: 0.7 })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.22, z); g.add(w); }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), M(0x8d6e63)); post.position.y = 0.8; g.add(post);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.08), M(0x9e9e9e, { metalness: 0.7 })); lever.position.y = 1.22; lever.rotation.z = 0.25; g.add(lever);
    B.group.add(g); B.points.handcar = V(-W / 2 + 1.3, 0, 3.6); }
  // 무대(팔레트) + 프로젝터 화면 + 현수막
  for (const [x, z] of [[7.6, -1.4], [7.6, 0], [7.6, 1.4], [8.8, -1.4], [8.8, 0], [8.8, 1.4]]) B.prop('Pallet_Large', x, z, { hgt: 0.18, ry: Math.PI / 2 });
  B.colliders.push([7.0, 9.6, -2.1, 2.1]);
  const scrTex = canvasTex(640, 400, (g, w, h) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b71c1c'; g.fillRect(0, 0, w, 80); g.fillStyle = '#fff'; g.font = '900 46px "Noto Sans KR",sans-serif'; g.fillText('휴먼 퍼스트', 24, 58); g.fillStyle = '#222'; g.font = '800 40px "Noto Sans KR",sans-serif'; g.fillText('사람의 일은 사람에게', 30, 170); g.font = '600 26px "Noto Sans KR",sans-serif'; g.fillStyle = '#444'; g.fillText('오늘의 안건: 넥서스 리셋 계획 · 9년 전 기록', 30, 240); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.55 })); scr.position.set(W / 2 - 0.2, 2.6, 0); scr.rotation.y = -Math.PI / 2; B.group.add(scr); B.screen = scr;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 4, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })); beam.rotation.z = Math.PI / 2; beam.position.set(5.8, 2.6, 0); B.group.add(beam);
  B.box(0.35, 0.25, 0.4, M(0x263238), 1.2, 1.0, 0); B.box(0.5, 1.0, 0.5, M(0x37474f), 1.2, 0, 0, { collide: true });
  for (const z of [-4.6, 4.6]) { const bn = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#b71c1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 64px "Noto Sans KR",sans-serif'; g.fillText(z < 0 ? '사람이 먼저다' : '일자리를 돌려 달라', 20, 106); }), side: THREE.DoubleSide })); bn.position.set(6.0, 3.4, z); bn.rotation.y = z < 0 ? 0 : Math.PI; B.group.add(bn); }
  // 접이식 의자 줄 + 앉은 회원들
  const seats = [], allSeats = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = 4.4 - r * 1.25, z = -3.2 + c * 1.25; allSeats.push([x, z]); if ((r * 6 + c) % 3 !== 1) seats.push([x, z]); }
  foldingChairs(B.group, allSeats, Math.PI / 2, { color: 0x6d6d6d, seatColor: 0x8d6e63 });
  B.colliders.push([0.2, 5.0, -3.8, 3.8]);
  await addSeatedVRMCrowd(B.group, seats, ['npc4', 'npc5', 'npc6'], { face: Math.PI / 2 });
  // 전단 탁자 · 다트판 · 간식 상자 · 신문 스크랩 벽 · 발전기 · 작업등
  B.prop('table_medium_long', -4.6, -4.8, { hgt: 0.78, collide: true });
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), M(0xffffff, { map: canvasTex(128, 180, (g, w, h) => { g.fillStyle = '#fff8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62828'; g.fillRect(0, 0, w, 34); g.fillStyle = '#b71c1c'; g.font = '900 20px "Noto Sans KR",sans-serif'; g.fillText(['로봇 OUT', '진실은?', '일자리!'][i % 3], 10, 90); }) })); f.rotation.x = -Math.PI / 2; f.rotation.z = (i - 4) * 0.2; f.position.set(-5.4 + (i % 5) * 0.4, 0.8, -4.9 + Math.floor(i / 5) * 0.32); B.group.add(f); }
  B.prop('crate_buns', -3.6, -4.7, { hgt: 0.3, y: 0.78 });
  // 낡은 농구 골대 (벽에 붙은 백보드 + 링 + 바닥의 공)
  { const bb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.05), M(0xeeeeee)); bb.position.set(-2.0, 2.55, -D / 2 + 0.2); B.group.add(bb);
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshBasicMaterial({ color: 0xd84315, wireframe: true })); sq.position.set(-2.0, 2.45, -D / 2 + 0.23); B.group.add(sq);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 24), M(0xff5722, { metalness: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(-2.0, 2.2, -D / 2 + 0.48); B.group.add(ring);
    for (const [x, z] of [[-1.6, -5.4], [-2.5, -5.0]]) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), M(0xe65100)); ball.position.set(x, 0.12, z); B.group.add(ball); } }
  B.box(2.4, 1.4, 0.04, M(0xffffff, { map: canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#5d4037'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.save(); g.translate(30 + (i % 4) * 120, 30 + Math.floor(i / 4) * 140); g.rotate((i - 3) * 0.05); g.fillStyle = '#efe7d5'; g.fillRect(0, 0, 100, 120); g.fillStyle = '#333'; g.font = '800 14px "Noto Sans KR",sans-serif'; g.fillText(['9년 전 화재', '해고 1,200명', '리셋?', '빅터 강 발언', '기록 봉인', '전력 차단', '로봇 폭주?'][i], 6, 20); g.fillStyle = '#999'; for (let k = 0; k < 6; k++) g.fillRect(6, 34 + k * 12, 88, 5); g.restore(); } }) }), 0, 0.6, D / 2 - 0.17);
  B.prop('generator', -6.8, 5.2, { hgt: 1.0, collide: true });
  for (const [x, z] of [[-8.0, -5.6], [-7.2, -5.6], [-8.0, 5.6]]) B.prop('Barrel_A', x, z, { hgt: 0.9, collide: true });
  for (const [x, z] of [[3.2, 5.7], [4.2, 5.7], [3.7, 5.7]]) B.prop('Box_B', x, z, { hgt: 0.7, collide: true });
  // 줄 전구 + 작업등
  for (let x = -7.5; x <= 8; x += 1.1) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd180 })); b.position.set(x, 3.6 + Math.sin(x * 0.9) * 0.15, -3.0); B.group.add(b); const b2 = b.clone(); b2.position.z = 3.0; B.group.add(b2); }
  for (const [x, z] of [[-3, -2.6], [3, 2.6], [7, 0]]) { const l = new THREE.PointLight(0xffc77a, 3.2, 11, 1.6); l.position.set(x, 3.4, z); B.group.add(l); }
  Object.assign(B.points, {
    spawn: V(-6.0, 0, 4.6), kang: V(6.6, 0, -2.6), stage: V(8.2, 0.18, 0), flyers: V(-4.6, 0, -3.8), flyersLook: V(-4.6, 0.8, -4.8), buns: V(-3.6, 0, -3.8),
    hoop: V(-2.0, 0, -4.4), hoopLook: V(-2.0, 2.2, -6.1), scrap: V(0, 0, 5.2), scrapLook: V(0, 1.2, 6.3), screenLook: V(W / 2 - 0.2, 2.6, 0), table: V(-4.6, 0, -4.8),
  });
  return B.finish({ ambience: 'crowd', music: 'memory', bounds: [-W / 2 + 3.2, W / 2 - 0.5, -D / 2 + 0.5, D / 2 - 0.5], ceiling: H, background: new THREE.Color(0x0c0d0e), portraitBg: new THREE.Color(0x2a2420), envIntensity: 0.3, exposure: 0.95 });
}

// 토니 5장: 옛 주거구역 주민 회관 (일요일 이른 아침 긴급 주민 회의)
// 나무 바닥·회벽, 앞쪽 무대(긴 탁자·마이크·현수막), 접이식 의자 줄과 앉은 주민들, 왼쪽 벽 게시판(이주 안내문)·구청장 선거 벽보,
// 오른쪽 벽 구호 물품 상자·국회 소식 신문 꽂이, 창가 차 마시는 탁자, 뒤쪽 출입문
export async function buildCommunityHall() {
  const [LP] = await Promise.all([loadPhotos(['plaster', 'wood_floor', 'concrete']), loadProps(), loadPack('furn'), loadPack('school')]);
  const B = new Builder();
  B.light(0xfff6e8, 0x7a6a58, 0.75, 0xffe0b0, 1.05, V(-6, 7, 4), V(0, 0, 0), 9);
  const W = 16, D = 12, H = 3.6;
  B.plane(W, D, M(0xffffff, { map: photoTex(LP.wood_floor, 1024, 1024, { repeat: [5, 4], tint: '#b98b5e' }), roughness: 0.7 }), 0, 0, 0, 0, -Math.PI / 2);
  const wallM = M(0xffffff, { map: photoTex(LP.plaster, 1024, 512, { repeat: [3, 1], tint: '#e9e1cf' }), roughness: 0.95 });
  const trim = M(0x6d4c41, { roughness: 0.7 });
  B.batchStart();
  B.box(W, H, 0.2, wallM, 0, 0, -D / 2, { collide: true });
  B.box(0.2, H, D, wallM, -W / 2, 0, 0, { collide: true });
  B.box(0.2, 1.0, D, wallM, W / 2, 0, 0, { collide: true }); B.box(0.2, 0.7, D, wallM, W / 2, H - 0.7, 0);
  for (const z of [-5.9, -2, 2, 5.9]) B.box(0.24, H, 0.4, wallM, W / 2, 0, z);
  B.box(6.6, H, 0.2, wallM, -4.7, 0, D / 2, { collide: true }); B.box(6.6, H, 0.2, wallM, 4.7, 0, D / 2, { collide: true }); B.box(2.8, 0.9, 0.2, wallM, 0, H - 0.9, D / 2);
  B.box(W, 0.12, 0.06, trim, 0, 0, -D / 2 + 0.12); B.box(0.06, 0.12, D, trim, -W / 2 + 0.12, 0, 0);
  B.batchEnd();
  B.colliders.push([W / 2 - 0.2, W / 2 + 0.3, -D / 2, D / 2]);
  // 창(아침 햇살) — 창밖은 옛 주거구역 지붕들
  const out = canvasTex(1024, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ecbe8'); gr.addColorStop(1, '#f5dcb0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { g.fillStyle = ['#8d6e63', '#a1887f', '#795548', '#6d4c41'][i % 4]; const x = i * 58, hh = 70 + (i * 37) % 70; g.fillRect(x, h - hh, 54, hh); g.fillStyle = '#5d4037'; g.beginPath(); g.moveTo(x - 4, h - hh); g.lineTo(x + 27, h - hh - 26); g.lineTo(x + 58, h - hh); g.fill(); } });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.6, H - 1.7), new THREE.MeshBasicMaterial({ map: out })); win.position.set(W / 2 + 0.3, 1.0 + (H - 1.7) / 2, 0); win.rotation.y = -Math.PI / 2; B.group.add(win);
  const sun = new THREE.SpotLight(0xffe2b0, 40, 18, 0.7, 0.6, 1.2); sun.position.set(W / 2 + 2, 4.5, 1); sun.target.position.set(1, 0, 0); B.group.add(sun, sun.target);
  // 무대 + 긴 탁자 + 마이크 + 현수막
  B.box(7.0, 0.3, 2.4, M(0x8d6e63, { roughness: 0.6 }), 0, 0, -D / 2 + 1.3, { collide: true });
  B.box(3.2, 0.06, 0.8, M(0x5d4037), 0, 1.04, -D / 2 + 1.4); for (const x of [-1.45, 1.45]) B.box(0.08, 0.74, 0.7, M(0x4e342e), x, 0.3, -D / 2 + 1.4);
  B.box(3.2, 0.7, 0.04, M(0x1565c0), 0, 0.34, -D / 2 + 1.82);
  for (const x of [-1.2, 1.4]) B.prop('chair_A', x, -D / 2 + 0.45, { hgt: 0.9, y: 0.3, ry: 0 });
  // 탁상 마이크: 탁자 위 받침 + 사회자 쪽으로 기운 대
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 14), M(0x333333)); base.position.set(0.4, 1.08, -D / 2 + 1.5); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), M(0x444444)); st.position.set(0.4, 1.2, -D / 2 + 1.46); st.rotation.x = -0.35; const mic = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M(0x222222)); mic.position.set(0.4, 1.32, -D / 2 + 1.41); B.group.add(base, st, mic); }
  B.sign([{ t: '옛 주거구역 긴급 주민 회의', size: 58 }, { t: '「전력 축소 · 이주 안내」에 대하여', size: 34 }], 6.4, 0.95, 0, 2.55, -D / 2 + 0.12, 0, { w: 1300, h: 190, bg: '#33691e', accent: '#fff59d' });
  // 의자 줄 + 앉은 주민들 (무대를 바라봄)
  const seats = [], all = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = -3.4 + c * 1.1 + (c > 2 ? 0.6 : 0), z = -1.6 + r * 1.2; all.push([x, z]); if ((r * 6 + c) % 4 !== 1 && !(r === 3 && c > 3)) seats.push([x, z]); }
  foldingChairs(B.group, all, Math.PI, { color: 0x546e7a, seatColor: 0x8d6e63 });
  B.colliders.push([-3.8, -0.9, -1.9, 2.3]); B.colliders.push([0.0, 3.2, -1.9, 2.3]);
  B.hallCrowd = await addSeatedVRMCrowd(B.group, seats, ['npc4', 'npc6', 'npc5'], { face: Math.PI });
  // 왼쪽 벽: 게시판(이주 안내문) · 구청장 선거 벽보 두 장
  const notice = canvasTex(620, 420, (g, w, h) => { g.fillStyle = '#6d4c41'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a97e'; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = '#fff'; g.fillRect(40, 30, 300, 360); g.fillStyle = '#0d47a1'; g.fillRect(40, 30, 300, 46); g.fillStyle = '#fff'; g.font = '900 26px "Noto Sans KR",sans-serif'; g.fillText('전력 축소·이주 안내', 54, 62); g.fillStyle = '#333'; g.font = '700 18px "Noto Sans KR",sans-serif'; ['옛 주거구역 전력을', '단계적으로 줄입니다.', '이주를 원하시는 분은', '넥서스 이주 지원 센터로.', '', '발신: (적혀 있지 않음)'].forEach((t, i) => g.fillText(t, 54, 110 + i * 34)); g.fillStyle = '#fff9c4'; g.fillRect(370, 60, 210, 130); g.fillStyle = '#c62828'; g.font = '800 20px "Noto Sans KR",sans-serif'; g.fillText('누가 보낸 거야?', 384, 110); g.fillStyle = '#e3f2fd'; g.fillRect(380, 230, 200, 140); g.fillStyle = '#333'; g.font = '700 17px "Noto Sans KR",sans-serif'; g.fillText('지난달 정전 12번', 394, 280); g.fillText('— 주민 기록', 400, 312); });
  B.plane(2.3, 1.56, M(0xffffff, { map: notice }), -W / 2 + 0.13, 1.65, -2.6, Math.PI / 2);
  const poster = (num, name, col, lines) => canvasTex(300, 420, (g, w, h) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = '900 64px "Noto Sans KR",sans-serif'; g.fillText(num, 18, 72); g.font = '900 34px "Noto Sans KR",sans-serif'; g.fillText(name, 100, 62); g.fillStyle = '#bdbdbd'; g.beginPath(); g.arc(w / 2, 170, 56, 0, 7); g.fill(); g.fillRect(w / 2 - 70, 226, 140, 60); g.fillStyle = '#333'; g.font = '700 20px "Noto Sans KR",sans-serif'; lines.forEach((t, i) => g.fillText(t, 20, 320 + i * 32)); });
  B.plane(0.75, 1.05, M(0xffffff, { map: poster('1', '김하늘', '#1565c0', ['정전 없는 동네', '전력 기록 공개']) }), -W / 2 + 0.13, 1.6, 0.4, Math.PI / 2);
  B.plane(0.75, 1.05, M(0xffffff, { map: poster('2', '오대성', '#c62828', ['타워 개발 확대', '이주 지원금 2배']) }), -W / 2 + 0.13, 1.6, 1.4, Math.PI / 2);
  B.sign([{ t: '구청장 선거 · 다음 달 3일', size: 34 }], 1.9, 0.3, -W / 2 + 0.13, 2.4, 0.9, Math.PI / 2, { w: 500, h: 80, bg: '#37474f', accent: '#ffffff' });
  // 오른쪽: 구호 물품 상자 · 신문 꽂이 · 차 탁자
  for (const [x, z, h] of [[5.6, -4.6, 0.5], [6.2, -4.6, 0.5], [5.9, -4.6, 1.0], [6.6, -3.9, 0.5]]) B.box(0.55, 0.5, 0.45, M(0xd7b48a, { roughness: 0.9 }), x, h - 0.5, z, { collide: true });
  B.sign([{ t: '구호 물품', size: 40 }], 1.0, 0.26, 5.9, 1.62, -4.36, 0, { w: 300, h: 80, bg: '#e65100', accent: '#ffffff' });
  B.prop('table_low', 5.6, 3.2, { hgt: 0.45, collide: true }); B.prop('kitchenCoffeeMachine', 5.5, 3.1, { hgt: 0.32, y: 0.45 });
  B.box(0.5, 1.1, 0.35, M(0x795548), 6.9, 0, 0.6, { collide: true });
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), M(0xf5f1e6)); p.position.set(6.7, 0.9 - i * 0.22, 0.6); p.rotation.y = -Math.PI / 2; p.rotation.z = 0.12; B.group.add(p); }
  B.sign([{ t: '오늘의 신문', size: 30 }], 0.6, 0.18, 6.68, 1.22, 0.6, -Math.PI / 2, { w: 260, h: 70, bg: '#455a64', accent: '#ffffff' });
  B.prop('pottedPlant', -7.2, -5.3, { hgt: 1.1 }); B.prop('pottedPlant', 7.2, 5.2, { hgt: 1.1 }); B.prop('pottedPlant', -7.2, 5.2, { hgt: 1.0 });
  // 천장 등
  for (const x of [-4, 0, 4]) for (const z of [-3, 2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff8e1 })); l.position.set(x, H - 0.03, z); B.group.add(l); }
  Object.assign(B.points, {
    spawn: V(0, 0, 5.0), door: V(0, 0, 5.6), host: V(0.4, 0.3, -5.3), stage: V(0, 0.3, -5.3), notice: V(-6.6, 0, -2.6), noticeLook: V(-7.9, 1.6, -2.6),
    posters: V(-6.5, 0, 0.9), posterLook: V(-7.9, 1.6, 0.9), relief: V(5.0, 0, -3.4), reliefLook: V(5.9, 0.6, -4.6), news: V(5.8, 0, 0.6), newsLook: V(6.8, 0.8, 0.6),
    tea: V(4.4, 0, 3.6), aisle: V(-0.4, 0, 0.2), back: V(-1.6, 0, 3.8),
  });
  return B.finish({ hallCrowd: B.hallCrowd, ambience: 'crowd', music: 'memory', bounds: [-W / 2 + 0.4, W / 2 - 0.5, -D / 2 + 0.4, D / 2 - 0.3], ceiling: H, background: new THREE.Color(0xe9e1cf), portraitBg: new THREE.Color(0xd8c8a8), envIntensity: 0.55, exposure: 1.05 });
}
