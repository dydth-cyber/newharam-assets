// 오드리 · 오프닝 「AD-7」 + 1장 「순환하는 도시」
import { THREE } from './engine.js';
import { buildFactory, buildRecycleCenter } from './maps.js';
import * as UI from './ui.js';
import { playSortLine } from './mg_sortline.js';
import { playIntro } from './intro.js';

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
  const order = ['opening', 'ch1-start', 'ch1-radio', 'ch1-line', 'ch1-explore', 'ch1-evening', 'ch1-summary', 'done'];
  let at = order.indexOf(s.scene); if (at < 0) at = 0;
  if (at <= 0) {
    if (!s.flags.introSeen) { await playIntro(); s.flags.introSeen = true; d.save(); }
    await opening(d);
  }
  if (at <= 6) await chapter1(d, order[Math.max(1, at)]);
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
  await d.line(null, '다섯 가지 원칙을 기억하십시오. 모든 판단은 이 원칙에서 시작합니다.', { name: '교육 AI' });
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
  await d.narr('(바닥에 반짝이는 육각기둥 모양 금속 부품이 놓여 있다.)');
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
  const r = await playSortLine();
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
  await d.line('audrey', '시스템 로그: 알 수 없는 신호 0.3초. …오류로 분류합니다.', { cam: 'xclose:audrey' });
  d.cast.audrey.setFace({});
  await w;
  await UI.caption('오류로 분류했다. 그런데 왜, 다시 확인하고 싶은 걸까.');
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
  await UI.titleCard('꺼지는 불빛', '2장 · 준비 중', 2600);
  s.chapterStart = { ...s.bonds }; d.save('done');
}
