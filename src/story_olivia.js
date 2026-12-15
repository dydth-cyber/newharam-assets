// 올리비아 · 오프닝 「기록하는 아이」 + 1장 「순환하는 도시」
// 오프닝: 기억나지 않는 날(사진 조각) → 새벽의 수리점 둘러보기(이동 연습) → 삼촌과 아침, 과학 숙제(문항 2) → ▶O1 "오늘 왜 일찍 나가?"
// 1장(9월 1일, 2학기 첫날 — 토니·오드리·리암 1장과 같은 날):
//   등굣길(옛 주거구역 아침, 문항 2) → 액션 「등굣길 사진 수첩」 → 교실: 전학생 리암이 짝꿍이 됨
//   → 쉬는 시간·점심 둘러보기(문항 10) → 5교시 주요 퀘스트 「지속가능 지도 첫 장」 → 6교시 체육(피구를 지켜봄)
//   → 노을 운동장 ▶1A 리암이 다가올 때 → 교문에서 삼촌을 기다림 ▶1B → 밤의 일기 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop } from './maps4.js';
import { buildSchool } from './maps_r1.js';
import { playSnap } from './mg_snap.js';
import { playMapQuest } from './mg_mapquest.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';
import { runOlivia2, OLIVIA2_FLOW, OLIVIA2_SCENES } from './story_olivia2.js';
import { runOlivia3, OLIVIA3_FLOW, OLIVIA3_SCENES } from './story_olivia3.js';
import { runOlivia4, OLIVIA4_FLOW, OLIVIA4_SCENES } from './story_olivia4.js';
import { runOlivia5, OLIVIA5_FLOW, OLIVIA5_SCENES } from './story_olivia5.js';
import { runOlivia6, OLIVIA6_FLOW, OLIVIA6_SCENES } from './story_olivia6.js';
import { runOlivia7, OLIVIA7_FLOW, OLIVIA7_SCENES } from './story_olivia7.js';
import { runOlivia8, OLIVIA8_FLOW, OLIVIA8_SCENES } from './story_olivia8.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit', 'pickup'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'pickup', 'carry', 'sit', 'wave'];
const LIAM = ['idle', 'walk', 'talk', 'yes', 'no', 'think', 'look', 'wave', 'sit', 'point'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sit'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const IS_TOUCH = () => matchMedia('(pointer: coarse)').matches;

export const OLIVIA_FLOW = [
  { id: 'O1', label: '"오늘 왜 일찍 나가?"', options: [{ label: '숨기지 말라고 한다' }, { label: '모른 척한다' }, { label: '사진 한 장 찍자고 한다' }] },
  { id: '1A', label: '노을 운동장의 전학생', options: [{ label: '먼저 말을 건다' }, { label: '모른 척 셔터만 누른다' }] },
  { id: '1B', label: '늦게 온 삼촌', options: [{ label: '"늦었잖아!"' }, { label: '말없이 팔짱을 낀다' }, { label: '사진 한 장' }] },
];
export const OLIVIA_SCENES = ['opening', 'ch1-start', 'ch1-class', 'ch1-school', 'ch1-yard', 'ch1-gate', 'ch1-summary', ...OLIVIA2_SCENES, ...OLIVIA3_SCENES, ...OLIVIA4_SCENES, ...OLIVIA5_SCENES, ...OLIVIA6_SCENES, ...OLIVIA7_SCENES, ...OLIVIA8_SCENES];

export async function runOlivia(d) {
  d.mainId = 'olivia';
  d.names = { riam: '리암', tony: '토니 삼촌' };
  const s = d.state;
  s.bonds ??= { riam: 10, tony: 50 };
  s.bonds.riam ??= 10; s.bonds.tony ??= 50;
  s.chapterStart ??= { ...s.bonds };
  if (s.scene === 'ch1-done') s.scene = 'ch2-start'; // 예전 저장
  if (s.scene === 'ch2-done') s.scene = 'ch3-start';
  if (s.scene === 'ch3-done') s.scene = 'ch4-start';
  if (s.scene === 'ch4-done') s.scene = 'ch5-start';
  if (s.scene === 'ch5-done') s.scene = 'ch6-start';
  if (s.scene === 'ch6-done') s.scene = 'ch7-start';
  if (s.scene === 'ch7-done') s.scene = 'ch8-start';
  d.flow = [...OLIVIA_FLOW, ...OLIVIA2_FLOW, ...OLIVIA3_FLOW, ...OLIVIA4_FLOW, ...OLIVIA5_FLOW, ...OLIVIA6_FLOW, ...OLIVIA7_FLOW, ...OLIVIA8_FLOW];
  const at = () => Math.max(0, OLIVIA_SCENES.indexOf(s.scene));
  const IDX = Object.fromEntries(OLIVIA_SCENES.map((k, i) => [k, i]));
  if (at() <= IDX.opening) await opening(d);
  if (at() <= IDX['ch1-start']) await commute(d);
  if (at() <= IDX['ch1-class']) await classroom(d);
  if (at() <= IDX['ch1-school']) await school(d);
  if (at() <= IDX['ch1-yard']) await yard(d);
  if (at() <= IDX['ch1-gate']) await gate(d);
  if (at() <= IDX['ch1-summary']) await summary(d);
  if (at() <= IDX['ch2-summary']) await runOlivia2(d, OLIVIA_SCENES[Math.max(at(), IDX['ch2-start'])]);
  if (at() <= IDX['ch3-summary']) await runOlivia3(d, OLIVIA_SCENES[Math.max(at(), IDX['ch3-start'])]);
  if (at() <= IDX['ch4-summary']) await runOlivia4(d, OLIVIA_SCENES[Math.max(at(), IDX['ch4-start'])]);
  if (at() <= IDX['ch5-summary']) await runOlivia5(d, OLIVIA_SCENES[Math.max(at(), IDX['ch5-start'])]);
  if (at() <= IDX['ch6-summary']) await runOlivia6(d, OLIVIA_SCENES[Math.max(at(), IDX['ch6-start'])]);
  if (at() <= IDX['ch7-summary']) await runOlivia7(d, OLIVIA_SCENES[Math.max(at(), IDX['ch7-start'])]);
  if (at() <= IDX['ch8-summary']) await runOlivia8(d, OLIVIA_SCENES[Math.max(at(), IDX['ch8-start'])]);
}

function addBills(map) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 180; const g = c.getContext('2d');
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#1f3b57'; g.fillRect(0, 0, 256, 34); g.fillStyle = '#fff'; g.font = '800 20px "Noto Sans KR",sans-serif'; g.fillText('뉴하람 전력공사', 12, 24);
  g.fillStyle = '#333'; g.font = '600 16px "Noto Sans KR",sans-serif'; g.fillText('전기 요금 고지서', 14, 62); g.fillText('3개월 미납', 14, 86);
  g.strokeStyle = '#c62828'; g.lineWidth = 5; g.strokeRect(140, 100, 100, 56); g.fillStyle = '#c62828'; g.font = '900 26px "Noto Sans KR",sans-serif'; g.fillText('독촉', 160, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const p = map.points.table; const grp = new THREE.Group();
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.15), new THREE.MeshStandardMaterial({ map: i === 2 ? t : null, color: i === 2 ? 0xffffff : 0xece4d2, roughness: 0.9 })); m.position.set(i * 0.01, i * 0.004, i * 0.012); m.rotation.y = i * 0.12; grp.add(m); }
  grp.position.set(p.x - 0.55, p.y + 0.004, p.z - 0.25); map.group.add(grp);
  map.points.bills = V(p.x - 0.55, p.y, p.z - 0.25);
}
function addCamera(map, at) {
  // 계단 아래 선반 위 올리비아의 필름 카메라 (대사에 나오는 물건은 맵에 둔다)
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.07), new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5 })); g.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.072), new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.7 })); top.position.y = 0.056; g.add(top);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.5 })); lens.rotation.x = Math.PI / 2; lens.position.z = 0.055; g.add(lens);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0xff7043 })); strap.position.y = 0.05; g.add(strap);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.3), new THREE.MeshStandardMaterial({ color: 0x8d6e63 })); shelf.position.set(0, -0.07, 0); g.add(shelf);
  g.position.copy(at); map.group.add(g); return g;
}

