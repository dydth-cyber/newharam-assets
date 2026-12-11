// 토니 · 오프닝 「꺼지지 않는 꿈」 + 1장 「순환하는 도시」
// 오프닝: 9년째 같은 악몽(기억 조각) → 새벽의 수리점 둘러보기(이동 연습) → 올리비아와 아침, 과학 숙제(문항 2) → ▶O1 "오늘 왜 일찍 나가?"
// 1장: 순환센터 마지막 출근 — 신입 AD-7(오드리) 인수인계 ▶1A, 분류장(문항 2), 낡은 라디오 ▶1B,
//      주요 퀘스트 「적재 퍼즐」(직육면체 겉넓이·부피) → 작별 인사 겸 센터 둘러보기(문항 10) → 액션 「마지막 지게차 운행」 → 노을의 정문 ▶1C 공구 상자 → 결산
import { THREE } from './engine.js';
import { buildRecycleCenter, buildOldTown } from './maps.js';
import { buildJobCenter } from './maps9.js';
import { playCircuit } from './mg_circuit.js';
import { playScooter } from './mg_scooter.js';
import { buildWorkshop } from './maps4.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';
import { playIntro } from './intro.js';
import { playLoading } from './mg_loading.js';
import { playForklift } from './mg_forklift.js';
import { runTony3, TONY3_FLOW, TONY3_SCENES } from './story_tony3.js';
import { runTony4, TONY4_FLOW, TONY4_SCENES } from './story_tony4.js';
import { runTony5, TONY5_FLOW, TONY5_SCENES } from './story_tony5.js';
import { runTony6, TONY6_FLOW, TONY6_SCENES } from './story_tony6.js';
import { runTony7, TONY7_FLOW, TONY7_SCENES } from './story_tony7.js';
import { runTony8, TONY8_FLOW, TONY8_SCENES } from './story_tony8.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sadwalk', 'look', 'pickup', 'carry', 'sit', 'wave', 'run', 'typing'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const AUD = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'pickup', 'typing'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const TONY_FLOW = [
  { id: 'O1', label: '"오늘 왜 일찍 나가?"', options: [{ label: '사실대로' }, { label: '"별일 없어"' }, { label: '말없이 머리를 쓰다듬음' }] },
  { id: '1A', label: '내 자리를 가져갈 신입', options: [{ label: '제대로 가르친다' }, { label: '"보고 배워"' }, { label: '가르치지 않는다' }] },
  { id: '1B', label: '낡은 라디오', options: [{ label: '몰래 챙긴다' }, { label: '오드리에게 맡긴다' }, { label: '폐기 상자로' }] },
  { id: '1C', label: '12년 쓴 공구', options: [{ label: '센터에 남긴다' }, { label: '전부 가져간다' }, { label: '오드리에게 하나 건넨다' }] },
  { id: '2A', label: '"로봇이랑 무슨 얘기했어?"', options: [{ label: '들은 대로 전함' }, { label: '"별 얘기 아냐"' }, { label: '"로봇 말을 어떻게 믿어"' }] },
  { id: '2B', label: '리암의 한마디', options: [{ label: '"맞는 말일지도"' }, { label: '"애들이 뭘 알아"' }, { label: '"엘라라면…"' }] },
  { id: '2C', label: '휴먼 퍼스트의 초대', options: [{ label: '모임에 가 본다' }, { label: '거절한다' }] },
  ...TONY3_FLOW,
  ...TONY4_FLOW,
  ...TONY5_FLOW,
  ...TONY6_FLOW,
  ...TONY7_FLOW,
  ...TONY8_FLOW,
];
export const TONY_SCENES = ['opening', 'ch1-start', 'ch1-load', 'ch1-explore', 'ch1-forklift', 'ch1-evening', 'ch1-summary', 'ch1-done', 'ch2-start', 'ch2-ride', 'ch2-street', 'ch2-dinner', 'ch2-night', 'ch2-summary', 'ch2-done', ...TONY3_SCENES, ...TONY4_SCENES, ...TONY5_SCENES, ...TONY6_SCENES, ...TONY7_SCENES, ...TONY8_SCENES];

export async function runTony(d) {
  d.mainId = 'tony';
  d.names = { olivia: '올리비아', audrey: '오드리', robots: '로봇에 대한 이해' };
  const s = d.state;
  s.bonds ??= { olivia: 45, audrey: 0, robots: 10 };
  s.chapterStart ??= { ...s.bonds };
  const at = () => Math.max(0, TONY_SCENES.indexOf(s.scene));
  if (at() <= 0) {
    if (!s.flags.introSeen) { await playIntro(); s.flags.introSeen = true; d.save(); }
    await opening(d);
  }
  if (at() <= 6) await chapter1(d);
  if (at() <= 8) await ch2Job(d);
  if (at() <= 9) await ch2Ride(d);
  if (at() <= 10) await ch2Street(d);
  if (at() <= 11) await ch2Dinner(d);
  if (at() <= 12) await ch2Night(d);
  if (at() <= 13) await ch2Summary(d);
  d.flow = TONY_FLOW;
  const IDX = Object.fromEntries(TONY_SCENES.map((k, i) => [k, i]));
  if (at() <= IDX['ch3-summary']) await runTony3(d, at, IDX);
  if (at() <= IDX['ch4-summary']) await runTony4(d, at, IDX);
  if (at() <= IDX['ch5-summary']) await runTony5(d, at, IDX);
  if (at() <= IDX['ch6-summary']) await runTony6(d, at, IDX);
  if (at() <= IDX['ch7-summary']) await runTony7(d, at, IDX);
  if (at() <= IDX['ch8-summary']) await runTony8(d, at, IDX);
}

/* ================= 오프닝 「꺼지지 않는 꿈」 ================= */
function addBills(map) {
  // 식탁 위 고지서 묶음 (대사에 나오는 물건은 맵에 실제로 둔다)
  const c = document.createElement('canvas'); c.width = 256; c.height = 180; const g = c.getContext('2d');
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#1f3b57'; g.fillRect(0, 0, 256, 34); g.fillStyle = '#fff'; g.font = '800 20px "Noto Sans KR",sans-serif'; g.fillText('뉴하람 전력공사', 12, 24);
  g.fillStyle = '#333'; g.font = '600 16px "Noto Sans KR",sans-serif'; g.fillText('전기 요금 고지서', 14, 62); g.fillText('3개월 미납', 14, 86);
  g.strokeStyle = '#c62828'; g.lineWidth = 5; g.strokeRect(140, 100, 100, 56); g.fillStyle = '#c62828'; g.font = '900 26px "Noto Sans KR",sans-serif'; g.fillText('독촉', 160, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const p = map.points.table; const grp = new THREE.Group();
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.15), new THREE.MeshStandardMaterial({ map: i === 2 ? t : null, color: i === 2 ? 0xffffff : 0xece4d2, roughness: 0.9 })); m.position.set(i * 0.01, i * 0.005, i * 0.008); m.rotation.y = (i - 1) * 0.12; grp.add(m); }
  grp.position.set(p.x - 0.55, p.y + 0.004, p.z - 0.25); map.group.add(grp);
  map.points.bills = V(p.x - 0.55, p.y, p.z - 0.25);
}

