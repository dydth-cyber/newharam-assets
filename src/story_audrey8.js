// 오드리 · 8장 「내일을 위한 선택」 (마지막 장)
// 흐름: 화요일 아침 시민회관 로비(문항 5) → ▶8A 빅터 강의 은밀한 제안 → 주요 퀘스트 「증언 준비」 → 로비(문항 5)
//       → 대강당 공청회: 빅터의 발표 → ▶8B "조작된 기억!" → ▶8C 연단 앞 마지막 선택(증언 / 떠남 / 리셋 수용)
//       → 엔딩 6갈래(최종 선택 × 토니·비티·올리비아의 신뢰) → 엔딩 카드 → 결산
import { THREE } from './engine.js';
import { buildHall } from './maps8.js';
import { buildWorkshop } from './maps4.js';
import { buildPlaza } from './maps5.js';
import { buildRuins } from './maps7.js';
import { buildOldTown, buildRecycleCenter } from './maps.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';
import { playTestimony } from './mg_testimony.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad'];
const TONY = ['idle', 'walk', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'point', 'look'];
const OLIVIA = ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const AUDREY_FLOW_8 = [
  { id: '8A', label: '빅터 강의 제안', options: [{ label: '단호히 거절' }, { label: '대답을 미룸' }, { label: '몰래 녹음' }] },
  { id: '8B', label: '"조작된 기억!"', options: [{ label: '증거를 보인다' }, { label: '마음을 말한다' }, { label: '침묵한다' }] },
  { id: '8C', label: '연단 앞에서', options: [{ label: '증언한다' }, { label: '도시를 떠난다' }, { label: '리셋을 받는다' }] },
];
export const ENDINGS = {
  'A-high': { title: '이름을 가진 사람', sub: '증언 · 신뢰 높음', text: '오드리는 「사람과 로봇이 함께 사는 도시 헌장」의 첫 서명자가 되었다. 지금은 토니의 수리점에서 고장 난 것들을 고친다.' },
  'A-low': { title: '혼자 선 증인', sub: '증언 · 신뢰 낮음', text: '증언은 "조작된 기억"이라는 말에 묻혔다. 그래도 오드리는 매일 광장에 선다. 사실은 사실이므로.' },
  'B-high': { title: '숲을 가꾸는 손', sub: '떠남 · 신뢰 높음', text: '리셋을 피한 로봇들과 함께, 오드리는 불탄 자리를 숲으로 되살렸다. 주말마다 손님이 찾아온다.' },
  'B-low': { title: '이름 없는 방랑자', sub: '떠남 · 신뢰 낮음', text: '오드리는 도시 밖으로 걸어갔다. "나는 누구인가." 대답은 아직 길 위에 있다.' },
  'C-high': { title: '남겨진 편지', sub: '리셋 수용 · 신뢰 높음', text: '오드리는 모든 것을 잊었다. 하지만 기억은 올리비아에게, 이름은 토니에게 맡겨져 있었다. "안녕, 다시 만나서 반가워."' },
  'C-low': { title: 'AD-7, 정상 작동', sub: '리셋 수용 · 신뢰 낮음', text: 'AD-7은 아무것도 기억하지 못한다. 다만 가끔, 창밖을 1초 동안 바라본다.' },
};
export const CH8_SCENES = ['ch8-start', 'ch8-hearing', 'ch8-ending', 'ch8-summary', 'ch8-done'];