/* ================= 오프닝 「기록하는 아이」 ================= */
async function opening(d) {
  const s = d.state; d.save('opening');
  await UI.fade(true, 0);
  playMusic('dream_o1', { fade: 600 });
  await UI.caption('나는 기록한다. 잊어버리지 않으려고.', 2600);
  await UI.memoryFlash([
    { art: 'heat', t: '다섯 살 여름. 그날은 기억나지 않는다. 사진도 없다.' },
    { art: 'stairs', t: '남은 건 조각뿐. 누군가 나를 안고 계단을 내려갔다. 흔들리지 않게, 한 칸씩.' },
    { art: 'hand', t: '내 손을 잡은 손이 있었다. 따뜻했는데… 조금, 차가웠다.' },
    { art: 'noise', t: '' },
  ], { music: 'dream_o1', ms: 2600 });
  const map = await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    olivia: { name: '올리비아', at: V(3.2, 0, 1.7), face: -Math.PI / 2, motions: OLI },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O; addBills(map);
  const camObj = addCamera(map, V(3.7, 0.9, -0.6));
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); T.setFace?.({ sad: 0.4 });
  d.cam({ pos: V(1.6, 1.6, 3.0), look: V(3.2, 1.2, 1.2) });
  playMusic('home_o1', { fade: 1800 });
  await UI.fade(false, 1200);
  await UI.caption('새벽 5시 50분. 옛 주거구역, 토니 수리점.', 2400);
  await d.narr('(계단 아래에서 올리비아가 멈춰 선다. 삼촌이 식탁에 앉아 있다. 또, 그 얼굴이다.)');
  await d.line('olivia', '(…또 그 꿈 꿨구나. 9년 동안 저 얼굴은 하나도 안 변했어.)', { cam: 'close:olivia', anim: 'sad' });
  // 이동 연습
  E.follow(true);
  UI.toast('이동해 보세요', IS_TOUCH() ? '화면 왼쪽을 끌면 걸어요' : '방향키·WASD로 걸어요', 2600);
  const seen = new Set();
  const after = () => { if (seen.size >= 3) d.endExplore('all'); };
  await d.explore('새벽의 수리점 둘러보기', [
    { id: 'cam', at: V(3.4, 0, -0.1), label: '★ 내 카메라', main: true, after, run: async () => {
      d.place('olivia', V(3.4, 0, -0.1), V(3.7, 0.9, -0.6)); d.cam({ pos: V(2.4, 1.5, 0.6), look: V(3.7, 0.95, -0.6) });
      O.play('pickup'); await wait(500); camObj.visible = false;
      await d.line('olivia', '엄마가 쓰던 필름 카메라. 삼촌이 고쳐 줬다. 나는 날마다 사진 여섯 장을 찍는다. **오늘을 잊지 않으려고.**', { emph: true, anim: 'idle', cam: 'close:olivia' });
      seen.add('cam'); d.hide();
    } },
    { id: 'photo', at: V(1.6, 0, -2.9), label: '벽에 걸린 사진', after, run: async () => {
      d.place('olivia', V(1.6, 0, -2.8), 'photo'); d.cam({ pos: V(0.6, 1.75, -1.6), look: V(1.6, 1.85, -3.85) });
      await d.narr('(액자 속, 환하게 웃는 여자가 아기를 안고 있다. 엄마, 엘라. 그리고 아기인 나.)');
      await d.line('olivia', '엄마 얼굴은 사진으로만 안다. 목소리는… 모른다.', { anim: 'sad', cam: 'close:olivia' });
      seen.add('photo'); d.hide();
    } },
    { id: 'bills', at: V(-0.4, 0, 0.3), label: '식탁 위 고지서', after, run: async () => {
      d.place('olivia', V(-0.5, 0, 0.35), 'bills'); d.cam({ pos: V(-0.2, 1.5, 0.0), look: E.map.points.bills });
      await d.narr('(전기 요금 고지서. 빨간 「독촉」 도장. 3개월 미납.)');
      await d.line('olivia', '(삼촌은 내가 이걸 못 본 줄 알아.)', { anim: 'think', cam: 'close:olivia' });
      seen.add('bills'); d.hide();
    } },
    { id: 'bench', at: 'radioSpot', label: '삼촌의 작업대', after, run: async () => {
      d.place('olivia', 'radioSpot', 'radioLook'); d.cam({ pos: V(-2.4, 1.55, -1.7), look: V(-3.4, 1.0, -3.2) });
      await d.line('olivia', '고치다 만 라디오. 삼촌은 고칠 수 있는 건 절대 안 버린다. …사람도 그렇게 고칠 수 있으면 좋을 텐데.', { cam: 'close:olivia' });
      seen.add('bench'); d.hide();
    } },
  ], { count: '' });
  UI.setExplore(false); UI.setObjective('');
  // 삼촌과 아침
  T.setFace?.({});
  d.place('olivia', V(1.55, 0, 2.05), 'tony');
  await d.line('olivia', '삼촌! 벌써 일어났어? …또 그 꿈 꿨구나. 얼굴에 다 쓰여 있어.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '…일찍 깼어. 밥 먹자.', { cam: 'close:tony', anim: 'idle' });
  d.place('olivia', 'oliviaSeat', 'table'); O.play('sit');
  d.cam({ pos: V(1.6, 1.55, 2.6), look: V(-0.2, 1.0, 0.9) });
  await d.line('olivia', '그보다 나 과학 숙제. 강낭콩 싹 키우는 탐구 보고서인데, 가설 쓰는 칸이 헷갈려.', { anim: 'talk2' });
  await d.quiz('q13', '올리비아의 탐구 보고서', { npc: '탐구 보고서' });
  await d.line('tony', '가설은 "이렇게 하면 이렇게 될 거다" 하고 미리 찍어 보는 거야. 고장 난 거 열기 전에 "아마 여기가 문제일 거다" 하는 것처럼.', { cam: 'ots:olivia:tony', anim: 'talk' });
  await d.line('olivia', '그럼 이것도. 싹 키를 날마다 잰 숫자가 너무 많아.', { anim: 'point' });
  await d.quiz('q14', '올리비아의 탐구 보고서', { npc: '탐구 보고서' });
  await d.line('olivia', '좋았어. 오늘은 삼촌이 내 과학 선생님이다.', { anim: 'yes' });
  // ▶ O1
  await d.narr('(삼촌은 벌써 작업복을 입고 있다. 평소보다 한 시간이나 일찍.)');
  const c = await d.choice('O1', '올리비아는…', [
    { label: '"무슨 일 있지? 숨기지 마. 나 다 알아."', flag: 'o1_ask' },
    { label: '(고지서 쪽을 슬쩍 보고, 아무것도 묻지 않는다)', flag: 'o1_quiet' },
    { label: '"삼촌, 사진 한 장 찍자. 지금."', flag: 'o1_photo' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '무슨 일 있지? 숨기지 마. 나 다 알아. 고지서도 봤어.', { cam: 'close:olivia', anim: 'argue' });
    await d.line('tony', '……오늘이 마지막 출근이야. 센터에 로봇이 들어와서, 내 일을 걔가 하게 됐어.', { cam: 'ots:olivia:tony', anim: 'sad', emph: true });
    await d.line('olivia', '말해 줘서 고마워. 숨기면 더 무서웠을 거야.', { cam: 'close:olivia', anim: 'talk', emph: true });
    d.bond('tony', 6);
  } else if (c.index === 1) {
    await d.line('tony', '…별일 없어. 그냥 일찍 가는 거야. 밥 먹어.', { cam: 'close:tony', anim: 'idle' });
    await d.line('olivia', '(…응. 알았어. 모른 척해 줄게. 삼촌이 그러는 것처럼.)', { cam: 'close:olivia', anim: 'sad' });
    s.flags.o1_kept = true;
  } else {
    await d.narr('(찰칵. 작업복 차림의 삼촌이 어색하게 렌즈를 본다.)', { emph: true });
    await d.line('tony', '…왜 하필 오늘. 마지막 출근 기념이냐?', { cam: 'close:tony', anim: 'think' });
    await d.line('olivia', '마지막…? 삼촌, 그게 무슨—', { cam: 'close:olivia', anim: 'sad' });
    await d.line('tony', '로봇이 내 자리 들어온대. 괜찮아. 삼촌 손재주 알잖아.', { cam: 'close:tony', anim: 'yes' });
    await d.line('olivia', '(오늘 첫 번째 사진. 제목은 「괜찮다는 얼굴」.)', { cam: 'close:olivia' });
    d.bond('tony', 4); s.flags.o1_photo = true;
  }
  await d.line('olivia', '저녁엔 학교 앞으로 데리러 와. 혼자 기다리는 거 싫단 말이야.', { anim: 'talk2', cam: 'close:olivia' });
  await d.line('tony', '그래. 꼭 갈게.', { cam: 'ots:olivia:tony', anim: 'yes', emph: true });
  d.hide(); await UI.fade(true, 800);
  d.save('ch1-start');
}

/* ================= 1장 · 등굣길 ================= */
function addStreetProps(map) {
  const mk = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // 버스 정류장 디지털 지도 안내판
  const stop = new THREE.Group(); stop.position.set(-2.4, 0, 6.6); stop.rotation.y = Math.PI;
  const post = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.14), new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.5 })); post.position.y = 1.1; stop.add(post);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ toneMapped: false, map: mk(256, 352, (g, w, h) => {
    g.fillStyle = '#cfe3d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ec5a8'; for (let i = 0; i < 9; i++) g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 50, 30 + Math.random() * 40);
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 200); g.lineTo(w, 180); g.moveTo(120, 0); g.lineTo(140, h); g.stroke();
    g.fillStyle = '#e53935'; g.beginPath(); g.arc(132, 192, 10, 0, 7); g.fill(); g.fillStyle = '#1565c0'; g.fillRect(0, 0, w, 40); g.fillStyle = '#fff'; g.font = '800 20px sans-serif'; g.fillText('하람동 · 실시간 지도', 12, 27);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, h - 52, w, 52); g.fillStyle = '#ffeb3b'; g.font = '800 18px sans-serif'; g.fillText('7번 버스 3분 후 도착', 12, h - 20);
  }) })); scr.position.set(0, 1.35, 0.075); stop.add(scr);
  map.group.add(stop); map.points.busStop = V(-2.4, 0, 5.4);
  // 길 건너 전광판
  const bb = new THREE.Group(); bb.position.set(9, 0, -7.0);
  for (const x of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), new THREE.MeshStandardMaterial({ color: 0x546e7a })); p.position.set(x, 2.2, 0); bb.add(p); }
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.6), new THREE.MeshBasicMaterial({ toneMapped: false, map: mk(512, 228, (g, w, h) => { g.fillStyle = '#0b1c2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#4fc3f7'; g.font = '900 34px sans-serif'; g.fillText('오늘의 세계', 20, 50); g.fillStyle = '#fff'; g.font = '700 26px sans-serif'; g.fillText('위도·경도로 보는 세계 날씨', 20, 104); g.fillStyle = '#ffd54f'; g.fillText('북위 60° 오슬로 12℃', 20, 150); g.fillText('남위 34° 시드니 18℃', 20, 192); }) }));
  bs.position.set(0, 3.6, 0.05); bb.add(bs); map.group.add(bb); map.points.board = V(9, 0, -4.6);
}

