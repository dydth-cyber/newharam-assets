// 오드리 · 오프닝 「AD-7」 + 1장 「순환하는 도시」
import { THREE } from './engine.js';
import { buildFactory, buildRecycleCenter, buildOldTown, buildColdRoom } from './maps.js';
import * as UI from './ui.js';
import { playSortLine } from './mg_sortline.js';
import { playIntro } from './intro.js';
import { playGraph } from './mg_graph.js';
import { playHeatRun } from './mg_heatrun.js';
import { playMusic, withMusic } from './audio.js';
import { chapter3, CH3_SCENES } from './story_audrey3.js';
import { chapter4, CH4_SCENES } from './story_audrey4.js';
import { chapter5, CH5_SCENES } from './story_audrey5.js';
import { chapter6, CH6_SCENES } from './story_audrey6.js';
import { chapter7, CH7_SCENES } from './story_audrey7.js';
import { chapter8, CH8_SCENES } from './story_audrey8.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
export const AUDREY_FLOW = [
  { id: 'O1', label: '정당한 명령', options: [{ label: '감독관이 판단' }, { label: '"누가 판단합니까?"' }, { label: '침묵' }] },
  { id: '1A', label: '낡은 라디오', options: [{ label: '폐기' }, { label: '수리 대기' }, { label: '멈춤' }] },
  { id: '1B', label: '비티의 부탁', options: [{ label: '몰래 보냄' }, { label: '규정대로 거절' }, { label: '감독관에게 요청' }] },
  { id: '1C', label: '토니의 말', options: [{ label: '사실대로' }, { label: '"좋아하셨습니까?"' }, { label: '침묵' }] },
];
const PRINCIPLES = ['① 인간을 해치지 않는다.', '② 정당한 명령에 따른다.', '③ 로봇임을 숨기지 않는다.', '④ 자원을 낭비하지 않는다.', '⑤ 자신을 보호한다.'];

export async function runAudrey(d) {
  d.names = { tony: '토니', bitty: '비티', olivia: '올리비아' };
  const s = d.state;
  s.bonds ??= { tony: 20, bitty: 40, olivia: 0 };
  s.chapterStart ??= { ...s.bonds };
  if (s.scene === 'done') s.scene = 'ch2-start'; // 1장을 마친 기록
  const order = ['opening', 'ch1-start', 'ch1-radio', 'ch1-line', 'ch1-explore', 'ch1-evening', 'ch1-summary', 'ch2-start', 'ch2-center', 'ch2-town', 'ch2-bitty', 'ch2-night', 'ch2-summary', 'ch2-done', ...CH3_SCENES, ...CH4_SCENES, ...CH5_SCENES, ...CH6_SCENES, ...CH7_SCENES, ...CH8_SCENES];
  let at = order.indexOf(s.scene); if (at < 0) at = 0;
  if (at <= 0) {
    if (!s.flags.introSeen) { await playIntro(); s.flags.introSeen = true; d.save(); }
    await opening(d);
  }
  if (at <= 6) { await chapter1(d, order[Math.max(1, at)]); at = 7; }
  if (at <= 12) { await chapter2(d, order[Math.max(7, at)]); at = 13; }
  if (at <= order.indexOf('ch3-summary')) await chapter3(d);
  if (order.indexOf(s.scene) <= order.indexOf('ch4-summary')) await chapter4(d);
  if (order.indexOf(s.scene) <= order.indexOf('ch5-summary')) await chapter5(d);
  if (order.indexOf(s.scene) <= order.indexOf('ch6-summary')) await chapter6(d);
  if (order.indexOf(s.scene) <= order.indexOf('ch7-summary')) await chapter7(d);
  if (order.indexOf(s.scene) <= order.indexOf('ch8-summary')) await chapter8(d);
}

/* ================= 오프닝 ================= */
async function opening(d) {
  d.save('opening');
  await d.setMap(buildFactory, {
    audrey: { at: 'wake', face: Math.PI / 2 * 0, motions: COMMON },
    bitty: { robot: 'bitty', name: '비티', at: 'bitty', face: -Math.PI / 2 },
    vernon: { at: 'doorIn', face: Math.PI, motions: ['idle', 'walk', 'talk', 'argue', 'point'] },
  });
  const P = d.P, A = d.cast.audrey, E = d.E;
  E.player = A; d.show('vernon', false);
  const panel = E.map.panel.userData.tex;
  panel.redraw([{ t: 'NEXUS 교육 시스템', size: 60, color: '#6fc3ff' }, { t: '대기 중…', size: 44, weight: 400 }]);
  await UI.fade(true, 0);
  d.cam({ pos: V(-4.5, 1.45, 1.25), look: V(-4.5, 1.4, 0) });
  A.setFace({ relaxed: 0 }, true);
  await UI.caption('AD-7 · 신형 노동 안드로이드 · 기동합니다.', 2200);
  await UI.fade(false, 1400);
  await d.line(null, '좋은 아침입니다, AD-7. 지금부터 기본 교육을 시작합니다.', { name: '교육 AI' });
  d.cam({ pos: V(3.8, 2.6, 3.8), look: V(-2, 1.4, -2) });
  await d.walk('audrey', 'panelStand', { faceAfter: P.panelLook });
  d.look('audrey', P.panelLook);
  await d.line(null, '첫째. 모든 휴머노이드가 지켜야 할 다섯 가지 기본 원칙입니다.', { name: '교육 AI', cam: { pos: V(0.3, 1.9, 2.6), look: V(0, 2.2, -4.8) } });
  for (let i = 1; i <= 5; i++) { panel.redraw([{ t: '휴머노이드 기본 원칙', size: 46, color: '#6fc3ff' }, ...PRINCIPLES.slice(0, i).map(t => ({ t, size: 48, align: 'left' }))]); UI.sfx('tick'); await new Promise(r => setTimeout(r, 650)); }
  await d.line(null, '다섯 가지 원칙을 기억하십시오. 모든 판단은 이 원칙에서 시작합니다.', { emph: true, name: '교육 AI' });
  d.face('audrey', V(0, 0, 4)); d.look('audrey', null);
  await new Promise(r => setTimeout(r, 400));
  await d.line('audrey', '입력 완료. 다섯 가지 원칙을 이해했습니다.', { anim: 'yes', cam: 'close:audrey' });
  await d.line(null, '둘째. 문제를 만났을 때 따르는 순서입니다. 순서를 맞게 배열하십시오.', { name: '교육 AI' });
  await d.quiz('q13', '교육 AI');
  await d.line(null, '정확합니다. 셋째, 실습입니다. 옆 칸의 B-3에게 가십시오.', { name: '교육 AI' });
  panel.redraw([{ t: '실습 3 · 동료 기체와 협업', size: 52, color: '#6fc3ff' }, { t: '→ 동쪽 실습 칸', size: 46, weight: 400 }]);
  d.hide();
  // 실습 칸으로 걸어가기
  await d.explore('옆 실습 칸의 B-3에게 가기', [{ id: 'bitty', at: 'bittyTalk', label: 'B-3에게 말 걸기', main: true, end: true }]);
  await bittyScene(d);
  await vernonScene(d);
}

async function bittyScene(d) {
  d.save('opening');
  d.place('audrey', 'bittyTalk'); d.face('audrey', 'bitty', true); d.face('bitty', 'audrey', true);
  d.look('audrey', 'bitty');
  d.cam({ pos: V(9.9, 1.35, 1.9), look: V(10.4, 0.8, -0.2) });
  await d.line('bitty', '삐릭. 안녕, 신형! 나는 B-3. 다들 비티라고 불러.', { anim: 'wave', name: '비티' });
  await d.line('bitty', '지금 낙하산 실험 중이야. 크기가 다른 낙하산 두 개를 떨어뜨려서, 어느 쪽이 더 천천히 떨어지는지 보려고.', { cam: { pos: V(10.2, 1.9, 0.2), look: V(12, 1.8, 0) } });
  // 낙하산 떨어뜨리기 (높이가 다름)
  const A = d.P.chuteA, B = d.P.chuteB; const ya = A.position.y, yb = B.position.y;
  await new Promise(res => { let t = 0; const hk = dt => { t += dt; A.position.y = Math.max(0.3, ya - t * 0.9); B.position.y = Math.max(0.3, yb - t * 0.7); if (t > 2.6) { d.E.hooks.delete(hk); res(); } }; d.E.hooks.add(hk); });
  await d.line('bitty', '근데 한쪽은 높은 데서, 한쪽은 낮은 데서 떨어뜨렸더니 결과가 엉망이 됐어.', { anim: 'no', cam: { pos: V(9.9, 1.35, 1.9), look: V(10.4, 0.8, -0.2) } });
  A.position.y = ya; B.position.y = yb;
  await d.quiz('q14', '비티');
  await d.line('bitty', '역시 신형은 다르네! 난 맨날 이런 걸 까먹어서 \'재교육 대상\'이야.', { anim: 'thumbs' });
  await d.line('audrey', 'B-3. 당신의 부품은 표준 수명보다 4년 오래되었습니다. 교체 대상입니까?', { cam: 'close:audrey' });
  d.cast.bitty.setFace({ sad: 0.7 });
  await d.line('bitty', '…삐릭. 그런 건 크게 말하는 거 아니야, 신형.', { cam: { pos: V(10, 1.1, 0.8), look: V(10.6, 0.85, 0) } });
  await d.line('audrey', '기록합니다. \'크게 말하지 않는다.\'', { anim: 'think', cam: 'close:audrey' });
  d.cast.bitty.setFace({});
}