async function opening(d) {
  const s = d.state; d.save('opening');
  playMusic('dream_t1', { fade: 600 });
  await UI.fade(true, 0);
  await UI.caption('9년째, 같은 꿈.', 2200);
  await UI.memoryFlash([
    { art: 'heat', t: '숨이 막히게 더운 여름밤. 타워 아래층에서 연기가 올라온다.' },
    { art: 'stairs', t: '계단. 사람들이 내려온다. 누군가 거꾸로 올라간다.' },
    { art: 'door', t: '"오빠, 올리비아 먼저—"' },
    { art: 'hand', t: '손을 뻗었다. 닿지 않았다.' },
    { art: 'noise', t: '' },
  ], { music: 'dream_t1', ms: 2500 });
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    tony: { at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
    olivia: { name: '올리비아', at: 'stairs', face: Math.PI, motions: OLIVIA_M },
  });
  const E = d.E, T = d.cast.tony; E.player = T; addBills(E.map);
  d.show('olivia', false);
  d.place('tony', 'tonySeat', 'table'); T.play('sit');
  { const tp = T.root.position; d.cam({ pos: V(tp.x + 1.6, 1.25, tp.z + 0.5), look: V(tp.x, 0.95, tp.z) }); }
  T.setFace?.({ sad: 0.4 });
  await UI.fade(false, 1400);
  playMusic('home_t1', { fade: 2000 });
  await UI.caption('새벽 5시 40분. 옛 주거구역, 토니 수리점.', 2400);
  await d.line('tony', '…또 그 꿈이네.', { cam: 'close:tony', anim: 'idle' });
  await d.line('tony', '9년이나 지났는데. **엘라.** 넌 왜 아직도 계단을 올라가냐.', { emph: true, cam: 'xclose:tony' });
  T.setFace?.({});
  // 이동 연습: 새벽의 수리점 둘러보기
  d.place('tony', V(-0.6, 0, 0.6), V(-2, 0, -2)); T.play('idle');
  E.follow(true);
  UI.toast('이동해 보세요', IS_TOUCH() ? '화면 왼쪽을 끌면 걸어요' : '방향키·WASD로 걸어요', 2600);
  const seen = new Set();
  const after = () => { if (seen.size >= 3) d.endExplore('all'); };
  await d.explore('새벽의 수리점 둘러보기', [
    { id: 'bench', at: 'radioSpot', label: '작업대', after, run: async () => {
      d.place('tony', 'radioSpot', 'radioLook'); d.cam({ pos: V(-2.4, 1.55, -1.7), look: V(-3.4, 1.0, -3.2) });
      await d.line('tony', '고치다 만 라디오. 손님이 찾으러 안 온 지 석 달째야. 그래도 고쳐 둬야지. 고칠 수 있는 걸 버리는 건 못 참겠어.', { anim: 'pickup' });
      seen.add('bench'); d.hide();
    } },
    { id: 'photo', at: V(1.6, 0, -2.9), label: '벽에 걸린 사진', after, run: async () => {
      d.place('tony', V(1.6, 0, -2.8), 'photo'); d.cam({ pos: V(0.6, 1.75, -1.6), look: V(1.6, 1.85, -3.85) });
      await d.narr('(액자 속, 환하게 웃는 여자가 아기를 안고 있다. 토니의 여동생 엘라와 아기 올리비아.)');
      await d.line('tony', '…네 딸, 벌써 열네 살이다. 너 닮아서 고집이 세.', { anim: 'sad' });
      seen.add('photo'); d.hide();
    } },
    { id: 'bills', at: V(-0.4, 0, 0.3), label: '식탁 위 고지서', after, run: async () => {
      d.place('tony', V(-0.5, 0, 0.35), 'bills'); d.cam({ pos: V(-0.2, 1.5, 0.0), look: E.map.points.bills });
      await d.narr('(전기 요금 고지서. 빨간 「독촉」 도장이 찍혀 있다. 3개월 미납.)');
      await d.line('tony', '이번 달 월급 받으면— 아. 이번 달이 마지막 월급이구나.', { anim: 'think' });
      seen.add('bills'); d.hide();
    } },
  ], { count: '' });
  UI.setExplore(false); UI.setObjective('');
  // 올리비아의 아침
  UI.sfx('tick');
  d.show('olivia', true); d.place('olivia', V(3.2, 0, 1.7), 'tony');
  d.place('tony', 'tonySeat', 'table'); T.play('sit');
  await d.line('olivia', '삼촌! 벌써 일어났어? …또 그 꿈 꿨구나. 얼굴에 다 쓰여 있어.', { cam: 'ots:tony:olivia', anim: 'talk' });
  d.place('olivia', 'oliviaSeat', 'table'); d.cast.olivia.play('sit');
  d.cam({ pos: V(1.6, 1.55, 2.6), look: V(-0.2, 1.0, 0.9) });
  await d.line('olivia', '그보다 나 과학 숙제 좀 봐 줘. 탐구 보고서인데 순서가 헷갈려.', { anim: 'talk2' });
  await d.quiz('q13', '올리비아', { npc: '올리비아', ask: '올리비아의 탐구 보고서예요. 문제를 해결하는 탐구 과정을 순서대로 놓아 주세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)' });
  await d.line('olivia', '오, 삼촌 의외로 잘 아네?', { anim: 'yes' });
  await d.line('tony', '고장 난 거 고칠 때도 똑같아. 뭐가 문제인지 보고, 어떻게 확인할지 정하고, 해 보고, 결과를 보고.', { cam: 'ots:olivia:tony', anim: 'talk' });
  await d.line('olivia', '그럼 이것도. 실험을 한 번 했는데 결과가 이상하게 나왔어.', { anim: 'point' });
  await d.quiz('q14', '올리비아', { npc: '올리비아' });
  await d.line('olivia', '좋았어. 오늘은 삼촌이 내 과학 선생님이다.', { anim: 'yes' });
  // ▶ O1
  await d.line('olivia', '근데 삼촌, 오늘 왜 이렇게 일찍 나가? 무슨 일 있어?', { cam: 'close:olivia', anim: 'think' });
  T.setFace?.({ sad: 0.3 });
  const c = await d.choice('O1', '토니는 올리비아에게…', [
    { label: '"오늘이 마지막 출근이야. 로봇이 내 일을 하게 됐어."', flag: 'o1_truth' },
    { label: '"별일 없어. 그냥 일찍 가는 거야."', flag: 'o1_hide' },
    { label: '(말없이 올리비아의 머리를 쓰다듬는다)', flag: 'o1_silent' },
  ]);
  T.setFace?.({});
  if (c.index === 0) {
    await d.line('tony', '오늘이 마지막 출근이야. 센터에 로봇이 들어와서… 내 일을 걔가 하게 됐어.', { cam: 'ots:olivia:tony', anim: 'talk' });
    await d.line('olivia', '…그럼 우리 어떡해? 고지서는?', { cam: 'close:olivia', anim: 'sad' });
    await d.line('tony', '어떻게든 돼. 삼촌 손재주 알잖아. 너는 학교만 가.', { anim: 'yes' });
    await d.line('olivia', '말해 줘서 고마워. 숨기면 더 무서웠을 거야.', { anim: 'talk', emph: true });
    d.bond('olivia', 6);
  } else if (c.index === 1) {
    await d.line('tony', '별일 없어. 그냥 일찍 가는 거야. 밥 먹어.', { cam: 'ots:olivia:tony' });
    await d.narr('(올리비아는 고지서 쪽으로 눈을 돌렸다가, 아무것도 묻지 않았다.)', { cam: { pos: V(0.6, 1.4, 1.6), look: E.map.points.bills } });
    await d.line('olivia', '…응. 알았어.', { cam: 'close:olivia', anim: 'sad' });
    d.bond('olivia', -3);
  } else {
    await d.narr('(토니는 대답 대신 올리비아의 머리를 한 번 쓰다듬었다.)');
    await d.line('olivia', '뭐야, 갑자기. …진짜 무슨 일 있구나.', { cam: 'close:olivia', anim: 'think' });
    d.bond('olivia', 1);
  }
  await d.line('olivia', '저녁엔 학교 앞으로 데리러 와. 혼자 기다리는 거 싫단 말이야.', { anim: 'talk2' });
  await d.line('tony', '그래. 꼭 갈게.', { cam: 'ots:olivia:tony', anim: 'yes', emph: true });
  d.hide(); await UI.fade(true, 700);
  d.save('ch1-start');
}
const IS_TOUCH = () => matchMedia('(pointer:coarse)').matches;

/* ================= 1장 「순환하는 도시」 ================= */
const CENTER_CAST = () => ({
  tony: { at: 'gate', face: Math.PI, motions: TONY },
  audrey: { at: 'tonyStart', face: 'gate', motions: AUD },
  junior: { model: 'npc6', name: '박 주임', at: 'junior', face: 'gate', motions: [...NPC, 'wave'] },
  vernon: { at: V(4, 0, -4.2), face: Math.PI, motions: ['idle', 'talk', 'point', 'typing'] },
  clerk: { model: 'npc5', name: '마 반장', at: 'warehouse', face: Math.PI / 2, motions: ['idle', 'think', 'talk', 'wave'] },
  worker: { model: 'npc1', name: '휴게실 직원', at: V(12.2, 0, -0.8), face: Math.PI / 2, motions: ['idle', 'argue', 'talk', 'yes', 'no'] },
  courier: { robot: 'bitty', name: '택배 로봇', tint: 0.08, at: 'dock', face: -Math.PI / 2 },
  librarian: { robot: 'bitty', name: '도서 분류 로봇', tint: 0.75, at: 'bookRobot', face: Math.PI / 2 },
});
async function chapter1(d) {
  const s = d.state;
  await d.setMap(buildRecycleCenter, CENTER_CAST());
  const E = d.E, T = d.cast.tony; E.player = T;
  d.show('vernon', false);
  playMusic('center_t1', { fade: 1200 });
  const sc = s.scene;
  if (sc === 'ch1-start' || sc === 'opening') { await UI.fade(false, 200); await UI.titleCard('순환하는 도시', '1장'); await arrival(d); }
  if (TONY_SCENES.indexOf(s.scene) <= 2) await loadingQuest(d);
  if (TONY_SCENES.indexOf(s.scene) <= 3) await exploreCenter(d);
  if (TONY_SCENES.indexOf(s.scene) <= 4) await forklift(d);
  if (TONY_SCENES.indexOf(s.scene) <= 5) await evening(d);
  await summary(d);
}