async function commute(d) {
  const s = d.state;
  if (s.scene !== 'ch1-start') s.chapterStart = { ...s.bonds };
  d.save('ch1-start');
  const map = await d.setMap(buildOldTown, { olivia: { name: '올리비아', at: V(-12, 0, 5.2), face: Math.PI / 2, motions: OLI } });
  const E = d.E, O = d.cast.olivia; E.player = O; addStreetProps(map);
  await UI.fade(true, 0); await UI.titleCard('순환하는 도시', '올리비아 1장');
  playMusic('home_o1', { fade: 1200 });
  d.cam({ pos: V(-6, 2.2, 1.0), look: V(-12, 1.4, 5.2) });
  await UI.fade(false, 900);
  if (!s.flags.o_walk) {
    await UI.caption('9월 1일, 2학기 첫날. 아침 7시 40분. 옛 주거구역.', 2600);
    await d.narr('(가로등 몇 개는 벌써 몇 주째 꺼져 있다. 저 멀리 타워 지역은 아침인데도 반짝인다.)');
    s.flags.o_walk = true; d.save();
  }
  const QS = ['q9', 'q10'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('등굣길', `${done()} / 2${s.mg.snap ? '' : ' · ★ 사진 수첩'}`); if (done() >= 2 && s.mg.snap) d.endExplore('all'); };
  const hs = [
    { id: 'bus', at: 'busStop', label: '버스 정류장 안내판', after, enabled: () => !s.quiz.q9?.done, run: async () => {
      d.place('olivia', 'busStop', V(-2.4, 1.3, 6.6)); d.cam({ pos: V(-1.2, 1.7, 4.0), look: V(-2.4, 1.3, 6.6) });
      await d.narr('(정류장 화면 속 하람동 지도. 손가락으로 끌면 움직인다.)');
      await d.quiz('q9', '버스 정류장 디지털 지도', { npc: '정류장 안내판' }); d.hide();
    } },
    { id: 'board', at: 'board', label: '길 건너 전광판', after, enabled: () => !s.quiz.q10?.done, run: async () => {
      d.place('olivia', 'board', V(9, 3.6, -7)); d.cam({ pos: V(8.2, 1.6, -2.4), look: V(9, 3.4, -7) });
      await d.narr('(「위도·경도로 보는 세계 날씨」. 북위 60° 오슬로. …엄마 엽서에 있던 도시다.)');
      await d.quiz('q10', '거리 전광판', { npc: '거리 전광판' }); d.hide();
    } },
    { id: 'snap', at: V(1.5, 0, 4.8), label: '★ 등굣길 사진 수첩', main: true, radius: 1.8, after, enabled: () => !s.mg.snap, run: async () => {
      d.place('olivia', V(1.5, 0, 4.8), V(1.5, 1.4, -4));
      await d.line('olivia', '오늘의 사진 여섯 장. 수첩에 적어 둔 목록대로.', { cam: 'close:olivia' }); d.hide();
      const r = await withMusic('snap_o1', () => playSnap(d, { runner: 'olivia' }));
      s.mg.snap = { stars: Math.max(s.mg.snap?.stars || 0, r.stars) }; s.photos = r.photos; d.save();
      await d.line('olivia', '꺼진 가로등이랑 반짝이는 드론이 한 장에 같이 찍혔네. …이상한 동네야.', { cam: 'close:olivia', anim: 'think' }); d.hide();
    } },
  ];
  if (!(done() >= 2 && s.mg.snap)) { after(); await d.explore('등굣길', hs.filter(h => h.enabled()), { count: `${done()} / 2` }); }
  UI.setExplore(false); UI.setObjective('');
  d.hide(); await UI.fade(true, 800); d.save('ch1-class');
}

