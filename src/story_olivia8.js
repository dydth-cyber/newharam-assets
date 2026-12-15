// 올리비아 8장 「내일을 위한 선택」 (마지막 장) — 수요일. 리암 8장과 같은 공청회.
//   오전 9시 시민회관 로비: 문항 10 + ★ 주요 퀘스트 「발언문 만들기」(국어 6-2 독서 · 6-2-5) + ★ 액션 「공청회 기록 사진」
//   → 10시 대강당 공청회: 어린이 시민 발언 ▶8B "어린애가 뭘 알아?" → 발언 → ▶8C 마지막 선택
//   → 결말 6갈래(선택 3 × 유대 높음/낮음, 유대 = 리암·토니의 신뢰 + 지지) → 결산 → 「올리비아의 이야기 · 끝」
import { THREE } from './engine.js';
import { buildHall } from './maps8.js';
import { buildSchool, buildLab } from './maps_r1.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import { playSpeech } from './mg_speech.js';
import { playPhoto } from './mg_photo.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OLI = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sit'];
const LIAM = ['idle', 'walk', 'talk', 'yes', 'no', 'think', 'point', 'sad', 'wave', 'sit'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'sad', 'point'];
const SEO_M = ['idle', 'talk', 'think', 'sad', 'yes', 'no'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const wait = ms => new Promise(r => setTimeout(r, ms));

export const OLIVIA8_FLOW = [
  { id: '8B', label: '공청회의 야유', options: [{ label: '사진을 띄운다' }, { label: '마음을 말한다' }, { label: '말문이 막힌다' }] },
  { id: '8C', label: '연단 위 마지막 선택', options: [{ label: '목소리 내기' }, { label: '리암 숨겨 주기' }, { label: '리암 보내 주기' }] },
];
export const OLIVIA8_SCENES = ['ch8-start', 'ch8-hearing', 'ch8-ending', 'ch8-summary', 'ch8-done'];
export const OLIVIA_ENDINGS = {
  'A-high': { title: '우리가 만든 지도', sub: '목소리 내기 · 유대 높음', text: '뉴하람 시에 「어린이 시민 의회」가 생겼다. 첫 회의 탁자 위에는 올리비아와 리암이 1장에서 그린 지속가능 지도가 펼쳐져 있다. 리암은 이제 정식 학생이다.' },
  'A-low': { title: '아무도 듣지 않은 연설', sub: '목소리 내기 · 유대 낮음', text: '공청회는 올리비아의 말을 웃음으로 넘겼다. 그래도 올리비아는 오늘 들은 말과 본 것을 일기에 적는다. 언젠가 누군가 읽을 때까지.' },
  'B-high': { title: '비밀 기지의 여름', sub: '리암 숨겨 주기 · 유대 높음', text: '토니의 공방 지하, 선풍기 한 대와 셋의 웃음소리. 행복한 여름이다. 다만 창밖에서 드론 소리가 날 때마다, 셋은 동시에 숨을 죽인다.' },
  'B-low': { title: '지키지 못한 비밀', sub: '리암 숨겨 주기 · 유대 낮음', text: '혼자서는 끝까지 숨길 수 없었다. 어느 밤 회수 드론의 불빛이 공방 창문을 비췄고, 리암은 「괜찮아」라고만 말했다.' },
  'C-high': { title: '다시 만날 약속', sub: '리암 보내 주기 · 유대 높음', text: '리암은 서 박사의 연구소로 떠났다. 그리고 몇 년 뒤 여름밤, 옥상에서 두 사람은 약속대로 백조자리를 함께 올려다본다.' },
  'C-low': { title: '처음 만난 것처럼', sub: '리암 보내 주기 · 유대 낮음', text: '리셋된 리암은 올리비아를 알아보지 못했다. 올리비아는 숨을 한 번 고르고, 처음처럼 인사한다. 「안녕. 나는 올리비아야.」' },
};
const oliviaTrust = (s, support = 0) => Math.round(((s.bonds.riam ?? 40) + (s.bonds.tony ?? 50)) / 2) + support * 2;

export async function runOlivia8(d, scene) {
  const i = Math.max(0, OLIVIA8_SCENES.indexOf(scene));
  if (i <= 0) await lobby(d);
  if (i <= 1) await hearing(d);
  if (i <= 2) await ending(d);
  if (i <= 3) await summary(d);
}

function explorer(d, QS, title, main) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective(title, `${done()} / ${QS.length}${main && !main() ? ' · ★ 주요 퀘스트' : ''}`);
  const meetAt = (who, pos) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); d.cam(`ots:olivia:${who}`); };
  return { done, objective, meetAt };
}

