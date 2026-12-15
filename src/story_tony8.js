// 토니 8장 「내일을 위한 선택」 (마지막 장) — 화요일. 오드리 8장과 같은 공청회를 토니 쪽에서 봄.
//  아침 7시 반 수리점: 강 씨의 부탁("로봇 폐기를 외쳐 달라"), 넥서스 법무팀의 합의 전화 ▶8A
//  → 9시 시민회관 로비: 문항 10 + 주요 퀘스트 「모두의 제안서」
//  → 9시 40분 대강당 정전: 액션 「어둠 속 배전반」
//  → 10시 공청회: 오드리의 증언, "조작된 기억!" ▶8B → 토니 연단 ▶8C 진실 고발 / 회사와 합의 / 로봇 폐기 주장
//  → 결말 6갈래(최종 선택 × 올리비아의 신뢰 + 로봇에 대한 이해) → 결말 카드 → 결산
import { THREE } from './engine.js';
import { buildHall } from './maps8.js';
import { buildWorkshop } from './maps4.js';
import { buildRuins } from './maps7.js';
import { buildHideout } from './maps9.js';
import { buildOldTown } from './maps.js';
import { buildPlaza } from './maps5.js';
import { playProposal } from './mg_proposal.js';
import { playBlackout } from './mg_blackout.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'pickup', 'carry', 'sit', 'wave', 'run'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sad'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const AUD = ['idle', 'walk', 'talk', 'look', 'think', 'sad', 'yes', 'no', 'kneel'];
const VICTOR = ['idle', 'talk', 'think', 'point', 'no', 'look'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const TRUST_LINE = 55;

export const TONY8_FLOW = [
  { id: '8A', label: '넥서스의 합의 전화', options: [{ label: '끝까지 듣는다' }, { label: '말을 끊는다' }] },
  { id: '8B', label: '"조작된 기억!"', options: [{ label: '오드리 편을 든다' }, { label: '지켜본다' }, { label: '고개를 끄덕인다' }] },
  { id: '8C', label: '연단 앞에서', options: [{ label: '진실 고발' }, { label: '회사와 합의' }, { label: '로봇 폐기 주장' }] },
];
export const TONY_ENDINGS = {
  'A-high': { title: '다시 켜진 불빛', sub: '진실 고발 · 신뢰 높음', text: '옛 주거구역 지붕과 인도마다 태양광이 섰다. 다시는 불이 꺼지지 않는다. 토니의 재사용 수리공방 「두 번째 삶」에서는 사람과 로봇이 함께 고장 난 것들을 고친다.' },
  'A-low': { title: '외로운 고발자', sub: '진실 고발 · 신뢰 낮음', text: '진실은 법정으로 갔다. 싸움은 길었고, 토니는 이겼다. 그런데 돌아온 집에는 불이 꺼져 있었다.' },
  'B-high': { title: '조용한 타협', sub: '회사와 합의 · 신뢰 높음', text: '보상금으로 집과 학비를 지켰다. 올리비아는 이해한다고 했다. 그리고 조금 슬프다고 했다.' },
  'B-low': { title: '따뜻한 집, 차가운 침묵', sub: '회사와 합의 · 신뢰 낮음', text: '집은 따뜻해졌다. 올리비아는 기숙학교로 떠났다. 식탁에는 의자 하나가 남았다.' },
  'C-high': { title: '망설이는 손', sub: '로봇 폐기 주장 · 신뢰 높음', text: '스위치를 내리기 직전, 올리비아의 목소리가 토니를 멈춰 세웠다. 토니는 휴먼 퍼스트를 떠났다.' },
  'C-low': { title: '멈춰 버린 시계', sub: '로봇 폐기 주장 · 신뢰 낮음', text: '토니는 로봇 폐기 운동의 얼굴이 되었다. 엘라의 녹음기는 선반 위에 있다. 아직 한 번도 끝까지 듣지 못했다.' },
};
export const TONY8_SCENES = ['ch8-start', 'ch8-lobby', 'ch8-hearing', 'ch8-ending', 'ch8-summary', 'ch8-done'];
export const tonyTrust = s => Math.round(((s.bonds.olivia ?? 0) + (s.bonds.robots ?? 0)) / 2);

export async function runTony8(d, at, IDX) {
  if (at() <= IDX['ch8-start']) await shop(d);
  if (at() <= IDX['ch8-lobby']) await lobby(d);
  if (at() <= IDX['ch8-hearing']) await hearing(d);
  if (at() <= IDX['ch8-ending']) await ending(d);
  if (at() <= IDX['ch8-summary']) await summary(d);
}

function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meetAt = (who, pos) => { d.place('tony', pos, who); d.face(who, 'tony', true); d.look('tony', who); d.look(who, 'tony'); };
  return { done, objective, meetAt };
}