async function arrival(d) {
  const s = d.state; d.save('ch1-start');
  const T = d.cast.tony;
  d.place('tony', 'spawn', V(0, 0, 0));
  d.cam({ pos: V(5.5, 2.4, 22), look: V(0, 3.5, 9) });
  await UI.caption('오전 8시. 순환센터. 12년 동안 다닌 직장의 마지막 날.', 2600);
  await d.walk('tony', V(0, 0, 13), { speed: 1.4 });
  d.faceEach('junior', 'tony');
  await d.line('junior', '형! 왔어요? 신입 와 있어요. 저기… 그거요.', { anim: 'wave', cam: 'ots:tony:junior' });
  d.face('tony', 'audrey'); d.face('audrey', 'tony');
  await d.narr('(작업복을 입은 여자 모습의 안드로이드가 똑바로 서 있다. 가슴의 표찰: 「넥서스 AD-7」.)', { cam: { pos: V(-1.6, 1.6, 11.4), look: d.cast.audrey.root.position.clone().add(V(0, 1.5, 0)) } });
  await d.line('audrey', '안녕하십니까. AD-7입니다. 당신의 업무를 인수받습니다.', { cam: 'ots:tony:audrey' });
  T.setFace?.({ angry: 0.3 });
  await d.line('tony', '…신입? 저게?', { cam: 'close:tony', anim: 'think' });
  await d.line('junior', '형 오늘 마지막 날이잖아요. 인수인계는 해 주고 가요. 회사 지시예요.', { anim: 'talk', cam: 'two:junior:tony' });
  T.setFace?.({ sad: 0.3 });
  await d.line('tony', '내 자리 가져가는 애한테 일을 가르쳐 주라고. 재밌네.', { cam: 'close:tony', anim: 'no' });
  T.setFace?.({});
  const c = await d.choice('1A', '토니는 AD-7에게…', [
    { label: '제대로 가르친다 — "여긴 버리는 곳이 아니라 다시 쓰는 곳이야."', flag: 't1_teach' },
    { label: '"보고 배워. 두 번 말 안 해."', flag: 't1_watch' },
    { label: '가르치지 않는다 — "박 주임, 네가 해."', flag: 't1_refuse' },
  ]);
  if (c.index === 0) {
    await d.line('tony', '잘 들어. 여긴 \'버리는 곳\'이 아니라 \'다시 쓰는 곳\'이야. 간판 봤지? 따라와.', { anim: 'point', cam: 'ots:audrey:tony', emph: true });
    await d.line('audrey', '기록했습니다. \'다시 쓰는 곳\'.', { cam: 'close:audrey', anim: 'yes' });
    d.bond('audrey', 6); d.bond('robots', 3);
  } else if (c.index === 1) {
    await d.line('tony', '보고 배워. 두 번 말 안 해.', { anim: 'talk2', cam: 'ots:audrey:tony' });
    await d.line('audrey', '관찰 학습 모드로 전환합니다.', { cam: 'close:audrey' });
    d.bond('audrey', 1);
  } else {
    await d.line('tony', '박 주임, 네가 해. 난 짐 싸러 왔어.', { anim: 'no', cam: 'close:tony' });
    await d.line('junior', '형… 저 분류장 일 몰라요. 형밖에 몰라요.', { cam: 'close:junior', anim: 'think' });
    await d.narr('(토니는 한숨을 쉬었다. 결국 분류장 쪽으로 걸음을 옮겼다.)');
    d.bond('audrey', -3);
  }
  d.hide();
  d.walk('audrey', V(-7.0, 0, 7.6), { speed: 1.4 });
  await d.explore('분류장으로 가기', [{ id: 'scrap', at: V(-7.6, 0, 6.2), label: '분류장 고철 더미', main: true, end: true }]);
  d.place('tony', V(-7.6, 0, 6.6), d.E.map.points.hexPart); d.place('audrey', V(-6.6, 0, 7.2), 'tony');
  T.play('pickup');
  d.cam({ pos: V(-7.6, 1.0, 6.8), look: d.E.map.points.hexPart });
  await d.narr('(바닥에 반짝이는 육각기둥 모양 금속 부품. 토니는 오드리에게 보여 주기 전에 먼저 속으로 세어 본다.)');
  await d.quiz('q5', '토니', { npc: '토니 (속으로 세어 보기)' });
  await d.line('audrey', c.index === 2 ? '…세는 법을 직접 보여 주시는군요. 기록했습니다.' : '꼭짓점·모서리·면. 제 계산과 일치합니다.', { cam: 'ots:tony:audrey' });
  await d.line('tony', '부품 모양을 알아야 어느 상자로 갈지 정하지. 저기 납작한 상자도 접어 봐. …아니, 내가 먼저 보여 줄게.', { cam: 'close:tony', anim: 'point' });
  d.cam({ pos: V(-7.6, 1.2, 5.6), look: d.E.map.points.flatBox });
  await d.quiz('q6', '토니', { npc: '토니 (상자 접기 시범)' });
  await d.line('audrey', '접는 순서를 저장했습니다.', { cam: 'close:audrey', anim: 'yes' });
  // ▶1B 낡은 라디오
  d.hide();
  await d.explore('폐가전 코너로 가기', [{ id: 'radio', at: 'radioStand', label: '폐가전 코너', main: true, end: true }]);
  d.place('tony', V(-10.4, 0, -9.0), 'radio'); d.place('audrey', 'radioStand', 'radio');
  d.cam({ pos: V(-10.6, 1.5, -9.0), look: V(-11.4, 1.0, -10.4) });
  d.cast.audrey.play('pickup');
  await d.line('audrey', '분류 대상: 휴대용 라디오. 제조 37년 전, 작동 불가. 규정상 \'폐기\'입니다.', {});
  d.faceEach('tony', 'audrey');
  await d.line('tony', '…그거 내가 고칠 수 있어. 스피커만 갈면 돼.', { cam: 'close:tony', anim: 'point' });
  const r = await d.choice('1B', '토니는 라디오를…', [
    { label: '몰래 가방에 챙긴다 (규정 위반이지만 집에서 고친다)', flag: 't1_radio_took' },
    { label: '"…이제 내 일 아니지. 네 맘대로 해."', flag: 't1_radio_left' },
    { label: '"규정이 폐기라며. 버려."', flag: 't1_radio_trash' },
  ]);
  const radio = d.E.map.radio;
  if (r.index === 0) {
    await d.line('tony', '이리 줘. 못 본 걸로 해.', { anim: 'pickup', cam: 'two:tony:audrey' });
    radio.visible = false; d.place('audrey', V(-11.2, 0, -9.7), 'tony'); d.place('tony', V(-10.3, 0, -9.0), 'audrey');
    await d.line('audrey', '…규정 외 반출입니다. 그런데— 보고할 항목에서 제외합니다.', { cam: 'close:audrey', anim: 'think', emph: true });
    await d.line('tony', '뭐? …로봇이 그런 것도 해?', { cam: 'close:tony' });
    d.bond('audrey', 3); d.bond('robots', 4);
  } else if (r.index === 1) {
    await d.line('tony', '…아, 근데 이제 내 일이 아니지. 네 맘대로 해.', { anim: 'think', cam: 'close:tony' });
    d.cam({ pos: V(-9.2, 1.6, -11.4), look: V(-8.6, 1.3, -13.2) });
    await d.narr('(오드리는 잠깐 멈췄다가, 라디오를 \'수리 대기\' 선반에 올려놓았다.)');
    radio.position.set(-8.6, 1.82, -13.3);
    await d.line('tony', '…그건 규정에 없는 칸인데.', { cam: 'close:tony' });
    await d.line('audrey', '선반 이름표에 \'수리 대기\'라고 적혀 있었습니다.', { cam: 'close:audrey' });
    T.setFace?.({ happy: 0.4 }); await d.line('tony', '하.', { cam: 'close:tony', emph: true }); T.setFace?.({});
    d.bond('audrey', 8); d.bond('robots', 6);
  } else {
    await d.line('tony', '규정이 폐기라며. 버려. 다 그렇게 버려지는 거야.', { anim: 'no', cam: 'close:tony' });
    radio.position.set(-12.9, 1.0, -8.6); radio.visible = false;
    await d.line('audrey', '…폐기 처리했습니다.', { cam: 'close:audrey' });
    d.bond('audrey', -2);
  }
  d.hide();
  d.save('ch1-load');
}