/* ---------- 수요일 오전 9시, 시민회관 로비 ---------- */
async function lobby(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch8-start') s.chapterStart = { ...s.bonds };
  d.save('ch8-start');
  await d.setMap(buildHall, {
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(0.2, 0, 14.6), face: Math.PI, motions: LIAM },
    tony: { name: '토니 삼촌', at: 'tony', face: Math.PI, motions: TONY },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(-3.0, 0, 15.2), face: Math.PI * 0.8, motions: SEO_M },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-2.2, 0, 7.4), face: 0, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(0, 0, 7.4), face: 0, motions: NPC },
    jiho: { model: 'npc1', name: '반 친구 지호', at: V(2.2, 0, 7.4), face: 0, motions: NPC },
    librarian: { model: 'npc4', name: '자료집을 나누어 주는 사서', at: 'librarian', face: -Math.PI / 2, motions: NPC },
    reporter: { robot: 'bitty', name: '생중계 촬영 로봇', tint: 0.85, at: 'reporter', face: Math.PI },
    shopkeeper: { model: 'npc6', name: '매점 직원', at: 'shopkeeper', face: 0, motions: NPC },
    farmer: { model: 'npc5', name: '도시 농부', at: 'farmer', face: 0.3, motions: NPC },
    envStaff: { robot: 'bitty', name: '환경 단체 안내 로봇', tint: 0.35, at: 'envBooth', face: -Math.PI / 2 },
    ngo: { robot: 'bitty', name: '국제 구호 단체 홍보 로봇', tint: 0.55, at: 'ngo', face: -Math.PI / 2 },
    jobsRobot: { robot: 'bitty', name: '미래 직업 전시 로봇', tint: 0.18, at: 'jobsRobot', y: 0.4, face: Math.PI },
    kids: { robot: 'bitty', name: '견학 안내 로봇', tint: 0.08, at: 'kids', face: Math.PI * 0.8 },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('lobby_r8', { fade: 1500 });
  if (!s.flags.o8_in) {
    await UI.fade(true, 0); await UI.titleCard('내일을 위한 선택', '올리비아 8장 · 마지막 장'); await UI.fade(false, 900);
    d.cam({ pos: V(7.5, 3.4, 6.2), look: V(-2, 1.0, 14.5) });
    await UI.caption('수요일 오전 9시. 시민회관.', 2200);
    await d.narr('(한 시간 뒤 대강당에서 「뉴하람 미래 회의」가 열린다. 오늘 정할 것: 휴머노이드 리셋, 그리고 옛 주거구역의 미래.)');
    d.faceEach('olivia', 'riam'); d.cam('two:olivia:riam');
    await d.line('riam', '…아직 나야. 어제 그 말, 몇 번이고 다시 해 보고 있어. 이상하지.', { cam: 'close:riam', anim: 'talk' });
    await d.line('olivia', '안 이상해. 나도 아침에 일어나서 네 이름부터 불러 봤어.', { anim: 'talk2', cam: 'close:olivia' });
    d.faceEach('olivia', 'tony');
    await d.line('tony', '진행자가 그러더라. 오늘은 「어린이 시민 발언」 시간도 있대. 명단에… 네 이름이 있다.', { cam: 'close:tony', anim: 'point', emph: true });
    await d.line('olivia', '내 이름? …나, 무슨 말을 해야 하지.', { cam: 'close:olivia', anim: 'think' });
    await d.line('seo', '정답은 없어. 다만, 네가 본 것을 네 말로. 9년 동안 아무도 그렇게 하지 않았으니까.', { cam: 'close:seo', anim: 'talk' });
    s.flags.o8_in = true; d.save();
  } else await UI.fade(false, 700);
  const QS = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const ready = () => QS.every(q => s.quiz[q]?.done) && (s.mg.speech?.stars || 0) >= 2 && (s.mg.photo?.stars || 0) >= 2;
  const X = explorer(d, QS, '공청회 전 로비', () => (s.mg.speech?.stars || 0) >= 2 && (s.mg.photo?.stars || 0) >= 2);
  const after = () => { X.objective(); if (ready()) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('librarian', 'librarian', '자료집을 나누어 주는 사서', 'c8q1', async () => { X.meetAt('librarian', V(-10.4, 0, 9.2)); await d.line('librarian', '공청회 자료집이에요. 같은 문제를 두고 정반대로 쓴 글이 나란히 실렸어요.', { anim: 'talk' }); await d.quiz('c8q1', '자료집을 나누어 주는 사서'); }),
    spot('ideaBoard', 'ideaBoard', '시민 아이디어 게시판', 'c8q2', async () => { d.place('olivia', V(-12.4, 0, 6.4), V(-12.4, 1.8, 5.0)); d.cam({ pos: V(-11.0, 1.7, 7.6), look: V(-12.4, 1.8, 5.0) }); await d.narr('(포스트잇이 빼곡하다. 「불 꺼지는 동네 말고, 같이 켜는 동네」.)'); await d.quiz('c8q2', '시민 아이디어 게시판'); }),
    spot('reporter', 'reporter', '생중계 촬영 로봇', 'c8q3', async () => { X.meetAt('reporter', V(-4.0, 0, 10.6)); await d.line('reporter', '생중계 촬영 로봇입니다. 발언자 명단에서 올리비아 학생의 이름을 확인했습니다. 자료 화면이 필요하십니까?', { name: '생중계 촬영 로봇' }); await d.quiz('c8q3', '생중계 촬영 로봇'); }),
    spot('shopkeeper', V(12.2, 0, 13.6), '매점 직원', 'c8q5', async () => { X.meetAt('shopkeeper', V(12.2, 0, 13.8)); await d.line('shopkeeper', '오늘 손님이 많아서 주스를 큰 통으로 받았어요. 병에 나눠 담는 것 좀 도와줄래요?', { anim: 'talk' }); await d.quiz('c8q5', '매점 직원'); }),
    spot('farmer', 'farmer', '도시 농부', 'c8q6', async () => { X.meetAt('farmer', V(7.4, 0, 12.2)); await d.line('farmer', '옛 주거구역 옥상 텃밭 하는 사람이에요. 퇴비를 자루에 나눠서 오늘 나눠 드리려고요.', { anim: 'talk' }); await d.quiz('c8q6', '도시 농부'); }),
    spot('env', 'envBooth', '환경 단체 부스', 'c8q7', async () => { X.meetAt('envStaff', V(11.2, 0, 8.6)); await d.line('envStaff', '환경 단체 안내 로봇입니다. 오늘 공청회의 바탕이 되는 낱말을 확인하십시오.', { name: '환경 단체 안내 로봇' }); await d.quiz('c8q7', '환경 단체 안내 로봇'); }),
    spot('ngo', 'ngo', '국제 구호 단체 홍보 로봇', 'c8q8', async () => { X.meetAt('ngo', V(9.9, 0, 10.8)); await d.line('ngo', '국제 구호 단체 홍보 로봇입니다. 대피소에서 뵈었지요. 그날 담요를 나르던 학생과 함께.', { name: '국제 구호 단체 홍보 로봇' }); await d.quiz('c8q8', '국제 구호 단체 홍보 로봇'); }),
    spot('jobs', 'jobsRobot', '미래 직업 전시 로봇', 'c8q9', async () => { X.meetAt('jobsRobot', V(5.2, 0, 8.4)); await d.line('jobsRobot', '미래 직업 안내 로봇입니다. 학생의 카메라를 보니, 사진에 관심이 있으시군요.', { name: '미래 직업 전시 로봇' }); await d.quiz('c8q9', '미래 직업 전시 로봇'); }),
    spot('kids', 'kids', '견학 온 학생들', 'c8q10', async () => { X.meetAt('kids', V(1.8, 0, 9.0)); await d.line('kids', '견학 안내 로봇입니다. 견학 온 초등학생들이 진로 숙제를 하는 중입니다. 도와주시겠습니까?', { name: '견학 안내 로봇' }); await d.quiz('c8q10', '견학 안내 로봇'); }),
    { id: 'hayun', at: V(0, 0, 8.6), label: '하윤 (학교 신문부) — 기사 · ★ 기록 사진', after, enabled: () => !s.quiz.c8q4?.done || (s.mg.photo?.stars || 0) < 2, run: async () => {
      X.meetAt('hayun', V(0, 0, 9.0));
      if (!s.quiz.c8q4?.done) { await d.line('hayun', '올리비아! 나 오늘 신문부로 왔어. 네 발언, 기사로 쓸 거야. 이렇게 써도 되는지 봐 줄래?', { anim: 'talk' }); await d.quiz('c8q4', '하윤 (학교 신문부)', { npc: '하윤 (학교 신문부)' }); }
      if ((s.mg.photo?.stars || 0) < 2) {
        await d.line('hayun', '그리고 부탁 하나. 공청회 전 로비의 「지금」을 찍어 줘. 끝나고 나면 아무도 기억 못 할 장면들. 너만큼 잘 찍는 애 없잖아.', { anim: 'point', emph: true });
        d.hide();
        const moments = [
          { id: 'farmer', label: '도시 농부가 새싹 화분을 나눠 준다', anim: 'wave' },
          { id: 'librarian', label: '사서가 자료집을 건넨다', anim: 'talk' },
          { id: 'kids', label: '견학 온 아이들이 안내 로봇과 손뼉을 마주친다', h: 1.0 },
          { id: 'tony', label: '삼촌이 호소문을 다시 읽는다', anim: 'think' },
          { id: 'riam', label: '리암이 반 친구들을 보며 웃는다', anim: 'yes' },
          { id: 'dogyeom', label: '도겸이 응원 현수막을 흔든다', anim: 'wave' },
          { id: 'ngo', label: '구호 단체 로봇이 대피소 사진을 보여 준다', h: 1.0 },
          { id: 'seo', label: '서 박사가 연구 노트를 덮는다', anim: 'think' },
        ];
        const r = await withMusic('photo_o8', () => playPhoto(d, { moments }));
        s.mg.photo = { stars: Math.max(s.mg.photo?.stars || 0, r.stars), got: Math.max(s.mg.photo?.got || 0, r.got) }; d.save();
        playMusic('lobby_r8', { fade: 800 });
        d.place('olivia', V(0, 0, 9.0), 'hayun'); d.face('hayun', 'olivia', true); d.cam('ots:olivia:hayun');
        await d.line('hayun', `${r.got}장이나! 이 사진들, 공청회 화면에 띄워 달라고 해 볼게.`, { anim: 'yes' });
        d.bond('riam', 2);
      }
    } },
    { id: 'speech', at: V(-1.2, 0, 13.6), label: '★ 삼촌과 발언문 만들기', main: true, radius: 1.8, after, enabled: () => (s.mg.speech?.stars || 0) < 2, run: async () => {
      X.meetAt('tony', V(-1.2, 0, 13.4));
      await d.line('tony', '자료집 두 글 읽어 봤냐. 넥서스 쪽이랑 우리 동네 쪽. 둘 다 읽어야 네 말이 단단해진다.', { anim: 'talk' });
      d.hide();
      const r = await withMusic('speech_o8', () => playSpeech());
      s.mg.speech = { stars: Math.max(s.mg.speech?.stars || 0, r.stars), mistakes: r.mistakes }; s.answers ??= {}; s.answers.o8_end = r.ending; d.save();
      playMusic('lobby_r8', { fade: 800 });
      d.place('olivia', V(-1.2, 0, 13.4), 'tony'); d.face('tony', 'olivia', true); d.cam('ots:olivia:tony');
      await d.line('tony', `"${r.ending}" …좋다. 그 말 그대로 해.`, { anim: 'yes', emph: true });
      d.bond('tony', 3);
    } },
  ];
  X.objective();
  if (!ready()) await d.explore('공청회 전 로비', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  UI.sfx('gate');
  d.place('olivia', 'door', V(0, 1, -6)); d.cam({ pos: V(1.6, 1.8, 8.4), look: V(0, 1.6, 2.0) });
  await UI.say('안내 방송', '잠시 후 10시, 대강당에서 **시민 공청회 「뉴하람 미래 회의」**를 시작합니다.', { emph: true });
  d.hide(); await UI.fade(true, 800);
  d.save('ch8-hearing');
}