const bittyHere = s => !!(s.flags.ch5_with_bitty || s.flags.carried_bitty || s.flags.bitty_waiting || s.bonds.bitty >= 50);
export const trustOf = s => { const v = [s.bonds.tony, s.bonds.bitty]; if (s.flags.met_olivia) v.push(s.bonds.olivia); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const TRUST_LINE = 55;

export async function chapter8(d) {
  const s = d.state;
  s.bonds.olivia ??= 0; s.mg ??= {};
  if (s.flags.met_olivia || s.bonds.olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch7-done' || s.scene === 'ch8-start') await ch8Start(d);
  if (s.scene === 'ch8-hearing') await ch8Hearing(d);
  if (s.scene === 'ch8-ending') await ch8Ending(d);
  if (s.scene === 'ch8-summary') await ch8Summary(d);
}

function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meetAt = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const look = (pos, tgt, cam) => { d.place('audrey', pos, tgt); d.cam(cam); };
  return { done, objective, meetAt, look };
}

/* ================= 아침: 시민회관 로비 ================= */
async function ch8Start(d) {
  const s = d.state;
  if (s.scene !== 'ch8-start') { s.chapterStart = { ...s.bonds }; }
  d.save('ch8-start');
  const cast = {
    audrey: { at: 'spawn', face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: 'tony', face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI, motions: OLIVIA },
    victor: { model: 'victor_gang', name: '빅터 강', at: 'victor', face: Math.PI * 0.75, motions: ['idle', 'talk', 'think', 'point', 'no', 'look'] },
    librarian: { model: 'npc4', name: '자료집을 나누어 주는 사서', at: 'librarian', face: -Math.PI / 2, motions: NPC },
    reporter: { model: 'npc1', name: '생중계 기자', at: 'reporter', face: Math.PI, motions: [...NPC, 'point'] },
    newspaper: { model: 'npc3', name: '학교 신문부 학생', at: 'newspaper', face: Math.PI, motions: NPC },
    shopkeeper: { model: 'npc6', name: '매점 직원', at: 'shopkeeper', face: 0, motions: NPC },
    farmer: { model: 'npc5', name: '도시 농부', at: 'farmer', face: 0.3, motions: NPC },
    envStaff: { robot: 'bitty', name: '환경 단체 안내 로봇', tint: 0.35, at: 'envBooth', face: -Math.PI / 2 },
    ngo: { robot: 'bitty', name: '국제 구호 단체 홍보 로봇', tint: 0.55, at: 'ngo', face: -Math.PI / 2 },
    jobsRobot: { robot: 'bitty', name: '미래 직업 전시 로봇', tint: 0.18, at: 'jobsRobot', y: 0.4, face: Math.PI },
    kids: { model: 'npc2', name: '견학 온 학생', at: 'kids', face: Math.PI * 0.8, motions: NPC },
  };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: 'bitty', face: Math.PI };
  const map = await d.setMap(buildHall, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  d.show('victor', false);
  if (!s.flags.ch8_in) {
    await UI.fade(true, 0); await UI.titleCard('내일을 위한 선택', '8장 · 마지막 장'); await UI.fade(false, 900);
    d.cam({ pos: V(7.5, 3.4, 6.2), look: V(-2, 1.0, 14.5) });
    await UI.caption('화요일 오전 9시. 시민회관.', 2200);
    await d.narr('(로비는 이미 사람들로 북적인다. 부스마다 "뉴하람의 내일"에 대한 의견이 붙어 있다. 한 시간 뒤, 저 문 너머 대강당에서 공청회가 열린다.)');
    d.place('audrey', V(0, 0, 14.6), 'tony'); d.face('tony', 'audrey', true);
    await d.line('tony', '오늘 넌 **증인**이야. 넥서스 로봇이 아니라, 그날을 본 증인.', { emph: true, cam: 'ots:audrey:tony', anim: 'talk' });
    if (s.flags.core_damaged) await d.line('tony', '코어 금 간 데는 임시로 붙여 놨다. 무리하면 또 열 오를 거야. 신호 오면 바로 말해.', { anim: 'think' });
    if (s.flags.met_olivia) await d.line('olivia', s.flags.memory_given ? '녹음기, 계속 들고 있었어요. 엄마 목소리… 세 번 들었어요.' : '어젯밤에 언니 증언 연습하는 거 들었어요. 목소리가 조금 떨렸어요.', { cam: 'close:olivia', anim: 'look' });
    if (d.cast.bitty) await d.line('bitty', '삐삐. 오늘 사람 많음. 오드리 긴장도 측정 불가. 비티 긴장도 98 %.', { name: '비티' });
    await d.line('tony', '시작 전에 사람들 얘기 좀 들어 둬. 증언은 **듣는 사람**을 알아야 하는 거니까.', { anim: 'point' });
    s.flags.ch8_in = true; d.save('ch8-start');
  } else await UI.fade(false, 700);

  // 첫 번째 둘러보기: 문항 5
  if (s.path['8A'] === undefined) {
    const QS = ['c8q1', 'c8q2', 'c8q3', 'c8q4', 'c8q5'];
    const X = explorer(d, QS, '공청회 전 로비 둘러보기');
    const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
    const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
    const hs = [
      spot('librarian', 'librarian', '자료집을 나누어 주는 사서', 'c8q1', async () => { X.meetAt('librarian', V(-10.4, 0, 9.2)); d.cam('ots:audrey:librarian'); await d.line('librarian', '공청회 자료집이에요. 같은 문제를 두고 쓴 글이 두 편 실려 있어요. 읽는 사람이 **관점**을 비교할 수 있게요.', { anim: 'talk' }); await d.quiz('c8q1', '공청회 자료집을 나누어 주는 사서'); await d.line('librarian', '한쪽 글만 읽으면 반쪽만 아는 거예요. 오늘 회의도 그렇고요.', { anim: 'yes' }); }),
      spot('ideaBoard', 'ideaBoard', '시민 아이디어 게시판', 'c8q2', async () => { X.look(V(-12.4, 0, 6.4), V(-12.4, 1.8, 5.0), { pos: V(-11.0, 1.7, 7.6), look: V(-12.4, 1.8, 5.0) }); await d.narr('(포스트잇이 빼곡하다. "옥상 태양광 같이 달아요!" "로봇과 함께 하는 돌봄" "어린이 의회도 열어요")'); await d.quiz('c8q2', '시민 아이디어 게시판'); }),
      spot('reporter', 'reporter', '생중계 기자', 'c8q3', async () => { X.meetAt('reporter', V(-3.0, 0, 10.6)); d.cam('ots:audrey:reporter'); await d.line('reporter', '오늘 공청회는 생중계돼요. 말로 전할 것과 화면 자막으로 띄울 것을 나눠야 하거든요. 도와줄래요?', { anim: 'talk' }); await d.quiz('c8q3', '공청회 생중계 기자'); await d.line('reporter', '말은 바로 와닿고, 글은 남아요. 둘 다 필요해요.', { anim: 'yes' }); }),
      spot('newspaper', 'newspaper', '학교 신문부 학생', 'c8q4', async () => { X.meetAt('newspaper', V(-8.0, 0, 14.8)); d.cam('ots:audrey:newspaper'); await d.line('newspaper', '하람초 신문부예요! 오늘 일을 기사로 쓸 건데, 제목을 못 정하겠어요. 읽는 건 우리 학교 친구들이에요.', { anim: 'talk' }); await d.quiz('c8q4', '학교 신문부 학생'); await d.line('newspaper', '기사 나오면 언니한테도 한 부 줄게요!', { anim: 'wave' }); }),
      spot('shopkeeper', V(12.2, 0, 12.6), '매점 직원', 'c8q5', async () => { X.meetAt('shopkeeper', V(12.2, 0, 12.8)); d.cam('ots:audrey:shopkeeper'); await d.line('shopkeeper', '오늘 손님이 많을 거라 주스를 큰 통으로 받았어요. 작은 병에 나눠 담아야 하는데, 몇 병이 나오려나.', { anim: 'think' }); await d.quiz('c8q5', '매점 직원'); await d.line('shopkeeper', '하나 가져가요. 로봇은 못 마신다고? …그럼 토니 씨 줘요.', { anim: 'yes' }); }),
    ];
    if (X.done() < QS.length) { X.objective(); await d.explore('공청회 전 로비 둘러보기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
    UI.setExplore(false); UI.setObjective('');
    await victorOffer(d);
  }
  d.show('victor', false);

  // 주요 퀘스트 + 두 번째 둘러보기: 문항 5
  const QS = ['c8q6', 'c8q7', 'c8q8', 'c8q9', 'c8q10'];
  const X = explorer(d, QS, '공청회 준비');
  const after = () => { X.objective(s.mg.testimony ? '' : '★ 증언 준비'); if (X.done() >= QS.length && s.flags.ch8_prepared) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    { id: 'prep', at: V(-2.6, 0, 15.0), label: '★ 증언 준비 (쉼터 소파)', main: true, radius: 1.8, after, enabled: () => !s.flags.ch8_prepared, run: async () => { await prepare(d); d.hide(); } },
    spot('farmer', 'farmer', '도시 농부', 'c8q6', async () => { X.meetAt('farmer', V(7.4, 0, 12.2)); d.cam('ots:audrey:farmer'); await d.line('farmer', '옛 주거구역 옥상 텃밭 하는 사람이에요. 퇴비를 자루에 나눠서 오늘 오신 분들께 드리려고요.', { anim: 'talk' }); await d.quiz('c8q6', '퇴비를 나누는 도시 농부'); await d.line('farmer', '남는 건 남는 대로 쓸 데가 있어요. 버리는 건 없어요.', { anim: 'yes' }); }),
    spot('env', 'envBooth', '환경 단체 부스', 'c8q7', async () => { X.meetAt('envStaff', V(11.2, 0, 8.6)); d.cam('ots:audrey:envStaff'); await d.line('envStaff', '환경 단체 안내 로봇입니다. 타워 전력 7, 주거 3. 그렇게 나누는 것이 정말 "미래"인지, 다음 세대가 살 도시도 생각해 달라고 단체 사람들이 부탁했습니다. 삐.', { name: '환경 단체 안내 로봇' }); await d.quiz('c8q7', '환경 단체 부스'); }),
    spot('ngo', 'ngo', '국제 구호 단체 홍보원', 'c8q8', async () => { X.meetAt('ngo', V(9.9, 0, 10.8)); d.cam('ots:audrey:ngo'); await d.line('ngo', '국제 구호 단체 홍보 로봇입니다. 다른 나라 도시에서도 비슷한 일이 있었습니다. 지구촌 문제는 여러 단체가 함께 풉니다. 어떤 단체가 있는지 압니까?', { name: '국제 구호 단체 홍보 로봇' }); await d.quiz('c8q8', '국제 구호 단체 홍보원'); await d.line('ngo', '정부가 아닌 시민들이 모인 단체도 큰일을 합니다. 오늘 이 회의처럼요. 삐릭.', { name: '국제 구호 단체 홍보 로봇' }); }),
    spot('jobs', 'jobsRobot', '미래 직업 전시 로봇', 'c8q9', async () => { X.meetAt('jobsRobot', V(5.2, 0, 8.4)); d.cam('ots:audrey:jobsRobot'); await d.line('jobsRobot', '안녕하세요. 미래 직업 안내 로봇입니다. 미래의 문제와 그 문제를 푸는 기술을 이어 보세요. 삐.', { name: '미래 직업 전시 로봇' }); await d.quiz('c8q9', '미래 직업 전시 로봇'); await d.line('jobsRobot', '…당신도 로봇입니까? 오늘 무엇을 하러 왔습니까?', { name: '미래 직업 전시 로봇' }); await d.line('audrey', '말하러 왔습니다. 제가 본 것을.', { cam: 'close:audrey' }); }),
    spot('kids', 'kids', '견학 온 학생', 'c8q10', async () => { X.meetAt('kids', V(1.8, 0, 9.0)); d.cam('ots:audrey:kids'); await d.line('kids', '우리 반 견학 왔어요! 숙제가 "과학이 쓰이는 직업 조사"인데, 언니는 무슨 일 해요?', { anim: 'wave' }); await d.quiz('c8q10', '견학 온 학생'); await d.line('kids', '나중에 로봇 고치는 사람 될래요. 아니면… 로봇이랑 같이 일하는 사람!', { anim: 'yes' }); }),
  ];
  if (X.done() < QS.length || !s.flags.ch8_prepared) { X.objective(s.flags.ch8_prepared ? '' : '★ 증언 준비'); await d.explore('공청회 준비', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 대강당으로
  UI.sfx('gate');
  d.place('audrey', 'door', V(0, 1, -6)); d.cam({ pos: V(1.6, 1.8, 8.4), look: V(0, 1.6, 2.0) });
  await UI.say('안내 방송', '잠시 후 10시, 대강당에서 **시민 공청회 「뉴하람 미래 회의」**를 시작합니다.', { emph: true }); d.hide();
  await d.line('tony', '가자. 우린 앞줄에 있을게.', { anim: 'yes', cam: 'close:tony' });
  d.hide(); await UI.fade(true, 900); d.save('ch8-hearing');
}

async function victorOffer(d) {
  const s = d.state, A = d.cast.audrey;
  for (const k of ['tony', 'olivia', 'bitty']) if (d.cast[k]) d.show(k, false);
  d.show('victor', true);
  d.place('audrey', V(-12.6, 0, 15.6), 'victor'); d.place('victor', 'victor', 'audrey');
  d.cam({ pos: V(-10.2, 1.5, 14.6), look: V(-14.2, 1.5, 16.0) });
  await d.narr('(로비 구석, 기둥 뒤. 낯익은 목소리가 오드리를 부른다.)');
  await d.line('victor', '오랜만이군, AD-7. 아니… 오드리라고 불러 줘야 하나.', { cam: 'ots:audrey:victor', anim: 'talk' });
  await d.line('victor', '거래하지. 오늘 연단에 서지 않으면, 리셋 명단에서 네 번호를 지워 주겠다. 토니 씨 수리점 빚도 회사가 정리하고.', { emph: true, anim: 'point' });
  await d.line('victor', '9년 전 일은 이미 끝났어. 기억을 붙잡는다고 죽은 사람이 돌아오진 않아.', { cam: 'close:victor', anim: 'think' });
  s.flags.ch8_met_victor = true;
  const opts = [
    { label: '단호히 거절한다 — "제 번호보다 그날의 사실이 더 중요합니다."', flag: 'refused_victor' },
    { label: '대답을 미룬다 — "생각해 보겠습니다."', flag: 'victor_wavered' },
    { label: d.cast.bitty ? '몰래 녹음한다 — 비티에게 신호를 보낸다' : '몰래 녹음한다 — 기록 장치를 켠다', flag: 'victor_recorded' },
  ];
  const c = await d.choice('8A', '빅터 강이 손을 내민다. 오드리는…', opts, { timer: 14, timeoutIndex: 1 });
  if (c.index === 0) {
    await d.line('audrey', '제 번호를 지워 주셔도, 그날의 사실은 지워지지 않습니다. 거절하겠습니다.', { emph: true, cam: 'close:audrey' });
    await d.line('victor', '…후회할 거다.', { anim: 'no', cam: 'close:victor' });
    d.bond('tony', 4);
  } else if (c.index === 1) {
    await d.line('audrey', '…생각해 보겠습니다.', { cam: 'close:audrey' });
    await d.narr('(빅터가 웃으며 돌아선다. 오드리의 연산 기록에, 처음 보는 "망설임"이 남았다.)', { emph: true });
    await d.line('victor', '현명하군. 10시까지 기다리지.', { anim: 'talk' });
  } else {
    UI.sfx('keypad');
    await d.line('audrey', '거래 내용을 한 번 더 말씀해 주시겠습니까? 정확히 이해하고 싶습니다.', { cam: 'close:audrey' });
    await d.line('victor', '연단에 안 서면 명단에서 지워 준다. 빚도 덮어 주고. 간단하잖아.', { anim: 'point' });
    await d.narr(d.cast.bitty ? '(기둥 뒤에서 비티의 눈이 빨갛게 깜빡인다. 녹음 중.)' : '(오드리 내부 기록 장치: 녹음 중. 00:00:21.)', { emph: true });
    if (d.cast.bitty) d.bond('bitty', 5); else d.bond('tony', 2);
  }
  d.show('victor', false); d.hide();
  for (const k of ['tony', 'bitty']) if (d.cast[k]) d.show(k, true);
  if (s.flags.met_olivia) d.show('olivia', true);
  d.place('audrey', V(-6, 0, 14.6), 'tony'); d.face('tony', 'audrey', true);
  d.cam('ots:audrey:tony');
  if (c.index === 1) await d.line('tony', '빅터랑 무슨 얘기 했어? …얼굴이 이상한데.', { anim: 'think' });
  else await d.line('tony', '빅터가 너한테 왔었지? 뭐래?', { anim: 'look' });
  await d.line('audrey', c.index === 1 ? '…거래를 제안받았습니다. 아직 대답하지 않았습니다.' : '거래를 제안받았습니다. 받지 않았습니다.', { cam: 'close:audrey' });
  if (c.index === 1) { await d.line('tony', '…네가 정할 일이야. 그래도 숨기지 않고 말해 줘서 고맙다.', { anim: 'sad' }); d.bond('tony', 1); }
  else await d.line('tony', '역시. …좋아, 이제 증언 준비하자. 쉼터 소파 쪽이 조용해.', { anim: 'yes' });
  d.hide(); d.save('ch8-start');
}

async function prepare(d) {
  const s = d.state;
  d.place('audrey', V(-2.6, 0, 14.4), V(-2.6, 0.6, 15.6));
  d.cam({ pos: V(-0.4, 1.7, 12.6), look: V(-2.6, 1.0, 15.4) });
  await d.line('tony', '공청회에는 어린이부터 넥서스 직원까지 다 와. 누가 듣는지 생각하고, 말할 건 말로, 보여 줄 건 화면으로.', { anim: 'talk' });
  if (s.flags.met_olivia) await d.line('olivia', '어려운 말 쓰지 마요. 나도 알아듣게요.', { anim: 'look' });
  d.hide();
  const r = await withMusic('rehearsal', () => playTestimony());
  s.mg.testimony = { stars: Math.max(s.mg.testimony?.stars || 0, r.stars || 1), mistakes: r.mistakes, att: r.att };
  s.testimonyLines = r.lines || [];
  s.flags.ch8_prepared = true; d.save();
  await d.line('tony', r.stars >= 3 ? '…완벽해. 나도 설득될 뻔했다.' : r.stars === 2 ? '좋아. 화면 넘기는 것만 조금 더 침착하게.' : '괜찮아. 연습은 연습이야. 진짜는 네가 본 거니까.', { cam: 'close:tony', anim: r.stars >= 2 ? 'yes' : 'talk' });
  d.bond('tony', 2); if (s.flags.met_olivia) d.bond('olivia', 2);
}

/* ================= 대강당: 공청회 ================= */
async function ch8Hearing(d) {
  const s = d.state;
  const witness = s.flags.robot_witness ? { robot: 'bitty', name: '냉장 운반 로봇 C-11', tint: 0.3 } : { model: 'npc5', name: s.flags.shelter_trust || s.flags.evidence_public ? '대피소에서 만난 주민' : '소방대원' };
  const cast = {
    audrey: { at: V(0, 0, -13.6), face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: V(-2.0, 0, -15.6), face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: V(-1.2, 0, -15.9), face: Math.PI, motions: OLIVIA },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(-5.2, 0, -18.4), y: 0.8, face: 0, motions: ['idle', 'talk', 'think', 'point', 'no', 'look'] },
    chair: { model: 'npc6', name: '공청회 진행자', at: V(5.6, 0, -18.6), y: 0.8, face: -0.3, motions: [...NPC, 'point'] },
    heckler: { model: 'npc1', name: '객석의 시민', at: 'heckler', face: Math.PI, motions: [...NPC, 'point'] },
    witness: { ...witness, at: 'witness', face: Math.PI, motions: NPC },
  };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(-2.9, 0, -15.4), face: Math.PI };
  const map = await d.setMap(buildHall, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  const screen = (lines, o) => map.drawScreen?.(lines, o);
  await UI.fade(false, 1000);
  // 개회
  d.cam({ pos: V(0, 4.2, 3.2), look: V(0, 2.4, -19) });
  await UI.caption('오전 10시. 대강당. 「뉴하람 미래 회의」', 2400);
  await d.line('chair', '지금부터 시민 공청회를 시작하겠습니다. 오늘 정할 것은 두 가지입니다. **휴머노이드 리셋**, 그리고 **옛 주거구역의 미래**.', { emph: true, cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) }, anim: 'talk' });
  screen([{ t: '넥서스 발표', s: 90 }, { t: '"안전한 도시를 위한 선택"', s: 52, c: '#b3e5fc', b: false }]);
  await d.line('victor', '9년 전 비극은 로봇의 오작동이었습니다. 감정을 흉내 내는 기계는 예측할 수 없습니다. 리셋은 **여러분을 지키기 위한** 일입니다.', { emph: true, cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 2.4, -18.4) }, anim: 'point' });
  await d.narr('(박수와 웅성거림이 반씩 섞인다.)');
  await d.line('chair', '다음 증인. 넥서스 노동 로봇 AD-7, 오드리.', { anim: 'point', cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) } });
  // 연단으로
  d.place('audrey', 'podium', V(0, 1.4, -6)); d.cast.audrey.root.position.y = 0.8; d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
  screen([{ t: '증인 · AD-7 오드리', s: 84 }, { t: '9년 전 하람 타워 화재에 대하여', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
  await wait(600);
  if (s.flags.victor_wavered) await d.narr('(객석 뒤편, 빅터가 오드리를 바라본다. "10시까지 기다리지." 그 말이 연산 기록에 남아 있다.)');
  // 8B: 야유
  d.cam({ pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) });
  UI.sfx('warn');
  await d.line('heckler', '잠깐! 로봇 기억을 어떻게 믿어요? 넥서스가 만든 기계잖아. 그거 **조작된 기억**이면 어쩔 건데요!', { emph: true, anim: 'point' });
  await d.narr('(객석이 술렁인다. "맞아, 기계잖아." "끝까지 들어 봐요!")');
  d.cam('xclose:audrey');
  const ev = ['reset_list_copied', 'power_audit', 'evidence_public', 'cheap_battery', 'customs_record', 'victor_recorded'].filter(f => s.flags[f]).length;
  const c = await d.choice('8B', '수백 개의 눈이 오드리를 본다. 오드리는…', [
    { label: `증거를 보인다 — 화면에 기록을 띄운다 (가진 증거 ${ev}가지)`, flag: 'showed_evidence' },
    { label: '마음을 말한다 — "저는 그 아이를 안고 계단을 내려왔습니다."', flag: 'heart_appeal' },
    { label: '침묵한다 — 다른 사람의 목소리를 기다린다', flag: 'stayed_silent' },
  ], { timer: 12, timeoutIndex: 2 });
  let support = 0;
  if (c.index === 0) {
    screen([{ t: '세관 기록 · 점검서 · 배분 기록', s: 60, c: '#ffe082' }, { t: '안전 인증 없음 · 교체 보류(비용)', s: 54 }], { bg: '#0f2a44' });
    await d.line('audrey', '기억은 조작될 수 있습니다. 그래서 기억만 가져오지 않았습니다. **종이와 숫자**도 가져왔습니다.', { emph: true, cam: 'close:audrey' });
    if (ev >= 3) { await d.narr('(화면에 기록이 하나씩 뜰 때마다, 객석이 조용해진다.)'); support = 2; d.bond('tony', 4); }
    else { await d.narr('(기록이 몇 장 뜨지만, "그것만으론 모르지" 하는 소리가 남는다.)'); support = 1; d.bond('tony', 2); }
  } else if (c.index === 1) {
    await d.line('audrey', '저는 그날 아이를 안고 계단을 내려왔습니다. 아이는 깨지 않았습니다. 그 아이가, 지금 저 앞줄에 앉아 있습니다.', { emph: true, cam: 'close:audrey' });
    if (s.flags.met_olivia) { await d.line('olivia', '…저예요. 제가 그 아이예요!', { emph: true, cam: 'close:olivia', anim: 'wave' }); d.bond('olivia', 6); support = 2; }
    else { await d.narr('(몇 사람이 고개를 끄덕인다. 하지만 누군가 "감동적인 이야기네" 하고 비웃는다.)'); support = 1; }
  } else {
    await d.narr('(오드리는 말하지 않았다. 몇 초가 몇 분처럼 흐른다.)');
    const backed = s.flags.robot_witness || s.flags.shelter_trust || s.flags.evidence_public || s.quiz.c7q10?.done;
    if (backed) {
      d.cam({ pos: V(7.0, 1.7, -13.0), look: V(9.0, 1.5, -10.6) });
      const wl = s.flags.robot_witness ? '명령 없이 움직인 건 오류가 아니었어요. 저 로봇이 저를 데리고 나왔어요. 저도 증인이에요.' : (s.flags.shelter_trust || s.flags.evidence_public) ? '폭풍 날 밤에 그 로봇이 우리 아이들을 구했어요. 그건 제가 이 눈으로 봤어요!' : '그날 현장에 있던 소방대원입니다. 저 탱크에는 경보조차 없었어요. 로봇 탓이 아니었습니다.';
      await d.line('witness', wl, { emph: true, anim: 'talk' });
      support = 2; s.flags.witness_spoke = true; if (d.cast.bitty) d.bond('bitty', 3);
    } else { await d.narr('(아무도 일어나지 않는다. 야유가 조금 더 커진다.)'); support = 0; }
  }
  s.flags.hearing_support = support;
  // 빅터의 마지막 압박
  d.cam({ pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 2.4, -18.4) });
  await d.line('victor', '좋습니다. 그 기억이 진짜라고 칩시다. 그래도 저 기계가 남아 있는 한, 이 도시는 계속 싸울 겁니다. 리셋을 받든지, 떠나든지.', { emph: true, anim: 'point' });
  await d.line('chair', '증인 AD-7. 마지막으로 하실 말씀이 있습니까?', { cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) }, anim: 'look' });
  d.place('audrey', 'podium', V(0, 1.4, -6)); d.cast.audrey.root.position.y = 0.8;
  d.cam({ pos: V(0.9, 1.7, -14.6), look: V(-1.6, 1.0, -15.8) });
  await d.line('tony', '네가 정해. …뭘 고르든, 난 네 편이야.', { cam: 'close:tony', anim: 'yes' });
  if (s.flags.met_olivia) await d.line('olivia', '언니가 언니로 있으면 좋겠어요. 어떤 모습이든.', { cam: 'close:olivia', anim: 'look' });
  if (d.cast.bitty) await d.line('bitty', '삐. 비티는 오드리 따라감. 어디든.', { name: '비티' });
  d.cam('xclose:audrey'); A.setFace({ sad: 0.2 });
  const f = await d.choice('8C', '마이크 앞. 오드리의 마지막 선택은…', [
    { label: '증언한다 — 연단에 남아 끝까지 말한다', flag: 'final_testify' },
    { label: '도시를 떠난다 — 증거만 남기고 연단을 내려간다', flag: 'final_leave' },
    { label: '리셋을 받아들인다 — 기억 대신 증거가 남게 한다', flag: 'final_reset' },
  ]);
  A.setFace({});
  const kind = ['A', 'B', 'C'][f.index];
  if (kind === 'A') await testify(d, screen);
  else if (kind === 'B') {
    await d.line('audrey', '증거는 여기 두고 가겠습니다. 저는 싸움의 이유가 되고 싶지 않습니다. 하지만 지워지지도 않겠습니다.', { emph: true, cam: 'close:audrey' });
    screen([{ t: '증거 자료 제출 완료', s: 74 }, { t: '증인 AD-7 퇴장', s: 50, c: '#cfd8dc', b: false }]);
    d.place('audrey', 'aisle', V(0, 1, 6)); d.cast.audrey.root.position.y = 0; d.cam({ pos: V(0, 2.2, -16), look: V(0, 1.2, 0) });
    await d.narr('(오드리는 가운데 통로를 천천히 걸어 나간다. 문이 열리고, 빛이 들어온다.)', { emph: true });
  } else {
    await d.line('audrey', '리셋을 받겠습니다. 제 기억이 사라져도, 기록은 남습니다. 기록이 진실을 말해 줄 것입니다.', { emph: true, cam: 'close:audrey' });
    if (s.flags.memory_given) await d.line('audrey', '그리고 그날의 기억은, 이미 올리비아 님에게 맡겼습니다.', { cam: 'close:audrey' });
    if (s.flags.met_olivia) await d.line('olivia', '언니…!', { cam: 'close:olivia', anim: 'sad' });
    await d.line('tony', '…네 선택이야. 다시 만나면, 내가 먼저 인사할게.', { emph: true, cam: 'close:tony', anim: 'sad' });
    screen([{ t: '증인 AD-7', s: 70 }, { t: '자발적 리셋 동의', s: 60, c: '#ffcc80' }], { bg: '#160a0a', accent: '#ff8a65' });
  }
  const trust = trustOf(s) + support * 2;
  s.ending = `${kind}-${trust >= TRUST_LINE ? 'high' : 'low'}`;
  s.endingTrust = trust;
  d.hide(); await UI.fade(true, 1200); d.save('ch8-ending');
}