async function loadingQuest(d) {
  const s = d.state; d.save('ch1-load');
  const T = d.cast.tony;
  d.place('clerk', V(5.6, 0, 3.6), V(4, 0, 3));
  d.place('audrey', V(-4.0, 0, -5.2), V(0, 0, -7));
  await d.explore('마 반장에게 가기 (짐 정리)', [{ id: 'clerk', at: V(5.2, 0, 4.6), label: '★ 마 반장과 짐 정리', main: true, end: true }]);
  d.place('tony', V(4.0, 0, 4.4), 'clerk'); d.faceEach('tony', 'clerk');
  await d.line('clerk', '왔냐. 네 공구는 이 운반 상자 하나에 다 실어 가. 회사에서 상자는 하나만 내준대.', { cam: 'ots:tony:clerk', anim: 'talk' });
  await d.line('tony', '12년이 상자 하나네요.', { cam: 'close:tony', anim: 'sad' });
  await d.line('clerk', '그러니까 잘 실어. **빈틈이 있으면 가는 길에 다 쏟아진다.** 남는 공간 0으로.', { anim: 'point', emph: true });
  d.hide();
  const r = await withMusic('loading_t1', () => playLoading(d, { at: V(4, 0, 2.6) }));
  s.mg.loading = { stars: Math.max(s.mg.loading?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  playMusic('center_t1', { fade: 800 });
  d.place('tony', V(4.0, 0, 4.4), 'clerk'); d.faceEach('tony', 'clerk');
  await d.line('clerk', '딱 맞네. 너는 손이 기억하는 사람이야. 그건 기계가 못 가져가.', { cam: 'close:clerk', anim: 'yes' });
  await d.line('tony', '…가져갔잖아요. 제 자리.', { cam: 'close:tony' });
  await d.line('clerk', '자리는 가져갔지. 손은 아니고. 나가기 전에 사람들한테 인사나 하고 가.', { anim: 'talk' });
  d.hide();
  d.save('ch1-explore');
}

async function exploreCenter(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch1-explore');
  d.place('junior', V(13.4, 0, 0.9), 'worker');
  d.place('audrey', V(-1.5, 0, -5.4), V(0, 0, -7));
  d.place('clerk', 'warehouse', V(13, 0, -6.6));
  const QS = ['q1', 'q2', 'q3', 'q4', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  let msg = !!s.flags.t1_msg;
  const after = async () => {
    UI.setObjective('작별 인사 겸 센터 둘러보기', `${doneCount()} / ${QS.length}`);
    if (!msg && doneCount() >= 4) { msg = true; s.flags.t1_msg = true; d.save(); }
    if (doneCount() >= QS.length) d.endExplore('all');
  };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  const hs = [
    spot('dock', 'dock', '택배 로봇', ['q7'], async () => {
      stand(V(10.2, 0, 6.2), 'courier'); d.face('courier', 'tony', true);
      await d.line('courier', '삐빅. 토니 씨! 마지막 포장 부탁해요. 10×6×4 cm 상자예요. 포장지가 모자라면 안 돼요!', { cam: { pos: V(9.6, 1.4, 7.6), look: V(11.4, 0.8, 6.2) } });
      await d.quiz('q7', '택배 로봇');
      await d.line('courier', '딱 맞아요. 토니 씨 포장은 늘 귀퉁이가 반듯했어요. 삐빅.', { anim: 'yes' });
    }),
    spot('ware', V(11.2, 0, -5.4), '마 반장 (창고)', ['q8'], async () => {
      stand(V(11.2, 0, -5.2), 'clerk'); d.faceEach('clerk', 'tony');
      await d.line('clerk', '토니, 가기 전에 이것 좀 봐 줘. 재고표 단위가 m³랑 cm³가 섞여서 엉망이야.', { anim: 'think', cam: 'ots:tony:clerk' });
      await d.quiz('q8', '마 반장');
      await d.line('clerk', '너 없으면 이런 거 누구한테 묻냐. …로봇한테 물어야 하나.', { anim: 'talk', cam: 'close:clerk' });
    }),
    spot('truck', V(-5.2, 0, 15.5), '수거 차량 화면', ['q9'], async () => {
      stand(V(-4.4, 0, 15.5), V(-5.62, 1.6, 15.5)); d.cam({ pos: V(-3.6, 1.7, 16.6), look: V(-5.62, 1.6, 15.5) });
      await d.line(null, '안녕하세요! 수거 차량 안내 AI입니다. 저의 디지털 영상 지도는 정말 똑똑하답니다!', { name: '교통 안내 AI' });
      await d.line('tony', '너도 로봇이냐. 요즘은 트럭도 말을 하네.', { cam: 'close:tony', anim: 'talk2' });
      await d.quiz('q9', '교통 안내 AI');
    }),
    spot('tv', 'tv', '휴게실 텔레비전', ['q10'], async () => {
      stand(V(14.6, 0, -0.6), V(16.8, 2, -0.6)); d.cam({ pos: V(13.6, 1.8, 0.4), look: V(16.8, 2.0, -0.6) });
      await d.line(null, '오늘의 세계 소식입니다. 먼저 지구본으로 오늘 소개할 나라들의 위치를 찾아볼까요?', { name: '뉴스' });
      await d.quiz('q10', '세계 소식');
    }),
    spot('label', 'label', '원산지 라벨 상자', ['q11'], async () => {
      stand(V(-9.8, 0, -5.8), 'label'); d.cam({ pos: V(-9.2, 1.2, -5.6), look: V(-9.8, 0.45, -6.8) });
      await d.narr('(상자 라벨: "원산지: 오스트레일리아 — 폐가전 고철". 토니가 12년 동안 수없이 본 라벨이다.)');
      await d.quiz('q11', '상자 라벨');
    }),
    spot('poster', 'poster', '떼어 낸 여행 광고판', ['q12'], async () => {
      stand(V(4.2, 0, -11.8), V(4.2, 2, -13.8)); d.cam({ pos: V(4.4, 1.9, -10.2), look: V(4.2, 2.2, -13.8) });
      await d.narr('(낡은 여행 광고판. "아프리카 사파리, 그리고 태평양 크루즈 — 세계 일주!")');
      await d.line('tony', '엘라가 이런 여행 꼭 가 보고 싶다고 했었지.', { anim: 'look' });
      await d.quiz('q12', '여행 광고판');
    }),
    spot('books', 'books', '도서 분류 로봇', ['q1'], async () => {
      stand(V(-12.6, 0, 0.9), 'librarian'); d.face('librarian', 'tony', true);
      await d.line('librarian', '토니 씨, 버려진 책을 어린이 도서관에 보내기 전에 읽어 보려고요. 어떻게 읽으면 좋을까요?', { cam: { pos: V(-12.2, 1.4, 2.2), look: V(-14.8, 0.8, 0.6) } });
      await d.quiz('q1', '도서 분류 로봇');
      await d.line('librarian', '책은 버려져도 질문은 남죠. …토니 씨가 가르쳐 준 말이에요. 삐릭.', { anim: 'yes' });
    }),
    spot('lounge', V(12.4, 0, 1.6), '휴게실 직원들', ['q2'], async () => {
      stand(V(11.6, 0, 2.2), 'worker'); d.faceEach('junior', 'worker');
      await d.line('worker', '로봇 들이면 일이 편해지긴 하지. 근데 토니 형 같은 사람은 어떡하라고?', { anim: 'argue', cam: 'ots:junior:worker' });
      await d.line('junior', '그래도 회사가 시키는 걸 어떡해. 너는 무조건 반대만 하잖아.', { anim: 'talk', cam: 'ots:worker:junior' });
      d.face('worker', 'tony'); d.face('junior', 'tony');
      await d.narr('(토니가 들어서자 두 사람의 말이 뚝 멈췄다. 이야기의 주인공이 바로 토니였다.)', { cam: 'two:junior:worker' });
      await d.quiz('q2', '박 주임', { ask: '두 사람의 의견이 갈렸어요. 토니가 서로의 의견을 비교하고 조정하는 말을 해 주려고 해요. 알맞은 것은?' });
      await d.line('junior', '…그러네요. 둘 다 결국 사람 일자리 걱정이긴 해요.', { cam: 'close:junior' });
      await d.line('tony', '로봇이 내 자리에 앉았지만, 의자를 뺀 건 로봇이 아니야. …아직 잘 모르겠다만.', { cam: 'close:tony', anim: 'think', emph: true });
      d.bond('robots', 2);
    }),
    spot('phone', V(-1.0, 0, 9.2), '올리비아의 메시지 (휴대폰)', ['q3', 'q4'], async () => {
      stand(V(-1.0, 0, 9.2), V(-1, 0, 12)); T.play('look');
      d.cam({ pos: V(-0.2, 1.6, 8.0), look: V(-1.0, 1.3, 9.4) });
      await d.line(null, '삼촌, 국어 독서 숙제야! 전기문 한 대목인데 같이 봐 줘. 📖', { name: '올리비아 (메시지)' });
      await d.quiz('q3', '올리비아의 메시지', { npc: '올리비아의 메시지' });
      await d.line(null, '이제 이 사람의 가치를 내 삶이랑 관련지어서 한 문장 써야 해. 삼촌이라면 뭐라고 쓸 것 같아?', { name: '올리비아 (메시지)' });
      await d.quiz('q4', '올리비아의 메시지', { npc: '올리비아의 메시지' });
      const ans = s.answers.q4 || '';
      if (ans) await d.line('tony', ans, { cam: 'close:tony' });
      await d.line(null, '삼촌 문장 멋있다. 그대로 베낀다? ㅋㅋ 농담이야.', { name: '올리비아 (메시지)' });
      T.play('idle'); d.bond('olivia', 3);
    }),
  ];
  UI.setObjective('작별 인사 겸 센터 둘러보기', `${doneCount()} / ${QS.length}`);
  if (doneCount() < QS.length) await d.explore('작별 인사 겸 센터 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.save('ch1-forklift');
}

async function forklift(d) {
  const s = d.state, T = d.cast.tony; d.save('ch1-forklift');
  d.place('junior', V(1.6, 0, 11.6), Math.PI); d.place('tony', V(0.2, 0, 10.6), 'junior'); d.faceEach('tony', 'junior');
  d.cam('ots:tony:junior');
  await d.line('junior', '형! 가기 전에 하나만요. 입고 물량이 밀렸는데 지게차 면허 있는 사람이 형밖에 없어요.', { anim: 'talk' });
  await d.line('junior', '로봇은 다음 주부터 지게차 교육받는대요. …마지막으로 한 번만 몰아 줘요.', { anim: 'think' });
  T.setFace?.({ happy: 0.3 });
  await d.line('tony', '12년 탄 녀석이다. 마지막 운행은 내가 해야지.', { cam: 'close:tony', anim: 'yes', emph: true });
  T.setFace?.({});
  d.hide();
  const r = await withMusic('forklift_t1', () => playForklift(d, { driver: 'tony' }));
  s.mg.forklift = { stars: Math.max(s.mg.forklift?.stars || 0, r.stars), best: Math.max(s.mg.forklift?.best || 0, r.done) }; d.save();
  playMusic('center_t1', { fade: 800 });
  T.play('idle'); d.place('tony', V(0.2, 0, 13.0), 'junior'); d.place('junior', V(1.6, 0, 12.4), 'tony');
  await d.line('junior', r.spills ? '짐 좀 쏟긴 했지만… 역시 형이에요.' : '하나도 안 쏟았어요! 역시 형이에요.', { cam: 'ots:tony:junior', anim: 'yes' });
  d.save('ch1-evening');
}

async function evening(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch1-evening');
  E.map.setEvening?.(); E.scene.fog = new THREE.Fog(0xe39a6d, 45, 150);
  ['clerk', 'worker', 'junior', 'courier', 'librarian', 'vernon', 'clerk'].forEach(k => d.show(k, false));
  d.place('tony', V(0.6, 0, 14.4), Math.PI * 0.85);
  d.place('audrey', V(-0.6, 0, 12.6), 'tony');
  await UI.fade(true, 400); await UI.fade(false, 900);
  playMusic('evening_t1', { fade: 1500 });
  d.cam({ pos: V(5, 1.5, 19), look: V(0, 1.5, 12.5) });
  await UI.caption('오후 6시. 노을 진 정문.', 2000);
  T.play('carry');
  await d.line('tony', '12년. 여기서 12년 일했어.', { anim: 'look' });
  d.faceEach('tony', 'audrey');
  await d.line('tony', '너는 안 지치지? 안 덥고, 실수도 안 하고, 월급도 안 받고.', { cam: 'ots:audrey:tony', anim: 'talk' });
  if (s.flags.t1_radio_left) { T.setFace?.({ happy: 0.3 }); await d.line('tony', '…라디오는 고마웠다.', { cam: 'close:tony' }); T.setFace?.({}); }
  await d.line('audrey', '이 일을… 좋아하셨습니까?', { cam: 'close:audrey', anim: 'think', emph: true });
  T.setFace?.({ surprised: 0.5 });
  await d.line('tony', '…', { cam: 'close:tony' });
  T.setFace?.({ sad: 0.3, happy: 0.2 });
  await d.line('tony', '…응. 좋아했어. 버려진 게 다시 돌아가는 소리가 좋았어.', { cam: 'close:tony', emph: true });
  T.setFace?.({});
  // ▶1C 공구 상자 (맵에 실제로 놓음)
  const tb = toolbox(); tb.position.set(1.15, 0, 14.6); tb.rotation.y = 0.4; E.map.group.add(tb);
  d.cam({ pos: V(2.3, 1.1, 15.9), look: V(1.15, 0.25, 14.6) });
  await d.narr('(토니의 손에 12년 쓴 공구 상자가 들려 있다. 손잡이가 손 모양대로 닳아 있다.)');
  const c = await d.choice('1C', '토니는 공구 상자를…', [
    { label: '센터에 남긴다 — "누가 됐든, 고쳐 쓰는 사람이 쓰라고."', flag: 't1_tools_left' },
    { label: '전부 가져간다 — "이건 내 거야. 이것까지 줄 순 없어."', flag: 't1_tools_took' },
    { label: '스패너 하나를 꺼내 AD-7에게 건넨다', flag: 't1_tools_gift' },
  ]);
  if (c.index !== 0) { tb.position.set(0.3, 0.48, 0.06); tb.rotation.set(0, 0, 0); T.root.add(tb); tb.scale.setScalar(0.85); }
  if (c.index === 0) {
    await d.line('tony', '공구는 놓고 갈게. 누가 됐든, 고쳐 쓰는 사람이 쓰라고.', { cam: 'close:tony', anim: 'talk' });
    await d.line('audrey', '…\'고쳐 쓰는 사람\'에 저도 포함됩니까?', { cam: 'close:audrey', anim: 'think' });
    await d.line('tony', '…몰라. 네가 정해.', { cam: 'close:tony' });
    d.bond('robots', 4); d.bond('audrey', 3);
  } else if (c.index === 1) {
    await d.line('tony', '이건 내 거야. 일자리는 줘도, 이것까지 줄 순 없어.', { cam: 'close:tony', anim: 'no' });
    await d.line('audrey', '이해했습니다.', { cam: 'close:audrey' });
  } else {
    T.play('pickup');
    await d.line('tony', '받아. 10번 스패너. 이 센터 볼트 절반은 이걸로 풀려. 로봇 손에 맞을지는 모르겠다만.', { cam: 'two:tony:audrey', anim: 'talk' });
    await d.line('audrey', '…손에 맞습니다. 보관하겠습니다. 폐기하지 않고.', { cam: 'close:audrey', emph: true });
    d.bond('audrey', 8); d.bond('robots', 5);
  }
  await d.line('tony', '조카 데리러 가야 해. 혼자 기다리는 거 싫어하거든.', { cam: 'two:tony:audrey', anim: 'talk2' });
  d.hide();
  d.cam({ pos: V(-1.2, 1.45, 11.2), look: V(1.4, 1.3, 17.5) });
  const w = d.walk('tony', V(2.6, 0, 21.2), { speed: 1.2 });
  await wait(1300);
  d.cam({ pos: V(1.6, 1.6, 17.4), look: d.cast.audrey.root.position.clone().add(V(0, 1.5, 0)) });
  await d.narr('(뒤돌아보니, AD-7이 토니가 걸어가는 쪽을 가만히 바라보고 있었다. 마치 무언가를 확인하려는 것처럼.)');
  await w;
  await UI.caption('기계가 미운 걸까. 기계를 들여온 사람들이 미운 걸까. 아직은, 잘 모르겠다.', 0, { emph: true });
  d.save('ch1-summary');
}

function toolbox() {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.45, metalness: 0.3 }), steel = new THREE.MeshStandardMaterial({ color: 0x9e9e9e, metalness: 0.8, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.22), red); body.position.y = 0.12; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.24), red); lid.position.y = 0.265; g.add(lid);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 14, Math.PI), steel); h.position.y = 0.29; g.add(h);
  for (const x of [-0.2, 0.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.02), steel); l.position.set(x, 0.23, 0.115); g.add(l); }
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.03), steel); w.position.set(0.05, 0.31, 0.06); w.rotation.y = 0.5; g.add(w); // 위에 얹은 스패너
  return g;
}