/* ================= 화요일 아침 7시 반: 수리점 ================= */
async function shop(d) {
  const s = d.state;
  if (s.scene !== 'ch8-start') s.chapterStart = { ...s.bonds };
  for (const k of ['8A', '8B', '8C']) delete s.path[k]; delete s.flags.t8_support; delete s.ending; // 다시 하기: 이 장의 선택을 새로
  d.save('ch8-start');
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), {
    tony: { at: 'tony', face: 0.6, motions: TONY },
    olivia: { name: '올리비아', at: V(2.2, 0, 1.6), face: -2.2, motions: OLIVIA_M },
    audrey: { name: '오드리', at: V(-2.0, 0, -2.3), face: 0.4, motions: AUD },
    kang: { model: 'npc1', name: '휴먼 퍼스트 강 씨', at: V(0.4, 0, 4.6), face: Math.PI, motions: NPC },
  });
  const E = d.E; E.player = d.cast.tony;
  await UI.titleCard('내일을 위한 선택', '토니 8장 · 마지막 장');
  playMusic('morning_t8', { fade: 1500 });
  d.show('kang', false);
  d.cam({ pos: V(1.6, 1.6, 2.8), look: V(-1.6, 1.0, -2.4) });
  await UI.fade(false, 900);
  await UI.caption('화요일 아침 7시 반. 토니 수리점.', 2200);
  await d.narr('(토스트 냄새. 올리비아가 식탁에 접시를 놓는다. 오드리는 작업대 옆에서 충전 중이다. 9년 만에 처음으로, 셋이 같은 아침을 맞았다.)');
  await d.line('olivia', '삼촌, 오늘 공청회 몇 시야? 나도 갈 거야. 학교엔 말해 놨어.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '열 시. …넥타이 매는 법 기억 안 나.', { cam: 'close:tony', anim: 'think' });
  // 강 씨
  UI.sfx('door'); d.show('kang', true); d.place('tony', V(0.6, 0, 2.6), 'kang'); d.face('kang', 'tony', true);
  await d.line('kang', '토니 씨, 일찍 미안하오. 오늘 공청회, 우리 편 서 줄 거지?', { cam: 'ots:tony:kang', anim: 'wave' });
  await d.line('kang', '피해자 가족이 연단에서 "로봇 폐기"라고 한마디만 하면 끝이야. 사람들은 당신 말을 들을 거요.', { cam: 'ots:tony:kang', anim: 'point', emph: true });
  d.look('kang', 'audrey');
  await d.line('kang', '…저건 왜 아직 여기 있어?', { cam: 'close:kang', anim: 'argue' });
  await d.line('tony', '손님이야. 내 손님.', { cam: 'close:tony', anim: 'no' });
  await d.line('kang', '9년을 미워해 놓고, 하루 만에 다 잊는 거요? …연단에서 봅시다.', { cam: 'close:kang', anim: 'sad' });
  UI.sfx('door'); d.show('kang', false);
  // 넥서스 법무팀 전화
  UI.sfx('phone'); await wait(500);
  d.cam({ pos: V(1.8, 1.6, 4.2), look: V(0.6, 1.4, 2.6) });
  await UI.say('넥서스 법무팀 (통화)', s.path['7B'] === 1
    ? '토니 씨, 어제 약속대로 옛 주거구역 전력 축소는 철회했습니다. 오늘 연단에서 "넥서스와 **원만히 합의했다**"고만 말씀해 주시면, 보상금과 올리비아 양 대학까지 학비 전액을…'
    : '토니 씨, 자료를 시의회에 넘기셨더군요. 소송은 길고, 비쌉니다. 오늘 연단에서 "넥서스와 **원만히 합의했다**"고만 말씀해 주시면, 보상금과 올리비아 양 대학까지 학비 전액을…', { emph: true });
  d.hide();
  const c = await d.choice('8A', '수화기 너머 목소리가 기다린다. 토니는…', [
    { label: '끝까지 듣는다 — "…생각해 보겠습니다."', flag: 't8_listened' },
    { label: '말을 끊는다 — "누나 이름 값으로 흥정하지 마."', flag: 't8_hungup' },
  ]);
  if (c.index === 0) {
    await d.line('tony', '(통화 중) …생각해 보겠습니다.', { name: '토니 (통화 중)', cam: 'close:tony', anim: 'think' });
    await d.narr('(전화를 끊고 돌아서자, 올리비아가 보고 있었다. 아무 말도 하지 않았다.)');
  } else {
    await d.line('tony', '(통화 중) 누나 이름 값으로 흥정하지 마. 끊습니다.', { name: '토니 (통화 중)', cam: 'close:tony', anim: 'no', emph: true });
    await d.line('olivia', '…삼촌, 방금 좀 멋있었어.', { cam: 'close:olivia', anim: 'talk' });
    d.bond('olivia', 2);
  }
  d.place('tony', V(0.2, 0, 1.2), 'audrey'); d.place('audrey', V(-1.4, 0, -1.0), 'tony'); d.place('olivia', V(1.6, 0, 0.4), 'tony');
  d.cam('ots:tony:audrey');
  await d.line('audrey', '토니 씨. 오늘 저는 증인으로 섭니다. 토니 씨는 무엇으로 서십니까?', { cam: 'ots:tony:audrey', anim: 'talk', emph: true });
  await d.line('tony', '…동네 사람. 수리공. 그리고 엘라 오빠.', { cam: 'ots:audrey:tony', anim: 'think' });
  await d.line('olivia', '그럼 화만 내진 마. 엄마는 화날 때 더 천천히 말했대.', { cam: 'close:olivia', anim: 'look' });
  await d.line('tony', '…그래. 사람들 얘기부터 들어 보자. 화내는 건 그다음이야.', { cam: 'close:tony', anim: 'yes' });
  d.hide(); await UI.fade(true, 900); d.save('ch8-lobby');
}