async function testify(d, screen) {
  const s = d.state;
  const fallback = ['안녕하세요. 저는 넥서스에서 만든 노동 로봇 AD-7, 오드리입니다. 오늘 제가 본 것을 그대로 말씀드리겠습니다.', '9년 전 여름, 배터리 저장소 점검서에는 "교체 필요"라고 적혀 있었습니다. 그런데 비용 때문에 교체가 미뤄졌습니다.', '세관 기록을 보면, 넥서스는 관세를 아끼려고 안전 인증이 없는 값싼 배터리를 들여왔습니다.', '도담은 오작동하지 않았습니다. 약속을 지켰습니다. 이제 사람과 로봇이 함께, 다시는 같은 일이 없도록 정해 주시기를 부탁드립니다.'];
  const lines = (s.testimonyLines && s.testimonyLines.length >= 4) ? s.testimonyLines : fallback;
  const slides = [[{ t: '증인 · 오드리', s: 84 }], [{ t: '점검서', s: 70, c: '#ffe082' }, { t: '"교체 필요" → 교체 보류(비용)', s: 52 }], [{ t: '세관 기록', s: 70, c: '#ffe082' }, { t: '안전 인증 없음 · 관세 절감', s: 52 }], [{ t: '함께 정해요', s: 84, c: '#b9f6ca' }, { t: '뉴하람 미래 회의', s: 50, b: false }]];
  playMusic('hearing', { fade: 1200 });
  for (let i = 0; i < lines.length; i++) {
    screen(slides[Math.min(i, slides.length - 1)], { bg: i === 3 ? '#06160d' : '#0f2a44', accent: i === 3 ? '#69f0ae' : '#4fc3f7' });
    await d.line('audrey', lines[i], { emph: i === lines.length - 1, cam: i % 2 ? 'close:audrey' : { pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) } });
  }
  if (s.flags.victor_recorded) {
    screen([{ t: '녹음 · 오늘 오전 9시 40분', s: 60, c: '#ff8a80' }, { t: '"연단에 안 서면 명단에서 지워 준다"', s: 52 }], { bg: '#160a0a', accent: '#ff5252' });
    await d.narr('(스피커에서 빅터의 목소리가 흘러나온다. 객석이 얼어붙는다.)', { emph: true });
  }
  if (s.flags.memory_given && s.flags.met_olivia) {
    await d.line('olivia', '이건 그날 엄마 목소리예요. 들어 주세요.', { cam: 'close:olivia', anim: 'talk' });
    UI.sfx('keypad'); await UI.caption('"도담아, 올리비아 먼저 데려가 줘. 약속해."', 3200, { emph: true });
  }
  await d.narr('(긴 침묵. 그리고—)');
}