async function summary(d) {
  const s = d.state; d.save('ch1-summary');
  const qs = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14'];
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 1장 · 순환하는 도시',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 적재 퍼즐', value: stars(s.mg.loading?.stars) },
      { label: '액션 · 마지막 지게차 운행', value: stars(s.mg.forklift?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: TONY_FLOW.slice(0, 4), path: s.path, next: '2장 · 꺼지는 불빛',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-start');
}

/* ================= 2장 「꺼지는 불빛」 =================
   타임라인 (같은 토요일, 폭염 경보 7일째)
   08:30 뉴하람 일자리 센터 (새 장소) — 문항 4 · 휴먼 퍼스트 회원의 전단
   11:00 폭염 출장 수리 (액션, 스쿠터) — 지나가며 올리비아와 낯선 남자아이(리암)를 봄
   13:30 수리점 앞 — 오드리·비티가 수거하러 옴(오드리 2장 「토니와 마주침」과 같은 장면) ▶2A
   14:00 순환 정전 → 동네 출장 수리 둘러보기(문항 9) → 올리비아가 리암을 데려옴(리암 2장과 같은 장면)
   19:00 정전된 수리점의 저녁 — 주요 퀘스트 「회로 수리」 · "고철로 녹여 버려야 돼" ▶2B(속마음)
   21:30 휴먼 퍼스트 회원의 방문 ▶2C 모임 참석/거절 */
const JOB_CAST = () => ({
  tony: { at: 'spawn', face: Math.PI, motions: TONY },
  counselor: { robot: 'bitty', name: '상담 로봇', tint: 0.4, at: 'counselor', face: 0 },
  clerk1: { robot: 'bitty', name: '상담 로봇', tint: 0.4, at: V(-4.2, 0, -4.35), face: 0 },
  clerk3: { robot: 'bitty', name: '상담 로봇', tint: 0.4, at: V(4.2, 0, -4.35), face: 0 },
  guide: { robot: 'bitty', name: '번호 안내 로봇', tint: 0.66, at: V(-3.6, 0, 3.2), face: Math.PI / 2 },
  recruit: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(4.2, 0, 3.6), face: Math.PI, motions: NPC },
});
async function ch2Job(d) {
  const s = d.state;
  if (s.scene !== 'ch2-start' || !Object.keys(s.chapterStart || {}).length) s.chapterStart = { ...s.bonds };
  d.save('ch2-start');
  const map = await d.setMap(buildJobCenter, JOB_CAST());
  const E = d.E, T = d.cast.tony; E.player = T;
  d.show('recruit', false);
  playMusic('jobcenter_t2', { fade: 1200 });
  await UI.fade(true, 0); await UI.titleCard('꺼지는 불빛', '토니 2장'); await UI.fade(false, 900);
  d.cam({ pos: V(4.6, 2.4, 3.6), look: V(-1, 1.2, -3) });
  await UI.caption('토요일 오전 8시 30분. 폭염 경보 7일째. 뉴하람 일자리 센터.', 2600);
  await d.line('tony', '실직 첫날 아침에 일자리 센터라. …주말 특별 상담이라더니 사람이 꽉 찼네.', { cam: 'close:tony', anim: 'look' });
  await d.line('guide', '삐빅. 어서 오세요. 번호표를 먼저 뽑아 주세요. 대기 시간 동안 게시판과 안내 화면을 보실 수 있습니다.', { name: '번호 안내 로봇' });
  await d.line('tony', '…여기도 로봇이네.', { cam: 'close:tony', anim: 'no' });
  E.follow(true);
  const QS = ['c2q2', 'c2q5', 'c2q8', 'c2q9'];
  const left = () => QS.filter(q => !s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('번호표를 뽑고 기다리며 둘러보기', `${4 - left()} / 4`); if (!left()) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  if (!s.flags.t2_ticket) {
    await d.explore('번호표 뽑기', [{ id: 'ticket', at: 'ticket', label: '번호표 기계', main: true, end: true }]);
    d.place('tony', 'ticket', 'ticketLook'); d.cam({ pos: V(-3.4, 1.7, 2.2), look: V(-4.8, 1.1, 3.8) });
    UI.sfx('tick'); await d.narr('(띵. 번호표 「137」. 전광판은 이제 겨우 106번이다.)');
    s.flags.t2_ticket = true; d.save();
  }
  if (left()) await d.explore('번호표를 뽑고 기다리며 둘러보기', [
    spot('board', 'board', '구인 게시판', 'c2q9', async () => {
      d.place('tony', 'board', 'boardLook'); d.cam({ pos: V(-4.6, 1.7, 0.6), look: V(-6.86, 1.4, -0.6) });
      await d.narr('(「정비공 모집 — 로봇 정비 자격증 필수」, 「청소원 모집 — 마감」. 토니가 할 수 있는 일은 하나같이 사라졌거나, 로봇을 고치는 일이다.)');
      await d.narr('(대기 의자에서 누군가 중얼거린다. "다들 로봇 때문에 왔대요. 회사랑 싸워 볼 데도 없고.")');
      await d.quiz('c2q9', '구인 게시판');
      await d.line('tony', '회사랑 일하는 사람이 싸우는 걸 노사 갈등이라더라. 그런데 우리는 싸울 회사도 없어졌네.', { cam: 'close:tony', anim: 'sad' });
    }),
    spot('fair', 'fair', '해외 일자리 박람회 포스터', 'c2q8', async () => {
      d.place('tony', 'fair', 'fairLook'); d.cam({ pos: V(4.4, 1.7, 3.6), look: V(6.86, 1.75, 2.4) });
      await d.narr('(「해외 일자리 박람회 — 기후별 일자리와 생활 안내」. 사막, 얼음 땅, 높은 산의 사진이 붙어 있다.)');
      await d.quiz('c2q8', '해외 일자리 박람회 포스터');
      await d.line('tony', '어디든 사람 사는 데는 고칠 게 있겠지. …올리비아만 아니면.', { cam: 'close:tony' });
    }),
    spot('tv', 'tv', '홍보 TV', 'c2q5', async () => {
      d.place('tony', 'tv', 'tvLook'); d.cam({ pos: V(4.4, 1.7, -0.2), look: V(6.9, 1.85, -1.2) });
      await d.line(null, '전력 공사 홍보 영상입니다. 여름철 가정에서 쓰는 전기, 어디에 가장 많이 쓰일까요?', { name: '홍보 TV' });
      await d.quiz('c2q5', '홍보 TV');
      await d.line('tony', '냉방이 제일 많다면서, 우리 동네는 그 냉방부터 끊는구나.', { cam: 'close:tony', anim: 'no' });
    }),
    spot('counter', 'counter', '★ 137번 상담 창구', 'c2q2', async () => {
      UI.sfx('gate'); await d.narr('(띵동 — 「137번 고객님, 2번 창구로 오세요.」)');
      d.place('tony', 'counter', 'counselor'); d.faceEach('tony', 'counselor');
      await d.line('tony', '…상담사도 로봇이야?', { cam: 'close:tony', anim: 'no' });
      await d.line('counselor', '삐빅. 토니 님, 순환센터 정비 12년. 경력이 우수합니다. 다만 요즘 수리 기사 자리는 대부분 로봇 정비로 바뀌었습니다.', { cam: 'ots:tony:counselor', name: '상담 로봇' });
      await d.line('counselor', '교육 신청서를 쓰시기 전에, 안내문 문장을 함께 확인하겠습니다.', { name: '상담 로봇' });
      await d.quiz('c2q2', '상담 로봇');
      await d.line('counselor', '추천 과정: 4주 「로봇 정비 전환 교육」. 교육비가 지원됩니다.', { name: '상담 로봇' });
      await d.line('tony', '…로봇을 고치는 법을 배우라고요. 나를 쫓아낸 그것들을.', { cam: 'close:tony', anim: 'argue', emph: true });
      await d.line('counselor', '…신청은 다음 주까지입니다. 삐.', { name: '상담 로봇' });
    }),
  ].filter(h => h.enabled()), { count: `${4 - left()} / 4` });
  UI.setExplore(false); UI.setObjective('');
  // 나가는 길: 휴먼 퍼스트 회원
  d.show('recruit', true); d.place('recruit', V(1.6, 0, 3.8), 'tony'); d.place('tony', V(0.2, 0, 3.0), 'recruit'); d.faceEach('tony', 'recruit');
  await d.line('recruit', '순환센터 토니 씨죠? 저도 거기서 잘렸어요. 3년 전에.', { cam: 'ots:tony:recruit', anim: 'talk' });
  await d.line('recruit', '우리 모임 「휴먼 퍼스트」예요. 사람 일은 사람이 하자는 모임. 오늘 밤에 수리점에 한번 들를게요.', { anim: 'point' });
  { const c = document.createElement('canvas'); c.width = 256; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#fff8f0'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#c62828'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#fff'; g.font = '900 30px "Noto Sans KR",sans-serif'; g.fillText('휴먼 퍼스트', 30, 48); g.fillStyle = '#b71c1c'; g.font = '900 30px "Noto Sans KR",sans-serif'; ['로봇이', '당신의', '밥그릇을', '빼앗았다'].forEach((t, i) => g.fillText(t, 30, 130 + i * 46)); g.fillStyle = '#555'; g.font = '600 16px "Noto Sans KR",sans-serif'; g.fillText('매주 월요일 밤 9시 · 옛 지하철 창고', 18, 340);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); fl.position.set(0.55, 1.15, 3.1); fl.rotation.set(-0.35, Math.PI + 0.3, 0); E.map.group.add(fl); }
  d.cam({ pos: V(0.25, 1.35, 2.55), look: V(0.55, 1.12, 3.1) });
  await d.narr('(빨간 글씨 전단: 「로봇이 당신의 밥그릇을 빼앗았다 — 휴먼 퍼스트」)', { emph: true });
  await d.line('tony', '…생각해 보죠.', { cam: 'close:tony' });
  d.hide(); await UI.fade(true, 600);
  d.save('ch2-ride');
}

/* ---------- 11:00 폭염 출장 수리 (액션) ---------- */
const STREET_CAST = () => {
  const npcM = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'sit'];
  return {
    tony: { at: 'tony', face: 0, motions: [...TONY, 'kneel'] },
    olivia: { name: '올리비아', at: V(-27.2, 0, 3.0), face: 0, motions: OLIVIA_M },
    riam: { name: '처음 보는 남자아이', at: V(-25.6, 0, 1.6), face: Math.PI / 2, motions: ['idle', 'walk', 'talk', 'yes', 'no', 'look', 'wave'] },
    audrey: { name: 'AD-7', at: 'spawn', face: Math.PI / 2, motions: AUD },
    bitty: { robot: 'bitty', name: '비티', at: V(-28.6, 0, 3.2), face: Math.PI / 2 },
    student: { model: 'npc2', name: '신문부 학생', at: 'student', face: Math.PI, motions: npcM },
    manager: { model: 'npc6', name: '관리인', at: 'manager', face: 0, motions: npcM },
    fanner: { model: 'npc5', name: '부채질하는 이웃', at: 'fanner', face: 0, motions: npcM },
    immigrant: { model: 'npc4', name: '이주민', at: 'immigrant', face: Math.PI, motions: npcM },
    volunteer: { model: 'npc1', name: '무더위 쉼터 자원봉사자 강 씨', at: 'volunteer', face: Math.PI / 2, motions: npcM },
    caster: { robot: 'bitty', name: '기상 캐스터 로봇', tint: 0.58, at: 'caster', face: 0 },
    courier: { robot: 'bitty', name: '배달 로봇', tint: 0.08, at: 'courier', face: -Math.PI / 2 },
    repair: { robot: 'bitty', name: '정전 복구 로봇', tint: 0.12, at: 'repair', face: 0 },
  };
};
async function ch2Ride(d) {
  const s = d.state; d.save('ch2-ride');
  await d.setMap(buildOldTown, STREET_CAST());
  const E = d.E, T = d.cast.tony; E.player = T;
  ['olivia', 'riam', 'audrey', 'bitty'].forEach(k => d.show(k, false));
  d.cast.fanner.play('sit');
  playMusic('street_t2', { fade: 1000 });
  await UI.fade(false, 800);
  d.cam({ pos: V(-4, 2.0, 2.4), look: V(-9, 1.2, 5.6) });
  await UI.caption('오전 11시. 옛 주거구역. 기온 37도.', 2200);
  await d.line(null, '토니 씨! 빵집 냉장고가 또 멈췄어요! 세탁소 다리미도요! 오늘 안에 와 줄 수 있어요?', { name: '동네 단체 대화방' });
  await d.line('tony', '실직 첫날부터 일복은 터졌네. …그래, 이게 내 일이지.', { cam: 'close:tony', anim: 'yes', emph: true });
  d.hide();
  const r = await withMusic('ride_t2', () => playScooter(d, { rider: 'tony' }));
  s.mg.scooter = { stars: Math.max(s.mg.scooter?.stars || 0, r.stars), done: r.done, faints: r.faints }; d.save();
  playMusic('street_t2', { fade: 800 });
  // 지나가며 본 장면 — 리암 2장 시작(11시, 올리비아와 리암)과 같은 시각
  d.show('olivia', true); d.show('riam', true);
  d.place('olivia', V(-27.2, 0, 3.0), 'riam'); d.place('riam', V(-25.6, 0, 1.6), 'olivia'); d.faceEach('olivia', 'riam');
  d.place('tony', V(-18.5, 0, -3.6), V(-26, 0, 2));
  d.cam({ pos: V(-17.6, 1.7, -4.6), look: V(-26.4, 1.3, 2.4) });
  await d.narr('(마지막 수리를 마치고 돌아오는 길. 골목 끝에 카메라를 멘 올리비아와, 처음 보는 깨끗한 신발의 남자아이가 서 있다.)');
  await d.line('tony', '…올리비아가 친구랑? 걔가 먼저 누구랑 다니는 건 처음 보네.', { cam: 'close:tony', anim: 'look' });
  await d.line('tony', '모른 척해 주자. 삼촌이 끼면 싫어하겠지.', { anim: 'talk' });
  d.show('olivia', false); d.show('riam', false);
  d.hide(); d.save('ch2-street');
}

/* ---------- 13:30 수리점 앞 · 14:00 정전 · 동네 출장 수리 (문항 9) ---------- */
async function ch2Street(d) {
  const s = d.state; d.save('ch2-street');
  if (!d.cast.immigrant) { await d.setMap(buildOldTown, STREET_CAST()); ['olivia', 'riam'].forEach(k => d.show(k, false)); d.cast.fanner.play('sit'); await UI.fade(false, 600); }
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('street_t2', { fade: 800 });
  if (!s.flags.t2_audrey) {
    d.show('audrey', true); d.show('bitty', true);
    d.place('tony', 'tony', V(-9, 0, 9)); T.play('kneel');
    d.cam({ pos: V(-6.4, 1.6, 2.4), look: V(-9.2, 1.0, 5.6) });
    await UI.caption('오후 1시 30분. 수리점 앞.', 2000);
    await d.narr('(가게 앞에서 선풍기를 고치는데, 손수레 바퀴 소리가 멈췄다. 넥서스 작업복. 순환센터의 그 AD-7이다. 옆에는 낡은 구형 로봇.)');
    d.place('audrey', V(-9, 0, 4.0), 'tony'); d.place('bitty', V(-7.8, 0, 3.6), 'tony'); T.play('idle'); d.faceEach('tony', 'audrey');
    if (s.bonds.audrey >= 6) await d.line('tony', '…너구나. 라디오 그 녀석.', { anim: 'look', cam: 'close:tony' });
    else await d.line('tony', '…넥서스 로봇이 여긴 왜 와.', { anim: 'no', cam: 'close:tony' });
    await d.line('audrey', '폐가전 수거입니다.', { cam: 'ots:tony:audrey' });
    await d.line('tony', '고칠 수 있는 건 두고 가. 내가 고칠게. 이 동네 사람들, 새것 살 돈 없어.', { anim: 'talk', cam: 'ots:audrey:tony' });
    T.setFace?.({ angry: 0.3 });
    await d.line('tony', '그리고 하나만 묻자. 너희 회사 때문에 이 동네만 전기가 끊긴다던데, 알고 있었냐?', { cam: 'close:tony', anim: 'argue' });
    T.setFace?.({});
    const told = s.bonds.audrey >= 8;
    if (told) {
      await d.line('audrey', '네. 헬리오스 배분표를 봤습니다. 타워 지역 100%, 이곳 3~5구역 0%.', { cam: 'close:audrey' });
      T.setFace?.({ surprised: 0.4 }); await d.line('tony', '…로봇이 그런 걸 말해 줘도 되는 거야?', { cam: 'close:tony' });
      T.setFace?.({}); await d.line('tony', '고맙다. 처음으로 누가 숫자를 똑바로 말해 줬네.', { cam: 'close:tony', anim: 'yes' }); d.bond('audrey', 5); d.bond('robots', 3);
    } else {
      await d.line('audrey', '저는 전력 배분에 관여하지 않습니다.', { cam: 'close:audrey' });
      await d.line('tony', '그래. 다들 그렇게 말하더라. 아무도 안 정했는데 우리 동네만 꺼지지.', { cam: 'close:tony', anim: 'no' });
    }
    s.flags.t2_audrey_told = told;
    d.walk('audrey', V(6, 0, 2.6), { speed: 1.3 }); d.walk('bitty', V(7, 0, 2.0), { speed: 1.2 });
    await wait(1400); d.show('audrey', false); d.show('bitty', false);
    // ▶2A
    d.place('fanner', V(-6.6, 0, 3.4), 'tony'); d.faceEach('tony', 'fanner');
    await d.line('fanner', '토니, 방금 넥서스 로봇이랑 무슨 얘기 했어? 다들 쳐다보던데.', { cam: 'ots:tony:fanner', anim: 'talk' });
    const c = await d.choice('2A', '토니는 이웃에게…', [
      { label: told ? '들은 대로 전한다 — "타워 100%, 우리 0%래."' : '들은 대로 전한다 — "자기는 모른대."', flag: 't2_shared' },
      { label: '"별 얘기 아냐. 고물 수거하러 왔대."', flag: 't2_hid' },
      { label: '"로봇 말을 어떻게 믿어. 다 회사 편이지."', flag: 't2_distrust' },
    ]);
    if (c.index === 0) { await d.line('fanner', told ? '…진짜야? 로봇이 그걸 말해 줬다고? 동네 사람들한테 알려야겠네.' : '모른대? …로봇도 모르는 걸 누가 알아.', { cam: 'close:fanner', anim: 'think' }); d.bond('robots', 2); }
    else if (c.index === 1) await d.line('fanner', '그래? …요즘 다들 예민하니까.', { cam: 'close:fanner' });
    else { await d.line('fanner', '하긴. 넥서스 거니까.', { cam: 'close:fanner', anim: 'no' }); d.bond('robots', -3); }
    d.place('fanner', 'fanner', V(2, 0, 0)); d.cast.fanner.play('sit');
    s.flags.t2_audrey = true; d.save();
  }
  // 14:00 순환 정전
  if (!s.flags.t2_blackout) {
    d.cam({ pos: V(-4, 3.0, 0), look: V(-9, 2.6, 6) });
    UI.sfx('bad'); E.map.blackout?.();
    await UI.caption('오후 2시. 순환 정전. 동네 간판 불이 한꺼번에 꺼진다.', 2400, { emph: true });
    await d.line('tony', '…또. 이 더위에.', { cam: 'close:tony', anim: 'no' });
    await d.line(null, '토니 씨, 정전 난 김에 동네 고장 난 것 좀 봐 줄 수 있어요? 무더위 쉼터 앞에 다들 모여 있어요!', { name: '동네 단체 대화방' });
    s.flags.t2_blackout = true; d.save();
  } else E.map.blackout?.();
  E.follow(true);
  const QS = ['c2q1', 'c2q3', 'c2q4', 'c2q6', 'c2q7', 'c2q10', 'c2q11', 'c2q12', 'c2q13'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('정전된 동네 출장 수리', `${done()} / ${QS.length}`); if (done() >= QS.length) d.endExplore('all'); };
  const meet = (id, pos) => { d.place('tony', pos, id); d.face(id, 'tony', true); d.cam(`ots:tony:${id}`); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('student', 'student', '신문부 학생 (노트북 배터리)', ['c2q1'], async () => {
      meet('student', V(14, 0, 4.2));
      await d.line('student', '아저씨, 노트북 배터리가 다 됐어요! 정전이라 충전도 못 하고… 기사 마감인데.', { anim: 'talk' });
      await d.narr('(토니가 스쿠터 배터리에 선을 이어 노트북을 살렸다.)');
      await d.line('student', '살았다! 그 김에 기사 문장 하나만 봐 주세요.', { anim: 'yes' });
      await d.quiz('c2q1', '신문부 학생');
    }),
    spot('courier', 'courier', '그늘의 배달 로봇', ['c2q3'], async () => {
      d.place('tony', V(32, 0, -3.6), 'courier'); d.face('courier', 'tony', true); d.cam({ pos: V(30.6, 1.5, -2.4), look: V(33.6, 0.8, -4.6) });
      await d.line('courier', '삐빅… 냉각 팬 고장. 과열 위험. 화면에 도움 요청 문구를 띄우는 중입니다.', { name: '배달 로봇' });
      await d.line('tony', '…로봇도 더우면 멈추는구나. 팬 날개에 먼지가 꽉 찼네. 잠깐 있어 봐.', { cam: 'close:tony', anim: 'think' });
      await d.quiz('c2q3', '배달 로봇의 화면');
      await d.line('courier', '팬 회전 정상. 감사합니다. …사람이 고쳐 준 것은 처음입니다.', { name: '배달 로봇' });
      d.bond('robots', 3);
    }),
    spot('manager', 'manager', '정전 안내문 붙이는 관리인', ['c2q4'], async () => {
      meet('manager', V(-20, 0, -4.8));
      await d.line('manager', '토니 씨, 이 안내문 붙이는데 주민들이 와서 한마디씩 하고 가네. 뭐가 사실이고 뭐가 그냥 화풀이인지…', { anim: 'think' });
      await d.quiz('c2q4', '관리인');
    }),
    spot('immigrant', 'immigrant', '이주민 (휴대용 선풍기)', ['c2q7'], async () => {
      meet('immigrant', V(-14, 0, 4.4));
      await d.line('immigrant', '이 휴대용 선풍기, 고향에서 가져온 거예요. 고향은 1년 내내 더웠는데… 여기 여름도 만만치 않네요.', { anim: 'talk' });
      await d.narr('(토니가 접촉 불량인 건전지 단자를 닦아 주자 날개가 다시 돌았다.)');
      await d.quiz('c2q7', '이주민');
    }),
    spot('volunteer', 'volunteer', '무더위 쉼터 자원봉사자', ['c2q6', 'c2q10'], async () => {
      meet('volunteer', V(27.8, 0, -4.4));
      await d.line('volunteer', '토니 씨! 아침에 일자리 센터에서 봤죠? 나 여기 쉼터 봉사도 해요. 발전기 좀 봐 주고, 이 현수막 숫자도 같이 봐 줘요.', { anim: 'wave' });
      await d.quiz('c2q6', '에너지 절약 캠페인 띠그래프');
      await d.line('volunteer', '공장이 커지고 도시가 커지면서 우리 같은 동네가 이렇게 됐잖아요. 그래도 다들 할 일이 있어요.', { anim: 'talk' });
      await d.quiz('c2q10', '무더위 쉼터 자원봉사자');
    }),
    spot('fanner', V(2, 0, -4.8), '부채질하는 이웃 (선풍기 수리)', ['c2q11'], async () => {
      d.place('tony', V(2, 0, -4.6), 'fanner'); d.face('fanner', 'tony', true); d.cam('ots:tony:fanner');
      await d.line('fanner', '아까 그 선풍기, 정전 끝나면 돌아가겠지? 여름이 갈수록 길어지는 것 같아.', { anim: 'talk' });
      await d.quiz('c2q11', '부채질하는 이웃');
    }),
    spot('caster', 'caster', '기상 캐스터 로봇', ['c2q12'], async () => {
      d.place('tony', V(20, 0, -4.2), 'caster'); d.face('caster', 'tony', true); d.cam({ pos: V(18.6, 1.4, -3.2), look: V(20, 0.9, -5.8) });
      await d.line('caster', '삐빅. 오늘 낮 최고 38도. 그림자 길이로 보는 계절 퀴즈! 정답자에게는… 시원한 바람 대신 박수를 드립니다.', { name: '기상 캐스터 로봇' });
      await d.quiz('c2q12', '기상 캐스터 로봇');
    }),
    spot('repair', 'repair', '정전 복구 로봇', ['c2q13'], async () => {
      d.place('tony', V(-26, 0, -4.6), 'repair'); d.face('repair', 'tony', true); d.cam({ pos: V(-24.4, 1.5, -3.4), look: V(-26, 0.9, -6) });
      await d.line('repair', '변압기 과부하. 주민 여러분, 전기 절약 수칙을 지켜 주십시오.', { name: '정전 복구 로봇' });
      await d.line('tony', '절약은 우리 동네만 하냐. 타워에 가서 말해.', { cam: 'close:tony', anim: 'argue' });
      await d.quiz('c2q13', '정전 복구 로봇');
    }),
  ];
  after();
  if (done() < QS.length) await d.explore('정전된 동네 출장 수리', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 올리비아가 리암을 데려옴 — 리암 2장 「토니와 만남」과 같은 장면 (토니 쪽에서)
  d.show('olivia', true); d.show('riam', true);
  d.place('tony', 'tony', V(-9, 0, 9)); T.play('kneel');
  d.place('riam', V(-8.4, 0, 3.6), 'tony'); d.place('olivia', V(-9.8, 0, 3.8), 'tony');
  d.cam({ pos: V(-6.6, 1.6, 1.8), look: V(-9.2, 1.0, 5.6) });
  await UI.caption('오후 5시. 수리점 앞.', 1800);
  await d.line('olivia', '삼촌! 나 왔어. 얘는 리암. 전학생이야, 지도 과제 짝꿍.', { anim: 'wave', cam: 'close:olivia' });
  d.cast.riam.displayName = '리암';
  T.play('idle'); d.faceEach('tony', 'riam');
  await d.line('tony', '…올리비아가 친구를 데려왔어? 처음이네.', { anim: 'look', cam: 'ots:riam:tony' });
  await d.line('tony', '근데 너, 신발이 왜 이렇게 깨끗해? 타워 동네 애냐?', { anim: 'think', cam: 'close:tony' });
  await d.line('riam', '…그건 비밀이에요. 대신 아저씨 수리점은 언제부터 하셨어요?', { cam: 'close:riam' });
  await d.line('tony', '허, 말 돌리는 거 봐라. …3년 됐다. 센터 일 끝나고 밤에만 하던 거지만.', { anim: 'talk', cam: 'close:tony' });
  await d.line('tony', '됐다. 들어와. 정전이라 찬 건 없지만, 밥은 먹고 가.', { anim: 'talk', cam: 'close:tony' });
  d.hide(); await UI.fade(true, 800);
  d.save('ch2-dinner');
}

/* ---------- 19:00 정전된 수리점의 저녁 · 주요 퀘스트 「회로 수리」 ---------- */
async function ch2Dinner(d) {
  const s = d.state; d.save('ch2-dinner');
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    tony: { at: V(2.3, 0, -0.9), face: Math.PI, motions: [...TONY, 'kneel'] },
    olivia: { name: '올리비아', at: V(3.6, 0, 2.6), face: Math.PI, motions: OLIVIA_M },
    riam: { name: '리암', at: V(0.6, 0, 2.6), face: Math.PI, motions: ['idle', 'walk', 'talk', 'yes', 'no', 'look', 'sit', 'think'] },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('dinner_t2', { fade: 1200 });
  T.play('kneel');
  d.cam({ pos: V(-0.6, 1.8, 2.6), look: V(2.2, 0.6, -1.2) });
  await UI.fade(false, 900);
  await UI.caption('저녁 7시. 정전 다섯 시간째. 2층이 찜통이라 가게 바닥에 상을 폈다.', 2800);
  if ((s.mg.circuit?.stars || 0) < 2) {
    await d.line('olivia', '삼촌, 깜깜해서 반찬도 안 보여. 비상등 좀 켜 줘.', { anim: 'talk', cam: 'close:olivia' });
    d.place('riam', V(1.5, 0, -0.6), 'junkLook');
    await d.line('tony', '선풍기라도 돌려야지. 학생, 랜턴 좀 비춰 봐. 오늘은 손으로 다 고친다.', { anim: 'talk', cam: 'ots:riam:tony' });
    d.hide();
    const r = await withMusic('circuit_t2', () => playCircuit());
    s.mg.circuit = { stars: Math.max(s.mg.circuit?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
    playMusic('dinner_t2', { fade: 800 });
    await d.narr('(딸깍. 비상등이 켜지고 선풍기가 돌았다. 못 끝에는 나사 세 개가 달라붙어 있었다.)', { cam: { pos: V(1.6, 1.3, -0.2), look: V(2.5, 0.4, -1.6) } });
    T.setFace?.({ happy: 0.4 });
    await d.line('tony', '봐라. 전기 끊겨도 건전지 하나면 다 된다. 사람 손으로 고치면.', { anim: 'yes', cam: 'close:tony', emph: true });
    T.setFace?.({});
  }
  for (const [k, seat] of [['riam', 'riamSeat'], ['olivia', 'oliviaSeat'], ['tony', 'tonySeat']]) { d.place(k, seat, 'table'); d.cast[k].play('sit'); }
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await d.line('olivia', '삼촌 반찬 진짜 많이 했다. 손님 온다고.', { anim: 'talk' });
  await d.line('tony', '손님은 무슨. 먹어. 랜턴 건전지 아까우니까 빨리.', { anim: 'talk2' });
  if (!s.quiz.c2q14?.done) {
    await d.line('olivia', '아 맞다, 리암. 과학 숙제에 회로 문제 있었지? 방금 삼촌이 고친 거랑 똑같아. 삼촌이 문제 내 봐!', { anim: 'point', cam: 'close:olivia' });
    await d.quiz('c2q14', '올리비아의 과학 숙제', { npc: '올리비아의 과학 숙제' });
    await d.line('olivia', '역시 수리왕.', { anim: 'yes' });
  }
  // 토니의 "눈엣가시" — 리암 2장과 같은 장면
  playMusic('tension', { fade: 600 });
  await d.line('olivia', '리암네 동네는 로봇이 많아? 우리 동네엔 요즘 넥서스 로봇이 자꾸 와.', { cam: 'close:olivia' });
  T.setFace?.({ angry: 0.35 });
  await d.line('tony', '넥서스 깡통들. 오늘 일자리 센터 갔더니 거기까지 로봇이더라. 눈엣가시야.', { cam: 'close:tony', anim: 'argue' });
  await d.line('tony', '진짜야. 그 깡통들은 **다 고철로 녹여 버려야 돼.** 그래야 사람이 산다.', { emph: true, cam: 'close:tony' });
  T.setFace?.({});
  await d.narr('(리암의 숟가락이 멈췄다. 아주 잠깐.)', { cam: 'close:riam' });
  await d.line('riam', '로봇도… 사람을 도우려고 만든 거잖아요. 오늘 본 배달 로봇은 그늘에서 쉬고 있었어요. 더워서요.', { cam: 'close:riam' });
  await d.line('tony', '…학생이 뭘 안다고. 그 로봇 하나가 사람 셋 일을 한다.', { cam: 'close:tony' });
  await d.line('olivia', '삼촌. 리암 말도 맞아. …로봇이 일자리를 뺏은 게 아니라, 그렇게 정한 사람들이 있잖아.', { emph: true, cam: 'close:olivia' });
  await d.narr('(토니는 대답하지 않고 랜턴만 바라봤다.)', { cam: { pos: V(-0.6, 1.4, 0.8), look: V(0.9, 1.0, 0.9) } });
  const c = await d.choice('2B', '말없이 랜턴을 보며, 토니는 속으로…', [
    { label: '"…맞는 말일지도. 내가 미운 건 정말 로봇일까."', flag: 't2_doubt' },
    { label: '"애들이 뭘 알아. 잘려 본 적도 없으면서."', flag: 't2_hard' },
    { label: '"엘라라면 뭐라고 했을까."', flag: 't2_ella' },
  ]);
  if (c.index === 0) { await d.narr('(배달 로봇의 말이 떠올랐다. "사람이 고쳐 준 것은 처음입니다.")', { emph: true }); d.bond('robots', 5); d.bond('olivia', 3); }
  else if (c.index === 1) { await d.narr('(토니는 숟가락을 다시 들었다. 밥맛이 하나도 없었다.)'); d.bond('olivia', -2); }
  else { await d.narr('(엘라는 고장 난 건 뭐든 "아직 쓸 수 있어"라고 했었다. 사람이든, 물건이든.)', { emph: true }); d.bond('olivia', 4); d.bond('robots', 2); }
  playMusic('dinner_t2', { fade: 1200 });
  await d.line('olivia', '리암. 다 먹었으면 옥상 가자. 보여 줄 거 있어.', { cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 800);
  d.save('ch2-night');
}

/* ---------- 21:30 휴먼 퍼스트 회원의 방문 ▶2C ---------- */
async function ch2Night(d) {
  const s = d.state; d.save('ch2-night');
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    tony: { at: V(0.4, 0, 2.2), face: 0, motions: TONY },
    recruit: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(0.2, 0, 3.6), face: Math.PI, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('night_t2', { fade: 1200 });
  d.faceEach('tony', 'recruit');
  d.cam({ pos: V(-1.8, 1.6, 1.2), look: V(0.3, 1.4, 3.4) });
  await UI.fade(false, 800);
  await UI.caption('밤 9시 30분. 아이들은 옥상에 있다. 가게 문을 두드리는 소리.', 2600);
  await d.line('recruit', '약속대로 왔어요. 모레 월요일 밤 아홉 시, 옛 지하철 창고에서 모임이 있어요. 잘린 사람들끼리 정보도 나누고요.', { cam: 'ots:tony:recruit', anim: 'talk' });
  await d.line('recruit', '넥서스가 9년 전 그 타워 화재 기록을 봉인했다는 소문도 있어요. …토니 씨 여동생 일, 우리도 알아요.', { emph: true, anim: 'think' });
  T.setFace?.({ sad: 0.4 });
  await d.line('tony', '…엘라 얘기는 꺼내지 마요.', { cam: 'close:tony', anim: 'no' });
  T.setFace?.({});
  const c = await d.choice('2C', '토니는 휴먼 퍼스트의 초대에…', [
    { label: '"…한 번만 가 보죠. 듣기만 할 거예요."', flag: 't2_hf_yes' },
    { label: '"전 안 갑니다. 화내는 걸로 밥이 나오진 않아요."', flag: 't2_hf_no' },
  ]);
  if (c.index === 0) {
    await d.line('recruit', '잘 생각했어요. 사람은 사람 편이어야죠.', { anim: 'yes', cam: 'close:recruit' });
    await d.narr('(강 씨가 돌아간 뒤, 토니는 오래 전단을 내려다보았다.)');
  } else {
    await d.line('recruit', '…마음 바뀌면 연락해요. 넥서스가 또 뭘 빼앗아 가기 전에.', { anim: 'no', cam: 'close:recruit' });
    d.bond('robots', 2);
  }
  d.hide();
  await d.narr('(옥상에서 올리비아의 웃음소리가 들렸다. 정전된 동네에서 들린 오늘의 유일한 밝은 소리였다.)', { cam: { pos: V(0.6, 1.4, 1.2), look: V(0, 3.0, -1) } });
  d.save('ch2-summary');
}

async function ch2Summary(d) {
  const s = d.state; d.save('ch2-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c2q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 2장 · 꺼지는 불빛',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 회로 수리', value: stars(s.mg.circuit?.stars) },
      { label: '액션 · 폭염 출장 수리', value: stars(s.mg.scooter?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: TONY_FLOW, path: s.path, next: '3장 · 들켜버린 마음',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-done');
}