/* ================= 교실: 전학생 ================= */
function schoolCast(extra = {}) {
  return {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: -Math.PI / 2, motions: OLI },
    riam: { name: '전학생', at: V(-13.2, 0, -5.4), face: Math.PI / 2, motions: LIAM },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: 'teacher', face: Math.PI / 2, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(-4.4, 0, -6.0), face: Math.PI, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-4.4, 0, -8.0), face: 0, motions: NPC },
    staff: { model: 'npc5', name: '행정실 직원', at: 'parcel', face: Math.PI, motions: NPC },
    librarian: { robot: 'bitty', name: '사서 로봇', tint: 0.62, at: 'librarian', face: Math.PI },
    ...extra,
  };
}
async function classroom(d) {
  const s = d.state; d.save('ch1-class');
  const map = await d.setMap(() => buildSchool({ mode: 'day' }), schoolCast());
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  for (const k of ['staff']) d.show(k, false);
  playMusic('school', { fade: 1200 });
  d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); O.play('sit');
  d.place('riam', V(-13.2, 0, -5.4), V(-3, 1, -7)); d.place('teacher', V(-14.3, 0, -6.2), V(-3, 1, -7));
  d.cam({ pos: V(-7.8, 1.45, -8.6), look: V(-13.6, 1.4, -5.8) });
  await UI.fade(false, 900);
  await UI.caption('8시 40분. 2학년 3반 교실.', 2000);
  await d.line('teacher', '자, 주목! 오늘부터 우리 반이 될 친구예요. 인사해 볼까요?', { anim: 'talk', cam: { pos: V(-10.2, 1.7, -6.0), look: V(-14.0, 1.4, -6.0) } });
  await d.line('riam', '안녕. 나는 리암이야. 잘 부탁해.', { cam: 'close:riam', anim: 'wave' });
  await d.narr('(웃는 얼굴이 이상하게 정확하다. 왼쪽, 오른쪽 입꼬리가 똑같이 올라간다. 올리비아는 저도 모르게 셔터 위에 손가락을 올렸다.)');
  await d.line('teacher', '리암 자리는… 창가 쪽, 올리비아 옆이 비었네요.', { anim: 'point', cam: { pos: V(-8.2, 1.7, -4.2), look: V(-9.8, 0.9, -7.6) } });
  d.place('riam', 'liamSeat', V(-16, 1, -7)); R.play('sit'); d.cast.riam.displayName = '리암';
  await d.line('teacher', '이번 학기 과제는 **「우리 동네 지속가능 지도」**예요. 짝꿍끼리 한 조! 5교시에 첫 장을 만들 거예요.', { emph: true, anim: 'talk', cam: { pos: V(-12.0, 1.8, -9.4), look: V(-15.8, 1.6, -7) } });
  d.cam({ pos: V(-7.8, 1.45, -6.8), look: V(-9.4, 1.0, -7.6) });
  d.look('riam', 'olivia');
  await d.line('riam', '안녕, 짝꿍. 지도 과제, 같이 잘해 보자.', { cam: 'close:riam', anim: 'talk' });
  await d.line('olivia', '…알아서 할게. 너는 지도 앱이나 켜 봐.', { cam: 'close:olivia' });
  await d.line('olivia', '(왜 그렇게 말했지. …원래 처음엔 다 이렇게 말해 버린다.)', { cam: 'close:olivia', anim: 'sad' });
  d.hide(); O.play('idle'); R.play('idle');
  d.save('ch1-school');
}

