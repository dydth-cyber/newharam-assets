// 토니 2장 새 장소: 뉴하람 일자리 센터 (주말 특별 상담일, 폭염 아침)
// 번호표 기계 · 상담 창구 3개(번호 전광판) · 대기 의자 줄 · 구인 게시판 · 해외 일자리 박람회 포스터 · 홍보 TV · 화분
import { THREE } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, canvasTex, textTexture } from './maps.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

function sheet(lines, { w = 512, h = 384, bg = '#fdfbf4', fg = '#222', accent = '#1f6fb2', title } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (title) { g.fillStyle = accent; g.fillRect(0, 0, w, 64); g.fillStyle = '#fff'; g.font = '800 34px "Noto Sans KR",sans-serif'; g.fillText(title, 18, 44); }
    g.fillStyle = fg; g.font = '600 24px "Noto Sans KR",sans-serif';
    lines.forEach((t, i) => g.fillText(t, 18, (title ? 104 : 40) + i * 38));
  });
}

export async function buildJobCenter() {
  await loadProps();
  const B = new Builder();
  B.light(0xffffff, 0x8a8f99, 0.95, 0xfff3de, 0.6, V(3, 8, 6), V(0, 0, 0), 10);
  const W = 14, D = 10, H = 3.6;
  // 바닥 타일 · 벽 · 천장
  const floor = M(0xffffff, { roughness: 0.6, map: canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(210,${8 + rnd(0, 4)}%,${78 + rnd(-3, 3)}%)`; g.fillRect(x, y, 62, 62); } }) });
  floor.map.wrapS = floor.map.wrapT = THREE.RepeatWrapping; floor.map.repeat.set(4, 3);
  B.plane(W, D, floor, 0, 0, 0, 0, -Math.PI / 2);
  const wallM = M(0xe9e4da, { roughness: 0.9 });
  B.batchStart();
  B.box(W, H, 0.2, wallM, 0, 0, -D / 2, { collide: true });
  B.box(0.2, H, D, wallM, -W / 2, 0, 0, { collide: true }); B.box(0.2, H, D, wallM, W / 2, 0, 0, { collide: true });
  B.box(5.2, H, 0.2, wallM, -4.4, 0, D / 2, { collide: true }); B.box(5.2, H, 0.2, wallM, 4.4, 0, D / 2, { collide: true });
  B.box(3.6, 0.8, 0.2, wallM, 0, H - 0.8, D / 2);
  B.batchEnd();
  B.box(W, 0.12, D, M(0xf4f4f2), 0, H, 0, { cast: false });
  for (let x = -5; x <= 5; x += 2.5) for (const z of [-2.5, 1.5]) { B.box(1.6, 0.05, 0.4, M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 }), x, H - 0.06, z, { cast: false }); }
  // 유리문 (바깥 햇빛)
  B.box(3.6, 2.8, 0.05, new THREE.MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.28, roughness: 0.05 }), 0, 0, D / 2);
  const sun = new THREE.PointLight(0xfff0c8, 6, 10, 1.6); sun.position.set(0, 2.2, D / 2 + 1); B.group.add(sun);
  // 상담 창구 3개 + 번호 전광판 + 칸막이
  const desk = M(0x4f6d7a, { roughness: 0.5 }), top = M(0xd7dde0, { roughness: 0.4 });
  for (const [i, x] of [-3.6, 0, 3.6].entries()) {
    B.box(3.0, 1.05, 0.7, desk, x, 0, -3.3, { collide: true }); B.box(3.1, 0.05, 0.8, top, x, 1.05, -3.3);
    B.box(0.05, 0.7, 0.8, new THREE.MeshStandardMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.35 }), x + 1.55, 1.1, -3.3);
    B.prop('computerScreen', x - 0.6, -3.5, { hgt: 0.42, y: 1.08, ry: Math.PI });
    B.prop('chairDesk', x, -4.3, { hgt: 0.95 });
    const n = 100 + i * 7 + Math.floor(rnd(0, 6));
    B.sign([{ t: `${i + 1}번 창구`, size: 40 }, { t: `${n}`, size: 64 }], 1.0, 0.5, x, 2.55, -4.85, 0, { w: 360, h: 180, bg: '#10161c', accent: '#ff5252' });
  }
  // 대기 의자 줄
  for (const z of [0.0, 1.5]) { for (let k = 0; k < 6; k++) B.prop('chair_A', -3.2 + k * 1.0, z, { hgt: 0.9, ry: Math.PI }); B.colliders.push([-3.8, 2.4, z - 0.35, z + 0.35]); }
  // 번호표 기계
  B.box(0.55, 1.35, 0.45, M(0x2e7d32, { roughness: 0.4 }), -4.8, 0, 3.6, { collide: true });
  B.box(0.4, 0.28, 0.04, M(0x0b1a10, { emissive: 0x1b5e20, emissiveIntensity: 0.6 }), -4.8, 1.0, 3.84);
  B.sign([{ t: '번호표', size: 44 }], 0.5, 0.2, -4.8, 1.45, 3.84, 0, { w: 256, h: 100, bg: '#1b5e20', accent: '#ffffff' });
  // 왼쪽 벽: 구인 게시판 (코르크판 + 종이)
  B.box(0.06, 1.5, 3.4, M(0xb58a5a, { roughness: 1 }), -6.86, 1.0, -0.6);
  const ads = [['정비공 모집', '로봇 정비 자격증 필수'], ['배달원 모집', '로봇 배달 보조'], ['청소원 모집', '— 마감 —'], ['수리 기사', '경력 10년↑ · 1명'], ['데이터 라벨러', '컴퓨터 교육 수료자']];
  ads.forEach(([t, s2], i) => { const tex = sheet([s2], { w: 320, h: 240, title: t, accent: i === 2 ? '#9e9e9e' : '#c62828' }); B.plane(0.6, 0.45, M(0xffffff, { map: tex }), -6.82, 1.15 + (i % 2) * 0.62, -1.9 + i * 0.62, -Math.PI / 2 + Math.PI); });
  B.sign([{ t: '구인 게시판', size: 46 }], 1.4, 0.3, -6.82, 2.25, -0.6, Math.PI / 2, { w: 420, h: 100, bg: '#3e2723', accent: '#ffcc80' });
  // 오른쪽 벽: 홍보 TV + 해외 일자리 박람회 포스터
  B.box(0.08, 0.95, 1.6, M(0x111111), 6.9, 1.4, -1.2);
  const tvTex = sheet(['로봇 정비 · 데이터 · 돌봄 직업 전환 교육', '4주 과정 · 교육비 지원'], { w: 640, h: 380, bg: '#0d2236', fg: '#e3f2fd', accent: '#29b6f6', title: '직업 전환 교육 안내' });
  B.plane(1.5, 0.85, M(0xffffff, { map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.6 }), 6.85, 1.88, -1.2, -Math.PI / 2);
  const fair = sheet(['열대 · 건조 · 한대 · 고산 지역', '기후별 일자리와 생활 안내'], { w: 420, h: 560, title: '해외 일자리 박람회', accent: '#00897b' });
  B.plane(0.75, 1.0, M(0xffffff, { map: fair }), 6.85, 1.75, 2.4, -Math.PI / 2);
  // 화분 · 정수기 · 안내 데스크 표지
  for (const [x, z] of [[-6.2, 4.3], [6.2, 4.3], [-6.2, -4.3], [6.2, -4.3]]) B.prop('cactus_medium_A', x, z, { hgt: 1.0 });
  B.box(0.35, 1.1, 0.35, M(0xeceff1), 5.6, 0, 3.8, { collide: true }); B.cyl(0.13, 0.13, 0.35, new THREE.MeshStandardMaterial({ color: 0x81d4fa, transparent: true, opacity: 0.7 }), 5.6, 1.1, 3.8, 14);
  B.sign([{ t: '뉴하람 일자리 센터', size: 48 }, { t: '주말 특별 상담일', size: 30, weight: 500 }], 2.6, 0.6, 0, 2.95, -4.86, 0, { w: 720, h: 170, bg: '#0d47a1', accent: '#ffffff' });
  Object.assign(B.points, {
    spawn: V(0, 0, 3.8), ticket: V(-4.8, 0, 2.8), ticketLook: V(-4.8, 1.0, 3.8), counter: V(0, 0, -2.3), counselor: V(0, 0, -4.2),
    board: V(-6.0, 0, -0.6), boardLook: V(-6.86, 1.4, -0.6), tv: V(6.0, 0, -1.2), tvLook: V(6.9, 1.85, -1.2), fair: V(6.0, 0, 2.4), fairLook: V(6.86, 1.75, 2.4),
    seatA: V(-2.2, 0, 1.5), seatB: V(0.8, 0, 0.0), door: V(0, 0, 4.6),
  });
  return B.finish({ music: 'day', bounds: [-6.7, 6.7, -4.7, 4.7], ceiling: H, background: new THREE.Color(0xdfe6ea), portraitBg: new THREE.Color(0xcfd8dc), envIntensity: 0.6, exposure: 1.0 });
}