/* ================= 9시 시민회관 로비 → 9시 40분 정전 ================= */
async function lobby(d) {
  const s = d.state; d.save('ch8-lobby');
  await UI.fade(true, 0);
  const map = await d.setMap(buildHall, {
    tony: { at: 'tony', face: Math.PI, motions: TONY },
    audrey: { name: '오드리', at: V(-0.2, 0, 15.6), face: Math.PI, motions: AUD },
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI, motions: OLIVIA_M },
    librarian: { model: 'npc4', name: '자료집을 나누어 주는 사서', at: 'librarian', face: -Math.PI / 2, motions: NPC },
    reporter: { model: 'npc1', name: '생중계 기자', at: 'reporter', face: Math.PI, motions: NPC },
    newspaper: { model: 'npc3', name: '학교 신문부 학생', at: 'newspaper', face: Math.PI, motions: NPC },
    shopkeeper: { model: 'npc6', name: '매점 직원', at: 'shopkeeper', face: 0, motions: NPC },
    farmer: { model: 'npc5', name: '도시 농부', at: 'farmer', face: 0.3, motions: NPC },
    envStaff: { robot: 'bitty', name: '환경 단체 안내 로봇', tint: 0.35, at: 'envBooth', face: -Math.PI / 2 },
    ngo: { robot: 'bitty', name: '국제 구호 단체 홍보 로봇', tint: 0.55, at: 'ngo', face: -Math.PI / 2 },
    jobsRobot: { robot: 'bitty', name: '미래 직업 전시 로봇', tint: 0.18, at: 'jobsRobot', y: 0.4, face: Math.PI },
    kids: { model: 'npc2', name: '견학 온 학생', at: 'kids', face: Math.PI * 0.8, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('lobby_r8', { fade: 1200 });
  if (!s.flags.t8_lobby_in) {
    d.cam({ pos: V(7.5, 3.4, 6.2), look: V(-2, 1.0, 14.5) });
    await UI.fade(false, 900);
    await UI.caption('화요일 오전 9시. 시민회관.', 2200);
    await d.narr('(로비는 사람들로 북적인다. 부스마다 "뉴하람의 내일"에 대한 의견이 붙어 있다. 한 시간 뒤, 저 문 너머 대강당에서 공청회가 열린다.)');
    d.face('tony', 'audrey', true);
    await d.line('tony', '오늘 넌 **증인**이야. 넥서스 로봇이 아니라, 그날을 본 증인.', { emph: true, cam: 'ots:audrey:tony', anim: 'talk' });
    await d.line('audrey', '네. 그리고 토니 씨는 주민 대표입니다. 마 반장님이 그렇게 적어 내셨습니다.', { cam: 'ots:tony:audrey', anim: 'yes' });
    await d.line('tony', '…내가? 그럼 내 얘기만 하면 안 되겠네. 동네 사람들 얘기를 모아야지.', { cam: 'close:tony', anim: 'think' });
    s.flags.t8_lobby_in = true; d.save('ch8-lobby');
  } else await UI.fade(false, 700);
  const QS = ['c8q1', 'c8q2', 'c8q3', 'c8q4', 'c8q5', 'c8q6', 'c8q7', 'c8q8', 'c8q9', 'c8q10'];
  const X = explorer(d, QS, '공청회 전 로비 둘러보기');
  const after = () => { X.objective(s.mg.proposal ? '' : '★ 모두의 제안서'); if (X.done() >= QS.length && s.mg.proposal) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    { id: 'prop', at: V(-2.6, 0, 14.4), label: '★ 모두의 제안서 (쉼터 소파)', main: true, radius: 1.8, after, enabled: () => !s.mg.proposal, run: async () => {
      d.place('tony', V(-2.6, 0, 14.2), V(-2.6, 0.6, 15.6)); d.cam({ pos: V(-0.6, 1.8, 12.4), look: V(-2.8, 1.0, 15.2) });
      await d.narr('(소파에 앉아 수첩을 편다. 어젯밤부터 적어 둔 다섯 사람의 말.)');
      await d.line('tony', '강 씨, 마 반장, 빵집 아주머니, 박 주임, 그리고 오드리. 다 다른 소리를 하는데… 다 맞는 말이야.', { cam: 'close:tony', anim: 'think' }); d.hide();
      const r = await withMusic('proposal_t8', () => playProposal());
      s.mg.proposal = { stars: Math.max(s.mg.proposal?.stars || 0, r.stars), mistakes: r.mistakes }; s.proposalParas = r.paras; s.flags.t8_proposal = true; d.save();
      await d.line('tony', '태양광 마을, 수리공방, 안전 감시단. 누구 하나 지는 사람 없는 걸로. …누나라면 이렇게 했겠지.', { cam: 'close:tony', anim: 'yes', emph: true }); d.hide();
    } },
    spot('librarian', 'librarian', '자료집을 나누어 주는 사서', 'c8q1', async () => { X.meetAt('librarian', V(-10.4, 0, 9.2)); d.cam('ots:tony:librarian'); await d.line('librarian', '공청회 자료집이에요. 넥서스 보도 자료랑 주민 신문이 나란히 실려 있어요. 같은 일인데 이렇게 다르게 쓰네요.', { anim: 'talk' }); await d.quiz('c8q1', '자료집을 나누어 주는 사서'); }),
    spot('ideaBoard', 'ideaBoard', '시민 아이디어 게시판', 'c8q2', async () => { d.place('tony', V(-12.4, 0, 6.4), V(-12.4, 1.8, 5.0)); d.cam({ pos: V(-11.0, 1.7, 7.6), look: V(-12.4, 1.8, 5.0) }); await d.narr('(포스트잇이 빼곡하다. "로봇 다 없애자", "옥상 태양광 어때요?", "넥서스가 알아서 하겠지".)'); await d.quiz('c8q2', '시민 아이디어 게시판', { npc: '시민 아이디어 게시판' }); }),
    spot('reporter', 'reporter', '생중계 기자', 'c8q3', async () => { X.meetAt('reporter', V(-3.0, 0, 10.6)); d.cam('ots:tony:reporter'); await d.line('reporter', '주민 대표 토니 씨죠? 오늘 생중계돼요. 긴장되시죠?', { anim: 'talk' }); await d.quiz('c8q3', '생중계 기자'); await d.line('tony', '천천히, 또박또박. …올리비아가 한 말이랑 똑같네.', { cam: 'close:tony', anim: 'think' }); }),
    spot('newspaper', 'newspaper', '학교 신문부 학생', 'c8q4', async () => { X.meetAt('newspaper', V(-8.0, 0, 14.8)); d.cam('ots:tony:newspaper'); await d.line('newspaper', '하람초 신문부예요! 오늘 일을 학교 누리집에 올릴 거예요.', { anim: 'wave' }); await d.quiz('c8q4', '학교 신문부 학생'); }),
    spot('shopkeeper', V(12.2, 0, 12.6), '매점 직원', 'c8q5', async () => { X.meetAt('shopkeeper', V(12.2, 0, 12.8)); d.cam('ots:tony:shopkeeper'); await d.line('shopkeeper', '토니 씨! 지난번 냉장고 고쳐 줘서 고마워요. 오늘은 주스를 큰 통으로 받았는데요….', { anim: 'talk' }); await d.quiz('c8q5', '매점 직원'); }),
    spot('farmer', 'farmer', '도시 농부', 'c8q6', async () => { X.meetAt('farmer', V(7.4, 0, 12.2)); d.cam('ots:tony:farmer'); await d.line('farmer', '옛 주거구역 옥상 텃밭 하는 사람이에요. 폭풍 날 밤 대피소에서 봤죠? 퇴비 나눠 드리려고요.', { anim: 'talk' }); await d.quiz('c8q6', '퇴비를 나누는 도시 농부'); }),
    spot('env', 'envBooth', '환경 단체 부스', 'c8q7', async () => { X.meetAt('envStaff', V(11.2, 0, 8.6)); d.cam('ots:tony:envStaff'); await d.line('envStaff', '환경 단체 안내 로봇입니다. 지속가능한 미래는 한 사람의 힘으로도, 한 나라의 힘으로도 부족합니다.', { name: '환경 단체 안내 로봇' }); await d.quiz('c8q7', '환경 단체 부스', { npc: '환경 단체 안내 로봇' }); }),
    spot('ngo', 'ngo', '국제 구호 단체 홍보 로봇', 'c8q8', async () => { X.meetAt('ngo', V(9.9, 0, 10.8)); d.cam('ots:tony:ngo'); await d.line('ngo', '국제 구호 단체 홍보 로봇입니다. 이 커피는 공정 무역 원두입니다. 한 잔 드시겠습니까?', { name: '국제 구호 단체 홍보 로봇' }); await d.quiz('c8q8', '국제 구호 단체 홍보 로봇', { npc: '국제 구호 단체 홍보 로봇' }); }),
    spot('jobs', 'jobsRobot', '미래 직업 전시 로봇', 'c8q9', async () => { X.meetAt('jobsRobot', V(5.2, 0, 8.4)); d.cam('ots:tony:jobsRobot'); await d.line('jobsRobot', '미래 직업 안내 로봇입니다. "배터리 재활용 기술자"를 추천합니다. 손재주 점수가 높으시군요.', { name: '미래 직업 전시 로봇' }); await d.quiz('c8q9', '미래 직업 전시 로봇', { npc: '미래 직업 전시 로봇' }); await d.line('tony', '배터리 재활용이라. 그날 그 배터리가… 아니다. 좋은 일이네.', { cam: 'close:tony', anim: 'think' }); }),
    spot('kids', 'kids', '견학 온 학생', 'c8q10', async () => { X.meetAt('kids', V(1.8, 0, 9.0)); d.cam('ots:tony:kids'); await d.line('kids', '아저씨! 우리 반 숙제가 "과학자의 태도 조사"예요. 아저씨는 고장 난 거 고칠 때 실패하면 어떻게 해요?', { anim: 'wave' }); await d.quiz('c8q10', '견학 온 학생'); await d.line('tony', '적어 둬. 뭐가 안 됐는지. 숨기면 다음 사람이 또 다쳐.', { cam: 'close:tony', anim: 'point' }); }),
  ];
  if (!(X.done() >= QS.length && s.mg.proposal)) { after(); await d.explore('공청회 전 로비 둘러보기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 9시 40분 정전
  if (!s.mg.blackout) {
    await UI.caption('오전 9시 40분.', 1600);
    UI.sfx('alarm'); await UI.glitch(400);
    d.place('tony', V(0, 0, 7.2), 'door'); d.place('audrey', V(1.4, 0, 8.0), 'door'); d.place('olivia', V(-1.2, 0, 8.2), 'door');
    d.cam({ pos: V(0.4, 1.8, 10.6), look: V(0, 1.6, 4.0) });
    await UI.say('안내 방송', '안내 말씀 드립니다. 대강당 전기가 모두 나갔습니다. 10시까지 복구되지 않으면 공청회는 **연기**됩니다.', { emph: true }); d.hide();
    await d.line('olivia', '연기? 그럼 또 미뤄지는 거야? 리셋도 다시…?', { cam: 'close:olivia', anim: 'sad' });
    await d.line('tony', '연기되면 좋아할 사람이 누군지 뻔하지. …고치는 건 내 일이야.', { cam: 'close:tony', anim: 'argue', emph: true });
    d.place('tony', V(0, 0, 3.0), V(0, 1, -6)); d.cam({ pos: V(0.6, 2.0, 4.6), look: V(0, 1.4, -8) });
    await d.narr('(대강당은 깜깜하다. 먼저 와 앉은 사람들이 휴대폰 불빛을 켜고 웅성거린다. 벽의 배전반 뚜껑이 열려 있다. 퓨즈가 전부 빠져 있다.)');
    await d.line('tony', '저절로 빠진 게 아니야. 누가 일부러 뺐어. 공구 상자에 예비 퓨즈가 있을 거야.', { cam: 'close:tony', anim: 'think' }); d.hide();
    const r = await withMusic('blackout_t8', () => playBlackout(d, { runner: 'tony' }));
    s.mg.blackout = { stars: Math.max(s.mg.blackout?.stars || 0, r.stars), shocks: r.shocks }; d.save();
    playMusic('restored_t8', { fade: 400 });
    d.place('tony', V(0, 0, -2.0), V(0, 1, -10)); d.cam({ pos: V(1.0, 2.0, 0.4), look: V(0, 2.4, -14) });
    await d.narr('(불이 들어오자 객석에서 박수가 터졌다. "수리점 아저씨다!" 누군가 외친다.)', { emph: true });
    await d.line('tony', '…고친 거 보고 박수 받는 건 처음이네.', { cam: 'close:tony', anim: 'sad' });
    d.bond('olivia', 2);
  }
  d.hide(); await UI.fade(true, 900); d.save('ch8-hearing');
}

/* ================= 10시 공청회 ================= */
async function hearing(d) {
  const s = d.state; d.save('ch8-hearing');
  const map = await d.setMap(buildHall, {
    tony: { at: V(-2.0, 0, -15.6), face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: V(-1.2, 0, -15.9), face: Math.PI, motions: OLIVIA_M },
    audrey: { name: '오드리', at: V(0, 0, -13.6), face: Math.PI, motions: AUD },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(-5.2, 0, -18.4), y: 0.8, face: 0, motions: VICTOR },
    chair: { model: 'npc6', name: '공청회 진행자', at: V(5.6, 0, -18.6), y: 0.8, face: -0.3, motions: [...NPC, 'point'] },
    kang: { model: 'npc1', name: '휴먼 퍼스트 강 씨', at: 'heckler', face: Math.PI, motions: [...NPC, 'point'] },
    ma: { model: 'npc5', name: '마 반장', at: 'witness', face: Math.PI, motions: NPC },
  });
  const E = d.E, T = d.cast.tony, A = d.cast.audrey; E.player = T;
  const screen = (lines, o) => map.drawScreen?.(lines, o);
  const CHAIRCAM = { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) }, VICCAM = { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 2.4, -18.4) };
  playMusic('hearing', { fade: 1200 });
  await UI.fade(false, 1000);
  let support = s.flags.t8_support ?? null;
  if (s.path['8C'] == null) {
    d.cam({ pos: V(0, 4.2, 3.2), look: V(0, 2.4, -19) });
    await UI.caption('오전 10시. 대강당. 「뉴하람 미래 회의」', 2400);
    await d.line('chair', '지금부터 시민 공청회를 시작하겠습니다. 오늘 정할 것은 두 가지입니다. **휴머노이드 리셋**, 그리고 **옛 주거구역의 미래**.', { emph: true, cam: CHAIRCAM, anim: 'talk' });
    screen([{ t: '넥서스 발표', s: 90 }, { t: '"안전한 도시를 위한 선택"', s: 52, c: '#b3e5fc', b: false }]);
    await d.line('victor', '9년 전 비극은 로봇의 오작동이었습니다. 감정을 흉내 내는 기계는 예측할 수 없습니다. 리셋은 **여러분을 지키기 위한** 일입니다.', { emph: true, cam: VICCAM, anim: 'point' });
    await d.line('tony', '(…또 저 소리.)', { cam: 'close:tony', anim: 'argue' });
    await d.line('chair', '다음 증인. 넥서스 노동 로봇 AD-7, 오드리.', { anim: 'point', cam: CHAIRCAM });
    d.place('audrey', 'podium', V(0, 1.4, -6)); A.root.position.y = 0.8; d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
    screen([{ t: '증인 · AD-7 오드리', s: 84 }, { t: '9년 전 하람 타워 화재에 대하여', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
    await d.line('audrey', '저는 그날 그 계단에 있었습니다. 제 코어에는 돌봄 로봇 A-0, 도담의 기억이 남아 있습니다.', { cam: 'close:audrey', anim: 'talk' });
    // 8B
    d.cam({ pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) }); UI.sfx('warn');
    await d.line('kang', '잠깐! 로봇 기억을 어떻게 믿어요? 넥서스가 만든 기계잖아. 그거 **조작된 기억**이면 어쩔 건데요!', { emph: true, anim: 'point' });
    await d.narr('(객석이 술렁인다. 강 씨의 눈이 앞줄의 토니를 찾는다. "토니 씨, 당신이 말 좀 해 봐요!")');
    d.cam('close:tony');
    const b = await d.choice('8B', '모두가 토니를 돌아본다. 토니는…', [
      { label: '일어나서 오드리 편을 든다 — "그 기억, 진짜예요."', flag: 't8_stood' },
      { label: '자리에서 지켜본다 — 오드리가 스스로 말하게 둔다', flag: 't8_watched' },
      { label: '강 씨 말에 고개를 끄덕인다 — 9년의 분노가 아직 남아 있다', flag: 't8_nodded' },
    ]);
    if (b.index === 0) {
      d.place('tony', V(-2.0, 0, -15.0), 'kang'); d.cam({ pos: V(-3.6, 1.6, -12.8), look: V(-2.0, 1.6, -15.0) });
      await d.line('tony', '나는 9년 동안 로봇을 미워한 사람이에요. 그날 누나를 잃은 사람이에요. 그런 내가 말합니다.', { anim: 'argue', emph: true });
      if (s.path['7B'] === 1) { await d.line('tony', '증거는… 넘겨 버렸어요. 그래도 내 눈으로 봤어요. 저 기억, **진짜예요.**', { anim: 'sad', emph: true }); support = 1; }
      else { await d.line('tony', '어제 넥서스 안에서 서류로 확인했어요. 값싼 수입 배터리, 미룬 교체. 저 기억, **진짜예요.**', { anim: 'point', emph: true }); support = 2; }
      await d.line('kang', '토니 씨, 당신까지…!', { cam: { pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) }, anim: 'sad' });
      d.bond('robots', 5); d.bond('audrey', 5); d.bond('olivia', 3);
    } else if (b.index === 1) {
      await d.narr('(토니는 주먹을 쥔 채 앉아 있었다. 그때 옆자리에서 올리비아가 벌떡 일어났다.)');
      await d.line('olivia', '제가 그 아이예요! 그날 도담이 안고 내려온 아이요. 저 기억, 조작 아니에요!', { emph: true, cam: 'close:olivia', anim: 'point' });
      support = 1; d.bond('olivia', 2);
    } else {
      await d.narr('(토니는 천천히 고개를 끄덕였다. 강 씨의 얼굴이 환해진다.)');
      await d.line('kang', '보세요! 피해자 가족도 고개를 끄덕이잖아요!', { cam: { pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) }, anim: 'point', emph: true });
      await d.line('olivia', '……삼촌?', { cam: 'close:olivia', anim: 'sad' });
      await d.line('audrey', '…괜찮습니다. 의심받는 것도, 증언의 일부입니다.', { cam: 'close:audrey', anim: 'sad' });
      support = 0; d.bond('robots', -5); d.bond('olivia', -4);
    }
    s.flags.t8_support = support;
    d.place('tony', V(-2.0, 0, -15.6), 'audrey');
    await d.narr('(오드리의 증언이 이어졌다. 점검서, 붉은 도장, 계단, 약속. 객석은 점점 조용해졌다.)');
    // 토니 연단
    await d.line('chair', '감사합니다. 다음은 옛 주거구역 주민 대표, 토니 씨.', { anim: 'point', cam: CHAIRCAM });
    d.place('audrey', V(0.9, 0, -15.7), 'tony'); A.root.position.y = 0;
    d.place('tony', 'podium', V(0, 1.4, -6)); T.root.position.y = 0.8;
    screen([{ t: '주민 대표 · 토니', s: 84 }, { t: '옛 주거구역의 내일에 대하여', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
    await d.line('victor', '(작게) 토니 씨. 오늘 아침 전화, 받으셨죠. **현명한 선택**을 기대합니다.', { cam: VICCAM, anim: 'look' });
    await d.line('kang', '토니 씨! "로봇 폐기", 그 한마디면 돼요!', { cam: { pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) }, anim: 'point' });
    await d.line('ma', '토니 씨, 우리 동네 이야기를 해 줘요. 9년 전에 못 한 이야기.', { cam: { pos: V(7.0, 1.7, -13.0), look: V(9.0, 1.5, -10.6) }, anim: 'talk' });
    d.cam({ pos: V(-0.4, 1.7, -14.2), look: V(-1.2, 1.0, -15.9) });
    await d.line('olivia', '삼촌. 천천히.', { cam: 'close:olivia', anim: 'look' });
    await d.line('audrey', '어떤 말을 하시든, 기록하겠습니다.', { cam: 'close:audrey', anim: 'talk' });
    d.cam('xclose:tony');
    const f = await d.choice('8C', '마이크 앞. 토니의 마지막 선택은…', [
      { label: '진실을 고발한다 — 증거와 「모두의 제안서」를 내놓는다', flag: 't8_truth' },
      { label: '넥서스와 합의한다 — "원만히 합의했습니다"', flag: 't8_settle' },
      { label: '로봇 폐기를 주장한다 — 9년의 분노를 말한다', flag: 't8_scrap' },
    ]);
    const kind = ['A', 'B', 'C'][f.index];
    if (kind === 'A') await speakTruth(d, screen);
    else if (kind === 'B') {
      await d.line('tony', '…넥서스와 원만히 합의했습니다. 동네 전력은 지켜졌고, 우리 가족은… 앞으로 걱정 없이 살 수 있게 됐습니다.', { cam: 'close:tony', anim: 'sad', emph: true });
      screen([{ t: '넥서스 · 주민 대표 합의', s: 70 }, { t: '보상과 지원을 약속합니다', s: 50, c: '#b3e5fc', b: false }]);
      await d.line('victor', '토니 씨의 결단에 감사드립니다. 넥서스는 약속을 지킵니다.', { cam: VICCAM, anim: 'talk' });
      await d.line('ma', '……토니 씨.', { cam: { pos: V(7.0, 1.7, -13.0), look: V(9.0, 1.5, -10.6) }, anim: 'sad' });
      await d.line('olivia', '(작게) …알아. 나 때문이지.', { cam: 'close:olivia', anim: 'sad' });
    } else {
      await d.line('tony', '9년 전, 나는 누나를 잃었습니다. 그날부터 기계 소리만 들어도 숨이 막혔습니다.', { cam: 'close:tony', anim: 'sad' });
      await d.line('tony', '감정을 흉내 내는 로봇은… 멈춰야 합니다. **모두 폐기해야 합니다.**', { cam: 'close:tony', anim: 'argue', emph: true });
      screen([{ t: '주민 대표 의견', s: 70 }, { t: '"로봇 폐기"', s: 70, c: '#ff8a80' }], { bg: '#160a0a', accent: '#ff5252' });
      await d.narr('(객석 한쪽에서 함성이 터진다. 다른 쪽은 얼어붙었다.)');
      await d.line('kang', '그렇지! 그거요!', { cam: { pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) }, anim: 'point' });
      await d.line('audrey', '…기록했습니다.', { cam: 'close:audrey', anim: 'sad' });
      await d.line('olivia', '삼촌…! 도담이 나를 구했다고, 삼촌도 봤잖아…!', { cam: 'close:olivia', anim: 'sad', emph: true });
    }
    const trust = tonyTrust(s) + (support || 0) * 2;
    s.ending = `${kind}-${trust >= TRUST_LINE ? 'high' : 'low'}`; s.endingTrust = trust;
  }
  d.hide(); await UI.fade(true, 1200); d.save('ch8-ending');
}

async function speakTruth(d, screen) {
  const s = d.state;
  const deal = s.path['7B'] === 1;
  const paras = (s.proposalParas && s.proposalParas.length >= 4) ? s.proposalParas : ['9년 전 화재는 낡은 배터리와 미룬 교체 때문이었습니다. 지금도 옛 주거구역은 전기가 부족하고, 로봇들은 지워질 위기입니다.', '옥상 태양광 마을, 재사용 수리공방 「두 번째 삶」, 시민 안전 감시단을 함께 만들자고 제안합니다.', '전기를 스스로 만들어 아끼고, 사람과 로봇 모두 일할 자리가 생기며, 다시는 위험을 숨길 수 없습니다.', '누구 한 사람의 도시가 아니라 모두의 도시입니다. 오늘 이 자리에서 함께 정해 주십시오.'];
  await d.line('tony', '오늘 아침, 넥서스가 전화로 "합의했다고만 말해 달라"고 했습니다. 거절하겠습니다.', { cam: 'close:tony', anim: 'no', emph: true });
  screen([{ t: '9년 전 · 점검서', s: 66, c: '#ffe082' }, { t: '"교체 필요" → 교체 보류(비용)', s: 52 }], { bg: '#0f2a44' });
  await d.line('tony', '9년 전 우리가 들은 이야기는 거짓이었습니다. 불을 낸 건 로봇이 아니라, **안전을 미룬 결정**이었습니다.', { cam: { pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) }, anim: 'point', emph: true });
  if (!deal) { screen([{ t: '세관 기록 · 수입 계약서', s: 62, c: '#ffe082' }, { t: '안전 인증 없음 · 값을 낮춰 신고', s: 52 }], { bg: '#0f2a44' }); await d.line('tony', s.path['7A'] === 1 ? '그 증거, 넥서스 기록 보관소에서 파쇄되기 직전에 건졌습니다.' : '그 증거, 리셋 서버에서 지워지기 직전에 건졌습니다.', { cam: 'close:tony', anim: 'talk' }); }
  else await d.line('tony', '나는 어제 그 증거를 동네 불빛과 바꿨습니다. 부끄럽습니다. 그래도 세관 기록은 시의회에 남아 있습니다.', { cam: 'close:tony', anim: 'sad' });
  const slides = [[{ t: '모두의 제안서', s: 80 }], [{ t: '태양광 마을 · 두 번째 삶', s: 56, c: '#b9f6ca' }, { t: '시민 안전 감시단', s: 56, c: '#b9f6ca' }], [{ t: '전기 · 일자리 · 안전', s: 64 }], [{ t: '함께 정해요', s: 84, c: '#b9f6ca' }]];
  playMusic('hearing', { fade: 800 });
  for (let i = 0; i < 4; i++) { screen(slides[i], { bg: i === 3 ? '#06160d' : '#0f2a44', accent: i === 3 ? '#69f0ae' : '#4fc3f7' }); await d.line('tony', paras[i], { emph: i === 3, cam: i % 2 ? 'close:tony' : { pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) }, anim: i === 3 ? 'yes' : 'talk' }); }
  await d.narr('(긴 침묵. 그리고 마 반장이 먼저 일어나 박수를 쳤다. 하나, 둘, 객석이 따라 일어난다.)', { emph: true });
  await d.line('victor', '……', { cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 2.4, -18.4) }, anim: 'no' });
}