/* ================= 쉬는 시간·점심 → 5교시 지도 ================= */
async function school(d) {
  const s = d.state; d.save('ch1-school');
  if (!d.cast.librarian) await d.setMap(() => buildSchool({ mode: 'day' }), schoolCast());
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O; d.cast.riam.displayName = '리암';
  O.play('idle'); d.place('olivia', V(-8.6, 0, -4.6), V(0, 0, 0)); d.show('staff', true);
  d.place('riam', 'clubA', 'clubLook'); R.play('idle');
  d.place('teacher', 'teacher', V(-3, 1, -7));
  d.place('hayun', V(-4.4, 0, -6.0), V(-4.4, 0, -8.0)); d.place('dogyeom', V(-4.4, 0, -8.0), V(-4.4, 0, -6.0));
  d.place('staff', 'parcel', V(-6.5, 0, 5.6));
  playMusic('school', { fade: 800 });
  await UI.fade(false, 500);
  if (!s.flags.o_break) { await UI.caption('쉬는 시간과 점심시간.', 1800); s.flags.o_break = true; }
  const QS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q11', 'q12'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('학교 둘러보기', `${done()} / ${QS.length}${s.flags.o_saw_liam ? '' : ' · 리암은 어디 갔지?'}`);
  const meet = (who, pos, cam) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); d.look('olivia', who); d.look(who, 'olivia'); d.cam(cam || `ots:olivia:${who}`); };
  const after = () => { objective(); if (done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run, o = {}) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); }, ...o });
  const hs = [
    spot('postcard', 'deskA', '내 책상 · 엄마의 엽서', ['q11'], async () => {
      d.place('olivia', V(-9.2, 0, -6.4), V(-9.8, 0.8, -7.6)); d.cam({ pos: V(-8.4, 1.5, -6.0), look: V(-9.6, 0.8, -7.4) });
      await d.narr('(필통 속 낡은 엽서. 초록 오로라 아래 바다로 이어진 골짜기. 뒷면엔 엄마 글씨. 「언젠가 우리 딸이랑 여기 가 볼 거야.」)');
      await d.quiz('q11', '엄마가 남긴 엽서', { npc: '엄마의 엽서' });
      await d.line('olivia', '(엄마, 거기 진짜 북쪽 끝이네. …나 혼자서라도 언젠가 갈게.)', { cam: 'close:olivia', anim: 'sad' });
    }),
    spot('debate', V(-4.9, 0, -7.0), '학급 회의 준비하는 하윤과 도겸', ['q2'], async () => {
      d.place('olivia', V(-5.4, 0, -7.0), V(-4.4, 0, -7)); d.face('hayun', 'olivia'); d.face('dogyeom', 'olivia');
      await d.line('hayun', '올리비아! 다음 주 학급 회의 주제가 "청소 로봇 들이기"래. 우리가 진행 맡았는데 순서를 모르겠어.', { anim: 'talk', cam: 'ots:olivia:hayun' });
      await d.quiz('q2', '하윤과 도겸', { npc: '하윤과 도겸' });
      await d.line('dogyeom', '오, 고마워. 근데 전학생은 어디 갔지? 물어보고 싶은 게 많은데. 어디서 왔는지도 안 알려 주고.', { anim: 'think', cam: 'close:dogyeom' });
    }),
    spot('teacherDesk', 'teacher', '교탁 앞 윤 선생님', ['q5', 'q6'], async () => {
      meet('teacher', V(-13.4, 0, -5.4));
      await d.line('teacher', '올리비아, 미술 시간에 쓸 상자랑 연필꽂이 좀 같이 세어 줄래?', { anim: 'talk' });
      await d.quiz('q5', '담임 윤 선생님', { swap: [['부품', '연필꽂이']] });
      await d.quiz('q6', '담임 윤 선생님', { swap: [['펼쳐진 상자를', '미술 시간에 쓸 펼쳐진 상자를']] });
      await d.line('teacher', '고마워. …리암이랑 짝 괜찮지? 처음이라 낯설 거야. 잘 부탁해.', { anim: 'yes' });
    }),
    spot('worldmap', 'worldMap', '복도 세계 지도', ['q12'], async () => {
      d.place('olivia', 'worldMap', 'worldMapLook'); d.cam({ pos: V(1.2, 1.7, 1.4), look: V(0, 1.75, -1.33) });
      await d.narr('(복도 벽의 커다란 세계 지도. 누군가 연필로 작은 별을 그려 놓았다.)');
      await d.quiz('q12', '복도 세계 지도', { npc: '복도 세계 지도' });
    }),
    spot('librarian', 'libDesk', '도서관 사서 로봇', ['q1'], async () => {
      meet('librarian', V(13.6, 0, -2.6));
      await d.line('librarian', '반납 확인. 「바다 건너 오로라」. 다 읽은 책은 어땠습니까?', { name: '사서 로봇' });
      await d.quiz('q1', '사서 로봇', { npc: '사서 로봇' });
    }),
    spot('bio', 'biography', '도서관 · 전기문 서가', ['q3', 'q4'], async () => {
      d.place('olivia', 'biography', V(10.4, 1.2, -9)); d.cam({ pos: V(9.0, 1.7, -6.2), look: V(10.4, 1.3, -8.6) });
      await d.narr('(「제주의 김만덕」. 표지 그림 속 여자가 쌀가마를 나누고 있다.)');
      await d.quiz('q3', '전기문 「제주의 김만덕」', { npc: '전기문' });
      await d.quiz('q4', '전기문 「제주의 김만덕」', { npc: '전기문' });
    }),
    spot('parcel', 'parcel', '행정실 직원과 택배 상자', ['q7', 'q8'], async () => {
      meet('staff', V(-6.5, 0, 5.4));
      await d.line('staff', '어머, 올리비아. 마침 잘 왔다. 새 학기 상자가 산더미라… 좀 도와줄래?', { anim: 'talk' });
      await d.quiz('q7', '행정실 직원', { npc: '행정실 직원' });
      await d.quiz('q8', '행정실 직원', { npc: '행정실 직원' });
    }),
    { id: 'liam', at: 'clubD', label: '도서관 구석의 리암', after, enabled: () => !s.flags.o_saw_liam, run: async () => {
      d.place('olivia', V(12.0, 0, -5.8), 'riam'); d.cam({ pos: V(10.8, 1.6, -4.4), look: V(13.4, 1.2, -7.6) });
      await d.narr('(리암이 독서 동아리 아이들 사이에 앉아 있다. 말할 차례를 기다리는 모습이 꼭… 신호를 기다리는 것 같다.)');
      await d.line('olivia', '(쟤 진짜 이상해. 책 넘기는 속도가 일정해. 한 장에 정확히 3초.)', { cam: 'close:olivia', anim: 'think' });
      s.flags.o_saw_liam = true; d.hide();
    } },
  ];
  if (done() < QS.length) { objective(); await d.explore('학교 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 5교시 지도 과제
  if (!s.mg.mapquest || (s.mg.mapquest.stars || 0) < 2) {
    await UI.caption('5교시, 사회 시간.', 1800);
    d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); O.play('sit'); d.place('riam', 'liamSeat', V(-16, 1, -7)); R.play('sit');
    d.cam({ pos: V(-7.8, 1.45, -6.8), look: V(-9.4, 1.0, -7.6) });
    await d.line('riam', '지도 앱 켰어. 아침에 찍은 사진 있어? 그걸로 시작하면 좋을 것 같아.', { cam: 'close:riam', anim: 'talk' });
    await d.line('olivia', '…내가 사진 찍는 거 어떻게 알았어?', { cam: 'close:olivia' });
    await d.line('riam', '카메라 끈 자국이 목에 있어. 매일 메는 사람한테만 생기는 자국.', { cam: 'close:riam', anim: 'point' });
    d.hide();
    const r = await withMusic('map_o1', () => playMapQuest({ photos: s.photos }));
    s.mg.mapquest = { stars: Math.max(s.mg.mapquest?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
    await d.line('olivia', '…너 지도 진짜 잘 본다. 좌표를 그냥 외우던데.', { cam: 'close:olivia', anim: 'think' });
    await d.line('riam', '지도 앱이 알려 준 거야. …아마.', { cam: 'close:riam', anim: 'idle' });
    d.bond('riam', 3);
    O.play('idle'); R.play('idle');
  }
  d.hide(); await UI.fade(true, 800); d.save('ch1-yard');
}

/* ================= 6교시 체육 → 노을 운동장 ================= */
async function yard(d) {
  const s = d.state; d.save('ch1-yard');
  await d.setMap(() => buildSchool({ mode: 'dusk' }), {
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: V(6.4, 0, 15), face: 0, motions: [...LIAM, 'run'] },
    dogyeom: { model: 'npc2', name: '도겸', at: V(6.4, 0, 13.1), face: 0, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(1.8, 0, 15), face: Math.PI / 2, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  if (!s.flags.o_pe) {
    playMusic('school', { fade: 800 });
    d.place('olivia', 'bench', 'benchLook'); O.play('sit'); d.cam({ pos: V(-6.0, 1.6, 3.6), look: V(5.0, 1.0, 14.0) });
    await UI.fade(false, 800);
    await UI.caption('6교시 체육. 올리비아는 발목을 핑계로 벤치에 앉았다.', 2400);
    await d.narr('(피구 공이 리암에게 날아간다. 리암은 공이 출발하기도 전에 이미 몸을 틀었다. 세 번, 네 번. 한 번도 맞지 않는다.)');
    await d.line('hayun', '전학생 뭐야! 공이 어디 올지 아는 것 같아!', { cam: 'close:hayun', anim: 'point' });
    await d.line('olivia', '(…아는 것 같은 게 아니라, 진짜 아는 것 같아.)', { cam: 'close:olivia', anim: 'think', emph: true });
    s.flags.o_pe = true; d.save();
    O.play('idle'); await UI.fade(true, 700);
  }
  ['dogyeom', 'hayun'].forEach(k => d.show(k, false));
  d.place('olivia', 'olivia', V(-20, 2, 14)); d.place('riam', 'entrance', V(0, 0, 10));
  playMusic('dusk_r', { fade: 1200 });
  d.cam({ pos: V(-9.6, 1.6, 9.0), look: V(-20, 2.2, 14) });
  await UI.fade(false, 900);
  await UI.caption('방과 후. 노을이 운동장을 물들였다.', 2400);
  await d.narr('(타워 쪽은 대낮처럼 밝다. 우리 동네 쪽 하늘은 벌써 어둡다. 셔터를 누른다. 한 장. 두 장.)');
  await d.narr('(발소리. 리암이 운동장을 가로질러 이쪽으로 온다.)');
  d.place('riam', V(-11.4, 0, 10.2), 'olivia');
  d.cam({ pos: V(-9.2, 1.6, 13.4), look: V(-12.0, 1.2, 10.8) });
  const c = await d.choice('1A', '리암이 몇 걸음 앞에서 멈춘다. 올리비아는…', [
    { label: '먼저 말을 건다 — "너도 노을 찍으러 왔어?"', flag: 'o1_talk_first' },
    { label: '모른 척 셔터만 누른다', flag: 'o1_ignore' },
  ]);
  if (c.index === 0) {
    d.face('olivia', 'riam');
    await d.line('olivia', '너도 노을 찍으러 왔어?', { cam: 'ots:riam:olivia', anim: 'talk' });
    await d.line('riam', '아니. 네가 뭘 찍는지 보고 싶어서. 뭘 찍고 있어?', { cam: 'ots:olivia:riam', anim: 'talk' });
  } else {
    await d.narr('(셔터 소리가 세 번. 네 번. 리암은 말없이 올리비아가 보는 쪽을 같이 본다.)');
    d.face('olivia', 'riam');
    await d.line('olivia', '…왜 계속 서 있어? 할 말 있어?', { cam: 'close:olivia' });
    await d.line('riam', '같은 걸 보고 싶었어. 뭘 찍는 거야?', { cam: 'ots:olivia:riam' });
  }
  await d.line('olivia', '…저쪽 봐. 타워 쪽은 대낮같이 밝은데, 우리 동네 쪽은 벌써 깜깜하잖아.', { cam: 'ots:riam:olivia', anim: 'point' });
  await d.line('olivia', '지속가능 지도라며. 이것도 지도에 넣어야 해. **누구 동네만 불이 켜지는지.**', { emph: true, anim: 'talk' });
  await d.line('riam', '어젯밤에 창문으로 같은 걸 봤어. 빛의 양이 고르지 않았어.', { cam: 'close:riam' });
  await d.line('olivia', '…너 좀 이상하다. "빛의 양"이 뭐야.', { cam: 'close:olivia' });
  await d.narr('(그런데 올리비아는 처음으로 조금 웃었다.)', { emph: true });
  await d.line('olivia', '올리비아. 이름 알지? …토요일에 우리 동네 사진 찍으러 갈 건데. 지도 과제니까, 너도 와.', { anim: 'talk', cam: 'close:olivia' });
  await d.line('riam', '갈게. 약속.', { cam: 'close:riam', anim: 'yes' });
  d.bond('riam', c.index === 0 ? 8 : 4);
  await d.line('riam', '나 이제 가야 해. …집에서 기다리는 사람이 있어.', { cam: 'close:riam', anim: 'wave' });
  d.show('riam', false);
  d.hide(); await UI.fade(true, 900); d.save('ch1-gate');
}

/* ================= 교문에서 삼촌을 기다리며 ================= */
async function gate(d) {
  const s = d.state; d.save('ch1-gate');
  await d.setMap(() => buildSchool({ mode: 'dusk' }), {
    olivia: { name: '올리비아', at: V(1.2, 0, 19.4), face: 0, motions: OLI },
    tony: { name: '토니 삼촌', at: V(-2.0, 0, 23.0), face: Math.PI, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  d.show('tony', false);
  playMusic('gate_o1', { fade: 1200 });
  d.cam({ pos: V(4.2, 1.5, 16.4), look: V(0.6, 1.2, 20.6) });
  await UI.fade(false, 900);
  await UI.caption('저녁 6시 40분. 교문 앞.', 2200);
  await d.narr('(아이들이 하나둘 부모님 손을 잡고 떠났다. 교문 앞 가로등이 켜졌다가, 깜빡, 꺼졌다.)');
  await d.line('olivia', '(삼촌, 꼭 온다고 했잖아. …오늘 마지막 날이라 늦는 거겠지.)', { cam: 'close:olivia', anim: 'sad' });
  await wait(600);
  d.show('tony', true); d.place('tony', V(-0.6, 0, 21.4), 'olivia'); d.face('olivia', 'tony');
  await d.line('tony', '…미안. 많이 기다렸지. 마지막 날이라, 인사할 사람이 많았어.', { cam: 'ots:olivia:tony', anim: 'sad' });
  const c = await d.choice('1B', '삼촌의 작업복에 기름 자국이 그대로다. 올리비아는…', [
    { label: '"늦었잖아! 혼자 기다리는 거 싫다고 했지!"', flag: 'o1b_angry' },
    { label: '(말없이 삼촌 팔짱을 낀다)', flag: 'o1b_arm' },
    { label: '"삼촌, 사진 한 장. 오늘 같은 날이니까."', flag: 'o1b_photo' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '늦었잖아! 혼자 기다리는 거 싫다고 했지!', { cam: 'close:olivia', anim: 'argue' });
    await d.line('tony', '…그래. 내가 잘못했다. 화내도 돼.', { cam: 'close:tony', anim: 'sad' });
    await d.line('olivia', '(화내고 나니까 더 미안해졌다. 삼촌 오늘 직장 잃었는데.)', { cam: 'close:olivia', anim: 'sad' });
    d.bond('tony', 1);
  } else if (c.index === 1) {
    await d.narr('(올리비아는 아무 말 없이 삼촌 팔에 팔짱을 꼈다. 삼촌 어깨가 아주 조금 내려갔다.)', { emph: true });
    await d.line('tony', '…가자. 오늘은 삼촌이 라면 끓여 줄게.', { cam: 'close:tony', anim: 'yes' });
    d.bond('tony', 4);
  } else {
    await d.narr('(찰칵. 꺼진 가로등 아래, 기름 묻은 작업복의 삼촌과 교복 입은 조카.)', { emph: true });
    await d.line('tony', '오늘 같은 날을 왜 찍어.', { cam: 'close:tony', anim: 'think' });
    await d.line('olivia', '오늘 같은 날이니까. 나중에 보면 "그래도 같이 집에 갔네" 하게.', { cam: 'close:olivia', anim: 'talk', emph: true });
    d.bond('tony', 6);
  }
  await d.line('tony', '짝꿍은 어때? 전학생 왔다며.', { cam: 'ots:olivia:tony', anim: 'talk' });
  await d.line('olivia', '…이상한 애. 지도를 외워. 공이 어디 올지 알아. 웃는 게 너무 정확해.', { cam: 'close:olivia', anim: 'think' });
  await d.line('tony', '하하. 요즘 애들은 별나구나.', { cam: 'close:tony', anim: 'yes' });
  await d.narr('(밤, 올리비아의 일기. 「9월 1일. 오늘의 사진 여섯 장. 짝꿍: 리암. 이상한 애. …그런데 조금 웃겼다.」)', { emph: true, cam: { pos: V(2.6, 1.4, 17.4), look: V(0.4, 1.0, 21.0) } });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch1-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch1-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 1장 · 순환하는 도시',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 지속가능 지도 첫 장', value: stars(s.mg.mapquest?.stars) },
      { label: '액션 · 등굣길 사진 수첩', value: stars(s.mg.snap?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA_FLOW, path: s.path, next: '2장 · 꺼지는 불빛',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-start');
}