/* ---------- 10시 대강당 공청회 ▶8B ▶8C ---------- */
async function hearing(d) {
  const s = d.state; d.save('ch8-hearing');
  const map = await d.setMap(buildHall, {
    olivia: { name: '올리비아', at: V(-1.2, 0, -15.9), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(0.4, 0, -15.9), face: Math.PI, motions: LIAM },
    tony: { name: '토니 삼촌', at: V(-2.6, 0, -15.8), face: Math.PI, motions: TONY },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(1.8, 0, -15.8), face: Math.PI, motions: SEO_M },
    hayun: { model: 'npc3', name: '하윤', at: V(-9.0, 0, -9.0), face: Math.PI, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-7.8, 0, -9.0), face: Math.PI, motions: NPC },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(-5.2, 0, -18.4), y: 0.8, face: 0, motions: ['idle', 'talk', 'think', 'point', 'no'] },
    chair: { model: 'npc6', name: '공청회 진행자', at: V(5.6, 0, -18.6), y: 0.8, face: -0.3, motions: NPC },
    heckler: { model: 'npc1', name: '객석의 시민', at: 'heckler', face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  const screen = (lines, o) => map.drawScreen?.(lines, o);
  playMusic('hearing', { fade: 1200 });
  await UI.fade(false, 1000);
  d.cam({ pos: V(0, 4.2, 3.2), look: V(0, 2.4, -19) });
  await UI.caption('오전 10시. 대강당. 「뉴하람 미래 회의」', 2400);
  await d.line('chair', '시민 공청회를 시작하겠습니다. 오늘 정할 것은 **휴머노이드 리셋**, 그리고 **옛 주거구역의 미래**입니다.', { emph: true, cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) } });
  screen([{ t: '넥서스 발표', s: 90 }, { t: '"안전한 도시를 위한 선택"', s: 52, c: '#b3e5fc', b: false }]);
  await d.line('victor', '감정을 흉내 내는 기계는 예측할 수 없습니다. 리셋은 여러분을 **지키기 위한** 일입니다.', { emph: true, cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 1.9, -18.4) } });
  await d.line('chair', '다음은 「어린이 시민 발언」입니다. 하람중학교 2학년 3반, 올리비아 학생.', { anim: 'point', cam: { pos: V(4.0, 1.8, -15.2), look: V(5.6, 1.9, -18.6) } });
  d.place('olivia', 'podium', V(0, 1.4, -6)); O.root.position.y = 0.8; d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
  screen([{ t: '어린이 시민 발언 · 올리비아', s: 70 }, { t: '하람중학교 2학년 3반', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
  await wait(400);
  await d.line('olivia', '안녕하세요. 저는 9년 전 하람 타워 화재 때 살아남은 아이, 올리비아입니다.', { cam: 'close:olivia', emph: true });
  // ▶8B 야유
  d.cam({ pos: V(-7.2, 1.7, -10.0), look: V(-9.0, 1.5, -7.4) });
  UI.sfx('warn');
  await d.line('heckler', '어린애가 뭘 안다고! **로봇한테 속은 거야.** 그 로봇이 친구인 척하는 것도 다 프로그램이라고!', { emph: true, anim: 'point' });
  await d.narr('(객석이 술렁인다. 몇 사람이 웃었다.)');
  d.cam('xclose:olivia');
  const got = s.mg.photo?.got || 0;
  playMusic('choice_r5', { fade: 600 });
  const c = await d.choice('8B', '올리비아는…', [
    { label: `그동안 찍은 사진을 화면에 띄운다 (로비 기록 ${got}장 + 지난 몇 주)`, flag: 'o8_photos' },
    { label: '마음을 말한다 — "속은 거라면, 저는 기꺼이 속을래요"', flag: 'o8_heart' },
    { label: '말문이 막힌다', flag: 'o8_silent' },
  ]);
  playMusic('hearing', { fade: 800 });
  let support = 0;
  if (c.index === 0) {
    screen([{ t: '월요일 밤 · 돔 체육관 대피소', s: 60 }, { t: '담요를 나르는 리암', s: 50, c: '#ffe082', b: false }], { bg: '#1a1f2c', accent: '#ffd54f' });
    await d.line('olivia', '이건 월요일 밤 대피소입니다. 이건 불이 꺼진 저장소의 점검서 — 「교체 보류, 비용」. 그리고 이건 오늘 아침 이 로비입니다.', { cam: 'close:olivia', emph: true });
    support = got >= 6 ? 2 : 1;
    await d.narr(got >= 6 ? '(화면이 넘어갈 때마다 객석이 조용해졌다. 맨 뒤에서 하윤이 엄지를 들었다.)' : '(사진은 몇 장뿐이었지만, 몇 사람이 고개를 끄덕였다.)', { cam: { pos: V(-6.6, 1.6, -6.4), look: V(-8.4, 1.4, -9.0) } });
  } else if (c.index === 1) {
    await d.line('olivia', '맞아요. 저는 리암의 마음을 꺼내 보여 드릴 수 없어요. 그런데 리암은 물에 잠긴 골목에서, 불난 저장소에서 사람을 구했어요.', { cam: 'close:olivia', emph: true });
    await d.line('olivia', '그게 프로그램이라면, **저는 기꺼이 그 프로그램에 속을래요.**', { cam: 'close:olivia', emph: true });
    await d.line('riam', '…저도 말해도 될까요. 친구인 척이 아니라, 친구가 되고 싶었어요. 처음부터.', { cam: 'close:riam' });
    support = 1; d.bond('riam', 4);
  } else {
    await d.narr('(입을 열었지만 아무 말도 나오지 않았다. 손이 떨렸다. 그때—)', { emph: true });
    await d.line('tony', '9년 동안 로봇을 미워한 게 접니다. 그 아이의 삼촌이요. 그런 제가 말합니다. **그날 제 조카를 살린 건 로봇이었습니다.**', { cam: 'close:tony', emph: true, anim: 'argue' });
    support = (s.bonds.tony ?? 0) >= 60 ? 2 : 1; d.bond('tony', 3);
  }
  if (s.flags.o7_share) {
    await d.line('seo', '증거 하나 더 있습니다. 9년 전 그날 밤의 음성 기록입니다. 올리비아 학생이 허락해 주었습니다.', { cam: 'close:seo', anim: 'talk' });
    await d.narr('(대강당 스피커에서— 「도담아. 올리비아 먼저 데려가 줘. 약속해.」)', { emph: true, cam: { pos: V(0, 4.2, 3.2), look: V(0, 2.4, -19) } });
    support += 1;
  }
  // 발언 마무리 (퀘스트에서 고른 마지막 문장)
  const endLine = s.answers?.o8_end || '어린이도 이 도시의 시민입니다. 우리 목소리도 들어 주세요.';
  d.cam({ pos: V(0, 1.9, -12.2), look: V(0, 2.2, -17.6) });
  await d.line('olivia', `리셋을 멈추고, 사람과 로봇과 주민이 함께 규칙을 만들어 주세요. 옛 주거구역 옥상에는 우리가 함께 관리하는 태양광을. **${endLine}**`, { cam: 'close:olivia', emph: true });
  await d.line('victor', '…학생의 말은 잘 들었습니다. 그럼 학생은, 그 로봇을 어떻게 하고 싶습니까?', { anim: 'think', cam: { pos: V(-4.4, 0.9, -15.2), look: V(-5.2, 1.9, -18.4) } });
  await d.line('riam', '(객석에서, 아주 작게) 올리비아. 네가 고르는 거면… 나는 괜찮아.', { cam: 'close:riam' });
  playMusic('choice_r5', { fade: 800 });
  d.cam('close:olivia');
  const f = await d.choice('8C', '연단 위의 올리비아는…', [
    { label: '목소리를 낸다 — "어린이 시민 의회를 만들고, 리암을 정식 학생으로 받아 주세요."', flag: 'o8_voice' },
    { label: '리암을 숨겨 준다 — 발언을 짧게 끝내고, 오늘 밤 리암을 공방에 숨긴다', flag: 'o8_hide' },
    { label: '리암을 보내 준다 — "리암이 스스로 갈 길을 고르게 해 주세요. 저는… 보내 줄게요."', flag: 'o8_letgo' },
  ]);
  if (f.index === 0) await d.line('olivia', '어린이도 이 도시의 시민입니다. 어린이 시민 의회를 만들어 주세요. 그리고 리암을, 우리 반 정식 학생으로 받아 주세요.', { cam: 'close:olivia', emph: true });
  else if (f.index === 1) { await d.line('olivia', '…이상입니다.', { cam: 'close:olivia' }); await d.narr('(연단을 내려오며 올리비아는 리암의 손에 쪽지를 쥐여 주었다. 「오늘 밤, 공방 지하. 아무한테도 말하지 마.」)', { emph: true, cam: 'close:riam' }); }
  else await d.line('olivia', '리암이 자기 길을 스스로 고르게 해 주세요. 연구소든, 어디든. 저는… 보내 줄게요. 친구니까.', { cam: 'close:olivia', emph: true });
  const high = oliviaTrust(s, support) >= 55;
  s.ending = ['A', 'B', 'C'][f.index] + (high ? '-high' : '-low');
  s.flags.o8_support = support; d.save();
  d.hide(); await UI.fade(true, 900);
  d.save('ch8-ending');
}

/* ---------- 결말 6갈래 ---------- */
async function ending(d) {
  const s = d.state; const key = s.ending || 'A-high';
  const run = { 'A-high': endAHigh, 'A-low': endALow, 'B-high': endBHigh, 'B-low': endBLow, 'C-high': endCHigh, 'C-low': endCLow }[key];
  playMusic(key === 'C-high' || key === 'B-high' ? 'promise_o8' : key.endsWith('high') ? 'endhigh_r8' : 'endlow_r8', { fade: 1500 });
  await run(d);
  s.endingsSeen ??= []; if (!s.endingsSeen.includes(key)) s.endingsSeen.push(key);
  await UI.fade(false, 300);
  await UI.endingCard({ key, ...OLIVIA_ENDINGS[key], seen: s.endingsSeen, all: OLIVIA_ENDINGS, who: '올리비아', hint: '결말은 공청회의 마지막 선택과, 리암·토니 삼촌이 올리비아를 얼마나 믿는지(그리고 공청회에서 받은 지지)에 따라 달라져요. 순위는 없어요.' });
  d.save('ch8-summary');
}
const classCast = extra => ({ olivia: { name: '올리비아', at: 'oliviaSeat', face: -Math.PI / 2, motions: OLI }, ...extra });
async function endAHigh(d) {
  await d.setMap(() => buildSchool({ mode: 'day' }), classCast({
    riam: { name: '리암', at: 'liamSeat', face: -Math.PI / 2, motions: LIAM },
    hayun: { model: 'npc3', name: '하윤', at: V(-12.6, 0, -7.8), face: Math.PI / 2, motions: NPC },
    teacher: { model: 'npc4', name: '어린이 시민 의회 의장', at: V(-6.0, 0, -6.4), face: -Math.PI / 2, motions: NPC },
  }));
  d.place('olivia', V(-12.8, 0, -6.0), V(-6, 1, -6.4)); d.place('riam', V(-12.8, 0, -4.8), V(-6, 1, -6.4));
  d.cam({ pos: V(-7.0, 1.6, -5.6), look: V(-12.6, 1.2, -5.6) });
  await UI.fade(false, 1200);
  await UI.caption('한 달 뒤. 「뉴하람 어린이 시민 의회」 첫 회의.', 2600);
  await d.line('teacher', '첫 안건 발표자, 올리비아 의원과 리암 의원.', { anim: 'talk' });
  await d.line('olivia', '이건 9월에 리암이랑 처음 짝이 돼서 그린 「지속가능 지도」예요. 오늘은 여기에 새로 칠할 곳이 있어요.', { anim: 'point', cam: 'close:olivia', emph: true });
  await d.line('riam', '옛 주거구역 옥상 태양광 열두 곳. 주민과 로봇이 같이 관리합니다. …저도 이제 정식 학생이라서, 숙제로 해 왔어요.', { cam: 'close:riam', anim: 'yes' });
  await d.line('hayun', '(기록하며) 「우리가 만든 지도」. 신문 1면 제목, 이걸로 할게.', { cam: 'close:hayun', anim: 'talk' });
  d.hide(); await UI.fade(true, 1200);
}
async function endALow(d) {
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), { olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLI } });
  d.place('olivia', 'oliviaSeat', 'table'); d.cast.olivia.play('sit');
  d.cam({ pos: V(1.4, 1.5, 2.8), look: V(0.2, 0.8, 1.2) });
  await UI.fade(false, 1200);
  await UI.caption('그날 밤. 수리점 식탁.', 2200);
  await d.narr('(공청회는 올리비아의 말을 웃음으로 넘겼다. 「어린애다운 이야기였습니다.」 리셋은 「다시 검토」로 미뤄졌을 뿐이다.)');
  await d.narr('(올리비아는 일기장을 폈다. 「12월 16일. 오늘 아무도 듣지 않았다. 그래도 적는다. 내가 본 것, 들은 것, 리암이 한 말.」)', { emph: true, cam: { pos: V(0.6, 1.3, 1.9), look: V(0.2, 0.78, 1.1) } });
  await d.line('olivia', '언젠가 누가 읽겠지. 엄마 일기를 내가 읽은 것처럼.', { cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 1200);
}
async function endBHigh(d) {
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: 'riamSeat', face: -Math.PI / 2, motions: LIAM },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: Math.PI / 2, motions: TONY },
  });
  for (const k of ['olivia', 'riam', 'tony']) { d.place(k, `${k}Seat`, 'table'); d.cast[k].play('sit'); }
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await UI.fade(false, 1200);
  await UI.caption('반년 뒤, 여름. 토니의 공방 지하.', 2400);
  await d.line('tony', '선풍기 고쳤다. 이번엔 진짜 돌아간다.', { cam: 'close:tony' });
  await d.line('riam', '바람 세기 3단. 올리비아 머리가 날아가는 각도로 측정하면… 42도.', { cam: 'close:riam' });
  await d.line('olivia', '그런 걸 측정하지 마! …아, 웃겨.', { cam: 'close:olivia', emph: true });
  UI.sfx('warn');
  await d.narr('(창밖에서 드론 소리가 났다. 셋은 동시에 숨을 죽였다. 소리가 멀어지고, 다시 웃음이 돌아왔다. 행복한 여름이었다. 다만 끝이 언제일지 아무도 몰랐다.)', { emph: true, cam: { pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) } });
  d.hide(); await UI.fade(true, 1200);
}
async function endBLow(d) {
  await d.setMap(() => buildWorkshop({ mode: 'blackout' }), {
    olivia: { name: '올리비아', at: V(0.6, 0, 2.0), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-0.6, 0, 1.2), face: 0.6, motions: LIAM },
  });
  d.faceEach('olivia', 'riam'); d.cam('two:olivia:riam');
  await UI.fade(false, 1200);
  await UI.caption('열흘 뒤 밤. 공방.', 2200);
  await d.narr('(삼촌에게도 말하지 않았다. 혼자서 숨기는 일은 생각보다 훨씬 어려웠다. 그리고 오늘 밤— 창문 가득 하얀 탐조등.)', { emph: true });
  UI.sfx('glitch'); await UI.glitch(250);
  await UI.caption('[넥서스 회수 드론] L-14 위치 확인', 2200, { emph: true });
  await d.line('riam', '괜찮아, 올리비아. 숨겨 줘서 고마웠어. 열흘 동안, 진짜 친구 집에 있었어.', { cam: 'close:riam', emph: true });
  await d.line('olivia', '…미안해. 혼자 지키려고 해서.', { cam: 'close:olivia', anim: 'sad' });
  d.hide(); await UI.fade(true, 1200);
}
async function endCHigh(d) {
  await d.setMap(() => buildRooftop({ dark: true }), {
    olivia: { name: '올리비아', at: V(-1.6, 0, -3.4), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-0.4, 0, -4.2), face: 0, motions: LIAM },
  });
  d.faceEach('olivia', 'riam'); d.cam({ pos: V(1.4, 1.2, -1.4), look: V(-1.4, 2.8, -6) });
  await UI.fade(false, 1200);
  await UI.caption('3년 뒤 여름밤. 수리점 옥상.', 2600);
  await d.narr('(리암은 서 박사의 연구소로 떠났다. 편지는 매달 왔다. 그리고 오늘, 리암이 옥상 문을 열고 들어왔다.)');
  await d.line('riam', '늦었지. 약속했잖아. 여름 하늘, 같이 보자고.', { cam: 'close:riam', emph: true });
  await d.line('olivia', '저기. 날개를 펼친 거. 백조자리야. 엄마가 보여 주고 싶어 했던 거.', { anim: 'point', cam: 'close:olivia', emph: true });
  await d.line('riam', '…예쁘다. 이 장면, 기억 저장.', { cam: 'close:riam' });
  d.hide(); await UI.fade(true, 1200);
}
async function endCLow(d) {
  await d.setMap(() => buildSchool({ mode: 'day' }), classCast({ riam: { name: '리암', at: 'liamSeat', face: -Math.PI / 2, motions: LIAM } }));
  d.place('riam', V(-12.6, 0, -6.4), V(-6, 1, -6.4)); d.place('olivia', V(-10.8, 0, -5.4), 'riam'); d.faceEach('olivia', 'riam');
  d.cam('two:olivia:riam');
  await UI.fade(false, 1200);
  await UI.caption('두 달 뒤. 새 학기 첫날.', 2400);
  await d.narr('(리셋은 결국 집행되었다. 연구소로 떠나기 전, 리암의 기억은 지워졌다. 그리고 오늘, 「교환 학생 L-14」가 교실 문을 열었다.)');
  await d.line('riam', '처음 뵙겠습니다. 교육용 휴머노이드 L-14입니다.', { cam: 'close:riam' });
  await d.narr('(올리비아는 숨을 한 번 골랐다.)', { cam: 'close:olivia' });
  await d.line('olivia', '안녕. 나는 올리비아야. …사진 찍는 거 좋아해. 너는?', { cam: 'close:olivia', emph: true, anim: 'wave' });
  await d.line('riam', '…모르겠습니다. 그런데 그 질문, 어쩐지 대답하고 싶습니다.', { cam: 'close:riam' });
  d.hide(); await UI.fade(true, 1200);
}

/* ---------- 8장 결산 · 올리비아 이야기 끝 ---------- */
async function summary(d) {
  const s = d.state; d.save('ch8-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c8q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 8장 · 내일을 위한 선택',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 발언문 만들기', value: stars(s.mg.speech?.stars) },
      { label: '액션 · 공청회 기록 사진', value: stars(s.mg.photo?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '도착한 결말', value: OLIVIA_ENDINGS[s.ending]?.title || '-' },
    ],
    flow: OLIVIA8_FLOW, path: s.path, next: '올리비아 이야기 끝',
  });
  await UI.titleCard('올리비아의 이야기', '끝 · 감사합니다', 3000);
  s.chapterStart = { ...s.bonds }; d.save('ch8-done');
}
export { ending as replayEnding };