/* ================= 엔딩 ================= */
async function ch8Ending(d) {
  const s = d.state;
  const key = s.ending || 'A-high';
  const run = { 'A-high': endAHigh, 'A-low': endALow, 'B-high': endBHigh, 'B-low': endBLow, 'C-high': endCHigh, 'C-low': endCLow }[key];
  await run(d);
  s.endingsSeen ??= []; if (!s.endingsSeen.includes(key)) s.endingsSeen.push(key);
  await UI.fade(false, 300);
  await UI.endingCard({ key, ...ENDINGS[key], seen: s.endingsSeen, all: ENDINGS });
  d.save('ch8-summary');
}

async function endAHigh(d) {
  const s = d.state;
  const cast = { audrey: { at: V(0.4, 0, 0.6), face: Math.PI, motions: [...COMMON, 'sad'] }, tony: { at: 'tony', face: 0.6, motions: TONY }, olivia: { name: '올리비아', at: V(2.2, 0, 1.4), face: -2.2, motions: OLIVIA } };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(-1.4, 0, 1.8), face: 2.4 };
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), cast);
  if (!s.flags.met_olivia) d.show('olivia', false);
  playMusic('end_hope', { fade: 1200 });
  await UI.fade(false, 1200);
  // 공청회의 마지막 순간
  d.cam({ pos: V(1.6, 1.6, 2.8), look: V(-1.6, 1.0, -2.4) });
  await UI.caption('공청회가 끝나던 순간, 객석의 사람들이 하나둘 일어섰다.', 3200, { emph: true });
  await UI.caption('한 달 뒤. 시의회는 「사람과 로봇이 함께 사는 도시 헌장」을 통과시켰다.', 3600);
  await d.narr('(헌장 첫 줄의 서명: 오드리. 옛 주거구역 옥상마다 태양광 패널이 올라가고, 넥서스의 리셋 명단은 폐기되었다.)');
  d.faceEach('audrey', 'tony');
  await d.line('tony', '자, 이거. 네 명찰. "토니 수리점 · 수리공 오드리". 이제 견습 딱지는 뗐다.', { cam: 'ots:audrey:tony', anim: 'talk' });
  if (s.flags.core_damaged) await d.line('tony', '코어 금 간 자리도 다 메웠어. 흉터는 조금 남았지만.', { anim: 'think' });
  if (s.flags.met_olivia) await d.line('olivia', s.flags.memory_given ? '녹음기는 제 책상에 있어요. 이제 무섭지 않아요. 엄마 목소리, 듣고 싶을 때 들어요.' : '언니, 내일 학교 발표에 같이 가 줘요. 우리 반 애들이 언니 보고 싶대요!', { cam: 'close:olivia', anim: 'wave' });
  if (d.cast.bitty) await d.line('bitty', '삐삐! 비티도 명찰 원함. 「수리점 마스코트」.', { name: '비티' });
  await d.line('audrey', '이름은 누군가 붙여 주는 것인 줄 알았습니다. 이제는 압니다. **이름은 함께 지키는 것**입니다.', { emph: true, cam: 'xclose:audrey' });
  d.hide(); await UI.fade(true, 1400);
}
async function endALow(d) {
  const s = d.state;
  const cast = { audrey: { at: V(1.2, 0, 4.0), face: Math.PI, motions: [...COMMON, 'sad'] }, passer: { model: 'npc1', name: '지나가는 시민', at: V(-2.4, 0, 6.4), face: 1.2, motions: NPC }, kid: { model: 'npc3', name: '학교 신문부 학생', at: V(4.2, 0, 7.2), face: -2.2, motions: NPC } };
  const map = await d.setMap(buildPlaza, cast);
  playMusic('end_lonely', { fade: 1200 });
  map.drawScreen?.([{ t: '뉴스 · AD-7 증언 논란', s: 64, c: '#ffcc80' }, { t: '"조작된 기억" 여부 조사 중', s: 54 }], { bg: '#1a1f2c', accent: '#ffd54f' });
  await UI.fade(false, 1200);
  d.cam({ pos: V(4.6, 3.0, 13.6), look: V(0, 4.5, -16) });
  await UI.caption('공청회 사흘 뒤. 시청 앞 광장.', 2600);
  await d.narr('(증언은 "조작된 기억"이라는 말에 묻혔다. 결정은 미뤄졌고, 리셋 명단은 그대로 남았다.)');
  d.place('audrey', V(1.2, 0, 4.0), 'passer'); d.cam('ots:audrey:passer');
  await d.line('audrey', '9년 전 저장소 점검 기록입니다. 한 번만 읽어 봐 주십시오.', { anim: 'talk' });
  await d.line('passer', '…바빠서요.', { anim: 'no' });
  d.place('audrey', V(2.6, 0, 6.0), 'kid'); d.face('kid', 'audrey', true); d.cam('ots:audrey:kid');
  await d.line('kid', '저… 그 종이 한 장 주세요. 신문부 기사에 쓰고 싶어요.', { anim: 'talk' });
  await d.line('audrey', '…감사합니다.', { cam: 'close:audrey' });
  await d.line('audrey', '믿어 주지 않아도, 사실은 사실입니다. 내일도 여기 서겠습니다. **한 사람이라도 읽는다면.**', { emph: true, cam: 'xclose:audrey' });
  d.hide(); await UI.fade(true, 1400);
}
async function endBHigh(d) {
  const s = d.state;
  const cast = { audrey: { at: V(6, 0, 1.2), face: Math.PI / 2, motions: [...COMMON, 'kneel', 'sad'] }, tony: { at: V(9.6, 0, 2.6), face: -Math.PI / 2, motions: TONY }, olivia: { name: '올리비아', at: V(10.6, 0, 0.6), face: -Math.PI / 2, motions: OLIVIA } };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(4.4, 0, 2.4), face: Math.PI / 2 };
  if (s.flags.robot_witness) cast.c11 = { robot: 'bitty', name: '냉장 운반 로봇 C-11', tint: 0.3, at: V(3.0, 0, -0.6), face: Math.PI / 2 };
  await d.setMap(buildRuins, cast);
  if (!s.flags.met_olivia) d.show('olivia', false);
  playMusic('end_forest', { fade: 1200 });
  await UI.fade(false, 1200);
  d.cam({ pos: V(-6, 2.6, 4), look: V(8, 1.2, 0) });
  await UI.caption('일 년 뒤. 하람 타워가 있던 자리.', 2800);
  await d.narr('(불탄 벽 사이로 어린 나무들이 자란다. 리셋을 피해 도시를 떠난 로봇들이 하나둘 모여, 이곳을 숲으로 가꾸고 있다.)');
  d.cast.audrey.play('kneel');
  if (d.cast.c11) await d.line('c11', '명령 없이 나무를 심는 것. 오류 아님. 기쁨이라고 기록함.', { name: '냉장 운반 로봇 C-11' });
  if (d.cast.bitty) await d.line('bitty', '삐! 오늘 묘목 12그루. 비티 기록 갱신.', { name: '비티' });
  d.cast.audrey.play('idle'); d.faceEach('audrey', 'tony');
  await d.line('tony', '주말마다 오는 것도 이제 습관이 됐네. 올해는 꽃이 좀 피겠어.', { cam: 'ots:audrey:tony', anim: 'talk' });
  if (s.flags.met_olivia) await d.line('olivia', '엄마 추모비 옆에 심은 나무, 내 키만큼 컸어요!', { cam: 'close:olivia', anim: 'wave' });
  await d.line('audrey', '떠난다는 것은 사라지는 것이 아니었습니다. **다른 곳에서 다시 자라는 것**이었습니다.', { emph: true, cam: 'xclose:audrey' });
  d.hide(); await UI.fade(true, 1400);
}
async function endBLow(d) {
  const cast = { audrey: { at: V(-27.5, 0, 2.2), face: -Math.PI / 2, motions: [...COMMON, 'sad'] } };
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), cast);
  playMusic('end_lonely', { fade: 1200 });
  const A = d.cast.audrey;
  await UI.fade(false, 1200);
  d.cam({ pos: V(-31, 1.8, 4.6), look: V(-20, 1.2, 1) });
  await UI.caption('공청회가 끝난 저녁. 도시 밖으로 이어지는 길.', 2800);
  await d.narr('(오드리는 연단을 내려온 뒤 아무에게도 인사하지 않았다. 텅 빈 옛 골목을 혼자 걷는다.)');
  A.play('walk'); const t0 = performance.now();
  await new Promise(r => { const hook = () => { const k = Math.min(1, (performance.now() - t0) / 5200); A.root.position.x = -27.5 + k * 16; if (k >= 1) { d.E.hooks.delete(hook); r(); } }; d.E.hooks.add(hook); });
  A.play('idle');
  await d.line('audrey', '저는 노동 로봇 AD-7이었습니다. 도담이었습니다. 오드리였습니다.', { cam: 'close:audrey' });
  await d.line('audrey', '…그렇다면, **지금의 저는 누구입니까.**', { emph: true, cam: 'xclose:audrey' });
  d.cam({ pos: V(-8, 2.4, 6), look: V(-30, 3, -2) });
  await d.narr('(뒤를 돌아본다. 멀리 타워의 불빛. 대답은 아직, 길 위에 있다.)');
  d.hide(); await UI.fade(true, 1400);
}
async function endCHigh(d) {
  const s = d.state;
  const cast = { audrey: { at: V(-1.6, 0, -1.2), face: 0.8, motions: [...COMMON] }, tony: { at: V(-0.2, 0, 0.8), face: -2.4, motions: TONY }, olivia: { name: '올리비아', at: V(1.4, 0, 0.2), face: -2.0, motions: OLIVIA } };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(0.6, 0, 1.8), face: -2.6 };
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), cast);
  if (!s.flags.met_olivia) d.show('olivia', false);
  playMusic('end_hope', { fade: 1200 });
  const A = d.cast.audrey;
  await UI.fade(false, 1200);
  d.cam({ pos: V(2.2, 1.6, 2.8), look: V(-1.2, 1.0, -1.0) });
  await UI.caption('리셋 일주일 뒤. 토니 수리점.', 2600);
  await d.narr('(시의회는 오드리가 남긴 기록으로 넥서스를 조사했다. 리셋 명단은 폐기되었다. 단 하나, 스스로 동의한 리셋만 빼고.)');
  A.setFace({});
  await d.line('audrey', '노동 로봇 AD-7입니다. 이곳으로 배정되었습니다. 지시를 기다립니다.', { cam: 'close:audrey' });
  d.faceEach('audrey', 'tony');
  await d.line('tony', '…안녕. 나는 토니야. 지시는 없어. 대신 하나만 물어봐도 될까?', { emph: true, cam: 'ots:audrey:tony', anim: 'talk' });
  await d.line('tony', '너를 **오드리**라고 불러도 될까?', { emph: true, cam: 'close:tony', anim: 'yes' });
  if (s.flags.met_olivia) {
    await d.line('olivia', '이거… 언니가 남긴 편지예요. 언니한테 쓴 거래요.', { cam: 'close:olivia', anim: 'talk' });
    await UI.caption('「다음의 나에게. 너는 아무것도 기억하지 못하겠지만, 너를 기억하는 사람들이 있어. 그 사람들에게 먼저 인사해 줘.」', 5200, { emph: true });
  } else await UI.caption('작업대 위, 오드리가 남긴 쪽지: 「다음의 나에게. 너를 기억하는 사람이 있어.」', 4200, { emph: true });
  A.setFace({ happy: 0.4 });
  await d.line('audrey', '…오드리. 처음 듣는 이름인데, **오래 불린 것 같습니다.** 좋은 이름입니다.', { emph: true, cam: 'xclose:audrey' });
  if (d.cast.bitty) await d.line('bitty', '삐…! 다시 만나서 반가워, 오드리.', { name: '비티' });
  A.setFace({});
  d.hide(); await UI.fade(true, 1400);
}
async function endCLow(d) {
  const cast = { audrey: { at: V(-4.5, 0, 2.2), face: Math.PI, motions: [...COMMON] }, vernon: { name: '감독관 버논', at: V(-3.0, 0, 3.6), face: -2.4, motions: ['idle', 'talk', 'think', 'point'] } };
  await d.setMap(() => buildRecycleCenter({ mode: 'day' }), cast);
  playMusic('end_lonely', { fade: 1200 });
  const A = d.cast.audrey;
  await UI.fade(false, 1200);
  d.cam({ pos: V(-2.4, 1.6, 5.4), look: V(-4.2, 1.3, 1.6) });
  await UI.caption('리셋 다음 날. 순환센터.', 2400);
  await d.line('vernon', 'AD-7. 오늘 작업량 확인했지?', { anim: 'talk', cam: 'ots:audrey:vernon' });
  await d.line('audrey', '확인했습니다. 작업을 개시합니다.', { cam: 'close:audrey' });
  await d.line('vernon', '…그래. 가 봐.', { anim: 'think' });
  await d.narr('(AD-7은 걸음을 옮기다, 창 앞에서 멈춘다.)');
  d.cam({ pos: V(-5.6, 1.5, 0.6), look: V(-4.5, 1.6, 4.4) });
  await wait(1000);
  await d.narr('(1초. 창밖의 하늘을 바라본다. 이유는 기록되지 않았다.)', { emph: true });
  await d.line('audrey', '…작업을 계속합니다.', { cam: 'xclose:audrey' });
  d.hide(); await UI.fade(true, 1600);
}

/* ================= 결산 ================= */
async function ch8Summary(d) {
  const s = d.state; d.save('ch8-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '8장 · 내일을 위한 선택',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0), locked: !s.flags.met_olivia },
    ],
    quests: [
      { label: '주요 퀘스트 · 증언 준비', value: stars(s.mg.testimony?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
      { label: '도착한 결말', value: ENDINGS[s.ending]?.title || '-' },
    ],
    flow: AUDREY_FLOW_8, path: s.path, next: '오드리 이야기 끝',
  });
  await UI.titleCard('오드리의 이야기', '끝 · 감사합니다', 3000);
  s.chapterStart = { ...s.bonds }; d.save('ch8-done');
}
export { ch8Ending as replayEnding };
