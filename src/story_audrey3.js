// 오드리 · 3장 「들켜버린 마음」
// 흐름: 아침 순환센터(의심) → 수직농장 배달(문항 8 · 리암 사건 ▶3B) → 🗺▶3A 갈림길
//       ① 품질 검사 라인(낮, 버논 감시) / ② 기록 보관소(밤, 잠입) — 문항 6 + 주요 퀘스트 「부품 추적」
//       → 비티와 둘만의 대화(▶3C) → 결산
import { THREE } from './engine.js';
import { buildRecycleCenter, buildColdRoom } from './maps.js';
import { buildFarmHall, buildQCLine, buildArchive } from './maps3.js';
import * as UI from './ui.js';
import { buildWorkshop } from './maps4.js';
import { playRatio } from './mg_ratio.js';
import { playMusic, withMusic } from './audio.js';
import { playDodge } from './mg_dodge.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'typing', 'sit'];
const wait = ms => new Promise(r => setTimeout(r, ms));

export const AUDREY_FLOW_3 = [
  { id: '3B', label: '리암의 비밀', options: [{ label: '사실대로' }, { label: '"모릅니다"' }, { label: '몸으로 가림' }] },
  { id: '3A', label: '조사 앞에서', map: true, options: [{ label: '품질 검사 라인' }, { label: '기록 보관소' }] },
  { id: '3C', label: '도담의 이름', options: [{ label: '털어놓음' }, { label: '혼자 간직' }] },
];
export const CH3_SCENES = ['ch3-start', 'ch3-farm', 'ch3-qc', 'ch3-archive', 'ch3-bitty', 'ch3-summary', 'ch3-done'];

const MEMORY_2 = [
  { art: 'noise', t: '', ms: 450 },
  { art: 'stairs', t: '연기. 계단. 무언가를 안고 내려간다.', ms: 2400 },
  { art: 'door', t: '"…부탁해. 이 아이 먼저—"', ms: 2600 },
  { art: 'hand', t: '작은 손이 손가락 하나를 꼭 쥔다.', ms: 2400 },
  { art: 'noise', t: '', ms: 500 },
];

function follow(d, who = 'bitty', dist = 1.5) {
  const E = d.E, R = d.cast[who];
  const hook = dt => {
    if (!E.player || !R.root.visible) return;
    const p = E.player.root.position, q = R.root.position; const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
    if (E.mode !== 'follow') { if (R._fw) { R._fw = false; R.play('idle'); } return; } // 대화 중에는 멈춤
    if (L > dist) { const sp = Math.min(L - dist, dt * (L > 4 ? 4.5 : 2.6)); q.x += dx / L * sp; q.z += dz / L * sp; R.faceTowards(p); R.play(L > 4 ? 'run' : 'walk'); R._fw = true; } else R.play('idle');
  };
  E.hooks.add(hook); return () => E.hooks.delete(hook);
}

