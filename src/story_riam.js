// 리암 · 오프닝 「L-14」 + 1장 「순환하는 도시」
// 오프닝: 밤의 서지안 박사 연구소 — 기동, 기본 원칙과 ③번 예외, ▶O1, 연구소 둘러보기(이동 연습), 거울 앞 웃음 연습, 임무 「친구 1명 사귀기」
// 1장: 2학기 첫날 하람중학교 — 전학 인사, 짝꿍 올리비아, 지도 과제 / 쉬는 시간·점심 학교 둘러보기(문항 14) + 주요 퀘스트 「도서관 독서 토의」
//      ▶1A "어디서 전학 왔어?" (거짓말 · 둘러대기 · 사실에 가깝게) → 방과 후 운동장의 올리비아 ▶1B → 밤의 연구소 보고 ▶1C → 결산
import { THREE, IS_MOBILE } from './engine.js';
import { buildLab, buildSchool } from './maps_r1.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';
import { playIntro } from './intro.js';
import { playBookclub } from './mg_bookclub.js';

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
];
export const RIAM_SCENES = ['opening', 'ch1-start', 'ch1-school', 'ch1-yard', 'ch1-evening', 'ch1-summary', 'ch1-done'];
const PRINCIPLES = ['① 인간을 해치지 않는다.', '② 정당한 명령에 따른다.', '③ 로봇임을 숨기지 않는다.', '④ 자원을 낭비하지 않는다.', '⑤ 자신을 보호한다.'];

export async function runRiam(d) {
  d.mainId = 'riam';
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
  await UI.caption(IS_MOBILE ? '왼쪽 아래를 끌어 걷고, 가까이 가서 [조사] 버튼을 눌러요.' : 'W A S D(또는 방향키)로 걷고, 가까이 가서 E 키로 조사해요.', 3200);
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
      await d.narr('(올리비아의 책상 위에 사진엽서가 놓여 있다. 길쭉한 나라 지도와 "언젠가 같이 가자"라는 손글씨.)');
      await d.line('olivia', '…만지지 마. 지도 과제에 붙일 거야.', { anim: 'no', cam: 'close:olivia' });
      await d.quiz('q11', '올리비아의 사진엽서', { ask: '사진엽서 속 나라, "남북으로 아주 긴 나라" 칠레를 세계 지도에서 찾아 눌러 보세요.' });
      await d.line('olivia', '…맞아. 칠레. 엄마가 가 보고 싶어 했던 데야.', { cam: 'close:olivia', anim: 'look' });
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
      await d.narr('(복도 게시판의 큰 세계 지도. 누군가 빨간 펜으로 경도 0°에 줄을 그어 놓았다.)');
      await d.quiz('q12', '복도의 세계 지도');
    }),
    spot('sci', 'sciPoster', '과학 탐구 대회 포스터', ['q13'], async () => {
      look(V(14.6, 0, 0.2), d.P.sciLook, { pos: V(13.4, 1.6, 0.8), look: V(15.8, 1.6, 0) });
      await d.narr('(「과학 탐구 대회 — 문제를 찾고, 계획을 세우고, 실험해 보자!」 아래에 탐구 순서 카드가 뒤섞여 붙어 있다.)');
      await d.quiz('q13', '과학 탐구 대회 포스터');
    }),
    // 도서관
    spot('librarian', 'libDesk', '사서 로봇', ['q1'], async () => {
      meet('librarian', V(13.6, 0, -3.3));
      await d.line('librarian', '삐빅. 독서 토의 동아리 신청은 여기서. 이번 주에는 같은 주제로 책 세 권을 골랐어.', { name: '사서 로봇' });
      await d.quiz('q1', '사서 로봇');
      await d.line('librarian', '좋은 주제야. 질문이 좋으면 토의도 좋아지지. 삐릭.', { name: '사서 로봇' });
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
      await d.line('sciT', '정확해. 바꾸는 조건은 하나만! 그래야 무엇 때문인지 알 수 있거든.', { anim: 'yes' });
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
  d.cam('xclose:riam');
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
    riam: { at: 'entrance', face: 0, motions: LIAM },
    olivia: { name: s.flags.met_olivia_r ? '올리비아' : '카메라를 든 아이', at: 'olivia', face: Math.PI / 2, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave', 'no', 'yes'] },
  });
  const E = d.E, R = d.cast.riam; E.player = R;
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
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: RIAM_FLOW, path: s.path, next: '2장 · 준비 중',
  });
  await UI.titleCard('꺼지는 불빛', '리암 2장 · 준비 중', 2600);
  s.chapterStart = { ...s.bonds }; d.save('ch1-done');
}
