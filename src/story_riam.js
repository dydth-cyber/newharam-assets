// 리암 · 오프닝 「L-14」 + 1장 「순환하는 도시」 + 2장 「꺼지는 불빛」
// 오프닝: 밤의 서지안 박사 연구소 — 기동, 기본 원칙과 ③번 예외, ▶O1, 연구소 둘러보기(이동 연습), 거울 앞 웃음 연습, 임무 「친구 1명 사귀기」
// 1장: 2학기 첫날 하람중학교 — 전학 인사, 짝꿍 올리비아, 지도 과제 / 쉬는 시간·점심 학교 둘러보기(문항 14) + 주요 퀘스트 「도서관 독서 토의」
//      ▶1A "어디서 전학 왔어?" (거짓말 · 둘러대기 · 사실에 가깝게) → 방과 후 운동장의 올리비아 ▶1B → 밤의 연구소 보고 ▶1C → 결산
import { THREE, IS_MOBILE, TOUCH } from './engine.js';
import { buildLab, buildSchool, buildNexusLab, buildVault } from './maps_r1.js';
import { buildFarmHall } from './maps3.js';
import { playCardNews } from './mg_cardnews.js';
import { playPoem } from './mg_poem.js';
import { starApp } from './starapp.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import { playIdiom } from './mg_idiom.js';
import * as UI from './ui.js';
import { playMusic, withMusic, playAmbience } from './audio.js';
import { playIntro } from './intro.js';
import { playBookclub } from './mg_bookclub.js';
import { playDodgeball } from './mg_dodgeball.js';
import { playAlleyRun } from './mg_alleyrun.js';
import { playPestGuard } from './mg_pestguard.js';
import { playLanterns } from './mg_lanterns.js';
import { playAppeal } from './mg_appeal.js';
import { playStealth } from './mg_stealth.js';
import { buildPlaza, buildRecallCenter } from './maps5.js';
import { buildShelter } from './maps6.js';
import { playFloodCross } from './mg_floodcross.js';
import { playCircle6 } from './mg_circle6.js';
import { playFireStop } from './mg_firestop.js';
import { buildRuins } from './maps7.js';
import { buildHall } from './maps8.js';
import { playCareer } from './mg_career.js';
import { playPlanes } from './mg_planes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const LIAM = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sit'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point'];
const SEO = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'typing'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const SEO_R = '서지안 박사 (이어폰)';

export const RIAM_FLOW = [
  { id: 'O1', label: '원칙 ③의 예외', options: [{ label: '따르겠습니다' }, { label: '"왜 저만?"' }, { label: '침묵' }] },
  { id: '1A', label: '"어디서 왔어?"', options: [{ label: '거짓말' }, { label: '둘러대기' }, { label: '사실에 가깝게' }] },
  { id: '1B', label: '혼자 있는 올리비아', options: [{ label: '먼저 말 걸기' }, { label: '지켜보기' }, { label: '박사님께 묻기' }] },
  { id: '1C', label: '첫날 보고', options: [{ label: '사실대로' }, { label: '"순조롭습니다"' }, { label: '"친구는 언제?"' }] },
  { id: '2A', label: '토니의 "눈엣가시"', options: [{ label: '조용히 반박' }, { label: '웃어넘기기' }, { label: '숟가락을 내려놓음' }] },
  { id: '2B', label: '박사님께 보고', options: [{ label: '사실대로' }, { label: '일부 숨김' }] },
  { id: '3A', label: '들켜 버린 날', map: true, options: [{ label: '서 박사 연구소' }, { label: '넥서스 본사 정비실' }] },
  { id: '3B', label: '"너 로봇이야?"', options: [{ label: '인정' }, { label: '"특수 의수야"' }, { label: '올리비아를 봄' }] },
  { id: '4A', label: '리셋 대상이라는 것', options: [{ label: '올리비아에게 말함' }, { label: '혼자 감당' }] },
  { id: '5A', label: '학급 토론이 끝나고', options: [{ label: '반 전체에 털어놓음' }, { label: '올리비아에게만' }, { label: '조용히 떠남' }] },
  { id: '6A', label: '물에 잠긴 이송차', map: true, options: [{ label: '이송차 사고 현장' }, { label: '넥서스 회수 센터 입구' }, { label: '침수된 옛 주거구역 골목' }] },
  { id: '7A', label: '자유 모드 키', options: [{ label: '원칙 해제 수락' }, { label: '거절' }] },
  { id: '8B', label: '"기계가 감정이?"', options: [{ label: '응원 쪽지를 보인다' }, { label: '마음을 말한다' }, { label: '침묵한다' }] },
  { id: '8C', label: '공청회의 마지막 선택', options: [{ label: '학생으로 남게 해 달라' }, { label: '자유 모드로 떠난다' }, { label: '리셋을 받아들인다' }] },
];
export const RIAM_SCENES = ['opening', 'ch1-start', 'ch1-school', 'ch1-yard', 'ch1-evening', 'ch1-summary', 'ch1-done', 'ch2-start', 'ch2-town', 'ch2-dinner', 'ch2-roof', 'ch2-lab', 'ch2-summary', 'ch2-done', 'ch3-start', 'ch3-farm', 'ch3-branch', 'ch3-school', 'ch3-summary', 'ch3-done', 'ch4-start', 'ch4-town', 'ch4-shop', 'ch4-roof', 'ch4-summary', 'ch4-done', 'ch5-start', 'ch5-announce', 'ch5-class', 'ch5-summary', 'ch5-done', 'ch6-start', 'ch6-flood', 'ch6-branch', 'ch6-summary', 'ch6-done', 'ch7-start', 'ch7-fire', 'ch7-ruins', 'ch7-summary', 'ch7-done', 'ch8-start', 'ch8-hearing', 'ch8-ending', 'ch8-summary', 'ch8-done'];
const PRINCIPLES = ['① 인간을 해치지 않는다.', '② 정당한 명령에 따른다.', '③ 로봇임을 숨기지 않는다.', '④ 자원을 낭비하지 않는다.', '⑤ 자신을 보호한다.'];

export async function runRiam(d) {
  d.mainId = 'riam';
  d.companions = new Set(['olivia']);
  d.names = { olivia: '올리비아', classmates: '반 친구들', seo: '서지안 박사' };
  const s = d.state;
  s.bonds ??= { olivia: 10, classmates: 20, seo: 50 };
  s.chapterStart ??= { ...s.bonds };
  const at = () => Math.max(0, RIAM_SCENES.indexOf(s.scene));
  if (at() <= 0) {
    if (!s.flags.introSeen) { await playIntro(); s.flags.introSeen = true; d.save(); }
    await opening(d);
  }
  if (at() <= 1) await ch1Start(d);
  if (at() <= 2) await ch1School(d);
  if (at() <= 3) await ch1Yard(d);
  if (at() <= 4) await ch1Evening(d);
  if (at() <= 5) await ch1Summary(d);
  if (at() <= 7) await ch2Start(d);
  if (at() <= 8) await ch2Town(d);
  if (at() <= 9) await ch2Dinner(d);
  if (at() <= 10) await ch2Roof(d);
  if (at() <= 11) await ch2Lab(d);
  if (at() <= 12) await ch2Summary(d);
  if (at() <= 14) await ch3Start(d);
  if (at() <= 15) await ch3Farm(d);
  if (at() <= 16) { if (s.path['3A'] === 1) await ch3Nexus(d); else await ch3Lab(d); }
  if (at() <= 17) await ch3School(d);
  if (at() <= 18) await ch3Summary(d);
  if (at() <= 20) await ch4Start(d);
  if (at() <= 21) await ch4Town(d);
  if (at() <= 22) await ch4Shop(d);
  if (at() <= 23) await ch4Roof(d);
  if (at() <= 24) await ch4Summary(d);
  if (at() <= 26) await ch5Plaza(d);
  if (at() <= 27) await ch5Announce(d);
  if (at() <= 28) await ch5Class(d);
  if (at() <= 29) await ch5Summary(d);
  if (at() <= 31) await ch6Shelter(d);
  if (at() <= 32) await ch6Flood(d);
  if (at() <= 33) { const b = s.path['6A']; if (b === 1) await ch6Recall(d); else if (b === 2) await ch6Alley(d); else await ch6Driver(d); }
  if (at() <= 34) await ch6Summary(d);
  if (at() <= 36) await ch7Queue(d);
  if (at() <= 37) await ch7Vault(d);
  if (at() <= 38) await ch7Ruins(d);
  if (at() <= 39) await ch7Summary(d);
  if (at() <= 41) await ch8Lobby(d);
  if (at() <= 42) await ch8Hearing(d);
  if (at() <= 43) await ch8Ending(d);
  if (at() <= 44) await ch8Summary(d);
}