export async function chapter3(d) {
  const s = d.state;
  s.bonds.olivia ??= 0;
  if (s.flags.met_olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch2-done' || s.scene === 'ch3-start') await ch3Start(d);
  if (s.scene === 'ch3-farm') await ch3Farm(d);
  if (s.scene === 'ch3-qc') await ch3QC(d);
  if (s.scene === 'ch3-archive') await ch3Archive(d);
  if (s.scene === 'ch3-bitty') await ch3Bitty(d);
  if (s.scene === 'ch3-summary') await ch3Summary(d);
}

/* ================= 아침: 의심 ================= */
async function ch3Start(d) {
  const s = d.state;
  s.chapterStart = { ...s.bonds }; d.save('ch3-start');
  await d.setMap(() => buildRecycleCenter({ mode: 'day' }), {
    audrey: { at: V(1.6, 0, -4.4), face: Math.PI, motions: [...COMMON, 'typing', 'sad'] },
    vernon: { at: V(4.2, 0, -1.2), face: Math.PI, motions: ['idle', 'walk', 'talk', 'point', 'argue', 'think', 'yes', 'no'] },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  await UI.fade(true, 0); await UI.titleCard('들켜버린 마음', '3장'); await UI.fade(false, 800);
  await UI.caption('다음 날 아침. 넥서스 순환센터.', 2200);
  A.play('typing'); d.cam({ pos: V(0.4, 1.7, -2.4), look: V(3.2, 1.0, -8) });
  await d.narr('(오드리가 단말 앞에서 오늘 작업 목록을 확인하고 있다. 등 뒤에서 무거운 발소리가 다가온다.)');
  await d.walk('vernon', V(2.8, 0, -3.4), { faceAfter: 'audrey' }); d.faceEach('audrey', 'vernon'); A.play('idle');
  await d.line('vernon', 'AD-7. 본사 감시 시스템이 네 기록에 표시를 달았다.', { cam: 'ots:audrey:vernon', name: '감독관 버논', anim: 'talk' });
  if (s.flags.bitty_cooled) {
    await d.line('vernon', '어젯밤 냉각실 전력 3시간 사용. 출입 기록 없음. 그리고 B-3가 폐기 대기열에서 사라졌다.', { cam: 'close:vernon', name: '감독관 버논' });
    await d.line('vernon', 'B-3는 어디 있지?', { cam: 'low:vernon', name: '감독관 버논', anim: 'argue' });
    await d.line('audrey', '……냉각실에 있습니다.', { cam: 'close:audrey' });
    await d.narr('(버논이 한참 동안 오드리를 내려다보았다.)', { cam: 'two:vernon:audrey' });
    await d.line('vernon', '…감사가 끝날 때까지 B-3 폐기는 보류다. 증거물이니까.', { cam: 'close:vernon', name: '감독관 버논', anim: 'think' });
  } else {
    await d.line('vernon', '어제 폐기 신고 직전, 12초 동안 정지. 행동 기록에 \'망설임\' 패턴이 찍혔다.', { cam: 'close:vernon', name: '감독관 버논' });
    await d.line('vernon', '로봇이 망설인다? 본사는 그걸 오류로 안 봐.', { cam: 'low:vernon', name: '감독관 버논', anim: 'argue' });
    await d.line('audrey', '…정지 사유를 설명할 수 없습니다.', { cam: 'close:audrey' });
    await d.line('vernon', 'B-3는 감사가 끝날 때까지 폐기 보류다. 증거물이니까.', { cam: 'close:vernon', name: '감독관 버논', anim: 'think' });
  }
  await d.line('vernon', '본사는 이런 걸 \'감정 패턴\'이라고 부른다. 확인되면… **초기화** 대상이지.', { emph: true, cam: 'ots:audrey:vernon', name: '감독관 버논' });
  A.setFace({ sad: 0.15 });
  await d.line('audrey', '초기화. 기억 데이터 전체 삭제를 뜻합니다.', { emph: true, cam: 'xclose:audrey' });
  A.setFace({});
  await d.line('vernon', '오후 4시에 본사 감사관이 온다. 그 전에 미래 수직농장 체험관에 재활용 화분 부품을 배달하고 와. 돌아오면 그때 얘기하지.', { cam: 'two:vernon:audrey', name: '감독관 버논', anim: 'point' });
  await d.line('audrey', '확인했습니다.', { cam: 'close:audrey', anim: 'yes' });
  d.hide();
  await UI.fade(true, 700);
  d.save('ch3-farm');
}

/* ================= 수직농장 체험관 ================= */
async function ch3Farm(d) {
  const s = d.state;
  await d.setMap(buildFarmHall, {
    audrey: { at: 'spawn', face: 0, motions: [...COMMON, 'pickup', 'carry', 'run', 'sad'] },
    staff: { model: 'npc5', name: '체험관 직원', at: 'staff', face: 0, motions: NPC },
    teacher: { model: 'npc6', name: '인솔 선생님', at: 'teacher', face: 0.4, motions: [...NPC, 'argue', 'point'] },
    olivia: { name: '카메라를 든 아이', at: 'olivia', face: Math.PI * 0.8, motions: ['idle', 'talk', 'look', 'sad', 'run', 'walk', 'kneel', 'kneeldown', 'standup', 'think'] },
    riam: { name: '전학생', at: 'riam', face: -Math.PI * 0.6, motions: ['idle', 'talk', 'look', 'run', 'walk', 'kneel', 'kneeldown', 'sad', 'think', 'no'] },
    broadcast: { model: 'npc2', name: '방송반 학생', at: 'broadcast', face: 0, motions: NPC },
    senior: { model: 'npc1', name: '영상 동아리 선배', at: 'senior', face: Math.PI, motions: NPC },
    kidA: { model: 'npc3', name: '체험학습 학생', at: 'kidA', face: 1.2, motions: NPC },
    kidB: { model: 'npc4', name: '체험학습 학생', at: 'kidB', face: -1.6, motions: NPC },
    farmbot: { robot: 'bitty', name: '양액 관리 로봇', tint: 0.33, at: 'farmbot', face: 0 },
    florist: { robot: 'bitty', name: '꽃 가게 로봇', tint: 0.9, at: 'florist', face: 0 },
    guide: { robot: 'bitty', name: '지형관 안내 로봇', tint: 0.12, at: 'riverGuide', face: Math.PI },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (s.flags.met_olivia) d.cast.olivia.displayName = '올리비아';
  if (s.flags.liam_revealed) { d.show('riam', false); }
  await UI.fade(false, 800);
  if (!s.flags.ch3_arrived) {
    d.cam({ pos: V(-1, 2.2, 17), look: V(0, 3.5, 8) });
    await UI.caption('뉴하람 미래 수직농장 · 세계 지형관', 2400);
    A.play('carry');
    await d.narr('(유리 지붕 아래로 층층이 쌓인 채소 탑이 분홍빛 생장등을 받고 있다. 어디선가 아이들 웃음소리가 들린다.)', { cam: { pos: V(2, 1.9, 9.6), look: V(-10, 2.4, -4) } });
    d.hide();
    await d.explore('안내 데스크에 화분 부품 배달하기', [{ id: 'desk', at: 'desk', label: '부품 건네기', main: true, end: true }]);
    d.place('audrey', 'desk', 'staff'); d.face('staff', 'audrey', true); d.look('staff', 'audrey'); A.play('idle');
    await d.line('staff', '아, 넥서스에서 오셨구나. 재활용 화분 부품 맞죠? 고마워요.', { cam: 'ots:audrey:staff', anim: 'talk' });
    await d.line('staff', '오늘은 중학교 체험학습이 있어서 좀 시끄러워요. 둘러보셔도 괜찮아요. 애들이 이것저것 물어볼지도 몰라요.', { anim: 'wave' });
    await d.line('audrey', '배달 완료. 출발 시각까지 41분 남았습니다.', { cam: 'close:audrey' });
    s.flags.ch3_arrived = true; d.save('ch3-farm');
  }
  const QS = ['c3q1', 'c3q3', 'c3q4', 'c3q5', 'c3q11', 'c3q12', 'c3q13', 'c3q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const meet = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const after = async () => {
    UI.setObjective('체험관 둘러보기', `${done()} / 8`);
    if (!s.flags.liam_revealed && done() >= 5) { UI.setExplore(false); await liamIncident(d); UI.setExplore(true); E.follow(); UI.setObjective('체험관 둘러보기', `${done()} / 8`); }
    if (done() >= 8) d.endExplore('all');
  };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('ad', 'ad', '정류장 광고판', 'c3q1', async () => { d.place('audrey', V(9.6, 0, 13.6), V(11.2, 1.3, 13.6)); d.cam({ pos: V(8.4, 1.6, 12.4), look: V(11.2, 1.3, 13.6) }); await d.narr('(정류장 유리벽에 커다란 광고가 붙어 있다. 키가 큰 아이 사진 아래 굵은 글씨.)'); await d.quiz('c3q1', '정류장 광고판'); await d.line('audrey', '근거 없는 단정. 광고 문구의 신뢰도: 낮음.', { cam: 'close:audrey' }); }),
    spot('broadcast', 'broadcast', '방송반 학생', 'c3q3', async () => { meet('broadcast', V(-1, 0, -1.8)); await d.line('broadcast', '저희 방송반은 오늘 체험학습을 카드 뉴스로 만들어서 학교 누리집에 올려요. 로봇 언니, 카드 뉴스가 뭔지 알아요?', { cam: 'ots:audrey:broadcast', anim: 'talk' }); await d.quiz('c3q3', '방송반 학생'); await d.line('broadcast', '오, 정확해요! 사진 잘 나오게 저 탑 앞에서 찍어야지.', { anim: 'wave' }); }),
    spot('senior', 'senior', '영상 동아리 선배', 'c3q4', async () => { meet('senior', V(6, 0, 4.0)); await d.line('senior', '후배들이 영상부터 찍겠다고 카메라만 들고 뛰어다녀. 순서가 있는데 말이야.', { cam: 'ots:audrey:senior', anim: 'think' }); await d.quiz('c3q4', '영상 동아리 선배'); await d.line('senior', '그렇지. 이야기판 없이 찍으면 편집할 때 울게 돼.', { anim: 'yes' }); }),
    spot('farmbot', 'farmbot', '양액 관리 로봇', 'c3q5', async () => { d.place('audrey', V(-4.5, 0, -7.0), 'farmbot'); d.face('farmbot', 'audrey', true); d.cam({ pos: V(-3.2, 1.6, -6.2), look: V(-4.5, 0.9, -8.4) }); await d.line('farmbot', '삐빅. 양액 분배 계산 중. 나누는 수가 분수라서 회로가 뜨거워요.', { name: '양액 관리 로봇' }); await d.quiz('c3q5', '양액 관리 로봇'); await d.line('farmbot', '분배 완료! 뿌리가 물을 빨아올리면 줄기를 지나 잎까지 가요. 삐빅.', { name: '양액 관리 로봇' }); }),
    spot('guide', 'riverGuide', '지형관 안내 로봇', 'c3q11', async () => { d.place('audrey', V(6, 0, -3.4), V(6, 1, -7)); d.face('guide', 'audrey', true); d.cam({ pos: V(7.8, 2.4, -2.6), look: V(6, 0.9, -7) }); await d.line('guide', '세계 지형관에 오신 것을 환영합니다! 이 모형은 큰 강과 그 주변 마을입니다.', { name: '지형관 안내 로봇' }); await d.quiz('c3q11', '지형관 안내 로봇'); }),
    spot('coast', 'coast', '해안 전시', 'c3q12', async () => { d.place('audrey', V(13, 0, -4.2), V(13, 1, -7)); d.cam({ pos: V(13, 2.6, -2.8), look: V(13, 0.8, -7) }); await d.narr('(한쪽은 진흙이 드러난 갯벌, 다른 쪽은 파라솔이 꽂힌 모래 해안이다.)'); await d.quiz('c3q12', '해안 전시'); }),
    spot('micro', 'micro', '현미경 체험 부스', 'c3q13', async () => { d.place('audrey', V(-3.6, 0, 5.2), V(-3.6, 1, 6.2)); d.cam({ pos: V(-2.2, 1.7, 4.2), look: V(-2.9, 1.3, 6.5) }); await d.narr('(현미경 옆 화면에 양파 표피 세포가 크게 떠 있다. 벽돌처럼 줄지어 있다.)'); await d.quiz('c3q13', '현미경 체험 부스'); }),
    spot('florist', 'florist', '꽃 가게 로봇', 'c3q14', async () => { d.place('audrey', V(-14.5, 0, 3.8), 'florist'); d.face('florist', 'audrey', true); d.cam({ pos: V(-13.2, 1.5, 2.8), look: V(-14.5, 1.1, 5.2) }); await d.line('florist', '어서 오세요! 꽃 이름표가 다 떨어져서 큰일이에요. 꽃의 각 부분이 하는 일을 다시 붙여 주실래요?', { name: '꽃 가게 로봇' }); await d.quiz('c3q14', '꽃 가게 로봇'); }),
  ];
  if (done() < 8) await d.explore('체험관 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / 8` });
  UI.setExplore(false); UI.setObjective('');
  if (!s.flags.liam_revealed) await liamIncident(d);
  await branchChoice(d);
}

/* ----- 리암 사건 ----- */
async function liamIncident(d) {
  const s = d.state, E = d.E, A = d.cast.audrey, O = d.cast.olivia, L = d.cast.riam, map = E.map;
  d.hide(); UI.setObjective('');
  if (!s.flags.met_olivia && !s.bonds.olivia) { s.bonds.olivia = 20; s.chapterStart.olivia = 20; }
  d.place('olivia', V(0.5, 0, 1.4), V(-6, 2, -4)); d.place('riam', V(2.6, 0, 3.0), 'olivia'); d.place('audrey', V(-3.2, 0, 3.6), 'olivia');
  d.place('kidA', V(-2.4, 0, 1.6), 'olivia'); d.place('kidB', V(3.4, 0, 0.6), 'olivia'); d.place('teacher', V(-2.4, 0, -0.8), 'olivia');
  O.play('look');
  d.cam({ pos: V(-4.4, 1.6, 6.2), look: V(0.5, 2.4, 1.2) });
  await d.narr('(아이들이 매달린 화분 틀 아래에 모여 있다. 카메라를 든 아이가 생장등 쪽을 올려다보며 셔터를 누른다.)');
  A.setFace({ surprised: 0.2 });
  await d.line('audrey', '…어젯밤, 순환센터 철망 너머의 카메라 플래시.', { cam: 'close:audrey' });
  A.setFace({});
  // 화분 틀이 흔들리며 작은 화분이 떨어지기 시작 → 피하기 게임
  UI.sfx('impact'); d.cam({ pos: V(-1.6, 1.2, 5.4), look: V(0.6, 3.6, 1.2) });
  await d.line('audrey', '경고. 상부 구조물 진동. 화분이 떨어집니다—!', { cam: 'close:audrey', emph: true });
  d.hide();
  const dg = await withMusic('tension', () => playDodge());
  s.mg.dodge = { stars: Math.max(s.mg.dodge?.stars || 0, dg.stars), seeds: dg.seeds };
  // 줄이 끊어짐
  d.hide(); playMusic('tension', { fade: 400 });
  UI.sfx('impact');
  const rig = map.rig; const y0 = rig.position.y; let t = 0, fell = false;
  d.cam({ pos: V(-1.6, 1.2, 5.4), look: V(0.6, 3.6, 1.2) });
  rig.rotation.z = 0.0;
  await new Promise(res => { const hook = dt => { t += dt; rig.rotation.z = Math.sin(t * 30) * 0.03 * Math.min(1, t * 2); if (t > 0.8) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  map.cables.forEach((c, i) => { if (i < 2) c.visible = false; });
  // 리암이 달려 나감
  L.play('run', 0.1); d.cam({ pos: V(4.6, 1.4, 5.0), look: V(1.2, 1.0, 1.6) });
  const from = L.root.position.clone(), to = V(0.9, 0, 2.3);
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 3.2; L.root.position.lerpVectors(from, to, Math.min(1, k)); rig.position.y = y0 - (y0 - 0.55) * Math.min(1, k * k); rig.rotation.z = Math.min(0.28, k * 0.28); rig.position.z = 1.2 - 0.2 * Math.min(1, k); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  O.root.position.set(-1.0, 0, 3.0); O.faceTowards(L.root.position, true); O.play('kneeldown'); L.faceTowards(O.root.position, true); L.play('kneel');
  UI.sfx('impact'); await UI.glitch(250);
  // 팔에서 불꽃
  const arm = L.vrm?.humanoid?.getNormalizedBoneNode('rightLowerArm');
  const sparkG = new THREE.Group(); const glow = new THREE.PointLight(0x6fd3ff, 6, 3, 2); sparkG.add(glow);
  const sparks = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x9fe8ff : 0xffffff })); sparkG.add(m); sparks.push({ m, v: V((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6), life: Math.random() }); }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8), new THREE.MeshBasicMaterial({ color: 0x6fd3ff })); core.rotation.z = Math.PI / 2; sparkG.add(core);
  E.scene.add(sparkG);
  const sparkHook = dt => { const p = arm ? arm.getWorldPosition(V(0, 0, 0)) : L.headPos(V(0, 0, 0)).add(V(0.2, -0.5, 0)); sparkG.position.copy(p); glow.intensity = 4 + Math.random() * 4; sparks.forEach(sp => { sp.life += dt * 1.6; if (sp.life > 1) { sp.life = 0; sp.m.position.set(0, 0, 0); sp.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6); } sp.m.position.addScaledVector(sp.v, dt * 0.6); sp.v.y -= dt * 3; }); };
  E.hooks.add(sparkHook);
  await d.line(null, '꺄악!', { name: '체험학습 학생', cam: { pos: V(2.6, 1.3, 5.4), look: V(0.2, 0.8, 2.4) } });
  d.cam({ pos: V(1.9, 0.9, 4.0), look: V(0.9, 0.7, 2.3) });
  await d.narr('(떨어진 화분 틀 아래, 전학생이 한쪽 무릎을 꿇고 있다. 찢어진 소매 사이로 푸른빛이 새어 나오고, 작은 불꽃이 튄다.)');
  A.setFace({ surprised: 0.3 });
  await UI.caption('신호 감지 · 휴머노이드 L-14 · 등록 정보: 비공개', 2600);
  await d.line('audrey', '…나와 같은 종류의 신호.', { emph: true, cam: 'xclose:audrey' });
  A.setFace({});
  await d.line('kidA', '야… 쟤 팔에서 빛 나…', { cam: { pos: V(-0.6, 1.6, 6.0), look: V(0.2, 1.0, 2.2) }, anim: 'look' });
  await d.line('kidB', '리암이… 로봇이었어?', { anim: 'no' });
  d.cast.riam.displayName = '리암';
  d.look('riam', 'olivia');
  await d.line('riam', '…괜찮아? 다친 데 없어?', { cam: { pos: V(-1.9, 1.0, 3.9), look: V(0.9, 0.9, 2.3) }, name: '리암' });
  // 리암이 달아남
  L.play('run'); d.hide();
  const lf = L.root.position.clone(), lt = V(-12, 0, -11);
  d.cam({ pos: V(3.4, 1.8, 6.2), look: V(-4, 1.0, -4) });
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 0.55; L.root.position.lerpVectors(lf, lt, Math.min(1, k)); L.faceTowards(lt, true); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  E.hooks.delete(sparkHook); E.scene.remove(sparkG); d.show('riam', false);
  O.play('standup');
  d.place('teacher', V(-1.6, 0, 3.0), 'audrey'); d.place('audrey', V(-2.8, 0, 4.0), 'teacher'); d.faceEach('audrey', 'teacher');
  await d.line('teacher', '다들 뒤로 물러서! …거기, 넥서스 로봇. 당신은 알 거 아니에요. 방금 그 애… 로봇이에요?', { cam: 'ots:audrey:teacher', anim: 'argue' });
  await d.narr('(아이들의 눈이 모두 오드리에게 쏠렸다. 카메라를 든 아이가 숨을 멈춘 채 오드리를 본다.)', { cam: { pos: V(-5.8, 1.6, 1.4), look: V(-2.6, 1.4, 4.0) } });
  const c = await d.choice('3B', '인솔 선생님에게 뭐라고 대답할까?', [
    { label: '사실대로 말한다 — "휴머노이드 신호가 맞습니다"', flag: 'liam_confirmed' },
    { label: '"모릅니다"라고 말한다', flag: 'audrey_first_lie' },
    { label: '대답하지 않고 리암이 간 쪽을 몸으로 가린다', flag: 'liam_covered' },
  ], { timer: 10, timeoutIndex: 2 });
  s.flags.liam_revealed = true;
  if (c.index === 0) {
    await d.line('audrey', '휴머노이드 신호가 맞습니다. 원칙 ③, 로봇임을 숨기지 않는다. 제 판단은 아닙니다. 사실입니다.', { cam: 'close:audrey' });
    await d.line('kidA', '진짜였어…', { anim: 'sad' });
    d.cast.olivia.setFace({ angry: 0.4 });
    await d.line('olivia', '…그걸 왜 다 들리게 말해요.', { cam: 'close:olivia', anim: 'no' });
    d.cast.olivia.setFace({});
    d.bond('olivia', -5);
  } else if (c.index === 1) {
    await d.line('audrey', '…모릅니다.', { cam: 'xclose:audrey' });
    await d.line('teacher', '…넥서스 로봇도 모른다면, 뭐. 다들 버스로 이동!', { cam: 'close:teacher', anim: 'think' });
    A.setFace({ sad: 0.2 });
    await d.line('audrey', '방금, 사실이 아닌 문장을 출력했습니다. …오류 보고: 없음.', { cam: 'xclose:audrey' });
    A.setFace({});
    d.bond('olivia', 8);
  } else {
    await d.narr('(오드리는 아무 말 없이 한 걸음 옮겨 섰다. 리암이 달려간 비상구가 오드리의 등 뒤로 가려졌다.)', { cam: { pos: V(-6, 1.6, 2.2), look: V(-2.8, 1.3, 4.0) } });
    await d.line('teacher', '…대답할 수 없다는 거군요. 다들 버스로 이동!', { cam: 'close:teacher', anim: 'no' });
    d.bond('olivia', 5);
  }
  // 올리비아와 첫 대화
  d.walk('teacher', V(2, 0, 9)); d.walk('kidA', V(1, 0, 9.4)); d.walk('kidB', V(3, 0, 9.4));
  d.place('olivia', V(-1.4, 0, 3.4), 'audrey'); d.faceEach('audrey', 'olivia');
  await d.line('olivia', '…어젯밤 순환센터에 있던 로봇 맞죠? 철망 너머에서 찍혔어요.', { cam: 'ots:audrey:olivia', anim: 'talk' });
  await d.line('audrey', '확인했습니다. 저는 AD-7. 오드리라고 불립니다.', { cam: 'close:audrey' });
  await d.line('olivia', '…올리비아예요.', { cam: 'close:olivia', name: '올리비아' });
  d.cast.olivia.displayName = '올리비아'; d.names.olivia = '올리비아'; s.flags.met_olivia = true;
  await d.line('olivia', '리암 찾으러 가야 해요. …그 애, 나 때문에 다쳤어요.', { cam: 'close:olivia', anim: 'sad' });
  d.hide(); d.cast.olivia.play('run'); d.walk('olivia', V(-12, 0, -11), { speed: 4.2, anim: 'run' }).then(() => d.show('olivia', false));
  await wait(1200);
  playMusic('day', { fade: 3000 });
  d.save();
}

/* ----- 🗺 갈림길 ----- */
async function branchChoice(d) {
  const s = d.state, E = d.E, A = d.cast.audrey;
  d.place('audrey', V(-5.6, 0, 13.6), V(-8, 1, 15.5)); A.play('idle');
  d.cam({ pos: V(-2.6, 1.6, 12.4), look: V(-6, 1.4, 14.6) });
  await UI.caption('오후 3시 12분. 출발 시각.', 2000);
  await d.line('audrey', '리암. L-14. 등록 정보 비공개. 그리고 나는… 무엇으로 만들어졌는가.', { cam: 'xclose:audrey' });
  await d.line('audrey', '내 코어 부품 기록을 확인해야 합니다. 기억 섬광의 출처가 그 안에 있을 가능성: 높음.', { cam: 'close:audrey' });
  await d.narr('(버논은 오늘 오후 "내 감시 아래에서 일하라"고 했다. 공식 기록은 그의 허락이 있어야 볼 수 있다. 하지만 본사 기록 보관소는 밤이면 순찰 드론만 남는다.)');
  const c = await d.choice('3A', '부품 기록을 어떻게 확인할까?', [
    { label: '감독관 조사에 협조한다 (버논의 감시 아래 공식 기록 열람)', flag: 'route3_qc' },
    { label: '밤에 몰래 기록 보관소로 들어간다', flag: 'route3_archive' },
  ]);
  if (c.index === 0) { await d.line('audrey', '조사에 협조합니다. 숨길 기록은 없습니다.', { cam: 'close:audrey' }); d.save('ch3-qc'); }
  else { A.setFace({ sad: 0.1 }); await d.line('audrey', '…오늘 밤, 기록 보관소. 규칙 위반 예상 수준: 높음.', { cam: 'xclose:audrey' }); A.setFace({}); d.save('ch3-archive'); }
  d.hide(); await UI.fade(true, 700);
}

/* ================= 🗺 ① 품질 검사 라인 (낮) ================= */
async function ch3QC(d) {
  const s = d.state;
  await d.setMap(buildQCLine, {
    audrey: { at: 'spawn', face: Math.PI, motions: [...COMMON, 'typing', 'sad', 'pickup'] },
    vernon: { at: 'vernon', face: 0, motions: ['idle', 'walk', 'talk', 'point', 'argue', 'think', 'yes', 'no', 'sad', 'sit'] },
    w1: { model: 'npc1', name: '빵을 든 직원', at: 'worker1', face: Math.PI, motions: NPC },
    w2: { model: 'npc2', name: '공을 든 직원', at: 'worker2', face: -Math.PI / 2, motions: NPC },
    w3: { model: 'npc4', name: '휴대폰을 보는 직원', at: 'worker3', face: Math.PI / 2, motions: NPC },
    w4: { model: 'npc3', name: '검사원', at: 'worker4', face: 0, motions: NPC },
  });
  const E = d.E, A = d.cast.audrey, Vn = d.cast.vernon; E.player = A;
  d.cast.w1.play('sit'); d.cast.w3.play('typing');
  await UI.fade(false, 800);
  if (!s.flags.ch3_qc_in) {
    await UI.caption('오후 4시. 넥서스 공장 · 품질 검사 라인.', 2200);
    d.faceEach('audrey', 'vernon');
    await d.line('vernon', '협조하겠다고? …로봇이 \'협조\'라는 말을 쓰는 건 처음 듣는군.', { cam: 'ots:audrey:vernon', name: '감독관 버논', anim: 'think' });
    await d.line('vernon', '감사관은 내일 아침으로 미뤄졌다. 오늘은 여기서 일해. 내 눈앞에서. 쉬는 시간엔 휴게실에 있고.', { cam: 'close:vernon', name: '감독관 버논', anim: 'point' });
    await d.line('audrey', '요청이 있습니다. 제 코어 부품 기록을 보고 싶습니다.', { cam: 'close:audrey' });
    await d.line('vernon', '…일 끝나면 내 방으로 와라. 공식 기록은 내 단말에서만 연다.', { cam: 'low:vernon', name: '감독관 버논' });
    d.hide(); d.walk('vernon', V(13.6, 0, -5.6)).then(() => { d.face('vernon', V(0, 0, 0)); });
    s.flags.ch3_qc_in = true; d.save();
  } else d.place('vernon', V(13.6, 0, -5.6), V(0, 0, 0));
  const QS = ['c3q2', 'c3q6', 'c3q7', 'c3q8', 'c3q9', 'c3q10'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('검사 라인 일과 · 휴게실 둘러보기', `${done()} / 6`); if (done() >= 6) d.endExplore('all'); };
  const meet = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('board', V(-13.6, 0, 7.8), '게시판의 전단', 'c3q2', async () => { d.place('audrey', V(-13.4, 0, 7.6), V(-13.4, 1.7, 8.8)); d.cam({ pos: V(-13.2, 1.7, 6.0), look: V(-12.8, 1.8, 8.8) }); await d.narr('(누군가 게시판에 휴먼 퍼스트 전단을 붙여 놓았다. 큼직한 붉은 글씨들.)'); await d.quiz('c3q2', '휴먼 퍼스트 전단'); await d.line('audrey', '사실과 제안은 남기고, 편견과 과장은 걸러 냅니다.', { cam: 'close:audrey' }); }),
    spot('news', V(-11.8, 0, 7.8), '사내 소식지', 'c3q8', async () => { d.place('audrey', V(-11.8, 0, 7.6), V(-12.4, 1.7, 8.8)); d.cam({ pos: V(-11.2, 1.7, 6.0), look: V(-12.4, 1.6, 8.8) }); await d.narr('(사내 소식지 한 귀퉁이에 직원 자녀 학교의 학급 대표 선거 기사가 실려 있다.)'); await d.quiz('c3q8', '선거 기사'); }),
    spot('bread', 'worker1', '빵을 든 직원', 'c3q6', async () => { meet('w1', V(-13.2, 0, 3.4)); await d.line('w1', '야간조 동료들이랑 나눠 먹으려고 빵을 샀는데… 몇 개씩 나눠야 공평하지?', { cam: 'ots:audrey:w1', anim: 'think' }); await d.quiz('c3q6', '빵을 든 직원'); await d.line('w1', '오, 분수로 딱 떨어지네. 고마워, 로봇 씨.', { anim: 'yes' }); }),
    spot('hoop', 'hoop', '공을 든 직원', 'c3q7', async () => { meet('w2', V(-10.4, 0, 3.2)); await d.line('w2', '쉬는 시간마다 저 미니 골대에 던지는데, 오늘 내 성공률 좀 계산해 줄래?', { cam: 'ots:audrey:w2', anim: 'talk' }); await d.quiz('c3q7', '공을 든 직원'); await d.line('w2', '나쁘지 않네! …너도 던져 볼래? 아, 원칙 ④. 낭비 금지였지.', { anim: 'wave' }); }),
    spot('phone', 'worker3', '휴대폰을 보는 직원', 'c3q9', async () => { meet('w3', V(-14.8, 0, 1.4)); await d.line('w3', '요즘 내 휴대폰은 "로봇이 일자리를 뺏는다" 영상만 추천해 줘. 다른 얘기는 하나도 안 나와.', { cam: 'ots:audrey:w3', anim: 'sad' }); await d.quiz('c3q9', '휴대폰을 보는 직원'); }),
    spot('tv', 'tv', '휴게실 뉴스', 'c3q10', async () => { d.place('audrey', V(-15.4, 0, 6.4), V(-16.8, 1.9, 6.4)); d.cam({ pos: V(-14.0, 1.7, 5.4), look: V(-16.8, 1.9, 6.4) }); await d.line(null, '…시민의 알 권리를 위해, 저희는 넥서스의 9년 전 사고 기록 공개를 계속 요구하겠습니다.', { name: '뉴스 기자' }); await d.quiz('c3q10', '신문 기자'); }),
  ];
  if (done() < 6) await d.explore('검사 라인 일과 · 휴게실 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / 6` });
  UI.setExplore(false);
  // 버논의 방
  await d.explore('감독관실로 가기', [{ id: 'office', at: 'office', label: '감독관실 들어가기', main: true, end: true }]);
  UI.setObjective('');
  d.place('audrey', V(13.2, 0, -5.4), 'vernon'); d.place('vernon', V(14.4, 0, -6.6), 'audrey'); d.faceEach('audrey', 'vernon');
  await d.line('vernon', '일은 깔끔하게 했더군. C 라인 검사원이 네 칭찬을 하던데.', { cam: 'ots:audrey:vernon', name: '감독관 버논' });
  d.cam({ pos: V(14.0, 1.4, -6.0), look: V(15.2, 0.95, -7.5) });
  await d.narr('(책상 위 액자에 크레파스 그림이 끼워져 있다. 커다란 사람과 네모난 로봇이 손을 잡고 있다.)');
  await d.line('audrey', '이 그림의 작성자를 묻습니다.', { cam: 'close:audrey' });
  await d.line('vernon', '…딸이 그렸다. 「아빠 공장의 로봇 친구」래. 학교 숙제로.', { cam: 'close:vernon', name: '감독관 버논', anim: 'think' });
  await d.line('vernon', '나도 15년 전엔 저 C 라인에서 불량을 세던 사람이었다. 그러다 로봇이 들어오고, 세는 사람에서 지켜보는 사람이 됐지.', { cam: 'close:vernon', name: '감독관 버논' });
  await d.line('vernon', '자. 앉아. 기록은 네가 직접 찾아라. 나는 옆에서 본다.', { cam: 'two:vernon:audrey', name: '감독관 버논', anim: 'point' });
  d.hide();
  d.place('audrey', V(14.4, 0, -6.9), V(14.4, 1, -7.7)); A.play('typing');
  const r = await withMusic('game', () => playRatio('qc'));
  s.mg.ratio = { stars: Math.max(s.mg.ratio?.stars || 0, r.stars), score: r.score, mistakes: r.mistakes }; d.save();
  A.play('idle'); d.place('vernon', V(13.6, 0, -6.6), 'audrey'); d.faceEach('audrey', 'vernon');
  await d.line('audrey', '부품 묶음 A-0. 원래 기체: 돌봄 로봇 **「도담」**. 9년 전 회수. …제 코어와 기억 모듈의 일부입니다.', { emph: true, cam: 'close:audrey' });
  d.cast.vernon.setFace({ surprised: 0.4 });
  await d.line('vernon', 'A-0…? 그 번호는 9년 전 화재 때 봉인된 기체다. 그게 왜 네 안에…', { emph: true, cam: 'close:vernon', name: '감독관 버논' });
  d.cast.vernon.setFace({});
  await d.narr('(버논이 화면을 끄고, 한참 동안 말없이 서 있었다.)', { cam: 'two:vernon:audrey' });
  await d.line('vernon', '…오늘 본 건 감사 보고서에 안 쓴다. 네 망설임 기록도 \'센서 지연\'으로 올리지.', { cam: 'close:vernon', name: '감독관 버논', anim: 'no' });
  await d.line('audrey', '사실과 다릅니다.', { cam: 'close:audrey' });
  await d.line('vernon', '알아. …내 딸 그림 속 로봇이 초기화되는 건 보기 싫어서 그런다. 가 봐.', { cam: 'close:vernon', name: '감독관 버논', anim: 'sad' });
  s.flags.vernon_trust = true; d.hide();
  await UI.fade(true, 700); d.save('ch3-bitty');
}

/* ================= 🗺 ② 기록 보관소 (밤, 잠입) ================= */
async function ch3Archive(d) {
  const s = d.state;
  await d.setMap(buildArchive, { audrey: { at: 'spawn', face: Math.PI / 2, motions: [...COMMON, 'typing', 'sad', 'run', 'kneel'] } });
  const E = d.E, A = d.cast.audrey, map = E.map; E.player = A;
  // 순찰 드론
  const drones = map.routes.map((route, i) => makeDrone(map, route, i));
  let checkpoint = map.points.spawn.clone(), caught = false, catches = s.flags.archive_catches || 0;
  const blocked = (a, b) => { const n = Math.ceil(a.distanceTo(b) / 0.3); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (map.colliders.some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3])) return true; } return false; };
  const droneHook = dt => {
    drones.forEach(dr => dr.update(dt));
    if (caught || !document.querySelector('.exploring')) return;
    const p = A.root.position;
    for (const dr of drones) {
      const dx = p.x - dr.pos.x, dz = p.z - dr.pos.z, dist = Math.hypot(dx, dz); if (dist > dr.range) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * dr.dir.x + dz * dr.dir.z) / (dist || 1)))); if (ang > dr.half && dist > 0.9) continue;
      if (blocked(V(dr.pos.x, 0, dr.pos.z), V(p.x, 0, p.z))) continue;
      caught = true; dr.alert(); onCaught(); break;
    }
  };
  const onCaught = async () => {
    catches++; s.flags.archive_catches = catches; UI.sfx('bad'); UI.setExplore(false);
    await UI.caption('순찰 드론에게 들켰다! 마지막 숨은 곳으로 돌아갑니다.', 1600);
    await UI.fade(true, 300); d.place('audrey', checkpoint, V(0, 0, 0)); A.play('idle'); drones.forEach(dr => dr.reset()); await UI.fade(false, 300);
    UI.setExplore(true); E.follow(true); caught = false;
  };
  E.hooks.add(droneHook);
  await UI.fade(false, 900);
  if (!s.flags.ch3_arch_in) {
    await UI.caption('밤 11시. 넥서스 본사 기록 보관소.', 2200);
    d.cam({ pos: V(-11.5, 1.2, 9.6), look: V(-4, 1.6, 4) });
    await d.narr('(통풍구 덮개가 소리 없이 열렸다. 서가 사이로 붉은 빛이 천천히 훑고 지나간다.)');
    await d.line('audrey', '순찰 드론 3대. 시야 각도 약 60도. 서가 뒤는 감지 불가.', { cam: 'close:audrey' });
    await d.line('audrey', '부품 이력 단말은 잠겨 있습니다. 비밀번호 조각이 보관소 곳곳의 문서에 흩어져 있을 가능성: 높음.', { cam: 'close:audrey' });
    s.flags.ch3_arch_in = true; d.save();
  }
  d.hide();
  const QS = ['c3q2', 'c3q6', 'c3q7', 'c3q8', 'c3q9', 'c3q10'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const code = ['7', '1', '4', '0', '2', '9'];
  const after = () => UI.setObjective('드론을 피해 문서 살피기 (빨간 빛을 피해요)', `${done()} / 6`);
  const spot = (id, label, q, run) => ({ id, at: map.points[id], label, after, enabled: () => !s.quiz[q]?.done, run: async () => { const p = map.points[id]; d.place('audrey', V(p.x, 0, p.z + (p.z > 0 ? -0.6 : 0.6)), V(p.x, 1, p.z)); A.play('kneel'); d.cam({ pos: V(p.x + 1.4, 1.5, p.z + (p.z > 0 ? -1.8 : 1.8)), look: V(p.x, 0.95, p.z) }); await run(); A.play('idle'); checkpoint = V(p.x, 0, p.z + (p.z > 0 ? -0.6 : 0.6)); UI.toast(`비밀번호 조각 발견: 「${code[QS.indexOf(q)]}」`); d.hide(); } });
  const hs = [
    spot('flyer', '압수된 전단 상자', 'c3q2', async () => { await d.narr('(「압수 물품 — 휴먼 퍼스트」 상자. 맨 위 전단에 비밀번호 조각이 적힌 쪽지가 붙어 있다.)'); await d.quiz('c3q2', '압수된 전단'); }),
    spot('paper', '옛 신문 철', 'c3q10', async () => { await d.narr('(9년 전 신문. 「넥서스 "돌봄 로봇 오작동이 화재 원인"」 — 기사 옆에 누군가 "확인 안 됨"이라고 적어 두었다.)'); await d.quiz('c3q10', '옛 신문 철'); }),
    spot('memo', '경비실 메모', 'c3q6', async () => { await d.narr('(경비원 책상 위 메모: "야간 경비 몫 빵 — 똑같이 나눌 것!")'); await d.quiz('c3q6', '경비실 메모'); }),
    spot('sports', '사내 체육대회 기록', 'c3q7', async () => { await d.narr('(작년 사내 체육대회 기록지. 농구 자유투 기록이 적혀 있다.)'); await d.quiz('c3q7', '체육대회 기록'); }),
    spot('vote', '사내 소식지 묶음', 'c3q8', async () => { await d.narr('(직원 자녀 학교 소식이 실린 사내 소식지. 학급 대표 선거 기사에 밑줄이 그어져 있다.)'); await d.quiz('c3q8', '선거 기사'); }),
    spot('tablet', '켜진 채 놓인 태블릿', 'c3q9', async () => { await d.narr('(경비원이 두고 간 태블릿에서 추천 영상이 끝도 없이 재생되고 있다. 모두 같은 주장, 같은 표정.)'); await d.quiz('c3q9', '추천 영상'); }),
  ];
  const term = { id: 'term', at: map.points.terminal, label: '부품 이력 단말', main: true, color: 0x5fe3c0, enabled: () => done() >= 6, end: true, run: async () => {} };
  if (done() < 6) await d.explore('드론을 피해 문서 살피기 (빨간 빛을 피해요)', [...hs.filter(h => h.enabled()), term], { count: `${done()} / 6` });
  if (done() >= 6 && !s.flags.ch3_arch_term) {
    UI.setObjective('부품 이력 단말로 가기');
    await d.explore('부품 이력 단말로 가기', [{ ...term, enabled: () => true }]);
  }
  E.hooks.delete(droneHook); UI.setObjective('');
  d.place('audrey', map.points.terminal, map.points.termLook); A.play('typing');
  d.cam({ pos: V(10.6, 1.8, 1.6), look: V(13.5, 1.3, 0) });
  await d.narr('(비밀번호 「714029」. 화면이 초록빛으로 열렸다.)');
  d.hide();
  const r = await withMusic('game', () => playRatio('archive'));
  s.mg.ratio = { stars: Math.max(s.mg.ratio?.stars || 0, r.stars), score: r.score, mistakes: r.mistakes }; s.flags.ch3_arch_term = true; d.save();
  A.play('idle');
  await d.line('audrey', '부품 묶음 A-0. 원래 기체: 돌봄 로봇 **「도담」**. 회수 사유… 지워진 글자 위에 「오작동」.', { emph: true, cam: 'close:audrey' });
  A.setFace({ sad: 0.2 });
  await d.line('audrey', '처음으로 규칙을 어기고 얻은 데이터. …그런데 이상합니다. 후회 패턴이 감지되지 않습니다.', { cam: 'xclose:audrey' });
  A.setFace({});
  drones.forEach(dr => dr.alert());
  UI.sfx('bad'); await UI.caption('경보! 보관소 단말 접속 감지.', 1600);
  await UI.fade(true, 400);
  s.flags.first_violation = true; s.flags.memory_ease = true;
  d.save('ch3-bitty');
}

