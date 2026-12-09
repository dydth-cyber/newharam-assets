// 토니 5장 「리셋 선언」 — 일요일. 오드리·리암 5장과 같은 날.
//  새벽 5시 수리점: 주요 퀘스트 「엘라의 녹음기 살리기」(산과 염기) → "도담, 올리비아 먼저—" · c5q13
//  → 7시 주민 회관 긴급 회의 (새 장소, 문항 8) → 8시 40분 시청 앞 광장: 호소문(c5q4) · 현수막(c5q5) · ▶5A 피켓
//  → 9시 빅터 강 발표 · L-14 회수 → 리암에게 전단을 맡김 → 저녁 옛 주거구역(문항 3) → 액션 「꺼지지 마」
//  → 밤 9시 폭풍, 동네 전체 정전 → ▶5B 녹음을 올리비아에게 들려줄까 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop } from './maps4.js';
import { buildPlaza } from './maps5.js';
import { buildCommunityHall } from './maps9.js';
import { playRecorder } from './mg_recorder.js';
import { playBreaker } from './mg_breaker.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'pickup', 'carry', 'sit', 'wave', 'run'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sad'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const LIAM = ['idle', 'walk', 'talk', 'yes', 'no', 'look', 'think', 'wave', 'sad'];
const AUD = ['idle', 'walk', 'talk', 'look', 'think', 'sad', 'yes'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const TONY5_FLOW = [
  { id: '5A', label: '광장에서 들 피켓', options: [{ label: '「로봇 반대」' }, { label: '「모두의 권리」' }] },
  { id: '5B', label: '엘라의 녹음', options: [{ label: '올리비아에게 들려준다' }, { label: '아직은 혼자 간직한다' }] },
];
export const TONY5_SCENES = ['ch5-start', 'ch5-hall', 'ch5-plaza', 'ch5-evening', 'ch5-night', 'ch5-summary', 'ch5-done'];

export async function runTony5(d, at, IDX) {
  if (at() <= IDX['ch5-start']) await dawn(d);
  if (at() <= IDX['ch5-hall']) await hall(d);
  if (at() <= IDX['ch5-plaza']) await plaza(d);
  if (at() <= IDX['ch5-evening']) await evening(d);
  if (at() <= IDX['ch5-night']) await night(d);
  if (at() <= IDX['ch5-summary']) await summary(d);
}

/* ---------- 새벽 5시: 엘라의 녹음기 ---------- */
async function dawn(d) {
  const s = d.state; d.save('ch5-start');
  s.chapterStart = { ...s.bonds };
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), { tony: { at: V(-2.4, 0, -2.3), face: Math.PI, motions: TONY } });
  const E = d.E, T = d.cast.tony; E.player = T;
  // 작업대 위 녹음기
  { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.6 })); g.add(b); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshStandardMaterial({ color: 0x222222 })); sp.rotation.x = -Math.PI / 2; sp.position.set(-0.05, 0.026, 0); g.add(sp); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.1), new THREE.MeshStandardMaterial({ color: 0xeeeeee })); lid.position.set(0.12, 0.005, 0.04); lid.rotation.y = 0.5; g.add(lid); g.position.set(-2.3, 0.95, -3.05); E.map.group.add(g); E.map.points.rec5 = g.position.clone(); }
  await UI.titleCard('리셋 선언', '토니 5장');
  playMusic('night_t4', { fade: 1500 });
  T.play('pickup');
  d.cam({ pos: V(-1.5, 1.45, -2.0), look: E.map.points.rec5 });
  await UI.fade(false, 1200);
  await UI.caption('일요일 새벽 5시. 밤새 작업대 불을 끄지 못했다.', 2600);
  await d.narr('(엘라의 녹음기. 배터리 칸이 하얀 가루로 뒤덮여 있다. 9년 동안 상자 안에서 건전지가 새어 나온 것이다.)', { emph: true });
  d.hide();
  if (!s.mg.recorder || s.mg.recorder.stars < 2) {
    const r = await withMusic('rec_t5', () => playRecorder());
    s.mg.recorder = { stars: Math.max(s.mg.recorder?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  }
  playMusic('night_t4', { fade: 800 });
  T.setFace?.({ sad: 0.6 });
  await d.line('tony', '…「도담, 올리비아 먼저」.', { cam: 'close:tony', emph: true });
  if (s.flags.t4_listen) await d.line('tony', 'A-0 도담. AD-7이 말한 그 이름이야. 엘라가 아기를 맡긴 게… 정말 그 로봇이었어.', { anim: 'think', emph: true });
  else await d.line('tony', '도담. 엘라가 아기 돌보미 로봇을 그렇게 불렀지. 오작동해서 불을 냈다던 그 로봇한테… 엘라가 올리비아를 맡겼다고?', { anim: 'think', emph: true });
  T.setFace?.({});
  await d.narr('(남은 용액으로 단자를 한 번 더 닦으며, 토니는 실험을 하나 더 해 보았다.)');
  await d.quiz('c5q13', '남은 용액 실험', { npc: '남은 용액 실험' });
  await d.line(null, '긴급! 우리 동네 집집마다 「전력 축소·이주 안내」가 붙었어요. 아침 7시 주민 회관에서 회의해요!', { name: '빵집 아주머니 (통화 중)' });
  await d.line('tony', '이주? …지금 갈게요.', { cam: 'close:tony', name: '토니 (통화 중)' });
  d.hide(); await UI.fade(true, 700);
  d.save('ch5-hall');
}

/* ---------- 아침 7시: 주민 회관 긴급 회의 ---------- */
async function hall(d) {
  const s = d.state; d.save('ch5-hall');
  await UI.fade(true, 0);
  await d.setMap(buildCommunityHall, {
    tony: { at: 'spawn', face: Math.PI, motions: TONY },
    host: { model: 'npc6', name: '빵집 아주머니 (회의 사회자)', at: 'host', face: 0, motions: NPC },
    ma: { model: 'npc5', name: '마 반장 (유족회 대표)', at: V(-1.0, 0.3, -4.6), face: 0, motions: NPC },
    kang: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(2.6, 0, 3.4), face: Math.PI, motions: NPC },
    lady: { model: 'npc4', name: '실향민 2세 아주머니', at: V(4.6, 0, -3.0), face: -Math.PI / 2, motions: NPC },
    civic: { robot: 'bitty', name: '시민 상담 로봇', tint: 0.62, at: V(5.4, 0, 0.6), face: -Math.PI / 2 },
  });
  const E = d.E, T = d.cast.tony, P = E.map.points; E.player = T;
  { const h = d.cast.host.root, m = d.cast.ma.root; h.position.y = 0.3; m.position.y = 0.3; }
  playMusic('hall_t5', { fade: 1200 });
  d.place('tony', V(-1.6, 0, 3.8), V(0, 1, -4.5));
  d.cam({ pos: V(-3.2, 2.3, 5.2), look: V(0.2, 1.2, -4.4) });
  await UI.fade(false, 1000);
  await UI.caption('아침 7시. 옛 주거구역 주민 회관.', 2200);
  await d.line('host', '다들 받으셨죠? 「전력 축소·이주 안내」. 그런데 누가 보냈는지도 안 적혀 있어요!', { cam: { pos: V(0.0, 1.6, -2.2), look: V(0.3, 1.8, -4.5) }, anim: 'argue' });
  await d.line('host', '오늘은 싸우지 말고, 토론처럼 차례대로 말해 봅시다. 9시에 넥서스 발표가 있다니까 그 전에 우리 생각을 모아요.', { anim: 'talk' });
  const QS = ['c5q1', 'c5q2', 'c5q3', 'c5q6', 'c5q7', 'c5q8', 'c5q9', 'c5q10'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = async () => { UI.setObjective('주민 회관 · 회의 전 둘러보기', `${doneCount()} / ${QS.length}`); if (doneCount() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  const hs = [
    spot('host', V(0.3, 0, -3.0), '회의 사회자 (빵집 아주머니)', ['c5q1', 'c5q2'], async () => {
      stand(V(0.3, 0, -3.0), V(0.3, 1.6, -4.5)); d.face('host', 'tony');
      await d.line('host', '토니 씨, 사회는 처음이라 떨려요. 사회자는 뭘 해야 하죠?', { cam: 'ots:tony:host', anim: 'think' });
      await d.quiz('c5q1', '회의 사회자', { npc: '회의 사회자' });
      await d.line('host', '벌써 강 씨랑 마 반장님이 언성을 높이던데… 규칙을 하나 더 정해야겠어요.', { anim: 'sad' });
      await d.quiz('c5q2', '회의 사회자', { npc: '회의 사회자' });
    }),
    spot('notice', 'notice', '게시판의 이주 안내문', ['c5q3'], async () => {
      stand(P.notice, P.noticeLook); d.cam({ pos: V(-5.4, 1.7, -1.4), look: P.noticeLook });
      await d.narr('(「전력 축소·이주 안내」. 발신: (적혀 있지 않음). 그 옆 쪽지: 「지난달 정전 12번 — 주민 기록」.)');
      await d.line('tony', '열두 번. 이건 내가 직접 센 숫자야. 호소문에 쓸 거다.', { cam: 'close:tony', anim: 'think' });
      await d.quiz('c5q3', '이주 안내문', { npc: '이주 안내문' });
    }),
    spot('relief', 'relief', '구호 물품 상자 (실향민 2세 아주머니)', ['c5q6'], async () => {
      stand(P.relief, 'lady'); d.face('lady', 'tony');
      await d.line('lady', '어제 라디오 고쳐 준 분이네요. 정전 대비 물품을 대피소 두 곳에 나눠 보내야 하는데, 좀 도와줘요.', { cam: 'ots:tony:lady', anim: 'talk' });
      await d.quiz('c5q6', '구호 물품 상자', 'water');
    }),
    spot('posters', 'posters', '구청장 선거 벽보', ['c5q7', 'c5q8'], async () => {
      stand(P.posters, P.posterLook); d.cam({ pos: V(-5.6, 1.7, 2.6), look: P.posterLook });
      await d.narr('(1번 「정전 없는 동네 · 전력 기록 공개」, 2번 「타워 개발 확대 · 이주 지원금 2배」. 선거는 다음 달.)');
      await d.quiz('c5q7', '구청장 선거 벽보', { npc: '구청장 선거 벽보' });
      d.place('kang', V(-5.4, 0, 1.6), 'tony'); d.face('kang', 'tony');
      await d.line('kang', '토니 씨, 2번 쪽 사람이 그러던데요. 자기네 찍으면 상품권 준다고.', { cam: 'ots:tony:kang', anim: 'talk' });
      await d.quiz('c5q8', '휴먼 퍼스트 회원 강 씨', { npc: '휴먼 퍼스트 회원 강 씨' });
      await d.line('kang', '…그래요, 그런 건 안 되죠. 그래도 오늘 광장에선 「로봇 반대」 피켓 들 거예요. 토니 씨도 같이 들어요.', { anim: 'point' });
      d.place('kang', V(2.6, 0, 3.4), Math.PI);
    }),
    spot('civic', V(4.6, 0, 0.6), '시민 상담 로봇 (오늘의 신문)', ['c5q9', 'c5q10'], async () => {
      stand(V(4.5, 0, 0.6), 'civic'); d.face('civic', 'tony', true);
      await d.line('civic', '시민 상담 로봇입니다. 오늘 신문 1면: 「국회, 전력 배분 법 고쳐야」. 질문을 도와드릴까요?', { cam: { pos: V(3.8, 1.3, 1.6), look: V(5.4, 0.7, 0.6) } });
      await d.quiz('c5q9', '시민 상담 로봇', { npc: '시민 상담 로봇' });
      await d.quiz('c5q10', '시민 상담 로봇', { npc: '시민 상담 로봇' });
      await d.line('tony', '로봇이 이런 걸 상담해 주는 세상이라니.', { cam: 'close:tony', anim: 'think' });
    }),
  ];
  UI.setObjective('주민 회관 · 회의 전 둘러보기', `${doneCount()} / ${QS.length}`);
  if (doneCount() < QS.length) await d.explore('주민 회관 · 회의 전 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 회의: 강 씨 vs 마 반장
  d.place('tony', V(-1.6, 0, 3.8), V(0, 1, -4.5)); d.place('kang', V(1.6, 0, 3.0), V(0, 1, -4.5));
  await d.line('kang', '로봇 때문에 일자리 잃고, 이제 동네까지 뺏겨요! 오늘 광장에서 「로봇 반대」를 외칩시다!', { cam: 'close:kang', anim: 'argue' });
  await d.line('ma', '9년 전 그날, 불은 로봇이 낸 게 아니라 넥서스가 낡은 배터리 저장소 경고를 무시해서 났다는 말도 있어요. 우리가 싸울 상대는 로봇이 아니라 **그 결정을 내린 사람들**일지도 몰라요.', { cam: { pos: V(-1.6, 1.6, -2.4), look: V(-1.0, 1.9, -4.6) }, anim: 'talk', emph: true });
  await d.line('host', '토니 씨는요? 9년 전 그날 가족을 잃은 사람으로서.', { cam: 'ots:tony:host', anim: 'point' });
  await d.line('tony', '…나는 오늘 새벽에 녹음 하나를 들었어요. 아직 다 말할 수는 없지만, 그날 우리가 들은 이야기가 전부는 아니었어요.', { cam: 'close:tony', anim: 'think', emph: true });
  await d.line('tony', '광장에 갈게요. 지난달 정전 열두 번, 그 기록 들고.', { anim: 'yes' });
  d.hide(); await UI.fade(true, 700);
  d.save('ch5-plaza');
}

/* ---------- 8시 40분 시청 앞 광장 · 9시 발표 ---------- */
async function plaza(d) {
  const s = d.state; d.save('ch5-plaza');
  await UI.fade(true, 0);
  await d.setMap(() => buildPlaza({ liam: true }), {
    tony: { at: V(4.2, 0, -6.6), face: Math.PI, motions: TONY },
    riam: { name: '리암', at: 'appeal', face: 0, motions: LIAM },
    olivia: { name: '올리비아', at: V(6.0, 0, -6.8), face: -Math.PI / 2, motions: OLIVIA_M },
    audrey: { name: 'AD-7', at: V(-1.6, 0, 6.0), face: Math.PI, motions: AUD },
    picketMaker: { model: 'npc6', name: '시위 피켓을 만드는 주민', at: 'picketMaker', face: 0, motions: NPC },
    printer: { robot: 'bitty', name: '현수막 인쇄 로봇', tint: 0.75, at: 'printer', face: Math.PI / 2 },
    kang: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(-5.4, 0, -9.4), face: 0, motions: NPC },
  });
  const E = d.E, T = d.cast.tony, R = d.cast.riam, map = E.map, P = map.points; E.player = T;
  playMusic('plaza_t5', { fade: 1200 });
  d.place('riam', P.appeal, P.appealLook); d.faceEach('tony', 'riam');
  d.cam({ pos: V(6.6, 1.7, -4.6), look: V(4.6, 1.2, -7.8) });
  await UI.fade(false, 1000);
  await UI.caption('8시 40분. 시청 앞 광장. 사람들이 전광판 앞으로 모여든다.', 2400);
  if (!s.quiz.c5q4?.done) {
    await d.line('tony', '리암, 너 글 잘 쓴다며. 이거 호소문인데… 쓰다 보니 화난 말만 잔뜩이다.', { cam: 'ots:riam:tony', anim: 'talk' });
    await d.line('riam', '그럼 순서대로 다시 해 봐요. 쓰는 데에도 차례가 있대요.', { cam: 'ots:tony:riam', anim: 'talk' });
    await d.quiz('c5q4', '토니의 호소문', { npc: '토니의 호소문' });
    await d.line('riam', '「지난달 정전 열두 번」은 꼭 가운데에 넣어요. 확인할 수 있는 근거니까요.', { anim: 'yes', emph: true });
    await d.line('olivia', '리암이 고치면 삼촌 글이 사람 글처럼 돼. …어, 그러니까 좋은 뜻으로.', { cam: 'close:olivia', anim: 'talk2' });
  }
  if (!s.quiz.c5q5?.done) {
    d.place('tony', V(-17.8, 0, 13.6), 'printer'); d.face('printer', 'tony', true);
    await d.line('printer', '삐빅. 현수막 즉석 인쇄. 「지난달 정전 12번」으로 할까요? 가로와 세로의 비를 정해 주세요.', { cam: { pos: V(-16.4, 1.5, 14.8), look: V(-19.4, 0.9, 13.6) } });
    await d.quiz('c5q5', '현수막 인쇄 로봇', { npc: '현수막 인쇄 로봇' });
  }
  // AD-7과 마주침 (4장 관계에 따라)
  d.place('tony', V(-0.4, 0, 6.6), 'audrey'); d.place('audrey', V(-1.6, 0, 6.0), 'tony'); d.faceEach('tony', 'audrey');
  if (s.flags.t4_listen) {
    await d.line('audrey', '토니 씨. 사람들이 무엇을 두려워하고 무엇을 원하는지 기록하러 왔습니다.', { cam: 'ots:tony:audrey', anim: 'talk' });
    await d.line('tony', '…무슨 일 생기면 수리점으로 와. 문은 안 잠가 둘게.', { cam: 'ots:audrey:tony', anim: 'talk', emph: true });
    s.flags.t5_door_open = true; d.bond('audrey', 4);
  } else {
    await d.line('audrey', '…다시 오지 않겠다고 했지만, 오늘은 모두가 여기 있습니다.', { cam: 'ots:tony:audrey' });
    await d.line('tony', '……. 알아서 해.', { cam: 'close:tony', anim: 'no' });
  }
  d.show('audrey', false);
  // ▶ 5A 피켓
  d.place('tony', V(-3.0, 0, -9.2), 'picketMaker'); d.place('kang', V(-4.6, 0, -9.6), 'tony');
  d.cam({ pos: V(-1.2, 1.7, -7.6), look: V(-3.4, 1.1, -10.6) });
  await d.line('picketMaker', '피켓 두 가지예요. 하나 골라 가요.', { anim: 'point' });
  await d.line('kang', '토니 씨는 당연히 「로봇 반대」죠?', { cam: 'close:kang', anim: 'point' });
  const c = await d.choice('5A', '토니가 드는 피켓은…', [
    { label: '「로봇 반대 — 사람의 일은 사람에게」', flag: 't5_anti' },
    { label: '「모두의 권리 — 사람도 로봇도 함부로 지우지 마라」', flag: 't5_all' },
  ]);
  if (c.index === 0) { await d.line('kang', '그렇지! 같이 외쳐요!', { anim: 'yes' }); d.bond('robots', -3); }
  else { await d.line('kang', '…모두의 권리? 로봇까지요? 토니 씨, 변했네요.', { cam: 'close:kang', anim: 'no' }); await d.line('tony', '변한 게 아니라 이제야 보이는 거예요. 우리 동네 불을 끈 건 로봇이 아니었어요.', { cam: 'close:tony', anim: 'talk', emph: true }); d.bond('robots', 5); d.bond('audrey', 2); }
  // 9시 발표
  d.place('tony', V(2.8, 0, 3.0), V(8, 6, -19)); d.place('riam', V(1.4, 0, 3.4), V(8, 6, -19)); d.place('olivia', V(0.2, 0, 3.8), V(8, 6, -19)); d.show('kang', false); d.show('picketMaker', false);
  playMusic('tension', { fade: 1500 });
  await UI.caption('오전 9시 정각.', 1600);
  const screenCam = { pos: V(1.6, 1.7, 5.6), look: V(8, 13, -19) };
  map.drawScreen?.([{ t: '넥서스', s: 66, c: '#9fdcff' }, { t: '대표 빅터 강', s: 54 }, { t: 'LIVE', s: 36, c: '#ff5252' }]);
  d.cam(screenCam);
  const victor = t => UI.say('빅터 강 (전광판)', t, { emph: /\*\*/.test(t) });
  await victor('시민 여러분, 좋은 아침입니다. 넥서스는 오늘 도시의 안전을 위한 **리셋 계획**을 발표합니다.');
  map.drawScreen?.([{ t: '리셋 계획 ①', s: 54, c: '#ffcc80' }, { t: '감정 패턴이 감지된 기체', s: 50 }, { t: '전면 초기화', s: 70, c: '#ff8a80' }]);
  await victor('첫째. 일부 휴머노이드에게서 **"감정과 비슷한 오류 패턴"**이 발견되었습니다. 해당 기체를 모두 초기화합니다.');
  map.drawScreen?.([{ t: '리셋 계획 ②', s: 54, c: '#ffcc80' }, { t: '옛 주거구역 전력 축소', s: 54 }, { t: '주민 이주 지원', s: 48, c: '#cfd8dc' }]);
  await victor('둘째. 옛 주거구역의 전력을 줄이고, 주민 여러분의 **이주**를 지원하겠습니다. 전력은 주거와 타워에 3 : 7로 공정하게 나누겠습니다.');
  d.hide();
  await d.line('tony', '공정? 지난달 우리 동네만 열두 번 꺼졌어. 그 숫자, 이제 호소문에 다 써 놨다고.', { anim: 'argue', cam: 'close:tony' });
  UI.sfx?.('glitch'); await UI.glitch?.(400);
  await UI.caption('▶ 넥서스 통합 명령 · L-14 회수 대상 확정 · 현장 확인 드론 출동', 2600, { emph: true });
  R.setFace?.({ sad: 0.3 });
  await d.line('riam', '…현장 확인. 광장에 있는 등록 로봇을 지금 찾고 있어.', { cam: 'xclose:riam' });
  R.setFace?.({});
  d.faceEach('tony', 'riam');
  await d.line('tony', '뭐? 등록 로봇? …너 설마.', { anim: 'look', cam: 'close:tony' });
  await d.narr('(그 깨끗한 신발. 체험관 사고. 올리비아가 삼킨 말. "걔 팔이… 아, 아니.")', { emph: true });
  await d.line('olivia', '삼촌, 나중에 다 설명할게. 지금은 리암 보내야 해!', { anim: 'no', cam: 'close:olivia' });
  T.setFace?.({ sad: 0.3 });
  await d.line('tony', '……. 전단 여덟 묶음을 광장 여기저기 내려놨어. 챙겨서 옛 주거구역 골목 입구까지만 갖다 줘. 넌 거기서 빠져.', { anim: 'talk', cam: 'close:tony', emph: true });
  T.setFace?.({});
  await d.narr(c.index === 0 ? '(손에 든 「로봇 반대」 피켓이 갑자기 무겁게 느껴졌다. 토니는 그것을 슬그머니 내려놓았다.)' : '(「모두의 권리」. 들고 있던 피켓의 글자가, 처음으로 누군가의 얼굴이 되었다.)', { cam: 'close:tony' });
  if (c.index === 0) d.bond('robots', 2);
  d.bond('olivia', 3);
  d.hide(); await UI.fade(true, 700);
  d.save('ch5-evening');
}

/* ---------- 저녁 옛 주거구역: 전력 축소 시작 → 액션 ---------- */
async function evening(d) {
  const s = d.state; d.save('ch5-evening');
  await UI.fade(true, 0);
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    tony: { at: V(-11.4, 0, 4.0), face: -Math.PI / 2, motions: TONY },
    grocer: { model: 'npc4', name: '골목 가게 사장님', at: V(-14.6, 0, 4.2), face: Math.PI / 2, motions: NPC },
    pharm: { model: 'npc5', name: '약국 약사', at: V(-6.2, 0, -4.0), face: 0, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  if (E.map.nightfall) { E.map.nightfall(0.75); const c = new THREE.Color(0x2a2236); E.scene.fog?.color.lerp(c, 0.6); if (E.scene.background?.isColor) E.scene.background.lerp(c, 0.6); }
  playMusic('dusk_t4', { fade: 1200 });
  d.faceEach('tony', 'grocer');
  d.cam({ pos: V(-9.6, 1.6, 2.6), look: V(-14.4, 1.3, 4.2) });
  await UI.fade(false, 900);
  await UI.caption('저녁 6시 반. 하늘이 무겁다. 「오늘 밤 강한 폭풍」 예보.', 2600);
  if (!s.quiz.c5q11?.done) {
    await d.line('grocer', '토니 씨! 큰 마트들은 발전기가 있는데 우리 같은 골목 가게는 불 꺼지면 끝이에요. 그래도 버텨 봐야죠.', { cam: 'ots:tony:grocer', anim: 'sad' });
    await d.quiz('c5q11', '골목 가게 사장님', { npc: '골목 가게 사장님' });
    await d.line('grocer', '근데 이상해요. 전기 요금은 몇 달째 동네 전체가 똑같이 올랐다니까요.', { anim: 'think' });
    await d.quiz('c5q12', '골목 가게 사장님', { npc: '골목 가게 사장님' });
  }
  if (!s.quiz.c5q14?.done) {
    d.place('tony', V(-6.2, 0, -2.6), 'pharm'); d.face('pharm', 'tony');
    await d.line('pharm', '토니 씨, 약 냉장고가 꺼지면 큰일이에요. …아이고, 속이야. 하루 종일 마음 졸였더니 속이 쓰리네.', { cam: 'ots:tony:pharm', anim: 'sad' });
    await d.quiz('c5q14', '약국 약사', { npc: '약국 약사' });
  }
  UI.sfx?.('glitch');
  await UI.caption('▶ 헬리오스: 옛 주거구역 「전력 축소」 1단계 시작', 2400, { emph: true });
  await d.line('pharm', '배전함이 내려가요! 약 냉장고!', { anim: 'point', cam: 'close:pharm' });
  await d.line('tony', '차단기는 내가 올린다. 이 동네 배전함 위치는 내가 다 알아.', { cam: 'close:tony', anim: 'argue', emph: true });
  d.hide();
  if (!s.mg.breaker || s.mg.breaker.stars < 2) {
    const r = await withMusic('breaker_t5', () => playBreaker(d, { runner: 'tony' }));
    s.mg.breaker = { stars: Math.max(s.mg.breaker?.stars || 0, r.stars), avg: r.avg }; d.save();
  }
  d.save('ch5-night');
}

/* ---------- 밤 9시: 폭풍, 동네 전체 정전 → ▶5B ---------- */
async function night(d) {
  const s = d.state; d.save('ch5-night');
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    tony: { at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
    olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLIVIA_M },
  });
  const E = d.E, T = d.cast.tony, O = d.cast.olivia; E.player = T;
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); d.place('olivia', 'oliviaSeat', 'table'); O.play('sit');
  playMusic('storm_t5', { fade: 1200 });
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await UI.fade(false, 900);
  UI.sfx?.('thunder');
  await UI.caption('밤 9시. 폭풍. 그리고 동네 전체가 꺼졌다.', 2600);
  await d.narr('(차단기를 몇 번이나 다시 올렸지만, 이번엔 배전함이 아니었다. 도시 쪽에서 누군가 큰 스위치를 내렸다.)', { emph: true });
  await d.line('olivia', '리암한테 연락이 안 돼. …삼촌, 리암이 로봇인 거, 화났어?', { cam: 'ots:tony:olivia', anim: 'sad' });
  await d.line('tony', s.path['5A'] === 1 ? '…아니. 화가 안 나서 이상하다. 오늘 내가 든 피켓 때문인가.' : '…모르겠다. 오늘 아침까지만 해도 「로봇 반대」를 들었는데. 그 녀석 얼굴이 떠오르니까 모르겠어.', { cam: 'ots:olivia:tony', anim: 'think' });
  // ▶ 5B
  await d.narr('(토니의 주머니 속에는 오늘 새벽 살려 낸 엘라의 녹음기가 있었다.)', { cam: 'close:tony' });
  const c = await d.choice('5B', '엘라의 녹음을…', [
    { label: '올리비아에게 들려준다. "네 엄마 목소리야."', flag: 't5_played' },
    { label: '아직은 혼자 간직한다. 다 알게 된 뒤에 들려주자.', flag: 't5_kept' },
  ]);
  if (c.index === 0) {
    await d.narr('(지지직…… 「도담, 올리비아 먼저—」 「먼저 데려가 줘. 약속해. …금방 따라갈게.」)', { emph: true, cam: 'close:olivia' });
    O.setFace?.({ sad: 0.7 });
    await d.line('olivia', '……엄마.', { cam: 'close:olivia', emph: true });
    await d.line('olivia', '도담이 누구야? 엄마가 날 누구한테 맡긴 거야?', { anim: 'sad' });
    await d.line('tony', '그 이야기를 해 줄 수 있는 녀석이 있어. 그리고 그 녀석도, 리암도, 지금 지워지려 하고 있어.', { cam: 'close:tony', emph: true });
    O.setFace?.({});
    d.bond('olivia', 8);
  } else {
    await d.line('tony', '…올리비아. 삼촌이 이번 일 끝나면 꼭 들려줄 게 있어. 약속해.', { cam: 'close:tony', anim: 'talk' });
    await d.line('olivia', '삼촌은 맨날 약속만 해. …그래도 이번엔 믿을게.', { cam: 'close:olivia', anim: 'sad' });
    d.bond('olivia', 1);
  }
  UI.sfx?.('thunder');
  await UI.caption('라디오 속보: 「폭풍으로 옛 주거구역 전력 차단 · 복구 일정 미정」', 3000, { emph: true });
  await d.line('tony', '폭풍 때문이 아니야. 오늘 밤, 누군가 스위치를 내렸어.', { cam: 'close:tony', anim: 'argue', emph: true });
  d.hide(); await UI.fade(true, 900);
  d.save('ch5-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch5-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c5q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 5장 · 리셋 선언',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 엘라의 녹음기 살리기', value: stars(s.mg.recorder?.stars) },
      { label: '액션 · 꺼지지 마', value: stars(s.mg.breaker?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: d.flow || [], path: s.path, next: '6장 · 폭풍의 밤 (준비 중)',
  });
  await UI.titleCard('폭풍의 밤', '토니 6장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch5-done');
}