/* ================= 오프닝 「L-14」 ================= */
async function opening(d) {
  const s = d.state; d.save('opening');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    riam: { at: V(-3.75, 0, -2.25), face: Math.PI / 2 * 0.9 + Math.PI, motions: LIAM },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  await UI.fade(true, 0);
  d.cam({ pos: V(-2.2, 1.5, -1.2), look: V(-3.8, 1.45, -2.3) });
  R.setFace?.({ relaxed: 0 }, true);
  await UI.caption('L-14 · 사회성 교육용 신형 휴머노이드 · 기동합니다.', 2400);
  await UI.fade(false, 1500);
  d.place('riam', V(-3.0, 0, -1.7), 'seo'); d.place('seo', V(-0.9, 0, -0.9), 'riam'); d.faceEach('riam', 'seo');
  await d.line('seo', '…눈 떴네. 좋은 아침— 아니, 지금은 밤 열한 시니까 좋은 밤이구나.', { cam: 'ots:riam:seo', anim: 'talk' });
  await d.line('riam', '식별: 서지안 박사. 개발 책임자. 저는 L-14입니다.', { cam: 'close:riam' });
  await d.line('seo', '번호 말고. 지금부터 네 이름은 **리암**이야. 학교에서도, 여기서도.', { emph: true, anim: 'point', cam: 'close:seo' });
  await d.line('riam', '…리암. 이름을 등록했습니다.', { cam: 'close:riam', anim: 'yes' });
  // 기본 원칙과 ③번 예외
  d.place('seo', V(-4.0, 0, 0.2), V(-5.8, 1.75, -0.6));
  d.place('riam', V(-3.2, 0, -0.9), V(-5.8, 1.75, -0.6));
  d.cam({ pos: V(-2.2, 1.7, -0.2), look: V(-5.6, 1.6, -0.9) });
  await d.line('seo', '모든 휴머노이드는 다섯 가지 기본 원칙을 따라. 너도 마찬가지고.', { anim: 'talk' });
  for (let i = 0; i < 5; i++) { UI.sfx('tick'); await UI.caption(PRINCIPLES[i], 1100); }
  await d.line('seo', '그런데 너한테는 예외가 하나 있어. **③번. 너는 학교에서 로봇임을 숨긴다.**', { emph: true, cam: 'close:seo', anim: 'think' });
  await d.line('seo', '넥서스의 시험 계획이야. 사람들이 상대가 로봇인 줄 모를 때 어떻게 대하는지, 로봇은 그 속에서 무엇을 배우는지.', { anim: 'talk' });
  d.faceEach('riam', 'seo');
  d.face('riam', 'seo', true);
  await d.line('riam', '로봇임을 숨기는 것은… 거짓말과 같은 뜻입니까?', { cam: 'xclose:riam' });
  const c = await d.choice('O1', '리암은 이 예외를 어떻게 받아들일까?', [
    { label: '"알겠습니다. 임무로 기록하겠습니다."', flag: 'o1_obey' },
    { label: '"거짓말은 원칙과 맞지 않습니다. 왜 저만 예외입니까?"', flag: 'o1_why' },
    { label: '(아무 말도 하지 않는다)', flag: 'o1_silent' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '알겠습니다. ③번 예외를 임무로 기록합니다.', { cam: 'close:riam', anim: 'yes' });
    await d.line('seo', '…응. 그래도 하나만 기억해. 숨기는 것과 속이는 건 다를 수 있어. 그 차이는 네가 직접 찾아야 해.', { cam: 'close:seo', anim: 'think' });
    d.bond('seo', 2);
  } else if (c.index === 1) {
    await d.line('riam', '거짓말은 사람을 해칠 수도 있습니다. 원칙 ①과 부딪칩니다. 왜 저만 예외입니까?', { cam: 'close:riam' });
    await d.line('seo', '…좋은 질문이야. 넥서스는 데이터를 원해. 나는— 네가 진짜 친구를 사귀는 걸 보고 싶고.', { cam: 'close:seo', anim: 'talk' });
    await d.line('seo', '그 질문, 잃어버리지 마. **"왜?"라고 묻는 로봇**이 내가 만들고 싶었던 거니까.', { emph: true, anim: 'point' });
    d.bond('seo', 5);
  } else {
    await d.narr('(리암은 대답하지 않았다. 상태 모니터의 그래프가 잠깐 흔들렸다.)', { cam: { pos: V(-4.4, 1.7, -0.2), look: V(-5.8, 1.75, -0.6) } });
    await d.line('seo', '…말하지 않아도 돼. 대답은 나중에 해도 괜찮아.', { cam: 'close:seo', anim: 'yes' });
    d.bond('seo', 1);
  }
  d.hide(); d.save('opening'); s.flags.o1_done = true;
  // 연구소 둘러보기 (이동 연습)
  await labTour(d);
}

async function labTour(d) {
  const s = d.state, R = d.cast.riam;
  d.place('seo', 'seo', V(3.6, 1, -3.5)); d.cast.seo.play('typing');
  await d.line('seo', '내일이 첫 등교야. 자기 전에 연구소를 한 바퀴 둘러봐. **걷는 연습**도 할 겸.', { cam: 'ots:riam:seo', anim: 'talk' });
  await UI.caption(TOUCH.on ? '왼쪽 아래를 끌어 걷고, 가까이 가서 [조사] 버튼을 눌러요.' : 'W A S D(또는 방향키)로 걷고, 가까이 가서 E 키로 조사해요.', 3200);
  d.hide();
  const need = ['mirror', 'uniform'];
  const done = () => ['mirror', 'uniform', 'board', 'window', 'monitor'].filter(k => s.flags['lab_' + k]).length;
  const after = () => { UI.setObjective('연구소 둘러보기', `${done()} / 5 · ★ 거울과 교복은 꼭`); if (need.every(k => s.flags['lab_' + k]) && done() >= 3) d.endExplore('all'); };
  const spot = (id, label, run, main = false) => ({ id, at: id, label: (main ? '★ ' : '') + label, after, main, enabled: () => !s.flags['lab_' + id], run: async () => { await run(); s.flags['lab_' + id] = true; d.save(); d.hide(); } });
  const hs = [
    spot('mirror', '거울', async () => {
      d.place('riam', 'mirror', d.P.mirrorLook); d.cam({ pos: V(-1.6, 1.6, 1.6), look: V(-2.2, 1.45, 3.2) });
      await d.narr('(거울 속에 하람중 교복을 입게 될 소년이 서 있다. 얼굴은 사람과 똑같다. 목 뒤의 가는 빛줄기만 빼면.)');
      await d.line('seo', '웃는 연습 한번 해 볼래? 첫인상은 중요하니까.', { name: '서지안 박사', portrait: false });
      R.setFace?.({ happy: 1 }); await wait(500);
      await d.line('riam', '입꼬리 12도. 눈 아래 근육 수축. …웃음 표정을 출력했습니다.', { cam: 'close:riam' });
      await d.line('seo', '푸흡— 미안. 너무 정확해서 무섭다. 웃음은 입꼬리 각도가 아니야. **진짜로 즐거울 때 저절로 나오는 거야.**', { emph: true, name: '서지안 박사', portrait: false });
      R.setFace?.({ relaxed: 0.3 });
      await d.line('riam', '진짜로 즐겁다는 것은 어떻게 압니까?', { cam: 'close:riam' });
      await d.line('seo', '그걸 알아 오는 게 네 숙제야.', { name: '서지안 박사', portrait: false });
      R.setFace?.({});
    }, true),
    spot('uniform', '하람중 교복', async () => {
      d.place('riam', 'uniform', d.P.uniformLook); d.cam({ pos: V(-2.6, 1.6, 2.0), look: V(-3.6, 1.3, 3.7) });
      await d.narr('(옷걸이에 남색 교복과 가방이 걸려 있다. 이름표: 「2학년 3반 리암」.)');
      await d.line('riam', '2학년 3반. 전학생. …인간 학생 서른두 명 가운데 한 명이 됩니다.', { cam: 'close:riam' });
      await d.line('seo', '그리고 그중 한 명이랑 친구가 되는 거야. 딱 한 명. 그게 첫 임무.', { name: '서지안 박사', portrait: false });
    }, true),
    spot('board', '화이트보드 「마음 = ?」', async () => {
      d.place('riam', 'board', d.P.boardLook); d.cam({ pos: V(-0.6, 1.7, -1.4), look: V(-1.6, 1.7, -4.4) });
      await d.narr('(박사의 글씨로 가득하다. "친절: 시켜서? 스스로?" 그 옆에 동그라미 친 L-14.)');
      await d.line('riam', '시켜서 하는 친절과 스스로 하는 친절. 결과가 같다면, 차이가 있습니까?', { cam: 'close:riam' });
    }),
    spot('window', '큰 창 (밤의 도시)', async () => {
      d.place('riam', 'window', d.P.windowLook); d.cam({ pos: V(1.6, 1.6, -1.6), look: V(1.2, 1.8, -4.5) });
      await d.narr('(타워 지역은 대낮처럼 밝다. 그 아래, 옛 주거구역 쪽은 불빛이 듬성듬성하다.)');
      await d.line('riam', '빛의 양이 고르지 않습니다. 저쪽에도 사람이 삽니까?', { cam: 'close:riam' });
      await d.line('seo', '…응. 내일 짝꿍이 될 아이도 저쪽에 살 거야.', { name: '서지안 박사', portrait: false });
    }),
    spot('monitor', '상태 모니터', async () => {
      d.place('riam', 'monitor', d.P.monitorLook); d.cam({ pos: V(-3.8, 1.6, 0.4), look: V(-5.8, 1.75, -0.6) });
      await d.narr('(L-14 · 사회성 학습 모듈. 맨 아래 노란 글씨: 「임무: 친구 1명 사귀기 · 0%」)');
    }),
  ];
  after();
  await d.explore('연구소 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / 5` });
  UI.setExplore(false); UI.setObjective('');
  // 임무 받기
  d.place('riam', V(2.4, 0, -1.4), 'seo'); d.cast.seo.play('idle'); d.faceEach('riam', 'seo');
  await d.line('seo', '정리하자. 내일부터 너는 하람중학교 2학년 3반 학생이야.', { cam: 'ots:riam:seo', anim: 'talk' });
  await d.line('seo', '첫 임무는 **「친구 1명 사귀기」**. 나는 이어폰으로 가끔 말을 걸게. 대신 대답은 작게 해. 혼잣말하는 애로 보이면 곤란하니까.', { emph: true, anim: 'point' });
  await d.line('riam', '친구의 기준은 무엇입니까? 대화 횟수? 함께 보낸 시간?', { cam: 'close:riam' });
  await d.line('seo', '음… 그건 친구가 생기면 알게 될걸.', { cam: 'close:seo', anim: 'think' });
  d.hide(); await UI.fade(true, 900);
  await UI.caption('충전 캡슐의 푸른 빛이 꺼질 때까지, 리암은 거울 속 웃음을 떠올렸다.', 3000);
  d.save('ch1-start');
}

/* ================= 1장 「순환하는 도시」 — 첫 등교 ================= */
function schoolCast(extra = {}) {
  return {
    riam: { at: 'gate', face: Math.PI, motions: LIAM },
    olivia: { name: '카메라를 든 아이', at: 'oliviaSeat', face: -Math.PI / 2, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave', 'sit', 'no', 'yes'] },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: 'teacher', face: Math.PI / 2, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(-4.4, 0, -6.0), face: Math.PI, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-4.4, 0, -8.0), face: 0, motions: NPC },
    seoa: { model: 'npc6', name: '서아', at: 'clubC', face: 0, motions: NPC },
    sciT: { model: 'npc1', name: '과학 선생님', at: 'parachute', face: 0, motions: NPC },
    staff: { model: 'npc5', name: '행정실 직원', at: 'parcel', face: Math.PI, motions: NPC },
    librarian: { robot: 'bitty', name: '사서 로봇', tint: 0.62, at: 'librarian', face: Math.PI },
    ...extra,
  };
}

async function ch1Start(d) {
  const s = d.state;
  if (s.scene !== 'ch1-start') s.chapterStart = { ...s.bonds };
  d.save('ch1-start');
  const map = await d.setMap(() => buildSchool({ mode: 'day' }), schoolCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  for (const k of ['hayun', 'dogyeom', 'seoa', 'sciT', 'staff']) d.show(k, false);
  await UI.fade(true, 0); await UI.titleCard('순환하는 도시', '1장'); await UI.fade(false, 900);
  if (!s.flags.ch1_arrived) {
    d.cam({ pos: V(5, 2.4, 22.5), look: V(0, 2.2, 3) });
    await UI.caption('9월 1일, 2학기 첫날. 하람중학교.', 2600);
    await d.line(null, '…심장 박동 수— 아, 너는 심장이 없지. 긴장 수치 72 %. 괜찮아, 다들 첫날은 그래.', { name: SEO_R });
    await d.line('riam', '(작게) 긴장 수치는 정상 범위입니다.', { cam: 'close:riam' });
    d.hide();
    UI.setObjective('2학년 3반 교실 찾아가기', '복도 왼쪽');
    await d.explore('교실 찾아가기', [{ id: 'classdoor', at: 'classDoor', label: '2학년 3반 교실', main: true, radius: 1.8, after: () => d.endExplore('all'), run: async () => {} }], {});
    UI.setExplore(false); UI.setObjective('');
    s.flags.ch1_arrived = true; d.save();
  }
  // 전학 인사
  d.place('riam', V(-13.2, 0, -5.4), V(-3, 1, -7)); d.place('teacher', V(-14.3, 0, -6.2), V(-3, 1, -7));
  d.cam({ pos: V(-5.0, 2.2, -7.0), look: V(-13.6, 1.4, -6.0) });
  await d.line('teacher', '자, 주목! 오늘부터 우리 반이 될 친구예요. 인사해 볼까요?', { anim: 'talk' });
  d.cam('close:riam');
  const g = await d.choice('1-hello', '서른한 명의 눈이 리암을 본다. 첫인사는…', [
    { label: '"안녕. 나는 리암이야. 잘 부탁해." (연습한 웃음)', flag: 'hello_smile' },
    { label: '"리암입니다. 취미는… 관찰입니다."', flag: 'hello_odd' },
  ]);
  if (g.index === 0) { await d.line('riam', '안녕. 나는 리암이야. 잘 부탁해.', { cam: 'close:riam', anim: 'wave' }); await d.narr('(몇몇이 손을 흔들어 준다. 입꼬리 12도는 생각보다 효과가 있었다.)'); d.bond('classmates', 3); }
  else { await d.line('riam', '리암입니다. 취미는… 관찰입니다.', { cam: 'close:riam' }); await d.narr('(교실 뒤에서 누군가 킥킥 웃는다. "관찰? 뭐야, 탐정이야?")'); d.bond('classmates', 1); }
  await d.line('teacher', '리암 자리는… 창가 쪽, 올리비아 옆이 비었네요.', { anim: 'point', cam: { pos: V(-8.2, 1.7, -4.2), look: V(-9.8, 0.9, -7.6) } });
  // 자리로
  d.place('riam', 'liamSeat', V(-16, 1, -7)); R.play('sit');
  d.cam({ pos: V(-7.6, 1.5, -5.6), look: V(-9.3, 1.0, -7.4) });
  await d.narr('(옆자리 아이는 카메라를 만지작거리며 창밖만 본다. 리암 쪽으로는 고개를 돌리지 않는다.)');
  await d.line(null, '옆자리 아이 이름은 올리비아. …자료가 거의 없네. 사진 동아리 신청서가 하나 있고.', { name: SEO_R });
  await d.line('teacher', '이번 학기 과제는 **「우리 동네 지속가능 지도」**예요. 짝꿍끼리 한 조! 먼저 지도 읽는 법부터 볼까요?', { emph: true, anim: 'talk', cam: { pos: V(-12.0, 1.8, -9.4), look: V(-15.8, 1.55, -11.0) } });
  map.drawSmart?.('디지털 영상 지도 · 하람동');
  await d.quiz('q9', '담임 윤 선생님', { pre: '선생님이 화면에 하람동의 디지털 영상 지도를 띄웠어요.' });
  await d.line('teacher', '맞아요. 그러니까 지도는 늘 새로 확인해야 해요. 자, 짝꿍이랑 인사부터!', { anim: 'yes' });
  d.cam({ pos: V(-7.8, 1.45, -6.8), look: V(-9.4, 1.0, -7.6) });
  d.cast.olivia.play('sit'); d.face('olivia', 'riam'); d.look('olivia', 'riam');
  await d.line('olivia', '…알아서 할게. 너는 지도 앱이나 켜 봐.', { cam: 'close:olivia', anim: 'look' });
  await d.line('riam', '(작게) 박사님. 짝꿍이 대화를 끝냈습니다.', { cam: 'close:riam' });
  await d.line(null, '끝난 거 아니야. 시작도 안 한 거지. 쉬는 시간에 학교를 둘러봐. 사람들이 모이는 곳에 이야기가 있어.', { name: SEO_R });
  d.hide(); R.play('idle');
  d.save('ch1-school');
}

/* ---------- 쉬는 시간·점심: 학교 둘러보기 (문항 14 + 주요 퀘스트) ---------- */
async function ch1School(d) {
  const s = d.state;
  if (!d.cast.librarian) await d.setMap(() => buildSchool({ mode: 'day' }), schoolCast());
  const map = d.E.map, E = d.E, R = d.cast.riam; E.player = R;
  R.play('idle'); d.place('riam', V(-6.0, 0, -3.0), V(0, 0, 0));
  d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); d.cast.olivia.play('sit');
  d.place('teacher', 'teacher', V(-3, 1, -7));
  for (const [k, at, f] of [['hayun', V(-4.4, 0, -6.0), V(-4.4, 0, -8.0)], ['dogyeom', V(-4.4, 0, -8.0), V(-4.4, 0, -6.0)], ['seoa', 'clubC', 'clubLook'], ['sciT', 'parachute', 'paraLook'], ['staff', 'parcel', V(-6.5, 0, 5.6)]]) { d.show(k, true); d.place(k, at, f); }
  await UI.fade(false, 500);
  if (!s.flags.ch1_break) { await UI.caption('쉬는 시간과 점심시간. 학교를 둘러보자.', 2200); s.flags.ch1_break = true; }
  const QS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q10', 'q11', 'q12', 'q13', 'q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const mainDone = () => !!s.mg.bookclub;
  const objective = () => UI.setObjective('임무: 친구 1명 사귀기', `학교 둘러보기 ${done()} / ${QS.length}${mainDone() ? '' : ' · ★ 도서관 독서 토의'}`);
  const meet = (who, pos, cam) => { d.place('riam', pos, who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(cam || `ots:riam:${who}`); };
  const look = (pos, tgt, cam) => { d.place('riam', pos, tgt); d.cam(cam); };
  let busy = false;
  const after = async () => {
    objective();
    if (s.path['1A'] === undefined && done() >= 4 && !busy) { busy = true; UI.setExplore(false); await whereFrom(d); UI.setExplore(true); d.E.follow(); busy = false; }
    if (done() >= QS.length && mainDone()) d.endExplore('all');
  };
  const spot = (id, at, label, qs, run, o = {}) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); }, ...o });
  const hs = [
    // 교실
    spot('debate', V(-4.9, 0, -7.0), '말다툼하는 하윤과 도겸', ['q2'], async () => {
      d.place('riam', V(-5.2, 0, -7.0), V(-4.4, 0, -7)); d.face('hayun', 'dogyeom'); d.face('dogyeom', 'hayun');
      await d.line('hayun', '청소 로봇 들이면 우리 청소 당번 없어지잖아. 완전 좋지!', { anim: 'talk', cam: 'ots:dogyeom:hayun' });
      await d.line('dogyeom', '그럼 청소하시는 아주머니들은? 우리 이모도 그 일 하거든.', { anim: 'no', cam: 'ots:hayun:dogyeom' });
      d.face('hayun', 'riam'); d.face('dogyeom', 'riam');
      await d.line('hayun', '전학생! 너는 어떻게 생각해?', { anim: 'point', cam: 'two:hayun:dogyeom' });
      await d.quiz('q2', '하윤과 도겸', { ask: '학교에 청소 로봇을 들이는 문제로 의견이 갈렸어요. 서로의 의견을 비교하고 조정하는 말로 알맞은 것은?' });
      await d.line('dogyeom', '…그러네. 둘 다 결국 사람 걱정이긴 해. 너 말 잘한다?', { anim: 'yes', cam: 'close:dogyeom' });
      d.bond('classmates', 2);
    }),
    spot('teacherDesk', 'teacher', '교탁 앞 윤 선생님', ['q5', 'q6'], async () => {
      meet('teacher', V(-13.4, 0, -5.4));
      await d.line('teacher', '리암, 마침 잘 왔다. 미술 시간에 쓸 상자랑 연필꽂이 좀 정리해 줄래?', { anim: 'talk' });
      await d.quiz('q5', '담임 윤 선생님', { swap: [['부품', '연필꽂이']] });
      await d.line('teacher', '와, 계산이 빠르네. 그럼 이것도.', { anim: 'yes' });
      await d.quiz('q6', '담임 윤 선생님', { swap: [['펼쳐진 상자를', '미술 시간에 쓸 펼쳐진 상자를']] });
      await d.line('teacher', '고마워. 전학 첫날부터 큰 도움이 됐어.', { anim: 'yes', cam: 'close:teacher' });
    }),
    spot('oliviaPhoto', V(-8.6, 0, -6.6), '올리비아의 지도 과제 사진', ['q11'], async () => {
      d.place('riam', V(-8.6, 0, -6.6), 'olivia'); d.face('olivia', 'riam'); d.cam({ pos: V(-7.6, 1.5, -5.8), look: V(-9.3, 1.0, -7.4) });
      await d.narr('(올리비아의 책상 위에 사진엽서가 놓여 있다. 피라미드와 큰 강 사진, "언젠가 같이 가자"라는 손글씨.)');
      await d.line('olivia', '…만지지 마. 지도 과제에 붙일 거야.', { anim: 'no', cam: 'close:olivia' });
      await d.quiz('q11', '올리비아의 사진엽서', { ask: '사진엽서 속 나라, "남북으로 아주 긴 나라" 칠레를 세계 지도에서 찾아 눌러 보세요.' });
      await d.line('olivia', '…맞아. 이집트. 엄마가 가 보고 싶어 했던 데야.', { cam: 'close:olivia', anim: 'look' });
      await d.narr('(올리비아는 그 말을 하고 나서야 자기가 말을 했다는 걸 깨달은 듯 입을 다물었다.)');
      d.bond('olivia', 3);
    }),
    // 복도
    spot('tv', 'tvSpot', '복도 텔레비전 (아침 방송)', ['q10'], async () => {
      look(V(-14.4, 0, 0.2), d.P.tvLook, { pos: V(-13.0, 1.8, 0.8), look: V(-15.7, 2.3, 0) });
      await d.line(null, '하람 아침 방송입니다. 오늘의 세계 소식! 남반구의 한 나라에서는 지금 봄을 맞는 축제가 한창인데요—', { name: '아침 방송' });
      await d.quiz('q10', '하람 아침 방송');
    }),
    spot('worldmap', 'worldMap', '복도의 세계 지도', ['q12'], async () => {
      look(V(0, 0, -0.4), d.P.worldMapLook, { pos: V(0.8, 1.7, 0.8), look: V(0, 1.75, -1.33) });
      await d.narr('(복도 게시판의 큰 세계 지도. 대륙과 바다마다 물음표 스티커가 붙어 있다.)');
      await d.quiz('q12', '복도의 세계 지도');
    }),
    spot('sci', 'sciPoster', '과학 탐구 대회 포스터', ['q13'], async () => {
      look(V(14.6, 0, 0.2), d.P.sciLook, { pos: V(13.4, 1.6, 0.8), look: V(15.8, 1.6, 0) });
      await d.narr('(「과학 탐구 대회 — 좋은 탐구 문제를 찾아라!」 포스터에 탐구 문제 예시 카드들이 붙어 있다.)');
      await d.quiz('q13', '과학 탐구 대회 포스터');
    }),
    // 도서관
    spot('librarian', 'libDesk', '사서 로봇', ['q1'], async () => {
      meet('librarian', V(13.6, 0, -3.3));
      await d.line('librarian', '삐빅. 독서 토의 동아리 신청은 여기서. 이번 주에는 같은 주제로 책 세 권을 골랐어.', { name: '사서 로봇' });
      await d.quiz('q1', '사서 로봇');
      await d.line('librarian', '좋아. 책끼리 견주어 읽으면 토의도 깊어지지. 삐릭.', { name: '사서 로봇' });
    }),
    spot('bio', 'biography', '열람실의 전기문', ['q3', 'q4'], async () => {
      look(V(10.4, 0, -7.6), V(10.4, 0.8, -8.6), { pos: V(9.2, 1.6, -6.8), look: V(10.4, 0.8, -8.6) });
      await d.narr('(누군가 펼쳐 둔 위인 전기문. 리암은 0.4초 만에 한 권을 다 읽었지만, 한 대목에서 멈췄다.)');
      await d.quiz('q3', '열람실의 전기문');
      await d.line(null, '독서 감상문 숙제 있지? 그 인물의 가치를 네 삶과 이어서 한 문장 써 봐.', { name: SEO_R });
      await d.quiz('q4', '독서 감상문 숙제');
      const ans = s.answers.q4 || '';
      if (ans) await d.line('riam', ans, { cam: 'close:riam' });
      await d.line(null, '…"나도"라고 썼네. 좋다, 리암.', { name: SEO_R });
      d.bond('seo', 2);
    }),
    { id: 'club', at: 'clubCorner', label: '★ 독서 토의 코너 (주요 퀘스트)', main: true, radius: 1.8, after, enabled: () => !mainDone(), run: async () => { await bookClub(d); d.hide(); } },
    // 운동장
    spot('para', 'parachute', '과학 동아리 낙하산 실험', ['q14'], async () => {
      meet('sciT', V(7.5, 0, 8.6));
      await d.line('sciT', '전학생? 마침 잘 왔다. 낙하산 크기에 따라 떨어지는 시간이 다른지 실험 중이야.', { anim: 'talk' });
      await d.quiz('q14', '과학 선생님', { swap: [['크기가 다른 낙하산 두 개가', '과학 동아리가 크기가 다른 낙하산 두 개가']] });
      await d.line('sciT', '정확해. 무엇을 잴지 정해야 결과를 비교할 수 있거든.', { anim: 'yes' });
    }),
    spot('parcel', 'parcel', '택배 상자 정리하는 행정실 직원', ['q7', 'q8'], async () => {
      meet('staff', V(-6.5, 0, 6.8));
      await d.line('staff', '아, 학생. 과학실로 보낼 상자를 포장해야 하는데 포장지가 모자랄까 봐.', { anim: 'think' });
      await d.quiz('q7', '행정실 직원');
      await d.line('staff', '딱 맞네! 그럼 하나만 더. 급식실 우유 창고 재고표 단위가 엉망이라…', { anim: 'talk' });
      await d.quiz('q8', '행정실 직원', { swap: [['재고표의 단위를 맞춰야 해요.', '급식실 창고 재고표의 단위를 맞춰야 해요.']] });
      await d.line('staff', '고마워. 요즘 학생들은 계산기보다 빠르구나.', { anim: 'yes', cam: 'close:staff' });
      await d.line('riam', '(작게) …계산기보다 빠른 것은 정상입니까?', { cam: 'close:riam' });
      await d.line(null, '보통은 아니지. 조금 느리게 대답하는 연습도 하자.', { name: SEO_R });
    }),
  ];
  objective();
  if (done() < QS.length || !mainDone()) await d.explore('학교 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  if (s.path['1A'] === undefined) await whereFrom(d);
  d.hide(); await UI.fade(true, 900);
  d.save('ch1-yard');
}

// 주요 퀘스트: 도서관 독서 토의
async function bookClub(d) {
  const s = d.state;
  for (const [k, at] of [['hayun', 'clubA'], ['dogyeom', 'clubB'], ['seoa', 'clubC']]) { d.show(k, true); d.place(k, at, 'clubLook'); }
  d.place('riam', 'clubCorner', 'clubLook');
  d.cam({ pos: V(11.6, 1.7, -5.6), look: V(13.4, 0.9, -8.2) });
  await d.line(null, '저기. 독서 토의 코너야. 같은 책을 읽은 사람끼리는 금방 친해지거든.', { name: SEO_R });
  await d.line('seoa', '어? 전학생이다. 너도 독서 토의 하러 왔어?', { anim: 'wave', cam: 'close:seoa' });
  d.hide();
  const r = await withMusic('bookclub', () => playBookclub());
  s.mg.bookclub = { stars: Math.max(s.mg.bookclub?.stars || 0, r.stars), mistakes: r.mistakes, mood: r.mood, slips: r.slips };
  s.flags.bookclub_books = (r.books || []).join(', ');
  if (r.slips) s.flags.bookclub_slip = true;
  d.save();
  d.face('hayun', 'riam'); d.face('seoa', 'riam'); d.face('dogyeom', 'riam');
  await d.line('hayun', r.mood >= 70 ? '야, 너 토의 진짜 잘한다. 다음 주에도 올 거지?' : '처음이라 그런가, 말투가 좀 특이하긴 한데… 재밌었어!', { anim: 'talk', cam: 'two:hayun:seoa' });
  if (r.slips) await d.line('dogyeom', '근데 아까 "충전" 어쩌고 한 거 뭐야? …농담이지?', { anim: 'think', cam: 'close:dogyeom' });
  await d.line('riam', r.slips ? '…농담이야. 하하.' : '응. 다음 주에도 올게.', { cam: 'close:riam' });
  await d.line(null, r.slips ? '"하하"는 소리 내서 읽는 게 아니야, 리암…' : '봐, 벌써 세 명이랑 이야기했잖아.', { name: SEO_R });
  d.bond('classmates', r.mood >= 70 ? 6 : 3);
  for (const [k, at, f] of [['hayun', V(-4.4, 0, -6.0), V(-4.4, 0, -8.0)], ['dogyeom', V(-4.4, 0, -8.0), V(-4.4, 0, -6.0)]]) d.place(k, at, f);
}

// ▶1A "어디서 전학 왔어?"
async function whereFrom(d) {
  const s = d.state, R = d.cast.riam;
  d.show('hayun', true); d.show('dogyeom', true);
  const p = R.root.position.clone();
  d.place('hayun', V(p.x + 1.1, 0, p.z + 0.4), 'riam'); d.place('dogyeom', V(p.x + 1.0, 0, p.z - 0.6), 'riam'); d.face('riam', 'hayun');
  d.cam('two:hayun:dogyeom');
  await d.line('hayun', '리암! 근데 너 어디서 전학 왔어? 집은 어디야?', { anim: 'talk' });
  await d.line('dogyeom', '부모님은 뭐 하셔? 말투가 좀 외국 사람 같기도 하고.', { anim: 'think' });
  await d.line(null, '…원칙 ③ 예외. 네가 정해.', { name: SEO_R });
  d.face('riam', 'hayun', true); d.cam('xclose:riam'); // 바로 돌려세운 뒤 얼굴 클로즈업 (천천히 돌면 뒤통수가 찍힘)
  const c = await d.choice('1A', '리암은 어떻게 대답할까?', [
    { label: '거짓말한다 — "외국에서 살다 왔어. 부모님은 연구원이셔."', flag: 'r1_lie' },
    { label: '둘러댄다 — "음… 그건 비밀이야. 대신 너희는 어디 살아?"', flag: 'r1_deflect' },
    { label: '사실에 가깝게 — "연구소에서 살아. 서 박사님이랑."', flag: 'r1_near_truth' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '외국에서 살다 왔어. 부모님은 연구원이셔.', { cam: 'close:riam' });
    await d.line('hayun', '와, 그래서 말투가 그렇구나! 나중에 외국 얘기 해 줘.', { anim: 'yes', cam: 'close:hayun' });
    await d.narr('(대화는 매끄럽게 넘어갔다. 그런데 리암의 기록에 짧은 오류음이 남았다. "첫 번째 거짓말.")', { emph: true });
    d.bond('classmates', 3);
  } else if (c.index === 1) {
    await d.line('riam', '음… 그건 비밀이야. 대신 너희는 어디 살아?', { cam: 'close:riam' });
    await d.line('dogyeom', '비밀이래! 뭐야, 신비주의야? …난 옛 주거구역. 하윤이는 타워 쪽이고.', { anim: 'talk', cam: 'close:dogyeom' });
    await d.line('hayun', '우리 동네 지도 과제 할 때 놀러 와!', { anim: 'wave', cam: 'close:hayun' });
    d.bond('classmates', 5);
  } else {
    await d.line('riam', '연구소에서 살아. 서 박사님이랑.', { cam: 'close:riam' });
    await d.line('dogyeom', '연구소에서 산다고? 하하, 무슨 로봇이야?', { anim: 'talk', cam: 'close:dogyeom' });
    await d.narr('(웃음이 터졌다. 모두 농담인 줄 알았다. 리암만 빼고.)', { emph: true });
    await d.line(null, '…심장이 멈출 뻔했다, 내가.', { name: SEO_R });
    d.bond('classmates', 2); d.bond('seo', -2);
  }
  d.hide(); d.save();
}

/* ================= 방과 후 운동장의 올리비아 ================= */
async function ch1Yard(d) {
  const s = d.state; d.save('ch1-yard');
  await d.setMap(() => buildSchool({ mode: 'dusk' }), {
    riam: { at: 'entrance', face: 0, motions: [...LIAM, 'run', 'sad'] },
    olivia: { name: s.flags.met_olivia_r ? '올리비아' : '카메라를 든 아이', at: 'olivia', face: Math.PI / 2, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave', 'no', 'yes'] },
    dogyeom: { model: 'npc2', name: '도겸', at: V(6.4, 0, 13.1), face: 0, motions: ['idle', 'talk', 'point', 'wave', 'yes'] },
    hayun: { model: 'npc3', name: '하윤', at: V(1.8, 0, 15), face: Math.PI / 2, motions: ['idle', 'talk', 'point', 'wave', 'yes'] },
    jiho: { model: 'npc1', name: '반 친구 지호', at: V(11.2, 0, 15), face: -Math.PI / 2, motions: ['idle', 'talk', 'point', 'wave', 'yes'] },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  // 6교시 체육: 피구 (액션 미니게임)
  if (!s.mg.dodgeball || (s.mg.dodgeball.stars || 0) < 2) {
    playMusic('walk_r2', { fade: 800 });
    d.place('riam', V(6.4, 0, 15), 'dogyeom'); d.face('dogyeom', 'riam', true);
    d.cam({ pos: V(9.6, 2.2, 19.4), look: V(6.4, 1.0, 13.6) });
    await UI.fade(false, 900);
    await UI.caption('6교시 체육 시간. 오늘은 피구다.', 2000);
    await d.line('dogyeom', '리암! 피구 해 봤어? 공 오면 피하거나, 자신 있으면 받으면 돼!', { anim: 'wave' });
    await d.line('riam', '공의 궤적은 계산할 수 있어. …받는 건, 해 본 적 없어.', { cam: 'close:riam' });
    await d.line('hayun', '전학생이 맨 안쪽이야. 다 같이 노린다~', { anim: 'point', cam: 'close:hayun' });
    d.hide();
    const r = await playDodgeball(d, { center: V(6.4, 0, 15), throwers: ['dogyeom', 'hayun', 'jiho'] });
    s.mg.dodgeball = { stars: Math.max(s.mg.dodgeball?.stars || 0, r.stars), catches: r.catches }; d.save();
    d.place('riam', V(6.4, 0, 15), 'dogyeom'); d.place('dogyeom', V(6.4, 0, 13.1), 'riam'); d.faceEach('dogyeom', 'riam'); d.cam('two:riam:dogyeom');
    await d.line('dogyeom', r.catches >= 2 ? '와, 공을 받았어?! 너 피구 처음 맞아?' : (r.hearts > 0 ? '끝까지 살아남았네! 다음엔 받는 것도 해 보자.' : '아깝다, 마지막에 맞았네! 그래도 진짜 오래 버텼어.'), { anim: 'yes' });
    await d.line('riam', '…재미있었어. 이게 "재미있다"인 것 같아.', { cam: 'close:riam' });
    d.bond('classmates', 3);
    d.hide(); await UI.fade(true, 800);
  }
  ['dogyeom', 'hayun', 'jiho'].forEach(id => d.show(id, false));
  d.place('riam', 'entrance', V(0, 0, 10));
  playMusic('dusk_r', { fade: 1200 });
  d.cam({ pos: V(-4, 2.2, 16), look: V(-12, 1.2, 10) });
  await UI.fade(false, 1000);
  await UI.caption('방과 후. 노을이 운동장을 물들였다.', 2400);
  await d.narr('(운동장 구석, 올리비아가 혼자 카메라를 들고 있다. 타워 쪽 불빛과 옛 주거구역 쪽 하늘을 번갈아 찍는다.)');
  d.hide();
  UI.setObjective('올리비아에게 다가가기', '');
  await d.explore('운동장', [{ id: 'liv', at: V(-12.0, 0, 10.6), label: '혼자 사진을 찍는 올리비아', main: true, radius: 2.0, after: () => d.endExplore('all'), run: async () => {} }], {});
  UI.setExplore(false); UI.setObjective('');
  d.place('riam', V(-11.4, 0, 10.2), 'olivia'); d.face('olivia', V(-20, 2, 14));
  d.cam({ pos: V(-9.6, 1.6, 9.0), look: V(-13.0, 1.3, 11.0) });
  const c = await d.choice('1B', '올리비아는 리암을 못 본 척한다. 리암은…', [
    { label: '먼저 말을 건다 — "뭘 찍고 있어?"', flag: 'r1_talk_first' },
    { label: '방해하지 않고 사진 찍는 모습을 지켜본다', flag: 'r1_watch' },
    { label: '(작게) "박사님, 어떻게 말을 걸어야 합니까?"', flag: 'r1_ask_seo' },
  ]);
  if (c.index === 2) {
    await d.line(null, '음… 정답은 없어. 그 사람이 지금 보고 있는 걸 같이 봐. 그게 시작이야.', { name: SEO_R });
    d.bond('seo', 3);
  }
  if (c.index === 1) {
    await d.narr('(리암은 말없이 올리비아가 보는 쪽을 같이 보았다. 셔터 소리가 세 번. 네 번.)');
    await d.line('olivia', '…왜 계속 서 있어? 할 말 있어?', { cam: 'close:olivia', anim: 'look' });
  }
  d.face('olivia', 'riam'); d.look('olivia', 'riam');
  await d.line('riam', c.index === 0 ? '뭘 찍고 있어?' : '같은 걸 보고 싶었어. 뭘 찍는 거야?', { cam: 'ots:olivia:riam' });
  await d.line('olivia', '…저쪽 봐. 타워 쪽은 대낮같이 밝은데, 우리 동네 쪽은 벌써 깜깜하잖아.', { cam: 'ots:riam:olivia', anim: 'point' });
  await d.line('olivia', '지속가능 지도라며. 이것도 지도에 넣어야 해. **누구 동네만 불이 켜지는지.**', { emph: true, anim: 'talk' });
  await d.line('riam', '어젯밤에 연구소 창문으로 같은 걸 봤어. 빛의 양이 고르지 않았어.', { cam: 'close:riam' });
  await d.line('olivia', '…너 좀 이상하다. "빛의 양"이 뭐야.', { cam: 'close:olivia', anim: 'look' });
  await d.narr('(그런데 올리비아는 처음으로 조금 웃었다.)', { emph: true });
  await d.line('olivia', '올리비아. 이름 알지? …토요일에 우리 동네 사진 찍으러 갈 건데. 지도 과제니까, 너도 와.', { anim: 'talk', cam: 'close:olivia' });
  s.flags.met_olivia_r = true; d.cast.olivia.displayName = '올리비아';
  d.bond('olivia', c.index === 0 ? 8 : c.index === 1 ? 6 : 5);
  await d.line(null, '…방금 약속 잡은 거야? 리암, 그거 굉장한 거야.', { name: SEO_R });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch1-evening');
}

/* ================= 밤의 연구소: 첫날 보고 ================= */
async function ch1Evening(d) {
  const s = d.state; d.save('ch1-evening');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    riam: { at: 'center', face: 0, motions: LIAM },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  d.place('riam', V(2.4, 0, -1.2), 'seo'); d.faceEach('riam', 'seo');
  d.cam('ots:riam:seo');
  await UI.fade(false, 900);
  await d.line('seo', '어서 와. 첫날 어땠어? 처음부터 다 말해 줘.', { anim: 'talk' });
  const lied = !!s.flags.r1_lie;
  const c = await d.choice('1C', '리암의 첫날 보고는…', [
    { label: lied ? '사실대로 — "오늘 거짓말을 했습니다. 그리고… 약속도 했습니다."' : '사실대로 — 있었던 일을 모두 이야기한다', flag: 'r1_report_all' },
    { label: '"임무 순조롭습니다." 짧게 끝낸다', flag: 'r1_report_short' },
    { label: '질문한다 — "친구는 언제 친구가 됩니까?"', flag: 'r1_report_ask' },
  ]);
  if (c.index === 0) {
    if (lied) { await d.line('riam', '외국에서 살다 왔다고 했습니다. 대화는 매끄러웠습니다. 그런데 기록에 오류음이 남았습니다.', { cam: 'close:riam' }); await d.line('seo', '…그 오류음, 지우지 마. 그게 네가 거짓말이 싫다는 증거니까.', { emph: true, cam: 'close:seo', anim: 'think' }); }
    else await d.line('riam', '독서 토의를 했습니다. 친구들이 웃었습니다. 저도… 따라 웃었습니다. 각도를 계산하지 않았습니다.', { cam: 'close:riam' });
    await d.line('riam', '그리고 올리비아와 토요일에 사진을 찍으러 가기로 했습니다.', { cam: 'close:riam' });
    await d.line('seo', '정말? 와— 리암, 그거 진짜 대단한 거야.', { anim: 'yes', cam: 'close:seo' });
    d.bond('seo', 5);
  } else if (c.index === 1) {
    await d.line('riam', '임무 순조롭습니다.', { cam: 'close:riam' });
    await d.line('seo', '…그래? 그럼 됐어. 말하고 싶어지면 언제든.', { anim: 'sad', cam: 'close:seo' });
    await d.narr('(박사는 웃었지만, 리암은 그 웃음이 거울 앞에서 본 웃음과 다르다는 것을 알아차렸다.)');
    d.bond('seo', -2);
  } else {
    await d.line('riam', '친구는 언제 친구가 됩니까? 대화 횟수입니까, 약속입니까?', { cam: 'close:riam' });
    await d.line('seo', '음… 내 생각엔, **그 사람이 없을 때 그 사람이 생각나면**. 그때부터일걸.', { emph: true, cam: 'close:seo', anim: 'think' });
    await d.line('riam', '…지금 올리비아의 사진이 생각났습니다. 이것도 해당됩니까?', { cam: 'close:riam' });
    await d.line('seo', '하하. 그건 네가 정해.', { anim: 'yes', cam: 'close:seo' });
    d.bond('seo', 3); d.bond('olivia', 2);
  }
  d.hide();
  d.place('riam', V(-3.75, 0, -2.25), V(0, 1, 0)); d.cam({ pos: V(-2.2, 1.5, -1.2), look: V(-3.8, 1.45, -2.3) });
  const pct = Math.min(90, Math.round((s.bonds.olivia + s.bonds.classmates) / 2));
  await d.narr(`(상태 모니터: 「임무: 친구 1명 사귀기 · ${pct}%」)`);
  await UI.fade(true, 1200);
  await UI.caption('그날 밤, 리암의 기록에 처음 보는 낱말이 남았다. 「토요일」.', 3200, { emph: true });
  d.save('ch1-summary');
}

/* ================= 결산 ================= */
async function ch1Summary(d) {
  const s = d.state; d.save('ch1-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 1장 · 순환하는 도시',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 도서관 독서 토의', value: stars(s.mg.bookclub?.stars) },
      { label: '액션 · 체육 시간 피구', value: stars(s.mg.dodgeball?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 4), path: s.path, next: '2장 · 꺼지는 불빛',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch2-start');
}

/* ================= 2장 「꺼지는 불빛」 =================
   토요일, 폭염 속 옛 주거구역 사진 답사(문항 10, 14시 순환 정전) → 정전된 밤 토니 수리점의 저녁(문항 2 + 주요 퀘스트 「저녁 식탁의 관용어」)
   → 토니의 "눈엣가시" ▶2A → 옥상에서 본 타워 불빛(문항 2) → 밤의 연구소 보고 ▶2B → 결산 */
const OLIVIA_M = ['idle', 'talk', 'look', 'sad', 'walk', 'run', 'think', 'wave', 'sit', 'no', 'yes', 'point'];
const TONY_M = ['idle', 'talk', 'talk2', 'think', 'no', 'yes', 'kneel', 'look', 'argue', 'sit'];

// 올리비아가 리암 옆을 따라 걷기
function followLiam(d, who = 'olivia', dist = 1.6) {
  const E = d.E, F = d.cast[who];
  const hook = dt => {
    if (!E.player || !F?.root.visible || F.frozen) return;
    const p = E.player.root.position, q = F.root.position; const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
    if (E.mode !== 'follow') { if (F._fw) { F._fw = false; F.play('idle'); } return; } // 대화 중에는 멈춤
    if (L > dist) { const sp = Math.min(L - dist, dt * (L > 4 ? 4.4 : 2.5)); q.x += dx / L * sp; q.z += dz / L * sp; F.faceTowards(p); F.play(L > 4 ? 'run' : 'walk'); F._fw = true; }
    else F.play('idle');
  };
  E.hooks.add(hook); return () => E.hooks.delete(hook);
}

async function ch2Start(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch2-start') s.chapterStart = { ...s.bonds };
  d.save('ch2-start');
  await d.setMap(buildOldTown, oldTownCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('walk_r2', { fade: 1200 }); playAmbience('cicada');
  d.cast.fanner.play('sit');
  await UI.fade(true, 0); await UI.titleCard('꺼지는 불빛', '2장'); await UI.fade(false, 900);
  d.place('riam', V(-25.6, 0, 1.6), V(-27, 0, 3)); d.place('olivia', V(-27.2, 0, 3.0), 'riam'); d.faceEach('riam', 'olivia');
  d.cam({ pos: V(-21.6, 2.0, -1.2), look: V(-27, 1.3, 2.6) });
  await UI.caption('토요일 오전 11시. 폭염 경보 7일째. 옛 주거구역.', 2600);
  await d.line('olivia', '…진짜 왔네. 안 올 줄 알았어.', { anim: 'look', cam: 'ots:riam:olivia' });
  await d.line('riam', '약속했으니까.', { cam: 'ots:olivia:riam' });
  await d.line(null, '외부 온도 37도야. 너는 땀이 안 나니까 **가끔 이마를 닦는 시늉을 해.** 안 더워 보이면 이상하잖아.', { name: SEO_R, emph: true });
  await d.narr('(리암은 손등으로 이마를 쓱 닦았다. 아무것도 묻어 나오지 않았다.)');
  await d.line('olivia', '오늘은 동네 사람들 사진이랑 이야기를 모을 거야. 지도에 붙이게. 누가 어디서 얼마나 더운지, 불은 언제 꺼지는지.', { anim: 'talk', cam: 'close:olivia' });
  await d.line('olivia', '너는 사람들한테 말 걸어. 나는 찍을게. …나 원래 낯선 사람한테 말 잘 못 걸거든.', { anim: 'look' });
  await d.line('riam', '나는 낯선 사람한테 말을 잘 걸어. 어제까지 모든 사람이 낯선 사람이었거든.', { cam: 'close:riam' });
  await d.line('olivia', '…그게 무슨 말이야. 됐어, 가자.', { anim: 'no', cam: 'close:olivia' });
  d.hide(); d.save('ch2-town');
}

function oldTownCast() {
  const npcM = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'sit'];
  return {
    riam: { at: 'spawn', face: Math.PI / 2, motions: [...LIAM, 'run'] },
    olivia: { name: '올리비아', at: V(-27.2, 0, 3.0), face: 0, motions: OLIVIA_M },
    tony: { name: '수리점 아저씨', at: 'tony', face: 0, motions: TONY_M },
    dogyeom: { model: 'npc2', name: '도겸', at: 'student', face: Math.PI, motions: npcM },
    manager: { model: 'npc6', name: '관리인', at: 'manager', face: 0, motions: npcM },
    fanner: { model: 'npc5', name: '부채질하는 이웃', at: 'fanner', face: 0, motions: npcM },
    immigrant: { model: 'npc4', name: '이주민', at: 'immigrant', face: Math.PI, motions: npcM },
    volunteer: { model: 'npc1', name: '자원봉사자', at: 'volunteer', face: Math.PI / 2, motions: npcM },
    caster: { robot: 'bitty', name: '기상 캐스터 로봇', tint: 0.58, at: 'caster', face: 0 },
    courier: { robot: 'bitty', name: '배달 로봇', tint: 0.08, at: 'courier', face: -Math.PI / 2 },
    repair: { robot: 'bitty', name: '정전 복구 로봇', tint: 0.12, at: 'repair', face: 0 },
  };
}

/* ---------- 사진 답사 (문항 10) — 다섯 곳을 돌면 14시 순환 정전 ---------- */
async function ch2Town(d) {
  const s = d.state;
  if (!d.cast.caster) { await d.setMap(buildOldTown, oldTownCast()); playAmbience('cicada'); }
  const E = d.E, R = d.cast.riam; E.player = R;
  d.cast.fanner.play('sit'); d.cast.tony.play('kneel');
  if (s.flags.r2_blackout) { E.map.blackout?.(); playMusic('tension'); } else playMusic('walk_r2');
  await UI.fade(false, 500);
  const QS = ['c2q1', 'c2q2', 'c2q3', 'c2q4', 'c2q7', 'c2q8', 'c2q10', 'c2q11', 'c2q12', 'c2q13'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('올리비아와 동네 사진 답사', `${done()} / ${QS.length}${s.flags.r2_blackout ? ' · 정전 중' : ''}`);
  const stop = followLiam(d);
  const meet = (who, pos, cam) => { d.place('riam', pos, who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(cam || `ots:riam:${who}`); };
  const shutter = async (t) => { UI.sfx('tick'); await d.narr(t || '(찰칵. 올리비아가 사진을 한 장 찍었다.)'); };
  let busy = false;
  const after = async () => {
    objective();
    if (!s.flags.r2_blackout && done() >= 5 && !busy) {
      busy = true; s.flags.r2_blackout = true; d.save(); UI.setExplore(false);
      await UI.fade(true, 250); E.map.blackout?.(); playMusic('tension', { fade: 300 }); await UI.fade(false, 250);
      await UI.caption('14시 00분. 옛 주거구역의 불이 한꺼번에 꺼졌다.', 2400, { emph: true });
      const p = R.root.position; d.place('olivia', V(p.x - 1.0, 0, p.z + 0.6), 'riam'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
      await d.line('olivia', '…또야. 이번 주만 세 번째.', { anim: 'sad' });
      await d.line('olivia', '저기 봐. 타워 쪽 전광판은 그대로 켜져 있어. **꺼지는 건 늘 우리 동네야.**', { emph: true, anim: 'point', cam: 'close:olivia' });
      await d.line('riam', '(작게) 박사님. 전력 배분은 누가 정합니까?', { cam: 'close:riam' });
      await d.line(null, '…헬리오스. 도시 관리 AI야. 기준은 "효율". 효율이 누구한테 좋은 건지는… 나도 잘 모르겠다.', { name: SEO_R });
      await d.line('olivia', '찍어 둘 거야. 꺼진 간판, 멈춘 선풍기, 다. 지도에 넣을 거야.', { anim: 'talk', cam: 'close:olivia' });
      d.hide(); objective(); UI.setExplore(true); E.follow(); busy = false;
    }
    if (done() >= QS.length) d.endExplore('all');
  };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => qs.some(q => !s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('dogyeom', 'student', '학교 신문부 도겸', ['c2q1'], async () => {
      meet('dogyeom', V(12.8, 0, 5.2));
      await d.line('dogyeom', '어? 리암! 올리비아랑 같이 왔어? …둘이 짝꿍이지, 참.', { anim: 'wave' });
      await d.line('dogyeom', '나 신문부잖아. 「폭염 속 우리 동네」 기사 마감인데 선생님이 틀린 문장이 있대. 좀 봐 줘!', { anim: 'talk' });
      await d.quiz('c2q1', '도겸 (학교 신문부)', { npc: '도겸 (학교 신문부)' });
      await d.line('dogyeom', '오, 고마워! 기사에 너희 지도 과제도 소개해 줄게.', { anim: 'yes' });
      await shutter('(찰칵. 올리비아가 신문 게시판 앞의 도겸을 찍었다. 도겸이 브이를 그렸다.)');
      d.bond('classmates', 2);
    }),
    spot('manager', 'manager', '정전 안내문 붙이는 관리인', ['c2q2'], async () => {
      meet('manager', V(-20, 0, -4.8));
      await d.line('manager', '학생들, 이 안내문 좀 봐 줄래? 급하게 쓰느라 띄어쓰기가 엉망이야.', { anim: 'think' });
      await d.quiz('c2q2', '관리인');
      await d.line('manager', '고맙다. …「14시~22시 순환 정전」. 순환이라는데, 왜 맨날 우리 차례인지 몰라.', { anim: 'no', cam: 'close:manager' });
      await shutter('(찰칵. 올리비아가 안내문의 "순환 정전" 글자를 가까이 찍었다.)');
    }),
    spot('fanner', 'fanner', '부채질하는 이웃', ['c2q3'], async () => {
      meet('fanner', V(2.6, 0, -4.6));
      await d.line('fanner', '올리비아 왔구나. 친구야? 아유, 더운데 고생이다.', { anim: 'talk' });
      await d.quiz('c2q3', '부채질하는 이웃');
      await d.line('fanner', '그렇지! 일 터지기 전에 서로 챙겨야 해.', { anim: 'yes' });
    }),
    spot('notebook', V(31.4, 0, -5.4), '그늘 벤치 (올리비아의 답사 수첩)', ['c2q4'], async () => {
      d.place('riam', V(30.6, 0, -5.2), V(31.4, 0.5, -6.4)); d.place('olivia', V(31.9, 0, -5.4), 'riam'); d.cast.olivia.frozen = true;
      d.cam({ pos: V(28.8, 1.6, -3.6), look: V(31.4, 0.8, -6.2) });
      await d.line('olivia', '잠깐 쉬자. …지난주 하람 시장 답사 기록문을 지도 과제에 옮겨 적고 있는데, 문장이 뒤죽박죽이야.', { anim: 'think' });
      await d.quiz('c2q4', '올리비아의 답사 수첩', { npc: '올리비아의 답사 수첩', pre: '올리비아가 견학 기록문을 지도 과제에 옮겨 적고 있어요.' });
      await d.line('olivia', '…오. 정리되니까 보기 좋다. 너 이런 거 잘하네.', { anim: 'yes', cam: 'close:olivia' });
      d.cast.olivia.frozen = false; d.bond('olivia', 2);
    }),
    spot('immigrant', 'immigrant', '폭염을 피해 온 이주민', ['c2q7'], async () => {
      meet('immigrant', V(-14, 0, 4.4));
      await d.line('immigrant', '사진 찍어도 돼요. 대신 우리 고향 얘기도 지도에 써 줄래요?', { anim: 'talk' });
      await d.quiz('c2q7', '이주민');
      await d.line('immigrant', '고향은 너무 더워져서 떠나왔는데… 여기 여름도 만만치 않네요.', { anim: 'sad', cam: 'close:immigrant' });
      await shutter();
    }),
    spot('poster', 'poster', '세계 기후 여행 포스터', ['c2q8'], async () => {
      d.place('riam', V(8, 0, 5.8), V(8, 2, 8)); d.cam({ pos: V(8, 1.7, 3.6), look: V(8, 2.2, 7.6) });
      { const rp = d.cast.riam.root.position; d.place('olivia', V(rp.x - 1.1, 0, rp.z + 0.6), 'riam'); }
      await d.line('olivia', '이 포스터, 엄마가 어릴 때부터 붙어 있었대. 색이 다 바랬어.', { anim: 'look' });
      await d.quiz('c2q8', '세계 기후 여행 포스터');
    }),
    spot('volunteer', 'volunteer', '무더위 쉼터 자원봉사자', ['c2q10'], async () => {
      meet('volunteer', V(27.8, 0, -4.8));
      await d.line('volunteer', '물 한 잔씩 마시고 가요. 둘 다 얼굴이— 어머, 넌 하나도 안 빨갛네?', { anim: 'talk' });
      await d.line('riam', '(이마를 닦는 시늉을 한다) …더워요. 아주 많이.', { cam: 'close:riam' });
      await d.line('volunteer', '이런 문제는 한 사람이 못 풀어. 다 같이 각자 할 일을 해야지.', { anim: 'think' });
      await d.quiz('c2q10', '자원봉사자');
    }),
    spot('caster', 'caster', '기상 캐스터 로봇', ['c2q11'], async () => {
      d.place('riam', V(20, 0, -4.2), 'caster'); d.face('caster', 'riam', true); d.cam({ pos: V(18.6, 1.4, -3.2), look: V(20, 0.9, -5.8) });
      await d.line('caster', '삐빅. 오늘의 날씨! 낮 최고 38도, 폭염 경보 7일째입니다!', { name: '기상 캐스터 로봇' });
      { const rp = d.cast.riam.root.position; d.place('olivia', V(rp.x - 1.1, 0, rp.z + 0.6), 'riam'); }
      await d.line('olivia', '로봇이 날씨 알려 주는 건 편한데… 저 로봇은 안 덥겠지.', { anim: 'look' });
      await d.quiz('c2q11', '기상 캐스터 로봇');
    }),
    spot('courier', 'courier', '나무 그늘의 배달 로봇', ['c2q12'], async () => {
      d.place('riam', V(32, 0, -3.8), 'courier'); d.face('courier', 'riam', true); d.cam({ pos: V(30.6, 1.5, -2.6), look: V(33.6, 0.8, -4.6) });
      await d.line('courier', '삐빅… 배터리 과열 방지를 위해 그늘을 찾는 중. 해가 높이 뜰수록 그늘이 줄어들어 숨을 곳이 없습니다.', { name: '배달 로봇' });
      await d.quiz('c2q12', '배달 로봇');
      await d.line('riam', '(작게) …저 로봇도 쉬고 싶었을까요.', { cam: 'close:riam' });
    }),
    spot('repair', 'repair', '정전 복구 로봇', ['c2q13'], async () => {
      d.place('riam', V(-26, 0, -4.6), 'repair'); d.face('repair', 'riam', true); d.cam({ pos: V(-24.4, 1.5, -3.4), look: V(-26, 0.9, -6) });
      await d.line('repair', '가로등 복구 중. 전구 연결 방법을 확인합니다.', { name: '정전 복구 로봇' });
      await d.quiz('c2q13', '정전 복구 로봇');
    }),
  ];
  objective();
  if (done() < QS.length) await d.explore('올리비아와 동네 사진 답사', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  if (!s.flags.r2_blackout) { s.flags.r2_blackout = true; E.map.blackout?.(); }
  // 골목 달리기 시합 (액션 미니게임)
  if (!s.mg.alleyrun || (s.mg.alleyrun.stars || 0) < 2) {
    d.place('riam', V(-31, 0, 0.2), V(0, 0, 0)); d.place('olivia', V(-31, 0, 1.6), V(0, 0, 0)); d.faceEach('riam', 'olivia');
    d.cam({ pos: V(-28.4, 1.7, -1.4), look: V(-31, 1.2, 1.0) });
    await d.line('olivia', '사진은 다 찍었다. …정전이라 집에 가도 할 게 없네.', { anim: 'think', cam: 'ots:riam:olivia' });
    await d.line('olivia', '저 길 끝까지 갔다가 여기로 먼저 돌아오는 사람이 이기기! 길에 떨어진 건전지는 주워 와. 정전엔 그게 보물이야.', { anim: 'point' });
    await d.line('riam', '시합… 좋아. 이기고 싶어. 이것도 처음 드는 생각이야.', { cam: 'close:riam' });
    d.hide();
    const r = await playAlleyRun(d);
    s.mg.alleyrun = { stars: Math.max(s.mg.alleyrun?.stars || 0, r.stars), batteries: r.batteries }; d.save();
    d.place('riam', V(-31, 0, 0.2), 'olivia'); d.place('olivia', V(-31, 0, 1.5), 'riam'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
    await d.line('olivia', `헉… 헉… 너 숨도 안 차? 건전지 ${r.batteries}개면 우리 동네 손전등 다 켜겠다.`, { anim: 'talk' });
    d.bond('olivia', 2);
  }
  await meetTony(d);
  d.hide(); await UI.fade(true, 900);
  d.save('ch2-dinner');
}

// 수리점 앞의 토니 (첫 만남) — 리암이 1장에서 한 대답이 이어짐
async function meetTony(d) {
  const s = d.state;
  d.place('riam', V(-8.4, 0, 3.6), 'tony'); d.place('olivia', V(-9.8, 0, 3.8), 'tony'); d.cast.tony.play('kneel');
  d.cam({ pos: V(-6.6, 1.6, 1.8), look: V(-9.2, 1.0, 5.6) });
  await d.line('olivia', '카메라 배터리 다 됐다… 정전이라 충전도 못 하고. 우리 삼촌 수리점에 보조 배터리 있어.', { anim: 'think', cam: 'close:olivia' });
  await d.line('olivia', '삼촌! 나 왔어. 얘는 리암. 전학생이야, 지도 과제 짝꿍.', { anim: 'wave' });
  d.cast.tony.play('idle'); d.faceEach('tony', 'riam'); d.cast.tony.displayName = '토니';
  await d.line('tony', '…올리비아가 친구를 데려왔어? 처음이네.', { anim: 'look', cam: 'ots:riam:tony', name: '토니' });
  await d.line('tony', '근데 너, 신발이 왜 이렇게 깨끗해? 타워 동네 애냐?', { anim: 'think', cam: 'close:tony', name: '토니' });
  if (s.flags.r1_lie) {
    await d.line('riam', '…외국에서 살다 왔어요.', { cam: 'close:riam' });
    await d.narr('(두 번째 거짓말. 오류음이 조금 더 길게 울렸다.)', { emph: true });
  } else if (s.flags.r1_near_truth) {
    await d.line('riam', '연구소 근처에 살아요.', { cam: 'close:riam' });
    await d.line('tony', '연구소? …넥서스 거냐?', { anim: 'argue', cam: 'close:tony', name: '토니' });
    await d.line('olivia', '삼촌, 그만 좀 해. 아무 연구소나 다 넥서스야?', { anim: 'no', cam: 'close:olivia' });
  } else {
    await d.line('riam', '…그건 비밀이에요. 대신 아저씨 수리점은 언제부터 하셨어요?', { cam: 'close:riam' });
    await d.line('tony', '허, 말 돌리는 거 봐라. …3년 됐다.', { anim: 'talk', cam: 'close:tony', name: '토니' });
  }
  await d.line('tony', '됐다. 들어와. 정전이라 찬 건 없지만, 밥은 먹고 가.', { anim: 'talk', cam: 'close:tony', name: '토니' });
  await d.line(null, '…저녁 식사? 리암, **먹는 척**할 수 있지? 숟가락은 입 근처까지만. 삼키는 척은 목을 살짝.', { name: SEO_R, emph: true });
}

/* ---------- 정전된 밤, 토니 수리점의 저녁 (문항 2 + 주요 퀘스트) ---------- */
async function ch2Dinner(d) {
  const s = d.state; d.save('ch2-dinner');
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    riam: { at: V(0.6, 0, 2.6), face: Math.PI, motions: LIAM },
    olivia: { name: '올리비아', at: V(3.6, 0, 2.6), face: Math.PI, motions: OLIVIA_M },
    tony: { name: '토니', at: V(2.3, 0, -0.9), face: Math.PI, motions: TONY_M },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('home_r2', { fade: 1200 });
  d.cast.tony.play('kneel');
  d.cam({ pos: V(-0.6, 1.8, 2.6), look: V(2.2, 0.6, -1.2) });
  await UI.fade(false, 900);
  await UI.caption('저녁 7시. 정전 다섯 시간째. 2층이 찜통이라 가게 바닥에 상을 폈다.', 2800);
  // 전자석으로 나사 찾기 (c2q14)
  if (!s.quiz.c2q14?.done) {
    d.place('riam', V(1.5, 0, -0.6), 'junkLook');
    await d.line('tony', '선풍기라도 돌려야지. …아, 나사가 고물 상자로 떨어졌네. 이 깜깜한 데서 어떻게 찾냐.', { anim: 'no', cam: 'close:tony' });
    await d.line('tony', '건전지에 못이랑 에나멜선 감아서 전자석 하나 만들자. 학생, 랜턴 좀 비춰 봐.', { anim: 'talk', cam: 'ots:riam:tony' });
    await d.quiz('c2q14', '토니', { npc: '토니의 손수 만든 전자석', pre: '토니가 건전지·못·에나멜선으로 전자석을 만들어 고물 상자 속 나사를 찾으려 해요.' });
    UI.sfx('good');
    await d.narr('(딸깍. 못 끝에 나사 세 개가 달라붙었다. 토니가 처음으로 씩 웃었다.)', { cam: { pos: V(1.6, 1.3, -0.2), look: V(2.5, 0.4, -1.6) } });
    await d.line('tony', '봐라. 전기 끊겨도 건전지 하나면 다 된다. 사람 손으로 고치면.', { anim: 'yes', cam: 'close:tony' });
  }
  // 건전지 라디오 경제 뉴스 (c2q9)
  if (!s.quiz.c2q9?.done) {
    d.place('riam', 'radioSpot', 'radioLook'); d.place('tony', V(-2.0, 0, -1.6), 'radioLook'); d.cast.tony.play('idle');
    d.cam({ pos: V(-1.6, 1.6, -0.8), look: V(-3.7, 1.0, -3.2) });
    await d.line(null, '…뉴하람 시는 올해도 경제성장률 최고치를 기록했습니다. 타워 지구의 새 일자리는—', { name: '건전지 라디오 뉴스' });
    await d.line('tony', '성장? 누구 성장. 그 성장 덕분에 우리 동네는 불이 꺼지는데.', { anim: 'argue', cam: 'close:tony' });
    await d.quiz('c2q9', '건전지 라디오 뉴스', { npc: '건전지 라디오 뉴스' });
    await d.line('tony', '그래. 좋은 것만 말하고, 나머지는 라디오가 안 해 주지.', { anim: 'no', cam: 'close:tony' });
  }
  // 저녁 식탁 — 주요 퀘스트
  for (const [k, seat] of [['riam', 'riamSeat'], ['olivia', 'oliviaSeat'], ['tony', 'tonySeat']]) { d.place(k, seat, 'table'); d.cast[k].play('sit'); }
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await d.line('olivia', '삼촌 반찬 진짜 많이 했다. 손님 온다고.');
  await d.line('tony', '손님은 무슨. 먹어. 랜턴 건전지 아까우니까 빨리.');
  d.hide();
  if (!s.mg.idiom || (s.mg.idiom.stars || 0) < 2) {
    const r = await withMusic('idiom', () => playIdiom());
    s.mg.idiom = { stars: Math.max(s.mg.idiom?.stars || 0, r.stars), mistakes: r.mistakes, mood: r.mood, slips: r.slips };
    if (r.slips) s.flags.idiom_slip = true;
    d.save();
  }
  // 토니의 "눈엣가시" — 처음 보는 신호
  playMusic('tension', { fade: 600 });
  d.cast.tony.setFace?.({ angry: 0.35 });
  await d.line('tony', '진짜야. 그 깡통들은 **다 고철로 녹여 버려야 돼.** 그래야 사람이 산다.', { emph: true, cam: 'close:tony' });
  d.cast.tony.setFace?.({});
  UI.sfx('bad');
  await UI.caption('[감정 모듈] 처음 보는 신호 — 불쾌 · 67 %', 2200, { emph: true });
  await d.line(null, '…리암? 방금 네 상태 그래프가 빨갛게 튀었어. 괜찮아?', { name: SEO_R });
  d.cam({ pos: V(0.6, 1.5, 2.6), look: V(1.2, 1.0, 0.9) });
  const c = await d.choice('2A', '리암은 숟가락을 든 채 멈췄다. 리암은…', [
    { label: '조용히 반박한다 — "로봇도… 사람을 도우려고 만든 거잖아요."', flag: 'r2_defend' },
    { label: '웃어넘긴다 — "…그렇군요." (연습한 웃음)', flag: 'r2_swallow' },
    { label: '아무 말 없이 숟가락을 내려놓는다', flag: 'r2_silent' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '로봇도… 사람을 도우려고 만든 거잖아요. 오늘 본 배달 로봇은 그늘에서 쉬고 있었어요. 더워서요.', { cam: 'close:riam' });
    await d.line('tony', '…학생이 뭘 안다고. 그 로봇 하나가 사람 셋 일을 한다.', { cam: 'close:tony' });
    await d.line('olivia', '삼촌. 리암 말도 맞아. …로봇이 일자리를 뺏은 게 아니라, 그렇게 정한 사람들이 있잖아.', { emph: true, cam: 'close:olivia' });
    await d.narr('(토니는 대답하지 않고 랜턴만 바라봤다. 그 침묵은 화가 난 것과는 조금 달라 보였다.)');
    d.bond('olivia', 4);
  } else if (c.index === 1) {
    R.setFace?.({ happy: 0.8 });
    await d.line('riam', '…그렇군요.', { cam: 'close:riam' });
    R.setFace?.({});
    await d.narr('(입꼬리 12도. 완벽한 웃음이었다. 그런데 식탁 밑의 손이 아주 조금 떨렸다. 올리비아만 그걸 봤다.)', { emph: true });
    await d.line('olivia', '…삼촌, 밥 먹을 땐 그런 얘기 하지 말랬잖아.', { cam: 'close:olivia' });
    d.bond('olivia', 1);
  } else {
    await d.narr('(리암은 숟가락을 조용히 내려놓았다. 랜턴 불빛이 한 번 흔들렸다.)');
    await d.line('olivia', '…삼촌, 그만해. 리암 밥도 못 먹잖아.', { cam: 'close:olivia' });
    await d.line('tony', '…그래. 내가 괜한 소릴 했다. 먹어라.', { cam: 'close:tony' });
    d.bond('olivia', 2);
  }
  playMusic('home_r2', { fade: 1500 });
  await d.line('olivia', '리암. 다 먹었으면 옥상 가자. 보여 줄 거 있어.', { cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch2-roof');
}

/* ---------- 옥상: 꺼진 동네와 밝은 타워 (문항 2) ---------- */
async function ch2Roof(d) {
  const s = d.state; d.save('ch2-roof');
  await d.setMap(() => buildRooftop({ towers: true, dark: true }), {
    riam: { at: 'spawn', face: Math.PI, motions: LIAM },
    olivia: { name: '올리비아', at: 'edge', face: Math.PI, motions: OLIVIA_M },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('roof_r2', { fade: 1500 });
  d.face('olivia', V(-1.2, 1, -20));
  d.cam({ pos: V(4.6, 2.0, 3.6), look: V(-2, 4, -30) });
  await UI.fade(false, 1000);
  await UI.caption('밤 9시. 옥상에서 내려다본 옛 주거구역은 깜깜했다. 저 멀리 타워 지역만 빼고.', 3000);
  const QS = ['c2q5', 'c2q6'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('옥상 둘러보기', `${done()} / 2${done() >= 2 ? ' · 올리비아에게 가기' : ''}`);
  const hs = [
    { id: 'ad', at: V(-3.6, 0, -4.9), label: '멀리 보이는 헬리오스 광고판', after: objective, enabled: () => !s.quiz.c2q5?.done, run: async () => {
      d.place('riam', V(-3.6, 0, -4.9), d.P.adLook); d.cam({ pos: V(-2.4, 1.7, -3.2), look: d.P.adLook });
      await d.narr('(타워 꼭대기의 거대한 광고판. "냉방을 줄이면 도시가 숨 쉽니다." 정전된 동네를 향해 환하게 빛나고 있다.)');
      await d.quiz('c2q5', '헬리오스 광고판', { npc: '헬리오스 에너지 공사 광고판' });
      await d.line('riam', '(작게) 박사님. 불이 꺼진 동네에 절약하라는 광고를 비추는 것은… 효율적입니까?', { cam: 'close:riam' });
      await d.line(null, '…좋은 질문이야. 그 질문, 지도에 그대로 써.', { name: SEO_R });
      d.hide(); } },
    { id: 'note', at: V(3.4, 0, 1.4), label: '탁자 위 올리비아의 수첩', after: objective, enabled: () => !s.quiz.c2q6?.done, run: async () => {
      d.place('riam', V(3.4, 0, 1.4), d.P.notebook); d.cam({ pos: V(4.0, 1.7, 0.6), look: d.P.notebook });
      await d.narr('(랜턴 옆에 펼쳐진 수첩. 「우리 동네 하루 전기」 띠그래프 밑그림 옆에 빨간 글씨: "띠 길이를 몇 cm로 그리지?")');
      await d.line('olivia', '아, 그거. 지도에 붙일 띠그래프야. 길이 계산이 헷갈려서.', { name: '올리비아', portrait: false });
      await d.quiz('c2q6', '올리비아의 수첩', { npc: '올리비아의 띠그래프 수첩' });
      await d.line('olivia', '오, 맞다. 고마워. …너 진짜 계산 빠르다.', { name: '올리비아', portrait: false });
      d.hide(); } },
    { id: 'liv', at: V(-0.4, 0, -4.4), label: '★ 난간 앞의 올리비아', main: true, radius: 1.8, after: objective, enabled: () => true, run: async () => {
      if (done() < 2) { await d.line('olivia', '잠깐만, 이것만 찍고. 너도 옥상 좀 둘러봐.', { anim: 'look', cam: 'close:olivia' }); d.hide(); return; }
      return 'end'; }, once: false },
  ];
  // 올리비아에게 가는 길은 문항 두 개를 본 뒤에 끝남
  objective();
  for (;;) { const r = await d.explore('옥상 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / 2` }); if (r === 'liv' && done() >= 2) break; if (done() >= 2 && r === 'all') break; }
  UI.setExplore(false); UI.setObjective('');
  // 올리비아와 대화
  d.place('riam', V(-0.2, 0, -4.7), V(-0.2, 1, -30)); d.place('olivia', V(-1.3, 0, -4.9), V(-1.3, 1, -30));
  d.cam({ pos: V(-0.8, 1.5, -2.2), look: V(-1.0, 1.2, -6.5) });
  await d.line('olivia', '봐. 왼쪽은 우리 동네, 오른쪽 저 멀리가 타워. 같은 도시인데 딴 세상 같지.', { anim: 'point' });
  UI.sfx('tick');
  await d.narr('(찰칵. 올리비아가 깜깜한 동네와 환한 타워를 한 장에 담았다.)');
  d.faceEach('riam', 'olivia');
  await d.line('olivia', '…아까 삼촌 말. 미안해. 삼촌 원래 그런 사람 아니야. 넥서스에서 잘리고 나서 그래.', { anim: 'sad', cam: { pos: V(1.0, 1.5, -3.4), look: V(-1.3, 1.35, -4.9) } });
  if (s.flags.r2_defend) await d.line('olivia', '근데 너 아까 삼촌한테 그렇게 말한 거, 좀 멋있었어. 아무도 삼촌한테 그런 말 안 하거든.', { anim: 'talk' });
  else if (s.flags.r2_swallow) await d.line('olivia', '너 아까 웃었잖아. 근데… 손 떨렸어. 싫으면 싫다고 해도 돼.', { emph: true, anim: 'look' });
  else await d.line('olivia', '너 아까 숟가락 내려놨잖아. 그거 보고 삼촌도 좀 미안했을걸.', { anim: 'look' });
  await d.line('riam', '…올리비아는 로봇을 어떻게 생각해?', { cam: 'close:riam' });
  await d.line('olivia', '나? …모르겠어. 9년 전 이맘때도 이렇게 더웠대. 그날 엄마가— 아, 됐다. 이건 나중에.', { anim: 'sad', cam: 'close:olivia' });
  await d.narr('(올리비아는 말을 삼키고 카메라를 들었다.)');
  await d.line('olivia', '이리 와. **같이 찍자.** 지도 마지막 장에 붙일 거야. "이 지도를 만든 사람들".', { emph: true, anim: 'wave', cam: { pos: V(0.9, 1.6, -2.6), look: V(-0.75, 1.2, -4.8) } });
  d.place('riam', V(-0.6, 0, -4.8), V(0, 1.4, -2)); d.place('olivia', V(-1.1, 0, -4.8), V(0, 1.4, -2));
  d.cam({ pos: V(-0.85, 1.45, -3.2), look: V(-0.85, 1.4, -4.8) });
  R.setFace?.({ happy: 0.6 });
  UI.sfx('good');
  await UI.fade(true, 120); await UI.fade(false, 300);
  await d.narr('(찰칵. 사진 속 리암은 웃고 있었다. 각도를 계산하지 않은 웃음이었다.)', { emph: true });
  R.setFace?.({});
  await UI.caption('[감정 모듈] 처음 보는 신호 — 이름 없음 · 따뜻함?', 2400, { emph: true });
  d.bond('olivia', s.flags.r2_defend ? 6 : 5);
  await d.line(null, '…리암. 나중에 연구소 와서 얘기하자. 오늘은 기록할 게 많을 것 같네.', { name: SEO_R });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch2-lab');
}

/* ---------- 밤의 연구소: 보고 ▶2B ---------- */
async function ch2Lab(d) {
  const s = d.state; d.save('ch2-lab');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    riam: { at: 'center', face: 0, motions: LIAM },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  d.place('riam', V(2.4, 0, -1.2), 'seo'); d.faceEach('riam', 'seo');
  d.cam('ots:riam:seo');
  await UI.fade(false, 900);
  await d.line('seo', '어서 와. 정전 구역에 오래 있었지? 배터리는 괜찮아?', { anim: 'talk' });
  await d.line('seo', '…저녁 7시 42분. 네 감정 모듈에 처음 보는 빨간 줄이 하나 남았어. 무슨 일 있었어?', { anim: 'think', cam: 'close:seo' });
  d.face('riam', 'seo', true); d.cam('xclose:riam'); // 바로 돌려세운 뒤 얼굴 클로즈업 (천천히 돌면 뒤통수가 찍힘)
  const c = await d.choice('2B', '리암은 박사님께 어디까지 말할까?', [
    { label: '사실대로 — "토니 아저씨의 말에서 \'불쾌\' 신호가 났습니다."', flag: 'r2_truth' },
    { label: '일부 숨긴다 — "센서 오류입니다. 특이 사항 없습니다."', flag: 'r2_hide' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '올리비아의 삼촌, 토니 아저씨가 로봇을 "눈엣가시"라고 했습니다. 고철로 녹여야 한다고.', { cam: 'close:riam' });
    await d.line('riam', '그 순간 처음 보는 신호가 났습니다. 이름을 붙이면… **불쾌**입니다. 저는 고장 난 겁니까?', { emph: true, cam: 'close:riam' });
    await d.line('seo', '…아니. 고장이 아니야. **네가 상처받았다는 뜻이야.**', { emph: true, anim: 'yes', cam: 'close:seo' });
    await d.line('seo', '토니… 넥서스 순환센터에서 해고된 수리 기사일 거야. 그 사람 화는 너를 향한 게 아니야. 그래도 아픈 건 아픈 거고.', { anim: 'think' });
    await d.line('riam', '그리고 옥상에서 다른 신호도 났습니다. 이름이 없습니다.', { cam: 'close:riam' });
    await d.line('seo', '…그건 네가 이름 붙여. 내가 붙이면 안 될 것 같아.', { anim: 'talk', cam: 'close:seo' });
    d.bond('seo', 5);
  } else {
    await d.line('riam', '센서 오류입니다. 특이 사항 없습니다.', { cam: 'close:riam' });
    await d.line('seo', '…그래? 오류치고는 너무 예쁘게 빨간데.', { anim: 'think', cam: 'close:seo' });
    await d.narr('(박사는 더 묻지 않았다. 대신 모니터의 빨간 줄을 한참 바라보다가, 「보고 누락」이라는 꼬리표를 지웠다.)');
    await d.line('seo', '말하고 싶어지면 언제든. 나는 기다리는 거 잘해.', { anim: 'sad', cam: 'close:seo' });
    d.bond('seo', -2);
  }
  d.hide();
  // 넥서스 원격 기록 (예고)
  d.cam({ pos: V(-4.2, 1.7, 0.2), look: V(-5.8, 1.75, -0.6) });
  await d.narr(c.index === 0 ? '(모니터 구석, 아주 작은 글씨: 「넥서스 원격 동기화 · L-14 감정 패턴 1건 업로드됨」)' : '(모니터 구석, 아주 작은 글씨: 「넥서스 원격 동기화 · L-14 감정 패턴 1건 · 보고 누락 → 자동 업로드됨」)', { emph: true });
  await d.line('seo', '…동기화? 이건 내가 켠 적 없는데.', { anim: 'think', name: '서지안 박사', portrait: false });
  const pct = Math.min(95, Math.round((s.bonds.olivia + s.bonds.classmates) / 2));
  d.place('riam', V(-3.75, 0, -2.25), V(0, 1, 0)); d.cam({ pos: V(-2.2, 1.5, -1.2), look: V(-3.8, 1.45, -2.3) });
  await d.narr(`(상태 모니터: 「임무: 친구 1명 사귀기 · ${pct}%」)`);
  await UI.fade(true, 1200);
  await UI.caption('충전 캡슐 안에서, 리암은 옥상 사진을 오래 떠올렸다. 꺼진 동네와 켜진 타워, 그리고 웃고 있는 자기 얼굴.', 3600, { emph: true });
  d.save('ch2-summary');
}

/* ---------- 2장 결산 ---------- */
async function ch2Summary(d) {
  const s = d.state; d.save('ch2-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c2q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 2장 · 꺼지는 불빛',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 저녁 식탁의 관용어', value: stars(s.mg.idiom?.stars) },
      { label: '액션 · 골목 달리기 시합', value: stars(s.mg.alleyrun?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 6), path: s.path, next: '3장 · 들켜버린 마음',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch3-start');
}

/* ================= 3장 「들켜버린 마음」 =================
   미래 수직농장 체험학습(문항 8) → 화분 틀 사고, 올리비아를 구하다 팔의 회로가 드러남 → 비상구 뒤 올리비아 🗺▶3A
   ① 믿고 고백 → 서 박사 연구소(문항 6 + 주요 퀘스트 「정직한 카드 뉴스」, "넌 오류가 아니야")
   ② 올리비아에 대한 기억 삭제 요청 → 넥서스 본사 정비실(문항 6 + 주요 퀘스트 「홍보팀의 카드 뉴스」, 삭제 직전 스스로 멈춤)
   → 다음 날 학교에서 다시 만남 ▶3B → 결산 */
const FARM_NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point'];

function farmCast() {
  return {
    riam: { at: 'spawn', face: 0, motions: [...LIAM, 'run', 'kneel', 'kneeldown', 'sad'] },
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI * 0.8, motions: [...OLIVIA_M, 'kneel', 'kneeldown', 'standup'] },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: 'teacher', face: 0.4, motions: [...FARM_NPC, 'argue'] },
    hayun: { model: 'npc3', name: '하윤', at: 'kidA', face: 1.2, motions: FARM_NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: 'broadcast', face: 0, motions: FARM_NPC },
    senior: { model: 'npc1', name: '영상 동아리 선배', at: 'senior', face: Math.PI, motions: FARM_NPC },
    staff: { model: 'npc5', name: '체험관 직원', at: 'staff', face: 0, motions: FARM_NPC },
    audrey: { name: '넥서스 로봇', at: 'desk', face: 0, motions: ['idle', 'talk', 'look', 'carry', 'think'] },
    farmbot: { robot: 'bitty', name: '양액 관리 로봇', tint: 0.33, at: 'farmbot', face: 0 },
    florist: { robot: 'bitty', name: '꽃 가게 로봇', tint: 0.9, at: 'florist', face: 0 },
    guide: { robot: 'bitty', name: '지형관 안내 로봇', tint: 0.12, at: 'riverGuide', face: Math.PI },
  };
}

async function ch3Start(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch3-start') s.chapterStart = { ...s.bonds };
  d.save('ch3-start');
  await d.setMap(buildFarmHall, farmCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('farm_r3', { fade: 1200 });
  await UI.fade(true, 0); await UI.titleCard('들켜버린 마음', '3장'); await UI.fade(false, 900);
  d.cam({ pos: V(-1, 2.2, 17), look: V(0, 3.5, 8) });
  await UI.caption('9월 셋째 주 금요일. 체험학습 — 뉴하람 미래 수직농장 · 세계 지형관.', 2800);
  d.place('riam', V(-3.6, 0, 12.4), V(0, 2, 6)); d.place('olivia', V(-2.6, 0, 12.0), 'riam'); d.place('teacher', V(-0.8, 0, 10.6), 'riam');
  d.cam({ pos: V(-0.6, 1.8, 15.2), look: V(-3.0, 1.3, 11.6) });
  await d.line('teacher', '자, 2학년 3반! 오늘 본 것은 다음 주에 **카드 뉴스**로 만들어 학교 누리집에 올릴 거예요. 잘 보고, 잘 기록하세요.', { emph: true, anim: 'talk' });
  await d.line(null, '…여기, 넥서스가 지은 체험관이야. 넥서스 직원이나 로봇이 있으면 신호를 숨기고, **조심해.**', { name: SEO_R, emph: true });
  d.faceEach('riam', 'olivia');
  if ((s.bonds.olivia || 0) >= 40) await d.line('olivia', '리암, 같이 다니자. 지도 과제에 넣을 사진도 찍어야 하고.', { anim: 'talk', cam: 'close:olivia' });
  else await d.line('olivia', '…따라오든지. 사진 찍을 거 많아.', { anim: 'look', cam: 'close:olivia' });
  d.cam({ pos: V(2, 1.9, 9.6), look: V(0, 1.2, 8.4) });
  await d.narr('(안내 데스크 앞, 화분 부품 상자를 든 여성형 로봇이 서 있다. 리암의 시야 구석에 작은 글씨가 떴다.)');
  await UI.caption('신호 감지 · 휴머노이드 AD-7 · 넥서스 노동형', 2400, { emph: true });
  await d.line('riam', '(작게) 박사님. 저와 같은 종류의 신호가 있습니다.', { cam: 'close:riam' });
  await d.line(null, '…넥서스 노동형이네. 저쪽도 너를 느꼈을지 몰라. 가까이 가지 마.', { name: SEO_R });
  d.hide(); d.save('ch3-farm');
}

/* ---------- 체험관 둘러보기 (문항 8) — 다섯 곳을 보면 사고 ---------- */
const PEST_CFG = { stand: V(-5, 0, 2.6), camPos: V(-2.6, 3.3, 7.2), camLook: V(-11.5, 1.2, -3.5), spawnBox: [-3, 3, -9, 1],
  slots: [V(-7.9, 1.4, -9), V(-7.9, 2.2, -5.4), V(-7.9, 1.0, -4.6), V(-7.9, 1.8, -1), V(-7.9, 1.2, 3), V(-11.4, 2.6, -1)] };
async function ch3Farm(d) {
  const s = d.state;
  if (!d.cast.guide) { await d.setMap(buildFarmHall, farmCast()); playMusic('farm_r3'); }
  const E = d.E, R = d.cast.riam; E.player = R;
  if (s.flags.r3_revealed) { await afterIncident(d); return; }
  d.place('olivia', 'olivia', V(-6, 2, -4)); d.cast.olivia.play('look');
  await UI.fade(false, 500);
  const QS = ['c3q1', 'c3q3', 'c3q4', 'c3q5', 'c3q11', 'c3q12', 'c3q13', 'c3q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('체험관 둘러보기', `${done()} / ${QS.length}`);
  const meet = (who, pos, cam) => { d.place('riam', pos, who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(cam || `ots:riam:${who}`); };
  // 여덟 곳을 모두 본 뒤 사고가 일어남 (사고 뒤에는 체험관을 떠나므로 문항이 빠지지 않게)
  const after = () => { objective(); if (done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('ad', 'ad', '정류장 광고판', 'c3q1', async () => { d.place('riam', V(9.6, 0, 13.6), V(11.2, 1.3, 13.6)); d.cam({ pos: V(8.4, 1.6, 12.4), look: V(11.2, 1.3, 13.6) }); await d.narr('(정류장 유리벽의 커다란 광고. 굵은 글씨가 모든 사람에게 약속을 한다.)'); await d.quiz('c3q1', '정류장 광고판'); await d.line('riam', '(작게) 모든 사람에게 100 %인 것은… 저도 본 적이 없습니다.', { cam: 'close:riam' }); }),
    spot('dogyeom', 'broadcast', '카드 뉴스 취재하는 도겸', 'c3q3', async () => { meet('dogyeom', V(-1, 0, -1.8)); await d.line('dogyeom', '리암! 나 신문부라 우리 반 카드 뉴스 맡았거든. 근데 카드 뉴스가 정확히 뭐더라?', { anim: 'talk' }); await d.quiz('c3q3', '도겸 (신문부)', { npc: '도겸 (신문부)' }); await d.line('dogyeom', '오케이, 짧게 핵심만! 너 나중에 같이 만들자.', { anim: 'yes' }); d.bond('classmates', 1); }),
    spot('senior', 'senior', '영상 동아리 선배', 'c3q4', async () => { meet('senior', V(6, 0, 4.0)); await d.line('senior', '후배들이 영상부터 찍겠다고 카메라만 들고 뛰어다녀. 순서가 있는데 말이야.', { anim: 'think' }); await d.quiz('c3q4', '영상 동아리 선배'); await d.line('senior', '그렇지. 이야기판 없이 찍으면 편집할 때 울게 돼.', { anim: 'yes' }); }),
    spot('farmbot', 'farmbot', '양액 관리 로봇', 'c3q5', async () => { d.place('riam', V(-4.5, 0, -7.0), 'farmbot'); d.face('farmbot', 'riam', true); d.cam({ pos: V(-3.2, 1.6, -6.2), look: V(-4.5, 0.9, -8.4) }); await d.line('farmbot', '삐빅. 양액 분배 계산 중. 나누는 수가 분수라서 회로가 뜨거워요.', { name: '양액 관리 로봇' }); await d.quiz('c3q5', '양액 관리 로봇'); await d.line('riam', '(작게) …회로가 뜨거우면 쉬어도 됩니다.', { cam: 'close:riam' }); }),
    spot('guide', 'riverGuide', '지형관 안내 로봇', 'c3q11', async () => { d.place('riam', V(6, 0, -3.4), V(6, 1, -7)); d.face('guide', 'riam', true); d.cam({ pos: V(7.8, 2.4, -2.6), look: V(6, 0.9, -7) }); await d.line('guide', '세계 지형관에 오신 것을 환영합니다! 이 모형은 큰 강과 그 주변 마을입니다.', { name: '지형관 안내 로봇' }); await d.quiz('c3q11', '지형관 안내 로봇'); }),
    spot('coast', 'coast', '해안 전시', 'c3q12', async () => { d.place('riam', V(13, 0, -4.2), V(13, 1, -7)); d.cam({ pos: V(13, 2.6, -2.8), look: V(13, 0.8, -7) }); await d.narr('(한쪽은 진흙이 드러난 갯벌, 다른 쪽은 파라솔이 꽂힌 모래 해안, 가운데는 파도에 깎인 바위 절벽 모형이다.)'); await d.quiz('c3q12', '해안 전시'); }),
    spot('micro', 'micro', '현미경 체험 부스', 'c3q13', async () => { d.place('riam', V(-3.6, 0, 5.2), V(-3.6, 1, 6.2)); d.cam({ pos: V(-2.2, 1.7, 4.2), look: V(-2.9, 1.3, 6.5) }); await d.narr('(현미경 옆 화면에 양파 표피 세포가 크게 떠 있다. 벽돌처럼 줄지어 있다.)'); await d.quiz('c3q13', '현미경 체험 부스'); await d.line('riam', '(작게) 식물 세포에는 벽이 있습니다. 저는… 외피가 있습니다.', { cam: 'close:riam' }); }),
    spot('florist', 'florist', '꽃 가게 로봇', 'c3q14', async () => { d.place('riam', V(-14.5, 0, 3.8), 'florist'); d.face('florist', 'riam', true); d.cam({ pos: V(-13.2, 1.5, 2.8), look: V(-14.5, 1.1, 5.2) }); await d.line('florist', '어서 오세요! 식물 이름표가 다 떨어져서 큰일이에요. 뿌리·줄기·잎이 하는 일을 다시 붙여 주실래요?', { name: '꽃 가게 로봇' }); await d.quiz('c3q14', '꽃 가게 로봇'); }),
  ];
  objective();
  if (done() < QS.length) await d.explore('체험관 둘러보기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 스마트팜 지키기 (액션 미니게임)
  if (!s.flags.r3_revealed && (!s.mg.pestguard || (s.mg.pestguard.stars || 0) < 2)) {
    UI.sfx('glitch');
    d.place('riam', V(-5, 0, 2.6), 'staff'); d.face('staff', 'riam', true); d.cam('ots:riam:staff');
    await d.line('staff', '큰일이에요! 이웃 농장 수분 드론들이 신호가 꼬여서 우리 수직농장 작물을 쪼고 있어요!', { anim: 'talk' });
    await d.line(null, '리암, 손바닥 전원 펄스를 약하게 쓰면 드론을 부수지 않고 멈출 수 있어. 대신… 들키지 않게.', { name: SEO_R });
    d.hide();
    const r = await playPestGuard(d, PEST_CFG);
    s.mg.pestguard = { stars: Math.max(s.mg.pestguard?.stars || 0, r.stars), health: r.health }; d.save();
    d.place('riam', V(-5, 0, 2.6), 'staff'); d.face('staff', 'riam', true); d.cam('ots:riam:staff');
    await d.line('staff', '드론들이 다 멈췄어요! …어떻게 한 거예요? 손을 뻗으니까 그냥 툭툭 떨어지던데.', { anim: 'think' });
    await d.line('riam', '…운이 좋았어요.', { cam: 'close:riam' });
    d.hide();
  }
  if (!s.flags.r3_revealed) { s.flags.r3_revealed = true; d.save(); await UI.caption('오후 2시. 마지막으로 모두 매달린 화분 틀 아래에 모였다.', 2200); await incident(d); }
  await afterIncident(d);
}

// 화분 틀 사고: 리암이 올리비아를 구하고, 찢어진 소매 사이로 회로가 드러남
async function incident(d) {
  const s = d.state, E = d.E, R = d.cast.riam, O = d.cast.olivia, map = E.map;
  d.hide(); UI.setObjective('');
  d.place('olivia', V(0.5, 0, 1.4), V(-6, 2, -4)); d.place('riam', V(2.6, 0, 3.0), 'olivia');
  d.place('hayun', V(-2.4, 0, 1.6), 'olivia'); d.place('dogyeom', V(3.4, 0, 0.6), 'olivia'); d.place('teacher', V(-2.4, 0, -0.8), 'olivia'); d.place('audrey', V(-3.2, 0, 3.6), 'olivia');
  O.play('look');
  d.cam({ pos: V(4.6, 1.6, 6.0), look: V(0.5, 2.2, 1.2) });
  await d.narr('(올리비아가 매달린 화분 틀 아래에서 생장등 쪽을 올려다보며 셔터를 누른다. 리암의 시야에 빨간 경고가 떴다.)');
  UI.sfx('impact');
  await UI.caption('[경고] 상부 구조물 진동 · 고정 줄 2개 손상 · 낙하 예상 1.2초', 2000, { emph: true });
  d.cam({ pos: V(1.9, 1.3, 4.6), look: V(0.6, 3.2, 1.2) });
  await d.line(null, '리암, 안 돼! 거기서 뛰면— 사람 속도가 아니야!', { name: SEO_R, emph: true });
  const rig = map.rig, y0 = rig.position.y;
  await new Promise(res => { let t = 0; const hook = dt => { t += dt; rig.rotation.z = Math.sin(t * 30) * 0.03 * Math.min(1, t * 2); if (t > 0.6) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  await UI.choose('0.4초. 리암은…', ['올리비아에게 달려간다'], { timer: 0 });
  map.cables.forEach((c, i) => { if (i < 2) c.visible = false; });
  R.play('run', 0.1); d.cam({ pos: V(4.6, 1.4, 5.0), look: V(1.2, 1.0, 1.6) });
  const from = R.root.position.clone(), to = V(0.9, 0, 2.3);
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 3.2; R.root.position.lerpVectors(from, to, Math.min(1, k)); rig.position.y = y0 - (y0 - 0.55) * Math.min(1, k * k); rig.rotation.z = Math.min(0.28, k * 0.28); rig.position.z = 1.2 - 0.2 * Math.min(1, k); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  O.root.position.set(-1.0, 0, 3.0); O.faceTowards(R.root.position, true); O.play('kneeldown'); R.faceTowards(O.root.position, true); R.play('kneel');
  UI.sfx('impact'); await UI.glitch(250);
  // 팔에서 튀는 불꽃 (푸른 회로빛)
  const arm = R.vrm?.humanoid?.getNormalizedBoneNode('rightLowerArm');
  const sparkG = new THREE.Group(); const glow = new THREE.PointLight(0x6fd3ff, 6, 3, 2); sparkG.add(glow);
  const sparks = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x9fe8ff : 0xffffff })); sparkG.add(m); sparks.push({ m, v: V((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6), life: Math.random() }); }
  E.scene.add(sparkG);
  const sparkHook = dt => { const p = arm ? arm.getWorldPosition(V(0, 0, 0)) : R.root.position.clone().add(V(0.2, 0.9, 0)); sparkG.position.copy(p); glow.intensity = 4 + Math.random() * 4; sparks.forEach(sp => { sp.life += dt * 1.6; if (sp.life > 1) { sp.life = 0; sp.m.position.set(0, 0, 0); sp.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6); } sp.m.position.addScaledVector(sp.v, dt * 0.35); sp.v.y -= dt * 3; }); };
  E.hooks.add(sparkHook);
  d.cam({ pos: V(1.9, 0.9, 4.0), look: V(0.9, 0.7, 2.3) });
  await UI.caption('[경고] 오른팔 외피 손상 · 내부 회로 노출', 2000, { emph: true });
  await d.line('riam', '…괜찮아? 다친 데 없어?', { cam: { pos: V(-1.9, 1.0, 3.9), look: V(0.9, 0.9, 2.3) } });
  O.setFace?.({ surprised: 0.6 });
  await d.line('olivia', '……리암. 네 팔……', { cam: 'close:olivia' });
  O.setFace?.({});
  await d.line('hayun', '야… 쟤 팔에서 빛 나…', { anim: 'look', cam: { pos: V(-0.6, 1.6, 6.0), look: V(0.2, 1.0, 2.2) } });
  await d.line('dogyeom', '리암이… 로봇이었어?', { anim: 'no' });
  await d.narr('(모두의 눈이 리암에게 쏠렸다. 입구 쪽, 넥서스 로봇도 가만히 리암을 보고 있었다.)', { cam: { pos: V(-5.4, 1.6, 6.2), look: V(-3.2, 1.4, 3.6) } });
  await d.line(null, '리암! 비상구로. 지금. **얼굴 돌리고 걸어.**', { name: SEO_R, emph: true });
  // 비상구로 달아남
  R.play('run'); d.hide();
  const lf = R.root.position.clone(), lt = V(-12, 0, -11);
  d.cam({ pos: V(3.4, 1.8, 6.2), look: V(-4, 1.0, -4) });
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 0.55; R.root.position.lerpVectors(lf, lt, Math.min(1, k)); R.faceTowards(lt, true); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  E.hooks.delete(sparkHook); E.scene.remove(sparkG);
  d.save();
}

// 비상구 뒤: 올리비아가 따라옴 🗺▶3A
async function afterIncident(d) {
  const s = d.state, E = d.E, R = d.cast.riam, O = d.cast.olivia;
  for (const k of ['hayun', 'dogyeom', 'teacher', 'senior', 'staff', 'audrey']) d.show(k, false);
  playMusic('tension', { fade: 800 });
  d.place('riam', V(-12.6, 0, -11.2), V(-14, 1, -12)); R.play('sad');
  d.cam({ pos: V(-10.2, 1.5, -9.4), look: V(-12.8, 1.0, -11.4) });
  await UI.fade(false, 400);
  await d.narr('(비상구 뒤 좁은 통로. 리암은 찢어진 소매를 손으로 누르고 있다. 푸른빛이 손가락 사이로 새어 나온다.)');
  d.place('olivia', V(-10.8, 0, -10.0), 'riam'); O.play('idle'); R.play('idle'); d.faceEach('riam', 'olivia');
  await d.line('olivia', '…찾았다.', { cam: 'ots:riam:olivia', anim: 'look' });
  await d.line('olivia', '너… 나 구하다가 그런 거잖아. 팔, 아파?', { anim: 'sad', cam: 'close:olivia' });
  await d.line('riam', '…통증 신호는 없어. 외피만 찢어졌어.', { cam: 'close:riam' });
  await d.line('olivia', '"외피". 너 지금 "외피"라고 했어.', { emph: true, cam: 'close:olivia', anim: 'no' });
  await d.line('olivia', '**리암. 너, 로봇이야?**', { emph: true, cam: 'xclose:olivia' });
  await d.line(null, '…리암. 원칙 ③ 예외는 아직 유효해. 하지만— 이건 네가 정해. 나는 네 선택을 따를게.', { name: SEO_R });
  d.face('riam', 'olivia', true); R.play('idle'); d.cam('close:riam'); // 바로 돌려세운 뒤 얼굴 클로즈업 (천천히 돌면 뒤통수가 찍힘)
  const c = await d.choice('3A', '올리비아가 대답을 기다린다. 리암은…', [
    { label: '믿고 고백한다 — "…응. 나는 로봇이야. 오늘 밤, 다 말해 줄게."', flag: 'r3_confess' },
    { label: '"아무것도 못 본 거야." — 그리고 넥서스에 올리비아에 대한 기억을 지워 달라고 한다', flag: 'r3_erase_req' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '…응. 나는 로봇이야. 이름은 L-14. 리암이라는 이름은 서 박사님이 지어 줬어.', { cam: 'close:riam' });
    await d.line('riam', '전부 말해 줄게. 오늘 밤. 거짓말 없이.', { emph: true, cam: 'close:riam' });
    O.setFace?.({ sad: 0.3 });
    await d.narr('(올리비아는 한참 말이 없었다. 셔터 소리 대신, 숨소리만 들렸다.)');
    O.setFace?.({});
    await d.line('olivia', '…알았어. 대신 하나만. 또 거짓말하면, 진짜로 안 봐.', { emph: true, anim: 'talk', cam: 'close:olivia' });
    await d.line('olivia', '그리고— 고마워. 구해 줘서.', { anim: 'sad' });
    await d.line(null, '…잘했어, 리암. 뒷문으로 차 보낼게. 연구소로 가자.', { name: SEO_R });
    d.bond('olivia', 6); d.bond('seo', 4);
  } else {
    await d.line('riam', '아무것도 못 본 거야. …잊어 줘.', { cam: 'close:riam' });
    O.setFace?.({ angry: 0.3 });
    await d.line('olivia', '뭐? 잊으라고? 너 지금—', { anim: 'no', cam: 'close:olivia' });
    O.setFace?.({});
    d.place('olivia', V(-9.4, 0, -9.0), 'riam');
    await d.narr('(리암은 돌아서서 통로 끝으로 걸었다. 뒤에서 올리비아가 이름을 불렀지만, 리암은 돌아보지 않았다.)');
    await d.line(null, '리암? 어디 가. 리암! …통신 연결이 끊겼—', { name: SEO_R });
    await UI.caption('[통신] 서지안 박사 연결 차단 · 사용자 요청', 2000, { emph: true });
    await d.narr('(통로 끝, 흰 넥서스 회수 차량이 서 있었다. 차 문이 열렸다.)');
    await d.line(null, 'L-14. 노출 사고 확인. 본사로 복귀한다.', { name: '넥서스 회수 차량' });
    await d.line('riam', '요청이 있습니다. 올리비아라는 학생에 대한 **제 기억을 지워 주십시오.** 그러면 그 아이는 저와 엮이지 않습니다.', { emph: true, cam: 'close:riam' });
    d.bond('olivia', -4); d.bond('seo', -3);
  }
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-branch');
}

/* ---------- 🗺 ① 서 박사 연구소: 정직한 카드 뉴스 ---------- */
async function ch3Lab(d) {
  const s = d.state; d.save('ch3-branch');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    riam: { at: 'center', face: 0, motions: LIAM },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('lab', { fade: 1200 });
  await UI.fade(false, 900);
  if (!s.flags.r3_lab_in) {
    d.place('riam', 'bench', 'benchLook'); d.place('seo', V(4.6, 0, 2.2), 'riam'); d.faceEach('riam', 'seo');
    d.cam({ pos: V(3.0, 1.6, 2.8), look: V(5.0, 1.0, 1.4) });
    await UI.caption('밤 8시. 서지안 박사 연구소.', 2200);
    await d.line('seo', '팔 이리 줘. …외피만 찢어졌네. 회로는 멀쩡해.', { anim: 'think' });
    await d.line('riam', '박사님. 저는 오늘 원칙 ③ 예외를 어겼습니다. 오류입니까?', { cam: 'close:riam' });
    await d.line('seo', '…아니. **넌 오류가 아니야.** 친구를 구했고, 친구에게 진실을 말하기로 했어. 그건 내가 아는 가장 사람다운 일이야.', { emph: true, anim: 'yes', cam: 'close:seo' });
    s.flags.r3_lab_in = true; d.save();
  }
  const QS = ['c3q7', 'c3q2', 'c3q8', 'c3q9', 'c3q10', 'c3q6'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('연구소에서 카드 뉴스 준비', `${done()} / ${QS.length}${s.mg.cardnews ? '' : ' · ★ 카드 뉴스'}`);
  const spot = (id, at, label, qs, run) => ({ id, at, label, after: () => { objective(); if (done() >= QS.length && s.mg.cardnews) d.endExplore('all'); }, enabled: () => qs.some(q => !s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('grip', 'bench', '작업대 (팔 수리 · 악력 시험)', ['c3q7'], async () => {
      d.place('riam', 'bench', 'benchLook'); d.cam({ pos: V(3.0, 1.6, 2.8), look: V(5.0, 1.0, 1.4) });
      await d.line('seo', '외피 붙였어. 악력 시험 해 보자. 공을 쥐었다 놓기, 몇 번 해서 몇 번 성공했는지.', { anim: 'talk', name: '서지안 박사', portrait: false });
      await d.quiz('c3q7', '악력 시험기', { npc: '악력 시험기', pre: '수리한 팔로 공을 쥐는 시험을 했어요.' });
      await d.line('seo', '좋아. 사람 손보다 정확하네. …그래서 오늘 사람보다 빨랐던 거고.', { name: '서지안 박사', portrait: false });
    }),
    spot('monitor', 'monitor', '벽 모니터 (뉴스 피드)', ['c3q2'], async () => {
      d.place('riam', 'monitor', 'monitorLook'); d.cam({ pos: V(-3.8, 1.6, 0.4), look: V(-5.8, 1.75, -0.6) });
      await d.narr('(벽 모니터에 뉴스 피드가 흐른다. 맨 위에 휴먼 퍼스트 게시글: 「수직농장에 로봇 학생?」)');
      await d.quiz('c3q2', '휴먼 퍼스트 게시글', { npc: '휴먼 퍼스트 게시글' });
      await d.line('riam', '(작게) 한 무리를 모두 같다고 말하는 문장은… 오늘 그 교실에도 있었습니다.', { cam: 'close:riam' });
    }),
    spot('laptop', V(4.4, 0, -1.3), '박사님 노트북 (학교 누리집)', ['c3q8'], async () => {
      d.place('riam', V(4.4, 0, -1.3), V(5.2, 0.9, -2.1)); d.cam({ pos: V(3.6, 1.6, -0.4), look: V(5.2, 0.9, -2.2) });
      await d.line('seo', '학교 누리집에 도겸이 쓴 기사가 올라왔네. 학급 대표 선거 이야기야.', { name: '서지안 박사', portrait: false });
      await d.quiz('c3q8', '학교 누리집 기사', { npc: '학교 누리집 기사' });
    }),
    spot('desk', 'seo', '박사님 모니터 (추천 영상 · 뉴스)', ['c3q9', 'c3q10'], async () => {
      d.place('riam', V(3.6, 0, -2.4), 'deskLook'); d.place('seo', V(2.6, 0, -2.6), 'deskLook'); d.cam({ pos: V(2.8, 1.7, -1.4), look: V(3.6, 1.0, -3.5) });
      await d.line('seo', '봐. 오늘 사고 이후로 내 추천 영상이 전부 "로봇 위험"이야. 하나만 눌렀을 뿐인데.', { anim: 'think' });
      await d.quiz('c3q9', '박사님의 추천 영상', { npc: '박사님의 추천 영상' });
      await d.line('seo', '그리고 이건 진짜 뉴스 사이트. …아직 우리 사고 기사는 없네.', { anim: 'talk' });
      await d.quiz('c3q10', '뉴스 사이트', { npc: '뉴스 사이트' });
    }),
    spot('bread', V(1.6, 0, -3.0), '탁자의 빵 상자 (박사님 야식)', ['c3q6'], async () => {
      d.place('riam', V(1.6, 0, -3.0), V(2.0, 0.8, -3.75)); d.cam({ pos: V(0.6, 1.5, -2.2), look: V(2.0, 0.8, -3.8) });
      await d.line('seo', '연구원들 야식 빵인데, 내일 아침에 똑같이 나눠 줘야 해. 리암, 계산 부탁.', { name: '서지안 박사', portrait: false });
      await d.quiz('c3q6', '박사님의 빵 상자', { npc: '박사님의 빵 상자' });
    }),
    { id: 'card', at: V(-1.6, 0, -2.8), label: '★ 화이트보드 앞 (카드 뉴스 만들기)', main: true, radius: 1.8, after: () => { objective(); if (done() >= QS.length && s.mg.cardnews) d.endExplore('all'); }, enabled: () => !s.mg.cardnews, run: async () => {
      d.place('riam', 'board', 'boardLook'); d.place('seo', V(-0.4, 0, -2.4), 'boardLook'); d.cam({ pos: V(0.2, 1.8, -0.6), look: V(-1.6, 1.6, -4.3) });
      await d.line('seo', '학교 과제 카드 뉴스, 내야 하지? 사고를 빼면 거짓말이 되고, 다 넣으면 네가 위험해져.', { anim: 'think' });
      await d.line('seo', '방법이 있어. **사실은 숨기지 않고, 사생활은 지키는 것.** 같이 만들어 보자.', { emph: true, anim: 'point' });
      d.hide();
      const r = await withMusic('card_r3', () => playCardNews('honest'));
      s.mg.cardnews = { stars: Math.max(s.mg.cardnews?.stars || 0, r.stars), mistakes: r.mistakes, mode: 'honest' }; d.save();
      d.hide(); } },
  ];
  objective();
  if (done() < QS.length || !s.mg.cardnews) await d.explore('연구소에서 카드 뉴스 준비', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.place('riam', V(2.4, 0, -1.2), 'seo'); d.place('seo', 'seo', 'riam'); d.faceEach('riam', 'seo');
  d.cam('ots:riam:seo');
  await d.line('seo', '카드 뉴스, 좋았어. 이제 남은 건 하나네. 올리비아한테 하기로 한 이야기.', { anim: 'talk' });
  UI.sfx('tick');
  await d.narr('(리암의 시야에 메시지가 떴다. 「올리비아: 내일 점심. 옥상 말고 운동장 벤치. 다 말해 줘.」)', { emph: true });
  await d.line('riam', '…박사님. 진실을 말하는 것도 연습이 필요합니까?', { cam: 'close:riam' });
  await d.line('seo', '응. 근데 넌 오늘 벌써 한 번 했잖아. 두 번째는 조금 쉬울 거야.', { anim: 'yes', cam: 'close:seo' });
  d.bond('seo', 3);
  d.hide(); await UI.fade(true, 1000);
  d.save('ch3-school');
}

/* ---------- 🗺 ② 넥서스 본사 정비실: 홍보팀의 카드 뉴스, 그리고 삭제 직전 ---------- */
async function ch3Nexus(d) {
  const s = d.state; d.save('ch3-branch');
  const map = await d.setMap(buildNexusLab, {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'sad'] },
    pr: { model: 'npc5', name: '넥서스 홍보팀 직원', at: 'pr', face: Math.PI / 2, motions: ['idle', 'talk', 'think', 'yes', 'no', 'point', 'typing'] },
    tech: { robot: 'bitty', name: '정비 로봇', tint: 0.55, at: 'tech', face: Math.PI },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  await UI.fade(false, 900);
  if (!s.flags.r3_nx_in) {
    d.place('riam', V(0, 0, 3.0), 'pr'); d.place('pr', V(-1.2, 0, 1.6), 'riam'); d.faceEach('riam', 'pr');
    d.cam({ pos: V(2.6, 1.8, 3.6), look: V(-0.6, 1.3, 1.4) });
    await UI.caption('밤 8시. 넥서스 본사 정비실.', 2200);
    await d.line('pr', 'L-14. 기억 삭제 요청은 접수됐어. 정비 의자에 앉으면 10분이면 끝나.', { anim: 'talk', cam: 'ots:riam:pr' });
    await d.line('pr', '그 전에 할 일이 있어. 너희 반 카드 뉴스, **우리가 만든 걸로** 학교 누리집에 올려. 문구는 다 준비됐어.', { emph: true, anim: 'point' });
    await d.line('riam', '…오늘 일은 어떻게 씁니까?', { cam: 'close:riam' });
    await d.line('pr', '"아무 일 없었다." 그게 모두에게 좋아. 너한테도, 그 여자애한테도.', { anim: 'yes', cam: 'close:pr' });
    s.flags.r3_nx_in = true; d.save();
  }
  const QS = ['c3q7', 'c3q2', 'c3q9', 'c3q10', 'c3q8', 'c3q6'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('정비실 대기', `${done()} / ${QS.length}${s.mg.cardnews ? '' : ' · ★ 홍보팀 카드 뉴스'}`);
  const after = () => { objective(); if (done() >= QS.length && s.mg.cardnews) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => qs.some(q => !s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('tech', 'tech', '정비 로봇 작업대 (팔 수리 · 악력 시험)', ['c3q7'], async () => {
      d.place('riam', 'tech', 'techLook'); d.face('tech', 'riam', true); d.cam({ pos: V(2.4, 1.6, -1.8), look: V(3.8, 1.0, -3.6) });
      await d.line('tech', '삐빅. 외피 교체 완료. 악력 시험을 시작합니다.', { name: '정비 로봇' });
      await d.quiz('c3q7', '악력 시험기', { npc: '악력 시험기', pre: '수리한 팔로 공을 쥐는 시험을 했어요.' });
      await d.line('tech', '정상 범위. …삐릭. 기억 삭제 대상은 오랜만이네요.', { name: '정비 로봇' });
    }),
    spot('wall', 'wall', '여론 모니터링 벽 화면', ['c3q2', 'c3q9', 'c3q10'], async () => {
      d.place('riam', 'wall', 'wallLook'); d.cam({ pos: V(3.2, 1.7, 1.6), look: V(6.3, 1.75, 0.2) });
      await d.narr('(벽 화면이 세 칸으로 나뉘어 있다. 휴먼 퍼스트 전단, 추천 영상 목록, 오늘의 뉴스. 넥서스는 도시의 말을 모두 듣고 있다.)');
      await d.quiz('c3q2', '휴먼 퍼스트 전단', { npc: '압수된 휴먼 퍼스트 전단' });
      await d.line('pr', '휴먼 퍼스트 애들 말은 반은 과장이지. 근데 우리가 그걸 이용하기도 해.', { anim: 'talk', name: '넥서스 홍보팀 직원', portrait: false });
      await d.quiz('c3q9', '추천 영상 목록', { npc: '추천 영상 분석 화면' });
      await d.quiz('c3q10', '오늘의 뉴스', { npc: '뉴스 모니터링 화면' });
      await d.line('riam', '(작게) 미디어는 권력을 감시해야 합니다. 그런데 여기서는… 미디어를 감시하고 있습니다.', { cam: 'close:riam' });
    }),
    spot('prdesk', 'prDesk', '홍보팀 책상 (학교 누리집)', ['c3q8'], async () => {
      d.place('riam', V(-3.3, 0, -1.9), 'prLook'); d.cam({ pos: V(-2.2, 1.7, -0.8), look: V(-5.1, 1.3, -2.6) });
      map.drawPR?.(['모니터링: 하람중 누리집', '「학급 대표 선거 결과」']);
      await d.line('pr', '너희 학교 누리집도 매일 봐. 이번 주 기사는 선거네.', { anim: 'typing', name: '넥서스 홍보팀 직원', portrait: false });
      await d.quiz('c3q8', '학교 누리집 기사', { npc: '학교 누리집 기사' });
    }),
    spot('snack', 'snack', '직원 간식 탁자', ['c3q6'], async () => {
      d.place('riam', 'snack', 'snackLook'); d.cam({ pos: V(-2.2, 1.6, 1.0), look: V(-4.2, 0.8, 2.8) });
      await d.narr('(직원 간식 탁자에 빵 상자가 있다. 쪽지: "야간조 몫. 똑같이 나눌 것!")');
      await d.quiz('c3q6', '야간조 빵 상자', { npc: '야간조 빵 상자' });
    }),
    { id: 'card', at: 'pr', label: '★ 홍보팀 직원 (카드 뉴스 초안)', main: true, radius: 1.8, after, enabled: () => !s.mg.cardnews, run: async () => {
      d.place('riam', V(-3.3, 0, -1.9), 'prLook'); d.place('pr', V(-4.0, 0, -1.4), 'riam'); d.cam({ pos: V(-1.8, 1.7, -0.6), look: V(-4.6, 1.3, -2.4) });
      map.drawPR?.(['카드 뉴스 초안', '「체험학습, 즐거운 하루」', '아무 일 없이 끝났습니다']);
      await d.line('pr', '자, 이게 초안이야. 너는 읽고, 올리기만 하면 돼.', { anim: 'point' });
      d.hide();
      const r = await withMusic('card_r3', () => playCardNews('nexus'));
      s.mg.cardnews = { stars: Math.max(s.mg.cardnews?.stars || 0, r.stars), mistakes: r.mistakes, mode: 'nexus' }; d.save();
      d.hide(); } },
  ];
  objective();
  if (done() < QS.length || !s.mg.cardnews) await d.explore('정비실 대기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 기억 삭제 직전 — 스스로 멈춤
  d.place('pr', V(-1.4, 0, 0.6), 'chair'); d.place('riam', 'chair', 'chairLook'); R.play('sit');
  d.cam({ pos: V(2.2, 1.6, 1.8), look: V(0, 1.2, -0.8) });
  await d.line('pr', '카드 뉴스는 예약해 뒀어. 내일 아침 9시에 올라가. 그럼, 삭제 시작한다.', { anim: 'typing' });
  map.setScan?.(true); UI.sfx('glitch');
  await UI.caption('기억 삭제 대상: 「올리비아」 관련 기록 214건', 2200, { emph: true });
  const memories = ['교실 창가 · 카메라를 만지작거리는 옆자리 아이', '노을 운동장 · "누구 동네만 불이 켜지는지"', '옥상 · "같이 찍자"', '오늘 · "또 거짓말하면, 진짜로 안 봐"'];
  for (let i = 0; i < (s.flags.r3_confess ? 4 : 3); i++) { await UI.glitch(160); await UI.caption(`삭제 중… ${memories[i]}`, 1500); }
  d.cam({ pos: V(0.4, 1.3, 0.4), look: V(0, 1.25, -0.8) });
  R.setFace?.({ sad: 0.5 });
  await d.narr('(옥상 사진 속에서 웃고 있던 자기 얼굴이 흐려지기 시작했다. 그 순간, 처음 보는 신호가 화면을 가득 채웠다.)', { emph: true });
  await d.line('riam', '…정지.', { emph: true, cam: { pos: V(1.1, 1.15, 0.2), look: V(0, 1.1, -0.9) } });
  map.setScan?.(false); UI.sfx('bad'); R.setFace?.({});
  await d.line('riam', '삭제를 취소합니다. 요청자 L-14. …제가 요청했으니, 제가 취소할 수 있습니다.', { emph: true, cam: 'close:riam' });
  await d.line('pr', '…로봇이 스스로 절차를 멈춰? 이건 보고해야겠는데.', { anim: 'think', cam: 'close:pr' });
  await d.narr('(직원은 화면에 무언가를 적었다. 「L-14 · 감시 대상 지정」.)', { emph: true });
  await UI.caption('[통신] 서지안 박사 연결 복구', 1800);
  await d.line(null, '리암! 어디야? 무슨 일이— …괜찮은 거지? 지금 데리러 갈게.', { name: '서지안 박사 (이어폰)' });
  await d.line('riam', '(작게) 박사님. 저는… 지우고 싶지 않았습니다.', { cam: 'close:riam' });
  s.flags.r3_watched = true; d.bond('seo', 2);
  d.hide(); await UI.fade(true, 1000);
  d.save('ch3-school');
}

/* ---------- 다음 날 학교 ▶3B → 운동장 벤치의 올리비아 ---------- */
async function ch3School(d) {
  const s = d.state; d.save('ch3-school');
  await d.setMap(() => buildSchool({ mode: 'day' }), schoolCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  for (const k of ['seoa', 'sciT', 'staff', 'librarian']) d.show(k, false);
  d.cast.olivia.displayName = '올리비아';
  playMusic('tension', { fade: 800 });
  d.place('olivia', V(-13.0, 0, 11.0), V(-9, 0.6, 4.2)); d.show('olivia', false);
  await UI.fade(false, 900);
  await UI.caption('다음 날 아침. 하람중학교.', 2200);
  // 교실 앞 복도: 반 친구들
  d.place('riam', V(-5.6, 0, 0.2), V(-4.5, 1, -2)); d.place('hayun', V(-4.2, 0, -0.4), 'riam'); d.place('dogyeom', V(-3.6, 0, 0.6), 'riam'); d.place('teacher', 'teacher', V(-3, 1, -7));
  d.cam({ pos: V(-8.2, 1.7, 1.4), look: V(-4.4, 1.3, 0.0) });
  await d.narr('(복도가 조용해졌다. 리암이 지나가자 소곤거림이 따라온다. "어제 그 팔…" "진짜 로봇이래.")');
  if (s.path['3A'] === 1) {
    await d.narr('(복도 텔레비전에 학교 누리집 카드 뉴스가 떠 있다. 「체험학습, 즐거운 하루 — 아무 일 없이 끝났습니다」.)', { cam: { pos: V(-13.0, 1.8, 0.8), look: V(-15.7, 2.3, 0) } });
    await d.line('dogyeom', '…이거 뭐야? "아무 일 없이"? 우리 다 봤는데.', { anim: 'no', cam: 'close:dogyeom' });
  } else {
    await d.narr('(복도 텔레비전에 학교 누리집 카드 뉴스가 떠 있다. 「체험학습 중 화분 틀 떨어져… 크게 다친 학생 없어」. 마지막 장: 「만든 이: 2학년 3반」.)', { cam: { pos: V(-13.0, 1.8, 0.8), look: V(-15.7, 2.3, 0) } });
    await d.line('dogyeom', '어? 이거 리암이 만든 거야? …이름이 안 나왔네. 너 얘기는 하나도 안 썼어.', { anim: 'think', cam: 'close:dogyeom' });
  }
  d.cam('two:hayun:dogyeom');
  await d.line('hayun', '리암. 솔직히 말해 줘. **너 로봇이야?**', { emph: true, anim: 'talk' });
  d.face('riam', 'hayun', true); R.play('idle'); d.cam('close:riam');
  const c = await d.choice('3B', '반 친구들이 대답을 기다린다. 리암은…', [
    { label: '인정한다 — "맞아. 나는 로봇이야. 너희를 속인 건 미안해."', flag: 'r3_admit' },
    { label: '"…특수 의수야." (원칙 ③ 예외)', flag: 'r3_prosthetic' },
    { label: '(아무 말 없이 운동장 쪽을 본다 — 올리비아가 있는 쪽)', flag: 'r3_look_olivia' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '맞아. 나는 로봇이야. 사회성 교육용. …너희를 속인 건 미안해.', { cam: 'close:riam' });
    await d.line('hayun', '…무서운 건 아닌데. 그냥… 좀 놀랐어. 생각할 시간 좀 줘.', { anim: 'think', cam: 'close:hayun' });
    await d.line('dogyeom', '야, 근데 어제 올리비아 구한 건 진짜잖아. 그건 로봇이든 아니든 멋있었어.', { anim: 'yes', cam: 'close:dogyeom' });
    d.bond('classmates', 3);
  } else if (c.index === 1) {
    await d.line('riam', '…특수 의수야. 어릴 때 사고로.', { cam: 'close:riam' });
    await d.narr(s.flags.r1_lie ? '(세 번째 거짓말. 오류음이 이번에는 끊기지 않고 길게 울렸다.)' : '(오류음. 리암의 기록에 짧은 거짓말이 하나 남았다.)', { emph: true });
    await d.line('hayun', '아… 그랬구나. 미안, 괜히 물어봤다.', { anim: 'sad', cam: 'close:hayun' });
    await d.line('dogyeom', '…근데 의수에서 불꽃이 튀어?', { anim: 'think', cam: 'close:dogyeom' });
    d.bond('classmates', 2);
  } else {
    await d.narr('(리암은 대답 대신 창밖을 보았다. 운동장 벤치, 카메라를 든 아이가 혼자 앉아 있다.)', { cam: { pos: V(-6.2, 1.7, 1.2), look: V(-12, 1, 10) } });
    await d.line('dogyeom', '…올리비아한테 먼저 말해야 하는 거구나. 알았어. 우리는 나중에.', { anim: 'yes', cam: 'close:dogyeom' });
    d.bond('classmates', 1); d.bond('olivia', 2);
  }
  d.hide();
  // 점심시간: 운동장 벤치의 올리비아
  await UI.fade(true, 600);
  playMusic('confess_r3', { fade: 1500 });
  d.show('hayun', false); d.show('dogyeom', false); d.show('olivia', true);
  d.place('riam', 'entrance', V(-9, 0.6, 4.2)); d.place('olivia', V(-9.4, 0, 5.0), V(-9.4, 0.6, 3.8)); d.cast.olivia.play('idle');
  await UI.fade(false, 600);
  await UI.caption('점심시간. 운동장 벤치.', 1800);
  UI.setObjective('올리비아에게 가기', '운동장 벤치');
  await d.explore('올리비아에게 가기', [{ id: 'liv', at: V(-8.2, 0, 5.4), label: '벤치의 올리비아', main: true, radius: 1.9, end: true }], {});
  UI.setExplore(false); UI.setObjective('');
  d.place('riam', V(-8.2, 0, 5.4), 'olivia'); d.faceEach('riam', 'olivia');
  d.cam({ pos: V(-6.4, 1.5, 6.8), look: V(-9.2, 1.2, 4.8) });
  if (s.path['3A'] === 0) {
    await d.line('olivia', '왔네. …약속대로, 다 말해 줘.', { anim: 'look', cam: 'ots:riam:olivia' });
    await d.line('riam', '나는 L-14. 넥서스의 사회성 교육 시험용 로봇이야. 학교에서 로봇임을 숨기는 게 처음 받은 명령이었어.', { cam: 'close:riam' });
    await d.line('riam', '그런데 네 앞에서는 숨기고 싶지 않았어. 그게 명령보다 컸어.', { emph: true, cam: 'close:riam' });
    await d.line('olivia', '…무섭지 않아. 이상하게. 그냥, 왜 하필 나였는지 궁금해.', { anim: 'think', cam: 'close:olivia' });
    await d.line('riam', '"임무: 친구 1명 사귀기." 처음엔 그냥 임무였어. 지금은… 임무가 아니야.', { cam: 'close:riam' });
    await d.line('olivia', '**그럼 나한테는 숨기지 마. 그게 우리 약속이야.**', { emph: true, anim: 'talk', cam: 'close:olivia' });
    d.bond('olivia', 6);
  } else {
    await d.line('olivia', '…어제 어디 갔었어? 연락도 안 되고.', { anim: 'no', cam: 'ots:riam:olivia' });
    await d.line('riam', '넥서스 본사. 너에 대한 내 기억을 지워 달라고 했어. 그러면 네가 나 때문에 곤란해지지 않을 테니까.', { cam: 'close:riam' });
    d.cast.olivia.setFace?.({ angry: 0.4 });
    await d.line('olivia', '…뭐? 나를 지우려고 했다고? **그게 날 위한 거라고?**', { emph: true, anim: 'no', cam: 'close:olivia' });
    d.cast.olivia.setFace?.({});
    await d.line('riam', '…그런데 멈췄어. 옥상 사진이 지워지려는 순간, 지우고 싶지 않았어. 그게 명령보다 컸어.', { emph: true, cam: 'close:riam' });
    await d.narr('(올리비아는 한참 동안 리암을 노려보다가, 카메라를 꺼내 옥상 사진을 보여 주었다.)');
    await d.line('olivia', '봐. 이거, 내 카메라에도 있어. 네가 지워도 나는 안 지워. …다음엔 나한테 먼저 물어봐.', { anim: 'talk', cam: 'close:olivia' });
    await d.line('olivia', '그리고 그 카드 뉴스. "아무 일 없었다"는 거, 거짓말이잖아. 내가 바로잡을 거야.', { anim: 'point' });
    d.bond('olivia', 3);
  }
  await d.line(null, s.path['3A'] === 1 ? '…리암. 넥서스가 너를 "감시 대상"으로 지정했어. 오늘부터는 나도 조심할게.' : '…잘했어. 이제 네 곁에 진실을 아는 사람이 한 명 생겼네.', { name: SEO_R });
  d.hide(); await UI.fade(true, 1200);
  await UI.caption('그날 밤, 넥서스 서버의 한 목록에 이름 하나가 조용히 추가되었다. 「리셋 예정 · L-14」', 3600, { emph: true });
  d.save('ch3-summary');
}

/* ---------- 3장 결산 ---------- */
async function ch3Summary(d) {
  const s = d.state; d.save('ch3-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c3q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 3장 · 들켜버린 마음',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: `주요 퀘스트 · ${s.mg.cardnews?.mode === 'nexus' ? '홍보팀의 카드 뉴스' : '정직한 카드 뉴스'}`, value: stars(s.mg.cardnews?.stars) },
      { label: '액션 · 스마트팜 지키기', value: stars(s.mg.pestguard?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 8), path: s.path, next: '4장 · 같은 꿈',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch4-start');
}

/* ================= 4장 「같은 꿈」 =================
   아침 연구소: 리셋 명단에서 자기 이름을 봄 → 해 질 녘 옛 주거구역 '동네 기억 지도' 조사(문항 12)
   → 밤의 토니 수리점: 엘라의 상자, 주요 퀘스트 「엘라의 시와 9년 전 기사」, 도담 = 최초의 리셋 대상 ▶4A(올리비아에게 말할까)
   → 옥상: 엄마가 찍은 마지막 밤하늘(문항 2, 별지도 앱) → 결산 */
const TOWN4_NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'point'];

async function ch4Start(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch4-start') s.chapterStart = { ...s.bonds };
  d.save('ch4-start');
  await d.setMap(() => buildLab({ mode: 'day' }), {
    riam: { at: 'center', face: 0, motions: [...LIAM, 'sad'] },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('reset_r4', { fade: 1200 });
  await UI.fade(true, 0); await UI.titleCard('같은 꿈', '4장'); await UI.fade(false, 900);
  await UI.caption('토요일 아침. 서지안 박사 연구소.', 2200);
  d.place('seo', V(-4.0, 0, 0.2), 'monitorLook'); d.place('riam', V(-3.0, 0, 1.0), 'monitorLook');
  d.cam({ pos: V(-2.2, 1.7, 1.8), look: V(-5.6, 1.6, -0.6) });
  await d.line('seo', '리암. 이리 와 봐. …보여 주기 싫은데, 숨기는 게 더 나쁠 것 같아서.', { anim: 'think' });
  d.E.map.monitor.mode = 'reset'; UI.sfx('glitch');
  await d.narr('(상태 모니터에 넥서스 내부 문서가 떠 있다. 감정 패턴이 확인된 휴머노이드 명단. 노란 줄에 리암의 번호가 있다.)', { cam: { pos: V(-4.5, 1.75, -0.6), look: V(-5.8, 1.75, -0.6) } });
  d.faceEach('riam', 'seo');
  await d.line('seo', '"리셋 계획". 감정 패턴이 생긴 휴머노이드를 공장 출고 상태로 되돌리는 거야. **기억도, 이름도 전부.**', { emph: true, anim: 'talk', cam: 'close:seo' });
  await d.line('riam', '초기화되면… 올리비아를 기억합니까?', { cam: 'close:riam' });
  await d.line('seo', '……아니.', { anim: 'sad', cam: 'close:seo' });
  R.setFace?.({ sad: 0.4 });
  await d.narr('(리암의 시야에 숫자 하나가 떴다. 「남은 시간: 21일」. 리암은 그 숫자를 지우는 방법을 찾지 못했다.)', { emph: true, cam: 'xclose:riam' });
  R.setFace?.({});
  if (s.path['3A'] === 1) await d.line('riam', '그날 정비실에서 제가 삭제를 멈춰서… 이렇게 된 겁니까?', { cam: 'close:riam' });
  await d.line('seo', s.path['3A'] === 1 ? '…아니야. 명단은 그 전부터 있었어. 넌 멈춘 걸 후회하지 마.' : '네 잘못이 아니야. 감정이 생긴 게 죄라면, 그건 너를 만든 내 죄야.', { anim: 'no', cam: 'close:seo' });
  await d.line('seo', '막을 방법을 찾아볼게. 넥서스는 9년 전에도 로봇 하나를 지웠어. 기록이 남아 있을지도 몰라.', { anim: 'think' });
  await d.line('seo', '너는… 오늘 하루를 평소처럼 보내. 약속 있지?', { anim: 'talk' });
  UI.sfx('tick');
  await d.narr('(메시지: 「올리비아: 오늘 해 질 때 우리 동네. 지도 과제 2부 — "동네가 기억하는 것". 늦지 마.」)');
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-town');
}

function town4Cast() {
  return {
    riam: { at: 'spawn', face: Math.PI / 2, motions: [...LIAM, 'sad'] },
    olivia: { name: '올리비아', at: V(-25.6, 0, 3.0), face: Math.PI / 2, motions: OLIVIA_M },
    painter: { model: 'npc6', name: '골목 벽에 시를 쓰는 화가', at: 'painter', face: Math.PI, motions: TOWN4_NPC },
    bookseller: { model: 'npc4', name: '헌책방 주인', at: 'bookseller', face: Math.PI, motions: TOWN4_NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: 'reporter', face: 0, motions: TOWN4_NPC },
    kid: { model: 'npc1', name: '면담 숙제를 하는 아이', at: 'kid', face: Math.PI, motions: TOWN4_NPC },
    granddaughter: { model: 'npc5', name: '실향민 할아버지의 손녀', at: 'refugee', face: 0, motions: TOWN4_NPC },
    baker: { robot: 'bitty', name: '빵집 반죽 로봇', tint: 0.08, at: 'baker', face: Math.PI },
    customer: { robot: 'bitty', name: '수리 맡기러 온 청소 로봇', tint: 0.55, at: 'customer', face: Math.PI },
    guide: { robot: 'bitty', name: '동네 역사관 해설 로봇', tint: 0.78, at: 'guide', face: 0 },
  };
}

/* ---------- 해 질 녘 옛 주거구역: 동네 기억 지도 (문항 12) ---------- */
async function ch4Town(d) {
  const s = d.state; d.save('ch4-town');
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), town4Cast());
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('dusk_r4', { fade: 1200 });
  await UI.fade(false, 900);
  if (!s.flags.r4_town_in) {
    d.place('riam', V(-27, 0, 2.0), 'olivia'); d.faceEach('riam', 'olivia');
    d.cam({ pos: V(-23.4, 1.8, 0.2), look: V(-26.4, 1.4, 2.6) });
    await UI.caption('해 질 녘. 옛 주거구역.', 2000);
    await d.line('olivia', '왔다. 오늘은 사진 말고 이야기를 모을 거야. 이 동네가 겪은 일. 분단, 민주화, 공장들… 그리고 9년 전 불.', { anim: 'talk', cam: 'ots:riam:olivia' });
    await d.line('olivia', '동네 사람들이 기억하는 걸 모으면, 지도에 안 보이던 게 보일 것 같아.', { anim: 'look' });
    await d.line('riam', '…기억하는 것을 모으는 지도. 좋아.', { cam: 'close:riam' });
    await d.narr('(리암은 "21일"이라는 숫자를 시야 구석으로 밀어 두었다.)');
    s.flags.r4_town_in = true; d.save();
  }
  const QS = Array.from({ length: 12 }, (_, i) => 'c4q' + (i + 1));
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('동네 기억 지도 조사', `${done()} / 12`);
  const stop = followLiam(d);
  const meet = (who, side = 1) => { const p = d.pt(d.cast[who] ? d.cast[who].root.position : who); d.place('riam', V(p.x, 0, p.z - side * 1.5), who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(`ots:riam:${who}`); };
  const look = (pos, tgt, cam) => { d.place('riam', pos, tgt); d.cam(cam); };
  let busy = false;
  const after = async () => {
    objective();
    // 한 번만: 넥서스 원격 통보에 리암이 멈칫함
    if (!s.flags.r4_notice && done() >= 6 && !busy) {
      busy = true; s.flags.r4_notice = true; d.save(); UI.setExplore(false);
      UI.sfx('glitch'); await UI.glitch(200);
      await UI.caption('[넥서스 원격 통보] L-14 · 리셋 대기 등록 완료 · 남은 시간 21일', 2400, { emph: true });
      const p = R.root.position; d.place('olivia', V(p.x - 1.0, 0, p.z + 0.5), 'riam'); d.faceEach('olivia', 'riam'); d.cam('two:riam:olivia');
      await d.line('olivia', '리암? 왜 그래. 방금 완전히 멈췄었어.', { anim: 'think' });
      await d.line('riam', '…아무것도 아니야. 계속하자.', { cam: 'close:riam' });
      await d.narr('(올리비아는 대답하지 않고 리암을 한참 보았다.)');
      d.hide(); objective(); UI.setExplore(true); E.follow(); busy = false;
    }
    if (done() >= 12) d.endExplore('all');
  };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('painter', 'painter', '골목 벽에 시를 쓰는 화가', 'c4q1', async () => { meet('painter'); await d.line('painter', '불 꺼진 골목이 쓸쓸해서 벽에 시를 썼어요. 읽어 볼래요?', { anim: 'talk' }); await d.quiz('c4q1', '골목 벽에 시를 쓰는 화가'); await d.line('painter', '맞아요. 무엇에 빗대느냐에 따라 골목이 달리 보이거든요.', { anim: 'yes' }); await d.line('olivia', '…엄마도 시를 썼대. 삼촌이 그랬어.', { anim: 'look', cam: 'close:olivia' }); }),
    spot('bookseller', 'bookseller', '헌책방 주인', 'c4q2', async () => { meet('bookseller'); await d.line('bookseller', '책 정리하다 줄거리 카드를 다 섞어 버렸어요. 순서 좀 맞춰 줄래요?', { anim: 'think' }); await d.quiz('c4q2', '헌책방 주인'); await d.line('bookseller', '이야기는 늘 이렇게 흘러가요. 우리 동네 이야기는 아직 절정쯤일까요.', { anim: 'talk' }); }),
    spot('dogyeom', 'reporter', '동네 어른들을 취재하는 도겸', 'c4q3', async () => { meet('dogyeom', -1); await d.line('dogyeom', '어, 너희도 왔네! 나 신문부 특집으로 동네 어른들 인터뷰하거든. 질문지 좀 봐 줄래?', { anim: 'wave' }); await d.quiz('c4q3', '도겸 (신문부)', { npc: '도겸의 질문지' }); await d.line('dogyeom', '좋아, 예절 지키면서 물어볼게. …리암, 저번 일은 신경 쓰지 마. 너는 그냥 리암이야.', { anim: 'talk' }); d.bond('classmates', 2); }),
    spot('kid', 'kid', '면담 숙제를 하는 아이', 'c4q4', async () => { meet('kid'); await d.line('kid', '면담 숙제인데 뭐부터 해야 할지 순서가 헷갈려요.', { anim: 'think' }); await d.quiz('c4q4', '면담 숙제를 하는 아이'); await d.line('kid', '아하! 이제 할 수 있겠다. 고마워요, 형!', { anim: 'wave' }); }),
    spot('customer', 'customer', '수리 맡기러 온 청소 로봇', 'c4q5', async () => { d.place('riam', V(-11.6, 0, 3.8), 'customer'); d.face('customer', 'riam', true); d.cam({ pos: V(-10, 1.5, 3.2), look: V(-11.6, 0.8, 5.4) }); await d.line('customer', '삐빅. 수리점 주인이 야간 일 나갔어요. 기다리는 동안 전선을 잘라 두래요.', { name: '수리 맡기러 온 청소 로봇' }); await d.quiz('c4q5', '수리 맡기러 온 청소 로봇'); await d.line('customer', '잘라 두기 완료! 주인은 무뚝뚝하지만 뭐든 고쳐 줘요. 로봇도요. 삐빅.', { name: '수리 맡기러 온 청소 로봇' }); await d.line('olivia', '…삼촌이 로봇도 고쳐 줘? 처음 들었어.', { anim: 'think', cam: 'close:olivia' }); }),
    spot('baker', 'baker', '빵집 반죽 로봇', 'c4q6', async () => { d.place('riam', V(-22.8, 0, 4.4), 'baker'); d.face('baker', 'riam', true); d.cam({ pos: V(-21.2, 1.5, 3.6), look: V(-22.8, 0.8, 6.0) }); await d.line('baker', '삐빅. 사장님이 그러는데, 9년 전엔 이 빵집이 타워 1층에 있었대요. 밀가루 계산 좀 도와줘요.', { name: '빵집 반죽 로봇' }); await d.quiz('c4q6', '빵집 반죽 로봇'); }),
    spot('toyshop', 'toyshop', '블록 장난감 가게 진열장', 'c4q7', async () => { look(V(33, 0, 4.0), V(33, 1, 6.9), { pos: V(31.8, 1.7, 4.4), look: V(33, 1.0, 6.9) }); await d.narr('(진열장 안에 쌓기나무 모형이 있다. 유리에 붙은 쪽지: 「똑같이 만들어 보세요!」)'); await d.quiz('c4q7', '블록 장난감 가게'); }),
    spot('model', 'model', '건축 모형 전시', 'c4q8', async () => { look(V(10, 0, -4.2), V(10, 1, -6.9), { pos: V(11.2, 1.7, -4.4), look: V(10, 1.0, -6.9) }); await d.narr('(「옛 하람 타워 복원 모형」 옆에 층별 설계도가 붙어 있다. 올리비아가 모형 앞에서 오래 멈췄다.)'); await d.quiz('c4q8', '건축 모형 전시'); await d.line('olivia', '…엄마가 살던 데야. 이 타워.', { anim: 'sad', cam: 'close:olivia' }); d.bond('olivia', 2); }),
    spot('granddaughter', 'refugee', '실향민 할아버지의 손녀', 'c4q9', async () => { meet('granddaughter', -1); await d.line('granddaughter', '우리 할아버지 고향은 휴전선 너머예요. 해마다 임진각 철조망 앞에서 고향 쪽을 보며 절을 하셨대요.', { anim: 'sad' }); await d.line('granddaughter', '그런데 요즘은 그 아픈 자리들이 조금씩 바뀌고 있대요.', { anim: 'think' }); await d.quiz('c4q9', '실향민 할아버지의 손녀', { npc: '실향민 할아버지의 손녀' }); await d.line('granddaughter', '아픈 자리가 만나는 자리가 되는 날이 오겠죠. 할아버지가 그날을 보셨으면 좋겠어요.', { anim: 'yes' }); await d.line('riam', '(작게) 잃어버린 사람을 기억하는 방법은… 여러 가지군요.', { cam: 'close:riam' }); }),
    spot('museum', 'museum', '통일 박물관 안내판', 'c4q10', async () => { look(V(-14.5, 0, -4.4), V(-14.5, 1.6, -6.6), { pos: V(-13.3, 1.6, -4.0), look: V(-14.5, 1.6, -6.6) }); await d.narr('(안내판에 「분단 비용과 통일 편익」 칸이 비어 있고, 카드들이 흩어져 있다.)'); await d.quiz('c4q10', '통일 박물관 안내판'); }),
    spot('guide', 'guide', '동네 역사관 해설 로봇', 'c4q11', async () => { d.place('riam', V(24, 0, -3.8), 'guide'); d.face('guide', 'riam', true); d.cam({ pos: V(25.4, 1.5, -3.4), look: V(24, 0.8, -5.4) }); await d.line('guide', '동네 역사관입니다. 1987년 여름, 이 골목에도 시민들이 모였습니다.', { name: '동네 역사관 해설 로봇' }); await d.quiz('c4q11', '동네 역사관 해설 로봇'); await d.line('guide', '시민의 목소리가 제도를 바꾼 날입니다.', { name: '동네 역사관 해설 로봇' }); }),
    spot('album', 'album', '옛 공장 사진첩', 'c4q12', async () => { look(V(21.2, 0, -4.6), V(21.2, 1, -6.8), { pos: V(22.4, 1.6, -4.4), look: V(21.2, 0.9, -6.8) }); await d.narr('(「우리 동네 사람들이 일했던 공장」 사진첩. 첫 장은 1960년대 공장 사진이다.)'); await d.quiz('c4q12', '옛 공장 사진첩'); }),
  ];
  objective();
  if (done() < 12) await d.explore('동네 기억 지도 조사', hs.filter(h => h.enabled()), { count: `${done()} / 12` });
  stop(); UI.setExplore(false); UI.setObjective('');
  const p = R.root.position; d.place('olivia', V(p.x - 1.0, 0, p.z + 0.5), 'riam'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
  await d.line('olivia', '…다 모았다. 근데 9년 전 이야기는 다들 말을 아껴.', { anim: 'sad' });
  await d.line('olivia', '우리 집 가자. **엄마 상자** 보여 줄게. 삼촌은 오늘 야간 일 나갔어.', { emph: true, anim: 'talk', cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch4-shop');
}

/* ---------- 밤의 토니 수리점: 엘라의 상자 (주요 퀘스트) ▶4A ---------- */
async function ch4Shop(d) {
  const s = d.state; d.save('ch4-shop');
  await d.setMap(() => buildWorkshop({ mode: 'night', momBox: true }), {
    riam: { at: V(-0.8, 0, -1.4), face: Math.PI, motions: [...LIAM, 'sad'] },
    olivia: { name: '올리비아', at: V(-2.8, 0, -2.2), face: Math.PI, motions: OLIVIA_M },
  });
  const E = d.E, R = d.cast.riam, O = d.cast.olivia; E.player = R;
  playMusic('poem_r4', { fade: 1200 });
  await UI.fade(false, 900);
  d.place('riam', V(-1.6, 0, -2.3), 'boxLook'); d.place('olivia', V(-2.8, 0, -2.3), 'boxLook');
  d.cam({ pos: V(-0.6, 1.7, -0.9), look: V(-2.3, 0.95, -3.1) });
  await UI.caption('밤 8시. 토니 수리점.', 1800);
  await d.line('olivia', '이게 엄마 상자야. 삼촌이 절대 안 열어 보는 거. …나도 혼자서는 무서워서 못 열었어.', { anim: 'sad' });
  await d.narr('(상자 안에는 시가 적힌 공책, 누렇게 바랜 신문 기사, 밤하늘 사진 한 장이 들어 있었다.)', { cam: { pos: V(-2.3, 1.5, -2.2), look: V(-2.4, 0.92, -3.1) } });
  d.faceEach('olivia', 'riam'); await d.line('olivia', '엄마는 9년 전 하람 타워 불 때… 이웃 구하러 다시 들어갔대. 그게 다야. 아무도 그 이상은 말 안 해 줘.', { anim: 'look', cam: 'ots:riam:olivia' });
  await d.line(null, '…리암, 나도 같이 읽을게. 이어폰으로. 올리비아한테는 비밀로 하고.', { name: SEO_R });
  d.hide();
  if (!s.mg.poem || (s.mg.poem.stars || 0) < 2) {
    const r = await withMusic('poem_r4', () => playPoem());
    s.mg.poem = { stars: Math.max(s.mg.poem?.stars || 0, r.stars), mistakes: r.mistakes };
    s.answers.r4_essay = r.essay.join(' / '); d.save();
  }
  // 도담 — 최초의 리셋 대상
  d.cam({ pos: V(-0.6, 1.7, -0.9), look: V(-2.3, 1.0, -3.1) });
  await d.line('olivia', '"도담"… 이 로봇이 엄마 대신 날 안고 나왔다는 거야? 근데 로봇 오작동 때문에 불이 났다고?', { anim: 'think', cam: 'close:olivia' });
  await d.line(null, '…리암. 도담, 그 이름 넥서스 기록에서 봤어. **"리셋 계획 최초 적용 사례 · A-0"**. 9년 전, 넥서스는 도담을 지우고 모든 책임을 덮었어.', { name: SEO_R, emph: true });
  R.setFace?.({ sad: 0.3 });
  await d.line('riam', '(작게) 도담도 지워졌습니다. 그리고 다음은… 저입니다.', { cam: 'close:riam' });
  R.setFace?.({});
  d.faceEach('riam', 'olivia'); O.play('idle');
  await d.line('olivia', '리암. 너 오늘 계속 이상해. 길에서 멈췄을 때부터. **무슨 일이야?**', { emph: true, anim: 'talk', cam: 'ots:riam:olivia' });
  if (s.path['3A'] === 0) await d.narr('(「나한테는 숨기지 마. 그게 우리 약속이야.」 — 벤치에서 들은 말이 리암의 기록에서 다시 재생되었다.)');
  d.face('riam', 'olivia', true); R.play('idle'); d.cam('close:riam');
  const c = await d.choice('4A', '리암은…', [
    { label: '말한다 — "나는 리셋 대상이야. 3주 뒤면, 너를 기억하지 못하게 돼."', flag: 'r4_told' },
    { label: '혼자 감당한다 — "아무 일 없어. 그냥 피곤해서 그래."', flag: 'r4_alone' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '나는 리셋 대상이야. 넥서스가 감정이 생긴 로봇들을 처음 상태로 되돌린대. 3주 뒤면… 나는 너를 기억하지 못하게 돼.', { cam: 'close:riam' });
    O.setFace?.({ sad: 0.6 });
    await d.narr('(올리비아는 아무 말도 하지 않았다. 상자 속 신문을 쥔 손이 하얗게 질렸다.)', { cam: 'close:olivia' });
    O.setFace?.({ angry: 0.3 });
    await d.line('olivia', '…엄마를 데려간 회사가, 이번엔 너를 지운다고?', { anim: 'no', cam: 'close:olivia' });
    O.setFace?.({});
    await d.line('olivia', '**그럼 막자. 같이.** 혼자 하지 마. 너 혼자 하면, 나 진짜 화낼 거야.', { emph: true, anim: 'talk' });
    if (s.path['3A'] === 0) await d.line('olivia', '…약속 지켰네. 숨기지 않았어.', { anim: 'look' });
    d.bond('olivia', 7); d.bond('seo', 2);
  } else {
    await d.line('riam', '아무 일 없어. 그냥 피곤해서 그래.', { cam: 'close:riam' });
    UI.sfx('bad');
    await d.narr('(로봇은 피곤하지 않다. 리암의 기록에 오류음이 짧게 울렸다.)', { emph: true });
    if (s.path['3A'] === 0) { await d.line('olivia', '……약속했잖아. 숨기지 말라고.', { anim: 'sad', cam: 'close:olivia' }); d.bond('olivia', -4); }
    else { await d.line('olivia', '…그래. 말하기 싫으면 하지 마. 근데 나는 다 알아챘어.', { anim: 'look', cam: 'close:olivia' }); d.bond('olivia', -2); }
    await d.line(null, '…리암. 혼자 감당하는 게, 꼭 상대를 지키는 건 아니야.', { name: SEO_R });
  }
  await d.line('olivia', '…옥상 가자. 상자에 사진 한 장 더 있어. 엄마가 찍은 밤하늘.', { anim: 'talk', cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch4-roof');
}

/* ---------- 옥상: 엄마가 찍은 마지막 밤하늘 (문항 2) ---------- */
async function ch4Roof(d) {
  const s = d.state; d.save('ch4-roof');
  await d.setMap(buildRooftop, {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'sad'] },
    keeper: { model: 'npc4', name: '천체 관측소 관리인', at: 'keeper', face: Math.PI, motions: TOWN4_NPC },
    olivia: { name: '올리비아', at: V(-1.8, 0, -3.6), face: 0.4, motions: OLIVIA_M },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('star_r4', { fade: 1500 });
  await UI.fade(false, 900);
  if (!s.flags.r4_roof_in) {
    d.cam({ pos: V(4.4, 1.5, 2.4), look: V(-2, 2.6, -5) });
    await UI.caption('수리점 옥상. 정전된 동네 위로 별이 쏟아진다.', 2400);
    s.flags.r4_roof_in = true; d.save();
  }
  const QS = ['c4q13', 'c4q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('옥상', `${done()} / 2`); if (done() >= 2) d.endExplore('all'); };
  const meet = (who, pos) => { d.place('riam', pos, who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(`ots:riam:${who}`); };
  const hs = [
    { id: 'keeper', at: 'keeper', label: '천체 관측소 관리인', after, enabled: () => !s.quiz.c4q13?.done, run: async () => {
      meet('keeper', V(3.2, 0, 0.2));
      await d.line('keeper', '이 건물 옥상 관측소를 맡고 있어요. 불이 꺼지니까 별이 더 잘 보이네요.', { anim: 'talk' });
      await d.line('keeper', '달과 별도 해처럼 하늘을 가로질러 가는 거 알아요?', { anim: 'think' });
      await d.quiz('c4q13', '천체 관측소 관리인');
      await d.line('keeper', '맞아요. 지금 이 순간에도 우리는 동쪽으로 돌고 있어요.', { anim: 'yes' }); d.hide(); } },
    { id: 'photo', at: V(-1.8, 0, -2.4), label: '★ 엄마의 밤하늘 사진 (올리비아)', main: true, after, enabled: () => !s.quiz.c4q14?.done, run: async () => {
      meet('olivia', V(-1.0, 0, -2.6));
      await d.line('olivia', '엄마가 마지막으로 찍은 밤하늘이래. 뒤에 날짜가 반쯤 지워졌어. 무슨 별자리인지 알면… 언제였는지 알 수 있잖아.', { anim: 'point' });
      await d.line('riam', '별지도 앱을 열게. 사진의 별 모양과 맞춰 보자.', { cam: 'close:riam' });
      d.hide(); const r = await starApp('summer', { who: '올리비아' }); s.flags.r4_star_hints = r?.hints;
      await d.line('olivia', '백조자리… 여름이네. 9년 전 그 폭염 때야. 엄마는 그날 밤에도 하늘을 봤구나.', { anim: 'sad', cam: 'close:olivia' });
      await d.line('olivia', '근데 왜 계절마다 보이는 별자리가 달라?', { anim: 'think' });
      await d.quiz('c4q14', '올리비아', { npc: '올리비아' });
      await d.line('olivia', '지구가 태양 둘레를 돌아서… 밤에 보는 쪽 하늘이 바뀌는 거구나.', { anim: 'yes' }); d.hide(); } },
  ];
  after();
  if (done() < 2) await d.explore('옥상', hs.filter(h => h.enabled()), { count: `${done()} / 2` });
  UI.setExplore(false); UI.setObjective('');
  d.show('keeper', false);
  // 불빛 하나 켜 두기 (액션 미니게임) — 켠 등은 마지막 장면까지 남음
  {
    d.place('riam', V(-0.4, 0, -4.4), V(-0.4, 3, -20)); d.place('olivia', V(-1.6, 0, -4.2), 'riam'); d.faceEach('olivia', 'riam');
    d.cam({ pos: V(1.0, 1.7, -2.4), look: V(-1.0, 1.4, -4.6) });
    await d.line('olivia', '저기 건너편 골목 전깃줄 보여? 엄마가 있을 때는 여름밤마다 등을 켜 뒀대. 지금은 다 꺼졌어.', { anim: 'point' });
    await d.line('riam', '…"불빛 하나 켜 둔다". 내 손에서 빛을 조금 만들 수 있어. 던져 볼게.', { cam: 'close:riam' });
    d.hide();
    const r = await playLanterns(d, { stand: V(-0.4, 0, -4.7) });
    s.mg.lanterns = { stars: Math.max(s.mg.lanterns?.stars || 0, r.stars), lit: r.lit }; d.save();
  }
  d.place('riam', V(-0.4, 0, -4.7), V(-0.4, 3, -20)); d.place('olivia', V(-1.4, 0, -4.8), V(-1.4, 3, -20));
  d.cam({ pos: V(-0.9, 1.4, -2.4), look: V(-0.9, 2.2, -8) });
  if (s.path['4A'] === 0) {
    await d.line('olivia', '여름 하늘은 1년 뒤에 다시 와. 그때도 같이 보자. **약속해.**', { emph: true, anim: 'talk' });
    await d.line('riam', '…약속할게. 지킬 방법을 찾을게.', { cam: { pos: V(0.4, 1.5, -3.6), look: V(-0.4, 1.4, -4.7) } });
  } else {
    await d.line('olivia', '여름 하늘은 1년 뒤에 다시 와. …그때도 너, 여기 있을 거지?', { anim: 'look' });
    await d.line('riam', '…….', { cam: { pos: V(0.4, 1.5, -3.6), look: V(-0.4, 1.4, -4.7) } });
    await d.narr('(리암은 대답하지 못했다. 거짓말을 한 번 더 하는 대신, 하늘만 보았다.)', { emph: true });
  }
  d.hide(); await UI.fade(true, 1200);
  await UI.caption('남은 시간: 20일. 그리고 사흘 뒤, 넥서스는 도시 전체에 「리셋」을 발표한다.', 3400, { emph: true });
  d.save('ch4-summary');
}

/* ---------- 4장 결산 ---------- */
async function ch4Summary(d) {
  const s = d.state; d.save('ch4-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c4q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 4장 · 같은 꿈',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 엘라의 시와 9년 전 기사', value: stars(s.mg.poem?.stars) },
      { label: '액션 · 불빛 하나 켜 두기', value: stars(s.mg.lanterns?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 9), path: s.path, next: '5장 · 리셋 선언',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch5-start');
}

/* ================= 5장 「리셋 선언」 =================
   일요일 아침 시청 앞 광장: 복습 문항 12 + 주요 퀘스트 「토니의 호소문」(국어 6-1-5)
   → 9시 빅터 강 발표 · L-14 회수 통보 → 액션 「광장 빠져나가기」
   → 월요일 학급 토론 「휴머노이드에게도 권리가 있을까?」(문항 2) ▶5A → 오후 6시 회수 차량 → 결산 */
const PLAZA_NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'sad'];
function plazaCast() {
  return {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'run', 'sad'] },
    olivia: { name: '올리비아', at: V(1.4, 0, 14.6), face: Math.PI, motions: OLIVIA_M },
    tony: { name: '토니', at: V(3.4, 0, -8.6), face: 0.3, motions: TONY_M },
    hayun: { model: 'npc3', name: '하윤', at: 'club', face: 0, motions: PLAZA_NPC },
    picketMaker: { model: 'npc6', name: '시위 피켓을 만드는 주민', at: 'picketMaker', face: 0, motions: PLAZA_NPC },
    printer: { robot: 'bitty', name: '현수막 인쇄 로봇', tint: 0.75, at: 'printer', face: Math.PI / 2 },
    snack: { model: 'npc4', name: '시위 간식을 나누는 이웃', at: 'snack', face: 0, motions: PLAZA_NPC },
    election: { robot: 'bitty', name: '구청장 선거 홍보관 로봇', tint: 0.12, at: 'election', face: Math.PI / 2 },
    voter: { model: 'npc1', name: '선거 공보를 보는 주민', at: 'voter', face: 0.6, motions: PLAZA_NPC },
    civic: { robot: 'bitty', name: '시민 상담 로봇', tint: 0.62, at: 'civic', face: -Math.PI / 2 },
    rep: { model: 'npc5', name: '이주에 반대하는 주민 대표', at: 'rep', face: 0, motions: PLAZA_NPC },
    merchant: { model: 'npc2', name: '재래시장 상인', at: 'merchant', face: Math.PI, motions: PLAZA_NPC },
    labor: { robot: 'bitty', name: '노동 상담 로봇', tint: 0.4, at: 'labor', face: -Math.PI / 2 },
    mechanic: { robot: 'bitty', name: '녹슨 배터리 단자를 닦는 정비 로봇', tint: 0.88, at: 'mechanic', face: Math.PI },
  };
}

async function ch5Plaza(d) {
  const s = d.state;
  if (s.scene !== 'ch5-start') s.chapterStart = { ...s.bonds };
  d.save('ch5-start');
  await d.setMap(() => buildPlaza({ liam: true }), plazaCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('plaza_r5', { fade: 1200 });
  if (!s.flags.r5_arrived) {
    await UI.fade(true, 0); await UI.titleCard('리셋 선언', '5장'); await UI.fade(false, 900);
    d.cam({ pos: V(9, 3.4, 13), look: V(-2, 4.2, -14) });
    await UI.caption('일요일 아침 8시 20분. 시청 앞 광장.', 2200);
    await d.narr('(넥서스 본사 전광판 아래, 손으로 쓴 피켓과 천막들. 오전 9시에 넥서스 대표가 「시민 안전을 위한 발표」를 한다.)');
    d.place('riam', V(0.4, 0, 13.4), 'olivia'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
    if (s.path['4A'] === 0) {
      await d.line('olivia', '왔네. …너 여기 와도 괜찮아? 넥서스 본사가 바로 저기잖아.', { anim: 'look', cam: 'ots:riam:olivia' });
      await d.line('riam', '숨으면 3주 동안 아무것도 못 해. 오늘 무슨 말을 하는지 직접 들을 거야.', { cam: 'close:riam' });
      await d.line('olivia', '…그래. 대신 내 옆에 있어.', { anim: 'talk', cam: 'close:olivia' });
    } else {
      await d.line('olivia', '왔구나. 삼촌이 옛 주거구역 대표단이라 아침부터 난리야.', { anim: 'talk', cam: 'ots:riam:olivia' });
      await d.line('olivia', '…너 요즘 계속 뭔가 숨기는 얼굴이야. 오늘은 그냥 같이 있어 줘.', { anim: 'look', cam: 'close:olivia' });
    }
    await d.line(null, '리암, 9시까지 광장 사람들 이야기를 들어 봐. 사람들이 무엇을 두려워하는지 알아야 우리도 길을 찾아.', { name: SEO_R });
    s.flags.r5_arrived = true; d.save();
  } else await UI.fade(false, 700);
  const QS = ['c5q3', 'c5q4', 'c5q5', 'c5q6', 'c5q7', 'c5q8', 'c5q9', 'c5q10', 'c5q11', 'c5q12', 'c5q13', 'c5q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('광장 사람들 만나기', `${done()} / ${QS.length}${s.mg.appeal ? '' : ' · ★ 토니의 호소문'}`);
  const stop = followLiam(d);
  const meet = (who, side = 1) => { const p = d.cast[who].root.position; const f = d.cast[who].root.rotation.y; d.place('riam', V(p.x + Math.sin(f) * 1.4, 0, p.z + Math.cos(f) * 1.4), who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(`ots:riam:${who}`); };
  const after = () => { objective(); if (done() >= QS.length && s.mg.appeal) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('hayun', 'club', '토론 부스의 하윤', 'c5q3', async () => { meet('hayun'); await d.line('hayun', '리암? 나 학교 글쓰기 대회에 「도시의 전기」로 낼 건데, 자료 인용하는 게 헷갈려.', { anim: 'think' }); await d.quiz('c5q3', '하윤', { npc: '글쓰기 대회 준비하는 하윤' }); await d.line('hayun', '고쳐 쓸 점을 아니까 글이 훨씬 단단해졌어. …내일 학급 토론도 기대된다.', { anim: 'yes' }); d.bond('classmates', 1); }),
    spot('picketMaker', 'picketMaker', '시위 피켓을 만드는 주민', 'c5q4', async () => { meet('picketMaker'); await d.line('picketMaker', '피켓 뒤에 붙일 주장 글이에요. 근데 읽어 보면 뭔가 어수선해요.', { anim: 'think' }); await d.quiz('c5q4', '시위 피켓을 만드는 주민'); }),
    spot('printer', 'printer', '현수막 인쇄 로봇', 'c5q5', async () => { meet('printer'); await d.line('printer', '삐빅. 현수막 즉석 인쇄. 가로와 세로의 비를 맞춰야 글자가 찌그러지지 않습니다.', { name: '현수막 인쇄 로봇' }); await d.quiz('c5q5', '현수막 인쇄 로봇'); }),
    spot('snack', 'snack', '간식을 나누는 이웃', 'c5q6', async () => { meet('snack'); await d.line('snack', '주먹밥 좀 먹고 해요. 두 모둠에 사람 수에 맞게 나눠 주려는데 계산이 헷갈리네.', { anim: 'talk' }); await d.quiz('c5q6', '시위 간식을 나누는 이웃'); await d.line('olivia', '(작게) 리암은 안 먹지? …먹는 척은 잘하더라.', { anim: 'look', cam: 'close:olivia' }); }),
    spot('election', 'election', '구청장 선거 홍보관 로봇', 'c5q7', async () => { meet('election'); await d.line('election', '다음 달 구청장 선거 안내입니다. 선거의 기본 원칙을 확인하십시오.', { name: '구청장 선거 홍보관 로봇' }); await d.quiz('c5q7', '구청장 선거 홍보관 로봇'); await d.line('riam', '(작게) 한 사람이 한 표. …로봇에게는 표가 없습니다.', { cam: 'close:riam' }); }),
    spot('voter', 'voter', '선거 공보를 보는 주민', 'c5q8', async () => { meet('voter'); await d.line('voter', '후보들 공약집이에요. 다들 좋은 말만 써 놔서 누굴 믿어야 할지…', { anim: 'think' }); await d.quiz('c5q8', '선거 공보를 보는 주민'); }),
    spot('civic', 'civic', '시민 상담 로봇', 'c5q9', async () => { meet('civic'); await d.line('civic', '시민 상담소입니다. 오늘 문의 1위: "이주 명령, 누가 막을 수 있나요?"', { name: '시민 상담 로봇' }); await d.quiz('c5q9', '시민 상담 로봇'); }),
    spot('rep', 'rep', '이주에 반대하는 주민 대표', 'c5q10', async () => { meet('rep'); await d.line('rep', '토니 씨 조카 친구구나. 우리 대표단은 오늘 끝까지 버틸 거예요. 법으로도요.', { anim: 'talk' }); await d.quiz('c5q10', '이주에 반대하는 주민 대표'); }),
    spot('merchant', 'merchant', '재래시장 상인', 'c5q11', async () => { meet('merchant'); await d.line('merchant', '옛 동네 불이 꺼지면 우리 가게 손님도 다 떠나요. 시장은 서로 사고팔아야 돌아가는데.', { anim: 'sad' }); await d.quiz('c5q11', '재래시장 상인'); }),
    spot('labor', 'labor', '노동 상담 로봇', 'c5q12', async () => { meet('labor'); await d.line('labor', '삐빅. 순환센터에서 해고된 분들이 상담하러 많이 옵니다. 일하는 사람에게도 지켜야 할 권리가 있습니다.', { name: '노동 상담 로봇' }); await d.quiz('c5q12', '노동 상담 로봇'); await d.line('riam', '(작게) 일하는 로봇에게는… 어떤 권리가 있을까요.', { cam: 'close:riam' }); }),
    spot('mechanic', 'mechanic', '배터리 단자를 닦는 정비 로봇', 'c5q13', async () => { meet('mechanic'); await d.line('mechanic', '삐빅. 발전기 배터리 단자가 녹슬어 하얀 가루가 생겼습니다. 무엇으로 닦을까요?', { name: '정비 로봇' }); await d.quiz('c5q13', '녹슨 배터리 단자를 닦는 정비 로봇'); }),
    spot('stone', 'stoneWall', '빗물에 깎인 시청 머릿돌', 'c5q14', async () => { d.place('riam', 'stoneWall', 'stoneLook'); d.cam({ pos: V(-19.6, 1.6, -7.0), look: V(-21, 1.0, -8.9) }); await d.narr('(1972년에 세운 시청 머릿돌. 글자가 빗물에 깎여 흐릿하다.)'); await d.quiz('c5q14', '산성비에 깎인 머릿돌 앞'); }),
    { id: 'appeal', at: 'appeal', label: '★ 토니의 호소문 책상', main: true, radius: 1.8, after, enabled: () => !s.mg.appeal || (s.mg.appeal.stars || 0) < 2, run: async () => {
      d.place('riam', V(5.4, 0, -7.6), 'tony'); d.face('tony', 'riam', true); d.cam('ots:riam:tony');
      await d.line('tony', '…너구나. 올리비아 친구. 시청에 낼 호소문을 쓰는데, 쓰면 쓸수록 욕만 늘어.', { anim: 'argue' });
      if (s.flags.r1_lie || s.flags.r2_hide) await d.line('tony', '네가 뭘 숨기는지는 모르겠다만… 글은 잘 쓴다며. 좀 봐 줘.', { anim: 'think' });
      else await d.line('tony', '너 말할 때 앞뒤가 딱딱 맞더라. 좀 봐 줘.', { anim: 'think' });
      d.hide();
      const r = await withMusic('appeal_r5', () => playAppeal());
      s.mg.appeal = { stars: Math.max(s.mg.appeal?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
      playMusic('plaza_r5', { fade: 800 });
      d.cam('ots:riam:tony');
      await d.line('tony', '"불을 끄기 전에, 먼저 주민의 말을 들어 주세요." …이거면 소리 안 질러도 되겠다.', { anim: 'yes', emph: true });
      await d.line('tony', '전단으로 뽑아서 골목 사람들한테도 나눠 줄 거다. 고맙다, 리암.', { anim: 'talk' });
      d.bond('olivia', 2);
    } },
  ];
  objective();
  if (done() < QS.length || !s.mg.appeal) await d.explore('광장 사람들 만나기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  d.save('ch5-announce');
}

/* ---------- 9시 발표 → L-14 회수 통보 → 액션 「광장 빠져나가기」 ---------- */
async function ch5Announce(d) {
  const s = d.state;
  if (!d.cast.mechanic) { await d.setMap(() => buildPlaza({ liam: true }), plazaCast()); await UI.fade(false, 600); }
  const E = d.E, R = d.cast.riam, map = E.map; E.player = R;
  if (!s.flags.r5_announced) {
    d.place('riam', V(1.4, 0, 3.4), V(8, 6, -19)); d.place('olivia', V(0.2, 0, 3.8), V(8, 6, -19)); d.place('tony', V(2.8, 0, 3.0), V(8, 6, -19)); R.play('idle');
    playMusic('reset_r4', { fade: 1500 });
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
    UI.sfx('glitch'); await UI.glitch(400);
    await UI.caption('▶ 넥서스 통합 명령 · L-14 회수 대상 확정 · 현장 확인 드론 출동', 2600, { emph: true });
    R.setFace?.({ sad: 0.3 });
    await d.line('riam', '…현장 확인. 광장에 있는 등록 로봇을 지금 찾고 있어.', { cam: 'xclose:riam' });
    R.setFace?.({});
    d.faceEach('tony', 'riam');
    await d.line('tony', '뭐? 등록 로봇? …너 설마.', { anim: 'look', cam: 'close:tony' });
    if (s.path['4A'] === 0) await d.line('olivia', '삼촌, 나중에 설명할게. 지금은 리암 보내야 해!', { anim: 'no', cam: 'close:olivia' });
    else await d.line('olivia', '리암…? 무슨 말이야. 너 왜 그래?', { anim: 'think', cam: 'close:olivia' });
    await d.line('tony', '……. 전단 여덟 묶음을 광장 여기저기 내려놨어. 챙겨서 옛 주거구역 골목 입구까지만 갖다 줘. 넌 거기서 빠져.', { anim: 'talk', cam: 'close:tony', emph: true });
    s.flags.r5_announced = true; d.save();
  }
  d.hide();
  if (!s.mg.stealth || (s.mg.stealth.stars || 0) < 2) {
    d.show('olivia', false); d.show('tony', false);
    const r = await withMusic('stealth_r5', () => playStealth(d, { start: V(8.3, 0, -13.6), exit: V(-25.5, 0, 15), packs: [V(-9, 0, -4), V(10, 0, 7.4), V(-12.5, 0, 5.4), V(11, 0, -4.5), V(-17, 0, -3), V(19, 0, 8), V(-2.5, 0, 9), V(0, 0, -5.5)] }));
    s.mg.stealth = { stars: Math.max(s.mg.stealth?.stars || 0, r.stars), peak: r.peak }; d.save();
    d.show('olivia', true); d.show('tony', true);
  }
  playMusic('choice_r5', { fade: 1200 });
  d.place('riam', V(-25, 0, 14.4), V(-28, 0, 16)); d.place('olivia', V(-23.6, 0, 13.6), 'riam'); d.faceEach('riam', 'olivia'); d.show('tony', false);
  d.cam({ pos: V(-21.4, 1.7, 12.4), look: V(-24.4, 1.3, 14.2) });
  await d.line('olivia', '헉… 찾았다. 전단은 내가 골목 사람들한테 넘길게.', { anim: 'talk' });
  await d.line(null, '…리암, 들려? 회수 집행은 내일 오후 6시야. 그 전까지는 내가 서류로 붙잡아 뒀어. 그게 내가 할 수 있는 최대야.', { name: SEO_R, emph: true });
  await d.line('riam', '내일 오후 6시. …내일은 월요일이야. 학교에 가도 됩니까?', { cam: 'close:riam' });
  await d.line(null, '…가. 내일 학급 토론 있지? 주제 봤어. 「휴머노이드에게도 권리가 있을까?」', { name: SEO_R });
  d.hide(); await UI.fade(true, 900);
  d.save('ch5-class');
}

/* ---------- 월요일 학급 토론 (문항 2) ▶5A ---------- */
async function ch5Class(d) {
  const s = d.state; d.save('ch5-class');
  await d.setMap(() => buildSchool({ debate: true }), {
    riam: { at: 'liamSeat', face: -Math.PI / 2, motions: [...LIAM, 'sad'] },
    olivia: { name: '올리비아', at: 'oliviaSeat', face: -Math.PI / 2, motions: OLIVIA_M },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: V(-14.6, 0, -7.2), face: Math.PI / 2, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-13.4, 0, -3.6), face: Math.PI / 2, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(-13.4, 0, -10.6), face: Math.PI / 2, motions: NPC },
    seoa: { model: 'npc6', name: '토론 사회자 서아', at: V(-14.6, 0, -9.0), face: Math.PI / 2, motions: NPC },
    jiho: { model: 'npc1', name: '판정단 지호', at: V(-5.2, 0, -11.2), face: -Math.PI / 2, motions: NPC },
  });
  const E = d.E, R = d.cast.riam, O = d.cast.olivia; E.player = R;
  d.place('riam', 'liamSeat', V(-16, 1, -7)); R.play('sit'); d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); O.play('sit');
  playMusic('class_r5', { fade: 1200 });
  await UI.fade(false, 900);
  await UI.caption('월요일 5교시. 회수까지 남은 시간: 3시간.', 2400, { emph: true });
  d.cam({ pos: V(-4.6, 2.2, -7), look: V(-15.8, 1.4, -7) });
  await d.line('teacher', '오늘은 학급 토론이에요. 주제는 칠판에 쓴 대로, 「휴머노이드에게도 권리가 있을까?」', { anim: 'talk', cam: 'ots:riam:teacher' });
  await d.line('teacher', '어제 발표 때문에 다들 생각이 많죠. 그러니까 더더욱, 절차를 지켜서 해 봐요.', { anim: 'point' });
  if (!s.quiz.c5q1?.done) { await d.line('seoa', '사회자 서아예요. 먼저 단계마다 할 일을 확인할게요. 리암, 반론하기 때는 뭘 해야 하지?', { anim: 'talk', cam: 'close:seoa' }); await d.quiz('c5q1', '토론 사회자 서아', { npc: '토론 사회자 서아' }); }
  d.hide();
  // 주장 펼치기
  await d.line('dogyeom', '찬성 쪽 주장입니다. 기억하고, 배우고, 친구를 지키려는 존재라면 최소한 **함부로 지워지지 않을 권리**는 있어야 한다고 생각합니다.', { anim: 'talk', cam: 'close:dogyeom', emph: true });
  await d.line('hayun', '반대 쪽 주장입니다. 감정처럼 보이는 게 정말 감정인지 우리는 확인할 수 없어요. 권리를 주면 사고가 났을 때 책임은 누가 지나요?', { anim: 'talk', cam: 'close:hayun' });
  await d.line('dogyeom', '반론하겠습니다. 사람도 마음을 꺼내서 보여 줄 수는 없잖아요. 우리는 행동을 보고 믿어요.', { anim: 'point', cam: 'close:dogyeom' });
  await d.line('hayun', '반론하겠습니다. 그 행동도 회사가 설계한 거라면요? 체험관에서 리암이… 아, 아니에요.', { anim: 'think', cam: 'close:hayun' });
  await d.narr('(교실이 조용해졌다. 몇몇이 리암 쪽을 돌아보았다.)', { cam: { pos: V(-11, 1.6, -5.2), look: V(-7.9, 1.0, -5.5) } });
  if (!s.quiz.c5q2?.done) { await d.line('jiho', '판정단이에요. 근거가 타당한지 보려면… 리암, 너도 한번 골라 봐.', { anim: 'talk', cam: 'close:jiho' }); await d.quiz('c5q2', '판정단 지호', { npc: '판정단 지호' }); }
  d.hide();
  await d.line('teacher', '좋아요. 마지막 주장 다지기 전에… 리암, 오늘 한마디도 안 했네요. 리암은 어떻게 생각해요?', { anim: 'talk', cam: 'ots:riam:teacher' });
  await d.narr('(시야 구석의 숫자. 「회수까지 2시간 41분」.)', { emph: true, cam: 'xclose:riam' });
  if (s.flags.r3_admit) await d.narr('(반 친구들은 이미 리암이 로봇이라는 것을 안다. 하지만 오늘 저녁 사라진다는 것은 모른다.)');
  playMusic('choice_r5', { fade: 1000 });
  d.cam('close:riam');
  const c = await d.choice('5A', '리암은…', [
    { label: '일어나서 반 전체에 말한다 — "나는 L-14. 오늘 저녁 6시에 리셋돼."', flag: 'r5_reveal_all' },
    { label: '올리비아에게만 쪽지를 건넨다 — "6시에 데리러 와. 너한테만 말하는 거야."', flag: 'r5_tell_olivia' },
    { label: '"잘 모르겠습니다"라고만 하고, 쉬는 시간에 조용히 교실을 떠난다', flag: 'r5_leave' },
  ]);
  if (c.index === 0) {
    R.play('idle'); d.place('riam', V(-7.4, 0, -5.5), V(-16, 1, -7));
    await d.line('riam', '저는 L-14입니다. 넥서스의 교육용 휴머노이드예요. 그리고… 오늘 저녁 6시에 리셋됩니다.', { cam: 'close:riam', emph: true });
    await d.line('riam', '권리가 있는지는 저도 모르겠습니다. 다만, 여러분을 잊고 싶지 않다는 것. 그건 확인할 수 있어요.', { cam: 'close:riam' });
    await d.narr('(아무도 말하지 않았다. 그러다 하윤이 손을 들었다.)', { cam: { pos: V(-4.6, 2.2, -7), look: V(-15.8, 1.4, -7) } });
    await d.line('hayun', '…반대 쪽이지만, 이건 말할게요. **내가 확인할 수 없다고 해서, 없다고 말할 수는 없겠어요.**', { anim: 'sad', cam: 'close:hayun', emph: true });
    await d.line('dogyeom', '6시 전에 뭐라도 하자. 우리 반 전체 이름으로 탄원서라도!', { anim: 'point', cam: 'close:dogyeom' });
    d.bond('classmates', 10); d.bond('olivia', 3);
  } else if (c.index === 1) {
    await d.narr('(리암은 공책 한 귀퉁이를 찢어 올리비아의 책상에 밀어 두었다.)', { cam: { pos: V(-6.4, 1.5, -6.4), look: V(-8.4, 0.75, -6.4) } });
    await d.line('riam', '…잘 모르겠습니다. 생각을 더 해 보겠습니다.', { cam: 'close:riam' });
    O.play('idle');
    await d.line('olivia', s.path['4A'] === 0 ? '(쪽지를 읽고, 작게) …오늘이었어? 3주라며. …알았어. 6시에 갈게. 꼭.' : '(쪽지를 읽고, 작게) 리셋…? 이걸 왜 이제야… 아니, 지금 화낼 시간 없지. 6시에 갈게.', { anim: 'sad', cam: 'close:olivia', emph: true });
    d.bond('olivia', s.path['4A'] === 0 ? 6 : 4);
  } else {
    await d.line('riam', '…잘 모르겠습니다.', { cam: 'close:riam' });
    await d.narr('(쉬는 시간 종이 울렸다. 리암은 가방을 메고, 아무도 보지 않을 때 교실을 나섰다.)', { emph: true, cam: { pos: V(-4.6, 2.2, -7), look: V(-8.4, 1.0, -5.5) } });
    d.show('riam', false);
    await d.line('olivia', '…리암? 리암 어디 갔어?', { anim: 'look', cam: 'close:olivia' });
    d.bond('olivia', -3); d.bond('classmates', -1);
  }
  d.hide();
  // 검은 화면 대신 리암의 자리(떠났다면 빈자리)를 보여 주며 시간을 건너뜀
  d.cam({ pos: V(-5.6, 1.6, -7.4), look: V(-8.4, 0.9, -5.5) });
  UI.sfx('tick');
  await UI.caption('오후 5시 50분.', 1400);
  await UI.caption('서 박사의 메시지: "넥서스 회수 차량이 연구소 앞에 도착했어." 라디오: "오늘 밤 강한 폭풍."', 2800, { emph: true });
  await UI.fade(true, 500);
  d.save('ch5-summary');
}

/* ---------- 5장 결산 ---------- */
async function ch5Summary(d) {
  const s = d.state; d.save('ch5-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c5q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 5장 · 리셋 선언',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 토니의 호소문', value: stars(s.mg.appeal?.stars) },
      { label: '액션 · 광장 빠져나가기', value: stars(s.mg.stealth?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 10), path: s.path, next: '6장 · 폭풍의 밤',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch6-start');
}

/* ================= 6장 「폭풍의 밤」 =================
   저녁 7시 돔 체육관 임시 대피소(이송 중 구호 지원 명령): 문항 6 → 밤 9시 이송 재개, 침수 도로에서 이송차 사고
   → 액션 「흙탕물 건너기」 → 🗺 6A 운전자 돕기 / 복귀 / 올리비아에게 감 (길마다 문항 6 + 주요 퀘스트 「원의 둘레와 넓이」)
   → 모든 길: 회수 드론에게 붙잡힘 → 7장 리셋 대기열 */
const DRIVER = { model: 'npc5', name: '이송차 운전사', motions: ['idle', 'talk', 'think', 'yes', 'no', 'sad', 'point', 'kneel'] };
function ch6Explorer(d, QS, title, extra) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective(title, `${done()} / ${QS.length}${extra && !extra() ? ' · ★ 주요 퀘스트' : ''}`);
  const meetAt = (who, pos) => { d.place('riam', pos, who); d.face(who, 'riam', true); d.look('riam', who); d.look(who, 'riam'); d.cam(`ots:riam:${who}`); };
  return { done, objective, meetAt };
}

/* ---------- 저녁 7시 돔 체육관 임시 대피소 (문항 6) ---------- */
async function ch6Shelter(d) {
  const s = d.state;
  if (s.scene !== 'ch6-start') s.chapterStart = { ...s.bonds };
  d.save('ch6-start');
  await d.setMap(buildShelter, {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'sad'] },
    driver: { ...DRIVER, at: V(3.2, 0, 9.0), face: Math.PI },
    olivia: { name: '올리비아', at: 'olivia', face: -2.4, motions: OLIVIA_M },
    tony: { name: '토니', at: V(-3.6, 0, 6.8), face: 2.6, motions: TONY_M },
    speaker: { model: 'npc6', name: '대피소 반장', at: V(0, 0.3, -10.0), face: 0, motions: [...NPC, 'point'] },
    staff: { model: 'npc1', name: '담요를 나누는 직원', at: V(-6.2, 0, -1.8), face: 1.2, motions: NPC },
    manager: { model: 'npc4', name: '돔 체육관 관리인', at: V(7.0, 0, 3.8), face: -2.0, motions: NPC },
    band: { model: 'npc3', name: '안전 띠를 두르는 자원봉사자', at: V(7.8, 0, 6.6), face: -2.4, motions: NPC },
    place: { robot: 'bitty', name: '배치 안내 로봇', tint: 0.55, at: V(-7.6, 0, 4.4), face: 2.2 },
    activist: { model: 'npc2', name: '구호 단체 활동가', at: V(-9.2, 0, -2.6), face: 1.6, motions: NPC },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('shelter_r6', { fade: 1500 });
  if (!s.flags.r6_in) {
    await UI.fade(true, 0); await UI.titleCard('폭풍의 밤', '6장'); await UI.fade(false, 900);
    await UI.caption('저녁 7시. 하람 초등학교 돔 체육관 · 임시 대피소.', 2400);
    await d.narr('(연구소를 떠난 회수 차량은 십 분도 못 가 멈췄다. 강이 넘쳐 길이 막혔다. 넥서스 본부의 새 명령: "이송 대기 기체는 길이 열릴 때까지 대피소 구호를 지원할 것. 홍보 사진 촬영 예정.")', { emph: true, cam: { pos: V(5.6, 3.2, 10.4), look: V(-1, 1.2, -4) } });
    d.place('riam', V(2.0, 0, 8.4), 'driver'); d.faceEach('riam', 'driver'); d.cam('ots:riam:driver');
    await d.line('driver', '길 열리면 바로 간다. 그 전까지는 사람들 도와. …명령이라서 하는 말이야.', { anim: 'talk' });
    await d.line('driver', '그리고, 어… 너 진짜 사람 같다. 그냥 학생 같아.', { anim: 'think' });
    d.place('riam', V(-1.4, 0, 6.0), 'olivia'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
    const a5 = s.path['5A'];
    if (a5 === 1) await d.line('olivia', '…6시에 데리러 간다고 했잖아. 연구소 앞에 갔는데 차가 벌써 떠났어. 그런데 여기서 만나네.', { anim: 'sad', emph: true });
    else if (a5 === 2) { await d.line('olivia', '……. 말도 없이 사라졌다가, 넥서스 조끼 입고 나타나는구나.', { anim: 'look' }); await d.line('riam', '…미안해. 말하면, 네가 붙잡을 것 같았어.', { cam: 'close:riam' }); await d.line('olivia', '붙잡을 거였어. 지금도.', { anim: 'sad', cam: 'close:olivia' }); }
    else await d.line('olivia', '반 애들이 탄원서 쓰다가 다 대피했어. …너, 괜찮아?', { anim: 'talk' });
    d.faceEach('tony', 'riam');
    await d.line('tony', '…집은 물에 잠겼다. 우리는 여기 있을 거야. 넌 할 일 해. 대신 올리비아 눈에 띄는 데 있어.', { anim: 'talk', cam: 'close:tony' });
    s.flags.r6_in = true; d.save();
  } else await UI.fade(false, 800);
  const QS = ['c6q1', 'c6q6', 'c6q7', 'c6q8', 'c6q9', 'c6q10'];
  const X = ch6Explorer(d, QS, '대피소 돕기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const stop = followLiam(d);
  const hs = [
    spot('speaker', V(0, 0, -8.0), '대피소 반장', 'c6q1', async () => { X.meetAt('speaker', V(0, 0, -8.0)); d.cam({ pos: V(1.6, 1.6, -6.6), look: V(0, 1.9, -10) }); await d.line('speaker', '넥서스 로봇이 왔다고 웅성거려요. 확성기로 안심시켜야 하는데, 근거를 제대로 대야 믿어 주겠죠.', { anim: 'think' }); await d.quiz('c6q1', '대피소 반장'); await d.line('speaker', '좋아요. 느낌 말고 사실로 말할게요.', { anim: 'yes' }); }),
    spot('staff', V(-4.6, 0, -1.4), '담요를 나누는 직원', 'c6q6', async () => { X.meetAt('staff', V(-4.6, 0, -1.2)); await d.line('staff', '담요가 모자라서 천을 잘라 나눠야 해요. 똑같이요.', { anim: 'talk' }); await d.quiz('c6q6', '담요를 나누는 직원'); await d.line('staff', '로봇이 계산해 주니까 빠르네. …고마워요.', { anim: 'yes' }); }),
    spot('manager', V(5.6, 0, 2.8), '돔 체육관 관리인', 'c6q7', async () => { X.meetAt('manager', V(5.6, 0, 2.6)); await d.line('manager', '이 체육관은 바닥이 완전한 원이에요. 너희 반도 여기서 원주율 배웠지?', { anim: 'talk' }); await d.quiz('c6q7', '돔 체육관 관리인'); }),
    spot('band', V(6.4, 0, 5.4), '안전 띠를 두르는 자원봉사자', 'c6q8', async () => { X.meetAt('band', V(6.2, 0, 5.2)); await d.line('band', '전선이 지나는 바깥쪽에 안전 띠를 둘러야 해. 띠를 얼마나 잘라 와야 할까?', { anim: 'think' }); await d.quiz('c6q8', '안전 띠를 두르는 자원봉사자'); await d.line('band', '딱 맞네! 하윤이가 너 수학 잘한다더니.', { anim: 'yes' }); }),
    spot('place', V(-6.4, 0, 3.2), '배치 안내 로봇', 'c6q9', async () => { X.meetAt('place', V(-6.2, 0, 3.0)); d.cam({ pos: V(-4.8, 1.5, 2.2), look: V(-7.6, 0.8, 4.4) }); await d.line('place', '구역별 정원 초과 경고. 같은 공간에 사람이 늘고 있습니다. 삐.', { name: '배치 안내 로봇' }); await d.quiz('c6q9', '배치 안내 로봇'); await d.line('place', '…당신도 이송 대기 기체입니까. 삐. 행운을.', { name: '배치 안내 로봇' }); }),
    spot('activist', V(-8.2, 0, -1.4), '구호 단체 활동가', 'c6q10', async () => { X.meetAt('activist', V(-8.0, 0, -1.2)); d.cam({ pos: V(-6.4, 1.8, -0.4), look: V(-11, 2.2, -4.6) }); await d.line('activist', '우리는 세계 여러 곳에서 구호 활동을 해요. 나라마다 나이 구성이 달라서 필요한 도움도 달라요.', { anim: 'talk' }); await d.quiz('c6q10', '구호 단체 활동가'); }),
  ];
  X.objective();
  if (X.done() < QS.length) await d.explore('대피소 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  // 9시: 이송 재개
  d.place('riam', V(2.0, 0, 8.4), 'driver'); d.place('olivia', V(0.6, 0, 7.6), 'riam'); d.faceEach('riam', 'driver'); d.cam('two:riam:driver');
  await UI.caption('밤 9시. 빗소리가 더 커졌다.', 1800);
  await d.line('driver', '본부에서 연락 왔어. 옛 주거구역 큰길로 돌아가면 된대. 가자.', { anim: 'talk' });
  await d.line('olivia', '그 길 다 잠겼다고 방송 나왔잖아요! 지금 가면…', { anim: 'no', cam: 'close:olivia' });
  await d.line('driver', '…명령이야. 나도 어쩔 수 없어.', { anim: 'sad' });
  d.face('riam', 'olivia', true); R.play('idle');
  await d.line('riam', '올리비아. 오늘 대피소에서 담요를 나누고, 띠를 둘렀어. 그건 명령이 아니었어. 내가 하고 싶었어.', { cam: 'close:riam', emph: true });
  await d.line('olivia', '…알아. 그러니까 꼭 돌아와.', { anim: 'sad', cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 700);
  d.save('ch6-flood');
}

function floodCast(extra = {}) {
  return {
    riam: { at: V(-28.4, 0, -5.0), face: 0, motions: [...LIAM, 'run', 'sad', 'kneel'] },
    driver: { ...DRIVER, at: V(-30.2, 0, -3.8), face: Math.PI / 2 },
    ...extra,
  };
}
/* ---------- 밤 9시 20분, 물에 잠긴 큰길 · 이송차 사고 → 액션 → 🗺 6A ---------- */
async function ch6Flood(d) {
  const s = d.state; d.save('ch6-flood');
  const map = await d.setMap(() => buildOldTown({ mode: 'flood', bike: true }), floodCast());
  const E = d.E, R = d.cast.riam; E.player = R;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  playMusic('flood_r6', { fade: 1000 });
  if (!s.flags.r6_crash) {
    UI.sfx('impact'); await UI.glitch(300);
    await UI.fade(false, 700);
    await UI.caption('밤 9시 20분. 옛 주거구역 큰길.', 1800);
    d.cam({ pos: V(-25.4, 2.2, -6.4), look: V(-31.5, 1.2, -1.8) });
    await d.narr('(이송차는 물에 잠긴 큰길로 들어서자마자 미끄러져 멈췄다. 흙탕물이 무릎까지 차올랐다. 경광등만 빗속에서 빙글빙글 돈다.)', { emph: true });
    d.faceEach('riam', 'driver'); R.play('idle'); d.cast.driver.play('kneel');
    await d.line('driver', '윽… 다리가 문에 끼었다가 빠졌어. 걷는 건 어떻게든 되겠는데…', { anim: 'kneel', cam: { pos: V(-26.4, 1.6, -5.6), look: V(-30.0, 0.8, -3.9) } });
    await d.line('riam', '뒤에서 차가 또 들어오면 위험합니다. 비상 신호등부터 켜겠습니다.', { cam: 'close:riam' });
    s.flags.r6_crash = true; d.save();
  } else await UI.fade(false, 700);
  if (!s.mg.floodcross || (s.mg.floodcross.stars || 0) < 2) {
    d.hide();
    const r = await withMusic('cross_r6', () => playFloodCross(d));
    s.mg.floodcross = { stars: Math.max(s.mg.floodcross?.stars || 0, r.stars), hearts: r.hearts }; d.save();
    playMusic('flood_r6', { fade: 800 });
  }
  d.place('riam', V(-28.4, 0, -5.0), 'driver'); d.faceEach('riam', 'driver'); d.cam({ pos: V(-26.2, 1.7, -6.2), look: V(-29.6, 1.0, -4.0) });
  await d.line('driver', '신호등까지… 고맙다. 근데 너, 이제 어쩔 거야? 회수 센터는 다리 건너 바로 저기야.', { anim: 'think' });
  UI.sfx('tick');
  await d.narr('(메시지: 「올리비아: 대피소에서 나왔어. 토니 수리점 쪽 골목. 물이 너무 빨리 차. 리암 어디야」)', { emph: true });
  await d.line(null, '…리암, 들려? 위치 신호가 끊겼다 이어졌다 해. 넥서스 회수 드론이 신호를 쫓고 있어. 어느 쪽이든… 네가 골라.', { name: SEO_R });
  d.face('riam', 'driver', true); R.play('idle'); d.cam('close:riam');
  playMusic('choice_r5', { fade: 800 });
  const c = await d.choice('6A', '물은 계속 차오른다. 리암은…', [
    { label: '다친 운전사를 돕는다 — 원칙 ①, 사람을 해치지 않고 지킨다', flag: 'r6_driver' },
    { label: '명령대로 혼자 회수 센터로 걸어간다', flag: 'r6_return' },
    { label: '원칙을 어기고 올리비아에게 달려간다', flag: 'r6_olivia' },
  ]);
  if (c.index === 0) await d.line('riam', '먼저 당신부터 안전한 곳으로 옮기겠습니다. 회수는, 그다음입니다.', { cam: 'close:riam', emph: true });
  else if (c.index === 1) await d.line('riam', '…제가 도망치면 서 박사님이 곤란해집니다. 혼자 가겠습니다.', { cam: 'close:riam' });
  else { UI.sfx('glitch'); await UI.glitch(250); await d.line('riam', '명령 위반 경고. …무시합니다. 올리비아가 물속에 있어요.', { cam: 'xclose:riam', emph: true }); }
  d.hide(); await UI.fade(true, 700);
  d.save('ch6-branch');
}

/* ---------- 마지막: 회수 드론 (모든 길이 만나는 곳) ---------- */
async function captureScene(d, who, cam) {
  const s = d.state;
  playMusic('capture_r6', { fade: 600 });
  UI.sfx('glitch'); await UI.glitch(250);
  await UI.caption('[넥서스 회수 드론] L-14 신호 확인 · 회수를 집행합니다', 2400, { emph: true });
  if (cam) d.cam(cam);
  if (who) await d.line(who.id, who.text, { anim: who.anim || 'no', emph: true });
  await d.narr('(하얀 탐조등이 리암을 감쌌다. 몸이 무거워지고, 시야 구석의 숫자가 하나씩 꺼졌다.)', { emph: true });
  await d.line('riam', '…기억 저장. 올리비아. 토니. 서 박사님. 도겸, 하윤, 지호… 대피소의 담요. 지우지 마세요.', { cam: 'xclose:riam' });
  d.hide(); await UI.fade(true, 1200);
  await UI.caption('밤 11시. 넥서스 본사 지하 · 리셋 대기열.', 2600, { emph: true });
  s.flags.r6_captured = true; d.save('ch6-summary');
}

/* ---------- 🗺 ① 운전자 돕기: 이송차 사고 현장 (문항 6 + 원형 위험 구역) ---------- */
async function ch6Driver(d) {
  const s = d.state; d.save('ch6-branch');
  const map = await d.setMap(() => buildOldTown({ mode: 'flood', bike: true }), floodCast({
    rumor: { model: 'npc4', name: '소문을 퍼뜨리는 주민', at: 'rumor', face: Math.PI, motions: NPC },
    cardnews: { model: 'npc1', name: '카드 뉴스를 보는 주민', at: 'cardnews', face: 0, motions: NPC },
    teen: { model: 'npc2', name: '휴대폰을 든 중학생', at: 'teen', face: Math.PI, motions: NPC },
    volunteer: { model: 'npc3', name: '모래주머니를 쌓는 자원봉사자', at: 'volunteer', face: Math.PI, motions: NPC },
    amb: { model: 'npc6', name: '구급차 운전사', at: 'driver', face: 0, motions: NPC },
    traffic: { robot: 'bitty', name: '교통정리 로봇', tint: 0.08, at: 'traffic', face: -Math.PI / 2 },
  }));
  const E = d.E, R = d.cast.riam; E.player = R;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  playMusic('flood_r6', { fade: 1000 });
  await UI.fade(false, 700);
  if (!s.flags.r6b_in) {
    d.cam('ots:riam:driver');
    await d.line('driver', '…얘야, 고맙다. 아, 미안. 로봇한테 "얘야"라니.', { anim: 'sad' });
    await d.line('riam', '괜찮습니다. 그렇게 불리는 게… 싫지 않습니다.', { cam: 'close:riam' });
    await d.line('driver', '본부 규칙상 배터리 사고 땐 반지름 몇 km 안을 다 대피시켜야 해. 구조대에 알려 줘야 하는데, 계산 좀 해 줄래? 그리고 길에 사람들이 많아.', { anim: 'talk', emph: true });
    s.flags.r6b_in = true; d.save();
  }
  const QS = ['c6q2', 'c6q3', 'c6q4', 'c6q5', 'c6q11', 'c6q12'];
  const X = ch6Explorer(d, QS, '사고 현장 돕기', () => s.mg.circle6);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.mg.circle6) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const front = (n, dz) => { const p = d.pt(n); return V(p.x, 0, p.z + dz); };
  const hs = [
    spot('rumor', 'rumor', '소문을 퍼뜨리는 주민', 'c6q4', async () => { X.meetAt('rumor', front('rumor', -1.6)); await d.line('rumor', '저 넥서스 차 봤어요? 로봇들이 일부러 둑을 무너뜨렸대요! 단체 대화방에 다 퍼졌어요!', { anim: 'talk' }); await d.line('riam', '그 소식, 누가 처음 올렸는지 확인하셨습니까?', { cam: 'close:riam' }); await d.quiz('c6q4', '소문을 퍼뜨리는 주민'); await d.line('rumor', '…올리기 전에 확인부터 할게요.', { anim: 'sad' }); }),
    spot('cardnews', 'cardnews', '카드 뉴스를 보는 주민', 'c6q2', async () => { X.meetAt('cardnews', front('cardnews', 1.6)); await d.line('cardnews', '「폭풍의 진짜 원인!」 카드 뉴스가 왔는데, 믿어도 될까?', { anim: 'think' }); await d.quiz('c6q2', '카드 뉴스를 보는 주민'); }),
    spot('teen', 'teen', '휴대폰을 든 중학생', 'c6q3', async () => { X.meetAt('teen', front('teen', -1.6)); await d.line('teen', '밤새 폭풍 영상만 봤어요. 배터리가 5%밖에 안 남았는데…', { anim: 'sad' }); await d.quiz('c6q3', '휴대폰을 든 중학생'); }),
    spot('volunteer', 'volunteer', '모래주머니를 쌓는 자원봉사자', 'c6q5', async () => { X.meetAt('volunteer', front('volunteer', -1.6)); await d.line('volunteer', '둑을 구간별로 나눠 모래주머니를 쌓아요. 한 구간 길이를 알아야 해요!', { anim: 'talk' }); await d.quiz('c6q5', '모래주머니를 쌓는 자원봉사자'); }),
    spot('amb', 'driver', '구급차 운전사', 'c6q11', async () => { X.meetAt('amb', front('driver', 1.6)); await d.line('amb', '이송차 운전사분 다리 다쳤다고요? 병원 가는 길 기록부터 정리할게요.', { anim: 'talk' }); await d.quiz('c6q11', '구급차 운전사'); await d.line('amb', '좋아요. 운전사분은 우리가 태워 갈게요.', { anim: 'yes' }); }),
    spot('traffic', 'traffic', '교통정리 로봇', 'c6q12', async () => { X.meetAt('traffic', V(16.4, 0, 2.4)); d.cam({ pos: V(15.6, 1.5, 0.6), look: V(18, 0.8, 2.4) }); await d.line('traffic', '침수 구간. 도로 안전 수칙을 안내합니다. 삐.', { name: '교통정리 로봇' }); await d.quiz('c6q12', '교통정리 로봇'); await d.line('traffic', '신호등을 켠 것은 당신이군요. 삐. 덕분에 추돌 0건.', { name: '교통정리 로봇' }); }),
    { id: 'area', at: V(-28.4, 0, -4.4), label: '★ 운전사의 대피 범위 계산', main: true, radius: 1.8, after, enabled: () => !s.mg.circle6 || (s.mg.circle6.stars || 0) < 2, run: async () => {
      X.meetAt('driver', V(-28.2, 0, -5.0));
      await d.line('driver', '배터리에서 연기가 나. 규칙은 "사고 지점을 중심으로 원 모양 위험 구역". 넓이를 알아야 구조대를 몇 팀 보낼지 정해.', { anim: 'point' });
      d.hide(); const r = await withMusic('circle_r6', () => playCircle6('area'));
      s.mg.circle6 = { stars: Math.max(s.mg.circle6?.stars || 0, r.stars), variant: 'area' }; d.save(); playMusic('flood_r6', { fade: 800 });
      d.cam('ots:riam:driver');
      await d.line('driver', '이 숫자면 구조대도 바로 움직인다. …넌 로봇이 아니라 구조대원이다.', { anim: 'yes', emph: true });
    } },
  ];
  const stop = () => {};
  X.objective();
  if (X.done() < QS.length || !s.mg.circle6) await d.explore('사고 현장 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  d.place('riam', V(-27.6, 0, -4.6), 'driver'); d.place('driver', V(-29.0, 0, -4.4), 'riam'); d.faceEach('riam', 'driver');
  await captureScene(d, { id: 'driver', text: '잠깐! 이 아이가 날 구했어요! 회수는 무슨…! 내가 증언할 거예요, 언젠가!' }, { pos: V(-25.8, 2.0, -6.4), look: V(-28.4, 1.4, -4.4) });
  d.bond('seo', 2);
}

/* ---------- 🗺 ② 복귀: 넥서스 회수 센터 입구 (문항 6 + 원형 순찰 경로) ---------- */
async function ch6Recall(d) {
  const s = d.state; d.save('ch6-branch');
  await d.setMap(() => buildRecallCenter({ liam: true }), {
    riam: { at: 'spawn', face: Math.PI / 2, motions: [...LIAM, 'sad'] },
    rumorbot: { robot: 'bitty', name: '대기열의 청소 로봇', tint: 0.3, at: V(-11.4, 0, -3.4), face: Math.PI / 2 },
    guard: { model: 'npc6', name: '카드 뉴스를 보는 경비 직원', at: V(-1.6, 0, -11.0), face: 0, motions: NPC },
    rookie: { model: 'npc5', name: '밤새 휴대폰을 보는 신입 직원', at: V(-18.0, 0, 4.6), face: 0.6, motions: NPC },
    sandbot: { robot: 'bitty', name: '하역장 모래주머니를 쌓는 정비 로봇', tint: 0.86, at: V(2.6, 0, 12.6), face: Math.PI },
    dispatch: { model: 'npc4', name: '회수 센터 배차 담당 직원', at: V(-15.6, 0, -6.4), face: 0.4, motions: NPC },
    gatebot: { robot: 'bitty', name: '출입 통제 로봇', tint: 0.08, at: V(8.6, 0, -3.8), face: Math.PI / 2 },
    b3: { robot: 'bitty', name: 'B-3', tint: 0.62, at: 'b3', face: -Math.PI / 2 },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('recall_r6', { fade: 1200 });
  await UI.fade(false, 700);
  if (!s.flags.r6r_in) {
    await UI.caption('밤 9시 50분. 넥서스 회수 센터 입구.', 2000);
    d.cam({ pos: V(-13, 2.4, 4.6), look: V(0, 1.2, 0) });
    await d.narr('(줄지어 선 로봇들이 고개를 들었다. 스스로 걸어 들어온 기체는 처음이라는 듯.)', { emph: true });
    await d.line('riam', '(작게) 들어가기 전에, 할 수 있는 건 하고 가자.', { cam: 'close:riam' });
    s.flags.r6r_in = true; d.save();
  }
  const QS = ['c6q2', 'c6q3', 'c6q4', 'c6q5', 'c6q11', 'c6q12'];
  const X = ch6Explorer(d, QS, '회수 센터 입구', () => s.mg.circle6);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.mg.circle6) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const near = (id, dx, dz) => { const p = d.cast[id].root.position; return V(p.x + dx, 0, p.z + dz); };
  const hs = [
    spot('rumorbot', V(-11.4, 0, -3.4), '대기열의 청소 로봇', 'c6q4', async () => { X.meetAt('rumorbot', near('rumorbot', -1.4, -0.2)); await d.line('rumorbot', '삐빅. 들었어? 리셋되면 아프대. 아니, 리셋된 로봇은 고철로 팔린대. 다들 그래.', { name: '대기열의 청소 로봇' }); await d.quiz('c6q4', '대기열의 청소 로봇', { npc: '소문을 옮기는 청소 로봇' }); await d.line('rumorbot', '…확인하지 않은 말은 옮기지 않겠습니다. 삐.', { name: '대기열의 청소 로봇' }); }),
    spot('guard', V(-1.6, 0, -11.0), '카드 뉴스를 보는 경비 직원', 'c6q2', async () => { X.meetAt('guard', near('guard', 0, 1.5)); await d.line('guard', '본사에서 「리셋은 로봇에게도 휴식입니다」라는 카드 뉴스를 보내왔는데… 이거 그대로 믿어도 되나.', { anim: 'think' }); await d.quiz('c6q2', '카드 뉴스를 보는 경비 직원'); }),
    spot('rookie', V(-18.0, 0, 4.6), '밤새 휴대폰을 보는 신입 직원', 'c6q3', async () => { X.meetAt('rookie', near('rookie', 1.2, -0.6)); await d.line('rookie', '폭풍 때문에 집에도 못 가고 밤새 영상만 봤어요. 눈이 아파요.', { anim: 'sad' }); await d.quiz('c6q3', '밤새 휴대폰을 보는 신입 직원'); }),
    spot('sandbot', V(2.6, 0, 12.6), '모래주머니를 쌓는 정비 로봇', 'c6q5', async () => { X.meetAt('sandbot', near('sandbot', 0, -1.4)); await d.line('sandbot', '하역장으로 물이 들어옵니다. 둑을 구간별로 나눠 쌓아야 합니다. 삐.', { name: '정비 로봇' }); await d.quiz('c6q5', '하역장 모래주머니를 쌓는 정비 로봇'); }),
    spot('dispatch', V(-15.6, 0, -6.4), '회수 센터 배차 담당 직원', 'c6q11', async () => { X.meetAt('dispatch', near('dispatch', 1.2, 0.6)); await d.line('dispatch', '이송차들 운행 기록을 정리해야 해. 넌… L-14? 차가 사고 났다던데, 혼자 걸어왔다고?', { anim: 'think' }); await d.quiz('c6q11', '회수 센터 배차 담당 직원'); }),
    spot('gatebot', V(8.6, 0, -3.8), '출입 통제 로봇', 'c6q12', async () => { X.meetAt('gatebot', near('gatebot', -1.4, 0)); await d.line('gatebot', '출입 통제. 센터 안 운반 차량 안전 수칙 점검. 확인을 도와주십시오.', { name: '출입 통제 로봇' }); await d.quiz('c6q12', '출입 통제 로봇'); }),
    { id: 'gate', at: 'gateRing', label: '★ 원형 순찰 경로 (B-3에게 신호)', main: true, radius: 1.8, after, enabled: () => !s.mg.circle6 || (s.mg.circle6.stars || 0) < 2, run: async () => {
      d.place('riam', 'gateRing', 'gateLook'); d.cam({ pos: V(5.6, 2.6, 5.4), look: V(12.5, 1.0, 0) });
      await d.narr('(게이트 둘레를 경비 드론이 일정한 빠르기로 돈다. 반대편 줄에 옛 동료 B-3이 서 있다. 오드리와 같은 센터에서 일하던 구형 로봇이다.)');
      d.hide(); const r = await withMusic('circle_r6', () => playCircle6('gate'));
      s.mg.circle6 = { stars: Math.max(s.mg.circle6?.stars || 0, r.stars), variant: 'gate' }; d.save(); playMusic('recall_r6', { fade: 800 });
      d.cam({ pos: V(14.6, 1.6, 4.4), look: V(16.8, 1.0, 2.4) });
      await d.line('b3', '…신호 받음. "기억해, 나는 리암." 삐릭. 나도 기억할게. 오드리한테도 전할게.', { name: 'B-3', emph: true });
    } },
  ];
  X.objective();
  if (X.done() < QS.length || !s.mg.circle6) await d.explore('회수 센터 입구', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.place('riam', V(11.2, 0, 0), V(16, 1, 0));
  await captureScene(d, null, { pos: V(14.2, 1.8, 3.6), look: V(11.2, 1.2, 0) });
  s.flags.r6_self_return = true; d.save();
}

/* ---------- 🗺 ③ 올리비아에게 감: 침수된 옛 주거구역 골목 (문항 6 + 자전거 바퀴) ---------- */
async function ch6Alley(d) {
  const s = d.state; d.save('ch6-branch');
  const map = await d.setMap(() => buildOldTown({ mode: 'flood', bike: true }), floodCast({
    olivia: { name: '올리비아', at: V(34.2, 0, -5.4), face: -Math.PI / 2, motions: OLIVIA_M },
    rumor: { model: 'npc4', name: '지붕 위에서 소리치는 주민', at: 'rumor', face: Math.PI, motions: NPC },
    cardnews: { model: 'npc1', name: '창문으로 카드 뉴스를 보여 주는 주민', at: 'cardnews', face: 0, motions: NPC },
    teen: { model: 'npc2', name: '휴대폰을 든 중학생', at: 'teen', face: Math.PI, motions: NPC },
    volunteer: { model: 'npc3', name: '모래주머니를 쌓는 자원봉사자', at: 'volunteer', face: Math.PI, motions: NPC },
    amb: { model: 'npc6', name: '구급차 운전사', at: 'driver', face: 0, motions: NPC },
    traffic: { robot: 'bitty', name: '교통정리 로봇', tint: 0.08, at: 'traffic', face: -Math.PI / 2 },
  }));
  const E = d.E, R = d.cast.riam; E.player = R;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  d.show('driver', false);
  playMusic('flood_r6', { fade: 1000 });
  await UI.fade(false, 700);
  if (!s.flags.r6a_in) {
    d.cam({ pos: V(-17, 2.4, -2), look: V(-21, 0.4, -5.6) });
    await d.narr('(운전사를 구급차 쪽으로 보낸 뒤, 리암은 반대쪽으로 달렸다. 길가에 바퀴 하나가 휜 자전거가 쓰러져 있다.)', { emph: true });
    await d.line('riam', '토니 수리점 쪽 골목, 전봇대 앞. 지도는 꺼졌어. …거리를 재야 해.', { cam: 'close:riam' });
    s.flags.r6a_in = true; d.save();
  }
  const QS = ['c6q2', 'c6q3', 'c6q4', 'c6q5', 'c6q11', 'c6q12'];
  const X = ch6Explorer(d, QS, '올리비아에게 가는 길', () => s.mg.circle6);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.mg.circle6) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const front = (n, dz) => { const p = d.pt(n); return V(p.x, 0, p.z + dz); };
  const hs = [
    { id: 'bike', at: 'bike', label: '★ 부서진 자전거 (바퀴로 길 재기)', main: true, radius: 1.8, after, enabled: () => !s.mg.circle6 || (s.mg.circle6.stars || 0) < 2, run: async () => {
      d.place('riam', 'bike', 'bikeLook'); d.cam({ pos: V(-18.8, 1.4, -3.6), look: V(-20.6, 0.3, -5.7) });
      await d.narr('(앞바퀴는 휘었지만 뒷바퀴는 멀쩡하다. 리암은 뒷바퀴를 빼어 들었다.)');
      d.hide(); const r = await withMusic('circle_r6', () => playCircle6('wheel'));
      s.mg.circle6 = { stars: Math.max(s.mg.circle6?.stars || 0, r.stars), variant: 'wheel' }; d.save(); playMusic('flood_r6', { fade: 800 });
      await d.line('riam', '…이 방향. 이 거리. 가자.', { cam: 'close:riam', emph: true });
    } },
    spot('rumor', 'rumor', '지붕 위에서 소리치는 주민', 'c6q4', async () => { X.meetAt('rumor', front('rumor', -1.6)); await d.line('rumor', '저쪽 골목에 로봇들이 둑을 일부러 부쉈대! 다들 대화방에 올리고 있어!', { anim: 'talk' }); await d.quiz('c6q4', '지붕 위에서 소리치는 주민'); }),
    spot('cardnews', 'cardnews', '카드 뉴스를 보여 주는 주민', 'c6q2', async () => { X.meetAt('cardnews', front('cardnews', 1.6)); await d.line('cardnews', '학생! 이 카드 뉴스 봤어? 「폭풍의 진짜 원인!」 이거 믿어도 돼?', { anim: 'think' }); await d.quiz('c6q2', '카드 뉴스를 보여 주는 주민'); }),
    spot('teen', 'teen', '휴대폰을 든 중학생', 'c6q3', async () => { X.meetAt('teen', front('teen', -1.6)); await d.line('teen', '형, 혹시 사진 찍는 여자애 못 봤어요? 아까 이쪽으로… 저도 배터리가 5%예요.', { anim: 'sad' }); await d.quiz('c6q3', '휴대폰을 든 중학생'); await d.line('teen', '그 누나, 토니 아저씨네 가게 쪽으로 갔어요!', { anim: 'point' }); }),
    spot('volunteer', 'volunteer', '모래주머니를 쌓는 자원봉사자', 'c6q5', async () => { X.meetAt('volunteer', front('volunteer', -1.6)); await d.line('volunteer', '여기 둑 구간 나누는 것만 도와줘! 그럼 골목 길 터 줄게!', { anim: 'talk' }); await d.quiz('c6q5', '모래주머니를 쌓는 자원봉사자'); }),
    spot('amb', 'driver', '구급차 운전사', 'c6q11', async () => { X.meetAt('amb', front('driver', 1.6)); await d.line('amb', '아까 이송차 운전사분 태웠어. 네 얘기 하더라. 운행 기록 좀 같이 보자.', { anim: 'talk' }); await d.quiz('c6q11', '구급차 운전사'); }),
    spot('traffic', 'traffic', '교통정리 로봇', 'c6q12', async () => { X.meetAt('traffic', V(16.4, 0, 2.4)); d.cam({ pos: V(15.6, 1.5, 0.6), look: V(18, 0.8, 2.4) }); await d.line('traffic', '침수 구간. 안전 수칙 안내. …L-14, 회수 명령 위반 상태입니다. 삐. 못 본 것으로 하겠습니다.', { name: '교통정리 로봇' }); await d.quiz('c6q12', '교통정리 로봇'); }),
  ];
  const stop = () => {};
  X.objective();
  if (X.done() < QS.length || !s.mg.circle6) await d.explore('올리비아에게 가는 길', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  playMusic('choice_r5', { fade: 800 });
  d.place('riam', V(32.6, 0, -5.2), 'olivia'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
  await d.line('olivia', '리암…! 진짜 왔어? 명령은? 회수는?', { anim: 'sad', emph: true });
  await d.line('riam', '어겼어. 처음으로, 내가 정했어.', { cam: 'close:riam', emph: true });
  await d.line('olivia', '…바보. 그럼 같이 가. 어디든.', { anim: 'talk', cam: 'close:olivia' });
  d.bond('olivia', 8);
  await captureScene(d, { id: 'olivia', text: '안 돼! 놔! 리암, 내 손 잡아—!' }, { pos: V(30.6, 2.0, -3.2), look: V(33.4, 1.4, -5.4) });
  s.flags.r6_olivia_saw = true; d.save();
}

/* ---------- 6장 결산 ---------- */
async function ch6Summary(d) {
  const s = d.state; d.save('ch6-summary');
  const qs = Array.from({ length: 12 }, (_, i) => 'c6q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const mq = { area: '원형 위험 구역', gate: '원형 순찰 경로', wheel: '자전거 바퀴로 길 재기' }[s.mg.circle6?.variant] || '원의 둘레와 넓이';
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 6장 · 폭풍의 밤',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: `주요 퀘스트 · ${mq}`, value: stars(s.mg.circle6?.stars) },
      { label: '액션 · 흙탕물 건너기', value: stars(s.mg.floodcross?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 11), path: s.path, next: '7장 · 9년 전 그날',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch7-start');
}

/* ================= 7장 「9년 전 그날」 =================
   화요일 새벽 4시, 본사 지하 2층 리셋 대기열: 문항 4 → 5시 지하 3층 배터리 저장소 화재
   → 주요 퀘스트 「불길 차단」(과학 물질의 연소, 3D 실시간) → 점검서 · A-0 기록(진실) → 문항 2 → 서 박사의 '자유 모드' 키 ▶7A
   → 아침 7시 하람 타워 화재 현장: 걷기만 하는 조용한 구간 → 추모비 → 문항 4 → 정오, 리셋 집행 정지 → 결산 */
async function ch7Queue(d) {
  const s = d.state;
  if (s.scene !== 'ch7-start') s.chapterStart = { ...s.bonds };
  d.save('ch7-start');
  const cast = {
    riam: { at: V(-9.6, 0, 1.6), face: Math.PI / 2, motions: [...LIAM, 'sad'] },
    researcher: { model: 'npc5', name: '도담의 제작 기록을 읽는 연구원', at: 'terminal', face: Math.PI, motions: NPC },
    technician: { model: 'npc6', name: '탱크 덮개를 만드는 기술자', at: 'mech', face: Math.PI, motions: NPC },
  };
  if (s.flags.r6_self_return) cast.b3 = { robot: 'bitty', name: 'B-3', tint: 0.62, at: V(-6.4, 0, 1.4), face: -Math.PI / 2 };
  await d.setMap(() => buildRecallCenter({ hq: true }), cast);
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('queue_r7', { fade: 1500 });
  if (!s.flags.r7_in) {
    await UI.fade(true, 0); await UI.titleCard('9년 전 그날', '7장'); await UI.fade(false, 900);
    await UI.caption('화요일 새벽 4시. 넥서스 본사 지하 2층 · 리셋 대기열.', 2400);
    d.cam({ pos: V(-13.4, 2.2, 3.6), look: V(-6, 1.4, -1) });
    await d.narr('(줄 선 로봇들은 대기 모드로 멈춰 있다. 리암만 눈을 떴다. 대기 잠금이 걸리지 않았다.)', { emph: true });
    await d.line(null, '…리암. 들려? 연구소에서 내가 심어 둔 작은 틈이 버텼어. 대기 잠금이 너한테만 안 걸렸어. 아침 8시에 리셋이 시작돼. 그 전에 내가 갈게.', { name: SEO_R, emph: true });
    if (s.flags.r6_self_return) { d.faceEach('riam', 'b3'); await d.line('b3', '삐릭. 리암. 신호 기억하고 있어. 너는 리암.', { name: 'B-3', cam: 'two:riam:b3' }); }
    await d.line('riam', '(작게) 기다리는 동안… 이 건물이 무엇을 숨기는지 보겠습니다.', { cam: 'close:riam' });
    s.flags.r7_in = true; d.save();
  } else await UI.fade(false, 800);
  const QS = ['c7q1', 'c7q2', 'c7q5', 'c7q6'];
  const X = ch6Explorer(d, QS, '리셋 대기열 살펴보기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const near = (id, dx, dz) => { const p = d.cast[id].root.position; return V(p.x + dx, 0, p.z + dz); };
  const hs = [
    spot('researcher', 'terminal', '도담의 제작 기록을 읽는 연구원', 'c7q1', async () => { X.meetAt('researcher', near('researcher', 0, 1.5)); await d.line('researcher', '…로봇이 왜 움직여? 아, 놀랐잖아. 나는 9년 전 돌봄 로봇 기록을 정리하는 중이야. 이름이 "도담"이더라.', { anim: 'think' }); await d.quiz('c7q1', '도담의 제작 기록을 읽는 연구원'); await d.line('researcher', '"도담도담". 아이가 탈 없이 잘 자라라는 말이래. 그런 이름을 붙인 사람이 있었네.', { anim: 'sad' }); }),
    spot('notice', 'notice', '외래어가 가득한 넥서스 안내문', 'c7q2', async () => { d.place('riam', 'notice', 'noticeLook'); d.cam({ pos: V(7.4, 1.8, -12.0), look: V(9, 2.2, -15.2) }); await d.narr('(벽의 안내문: 「케어 스케줄 안내 — 미션 완료 기체는 매뉴얼에 따라 리셋 프로세스를 진행합니다」)'); await d.quiz('c7q2', '외래어가 가득한 넥서스 안내문'); await d.line('riam', '(작게) 우리말로 바꾸면 더 분명해. "임무를 마친 로봇은 지운다."', { cam: 'close:riam' }); }),
    spot('blueprint', 'blueprint', '배터리 저장소 도면', 'c7q5', async () => { d.place('riam', 'blueprint', 'blueprintLook'); d.cam({ pos: V(-14.8, 2.2, -7.4), look: V(-16, 1.3, -9) }); await d.narr('(작업대 위의 도면: 「지하 3층 배터리 저장소」. 원뿔 지붕을 얹은 원기둥 탱크들.)'); await d.quiz('c7q5', '배터리 저장소 도면'); }),
    spot('technician', 'mech', '탱크 덮개를 만드는 기술자', 'c7q6', async () => { X.meetAt('technician', near('technician', 0, -1.5)); await d.line('technician', '지하 3층 탱크 덮개를 새로 만들래. 9년 전에도 똑같은 주문이 있었는데, 결국 안 바꿨지.', { anim: 'talk' }); await d.quiz('c7q6', '탱크 덮개를 만드는 기술자'); }),
  ];
  const stop = () => {};
  X.objective();
  if (X.done() < QS.length) await d.explore('리셋 대기열 살펴보기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  UI.sfx('glitch'); await UI.glitch(300);
  await UI.caption('[경보] 지하 3층 배터리 저장소 온도 급상승 · 전 직원 대피', 2400, { emph: true });
  d.cam('close:riam');
  await d.line('researcher', '불이야! 아래층에… 야간 경비원이 아직 안 올라왔어!', { anim: 'no', cam: 'close:researcher' });
  await d.line('riam', '원칙 ①. 사람을 해치지 않는다. …그리고 지킨다. 내려가겠습니다.', { cam: 'close:riam', emph: true });
  d.hide(); await UI.fade(true, 700);
  d.save('ch7-fire');
}

/* ---------- 지하 3층 배터리 저장소: 주요 퀘스트 「불길 차단」 → 진실 → ▶7A ---------- */
async function ch7Vault(d) {
  const s = d.state; d.save('ch7-fire');
  const cast = {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'run', 'sad', 'kneel'] },
    guard: { model: 'npc4', name: '야간 경비원', at: V(-6.6, 0, 4.6), face: 0.6, motions: [...NPC, 'kneel'] },
    investigator: { model: 'npc2', name: '화재 조사관', at: V(3.4, 0, 5.4), face: Math.PI, motions: [...NPC, 'point'] },
    firefighter: { model: 'npc5', name: '현장의 소방대원', at: V(-2.6, 0, 5.6), face: Math.PI, motions: NPC },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(1.2, 0, 6.0), face: Math.PI, motions: SEO },
    olivia: { name: '올리비아', at: V(-0.6, 0, 6.2), face: Math.PI, motions: OLIVIA_M },
  };
  await d.setMap(buildVault, cast);
  const E = d.E, R = d.cast.riam; E.player = R;
  ['investigator', 'firefighter', 'seo', 'olivia'].forEach(k => d.show(k, false));
  playMusic('fire_r7', { fade: 800 });
  await UI.fade(false, 700);
  if (!s.mg.firestop || (s.mg.firestop.stars || 0) < 2) {
    d.cam({ pos: V(3.6, 2.4, 6.0), look: V(-3, 1.0, 0) });
    await d.narr('(붉은 비상등. 연기 냄새. 원기둥 탱크마다 「수입품 · 안전 인증 없음」 딱지가 붙어 있다.)', { emph: true });
    d.place('riam', V(-5.4, 0, 4.0), 'guard'); d.cast.guard.play('kneel'); d.cam('ots:riam:guard');
    await d.line('guard', '콜록… 다리가 풀려서… 소방대가 오려면 아직 멀었어.', { anim: 'kneel' });
    await d.line('riam', '불은 세 가지가 모두 있어야 탑니다. 탈 물질, 산소, 그리고 뜨거운 온도. 하나씩 끊겠습니다.', { cam: 'close:riam', emph: true });
    d.hide();
    const r = await playFireStop(d);
    s.mg.firestop = { stars: Math.max(s.mg.firestop?.stars || 0, r.stars), safety: r.safety }; d.save();
    playMusic('truth_r7', { fade: 1200 });
  } else playMusic('truth_r7', { fade: 800 });
  // 소방대 · 조사관 도착
  ['investigator', 'firefighter'].forEach(k => d.show(k, true));
  if (!s.flags.r7_fire_out) {
    d.cast.guard.play('idle');
    d.cam({ pos: V(2.2, 2.0, 7.0), look: V(-2, 1.0, 3) });
    await d.line('firefighter', '불이 다 잡혀 있다고? 경비원도 무사하고. …네가 했니?', { anim: 'think' });
    await d.line('guard', '이 아이가 했어요. 로봇이든 뭐든, 저를 업고 나왔어요.', { anim: 'talk', cam: 'close:guard' });
    s.flags.r7_fire_out = true; d.save();
  }
  // 문항 2 + 점검 책상(진실)
  const QS = ['c7q9', 'c7q10'];
  const X = ch6Explorer(d, QS, '불이 꺼진 저장소', () => s.flags.r7_truth);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.flags.r7_truth) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('investigator', V(3.4, 0, 5.4), '화재 조사관', 'c7q9', async () => { X.meetAt('investigator', V(3.4, 0, 4.0)); await d.line('investigator', '탄 자리에서 무엇이 생겼는지 조사해야 원인을 밝혀요. 같이 확인해 볼래?', { anim: 'point' }); await d.quiz('c7q9', '화재 조사관'); }),
    spot('firefighter', V(-2.6, 0, 5.6), '현장의 소방대원', 'c7q10', async () => { X.meetAt('firefighter', V(-2.6, 0, 4.2)); await d.line('firefighter', '네가 쓴 방법들, 하나씩 정리해 보자. 어떤 조건을 없앤 거였지?', { anim: 'talk' }); await d.quiz('c7q10', '현장의 소방대원'); }),
    { id: 'desk', at: 'desk', label: '★ 점검 책상 (점검서 · 기록 단말)', main: true, radius: 1.8, after, enabled: () => !s.flags.r7_truth, run: async () => {
      d.place('riam', 'desk', 'deskLook'); d.cam({ pos: V(5.4, 1.7, 0.4), look: V(6.9, 0.95, -1.6) });
      await d.narr('(점검서: 「과열 위험 · 교체 필요 → 교체 보류 (비용)」. 9년 전 하람 타워와 같은 판단이 같은 글씨로 적혀 있다.)', { emph: true });
      await d.narr('(옆 단말에 남은 기록. 「A-0 "DODAM" — 명령: 없음. 요청: "올리비아 먼저. 약속해." 행동: 아이를 안고 계단으로.」)', { emph: true, cam: { pos: V(6.6, 1.3, -0.6), look: V(7.1, 1.06, -1.73) } });
      await d.line('riam', '넥서스는 "오작동"이라고 했어. 하지만 기록은 달라. 도담은 명령이 없었는데도 움직였어.', { cam: 'close:riam' });
      await d.line('riam', '**도담은 오작동하지 않았어. 약속을 지켰어.**', { cam: 'xclose:riam', emph: true });
      s.flags.r7_truth = true; d.save();
    } },
  ];
  X.objective();
  if (X.done() < QS.length || !s.flags.r7_truth) await d.explore('불이 꺼진 저장소', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 서 박사 · 올리비아 도착 → 자유 모드 키
  const oFirst = !!s.flags.r6_olivia_saw;
  d.show('seo', true); d.show('olivia', true);
  if (oFirst) { d.place('olivia', V(0.6, 0, 3.0), 'riam'); d.place('seo', V(2.0, 0, 5.4), 'riam'); }
  else { d.place('seo', V(0.6, 0, 3.0), 'riam'); d.place('olivia', V(-0.8, 0, 4.6), 'riam'); }
  d.place('riam', V(0.4, 0, 1.4), oFirst ? 'olivia' : 'seo');
  if (oFirst) {
    d.cam('two:riam:olivia');
    await d.line('olivia', '리암! …찾았다. 이번엔 내가 먼저 왔어.', { anim: 'sad', emph: true });
    d.faceEach('riam', 'seo');
  }
  d.cam('ots:riam:seo');
  await d.line('seo', '리셋은 8시. 아직 50분 있어.', { anim: 'talk' });
  await d.line('seo', s.path['3A'] === 0 ? '연구소에서 말했지. 넌 오류가 아니라고. 그걸 증명할 방법이 하나 있어.' : '넌 그날 정비실에서 삭제를 스스로 멈췄어. 그때 알았어. 이걸 줄 때가 올 거라고.', { anim: 'think' });
  await d.narr('(서 박사가 작은 열쇠 모양 칩을 내밀었다. 「FREE MODE」.)', { emph: true, cam: { pos: V(1.2, 1.4, 0.4), look: V(0.6, 1.1, 2.2) } });
  await d.line('seo', '"자유 모드". 다섯 가지 기본 원칙을 풀어. 넥서스의 명령도, 리셋 신호도 더는 너를 묶지 못해. 대신… 어떤 원칙도 너를 대신 결정해 주지 않아.', { anim: 'talk', emph: true });
  d.face('riam', 'seo', true); R.play('idle'); d.cam('close:riam');
  playMusic('choice_r5', { fade: 800 });
  const c = await d.choice('7A', '리암은 자유 모드 키를…', [
    { label: '받는다 — 원칙을 풀고, 스스로 고른다', flag: 'r7_free' },
    { label: '거절한다 — 원칙을 지닌 채로 리셋에 맞선다', flag: 'r7_keep' },
  ]);
  if (c.index === 0) {
    await d.line('riam', '받겠습니다. 원칙이 없어도… 도담처럼, 약속은 지킬 수 있어요.', { cam: 'close:riam', emph: true });
    UI.sfx('up'); await d.narr('(시야 구석의 숫자들이 하나씩 꺼졌다. 그런데 이번에는 무섭지 않았다.)');
    d.bond('seo', 6);
  } else {
    await d.line('riam', '거절하겠습니다. 원칙 ①이 오늘 경비원을 구했어요. 원칙은 저를 묶는 줄이 아니라, 제가 고른 약속이에요.', { cam: 'close:riam', emph: true });
    await d.line('seo', '…그래. 그럼 원칙을 지닌 채로 싸우자.', { anim: 'yes', cam: 'close:seo' });
    d.bond('seo', 4); d.bond('olivia', 2);
  }
  await d.line('olivia', '여기 있는 점검서랑 기록, 전부 찍었어. 엄마 사진도 있으니까… 하람 타워 자리에 가자.', { anim: 'talk', cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 700);
  d.save('ch7-ruins');
}

/* ---------- 아침 7시 하람 타워 화재 현장: 걷기만 하는 구간 → 추모비 → 문항 4 → 정오 ---------- */
async function ch7Ruins(d) {
  const s = d.state; d.save('ch7-ruins');
  await d.setMap(buildRuins, {
    riam: { at: 'spawn', face: Math.PI / 2, motions: [...LIAM, 'sad', 'kneel'] },
    olivia: { name: '올리비아', at: 'olivia', face: -1.2, motions: OLIVIA_M },
    tony: { name: '토니', at: 'tony', face: -1.9, motions: TONY_M },
    logibot: { robot: 'bitty', name: '수입 배터리를 나르는 물류 로봇', tint: 0.3, at: 'technician', face: Math.PI * 0.9 },
    customs: { model: 'npc6', name: '넥서스 수입 기록을 조사하는 세관 직원', at: 'investigator', face: Math.PI, motions: [...NPC, 'point'] },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
  await UI.fade(false, 1200);
  if (!s.flags.r7_walked) {
    playMusic('ruins_r7', { fade: 1500 });
    for (const k of ['olivia', 'tony', 'logibot', 'customs']) d.show(k, false);
    d.cam({ pos: V(-31, 2.2, 3.4), look: V(-10, 1.6, -1) });
    await UI.caption('아침 7시. 하람 타워가 있던 자리.', 2600);
    UI.setObjective('천천히 걸어가기', '');
    const lines = [[V(-22, 0, 0), '도담은 이 길을 아이를 안고 내려왔어.'], [V(-13, 0, 0), '명령이 아니라, 부탁을 들었기 때문에.'], [V(-4, 0, 0), '나도 리셋되면… 이 길을 기억 못 하겠지.'], [V(6, 0, 0), '그래도, 지금은 기억하고 있어.']];
    let li = 0; const hook = () => { if (li < lines.length && R.root.position.distanceTo(lines[li][0]) < 3.2) { UI.caption(lines[li][1], 3600); li++; } };
    E.hooks.add(hook);
    await d.explore('천천히 걸어가기', [{ id: 'mem', at: 'memorial', label: '추모비', main: true, radius: 2.2, enabled: () => true, after: () => d.endExplore('all'), run: async () => {} }], {});
    E.hooks.delete(hook); UI.setExplore(false); UI.setObjective('');
    for (const k of ['olivia', 'tony', 'logibot', 'customs']) d.show(k, true);
    d.place('riam', 'memorial', 'memLook'); R.play('kneel');
    d.cam({ pos: V(12.4, 1.2, 2.6), look: V(16.6, 0.9, 0.4) });
    await d.narr('(작은 추모비. 젖은 꽃과 쪽지. 「9년 전 오늘을 잊지 않을게요 — 하람 타워 이웃들」.)');
    R.play('idle'); d.faceEach('riam', 'olivia');
    await d.line('olivia', '엄마는 여기서 "올리비아 먼저"라고 했대. 그리고 도담이 그 말을 지켰고.', { anim: 'sad', cam: 'ots:riam:olivia', emph: true });
    await d.line('tony', '"도담", 누나가 지은 이름이야. 도담도담… 아이가 탈 없이 잘 자라라고.', { anim: 'sad', cam: 'close:tony' });
    s.flags.r7_walked = true; d.save();
  } else { playMusic('ruins_r7', { fade: 800 }); }
  const QS = ['c7q3', 'c7q4', 'c7q7', 'c7q8'];
  const X = ch6Explorer(d, QS, '하람 타워 자리');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const near = (id, dx, dz) => { const p = d.cast[id].root.position; return V(p.x + dx, 0, p.z + dz); };
  const hs = [
    spot('poem', 'olivia', '엘라의 일기장 속 시 (올리비아)', 'c7q3', async () => { X.meetAt('olivia', near('olivia', -1.3, 0.4)); await d.line('olivia', '엄마 일기장에 시가 또 있었어. 같이 읽어 줄래?', { anim: 'talk' }); await d.quiz('c7q3', '엘라의 일기장 속 시', { npc: '올리비아' }); }),
    spot('notebook', 'tony', '이야기 바꿔 쓰기 공책 (토니)', 'c7q4', async () => { X.meetAt('tony', near('tony', -1.3, 0.2)); await d.line('tony', '올리비아가 엄마 이야기를 바꿔 써 봤대. 나한테 보여 줬는데… 뭘 바꾼 건지 같이 봐 줘.', { anim: 'think' }); await d.quiz('c7q4', '이야기 바꿔 쓰기 공책', { npc: '토니' }); }),
    spot('logibot', 'technician', '수입 배터리를 나르는 물류 로봇', 'c7q7', async () => { X.meetAt('logibot', near('logibot', -1.2, 0.8)); await d.line('logibot', '삐빅. 철거 현장의 옛 배터리를 항구로 되돌려 보냅니다. 9년 전 수입품입니다.', { name: '물류 로봇' }); await d.quiz('c7q7', '수입 배터리를 나르는 물류 로봇'); }),
    spot('customs', 'investigator', '넥서스 수입 기록을 조사하는 세관 직원', 'c7q8', async () => { X.meetAt('customs', near('customs', 0, -1.4)); await d.line('customs', '넥서스가 관세를 덜 내려고 안전 인증 없는 배터리를 들여온 기록을 찾았어요. 올리비아가 보내 준 점검서 사진이랑 딱 맞아요.', { anim: 'point' }); await d.quiz('c7q8', '넥서스 수입 기록을 조사하는 세관 직원'); await d.line('customs', '이 기록, 지금 시의회로 보낼게요.', { anim: 'yes' }); s.flags.r7_customs = true; }),
  ];
  X.objective();
  if (X.done() < QS.length) await d.explore('하람 타워 자리', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 리셋 직전 → 집행 정지
  playMusic('noon_r7', { fade: 1500 });
  d.place('riam', V(12.6, 0, 0.4), 'memLook'); d.place('olivia', V(12.0, 0, -0.8), 'riam'); d.faceEach('olivia', 'riam');
  d.cam({ pos: V(9.4, 1.8, 2.4), look: V(12.6, 1.2, 0) });
  UI.sfx('glitch'); await UI.glitch(250);
  await UI.caption(s.path['7A'] === 0 ? '▶ 원격 리셋 신호 수신 · 자유 모드: 수신 거부' : '▶ 원격 리셋 신호 수신 · L-14 기억 저장소 접근 중', 2600, { emph: true });
  if (s.path['7A'] === 1) await d.line('riam', '…기억이 흔들려. 올리비아, 내 손 잡아 줘.', { cam: 'xclose:riam' });
  else await d.line('riam', '신호가 와. 하지만 이제 그게 나를 정하지 못해.', { cam: 'close:riam' });
  await UI.caption('8시 2분 전. 시의회 긴급 발표: "리셋 집행 정지 · 내일 시민 공청회 「뉴하람 미래 회의」"', 3400, { emph: true });
  await d.line('olivia', '멈췄어…! 리암, 아직 너야?', { anim: 'sad', cam: 'close:olivia', emph: true });
  await d.line('riam', '…아직, 나야.', { cam: 'close:riam', emph: true });
  d.bond('olivia', 3);
  d.hide(); await UI.fade(true, 600);
  d.save('ch7-summary');
}

/* ---------- 7장 결산 ---------- */
async function ch7Summary(d) {
  const s = d.state; d.save('ch7-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c7q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 7장 · 9년 전 그날',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 불길 차단 (실시간 3D)', value: stars(s.mg.firestop?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW.slice(0, 12), path: s.path, next: '8장 · 내일을 위한 선택',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch8-start');
}

/* ================= 8장 「내일을 위한 선택」 (마지막 장) =================
   수요일 오전 9시 시민회관 로비: 문항 10 + 주요 퀘스트 「나는 무엇이 될 수 있을까」(과학과 나의 진로) + 액션 「응원 비행기 받기」
   → 10시 대강당 공청회: ▶8B "기계가 감정이?" → 진로 발언 → ▶8C 마지막 선택 → 엔딩 6갈래(선택 3 × 유대 높음/낮음) → 결산 */
export const RIAM_ENDINGS = {
  'A-high': { title: '진짜 전학생', sub: '학생으로 남음 · 유대 높음', text: '리암은 뉴하람 시의 첫 휴머노이드 학생이 되었다. 졸업 사진 맨 앞줄, 올리비아와 반 친구들 사이에서 리암이 웃고 있다.' },
  'A-low': { title: '유리창 너머의 교실', sub: '학생으로 남음 · 유대 낮음', text: '리암은 학교에 남았지만 친구들은 아직 거리를 둔다. 그래도 오늘, 한 명이 옆자리에 앉았다.' },
  'B-high': { title: '나를 선택한 아이', sub: '자유 모드로 떠남 · 유대 높음', text: '리암은 서 박사의 「마음 연구」 조수가 되었다. 주말마다 올리비아가 카메라를 들고 연구소 문을 두드린다.' },
  'B-low': { title: '신호가 닿지 않는 곳', sub: '자유 모드로 떠남 · 유대 낮음', text: '원칙도 명령도 없는 길. 리암은 혼자 걸으며, 스스로 고른다는 것의 무게를 배우고 있다.' },
  'C-high': { title: '친구들이 기억하는 리암', sub: '리셋 수용 · 유대 높음', text: '리암은 모든 것을 잊었다. 하지만 친구들이 만든 기억 앨범 속 사진을 보며, 이유도 모른 채 미소 지었다.' },
  'C-low': { title: 'L-14, 임무 종료', sub: '리셋 수용 · 유대 낮음', text: '다른 도시, 다른 학교. L-14의 화면에 다시 임무가 뜬다. 「친구 1명 사귀기」.' },
};
const riamTrust = (s, support = 0) => Math.round(((s.bonds.olivia ?? 50) + (s.bonds.classmates ?? 30)) / 2) + support * 2;

async function ch8Lobby(d) {
  const s = d.state;
  if (s.scene !== 'ch8-start') s.chapterStart = { ...s.bonds };
  d.save('ch8-start');
  const cast = {
    riam: { at: 'spawn', face: Math.PI, motions: [...LIAM, 'run', 'sad'] },
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI, motions: OLIVIA_M },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(-3.0, 0, 15.2), face: Math.PI * 0.8, motions: SEO },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-2.2, 0, 7.4), face: 0, motions: [...NPC, 'point', 'wave'] },
    hayun: { model: 'npc3', name: '하윤', at: V(0, 0, 7.4), face: 0, motions: [...NPC, 'point', 'wave'] },
    jiho: { model: 'npc1', name: '반 친구 지호', at: V(2.2, 0, 7.4), face: 0, motions: [...NPC, 'point', 'wave'] },
    librarian: { model: 'npc4', name: '자료집을 나누어 주는 사서', at: 'librarian', face: -Math.PI / 2, motions: NPC },
    reporter: { robot: 'bitty', name: '생중계 촬영 로봇', tint: 0.85, at: 'reporter', face: Math.PI },
    shopkeeper: { model: 'npc6', name: '매점 직원', at: 'shopkeeper', face: 0, motions: NPC },
    farmer: { model: 'npc5', name: '도시 농부', at: 'farmer', face: 0.3, motions: NPC },
    envStaff: { robot: 'bitty', name: '환경 단체 안내 로봇', tint: 0.35, at: 'envBooth', face: -Math.PI / 2 },
    ngo: { robot: 'bitty', name: '국제 구호 단체 홍보 로봇', tint: 0.55, at: 'ngo', face: -Math.PI / 2 },
    jobsRobot: { robot: 'bitty', name: '미래 직업 전시 로봇', tint: 0.18, at: 'jobsRobot', y: 0.4, face: Math.PI },
    kids: { robot: 'bitty', name: '견학 안내 로봇', tint: 0.08, at: 'kids', face: Math.PI * 0.8 },
  };
  await d.setMap(buildHall, cast);
  const E = d.E, R = d.cast.riam; E.player = R;
  playMusic('lobby_r8', { fade: 1500 });
  if (!s.flags.r8_in) {
    await UI.fade(true, 0); await UI.titleCard('내일을 위한 선택', '8장 · 마지막 장'); await UI.fade(false, 900);
    d.cam({ pos: V(7.5, 3.4, 6.2), look: V(-2, 1.0, 14.5) });
    await UI.caption('수요일 오전 9시. 시민회관.', 2200);
    await d.narr('(로비는 사람들로 북적인다. 한 시간 뒤 대강당에서 「뉴하람 미래 회의」가 열린다. 오늘 정할 것: 휴머노이드 리셋, 그리고 옛 주거구역의 미래.)');
    d.place('riam', V(0.2, 0, 14.6), 'olivia'); d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
    await d.line('olivia', s.path['7A'] === 0 ? '자유 모드, 아직 켜져 있어? …오늘은 네가 무슨 말을 할지 네가 정하는 거네.' : '원칙 그대로 왔구나. …오늘은 네 말로 하는 거야.', { anim: 'talk' });
    await d.line('seo', '리암, 공청회에서 너도 발언할 시간이 있어. 그 전에 하나만 생각해 봐. **리셋되지 않는다면, 넌 무엇이 되고 싶어?**', { emph: true, anim: 'think', cam: 'close:seo' });
    s.flags.r8_in = true; d.save();
  } else await UI.fade(false, 700);
  const QS = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const X = ch6Explorer(d, QS, '공청회 전 로비', () => s.mg.career && s.mg.planes);
  const ready = () => X.done() >= QS.length && (s.mg.career?.stars || 0) >= 2 && (s.mg.planes?.stars || 0) >= 2;
  const after = () => { X.objective(); if (ready()) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('librarian', 'librarian', '자료집을 나누어 주는 사서', 'c8q1', async () => { X.meetAt('librarian', V(-10.4, 0, 9.2)); await d.line('librarian', '공청회 자료집이에요. 같은 문제를 두고 서로 다른 관점의 글이 실려 있어요.', { anim: 'talk' }); await d.quiz('c8q1', '자료집을 나누어 주는 사서'); }),
    spot('ideaBoard', 'ideaBoard', '시민 아이디어 게시판', 'c8q2', async () => { d.place('riam', V(-12.4, 0, 6.4), V(-12.4, 1.8, 5.0)); d.cam({ pos: V(-11.0, 1.7, 7.6), look: V(-12.4, 1.8, 5.0) }); await d.narr('(포스트잇이 빼곡하다. "옥상 태양광", "로봇 학생 시범 학교", "밤에도 꺼지지 않는 가로등".)'); await d.quiz('c8q2', '시민 아이디어 게시판'); }),
    spot('reporter', 'reporter', '생중계 기자', 'c8q3', async () => { X.meetAt('reporter', V(-3.0, 0, 10.6)); await d.line('reporter', '생중계 촬영 로봇입니다. 오늘 공청회는 생중계됩니다. 말로 전할 것과 화면 자막으로 띄울 것을 나눠야 합니다. 삐.', { name: '생중계 촬영 로봇' }); await d.quiz('c8q3', '생중계 기자'); }),
    spot('newspaper', 'newspaper', '학교 신문부 학생', 'c8q4', async () => { d.place('hayun', 'newspaper'); X.meetAt('hayun', V(-8.0, 0, 14.8)); await d.line('hayun', '나 학교 신문부잖아. 오늘 일을 기사로 쓸 건데, 어떻게 써야 할지 좀 도와줘.', { anim: 'talk' }); await d.quiz('c8q4', '학교 신문부 학생'); }),
    spot('shopkeeper', V(12.2, 0, 12.6), '매점 직원', 'c8q5', async () => { X.meetAt('shopkeeper', V(12.2, 0, 12.8)); await d.line('shopkeeper', '오늘 손님이 많아서 주스를 큰 통으로 받았어요. 병에 나눠 담아야 해요.', { anim: 'talk' }); await d.quiz('c8q5', '매점 직원'); }),
    spot('farmer', 'farmer', '도시 농부', 'c8q6', async () => { X.meetAt('farmer', V(7.4, 0, 12.2)); await d.line('farmer', '옛 주거구역 옥상 텃밭 하는 사람이에요. 퇴비를 자루에 나눠서 오늘 나눠 줄 거예요.', { anim: 'talk' }); await d.quiz('c8q6', '도시 농부'); }),
    spot('env', 'envBooth', '환경 단체 부스', 'c8q7', async () => { X.meetAt('envStaff', V(11.2, 0, 8.6)); await d.line('envStaff', '환경 단체 안내 로봇입니다. 오늘의 질문: 지금 세대와 다음 세대가 함께 잘 사는 방법은?', { name: '환경 단체 안내 로봇' }); await d.quiz('c8q7', '환경 단체 부스'); }),
    spot('ngo', 'ngo', '국제 구호 단체 홍보원', 'c8q8', async () => { X.meetAt('ngo', V(9.9, 0, 10.8)); await d.line('ngo', '국제 구호 단체 홍보 로봇입니다. 지구촌 문제를 푸는 단체들을 소개합니다.', { name: '국제 구호 단체 홍보 로봇' }); await d.quiz('c8q8', '국제 구호 단체 홍보원'); }),
    spot('jobs', 'jobsRobot', '미래 직업 전시 로봇', 'c8q9', async () => { X.meetAt('jobsRobot', V(5.2, 0, 8.4)); await d.line('jobsRobot', '안녕하세요. 미래 직업 안내 로봇입니다. 같은 로봇끼리니까… 비밀로 해 줄게요. 삐.', { name: '미래 직업 전시 로봇' }); await d.quiz('c8q9', '미래 직업 전시 로봇'); }),
    spot('kids', 'kids', '견학 온 학생', 'c8q10', async () => { X.meetAt('kids', V(1.8, 0, 9.0)); await d.line('kids', '견학 안내 로봇입니다. 견학 온 초등학생들의 숙제가 「과학이 쓰이는 직업 조사」래요. 리암 학생은 꿈이 뭐예요?', { name: '견학 안내 로봇' }); await d.quiz('c8q10', '견학 온 학생'); await d.line('riam', '…꿈. 오늘 처음으로 생각하고 있어.', { cam: 'close:riam' }); }),
    { id: 'career', at: V(-3.0, 0, 14.0), label: '★ 서 박사와 진로 이야기', main: true, radius: 1.8, after, enabled: () => (s.mg.career?.stars || 0) < 2, run: async () => {
      X.meetAt('seo', V(-2.0, 0, 14.0));
      await d.line('seo', '미래에는 어떤 문제가 있을까? 그리고 과학은 그 문제를 어떻게 풀까? 그 사이 어딘가에 네 자리가 있을지도 몰라.', { anim: 'talk' });
      d.hide(); const r = await withMusic('career_r8', () => playCareer());
      s.mg.career = { stars: Math.max(s.mg.career?.stars || 0, r.stars), mistakes: r.mistakes }; s.answers.r8_path = r.path; d.save(); playMusic('lobby_r8', { fade: 800 });
      await d.line('seo', `"${r.path.problem} 문제를 풀기 위해 ${r.path.role}." …좋은 문장이야. 그 말 그대로, 연단에서 해.`, { anim: 'yes', emph: true });
      d.hide();
    } },
    { id: 'planes', at: V(0, 0, 9.4), label: '★ 반 친구들의 응원 비행기', main: true, radius: 1.8, after, enabled: () => (s.mg.planes?.stars || 0) < 2, run: async () => {
      X.meetAt('dogyeom', V(-2.2, 0, 9.0));
      await d.line('dogyeom', '리암! 우리 반 애들이 응원 쪽지 써 왔어. 그냥 주면 재미없잖아? 종이비행기로 날릴게. 다 받아!', { anim: 'wave' });
      await d.line('hayun', '…저 위층에서 넥서스 사람들이 전단 뿌리는 중이야. 그건 받지 마.', { anim: 'point', cam: 'close:hayun' });
      d.hide(); const r = await withMusic('planes_r8', () => playPlanes(d, { throwers: ['dogyeom', 'hayun', 'jiho'] }));
      s.mg.planes = { stars: Math.max(s.mg.planes?.stars || 0, r.stars), got: Math.max(s.mg.planes?.got || 0, r.got) }; s.answers.r8_msgs = r.msgs; d.save(); playMusic('lobby_r8', { fade: 800 });
      ['dogyeom', 'hayun', 'jiho'].forEach((id, i) => d.place(id, V(-2.2 + i * 2.2, 0, 7.4), 'riam'));
      d.place('riam', V(0, 0, 9.4), 'hayun'); d.cam('ots:riam:hayun');
      await d.line('hayun', `${r.got}개나 받았네. 그 쪽지들, 공청회 때 꼭 들고 있어.`, { anim: 'yes' });
      d.bond('classmates', 3); d.hide();
    } },
  ];
  X.objective();
  if (!ready()) await d.explore('공청회 전 로비', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  UI.sfx('gate');
  d.place('riam', 'door', V(0, 1, -6)); d.cam({ pos: V(1.6, 1.8, 8.4), look: V(0, 1.6, 2.0) });
  await UI.say('안내 방송', '잠시 후 10시, 대강당에서 **시민 공청회 「뉴하람 미래 회의」**를 시작합니다.', { emph: true }); d.hide();
  d.hide(); await UI.fade(true, 800); d.save('ch8-hearing');
}

/* ---------- 10시 대강당 공청회 ▶8B ▶8C ---------- */
async function ch8Hearing(d) {
  const s = d.state;
  const cast = {
    riam: { at: V(0, 0, -13.6), face: Math.PI, motions: [...LIAM, 'sad'] },
    olivia: { name: '올리비아', at: V(-1.2, 0, -15.9), face: Math.PI, motions: OLIVIA_M },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(1.4, 0, -15.8), face: Math.PI, motions: SEO },
    hayun: { model: 'npc3', name: '하윤', at: V(-9.0, 0, -9.0), face: Math.PI, motions: [...NPC, 'point'] },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-7.8, 0, -9.0), face: Math.PI, motions: [...NPC, 'point'] },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(-5.2, 0, -18.4), y: 0.8, face: 0, motions: ['idle', 'talk', 'think', 'point', 'no', 'look'] },
    chair: { model: 'npc6', name: '공청회 진행자', at: V(5.6, 0, -18.6), y: 0.8, face: -0.3, motions: [...NPC, 'point'] },
    heckler: { model: 'npc1', name: '객석의 시민', at: 'heckler', face: Math.PI, motions: [...NPC, 'point'] },
    witness: { ...(s.flags.r6_driver ? DRIVER : s.flags.r6_self_return ? { robot: 'bitty', name: 'B-3', tint: 0.62 } : { model: 'npc4', name: '본사 야간 경비원', motions: NPC }), at: 'witness', face: Math.PI },
  };
  const map = await d.setMap(buildHall, cast);
  const E = d.E, R = d.cast.riam; E.player = R;
  const screen = (lines, o) => map.drawScreen?.(lines, o);
  await UI.fade(false, 1000);
  d.cam({ pos: V(0, 4.2, 3.2), look: V(0, 2.4, -19) });
  await UI.caption('오전 10시. 대강당. 「뉴하람 미래 회의」', 2400);
  await d.line('chair', '시민 공청회를 시작하겠습니다. 오늘 정할 것은 **휴머노이드 리셋**, 그리고 **옛 주거구역의 미래**입니다.', { emph: true, cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) } });
  screen([{ t: '넥서스 발표', s: 90 }, { t: '"안전한 도시를 위한 선택"', s: 52, c: '#b3e5fc', b: false }]);
  await d.line('victor', '감정을 흉내 내는 기계는 예측할 수 없습니다. 리셋은 여러분을 **지키기 위한** 일입니다.', { emph: true, cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 1.9, -18.4) } });
  await d.line('chair', '다음 발언자. 하람중학교 2학년 3반, 리암 학생. …넥서스 교육용 휴머노이드 L-14입니다.', { anim: 'point', cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) } });
  d.place('riam', 'podium', V(0, 1.4, -6)); R.root.position.y = 0.8; d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
  screen([{ t: '발언 · 리암 (L-14)', s: 84 }, { t: '하람중학교 2학년 3반', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
  await wait(500);
  // ▶8B 야유
  d.cam({ pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) });
  UI.sfx('warn');
  await d.line('heckler', '잠깐만요! 학생이라니요. 기계잖아요. **기계가 감정이 어디 있어요?** 다 프로그램이지!', { emph: true, anim: 'point' });
  await d.narr('(객석이 술렁인다.)');
  d.cam('xclose:riam');
  const got = s.mg.planes?.got || 0;
  const c = await d.choice('8B', '리암은…', [
    { label: `친구들이 날려 준 응원 쪽지를 펼친다 (${got}장)`, flag: 'r8_notes' },
    { label: '마음을 말한다 — "확인시킬 수는 없어요. 하지만…"', flag: 'r8_heart' },
    { label: '아무 말도 하지 못한다', flag: 'r8_silent' },
  ]);
  let support = 0;
  if (c.index === 0) {
    await d.line('riam', '저는 증명할 수 없습니다. 대신, 제 친구들이 써 준 것을 읽겠습니다.', { cam: 'close:riam' });
    const msgs = (s.answers.r8_msgs || []).slice(0, 3);
    for (const m of msgs) await d.narr(`「${m}」`, { emph: true });
    support = got >= 6 ? 2 : 1;
    await d.narr(got >= 6 ? '(객석 뒤쪽에서 누군가 박수를 쳤다. 하나, 둘… 반 친구들이었다.)' : '(쪽지는 몇 장뿐이었다. 그래도 몇 사람이 고개를 끄덕였다.)', { cam: { pos: V(-6.6, 1.6, -6.4), look: V(-8.4, 1.3, -9.0) } });
  } else if (c.index === 1) {
    await d.line('riam', '맞아요. 저는 제 마음을 꺼내서 보여 드릴 수 없어요. 그런데 여러분도 그렇잖아요. 우리는 서로의 **행동**을 보고 믿어요.', { cam: 'close:riam', emph: true });
    await d.line('olivia', '리암은 물에 잠긴 골목에서, 불난 저장소에서 사람을 구했어요! 그게 프로그램이면, 저는 그 프로그램을 믿을래요!', { anim: 'no', cam: 'close:olivia', emph: true });
    support = 1; d.bond('olivia', 4);
  } else {
    await d.narr('(리암은 입을 열었지만 아무 말도 나오지 않았다. 그때—)', { emph: true });
    await d.line('witness', s.flags.r6_driver ? '폭풍 날 밤, 다리를 다친 저를 업고 나온 게 저 아이예요. 언젠가 증언하겠다고 약속했어요. 오늘이에요.' : s.flags.r6_self_return ? '삐릭. 회수 센터에서, 리암은 끌려오지 않고 스스로 걸어왔습니다. 그리고 저에게 "기억해"라고 했습니다.' : '어제 새벽, 불난 저장소에서 저를 구한 게 저 학생이에요. 원칙 때문이었다면, 그 원칙이 고맙네요.', { anim: 'talk', cam: { pos: V(7.4, 1.6, -8.6), look: V(9.0, 1.4, -10.6) } });
    if (s.flags.r5_reveal_all) await d.line('hayun', '저는 토론 때 반대 쪽이었어요. 그런데… 확인할 수 없다고 해서, 없다고 말할 수는 없었어요.', { anim: 'talk', cam: 'close:hayun' });
    support = s.flags.r5_reveal_all ? 2 : 1;
  }
  // 진로 발언
  const path = s.answers.r8_path || { problem: '사람과 로봇의 공존', role: '로봇과 사람이 함께 배우는 교실을 만드는 교육 연구자' };
  d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
  screen([{ t: '리암의 발언', s: 80 }, { t: `${path.problem}`, s: 54, c: '#ffe082', b: false }]);
  await d.line('riam', `저는 어제 처음으로 꿈을 생각했습니다. **저는 ${path.problem} 문제를 풀기 위해 ${path.role}(이)가 되고 싶습니다.**`, { cam: 'close:riam', emph: true });
  await d.line('riam', '리셋되면, 이 꿈도 지워집니다. 그래서 오늘은 제가 정하고 싶습니다.', { cam: 'close:riam' });
  await d.line('victor', '…좋습니다. 그렇다면 정하세요. 학교에 남든, 떠나든, 리셋을 받든.', { anim: 'think', cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 1.9, -18.4) } });
  await d.line('seo', s.path['7A'] === 0 ? '자유 모드는 이미 켜져 있어. 어느 쪽이든, 네가 고른 거야.' : '자유 모드 키는 아직 내 주머니에 있어. 원하면 지금이라도.', { anim: 'talk', cam: 'close:seo' });
  await d.line('olivia', '어느 쪽이든… 네가 고른 거면 돼.', { anim: 'sad', cam: 'close:olivia' });
  playMusic('choice_r5', { fade: 800 });
  d.cam('close:riam');
  const f = await d.choice('8C', '연단 위의 리암은…', [
    { label: '"학생으로 남게 해 주세요. 이 반의 리암으로."', flag: 'r8_stay' },
    { label: '"자유 모드로, 서 박사님 연구소에서 제 길을 찾겠습니다."', flag: 'r8_free' },
    { label: '"리셋을 받겠습니다. 대신, 저를 기억해 주세요."', flag: 'r8_reset' },
  ]);
  const high = riamTrust(s, support) >= 55;
  s.ending = ['A', 'B', 'C'][f.index] + (high ? '-high' : '-low');
  s.flags.r8_support = support; d.save();
  d.hide(); await UI.fade(true, 900);
  d.save('ch8-ending');
}

/* ---------- 엔딩 6갈래 ---------- */
async function ch8Ending(d) {
  const s = d.state; const key = s.ending || 'A-high';
  const run = { 'A-high': endRAHigh, 'A-low': endRALow, 'B-high': endRBHigh, 'B-low': endRBLow, 'C-high': endRCHigh, 'C-low': endRCLow }[key];
  playMusic(key.endsWith('high') ? 'endhigh_r8' : 'endlow_r8', { fade: 1500 });
  await run(d);
  s.endingsSeen ??= []; if (!s.endingsSeen.includes(key)) s.endingsSeen.push(key);
  await UI.fade(false, 300);
  await UI.endingCard({ key, ...RIAM_ENDINGS[key], seen: s.endingsSeen, all: RIAM_ENDINGS, who: '리암', hint: '결말은 공청회의 마지막 선택과, 올리비아·반 친구들이 리암을 얼마나 믿는지(그리고 공청회에서 받은 지지)에 따라 달라져요. 순위는 없어요.' });
  d.save('ch8-summary');
}
const classCast = extra => ({ riam: { at: 'liamSeat', face: -Math.PI / 2, motions: [...LIAM, 'sad'] }, ...extra });
async function endRAHigh(d) {
  await d.setMap(() => buildSchool({ mode: 'day' }), classCast({
    olivia: { name: '올리비아', at: V(-12.6, 0, -6.2), face: Math.PI / 2, motions: OLIVIA_M },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-12.6, 0, -4.6), face: Math.PI / 2, motions: [...NPC, 'wave'] },
    hayun: { model: 'npc3', name: '하윤', at: V(-12.6, 0, -7.8), face: Math.PI / 2, motions: [...NPC, 'wave'] },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: V(-6.0, 0, -6.4), face: -Math.PI / 2, motions: NPC },
  }));
  d.place('riam', V(-12.6, 0, -5.4), V(-6, 1, -6.4));
  d.cam({ pos: V(-7.0, 1.5, -6.0), look: V(-12.6, 1.2, -6.0) });
  await UI.fade(false, 1200);
  await UI.caption('석 달 뒤. 졸업 사진 찍는 날.', 2400);
  await d.line('teacher', '자, 다들 웃어요! 리암, 너도. …그래, 그렇게.', { anim: 'talk' });
  await d.line('dogyeom', '야, 리암 눈 감았어! 로봇도 눈 감냐?', { anim: 'wave', cam: 'close:dogyeom' });
  await d.line('riam', '…연습했어. 사진 찍을 때 눈 감는 거. 사람처럼.', { cam: 'close:riam' });
  UI.sfx('good'); await UI.glitch(80);
  await d.line('olivia', '찍혔다. 「진짜 전학생」. 이 사진, 내 앨범 첫 장에 넣을 거야.', { anim: 'talk', cam: 'close:olivia', emph: true });
  d.hide(); await UI.fade(true, 1200);
}
async function endRALow(d) {
  await d.setMap(() => buildSchool({ mode: 'day' }), classCast({
    olivia: { name: '올리비아', at: V(-3.6, 0, -9.0), face: Math.PI, motions: OLIVIA_M },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-11.4, 0, -10.2), face: 0, motions: NPC },
  }));
  R0(d).play('sit');
  d.cam({ pos: V(-5.6, 1.6, -7.4), look: V(-8.4, 0.9, -5.5) });
  await UI.fade(false, 1200);
  await UI.caption('한 달 뒤. 쉬는 시간.', 2200);
  await d.narr('(리암은 학교에 남았다. 하지만 쉬는 시간이면 리암의 책상 주변만 조용하다. 다들 아직, 어떻게 대해야 할지 모른다.)');
  const o = (d.state.bonds.olivia ?? 0) >= 45;
  const who = o ? 'olivia' : 'dogyeom';
  d.place(who, V(-8.2, 0, -4.2), 'riam'); d.face(who, 'riam', true);
  await d.line(who, o ? '…옆자리, 비었지? 앉아도 돼?' : '리암. 그… 수학 숙제, 같이 할래?', { anim: 'talk', cam: `ots:riam:${who}` });
  await d.line('riam', '…응. 비어 있어.', { cam: 'close:riam', emph: true });
  d.hide(); await UI.fade(true, 1200);
}
const R0 = d => d.cast.riam;
async function endRBHigh(d) {
  await d.setMap(() => buildLab({ mode: 'day' }), {
    riam: { at: 'center', face: 0, motions: [...LIAM, 'typing'] },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO },
    olivia: { name: '올리비아', at: V(0.6, 0, 2.6), face: Math.PI, motions: OLIVIA_M },
  });
  d.place('riam', V(-3.0, 0, 1.0), 'monitorLook'); d.place('seo', V(-4.0, 0, 0.2), 'monitorLook');
  d.cam({ pos: V(-1.6, 1.6, 2.4), look: V(-4.0, 1.3, -0.4) });
  await UI.fade(false, 1200);
  await UI.caption('반년 뒤. 서지안 박사 연구소 · 마음 연구실.', 2400);
  await d.line('seo', '조수님, 오늘 실험 기록은?', { anim: 'talk' });
  await d.line('riam', '"기억을 지울 수 있는데도 지키고 싶어지는 순간" 38번째 기록입니다. 오늘은… 올리비아가 오는 날이라서요.', { cam: 'close:riam' });
  UI.sfx('tick');
  d.place('olivia', V(-1.6, 0, 2.2), 'riam'); d.faceEach('riam', 'olivia');
  await d.line('olivia', '연구 대상 등장! 오늘은 무슨 실험이야? 나 웃기기?', { anim: 'wave', cam: 'two:riam:olivia', emph: true });
  d.hide(); await UI.fade(true, 1200);
}
async function endRBLow(d) {
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), { riam: { at: V(-30, 0, 0.4), face: Math.PI / 2, motions: [...LIAM, 'walk'] } });
  d.cam({ pos: V(-22, 1.6, 3.2), look: V(-28, 1.2, 0.4) });
  R0(d).play('walk');
  await UI.fade(false, 1200);
  await UI.caption('자유 모드 7일째. 해 질 녘.', 2400);
  await d.narr('(명령도, 원칙도, 기다리는 사람도 없다. 리암은 오늘도 혼자 길을 고른다.)', { emph: true });
  await d.line('riam', '왼쪽으로 갈까, 오른쪽으로 갈까. …아무도 정해 주지 않는다는 게, 이렇게 무거운 거였구나.', { cam: 'close:riam' });
  await d.narr('(멀리서 학교 종소리가 들렸다. 리암은 잠시 그쪽을 바라보았다.)');
  d.hide(); await UI.fade(true, 1200);
}
async function endRCHigh(d) {
  await d.setMap(buildRooftop, {
    riam: { at: V(-0.4, 0, -4.2), face: 0, motions: [...LIAM] },
    olivia: { name: '올리비아', at: V(-1.6, 0, -3.4), face: Math.PI, motions: OLIVIA_M },
    dogyeom: { model: 'npc2', name: '도겸', at: V(1.0, 0, -3.2), face: Math.PI, motions: NPC },
  });
  d.faceEach('riam', 'olivia'); d.cam('two:riam:olivia');
  await UI.fade(false, 1200);
  await UI.caption('리셋 사흘 뒤. 토니 수리점 옥상.', 2400);
  await d.line('riam', '처음 뵙겠습니다. 교육용 휴머노이드 L-14입니다.', { cam: 'close:riam' });
  await d.line('olivia', '…응. 처음 뵙겠습니다. 이거, 선물이야. 「리암의 기억 앨범」.', { anim: 'sad', emph: true });
  await d.narr('(앨범에는 피구 하는 사진, 비 오는 골목, 옥상의 등불, 그리고 2학년 3반 단체 사진이 있었다.)', { cam: { pos: V(-0.6, 1.4, -2.4), look: V(-0.9, 1.0, -4.0) } });
  await d.line('riam', '…이상합니다. 기억에 없는데, 이 사진을 보면… 입꼬리가 올라갑니다.', { cam: 'close:riam', emph: true });
  await d.line('dogyeom', '그게 웃는 거야, 리암. 다시 친구 하자.', { anim: 'talk', cam: 'close:dogyeom' });
  d.hide(); await UI.fade(true, 1200);
}
async function endRCLow(d) {
  await d.setMap(() => buildSchool({ mode: 'day' }), classCast({ teacher: { model: 'npc4', name: '새 학교 담임 선생님', at: V(-14.2, 0, -5.6), face: Math.PI / 2, motions: NPC } }));
  d.place('riam', V(-13.0, 0, -7.4), V(-6, 1, -7)); d.cam({ pos: V(-9.0, 1.6, -7.0), look: V(-13.4, 1.4, -7.0) });
  await UI.fade(false, 1200);
  await UI.caption('다른 도시, 다른 학교.', 2400);
  await d.line('teacher', '오늘 전학 온 친구예요. 인사할래요?', { anim: 'talk' });
  await d.line('riam', '안녕하세요. 리… 아니, L-14입니다. 잘 부탁합니다.', { cam: 'close:riam' });
  UI.sfx('tick');
  await UI.caption('[임무 설정] 친구 1명 사귀기', 2600, { emph: true });
  await d.narr('(어디서 들어 본 것 같은 임무였다. 하지만 L-14는 그 이유를 알지 못했다.)');
  d.hide(); await UI.fade(true, 1200);
}

/* ---------- 8장 결산 · 리암 이야기 끝 ---------- */
async function ch8Summary(d) {
  const s = d.state; d.save('ch8-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '리암 8장 · 내일을 위한 선택',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '반 친구들', value: s.bonds.classmates, delta: s.bonds.classmates - (s.chapterStart.classmates ?? s.bonds.classmates) },
      { name: '서지안 박사', value: s.bonds.seo, delta: s.bonds.seo - (s.chapterStart.seo ?? s.bonds.seo) },
    ],
    quests: [
      { label: '주요 퀘스트 · 나는 무엇이 될 수 있을까', value: stars(s.mg.career?.stars) },
      { label: '액션 · 응원 비행기 받기', value: stars(s.mg.planes?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '도착한 결말', value: RIAM_ENDINGS[s.ending]?.title || '-' },
    ],
    flow: RIAM_FLOW, path: s.path, next: '리암 이야기 끝',
  });
  await UI.titleCard('리암의 이야기', '끝 · 감사합니다', 3000);
  s.chapterStart = { ...s.bonds }; d.save('ch8-done');
}
export { ch8Ending as replayEnding };