function makeDrone(map, route, idx) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), new THREE.MeshStandardMaterial({ color: 0x2b313a, metalness: 0.7, roughness: 0.3 })); body.scale.y = 0.6; g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 24), new THREE.MeshStandardMaterial({ color: 0x55606b, metalness: 0.6 })); ring.rotation.x = Math.PI / 2; g.add(ring);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff3b3b }); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeM); eye.position.set(0, -0.04, 0.26); g.add(eye);
  const range = 5.2, half = 0.52;
  const fan = new THREE.Mesh(new THREE.CircleGeometry(range, 20, Math.PI / 2 - half, half * 2), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  fan.rotation.x = Math.PI / 2; const fanG = new THREE.Group(); fanG.add(fan); fanG.position.y = 0.03;
  map.group.add(g, fanG);
  let seg = 0, t = 0, pause = 0, alertT = 0;
  const pos = route[0].clone(); const dir = V(0, 0, 1);
  const st = { pos, dir, range, half,
    update(dt) {
      const a = route[seg], b = route[(seg + 1) % route.length]; const L = a.distanceTo(b) || 1;
      if (pause > 0) pause -= dt; else { t += dt * 1.55 / L; if (t >= 1) { t = 0; seg = (seg + 1) % route.length; pause = 0.9; } }
      pos.lerpVectors(a, b, Math.min(1, t));
      const want = b.clone().sub(a).normalize(); dir.lerp(want, Math.min(1, dt * 4)).normalize();
      g.position.set(pos.x, 2.2 + Math.sin(performance.now() / 400 + idx) * 0.08, pos.z); g.rotation.y = Math.atan2(dir.x, dir.z);
      fanG.position.set(pos.x, 0.03, pos.z); fanG.rotation.y = g.rotation.y;
      if (alertT > 0) { alertT -= dt; fan.material.opacity = 0.18 + Math.abs(Math.sin(alertT * 12)) * 0.3; } else fan.material.opacity = 0.18;
      ring.rotation.z += dt * 3;
    },
    alert() { alertT = 1.5; },
    reset() { seg = 0; t = 0; pause = 0.5; },
  };
  return st;
}

