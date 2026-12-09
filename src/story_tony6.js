// 토니 6장 「폭풍의 밤」 — 일요일 밤 ~ 월요일 새벽. 오드리 6장과 같은 밤.
//  밤 9시 반 수리점에 물이 들어옴 → 올리비아를 빵집 아주머니와 대피소로 보냄
//  → 10시 물에 잠긴 옛 주거구역(구조대 본부 문항 4) → 액션 「고무보트 구조대」 → 물살에 휩쓸린 토니에게 내민 로봇의 손 ▶6A
//  → 10시 40분 드론이 지붕 위 아이를 구하는 모습(오드리) → 11시 50분 돔 체육관 대피소(문항 8) → 소문 ▶6B
//  → 주요 퀘스트 「대피소 발전기 살리기」 → 새벽 5시 라디오: 리셋을 오늘 정오로 앞당김 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop } from './maps4.js';
import { buildShelter } from './maps6.js';
import { playBoat } from './mg_boat.js';
import { playGenerator } from './mg_generator.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'pickup', 'carry', 'sit', 'wave', 'run'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sad'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const AUD = ['idle', 'walk', 'talk', 'look', 'think', 'sad', 'yes', 'no'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const TONY6_FLOW = [
  { id: '6A', label: '물살 속에서 내민 손', options: [{ label: '로봇의 손을 잡는다' }, { label: '뿌리치고 혼자 오른다' }] },
  { id: '6B', label: '대피소의 소문', options: [{ label: 'AD-7 편을 든다' }, { label: '가만히 있는다' }] },
];
export const TONY6_SCENES = ['ch6-start', 'ch6-flood', 'ch6-shelter', 'ch6-dawn', 'ch6-summary', 'ch6-done'];

export async function runTony6(d, at, IDX) {
  if (at() <= IDX['ch6-start']) await shopFlood(d);
  if (at() <= IDX['ch6-flood']) await flood(d);
  if (at() <= IDX['ch6-shelter']) await shelter(d);
  if (at() <= IDX['ch6-dawn']) await dawn(d);
  if (at() <= IDX['ch6-summary']) await summary(d);
}

/* ---------- 밤 9시 반: 수리점에 물이 들어옴 ---------- */
async function shopFlood(d) {
  const s = d.state; d.save('ch6-start');
  s.chapterStart = { ...s.bonds };
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    tony: { at: V(-0.4, 0, 2.2), face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: V(0.8, 0, 2.4), face: Math.PI, motions: OLIVIA_M },
    baker: { model: 'npc6', name: '빵집 아주머니', at: V(0.2, 0, 3.4), face: Math.PI, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  // 바닥에 스며드는 물
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ color: 0x4e4a3a, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.02; E.map.group.add(water);
  let wl = 0.02; const rise = dt => { wl = Math.min(0.14, wl + dt * 0.01); water.position.y = wl; }; E.hooks.add(rise);
  await UI.titleCard('폭풍의 밤', '토니 6장');
  playMusic('storm_t5', { fade: 1200 });
  d.show('baker', false);
  d.place('tony', V(-0.6, 0, 2.0), V(1.0, 0, 2.2)); d.place('olivia', V(0.9, 0, 2.2), 'tony');
  const camA = { pos: V(-0.2, 1.55, -0.6), look: V(0.2, 1.2, 2.4) }, camT = { pos: V(0.6, 1.6, 1.1), look: V(-0.6, 1.45, 2.0) }, camO = { pos: V(-0.2, 1.55, 1.3), look: V(0.9, 1.4, 2.2) };
  d.cam(camA);
  await UI.fade(false, 900);
  UI.sfx?.('thunder');
  await UI.caption('밤 9시 반. 문틈으로 흙탕물이 스며들기 시작했다.', 2600);
  await d.line('olivia', '삼촌! 물이 계속 들어와!', { cam: camO, anim: 'point' });
  await d.line('tony', '중요한 건 2층으로. 녹음기, 엄마 상자, 네 카메라.', { cam: camT, anim: 'talk' });
  d.show('baker', true); d.place('baker', V(0.2, 0, 3.0), 'tony');
  await d.line('baker', '토니 씨! 강둑 쪽이 넘쳤대요. 애들은 하람 초등학교 돔 체육관으로 먼저 가래요!', { cam: camA, anim: 'argue' });
  await d.line('tony', '올리비아, 아주머니 따라 대피소로 가. 삼촌은 골목 사람들 데리고 갈게.', { cam: camT, anim: 'talk', emph: true });
  await d.line('olivia', '또 혼자 남으려고? …꼭 와. 이번엔 진짜 약속이야.', { cam: camO, anim: 'sad', emph: true });
  await d.line('tony', '창고에 고무보트 있잖아. 금방 간다.', { cam: camT, anim: 'yes' });
  d.show('olivia', false); d.show('baker', false);
  E.hooks.delete(rise);
  d.hide(); await UI.fade(true, 700);
  d.save('ch6-flood');
}

/* ---------- 밤 10시: 물에 잠긴 옛 주거구역 ---------- */
async function flood(d) {
  const s = d.state; d.save('ch6-flood');
  await UI.fade(true, 0);
  const people = [
    { id: 'kid', name: '블록 가게 집 아이', x: -27, z: -6.0 },
    { id: 'pharm', name: '약국 약사', x: -4.6, z: -6.1 },
    { id: 'grocer', name: '골목 가게 사장님', x: 9.5, z: 6.0 },
    { id: 'kang', name: '강 씨', x: 25.0, z: 6.0 },
  ];
  await d.setMap(() => buildOldTown({ mode: 'flood' }), {
    tony: { at: V(-9, 0, 4.2), face: Math.PI, motions: TONY },
    rescuer: { model: 'npc6', name: '구조대원', at: V(-11.0, 0, -5.4), face: 0, motions: NPC },
    trafficbot: { robot: 'bitty', name: '교통정리 로봇', tint: 0.1, at: V(-15.4, 0, -5.8), face: 0 },
    cleaner: { robot: 'bitty', name: '청소 로봇', tint: 0.55, at: V(-8.0, 0, -5.8), face: 0 },
    kid: { model: 'npc3', name: '블록 가게 집 아이', at: V(-27, 0, -6.0), face: 0, motions: NPC },
    pharm: { model: 'npc5', name: '약국 약사', at: V(-4.6, 0, -6.1), face: 0, motions: NPC },
    grocer: { model: 'npc4', name: '골목 가게 사장님', at: V(9.5, 0, 6.0), face: Math.PI, motions: NPC },
    kang: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(25.0, 0, 6.0), face: Math.PI, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('flood_t6', { fade: 1200 });
  d.place('tony', V(-11.4, 0, -3.6), 'rescuer'); d.faceEach('rescuer', 'tony');
  d.cam({ pos: V(-8.6, 1.8, -1.6), look: V(-11.8, 1.4, -5.6) });
  await UI.fade(false, 900);
  await UI.caption('밤 10시. 물에 잠긴 옛 주거구역. 구조대 임시 본부.', 2600);
  await d.line('rescuer', '구조 보트가 모자라요. 문 앞에서 손 흔드는 분들이 아직 넷이에요!', { cam: 'ots:tony:rescuer', anim: 'argue' });
  await d.line('tony', '수리점 창고에 고무보트가 있어요. 이 골목은 눈 감고도 다녀요.', { cam: 'ots:rescuer:tony', anim: 'talk' });
  // 구조대 본부 문항 4
  const QS = ['c6q4', 'c6q5', 'c6q11', 'c6q12'];
  if (!QS.every(q => s.quiz[q]?.done)) {
    await d.line('rescuer', '출발 전에 몇 가지만. 대화방에 이상한 글이 돌아요.', { anim: 'talk' });
    await d.quiz('c6q4', '구조대원', { npc: '구조대원' });
    await d.line('rescuer', '모래주머니도 다시 쌓아야 해요. 계산 좀 도와줘요.', { anim: 'point' });
    await d.quiz('c6q5', '구조대원', { npc: '구조대원' });
    await d.quiz('c6q11', '구조대원', { npc: '구조대원' });
    d.place('tony', V(-14.2, 0, -4.4), 'trafficbot'); d.face('trafficbot', 'tony', true);
    await d.line('trafficbot', '삐빅. 물살 속도 측정 중. 보트로 이동 시 주의 사항을 확인하십시오.', { cam: { pos: V(-13.4, 1.4, -3.4), look: V(-15.4, 0.7, -5.8) } });
    await d.quiz('c6q12', '교통정리 로봇', { npc: '교통정리 로봇' });
  }
  if (s.flags.t4_listen || s.flags.t5_door_open) await d.narr('(본부 옆 드론 출동 대기 상자. 저 드론을 누가 조종하게 될지, 토니는 아직 몰랐다.)');
  await d.line('tony', '네 명. 한 번에 한 명씩. 가자.', { cam: 'close:tony', anim: 'argue', emph: true });
  d.hide();
  if (!s.mg.boat || s.mg.boat.stars < 2) {
    const r = await withMusic('boat_t6', () => playBoat(d, { people }));
    s.mg.boat = { stars: Math.max(s.mg.boat?.stars || 0, r.stars), hits: r.hits }; d.save();
  }
  playMusic('flood_t6', { fade: 800 });
  // 구조된 이웃들
  people.forEach((p, i) => { d.show(p.id, true); d.place(p.id, V(-13.6 + i * 0.9, 0, -6.6), V(-12, 0, -3)); });
  d.place('tony', V(-12.0, 0, -4.0), 'kang'); d.faceEach('kang', 'tony');
  await d.line('kang', '…토니 씨. 고마워요. 로봇 반대 외치던 날 그대로 물에 빠질 뻔했네.', { cam: 'ots:tony:kang', anim: 'sad' });
  // ▶ 6A 내민 로봇의 손
  await UI.caption('공구 상자를 가지러 마지막으로 수리점 쪽으로 가던 길.', 2200);
  d.place('tony', V(-3.4, 0, -1.4), V(3, 0, -2.6)); T.play('look');
  d.cam({ pos: V(-6.2, 2.2, 1.4), look: V(-2.6, 0.6, -1.8) });
  UI.sfx?.('bad');
  await d.narr('(발밑이 꺼졌다. 맨홀 뚜껑이 떠내려간 자리. 물살이 토니를 감전 구역 쪽으로 끌어당긴다.)', { emph: true });
  d.place('cleaner', V(-4.4, 0, -2.4), 'tony'); d.face('cleaner', 'tony', true);
  await d.line('cleaner', '삐빅! 토니 씨! 제 팔을 잡으십시오. 충전 전선… 토니 씨가 이어 준 그 전선, 아직 튼튼합니다.', { cam: { pos: V(-3.0, 1.2, -0.4), look: V(-4.2, 0.6, -2.3) }, emph: true });
  const c = await d.choice('6A', '물살 속에서 로봇이 손을 내밀었다. 토니는…', [
    { label: '로봇의 손을 잡는다.', flag: 't6_took_hand' },
    { label: '뿌리치고 혼자 기어오른다. "로봇 도움은 필요 없어."', flag: 't6_refused' },
  ]);
  if (c.index === 0) {
    await d.narr('(차갑고 단단한 손. 토니가 고쳐 준 바로 그 팔이 토니를 물 밖으로 끌어냈다.)', { emph: true });
    await d.line('tony', '…고맙다. 진짜로.', { cam: 'close:tony', anim: 'yes', emph: true });
    await d.line('cleaner', '「고맙다」를 기록합니다. 사람이 고쳐 준 것도, 사람을 구한 것도 처음입니다.', { anim: 'yes' });
    d.bond('robots', 8);
  } else {
    await d.narr('(토니는 로봇의 팔을 밀어내고 전봇대를 붙잡았다. 손바닥이 찢어졌지만 혼자 올라왔다.)');
    await d.line('cleaner', '…알겠습니다. 다치셨습니다. 구조대 본부에 알리겠습니다.', { anim: 'sad' });
    await d.line('tony', '……. 왜 끝까지 날 따라오는 거야.', { cam: 'close:tony', anim: 'no' });
    d.bond('robots', 1);
  }
  // 10시 40분: 지붕 위 아이를 드론이 구함 (오드리 6장)
  await UI.caption('밤 10시 40분.', 1400);
  d.cam({ pos: V(-12, 1.4, -2.0), look: V(4, 7, 6) });
  await d.line(null, '여기요! 지붕에 아이가 있어요!', { name: '지붕 위 손전등' });
  await d.narr('(구조대 본부의 드론이 빗속으로 떠올랐다. 조종기를 든 것은 구조대원이 아니었다. 넥서스 작업복, AD-7.)', { emph: true });
  if (s.flags.t4_listen) await d.line('tony', '…저 녀석. 로봇이 드론을 조종해서 사람을 구하네.', { cam: 'close:tony', anim: 'look' });
  else await d.line('tony', '…저 녀석. 다시 오지 말라고 했는데.', { cam: 'close:tony', anim: 'look' });
  d.hide(); await UI.fade(true, 800);
  d.save('ch6-shelter');
}

/* ---------- 밤 11시 50분: 돔 체육관 대피소 ---------- */
async function shelter(d) {
  const s = d.state; d.save('ch6-shelter');
  await UI.fade(true, 0);
  await d.setMap(buildShelter, {
    tony: { at: 'tony', face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: 'olivia', face: 0, motions: OLIVIA_M },
    audrey: { name: 'AD-7', at: V(1.6, 0, 6.2), face: Math.PI, motions: AUD },
    chief: { model: 'npc6', name: '대피소 반장', at: 'speaker', face: 0, motions: NPC },
    blanket: { model: 'npc5', name: '담요를 나누는 대피소 직원', at: 'blanket', face: Math.PI / 2, motions: NPC },
    manager: { model: 'npc4', name: '돔 체육관 관리인', at: 'manager', face: -Math.PI / 2, motions: NPC },
    placebot: { robot: 'bitty', name: '배치 안내 로봇', tint: 0.4, at: 'placement', face: Math.PI / 2 },
    rumor: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(-2.4, 0, 3.0), face: 0, motions: NPC },
  });
  const E = d.E, T = d.cast.tony, P = E.map.points; E.player = T;
  { const c = d.cast.chief.root; c.position.y = 0.3; }
  playMusic('shelter_t6', { fade: 1200 });
  d.show('audrey', false); d.show('rumor', false);
  d.place('tony', V(0, 0, 10.6), V(0, 0, 0));
  d.cam({ pos: V(2.0, 2.2, 12.0), look: V(0, 1.2, 0) });
  await UI.fade(false, 900);
  await UI.caption('밤 11시 50분. 하람 초등학교 돔 체육관 · 임시 대피소.', 2600);
  d.place('olivia', V(0.9, 0, 9.4), 'tony'); d.faceEach('tony', 'olivia');
  await d.line('olivia', '삼촌! …왔네. 진짜 왔네.', { cam: 'ots:tony:olivia', anim: 'talk', emph: true });
  await d.line('tony', '약속했잖아. 골목 사람들도 다 왔다.', { cam: 'ots:olivia:tony', anim: 'yes' });
  if (s.path['6A'] !== 1) await d.line('olivia', '…그 손, 어떻게 빠져나왔어? 다들 로봇이 삼촌을 끌어냈다던데.', { cam: 'close:olivia', anim: 'think' });
  else await d.line('olivia', '손이 왜 그래! 피 나잖아. …혼자 또 무리했지.', { cam: 'close:olivia', anim: 'sad' });
  d.place('olivia', 'olivia', V(0, 0, 0));
  // 대피소 문항 8
  const QS = ['c6q1', 'c6q2', 'c6q3', 'c6q6', 'c6q7', 'c6q8', 'c6q9', 'c6q10'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = async () => { UI.setObjective('대피소 둘러보기', `${doneCount()} / ${QS.length}`); if (doneCount() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const meet = who => { const p = d.cast[who].root.position; const dx = -p.x, dz = -p.z, L = Math.hypot(dx, dz) || 1; d.place('tony', V(p.x + dx / L * 1.2, 0, p.z + dz / L * 1.2), who); d.face(who, 'tony'); };
  const hs = [
    spot('chief', V(0, 0, -8.6), '대피소 반장 (확성기)', ['c6q1'], async () => {
      d.place('tony', V(0, 0, -8.4), V(0, 1, -10.4));
      await d.line('chief', '여러분, 진정하세요! 이 대피소는 100% 안전합니다! …제가 그렇게 느낍니다!', { cam: { pos: V(1.4, 1.6, -7.6), look: V(0, 1.9, -10.4) }, anim: 'argue' });
      await d.quiz('c6q1', '대피소 확성기', { npc: '대피소 확성기' });
    }),
    spot('blanket', 'blanket', '담요를 나누는 대피소 직원', ['c6q6'], async () => { meet('blanket'); await d.line('blanket', '담요 천을 사람 수대로 잘라야 해요. 젖은 사람이 너무 많아요.', { cam: 'ots:tony:blanket', anim: 'talk' }); await d.quiz('c6q6', '담요를 나누는 대피소 직원', { npc: '담요를 나누는 대피소 직원' }); }),
    spot('manager', 'manager', '돔 체육관 관리인', ['c6q7', 'c6q8'], async () => {
      meet('manager');
      await d.line('manager', '이 체육관은 바닥이 동그래요. 안전 띠를 둘레에 둘러야 하는데….', { cam: 'ots:tony:manager', anim: 'think' });
      await d.quiz('c6q7', '돔 체육관 관리인', { npc: '돔 체육관 관리인' });
      await d.quiz('c6q8', '돔 체육관 관리인', { npc: '돔 체육관 관리인' });
    }),
    spot('placebot', 'placement', '배치 안내 로봇', ['c6q9', 'c6q10'], async () => {
      meet('placebot');
      await d.line('placebot', '삐빅. 구역별 인원을 다시 배치합니다. 붐비는 곳을 계산해 주십시오.', { cam: { pos: V(-6.6, 1.3, 6.0), look: V(-7.8, 0.7, 5.0) } });
      await d.quiz('c6q9', '배치 안내 로봇', { npc: '배치 안내 로봇' });
      await d.line('placebot', '구호 단체 지도도 보시겠습니까?', {});
      await d.quiz('c6q10', '구호 단체 지도', { npc: '구호 단체 지도' });
    }),
    spot('olivia', 'olivia', '올리비아 (휴대폰)', ['c6q2', 'c6q3'], async () => {
      meet('olivia');
      await d.line('olivia', '반 단체방에 「둑 무너지는 영상」이 돌아. 진짜 우리 동네야?', { cam: 'ots:tony:olivia', anim: 'talk' });
      await d.quiz('c6q2', '올리비아의 휴대폰', { npc: '올리비아의 휴대폰' });
      await d.line('olivia', '배터리 20%. 리암한테 연락 올지도 모르는데….', { anim: 'sad' });
      await d.quiz('c6q3', '올리비아의 휴대폰', { npc: '올리비아의 휴대폰' });
    }),
  ];
  UI.setObjective('대피소 둘러보기', `${doneCount()} / ${QS.length}`);
  if (doneCount() < QS.length) await d.explore('대피소 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // ▶ 6B 소문
  d.show('audrey', true); d.place('audrey', V(1.6, 0, 6.2), V(0, 0, 0)); d.show('rumor', true); d.place('rumor', V(-0.4, 0, 5.6), 'audrey');
  d.place('tony', V(-1.8, 0, 7.8), 'audrey');
  await d.line('rumor', '저 사람, 넥서스 로봇이에요! 로봇들이 둑을 무너뜨렸대요! 단체방에 다 돌아요!', { cam: { pos: V(-2.6, 1.6, 8.6), look: V(0.6, 1.4, 5.8) }, anim: 'point', emph: true });
  await d.narr('(사람들이 AD-7에게서 물러섰다. 누군가 아이를 끌어안았다.)');
  const c = await d.choice('6B', '토니는…', [
    { label: 'AD-7 앞에 선다. "확인도 안 한 소문이에요. 이 로봇이 오늘 밤 드론으로 지붕 위 아이를 구했어요."', flag: 't6_defend' },
    { label: '가만히 있는다. 아직은, 누구 편도 들 수 없다.', flag: 't6_silent' },
  ]);
  if (c.index === 0) {
    d.place('tony', V(0.6, 0, 5.4), 'rumor');
    await d.line('tony', '나는 9년 동안 로봇을 미워한 사람이에요. 그런 내가 봤어요. 이 로봇이 빗속에서 우리 동네 아이를 구했어요.', { cam: 'close:tony', anim: 'argue', emph: true });
    await d.line('rumor', '…토니 씨가 그렇게 말하면. 그 영상, 확인은 안 했어요. 미안합니다. 오늘 밤 나를 건져 준 것도 토니 씨였죠.', { cam: 'close:rumor', anim: 'sad' });
    await d.line('audrey', '토니 씨…. 「고맙다」를 기록합니다. 오늘 받은 것 중, 가장 무겁습니다.', { cam: 'close:audrey', anim: 'yes', emph: true });
    d.bond('audrey', 8); d.bond('robots', 4); d.bond('olivia', 3);
  } else {
    await d.narr('(토니는 입을 열지 못했다. 그때 드론이 구한 아이의 형이 앞으로 나섰다. "우리 동생을 구한 드론, 저 로봇이 조종했어요!")');
    await d.line('rumor', '…그, 그래요? 미안합니다.', { cam: 'close:rumor', anim: 'sad' });
    await d.line('tony', '……. (아이도 말하는 걸, 나는 왜 못 했지.)', { cam: 'close:tony', anim: 'sad' });
    d.bond('audrey', 1);
  }
  d.show('rumor', false);
  // 발전기 정지 → 주요 퀘스트
  UI.sfx?.('alarm');
  await UI.caption('자정. 발전기가 멈췄다. 비상등이 깜빡인다.', 2200, { emph: true });
  d.place('tony', V(-2.0, 0, 9.0), P.generator); d.place('audrey', V(-1.4, 0, 10.6), P.generator);
  await d.line(null, '의료 구역! 산소 발생기가 꺼지기 직전이에요! 할머니 한 분이….', { name: '자원봉사자 (멀리서)' });
  await d.line('audrey', '제 배터리를 나누면 산소 발생기 한 대는 돌릴 수 있습니다.', { cam: 'ots:tony:audrey', anim: 'talk' });
  await d.line('tony', '너 그러다 꺼져. 발전기는 내가 고친다. 이건 내 일이야. …옆에서 불빛이나 비춰.', { cam: 'ots:audrey:tony', anim: 'argue', emph: true });
  d.hide();
  if (!s.mg.generator || s.mg.generator.stars < 2) {
    const r = await withMusic('gen_t6', () => playGenerator());
    s.mg.generator = { stars: Math.max(s.mg.generator?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  }
  playMusic('shelter_t6', { fade: 800 });
  await d.line('audrey', '산소 발생기, 다시 돌아갑니다. …토니 씨는 고치는 사람이군요. 사람도, 로봇도, 발전기도.', { cam: 'close:audrey', anim: 'yes', emph: true });
  d.bond('audrey', 4); d.bond('robots', 3);
  await UI.memoryFlash?.([{ art: 'heat', t: '붉게 달아오른 둥근 탱크.' }, { art: 'stairs', t: '계단. 그리고 「도담아— 이 아이 먼저!」' }], { music: 'dream_t1', ms: 2200 });
  await d.line('audrey', '…방금, 발전기 소리에 기억이 하나 돌아왔습니다. 둥근 탱크. 계단.', { cam: 'close:audrey', anim: 'think' });
  await d.line('tony', '하람 타워 아래층 배터리 저장소. 둥근 탱크였어. …엘라 녹음에도 그 이름이 나와. 「도담」.', { cam: 'close:tony', anim: 'think', emph: true });
  d.hide(); await UI.fade(true, 800);
  d.save('ch6-dawn');
}

/* ---------- 새벽 5시: 리셋을 오늘 정오로 ---------- */
async function dawn(d) {
  const s = d.state; d.save('ch6-dawn');
  if (!d.cast.audrey || !d.E.map.points.generator) {
    await d.setMap(buildShelter, { tony: { at: 'tony', face: Math.PI, motions: TONY }, audrey: { name: 'AD-7', at: 'bitty', face: Math.PI, motions: AUD }, olivia: { name: '올리비아', at: 'olivia', face: 0, motions: OLIVIA_M } });
  }
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('resolve_t6', { fade: 1200 });
  d.place('tony', V(-1.6, 0, 9.4), V(0, 0, 0)); d.place('audrey', V(-0.4, 0, 9.8), 'tony'); d.show('olivia', true); d.place('olivia', V(-2.8, 0, 8.6), 'tony');
  d.cam({ pos: V(0.8, 1.6, 11.6), look: V(-1.4, 1.3, 9.2) });
  await UI.fade(false, 900);
  await UI.caption('새벽 5시. 빗소리가 잦아들었다.', 2200);
  await d.line(null, '속보입니다. 넥서스는 휴머노이드 일괄 리셋을 **오늘 정오**로 앞당긴다고 밝혔습니다. 장소는 넥서스 본사 지하 시설….', { name: '라디오', emph: true });
  await d.line('tony', '본사 지하. B-7. …9년 전 그 배터리 저장소를 굴리던 바로 그 회사네.', { cam: 'close:tony', anim: 'think', emph: true });
  await d.line('audrey', '리셋되기 전에, 9년 전 그날을 끝까지 기억해 내겠습니다.', { cam: 'close:audrey', anim: 'talk' });
  await d.line('olivia', '리암도 그 명단에 있어. 삼촌, 우리…', { cam: 'close:olivia', anim: 'sad' });
  await d.line('tony', '본사로 간다. 빅터 강한테 직접 물어볼 거다. 그날 정말 무슨 일이 있었는지.', { cam: 'close:tony', anim: 'argue', emph: true });
  d.hide(); await UI.fade(true, 900);
  d.save('ch6-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch6-summary');
  const qs = Array.from({ length: 12 }, (_, i) => 'c6q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 6장 · 폭풍의 밤',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 대피소 발전기 살리기', value: stars(s.mg.generator?.stars) },
      { label: '액션 · 고무보트 구조대', value: stars(s.mg.boat?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: d.flow || [], path: s.path, next: '7장 · 9년 전 그날 (준비 중)',
  });
  await UI.titleCard('9년 전 그날', '토니 7장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch6-done');
}