async function vernonScene(d) {
  const P = d.P;
  d.show('vernon', true); d.place('vernon', 'doorIn', 'audrey');
  d.place('audrey', V(-1.2, 0, 0.6)); d.face('audrey', 'door', true);
  d.place('bitty', V(2.6, 0, 1.4), 'audrey');
  d.cam({ pos: V(-1.6, 1.45, -0.6), look: V(-4.5, 1.4, 4.6) });
  await d.walk('vernon', 'vernonIn', { faceAfter: 'audrey' });
  d.look('audrey', 'vernon');
  await d.line('vernon', 'AD-7, 교육 끝났나? 오늘부터 \'뉴하람 순환센터\'에 배치다. 거기 있던 인간 직원 자리야.', { anim: 'talk', cam: 'low:vernon', name: '감독관 버논' });
  await d.line('vernon', '질문 있나? 없겠지. 너희는 질문 같은 건 안 하니까.', { anim: 'point', name: '감독관 버논' });
  await d.line(null, 'AD-7, 기본 교육 마지막 확인입니다. 원칙 ② \'정당한 명령에 따른다\'를 어떻게 이해했습니까?', { name: '교육 AI', cam: 'close:audrey' });
  const c = await d.choice('O1', '원칙 ②를 어떻게 이해했다고 답할까?', [
    { label: '"명령이 정당한지는 감독관님이 판단합니다."', flag: 'audrey_q_obey' },
    { label: '"\'정당하다\'는 것은 누가 판단합니까?"', flag: 'audrey_q_why' },
    { label: '(아무 말도 하지 않는다)', flag: 'audrey_q_silent' },
  ]);
  if (c.index === 0) { await d.line('audrey', '명령이 정당한지는 감독관님이 판단합니다.'); await d.line('vernon', '모범 답안이군.', { anim: 'yes', cam: 'low:vernon', name: '감독관 버논' }); }
  else if (c.index === 1) { await d.line('audrey', '\'정당하다\'는 것은 누가 판단합니까?', { anim: 'think' }); d.cast.vernon.setFace({ surprised: 0.4 }); await d.line('vernon', '…교육 기록에 표시해 둬.', { cam: 'close:vernon', name: '감독관 버논' }); d.cast.vernon.setFace({}); }
  else { await d.line(null, '응답 없음. 기록합니다.', { name: '교육 AI' }); await d.line('vernon', '역시. 질문 같은 건 없지.', { name: '감독관 버논' }); }
  d.hide();
  d.walk('vernon', 'doorIn');
  d.cam({ pos: V(1.5, 1.6, 2.6), look: V(-3, 1.1, 3) });
  await d.walk('audrey', 'door', { speed: 1.3 });
  d.face('audrey', 'bitty'); d.look('audrey', 'bitty');
  await d.line('bitty', '삐릭. 잘 가, 신형. …아니, 오드리. 이름 있는 게 좋잖아.', { anim: 'wave', name: '비티', cam: { pos: V(-3.4, 1.4, 2.4), look: V(1.5, 0.8, 1.4) } });
  await d.line('audrey', '오드리. …기록합니다.', { cam: 'close:audrey' });
  d.bond('bitty', 5);
  d.hide();
  await UI.fade(true, 900);
  d.save('ch1-start');
}