/* ================= 비티와 둘만의 대화 ================= */
async function ch3Bitty(d) {
  const s = d.state;
  const cooled = !!s.flags.bitty_cooled;
  if (cooled) {
    await d.setMap(buildColdRoom, { audrey: { at: V(0.9, 0, 1.2), face: Math.PI, motions: [...COMMON, 'kneel', 'sad'] }, bitty: { robot: 'bitty', name: '비티', at: V(0.2, 0, -1.2), face: 0.2 } });
  } else {
    await d.setMap(() => buildRecycleCenter({ mode: 'night' }), { audrey: { at: V(-8, 0, 6.4), face: Math.PI, motions: [...COMMON, 'kneel', 'sad'] }, bitty: { robot: 'bitty', name: '비티', at: V(-8, 0, 4.6), face: 0 } });
  }
  const E = d.E, A = d.cast.audrey, Bt = d.cast.bitty; E.player = A;
  d.faceEach('audrey', 'bitty');
  await UI.fade(false, 900);
  await UI.caption(cooled ? '그날 밤. 순환센터 냉각실.' : '그날 밤. 순환센터 폐기 보류 구역.', 2200);
  if (!cooled) { d.cam({ pos: V(-6.2, 1.5, 6.8), look: V(-8, 0.8, 4.6) }); await d.narr('(비티의 몸에 붉은 꼬리표가 달려 있다. 「폐기 보류 · 증거물」.)'); }
  A.play('kneel');
  await d.line('bitty', '오드리! 와 줬구나. 삐릭… 오늘 무슨 일 있었어? 너 표정이… 아, 너 표정 별로 없지.', { name: '비티', cam: cooled ? { pos: V(1.6, 1.0, 0.4), look: V(0.2, 0.6, -1.2) } : { pos: V(-6.8, 1.0, 5.8), look: V(-8, 0.6, 4.6) } });
  if (s.flags.route3_qc) {
    await d.line('audrey', '감독관의 조사에 협조했습니다. 질문에 모두 사실대로 답했습니다.', { cam: 'close:audrey' });
    if (s.flags.audrey_first_lie) {
      await d.line('audrey', '…정정합니다. 오늘 한 번, 사실이 아닌 말을 했습니다. 아이 한 명을 지키려고.', { cam: 'xclose:audrey' });
      await d.line('bitty', '그것까지 숨기지 않고 말하네. 넌 정말 이상한 로봇이야. …좋은 쪽으로. 삐릭.', { name: '비티', anim: 'yes' });
    } else await d.line('bitty', '다 사실대로? …넌 거짓말을 안 했구나. 그거, 나 오래 기억할 거야.', { name: '비티', anim: 'yes' });
    s.flags.bitty_honest = true; d.bond('bitty', 5);
  } else {
    await d.line('audrey', '본사 기록 보관소에 허가 없이 들어갔습니다.', { cam: 'close:audrey' });
    await d.line('bitty', '몰래 들어갔다고?! 오드리가 규칙을 어겼어! …삐릭, 혹시 나 때문이야?', { name: '비티', anim: 'no' });
    await d.line('audrey', '…아닙니다. 나 때문입니다.', { cam: 'xclose:audrey' });
  }
  await d.narr('(오드리의 처리 장치 안에서 한 단어가 몇 번이고 맴돈다. 「도담」.)', { cam: 'xclose:audrey' });
  const c = await d.choice('3C', '비티에게 「도담」 이야기를 할까?', [
    { label: '털어놓는다 — 내 코어가 「도담」의 부품이라는 것', flag: 'told_bitty_dodam' },
    { label: '아직은 혼자 간직한다', flag: 'kept_dodam' },
  ]);
  if (c.index === 0) {
    await d.line('audrey', '내 코어의 일부는 9년 전 회수된 돌봄 로봇, **「도담」**의 부품입니다. 기억 섬광은… 그 로봇의 기억일 가능성이 높습니다.', { emph: true, cam: 'close:audrey' });
    await d.line('bitty', '도담… 예쁜 이름이다.', { name: '비티' });
    await d.line('bitty', '그럼 넌 누군가의 기억을 지키고 있는 거네. 삐릭. 그건 고장이 아니라… 맡은 거야.', { emph: true, name: '비티', anim: 'thumbs' });
    d.bond('bitty', 8);
  } else {
    await d.line('audrey', '…아직 정리되지 않은 데이터입니다.', { cam: 'close:audrey' });
    await d.line('bitty', '괜찮아. 말하고 싶을 때 말해. 난 여기 있을게. …폐기만 안 되면.', { name: '비티' });
  }
  d.cam('xclose:audrey'); await wait(700);
  await UI.glitch(400);
  await UI.memoryFlash(s.flags.memory_ease ? MEMORY_2 : MEMORY_2.filter((_, i) => i !== 3));
  A.setFace({ sad: 0.25 });
  await d.line('audrey', '연기. 계단. 그리고 "이 아이 먼저". …누구의 목소리입니까.', { emph: true, cam: 'xclose:audrey' });
  if (s.flags.memory_ease) await d.line('audrey', '이번에는 더 선명합니다. 작은 손의 온도까지.', { cam: 'xclose:audrey' });
  A.setFace({});
  await d.line('bitty', '오드리, 또 멈췄어. …괜찮아?', { name: '비티', anim: 'no' });
  d.hide(); await UI.fade(true, 900);
  // 같은 시각, 토니의 수리점 (검은 화면 대신 실제 장면으로 보여 줌)
  await d.setMap(() => buildWorkshop({ mode: 'night' }), { tony: { at: V(-1.2, 0, -1.0), face: 0.4, motions: ['idle', 'sad', 'think', 'look', 'kneel'] } });
  d.cam({ pos: V(1.4, 1.5, 1.8), look: V(-1.2, 1.0, -1.0) });
  d.cast.tony.play('kneel');
  await UI.fade(false, 900);
  await UI.caption('같은 시각. 옛 주거구역의 작은 수리점.', 2400);
  d.cast.tony.play('idle'); await wait(900); d.cast.tony.play('sad');
  await UI.caption('토니가 땀에 젖은 채 잠에서 깼다. 연기, 계단, 그리고 누군가의 목소리.', 3200, { emph: true });
  await d.line('tony', '…또 그 꿈이야. 연기, 계단… "이 아이 먼저." 누가 한 말이었지?', { emph: true, cam: 'close:tony', anim: 'think' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-summary');
}

/* ================= 결산 ================= */
async function ch3Summary(d) {
  const s = d.state; d.save('ch3-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c3q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const st = s.mg.ratio?.stars || 0;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '3장 · 들켜버린 마음',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      s.flags.met_olivia ? { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0) } : { name: '올리비아', locked: true },
    ],
    quests: [
      { label: '주요 퀘스트 · 부품 추적', value: '★'.repeat(st) + '☆'.repeat(3 - st) },
      { label: '액션 · 흔들리는 온실', value: '★'.repeat(s.mg.dodge?.stars || 0) + '☆'.repeat(3 - (s.mg.dodge?.stars || 0)) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: AUDREY_FLOW_3, path: s.path, next: '4장으로',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch3-done');
}