/* ================= 결말 ================= */
async function ending(d) {
  const s = d.state;
  const key = s.ending || 'A-high';
  const run = { 'A-high': endAHigh, 'A-low': endALow, 'B-high': endBHigh, 'B-low': endBLow, 'C-high': endCHigh, 'C-low': endCLow }[key];
  await run(d);
  s.endingsSeen ??= []; if (!s.endingsSeen.includes(key)) s.endingsSeen.push(key);
  await UI.fade(false, 300);
  await UI.endingCard({ key, ...TONY_ENDINGS[key], seen: s.endingsSeen, all: TONY_ENDINGS, who: '토니', hint: '결말은 공청회의 마지막 선택과, 올리비아의 신뢰·로봇에 대한 이해에 따라 달라져요. 순위는 없어요.' });
  d.save('ch8-summary');
}

async function endAHigh(d) {
  playMusic('end_hope', { fade: 1500 });
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    tony: { at: V(-8.2, 0, 2.4), face: 0.4, motions: TONY },
    olivia: { name: '올리비아', at: V(-6.6, 0, 3.2), face: -1.6, motions: OLIVIA_M },
    audrey: { name: '오드리', at: V(-9.8, 0, 3.4), face: 1.6, motions: AUD },
  });
  d.E.player = d.cast.tony;
  // 인도 위 태양광 지붕 줄 + 공방 간판
  const g = new THREE.Group(); const pm = new THREE.MeshStandardMaterial({ color: 0x1d3f7a, metalness: 0.7, roughness: 0.2, emissive: 0x0a1630 }), fm = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.7 });
  for (let c = 0; c < 8; c++) { const x = -19 + c * 2.4; const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 1.3), pm); p.position.set(x, 2.7, 4.4); p.rotation.x = 0.35; g.add(p); for (const z of [3.9, 4.9]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 0.08), fm); leg.position.set(x, 1.35, z); g.add(leg); } }
  const c = document.createElement('canvas'); c.width = 768; c.height = 200; const x2 = c.getContext('2d'); x2.fillStyle = '#2e4a2e'; x2.fillRect(0, 0, 768, 200); x2.fillStyle = '#fff59d'; x2.font = '800 72px "Noto Sans KR",sans-serif'; x2.textAlign = 'center'; x2.fillText('두 번째 삶', 384, 100); x2.fillStyle = '#dcedc8'; x2.font = '500 34px "Noto Sans KR",sans-serif'; x2.fillText('재사용 수리공방 · 사람과 로봇이 함께', 384, 160);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.84), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sign.position.set(-9, 3.6, 5.2); sign.rotation.y = Math.PI; g.add(sign);
  const glow = new THREE.PointLight(0xffe0a0, 10, 14, 1.6); glow.position.set(-9, 3.2, 3.6); g.add(glow);
  d.E.map.group.add(g);
  d.cam({ pos: V(-3.2, 2.0, -3.4), look: V(-10, 2.4, 5) });
  await UI.fade(false, 1200);
  await UI.caption('일 년 뒤. 옛 주거구역의 저녁.', 2600);
  await d.narr('(인도마다 태양광 지붕이 섰다. 해가 지자 창문들이 하나둘 켜진다. 이제 꺼지지 않는다. 그 사이에 새 간판 하나. 「두 번째 삶」.)');
  await d.line('olivia', '삼촌 공방 이름, 진짜 「두 번째 삶」으로 했네.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '고쳐 쓰면 두 번째 삶이야. 라디오도, 동네도, 사람도… 로봇도.', { cam: 'close:tony', anim: 'yes', emph: true });
  await d.line('audrey', '오늘 고친 라디오는 일곱 대입니다. 강 씨가 맡긴 것도 있습니다. 이름은 적지 말라고 하셨습니다.', { cam: 'close:audrey', anim: 'talk' });
  await d.line('tony', '하, 그 양반.', { cam: 'close:tony', anim: 'yes' });
  d.cam({ pos: V(-3.2, 2.0, -3.4), look: V(-10, 2.4, 5) });
  await d.line('tony', '누나. 불, 다시 켜졌어.', { cam: 'close:tony', anim: 'sad', emph: true });
  await UI.fade(true, 1400);
}
async function endALow(d) {
  playMusic('end_lonely', { fade: 1500 });
  await d.setMap(buildPlaza, { tony: { at: V(2.6, 0, 7.6), face: Math.PI, motions: TONY } });
  d.E.player = d.cast.tony;
  d.cam('close:tony');
  await UI.fade(false, 1200);
  await UI.caption('석 달 뒤. 재판이 끝난 날, 시청 앞 광장.', 2600);
  await d.narr('(넥서스는 책임을 인정했다. 신문 1면에 토니의 사진이 실렸다. 토니는 서류 가방을 들고 혼자 광장을 가로지른다. 축하한다는 사람은 많았다. 같이 집에 갈 사람은 없었다.)');
  UI.sfx('phone');
  await UI.say('휴대폰 · 읽지 않은 메시지 3', '올리비아: "삼촌 오늘도 늦어?" · "밥 먼저 먹을게" · "……"');
  d.hide();
  await d.line('tony', '이겼는데. …집에 불은 꺼져 있겠네.', { cam: 'close:tony', anim: 'sad', emph: true });
  await UI.fade(true, 1400);
}
async function endBHigh(d) {
  playMusic('dawn', { fade: 1500 });
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), {
    tony: { at: 'tony', face: 0.6, motions: TONY },
    olivia: { name: '올리비아', at: V(2.2, 0, 1.6), face: -2.2, motions: OLIVIA_M },
  });
  d.E.player = d.cast.tony; d.faceEach('tony', 'olivia');
  d.cam('ots:tony:olivia');
  await UI.fade(false, 1200);
  await UI.caption('한 달 뒤. 수리점.', 2400);
  await d.narr('(새 냉장고가 조용히 돈다. 밀린 전기 요금 고지서는 이제 없다. 올리비아는 식탁에서 숙제를 한다.)');
  await d.line('olivia', '삼촌이 고른 거, 이해해. 나 학교 계속 다니게 해 준 거잖아.', { anim: 'talk' });
  await d.line('olivia', '…그래도 조금 슬퍼. 엄마 이야기가 "합의"라는 말 하나로 끝난 것 같아서.', { cam: 'close:olivia', anim: 'sad', emph: true });
  await d.line('tony', '나도. …그래서 매일 기억하려고. 우리끼리라도.', { cam: 'close:tony', anim: 'sad' });
  await UI.fade(true, 1400);
}
async function endBLow(d) {
  playMusic('end_lonely', { fade: 1500 });
  await d.setMap(() => buildWorkshop({ mode: 'night' }), {
    tony: { at: 'tony', face: 0.6, motions: TONY },
    olivia: { name: '올리비아', at: V(1.2, 0, 3.6), face: Math.PI, motions: OLIVIA_M },
  });
  d.E.player = d.cast.tony; d.faceEach('tony', 'olivia');
  d.cam('ots:tony:olivia');
  await UI.fade(false, 1200);
  await UI.caption('석 달 뒤. 수리점의 밤.', 2400);
  await d.line('olivia', '기숙학교 장학금 나왔어. 넥서스 재단 거래. …웃기지.', { anim: 'talk' });
  await d.line('olivia', '삼촌이랑 있으면 자꾸 그날 생각나. 연단에서 삼촌이 한 말도.', { cam: 'close:olivia', anim: 'sad', emph: true });
  await d.line('tony', '…주말엔 오는 거지?', { cam: 'close:tony', anim: 'sad' });
  await d.line('olivia', '모르겠어.', { cam: 'close:olivia', anim: 'no' });
  UI.sfx('door'); d.show('olivia', false);
  await d.narr('(따뜻한 집. 식탁에는 의자 하나가 남았다.)');
  await UI.fade(true, 1400);
}
async function endCHigh(d) {
  playMusic('end_forest', { fade: 1500 });
  await d.setMap(buildHideout, {
    tony: { at: V(5.2, 0, -0.4), face: Math.PI / 2, motions: TONY },
    kang: { model: 'npc1', name: '휴먼 퍼스트 강 씨', at: 'kang', face: -Math.PI / 2, motions: NPC },
  });
  d.E.player = d.cast.tony; d.faceEach('tony', 'kang');
  d.cam('ots:tony:kang');
  await UI.fade(false, 1200);
  await UI.caption('한 달 뒤. 휴먼 퍼스트 아지트.', 2400);
  await d.line('kang', '오늘 밤 충전소 전원만 내리면, 그놈들 다 멈춰. 스위치는 토니 씨가 내려 줘요. 피해자 가족 손으로.', { anim: 'point', emph: true });
  await d.narr('(토니의 손이 차가운 스위치 위에 놓인다. 그때, 휴대폰이 떨렸다. 올리비아의 음성 메시지.)');
  UI.sfx('phone');
  await UI.say('올리비아 (음성 메시지)', '삼촌. 엄마는 도담을 믿었대. 그래서 나를 맡긴 거래. …삼촌은 지금 누굴 믿어?', { emph: true }); d.hide();
  await d.line('tony', '……', { cam: 'close:tony', anim: 'sad' });
  await d.line('tony', '난 여기까지야, 강 씨. 미워할 상대를 잘못 골랐었어.', { cam: 'close:tony', anim: 'no', emph: true });
  await d.line('kang', '토니 씨!', { cam: 'close:kang', anim: 'argue' });
  await d.narr('(토니는 손을 거두고, 계단을 올라 밖으로 나갔다.)');
  await UI.fade(true, 1400);
}
async function endCLow(d) {
  playMusic('end_lonely', { fade: 1500 });
  await d.setMap(() => buildWorkshop({ mode: 'night' }), { tony: { at: 'tony', face: 0.6, motions: TONY } });
  d.E.player = d.cast.tony;
  d.cam('close:tony');
  await UI.fade(false, 1200);
  await UI.caption('반년 뒤. 수리점의 밤.', 2400);
  await UI.say('텔레비전', '…로봇 폐기 운동 대변인 토니 씨는 오늘도 "기계에게 감정은 없다"고 말했습니다…'); d.hide();
  await d.narr('(선반 위에 엘라의 녹음기가 있다. 토니는 손을 뻗었다가, 다시 내린다. 벽시계는 오래전에 멈춰 있다.)', { emph: true });
  await d.line('tony', '…다음에. 다음에 들을게, 누나.', { cam: 'close:tony', anim: 'sad' });
  await UI.fade(true, 1400);
}

async function summary(d) {
  const s = d.state; d.save('ch8-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 8장 · 내일을 위한 선택',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 모두의 제안서', value: stars(s.mg.proposal?.stars) },
      { label: '액션 · 어둠 속 배전반', value: stars(s.mg.blackout?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '도착한 결말', value: TONY_ENDINGS[s.ending]?.title || '-' },
    ],
    flow: d.flow || [], path: s.path, next: '토니 이야기 끝',
  });
  await UI.titleCard('토니의 이야기', '끝 · 감사합니다', 3000);
  s.chapterStart = { ...s.bonds }; d.save('ch8-done');
}
export { ending as replayEnding };