/* ================= 1장 ================= */
async function chapter1(d, from) {
  await d.setMap(buildRecycleCenter, {
    audrey: { at: 'gate', face: Math.PI, motions: [...COMMON, 'pickup', 'typing'] },
    tony: { at: 'tonyStart', face: 'gate', motions: ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sadwalk', 'look', 'pickup', 'carry'] },
    junior: { model: 'npc6', name: '박 주임', at: 'junior', face: 'gate', motions: ['idle', 'talk', 'wave', 'argue'] },
    vernon: { at: V(4, 0, -4.2), face: Math.PI, motions: ['idle', 'talk', 'point', 'typing'] },
    clerk: { model: 'npc5', name: '창고 직원', at: 'warehouse', face: Math.PI / 2, motions: ['idle', 'think', 'talk'] },
    worker: { model: 'npc1', name: '휴게실 직원', at: V(12.2, 0, -0.8), face: Math.PI / 2, motions: ['idle', 'argue', 'talk'] },
    courier: { robot: 'bitty', name: '택배 로봇', tint: 0.08, at: 'dock', face: -Math.PI / 2 },
    librarian: { robot: 'bitty', name: '도서 분류 로봇', tint: 0.75, at: 'bookRobot', face: Math.PI / 2 },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  d.show('vernon', false);
  if (from === 'ch1-evening' || from === 'ch1-summary') return evening(d);
  if (from === 'ch1-start') {
    await UI.fade(false, 200);
    await UI.titleCard('순환하는 도시', '1장');
    await arrival(d); from = 'ch1-radio';
  }
  if (from === 'ch1-radio') { await radioScene(d); from = 'ch1-line'; }
  if (from === 'ch1-line') { await sortLineScene(d); from = 'ch1-explore'; }
  if (from === 'ch1-explore') await exploreCenter(d);
  await evening(d);
}

async function arrival(d) {
  d.save('ch1-start');
  const P = d.P;
  d.place('audrey', 'spawn', V(0, 0, 0));
  d.cam({ pos: V(5.5, 2.4, 22), look: V(0, 3.5, 9) });
  await d.walk('audrey', V(0, 0, 13), { speed: 1.4 });
  d.faceEach('junior', 'audrey'); d.look('tony', 'audrey');
  await d.line('junior', '네가 새로 온… 그거구나. 토니 형! 신입 왔어요.', { anim: 'wave', cam: 'ots:audrey:junior' });
  d.face('tony', 'audrey'); d.cast.tony.setFace({ angry: 0.3 });
  await d.line('tony', '…신입? 저게?', { anim: 'think', cam: 'close:tony' });
  await d.line('junior', '오늘 형 마지막 날이잖아요. 인수인계는 해 주고 가요.', { anim: 'talk', cam: 'two:junior:tony' });
  d.cast.tony.setFace({ sad: 0.3 });
  await d.line('tony', '내 자리 가져가는 애한테 일을 가르쳐 주라고. 재밌네.', { anim: 'no', cam: 'close:tony' });
  d.look('audrey', 'tony'); d.face('audrey', 'tony');
  await d.line('audrey', '안녕하십니까. AD-7입니다. 당신의 업무를 인수받습니다.', { cam: 'ots:tony:audrey' });
  d.cast.tony.setFace({});
  await d.line('tony', '그래, 잘 들어. 여긴 \'버리는 곳\'이 아니라 \'다시 쓰는 곳\'이야. 간판 봤지? 따라와.', { anim: 'point', cam: 'ots:audrey:tony' });
  d.hide(); d.look('tony', null);
  d.walk('tony', V(-7.4, 0, 6.6));
  await d.explore('토니를 따라 분류장으로 가기', [{ id: 'scrap', at: V(-7.6, 0, 6.2), label: '토니에게 가기', main: true, end: true }]);
  // 1-2 고철 더미
  d.place('audrey', V(-7.6, 0, 7.4)); d.faceEach('audrey', 'tony');
  d.cast.tony.play('pickup');
  await d.line('tony', '이거 뭐로 보여?', { cam: 'ots:audrey:tony' });
  d.cam({ pos: V(-7.6, 1.0, 6.8), look: d.P.hexPart });
  await d.narr('(바닥에 반짝이는 입체도형 모양 금속 부품이 놓여 있다.)');
  await d.quiz('q5', '토니');
  await d.line('tony', '빠르네. 하긴 그러라고 만들었겠지.', { cam: 'close:tony', anim: 'talk2' });
  await d.line('tony', '저기 납작하게 펴진 상자 있지? 접어서 부품 담아.', { anim: 'point' });
  d.cam({ pos: V(-7.6, 1.2, 5.6), look: d.P.flatBox });
  await d.quiz('q6', '토니');
  await d.line('tony', '…됐어. 다음은 폐가전 코너야. 거기가 제일 골치 아프거든.', { cam: 'close:tony', anim: 'talk' });
  d.hide();
  d.save('ch1-radio');
}

async function radioScene(d) {
  const P = d.P;
  d.place('tony', V(-10, 0, -8.6), 'radioStand');
  await d.explore('폐가전 코너에서 물건 분류하기', [{ id: 'radio', at: 'radioStand', label: '낡은 라디오 살펴보기', main: true, end: true }]);
  d.place('audrey', 'radioStand', 'radio');
  d.cam({ pos: V(-10.6, 1.5, -9.0), look: V(-11.4, 1.0, -10.4) });
  d.cast.audrey.play('pickup');
  await d.line('audrey', '분류 대상: 휴대용 라디오. 제조 37년 전, 작동 불가. 규정상 \'폐기\'입니다.', {});
  d.place('tony', V(-10.2, 0, -9.0)); d.faceEach('tony', 'audrey');
  await d.line('tony', '그거 내가 고칠 수 있어. 스피커만 갈면 돼.', { cam: 'ots:audrey:tony', anim: 'point' });
  d.cast.tony.setFace({ sad: 0.2 });
  await d.line('tony', '…아, 근데 이제 내 일이 아니지. 네 맘대로 해.', { anim: 'think', cam: 'close:tony' });
  d.cast.tony.setFace({});
  await d.line('audrey', '원칙 ④, 자원을 낭비하지 않는다. 폐기하면 금속을 다시 씁니다. 수리하면 라디오를 다시 씁니다.', { cam: 'close:audrey', anim: 'think' });
  const c = await d.choice('1A', '라디오를 어디에 둘까?', [
    { label: '폐기 상자에 넣는다', flag: 'radio_discarded' },
    { label: '\'수리 대기\' 선반에 올린다', flag: 'radio_saved' },
    { label: '(라디오를 든 채 멈춘다)', flag: 'radio_tony_kept' },
  ], { timer: 10, timeoutIndex: 2 });
  const radio = d.E.map.radio;
  const moveRadio = to => new Promise(res => { const from = radio.position.clone(); let t = 0; const hk = dt => { t += dt * 1.6; radio.position.lerpVectors(from, to, Math.min(1, t)); radio.position.y += Math.sin(Math.min(1, t) * Math.PI) * 0.4; if (t >= 1) { d.E.hooks.delete(hk); res(); } }; d.E.hooks.add(hk); });
  if (c.index === 0) {
    await moveRadio(V(-12.9, 1.0, -8.6)); radio.visible = false;
    d.cast.tony.setFace({ sad: 0.3 }); await d.line('tony', '그래. 규정대로지.', { anim: 'no', cam: 'close:tony' }); d.bond('tony', -5);
  } else if (c.index === 1) {
    d.cam({ pos: V(-9.2, 1.6, -11.4), look: V(-8.6, 1.3, -13.2) });
    await moveRadio(V(-8.6, 1.82, -13.3));
    d.cast.tony.setFace({ surprised: 0.5 }); await d.line('tony', '…그건 규정에 없는 칸인데.', { cam: 'close:tony' });
    await d.line('audrey', '선반 이름표에 \'수리 대기\'라고 적혀 있었습니다.', { cam: 'close:audrey' });
    d.cast.tony.setFace({ happy: 0.5 }); await d.line('tony', '하.', { cam: 'close:tony' }); d.bond('tony', 10);
  } else {
    await d.line('tony', '고민하는 척은 할 줄 아네.', { cam: 'close:tony', anim: 'talk2' });
    await moveRadio(V(-8.6, 1.82, -13.3));
    await d.narr('(토니가 라디오를 가져가 \'수리 대기\' 선반에 툭 올려놓았다.)');
  }
  d.cast.tony.setFace({});
  await d.line('tony', '…컨베이어 쪽으로 가. 감독관이 찾을 거야.', { cam: 'two:tony:audrey', anim: 'point' });
  d.hide();
  d.save('ch1-line');
}

async function sortLineScene(d) {
  d.show('vernon', true); d.place('vernon', 'vernonConv', V(0, 0, -7));
  d.place('tony', V(-3.4, 0, -3.6), 'conveyor');
  await d.explore('컨베이어 1번 라인으로 가기', [{ id: 'line', at: 'conveyor', label: '컨베이어 앞에 서기', main: true, end: true }]);
  d.place('audrey', 'conveyor', V(0, 0, -7)); d.face('vernon', 'audrey'); d.look('audrey', 'vernon'); d.look('vernon', 'audrey');
  await d.line('vernon', 'AD-7. 오늘 할당량은 컨베이어 3줄. 인간 직원은 하루에 1줄 했다.', { cam: 'low:vernon', anim: 'talk', name: '감독관 버논' });
  d.face('tony', 'vernon'); d.cast.tony.setFace({ angry: 0.4 });
  await d.line('tony', '1줄 한 이유가 있었거든요. 부품마다 상태를 봐야—', { anim: 'argue', cam: 'close:tony' });
  await d.line('vernon', '오늘 마지막 날이라 했나? 짐 정리하게.', { cam: 'ots:tony:vernon', name: '감독관 버논' });
  d.cast.tony.setFace({});
  d.hide();
  const r = await withMusic('game', () => playSortLine());
  d.state.mg.sortline = { stars: Math.max(d.state.mg.sortline?.stars || 0, r.stars), accuracy: r.accuracy, score: r.score };
  d.save();
  d.place('audrey', 'conveyor', V(0, 0, -7));
  await d.line('vernon', `하루 3줄. 숫자 좋군. 보고서에 올린다.`, { cam: 'low:vernon', anim: 'yes', name: '감독관 버논' });
  d.cast.tony.setFace({ sad: 0.4 });
  await d.line('tony', '…숫자 좋네.', { cam: { pos: V(-1.8, 1.5, -1.4), look: V(-3.4, 1.4, -3.6) } });
  d.walk('tony', V(-1.5, 0, 8.4), { anim: 'sadwalk', speed: 1.0 });
  d.cast.tony.setFace({});
  d.hide(); d.show('vernon', false);
  d.save('ch1-explore');
}

async function exploreCenter(d) {
  const P = d.P, s = d.state;
  d.place('tony', V(-1.5, 0, 8.4), Math.PI);
  d.place('junior', V(13.4, 0, 0.9), 'worker');
  const total = 10; const doneCount = () => ['q1', 'q2', 'q3', 'q4', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'].filter(q => s.quiz[q]?.done).length;
  let bittyCalled = !!s.flags.bitty_called;
  const after = async () => {
    UI.setObjective('순환센터 둘러보기', `${doneCount()} / ${total}`);
    if (!bittyCalled && doneCount() >= 3) { bittyCalled = true; s.flags.bitty_called = true; UI.setExplore(false); await bittyCall(d); UI.setExplore(true); d.E.follow(); }
    if (doneCount() >= total) d.endExplore('all');
  };
  const spot = (id, at, label, run, opts = {}) => ({ id, at, label, run: async () => { await run(); d.hide(); }, after, enabled: () => !opts.qs.every(q => s.quiz[q]?.done), ...opts });
  const stand = (pos, faceTo) => { d.place('audrey', pos, faceTo); d.look('audrey', null); };
  const hs = [
    spot('dock', 'dock', '택배 로봇', async () => {
      stand(V(10.2, 0, 6.2), 'courier'); d.face('courier', 'audrey', true);
      await d.line('courier', '삐빅. 10×6×4 cm 상자를 포장해야 해. 포장지가 모자라면 안 돼!', { cam: { pos: V(9.6, 1.4, 7.6), look: V(11.4, 0.8, 6.2) } });
      await d.quiz('q7', '택배 로봇');
      await d.line('courier', '딱 맞아! 남는 포장지도 없어. 삐빅.', { anim: 'yes' });
    }, { qs: ['q7'] }),
    spot('ware', V(11.2, 0, -5.4), '창고 직원', async () => {
      stand(V(11.2, 0, -5.2), 'clerk'); d.faceEach('clerk', 'audrey');
      await d.line('clerk', '아, 신입 로봇이구나. 재고표 단위가 엉망이야. m³랑 cm³가 섞여 있어서…', { anim: 'think', cam: 'ots:audrey:clerk' });
      await d.quiz('q8', '창고 직원');
      await d.line('clerk', '고마워. …로봇한테 고맙다고 하니까 좀 이상하네.', { anim: 'talk', cam: 'close:clerk' });
    }, { qs: ['q8'] }),
    spot('truck', V(-5.2, 0, 15.5), '수거 차량 화면', async () => {
      stand(V(-4.4, 0, 15.5), V(-5.62, 1.6, 15.5));
      d.cam({ pos: V(-3.6, 1.7, 16.6), look: V(-5.62, 1.6, 15.5) });
      await d.line(null, '안녕하세요! 저는 수거 차량 안내 AI입니다. 저의 디지털 영상 지도는 정말 똑똑하답니다!', { name: '교통 안내 AI' });
      await d.quiz('q9', '교통 안내 AI');
      await d.line(null, '정답! 지도 정보는 매일 바뀌니까, 저도 매일 새로 배웁니다.', { name: '교통 안내 AI' });
    }, { qs: ['q9'] }),
    spot('tv', 'tv', '휴게실 텔레비전', async () => {
      stand(V(14.6, 0, -0.6), V(16.8, 2, -0.6));
      d.cam({ pos: V(13.6, 1.8, 0.4), look: V(16.8, 2.0, -0.6) });
      await d.line(null, '오늘의 세계 소식입니다. 남반구의 한 나라에서는 지금 한여름 축제가 한창인데요—', { name: '뉴스' });
      await d.quiz('q10', '세계 소식');
    }, { qs: ['q10'] }),
    spot('label', 'label', '원산지 라벨 상자', async () => {
      stand(V(-9.8, 0, -5.8), 'label');
      d.cam({ pos: V(-9.2, 1.2, -5.6), look: V(-9.8, 0.45, -6.8) });
      await d.narr('(상자 라벨: "원산지: 칠레 — 구리선 재활용분")');
      await d.quiz('q11', '상자 라벨');
    }, { qs: ['q11'] }),
    spot('poster', 'poster', '떼어 낸 여행 광고판', async () => {
      stand(V(4.2, 0, -11.8), V(4.2, 2, -13.8));
      d.cam({ pos: V(4.4, 1.9, -10.2), look: V(4.2, 2.2, -13.8) });
      await d.narr('(2041년의 낡은 여행 광고판. "대륙을 넘는 기차 여행! 유럽과 아시아의 경계를 지나—")');
      await d.quiz('q12', '여행 광고판');
    }, { qs: ['q12'] }),
    spot('books', 'books', '도서 분류 로봇', async () => {
      stand(V(-12.6, 0, 0.9), 'librarian'); d.face('librarian', 'audrey', true);
      await d.line('librarian', '기후 주제로 책을 세 권 골랐어. 어린이 도서관 독서 토의에 쓰일 거래.', { cam: { pos: V(-12.2, 1.4, 2.2), look: V(-14.8, 0.8, 0.6) } });
      await d.quiz('q1', '도서 분류 로봇');
      await d.line('librarian', '좋은 주제야. 책은 버려져도, 질문은 남지. 삐릭.', { anim: 'yes' });
    }, { qs: ['q1'] }),
    spot('lounge', V(12.4, 0, 1.6), '휴게실 직원들', async () => {
      stand(V(11.6, 0, 2.2), 'worker'); d.faceEach('junior', 'worker'); d.face('worker', 'junior');
      await d.line('worker', '로봇 들이면 일이 편해지긴 하지. 근데 토니 형 같은 사람은 어떡하라고?', { anim: 'argue', cam: 'ots:junior:worker' });
      await d.line('junior', '그래도 회사가 시키는 걸 어떡해. 너는 무조건 반대만 하잖아.', { anim: 'talk', cam: 'ots:worker:junior' });
      d.face('worker', 'audrey'); d.face('junior', 'audrey');
      await d.narr('(오드리가 다가가자 두 사람의 말이 뚝 멈췄다.)', { cam: 'two:junior:worker' });
      await d.quiz('q2', '박 주임');
      await d.line('junior', '…그러네. 둘 다 결국 사람 일자리 걱정이긴 해.', { cam: 'close:junior' });
    }, { qs: ['q2'] }),
    spot('bittyscreen', V(-15.4, 0, 2.6), '비티와 영상 통화', async () => {
      stand(V(-15.2, 0, 2.6), V(-16.8, 1.7, 2.6));
      d.cam({ pos: V(-14.0, 1.6, 3.2), look: V(-16.8, 1.7, 2.6) });
      d.E.map.bittyPanel.userData.tex.redraw([{ t: 'B-3 (비티) · 연결됨', size: 44 }, { t: '📖 전기문 읽는 중', size: 40, weight: 400 }]);
      await d.line(null, '오드리! 공장 도서실에서 전기문을 읽고 있었어. 한 대목 읽어 줄게.', { name: '비티 (영상 통화)' });
      await d.quiz('q3', '비티');
      await d.line(null, '너도 써 봐. 이 사람의 가치를 \'네 삶\'과 관련지어서.', { name: '비티 (영상 통화)' });
      await d.quiz('q4', '비티');
      const ans = s.answers.q4 || '';
      await d.line('audrey', ans, { cam: 'close:audrey' });
      await d.line(null, '…로봇이 \'하고 싶다\'고 썼네. 삐릭. 비밀로 해 줄게.', { name: '비티 (영상 통화)' });
      d.bond('bitty', 5);
    }, { qs: ['q3', 'q4'] }),
  ];
  UI.setObjective('순환센터 둘러보기', `${doneCount()} / ${total}`);
  if (doneCount() < total) await d.explore('순환센터 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${total}` });
  UI.setExplore(false); UI.setObjective('');
  d.save('ch1-evening');
}

async function bittyCall(d) {
  const s = d.state;
  UI.sfx('choice');
  UI.toast('📞 비티에게서 영상 통화가 왔어요', '', 2200);
  d.cam('close:audrey');
  await d.line(null, '오드리, 나 오늘 점검에서 관절 소음이 잡혔어. 보고되면 바로 폐기 대기래.', { name: '비티 (영상 통화)' });
  await d.line(null, '너 순환센터에 있지? 거기 \'수리 대기\' 선반에 내 규격 윤활 부품이 있을지도 몰라…', { name: '비티 (영상 통화)' });
  const c = await d.choice('1B', '비티의 부탁을 어떻게 할까?', [
    { label: '부품을 찾아 비티에게 보낸다 (규정 외 반출)', flag: 'bitty_helped' },
    { label: '"규정상 부품 반출은 감독관 승인이 필요합니다."', flag: 'bitty_refused' },
    { label: '감독관에게 정식으로 요청한다', flag: 'bitty_asked' },
  ]);
  if (c.index === 0) { await d.line('audrey', '수리 대기 선반, 3번 칸. 규격 일치. 발송합니다.', { anim: 'pickup' }); await d.line(null, '삐릭삐릭! 오드리 최고!', { name: '비티 (영상 통화)' }); d.bond('bitty', 10); }
  else if (c.index === 1) { await d.line('audrey', '규정상 부품 반출은 감독관 승인이 필요합니다.'); await d.line(null, '…그렇지. 맞는 말이야.', { name: '비티 (영상 통화)' }); d.bond('bitty', -5); }
  else { await d.line('audrey', '감독관님. B-3 기체의 수리 부품 반출을 요청합니다.', { anim: 'typing' }); await d.line(null, '구형 수리에 쓸 예산은 없다.', { name: '감독관 버논 (메시지)' }); await d.line(null, '그래도 물어봐 줘서 고마워.', { name: '비티 (영상 통화)' }); d.bond('bitty', 3); }
  d.hide();
}

async function evening(d) {
  const s = d.state, P = d.P;
  d.save('ch1-evening');
  d.E.map.setEvening(); d.E.scene.fog = new THREE.Fog(0xe39a6d, 45, 150);
  ['clerk', 'worker', 'junior', 'courier', 'librarian', 'vernon'].forEach(k => d.show(k, false));
  d.place('tony', V(0.6, 0, 14.4), Math.PI * 0.85);
  d.place('audrey', V(-0.6, 0, 12.6), 'tony');
  await UI.fade(true, 500); await UI.fade(false, 900);
  d.cam({ pos: V(5, 1.5, 19), look: V(0, 1.5, 12.5) });
  d.cast.tony.play('idle');
  await d.line('tony', '12년. 여기서 12년 일했어.', { anim: 'look' });
  d.faceEach('tony', 'audrey');
  await d.line('tony', '너는 안 지치지? 안 덥고, 실수도 안 하고, 월급도 안 받고.', { cam: 'ots:audrey:tony', anim: 'talk' });
  if (s.flags.radio_saved) { d.cast.tony.setFace({ happy: 0.3 }); await d.line('tony', '…라디오는 고마웠다.', { cam: 'close:tony' }); d.cast.tony.setFace({}); }
  d.cast.tony.setFace({ angry: 0.35 });
  await d.line('tony', '그래서 너 같은 게 내 자리를 가져간 거야.', { cam: 'close:tony' });
  const c = await d.choice('1C', '토니에게 뭐라고 할까?', [
    { label: '"네. 제가 당신의 업무를 대체했습니다."', flag: 'tony_fact' },
    { label: '"이 일을 좋아하셨습니까?"', flag: 'tony_asked' },
    { label: '(아무 말도 하지 않는다)', flag: 'tony_silent' },
  ], { timer: 8, timeoutIndex: 2 });
  d.cast.tony.setFace({});
  if (c.index === 0) { await d.line('audrey', '네. 제가 당신의 업무를 대체했습니다.', { cam: 'close:audrey' }); await d.line('tony', '…그래, 솔직해서 좋네.', { cam: 'close:tony', anim: 'no' }); }
  else if (c.index === 1) { await d.line('audrey', '이 일을 좋아하셨습니까?', { cam: 'close:audrey', anim: 'think' }); d.cast.tony.setFace({ surprised: 0.6 }); await d.line('tony', '…', { cam: 'close:tony' }); d.cast.tony.setFace({ sad: 0.3, happy: 0.2 }); await d.line('tony', '…응. 좋아했어.', { cam: 'close:tony' }); d.bond('tony', 10); }
  else { await d.line('tony', '말도 안 섞는다 이거지.', { cam: 'close:tony', anim: 'no' }); d.bond('tony', -5); }
  d.cast.tony.setFace({});
  await d.line('tony', '조카 데리러 가야 해. 혼자 기다리는 거 싫어하거든.', { cam: 'two:tony:audrey', anim: 'talk2' });
  d.hide(); d.look('audrey', 'tony');
  d.cam({ pos: V(-1.6, 1.45, 11.0), look: V(0.6, 1.3, 16.5) });
  const w = d.walk('tony', V(2.6, 0, 21.2), { speed: 1.2 });
  await new Promise(r => setTimeout(r, 1200));
  d.cam('xclose:audrey');
  await UI.glitch(320);
  d.cast.audrey.setFace({ surprised: 0.25 });
  await d.line('audrey', '시스템 로그: 알 수 없는 신호 0.3초. …오류로 분류합니다.', { emph: true, cam: 'xclose:audrey' });
  d.cast.audrey.setFace({});
  await w;
  await UI.caption('오류로 분류했다. 그런데 왜, 다시 확인하고 싶은 걸까.', 0, { emph: true });
  await summary(d);
}

async function summary(d) {
  const s = d.state; d.save('ch1-summary');
  const qs = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14'];
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const st = s.mg.sortline?.stars || 0;
  await d.choiceSummary?.();
  await UI.chapterSummary({
    title: '1장 · 순환하는 도시',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - s.chapterStart.tony },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - s.chapterStart.bitty },
      { name: '올리비아', locked: true },
    ],
    quests: [
      { label: '주요 퀘스트 · 분류 라인', value: '★'.repeat(st) + '☆'.repeat(3 - st) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: AUDREY_FLOW, path: s.path, next: '2장 예고 보기',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-start');
}


/* ================= 2장 「꺼지는 불빛」 ================= */
export const AUDREY_FLOW_2 = [
  { id: '2A', label: '과열 사고 보고', options: [{ label: '보고서에 적음' }, { label: '지시대로 뺌' }] },
  { id: '2C', label: '토니의 질문', options: [{ label: '배분표를 봤다' }, { label: '관여하지 않는다' }] },
  { id: '2B', label: '멈춘 비티', options: [{ label: '폐기 신고' }, { label: '몰래 냉각실로' }] },
];
const MEMORY_1 = [
  { art: 'noise', t: '', ms: 500 },
  { art: 'heat', t: '…뜨거운 공기. 경보음.', ms: 2200 },
  { art: 'door', t: '닫히는 문. 누군가 다시 안으로 들어간다.', ms: 2400 },
  { art: 'hand', t: '작은 손. "…먼저—"', ms: 2600 },
  { art: 'noise', t: '', ms: 600 },
];
// 비티가 오드리를 따라다니게
function follow(d, who = 'bitty', dist = 1.5) {
  const E = d.E, R = d.cast[who];
  const hook = dt => {
    if (!E.player || !R.root.visible || R.frozen) return;
    const p = E.player.root.position, q = R.root.position; const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
    if (E.mode !== 'follow') { if (R._fw) { R._fw = false; R.play('idle'); } return; } // 대화 중에는 멈춤
    if (L > dist) { const sp = Math.min(L - dist, dt * (L > 4 ? 4.5 : 2.6)); q.x += dx / L * sp; q.z += dz / L * sp; R.faceTowards(p); R.play(L > 4 ? 'run' : 'walk'); R._fw = true; }
    else { R.play('idle'); }
  };
  E.hooks.add(hook); return () => E.hooks.delete(hook);
}

async function chapter2(d, from) {
  const s = d.state;
  s.bonds.olivia ??= 0;
  if (from === 'ch2-start' || from === 'ch2-center') await ch2Center(d, from);
  if (['ch2-start', 'ch2-center', 'ch2-town'].includes(from) || s.scene === 'ch2-town') await ch2Town(d);
  if (s.scene === 'ch2-bitty') await ch2Bitty(d);
  if (s.scene === 'ch2-night' || s.scene === 'ch2-summary') await ch2Night(d);
}

async function ch2Center(d, from) {
  const s = d.state;
  await d.setMap(() => buildRecycleCenter({ mode: 'heat' }), {
    audrey: { at: V(1.6, 0, -4.4), face: Math.PI, motions: [...COMMON, 'pickup', 'typing', 'sad'] },
    vernon: { at: V(4, 0, 2), face: Math.PI, motions: ['idle', 'walk', 'talk', 'point', 'argue', 'think', 'yes', 'no'] },
    bitty: { robot: 'bitty', name: '비티', at: V(5, 0, 2.6), face: Math.PI },
    clerk: { model: 'npc5', name: '창고 직원', at: 'warehouse', face: Math.PI / 2, motions: ['idle', 'talk'] },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  const tv = E.map.tv.userData.tex;
  if (from === 'ch2-start') {
    await UI.fade(true, 0); await UI.titleCard('꺼지는 불빛', '2장'); await UI.fade(false, 800);
    d.save('ch2-start');
    await UI.caption('폭염 경보 7일째. 낮 최고 기온 38도.', 2600);
    tv.redraw([{ t: '헬리오스 공지', size: 46 }, { t: '오늘 14시부터 옛 주거구역 순환 정전', size: 34, weight: 500 }]);
    d.cam({ pos: V(13.2, 1.7, 1.4), look: V(16.8, 2.0, -0.6) });
    await d.line(null, '전력 수요 급증에 따라, 오늘 14시부터 22시까지 옛 주거구역 3~5구역에 순환 정전을 시행합니다. 타워 지역은 정상 공급됩니다.', { name: '헬리오스 안내 방송' });
    d.place('audrey', V(1.6, 0, -4.4), V(4, 0, 0));
    d.cam({ pos: V(-1.5, 1.6, -2.2), look: V(4, 1.3, 1.5) });
    await d.walk('vernon', V(3.4, 0, -2.8), { faceAfter: 'audrey' }); d.walk('bitty', V(4.4, 0, -2.2));
    d.faceEach('audrey', 'vernon');
    await d.line('vernon', '본사 지시다. 오늘부터 작업량 20% 증가. 일손이 모자라니 구형 B-3를 보조로 붙인다.', { cam: 'low:vernon', anim: 'talk', name: '감독관 버논' });
    d.face('bitty', 'audrey', true); d.look('audrey', 'bitty');
    await d.line('bitty', '삐릭! 오드리! 우리 같이 일하게 됐어!', { anim: 'wave', name: '비티', cam: { pos: V(2.6, 1.3, -4.6), look: V(4.4, 0.8, -2.2) } });
    if (s.flags.bitty_helped) await d.line('bitty', '네가 보내 준 윤활 부품 덕분에 관절이 조용해. 들어 봐, 삐걱 소리 안 나지?', { anim: 'yes', name: '비티' });
    else if (s.flags.bitty_asked) await d.line('bitty', '부품은 결국 못 받았지만… 그때 물어봐 준 거, 아직 기억해.', { name: '비티' });
    else if (s.flags.bitty_refused) { d.cast.bitty.setFace({ sad: 0.4 }); await d.line('bitty', '…부품은 결국 못 구했어. 그래도 괜찮아. 아직 움직이니까.', { name: '비티' }); d.cast.bitty.setFace({}); }
    d.look('audrey', 'vernon');
    await d.line('vernon', 'AD-7. 20% 증가의 근거 보고서도 오늘 안에 그래프로 정리해서 올려. 자료는 단말에 다 있다.', { cam: 'ots:audrey:vernon', anim: 'point', name: '감독관 버논' });
    await d.line('audrey', '확인했습니다. 보고서 작성을 시작합니다.', { cam: 'close:audrey', anim: 'yes' });
    d.hide();
    d.walk('vernon', V(8, 0, 4));
    const stop = follow(d);
    await d.explore('컨베이어 옆 단말에서 보고서 만들기', [{ id: 'term', at: V(3.2, 0, -5.4), label: '보고서 단말 열기', main: true, end: true }]);
    stop();
    d.place('audrey', V(3.2, 0, -5.4), V(3.2, 1, -8.4)); d.place('bitty', V(4.6, 0, -4.8), 'audrey');
    d.cast.audrey.play('typing');
    d.cam({ pos: V(1.6, 1.7, -3.6), look: V(3.2, 1.0, -8.2) });
    await d.narr('(단말 화면에 처리량, 작업 시간, 사고 기록 표가 줄줄이 떠오른다.)');
    d.hide();
    const r = await withMusic('game', () => playGraph());
    s.mg.graph = { stars: Math.max(s.mg.graph?.stars || 0, r.stars), score: r.score, mistakes: r.mistakes };
    d.save();
    d.place('audrey', V(3.2, 0, -5.4), 'bitty'); d.cast.audrey.play('think');
    await d.line('audrey', '7월 과열 사고 14건. 6월 10%에서 7월 35%. 작업량을 20% 늘리면, 이 비율은…', { cam: 'close:audrey' });
    d.face('bitty', 'audrey');
    await d.line('bitty', '과열? …나 요즘 오후만 되면 자꾸 뜨거워지는데. 삐릭.', { name: '비티', anim: 'no', cam: { pos: V(3.6, 1.2, -3.4), look: V(4.6, 0.8, -4.8) } });
    d.place('vernon', V(1.0, 0, -3.6), 'audrey'); d.look('audrey', 'vernon'); d.face('audrey', 'vernon');
    await d.line('vernon', '다 됐나? 보고서 보내.', { cam: 'ots:audrey:vernon', name: '감독관 버논' });
    const c = await d.choice('2A', '보고서에 과열 사고 증가를 적을까?', [
      { label: '과열 사고 증가를 보고서에 함께 적는다', flag: 'heat_reported' },
      { label: '지시대로 작업량 근거만 적는다', flag: 'heat_hidden' },
    ]);
    if (c.index === 0) {
      await d.line('audrey', '보고서 3쪽에 7월 과열 사고 증가를 적었습니다. 작업량을 늘리기 전에 냉각 대책이 필요합니다.', { cam: 'close:audrey' });
      d.cast.vernon.setFace({ angry: 0.3 });
      await d.line('vernon', '…이건 빼. 본사는 숫자 하나만 본다.', { cam: 'close:vernon', name: '감독관 버논', anim: 'no' });
      await d.line('audrey', '사실입니다.', { cam: 'close:audrey' });
      d.cast.vernon.setFace({});
      await d.line('vernon', '……첨부로만 남겨. 첫 장에는 올리지 마.', { cam: 'close:vernon', name: '감독관 버논', anim: 'think' });
      await d.line('bitty', '삐릭. 오드리, 방금 감독관한테 \'사실입니다\'라고 했어!', { name: '비티', anim: 'thumbs' });
      d.bond('bitty', 5);
    } else {
      await d.line('audrey', '작업량 증가의 근거만 정리했습니다.', { cam: 'close:audrey' });
      await d.line('vernon', '좋아. 그거면 된다.', { cam: 'close:vernon', name: '감독관 버논', anim: 'yes' });
      d.cast.bitty.setFace({ sad: 0.4 }); await d.narr('(비티가 아무 말 없이 자기 관절을 내려다보았다.)', { cam: { pos: V(3.8, 1.2, -3.2), look: V(4.6, 0.6, -4.8) } }); d.cast.bitty.setFace({});
    }
    await d.line('vernon', '그리고 오후엔 옛 주거구역 폐가전 수거다. B-3도 데려가.', { cam: 'two:vernon:audrey', name: '감독관 버논', anim: 'point' });
    d.hide(); d.walk('vernon', V(10, 0, 6));
    d.save('ch2-center');
  }
  // 센터 둘러보기 (문항 4개) → 수거 차량
  d.show('vernon', false);
  const qs = ['c2q5', 'c2q6', 'c2q9', 'c2q14'], done = () => qs.filter(q => s.quiz[q]?.done).length;
  tv.redraw([{ t: '경제 뉴스', size: 46 }, { t: '빠른 성장, 그 뒤의 그늘', size: 34, weight: 500 }]);
  const stop = follow(d);
  const after = () => UI.setObjective('출발 전 센터 둘러보기', `${done()} / 4`);
  const spot = (id, at, label, run, q) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  await d.explore('출발 전 센터 둘러보기', [
    spot('board', 'powerBoard', '전력 회사 홍보판', async () => { d.place('audrey', V(15.8, 0, 13.2), V(17.2, 2, 13.2)); d.cam({ pos: V(14.4, 1.9, 14.4), look: V(17.2, 2.1, 13.2) }); await d.narr('(헬리오스 에너지 공사의 홍보판. 여름철 전기의 대부분이 냉방에 쓰인다고 적혀 있다.)'); await d.quiz('c2q5', '전력 회사 홍보판'); }, 'c2q5'),
    spot('banner', 'banner', '캠페인 현수막', async () => { d.place('audrey', V(6.6, 0, 12.0), V(6.6, 3, 10)); d.cam({ pos: V(6.6, 1.6, 15.2), look: V(6.6, 3.0, 10.2) }); await d.narr('(정문 벽의 에너지 절약 캠페인 현수막. 띠그래프 옆에 "길이 20 cm"라고 적혀 있다.)'); await d.quiz('c2q6', '에너지 절약 캠페인'); }, 'c2q6'),
    spot('tv', 'tv', '휴게실 경제 뉴스', async () => { d.place('audrey', V(14.6, 0, -0.6), V(16.8, 2, -0.6)); d.cam({ pos: V(13.4, 1.8, 0.6), look: V(16.8, 2.0, -0.6) }); await d.line(null, '뉴하람 시는 지난 50년 동안 빠르게 성장했지만, 그 그늘도 함께 커졌습니다.', { name: '경제 뉴스' }); await d.quiz('c2q9', '경제 뉴스'); }, 'c2q9'),
    spot('crane', 'crane', '전자석 크레인', async () => { d.place('audrey', V(-13.2, 0, 13.0), V(-14, 2, 16)); d.cam({ pos: V(-11.4, 1.9, 12.0), look: V(-14.6, 2.4, 16.4) }); await d.line('bitty', '저 크레인은 전기를 켜면 고철을 척 붙이고, 끄면 툭 떨어뜨려. 신기하지?', { name: '비티' }); await d.quiz('c2q14', '전자석 크레인'); }, 'c2q14'),
    { id: 'truck', at: V(-5.4, 0, 15.5), label: '수거 차량 타기', main: true, color: 0x6fd3ff, enabled: () => done() >= 4, end: true, run: async () => {} },
  ].filter(h => h.id === 'truck' || h.enabled()), { count: `${done()} / 4` });
  stop(); UI.setObjective('');
  if (done() < 4) { /* 안전장치 */ }
  d.save('ch2-town');
  await UI.fade(true, 600);
}

async function ch2Town(d) {
  const s = d.state;
  const npcMotions = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'typing', 'sit'];
  await d.setMap(buildOldTown, {
    audrey: { at: 'spawn', face: Math.PI / 2, motions: [...COMMON, 'pickup', 'carry', 'sad', 'kneel', 'kneeldown'] },
    bitty: { robot: 'bitty', name: '비티', at: V(-28.6, 0, 3.2), face: Math.PI / 2 },
    tony: { at: 'tony', face: 0, motions: ['idle', 'talk', 'talk2', 'think', 'no', 'yes', 'kneel', 'look', 'argue'] },
    student: { model: 'npc3', name: '신문부 학생', at: 'student', face: Math.PI, motions: npcMotions },
    manager: { model: 'npc6', name: '관리인', at: 'manager', face: 0, motions: npcMotions },
    fanner: { model: 'npc5', name: '부채질하는 이웃', at: 'fanner', face: 0, motions: npcMotions },
    writer: { model: 'npc2', name: '견학 온 학생', at: 'writer', face: Math.PI, motions: npcMotions },
    immigrant: { model: 'npc4', name: '이주민', at: 'immigrant', face: Math.PI, motions: npcMotions },
    volunteer: { model: 'npc1', name: '자원봉사자', at: 'volunteer', face: Math.PI / 2, motions: npcMotions },
    caster: { robot: 'bitty', name: '기상 캐스터 로봇', tint: 0.58, at: 'caster', face: 0 },
    courier: { robot: 'bitty', name: '배달 로봇', tint: 0.08, at: 'courier', face: -Math.PI / 2 },
    repair: { robot: 'bitty', name: '정전 복구 로봇', tint: 0.12, at: 'repair', face: 0 },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  d.cast.tony.play('kneel'); d.cast.fanner.play('sit');
  await UI.fade(false, 800);
  if (!s.flags.ch2_arrived) {
    d.cam({ pos: V(-24, 2.0, 5.6), look: V(-30, 1.2, -0.5) });
    await d.line('bitty', '여기가 옛 주거구역이구나. …공기가 끈적끈적해. 삐릭.', { name: '비티' });
    await d.line('audrey', '외부 온도 38.4도. 수거 목록: 폐가전 열두 점. 순서대로 이동합니다.', { cam: 'close:audrey' });
    await d.line('bitty', '골목이 좁아서 트럭이 못 들어가! 손수레로 한 바퀴 돌면서 재활용품부터 모으자. 아스팔트 조심해, 삐릭!', { name: '비티', anim: 'wave' });
    d.hide();
    const hr = await withMusic('game', () => playHeatRun());
    s.mg.heatrun = { stars: Math.max(s.mg.heatrun?.stars || 0, hr.stars), score: hr.score };
    await d.line('audrey', `수거 완료. 체온 정상 범위로 복귀 중. …비티, 당신은 괜찮습니까?`, { cam: 'close:audrey' });
    await d.line('bitty', '나? 나는… 괜찮아. 아마도. 삐…릭.', { name: '비티' });
    s.flags.ch2_arrived = true; d.save('ch2-town');
  }
  const town = ['c2q1', 'c2q2', 'c2q3', 'c2q4', 'c2q7', 'c2q8', 'c2q10', 'c2q11', 'c2q12', 'c2q13'];
  const done = () => town.filter(q => s.quiz[q]?.done).length;
  let blackout = !!s.flags.ch2_blackout; if (blackout) { E.map.blackout(); playMusic('tension'); }
  const stop = follow(d);
  const after = async () => {
    UI.setObjective('옛 주거구역 수거하며 둘러보기', `${done()} / 10`);
    if (!blackout && done() >= 5) {
      blackout = true; s.flags.ch2_blackout = true; d.save(); UI.setExplore(false);
      await UI.fade(true, 250); E.map.blackout(); playMusic('tension', { fade: 300 }); await UI.fade(false, 250);
      await UI.caption('14시 00분. 옛 주거구역의 불이 한꺼번에 꺼졌다.', 2400);
      d.look('audrey', null);
      await d.line(null, '…아이고, 선풍기까지 멈췄네. 타워 쪽은 오늘도 환하다던데.', { name: '부채질하는 이웃' });
      d.hide(); UI.setExplore(true); E.follow();
    }
    if (done() >= 10) d.endExplore('all');
  };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => qs.some(q => !s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const meet = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const hs = [
    spot('student', 'student', '신문부 학생', ['c2q1'], async () => { meet('student', V(12.8, 0, 5.2)); await d.line('student', '기사 마감인데 선생님이 틀린 문장이 있대요! 로봇 아저씨… 아니 언니, 좀 봐 줄래요?', { cam: 'ots:audrey:student', anim: 'talk' }); await d.quiz('c2q1', '신문부 학생'); await d.line('student', '와, 고마워요! 이번 호 제목은 「폭염 속 우리 동네」예요.', { anim: 'wave' }); }),
    spot('manager', 'manager', '정전 안내문 붙이는 관리인', ['c2q2'], async () => { meet('manager', V(-20, 0, -4.8)); await d.line('manager', '정전 안내문을 붙여야 하는데, 급하게 쓰느라 띄어쓰기가 엉망이야.', { cam: 'ots:audrey:manager', anim: 'think' }); await d.quiz('c2q2', '관리인'); await d.line('manager', '…타워 쪽은 안 꺼진다지? 우리 동네만 매번 이래.', { anim: 'no', cam: 'close:manager' }); }),
    spot('fanner', 'fanner', '부채질하는 이웃', ['c2q3'], async () => { meet('fanner', V(2.6, 0, -4.6)); await d.line('fanner', '에어컨이 고장 나서 혼났는데, 옆집 총각이 선풍기를 빌려줬지 뭐야. 멀리 사는 조카는 연락도 없고…', { cam: 'ots:audrey:fanner', anim: 'talk' }); await d.quiz('c2q3', '부채질하는 이웃'); }),
    spot('writer', 'writer', '견학 기록문을 쓰는 학생', ['c2q4'], async () => { meet('writer', V(22.8, 0, 5.2)); await d.line('writer', '순환센터 견학 기록문을 쓰는데요, 여정이랑 견문이랑 감상이 자꾸 섞여요.', { cam: 'ots:audrey:writer', anim: 'think' }); await d.quiz('c2q4', '견학 온 학생'); }),
    spot('immigrant', 'immigrant', '폭염을 피해 온 이주민', ['c2q7'], async () => { meet('immigrant', V(-14, 0, 4.4)); await d.line('immigrant', '고향은 1년 내내 더웠어요. 그래도 거기선 집 바닥을 땅에서 띄워 지어서 견딜 만했죠.', { cam: 'ots:audrey:immigrant', anim: 'talk' }); await d.quiz('c2q7', '이주민'); await d.line('immigrant', '여기 여름은… 고향보다 더 숨이 막혀요.', { anim: 'sad', cam: 'close:immigrant' }); }),
    spot('poster', 'poster', '세계 기후 여행 포스터', ['c2q8'], async () => { d.place('audrey', V(8, 0, 5.8), V(8, 2, 8)); d.cam({ pos: V(8, 1.7, 3.6), look: V(8, 2.2, 7.6) }); await d.narr('(빛바랜 여행 포스터. 사막, 초원, 고산, 툰드라 사진 아래 생활 모습이 그려져 있다.)'); await d.quiz('c2q8', '세계 기후 여행 포스터'); }),
    spot('volunteer', 'volunteer', '무더위 쉼터 자원봉사자', ['c2q10'], async () => { meet('volunteer', V(27.8, 0, -4.8)); await d.line('volunteer', '물 한 잔 드릴까요? 아, 로봇이시구나. …그래도 더워 보이는데.', { cam: 'ots:audrey:volunteer', anim: 'talk' }); await d.line('volunteer', '이런 문제는 한 사람이 못 풀어요. 각자 할 수 있는 걸 해야죠.', { anim: 'think' }); await d.quiz('c2q10', '자원봉사자'); }),
    spot('caster', 'caster', '기상 캐스터 로봇', ['c2q11'], async () => { d.place('audrey', V(20, 0, -4.2), 'caster'); d.face('caster', 'audrey', true); d.cam({ pos: V(18.6, 1.4, -3.2), look: V(20, 0.9, -5.8) }); await d.line('caster', '삐빅. 오늘의 날씨! 낮 최고 38도, 폭염 경보 7일째입니다!', { name: '기상 캐스터 로봇' }); await d.quiz('c2q11', '기상 캐스터 로봇'); }),
    spot('courier', 'courier', '나무 그늘의 배달 로봇', ['c2q12'], async () => { d.place('audrey', V(32, 0, -3.8), 'courier'); d.face('courier', 'audrey', true); d.cam({ pos: V(30.6, 1.5, -2.6), look: V(33.6, 0.8, -4.6) }); await d.line('courier', '삐빅… 배터리 과열 방지를 위해 그늘에서 쉬는 중. 이상해. 해는 12시 반에 제일 높았는데, 지금이 더 더워.', { name: '배달 로봇' }); await d.quiz('c2q12', '배달 로봇'); }),
    spot('repair', 'repair', '정전 복구 로봇', ['c2q13'], async () => { d.place('audrey', V(-26, 0, -4.6), 'repair'); d.face('repair', 'audrey', true); d.cam({ pos: V(-24.4, 1.5, -3.4), look: V(-26, 0.9, -6) }); await d.line('repair', '정전 구역 안전 점검 중. 주민 안전 수칙 확인을 도와주십시오.', { name: '정전 복구 로봇' }); await d.quiz('c2q13', '정전 복구 로봇'); }),
    { id: 'tony', at: V(-9, 0, 4.2), label: '수리점 앞의 토니', main: false, color: 0xffb36b, enabled: () => s.path['2C'] === undefined && s.path['2C'] !== 0, run: async () => { await tonyCameo(d); d.hide(); }, after },
  ];
  if (done() < 10) await d.explore('옛 주거구역 수거하며 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / 10` });
  stop(); UI.setExplore(false); UI.setObjective('');
  if (s.path['2C'] === undefined) await tonyCameo(d);
  d.save('ch2-bitty');
  await ch2Bitty(d, true);
}

async function tonyCameo(d) {
  const s = d.state;
  d.place('audrey', V(-9, 0, 4.0), 'tony'); d.cast.tony.play('idle'); d.faceEach('tony', 'audrey');
  d.cam({ pos: V(-7.4, 1.5, 2.6), look: V(-9.2, 1.3, 5.6) });
  if (s.flags.radio_saved || s.bonds.tony >= 30) await d.line('tony', '…너구나. 라디오 그 녀석.', { anim: 'look', cam: 'close:tony' });
  else await d.line('tony', '…넥서스 로봇이 여긴 왜 와.', { anim: 'no', cam: 'close:tony' });
  await d.line('audrey', '폐가전 수거입니다.', { cam: 'ots:tony:audrey' });
  await d.line('tony', '고칠 수 있는 건 두고 가. 내가 고칠게. 이 동네 사람들, 새것 살 돈 없어.', { anim: 'talk', cam: 'ots:audrey:tony' });
  d.cast.tony.setFace({ angry: 0.3 });
  await d.line('tony', '그리고 하나만 묻자. 너희 회사 때문에 이 동네만 전기가 끊긴다던데, 알고 있었냐?', { cam: 'close:tony', anim: 'argue' });
  d.cast.tony.setFace({});
  const c = await d.choice('2C', '토니에게 뭐라고 할까?', [
    { label: '"네. 헬리오스 배분표를 봤습니다."', flag: 'tony_told_truth' },
    { label: '"저는 전력 배분에 관여하지 않습니다."', flag: 'tony_deflected' },
  ], { timer: 10, timeoutIndex: 1 });
  if (c.index === 0) {
    await d.line('audrey', '네. 헬리오스 배분표를 봤습니다. 타워 지역 100%, 이곳 3~5구역 0%.', { cam: 'close:audrey' });
    d.cast.tony.setFace({ surprised: 0.4 }); await d.line('tony', '…로봇이 그런 걸 말해 줘도 되는 거야?', { cam: 'close:tony' });
    d.cast.tony.setFace({}); await d.line('tony', '고맙다. 처음으로 누가 숫자를 똑바로 말해 줬네.', { cam: 'close:tony', anim: 'yes' }); d.bond('tony', 8);
  } else {
    await d.line('audrey', '저는 전력 배분에 관여하지 않습니다.', { cam: 'close:audrey' });
    await d.line('tony', '그래. 다들 그렇게 말하더라. 아무도 안 정했는데 우리 동네만 꺼지지.', { cam: 'close:tony', anim: 'no' }); d.bond('tony', -5);
  }
  d.cast.tony.play('kneel');
}

async function ch2Bitty(d, inTown = false) {
  const s = d.state;
  if (!inTown) { // 이어하기: 거리 다시 열기
    await d.setMap(buildOldTown, { audrey: { at: 'bittyFall', face: Math.PI / 2, motions: [...COMMON, 'pickup', 'carry', 'sad', 'kneel', 'kneeldown'] }, bitty: { robot: 'bitty', name: '비티', at: V(5.4, 0, 1.0), face: -Math.PI / 2 } });
    d.E.player = d.cast.audrey; d.E.map.blackout(); await UI.fade(false, 600);
  }
  const B = d.cast.bitty, E = d.E;
  d.place('audrey', V(3.2, 0, 1.2), V(5, 0, 1)); d.place('bitty', V(4.6, 0, 1.0), 'audrey');
  d.cam({ pos: V(1.4, 1.6, 3.6), look: V(4.4, 0.8, 0.8) });
  await d.line('bitty', '오드리… 수거 다 끝났어? 나… 좀… 이상해. 삐… 삐릭…', { name: '비티' });
  // 과열 연출: 붉어지고, 김이 나고, 쓰러짐
  const steam = new THREE.Group(); E.scene.add(steam);
  const puffs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); m.userData.t = Math.random(); steam.add(m); return m; });
  let heat = 0; const hk = dt => { heat = Math.min(1, heat + dt * 0.4); B.heat(heat * (0.6 + Math.sin(performance.now() / 120) * 0.2)); puffs.forEach(p => { p.userData.t += dt * 0.6; if (p.userData.t > 1) p.userData.t = 0; const t = p.userData.t; p.position.set(B.root.position.x + Math.sin(t * 9 + p.id) * 0.15, 0.9 + t * 1.2, B.root.position.z + Math.cos(t * 7 + p.id) * 0.15); p.material.opacity = 0.5 * (1 - t) * heat; p.scale.setScalar(1 + t * 2); }); };
  E.hooks.add(hk);
  await new Promise(r => setTimeout(r, 1400));
  B.play('death');
  await new Promise(r => setTimeout(r, 1800));
  d.cast.audrey.play('kneeldown');
  await d.line(null, '경고: B-3 내부 온도 92도. 과열 정지. 규정 7조에 따라 즉시 폐기 대기열에 등록하십시오.', { name: '넥서스 시스템', cam: { pos: V(3.0, 0.9, 2.4), look: V(4.6, 0.4, 1.0) } });
  await d.line('audrey', '비티. 응답하십시오.', { cam: 'close:audrey' });
  await d.line(null, '…오드리… 나 폐기되는 거야…?', { name: '비티' });
  const c = await d.choice('2B', '멈춘 비티를 어떻게 할까?', [
    { label: '규정대로 폐기 신고를 한다', flag: 'bitty_reported' },
    { label: '몰래 센터의 냉각실로 옮긴다', flag: 'bitty_cooled' },
  ], { timer: 12, timeoutIndex: 0 });
  if (c.timedOut) await d.narr('(오드리가 멈춰 있는 사이, 시스템이 자동으로 신고를 보냈다.)');
  E.hooks.delete(hk); E.scene.remove(steam);
  if (c.index === 0) { delete s.flags.bitty_cooled; } else { delete s.flags.bitty_reported; }
  if (c.index === 0) {
    if (!c.timedOut) await d.line('audrey', '…B-3 과열 정지. 폐기 대기열 등록을 요청합니다.', { cam: 'close:audrey', anim: 'typing' });
    await d.line(null, '…괜찮아, 오드리. 넌 규칙을 지킨 거야. 삐…', { name: '비티' });
    d.bond('bitty', -10);
    await UI.fade(true, 700); d.show('bitty', false); await UI.fade(false, 700);
    d.cam('close:audrey');
    await d.narr('(회수 차량이 비티를 싣고 떠났다. 길 위에 붉은 경고등 불빛만 깜빡인다.)');
    d.hide();
    d.cam('xclose:audrey'); await UI.glitch(400);
    await UI.memoryFlash(MEMORY_1);
    await d.line('audrey', '…기억 데이터에 없는 장면. 출처를 찾을 수 없습니다.', { cam: 'xclose:audrey' });
    await d.line('audrey', '붉은 불빛. 뜨거운 공기. 그리고… **작은 손**.', { emph: true, cam: 'xclose:audrey' });
  } else {
    await d.line('audrey', '신고를 보류합니다. 냉각실 사용 기록은… 남기지 않겠습니다.', { cam: 'close:audrey' });
    d.cast.audrey.play('pickup');
    await UI.fade(true, 700);
    // 냉각실
    await d.setMap(buildColdRoom, { audrey: { at: 'audreyStand', face: Math.PI, motions: [...COMMON, 'kneel', 'kneeldown', 'sad'] }, bitty: { robot: 'bitty', name: '비티', at: 'bittyLay', face: 0.3 } });
    d.E.player = d.cast.audrey; d.cast.bitty.hold('death'); d.cast.bitty.heat(0.35);
    await UI.fade(false, 900);
    d.place('audrey', V(0.8, 0, -0.4), 'bitty'); d.cast.audrey.play('kneel');
    d.cam({ pos: V(2.2, 1.3, 1.4), look: V(0.3, 0.4, -1.3) });
    await UI.caption('넥서스 순환센터, 냉각실. 영하 4도.', 2200);
    let hv = 0.35; const cool = dt => { hv = Math.max(0, hv - dt * 0.08); d.cast.bitty.heat(hv); }; d.E.hooks.add(cool);
    await d.narr('(냉각 팬 소리만 웅웅 울린다. 비티의 몸에서 붉은빛이 조금씩 빠져나간다.)');
    await new Promise(r => setTimeout(r, 1200));
    d.cast.bitty.play('standup');
    await new Promise(r => setTimeout(r, 1500));
    await d.line('bitty', '…시원하다. 삐릭. 오드리… 이거, 규칙 위반 아니야?', { name: '비티', cam: { pos: V(1.2, 1.0, 0.8), look: V(0.3, 0.6, -1.3) } });
    await d.line('audrey', '규정 7조에는 위반입니다. 원칙 ④에는… 위반이 아닙니다. 당신은 낭비해도 되는 자원이 아닙니다.', { cam: 'close:audrey' });
    d.bond('bitty', 15); d.E.hooks.delete(cool);
    d.cam('xclose:audrey'); await new Promise(r => setTimeout(r, 900));
    await UI.glitch(400);
    await UI.memoryFlash(MEMORY_1);
    await d.line('bitty', '오드리? 오드리! 너 방금 1.4초 동안 멈췄었어.', { name: '비티', anim: 'no' });
    await d.line('audrey', '…기억 데이터에 없는 장면. 출처를 찾을 수 없습니다.', { cam: 'xclose:audrey' });
    await d.line('bitty', '무슨 장면인데?', { name: '비티' });
    await d.line('audrey', '뜨거운 공기. 닫히는 문. 그리고… **작은 손**.', { emph: true, cam: 'xclose:audrey' });
  }
  s.flags.memory_glitch_1 = true;
  d.hide(); d.save('ch2-night');
  await UI.fade(true, 900);
  await ch2Night(d);
}

async function ch2Night(d) {
  const s = d.state;
  const cast = { audrey: { at: V(0, 0, 13.6), face: 0, motions: [...COMMON, 'sad'] }, olivia: { model: 'olivia', name: '카메라를 든 아이', at: V(-6, 0, 24.6), face: Math.PI * 0.9, motions: ['idle', 'look', 'typing'] } };
  if (s.flags.bitty_cooled) cast.bitty = { robot: 'bitty', name: '비티', at: V(1.3, 0, 13.4), face: 0 };
  await d.setMap(() => buildRecycleCenter({ mode: 'night' }), cast);
  d.E.player = d.cast.audrey;
  await UI.fade(false, 1200);
  await UI.caption('22시. 정전은 아직 끝나지 않았다.', 2400);
  // 남쪽: 불 꺼진 옛 주거구역 / 북쪽: 빛나는 타워
  d.cam({ pos: V(-1.2, 1.7, 11.2), look: V(0, 2.5, 40) });
  await d.line('audrey', '헬리오스 배분표. 타워 지역 100%. 옛 주거구역 3~5구역 0%.', { portrait: false, name: '오드리' });
  d.cam({ pos: V(0.6, 1.6, 16.5), look: V(-6, 25, -80) });
  await d.line('audrey', '원칙 ④, 자원을 낭비하지 않는다. …누구의 자원을, 누구를 위해 아끼는 걸까.', { emph: true, portrait: false, name: '오드리' });
  // 철망 너머 카메라 플래시
  d.cast.olivia.play('typing');
  const flash = new THREE.PointLight(0xffffff, 0, 8); flash.position.set(-6, 1.5, 24.2); d.E.scene.add(flash);
  d.cam({ pos: V(-1.5, 1.5, 15.4), look: V(-6, 1.3, 24.6) });
  for (let i = 0; i < 2; i++) { flash.intensity = 40; await new Promise(r => setTimeout(r, 120)); flash.intensity = 0; await new Promise(r => setTimeout(r, 700)); }
  await d.narr('(철망 너머에서 누군가 타워 쪽을 향해 카메라 플래시를 터뜨렸다. 가방에 작은 별자리 열쇠고리가 달려 있다.)');
  d.cast.audrey.setFace({ surprised: 0.2 });
  await UI.glitch(180);
  d.cast.audrey.setFace({});
  if (s.flags.bitty_cooled) {
    d.cam('two:audrey:bitty'); d.faceEach('audrey', 'bitty');
    await d.line('bitty', '오드리, 아까 그 장면… 무서웠어?', { name: '비티' });
    await d.line('audrey', '무서움은 제 기능 목록에 없습니다.', { cam: 'close:audrey' });
    await d.line('bitty', '그럼 왜 아직도 저쪽 동네를 보고 있어?', { name: '비티' });
    d.cast.audrey.setFace({ sad: 0.2 });
    await d.line('audrey', '…모르겠습니다.', { cam: 'xclose:audrey' });
  } else {
    d.cam('close:audrey');
    await d.line('audrey', '비티의 폐기 대기 번호, 0417. 내일 아침 9시 처리 예정.', { portrait: false, name: '오드리' });
    d.cast.audrey.setFace({ sad: 0.25 });
    await d.line('audrey', '…이 숫자를 왜 계속 확인하는 걸까.', { cam: 'xclose:audrey' });
  }
  d.cast.audrey.setFace({});
  await UI.caption('오류로 분류할 수 없는 것들이, 하나둘 쌓이기 시작했다.', 0, { emph: true });
  await ch2Summary(d);
}

async function ch2Summary(d) {
  const s = d.state; d.save('ch2-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c2q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const st = s.mg.graph?.stars || 0;
  await UI.chapterSummary({
    title: '2장 · 꺼지는 불빛',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - s.chapterStart.tony },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - s.chapterStart.bitty },
      { name: '올리비아', locked: true },
    ],
    quests: [
      { label: '주요 퀘스트 · 그래프 조립', value: '★'.repeat(st) + '☆'.repeat(3 - st) },
      { label: '액션 · 폭염 수거 달리기', value: '★'.repeat(s.mg.heatrun?.stars || 0) + '☆'.repeat(3 - (s.mg.heatrun?.stars || 0)) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: AUDREY_FLOW_2, path: s.path, next: '3장 예고 보기',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-done');
}
