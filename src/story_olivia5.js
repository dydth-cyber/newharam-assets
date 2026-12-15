// 올리비아 5장 「리셋 선언」 — 일요일~월요일. 토니·리암·오드리 5장과 같은 이틀.
//   일요일 새벽 수리점: 삼촌이 밤새 고친 엄마의 녹음기와 쪽지 → 8시 20분 시청 앞 광장: 리암과 광장 사람들(문항 10) + 삼촌의 호소문
//   → 9시 넥서스 「리셋 계획」 발표, 「L-14 회수 대상 확정」 → ★ 액션 「종이비행기 작전」 → 서 박사: "회수는 내일 오후 6시"
//   → 저녁 옛 주거구역: 약국·골목 가게(문항 2), 전력 축소 1단계 → 밤 9시 폭풍, 수리점 정전: ▶5A 엄마의 녹음 듣기 / 삼촌을 기다리기
//   → 월요일 점심: ★ 주요 퀘스트 「반론 카드 준비」 → 5교시 학급 토론(문항 2) ▶5B 주장 다지기를 맡는다 / 리암에게 쪽지 / 아무 말 않는다
//   → 오후 5시 50분, 리암의 메시지 → 결산
import { THREE } from './engine.js';
import { buildWorkshop } from './maps4.js';
import { buildOldTown } from './maps.js';
import { buildPlaza } from './maps5.js';
import { buildSchool } from './maps_r1.js';
import { playPlane } from './mg_plane.js';
import { playDebate } from './mg_debate.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit', 'pickup'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sit', 'run'];
const LIAM = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'think', 'wave', 'sit', 'point', 'sad', 'pickup'];
const AUD = ['idle', 'walk', 'talk', 'think', 'sad', 'yes', 'no'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'sad', 'point'];
const SEO = '서지안 박사 (리암의 이어폰)';
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const OLIVIA5_FLOW = [
  { id: '5A', label: '🗺 엄마의 녹음기', options: [{ label: '들려 달라고 한다' }, { label: '삼촌이 말할 때까지 기다린다' }] },
  { id: '5B', label: '🗺 학급 토론에서', options: [{ label: '주장 다지기를 맡는다' }, { label: '리암에게 쪽지' }, { label: '아무 말 하지 않는다' }] },
];
export const OLIVIA5_SCENES = ['ch5-start', 'ch5-plaza', 'ch5-announce', 'ch5-evening', 'ch5-night', 'ch5-class', 'ch5-summary', 'ch5-done'];

export async function runOlivia5(d, scene) {
  const i = Math.max(0, OLIVIA5_SCENES.indexOf(scene));
  if (i <= 0) await dawn(d);
  if (i <= 1) await plaza(d);
  if (i <= 2) await announce(d);
  if (i <= 3) await evening(d);
  if (i <= 4) await night(d);
  if (i <= 5) await classroom(d);
  if (i <= 6) await summary(d);
}

function follow(d, who = 'riam', dist = 1.6) {
  const E = d.E, F = d.cast[who];
  const hook = dt => {
    if (!E.player || !F?.root.visible || F.frozen) return;
    if (E.mode !== 'follow') { if (F._fw) { F._fw = false; F.play('idle'); } return; }
    const p = E.player.root.position, q = F.root.position; const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
    if (L > dist) { const sp = Math.min(L - dist, dt * (L > 4 ? 4.4 : 2.5)); q.x += dx / L * sp; q.z += dz / L * sp; F.faceTowards(p); F.play(L > 4 ? 'run' : 'walk'); F._fw = true; }
    else if (F._fw) { F._fw = false; F.play('idle'); }
  };
  E.hooks.add(hook); return () => E.hooks.delete(hook);
}
// 작업대 위 녹음기 (토니 5장과 같은 자리)
function recorder(map) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.6 })); g.add(b);
  const sp = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshStandardMaterial({ color: 0x222222 })); sp.rotation.x = -Math.PI / 2; sp.position.set(-0.05, 0.026, 0); g.add(sp);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0x76ff03 })); led.position.set(0.07, 0.03, 0.04); g.add(led);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.09), new THREE.MeshStandardMaterial({ color: 0xfff59d, side: THREE.DoubleSide })); note.rotation.x = -Math.PI / 2; note.position.set(0.17, 0.002, 0.02); note.rotation.z = 0.3; g.add(note);
  g.position.set(-2.3, 0.95, -3.05); map.group.add(g); map.points.rec5 = g.position.clone(); return g;
}

/* ---------- 일요일 새벽: 고쳐진 녹음기 ---------- */
async function dawn(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch5-start') s.chapterStart = { ...s.bonds };
  for (const k of ['5A', '5B']) delete s.path[k];
  for (const f of ['o5_heard', 'o5_wait', 'o5_speak', 'o5_note', 'o5_silent', 'o5_tony_desk', 'o5_ad7']) delete s.flags[f];
  d.save('ch5-start');
  await UI.fade(true, 0); await UI.titleCard('리셋 선언', '올리비아 5장');
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    olivia: { name: '올리비아', at: V(-1.4, 0, -1.4), face: Math.PI, motions: OLI },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  recorder(E.map);
  d.place('olivia', V(-2.1, 0, -2.3), E.map.points.rec5);
  playMusic('morning_o2', { fade: 1500 });
  d.cam({ pos: V(-1.2, 1.5, -1.7), look: E.map.points.rec5 });
  await UI.fade(false, 1100);
  await UI.caption('일요일 아침 6시 반. 수리점 작업대에 불이 켜져 있다.', 2400);
  await d.narr('(작업대 위에 엄마의 녹음기. 하얀 가루가 말끔히 닦여 있고, 작은 초록 불이 들어와 있다. 그 옆에 노란 쪽지.)', { emph: true, cam: { pos: V(-1.9, 1.45, -2.45), look: E.map.points.rec5 } });
  await d.narr('(쪽지: 「고쳤다. 그런데 안에 든 말을 너한테 어떻게 들려줘야 할지, 삼촌이 아직 모르겠다. 조금만 기다려 줘. 7시 주민 회관, 9시 광장. — 삼촌」)');
  await d.line('olivia', '…밤새 고쳤구나. 엄마 목소리가 들어 있는 거지?', { anim: 'think', cam: 'close:olivia' });
  await d.line('olivia', '안 누를 거야. 삼촌이 기다려 달랬으니까. …대신 오늘은 내가 삼촌 편 들어 줄게.', { anim: 'talk2', cam: 'close:olivia', emph: true });
  await d.narr('(휴대폰에 리암의 메시지: 「8시 20분, 시청 앞 광장. 오늘 무슨 말을 하는지 직접 들을 거야.」)');
  d.hide(); await UI.fade(true, 700);
  d.save('ch5-plaza');
}

/* ---------- 8시 20분 광장: 문항 10 + 삼촌의 호소문 ---------- */
function plazaCast() {
  return {
    olivia: { name: '올리비아', at: V(1.4, 0, 14.6), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(0.4, 0, 13.4), face: Math.PI, motions: LIAM },
    tony: { name: '토니 삼촌', at: V(3.4, 0, -8.6), face: 0.3, motions: TONY },
    audrey: { name: 'AD-7', at: V(-1.6, 0, 6.0), face: Math.PI, motions: AUD },
    hayun: { model: 'npc3', name: '하윤', at: 'club', face: 0, motions: NPC },
    picketMaker: { model: 'npc6', name: '시위 피켓을 만드는 주민', at: 'picketMaker', face: 0, motions: NPC },
    printer: { robot: 'bitty', name: '현수막 인쇄 로봇', tint: 0.75, at: 'printer', face: Math.PI / 2 },
    snack: { model: 'npc4', name: '시위 간식을 나누는 이웃', at: 'snack', face: 0, motions: NPC },
    election: { robot: 'bitty', name: '구청장 선거 홍보관 로봇', tint: 0.12, at: 'election', face: Math.PI / 2 },
    voter: { model: 'npc1', name: '선거 공보를 보는 주민', at: 'voter', face: 0.6, motions: NPC },
    civic: { robot: 'bitty', name: '시민 상담 로봇', tint: 0.62, at: 'civic', face: -Math.PI / 2 },
    rep: { model: 'npc5', name: '이주에 반대하는 주민 대표', at: 'rep', face: 0, motions: NPC },
    merchant: { model: 'npc2', name: '재래시장 상인', at: 'merchant', face: Math.PI, motions: NPC },
    labor: { robot: 'bitty', name: '소비자 상담 로봇', tint: 0.4, at: 'labor', face: -Math.PI / 2 },
  };
}
async function plaza(d) {
  const s = d.state; d.save('ch5-plaza');
  await UI.fade(true, 0);
  await d.setMap(() => buildPlaza({ liam: true }), plazaCast());
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('plaza_r5', { fade: 1200 });
  d.show('audrey', false);
  if (!s.flags.o5_arrived) {
    d.cam({ pos: V(9, 3.4, 13), look: V(-2, 4.2, -14) });
    await UI.fade(false, 900);
    await UI.caption('일요일 아침 8시 20분. 시청 앞 광장.', 2200);
    await d.narr('(넥서스 본사 전광판 아래, 손으로 쓴 피켓과 천막들. 오전 9시에 넥서스 대표가 「시민 안전을 위한 발표」를 한다.)');
    d.place('olivia', V(1.4, 0, 14.6), 'riam'); d.faceEach('olivia', 'riam');
    await d.line('olivia', '왔네. …너 여기 와도 괜찮아? 넥서스 본사가 바로 저기잖아.', { anim: 'talk', cam: 'ots:riam:olivia' });
    await d.line('riam', '숨으면 3주 동안 아무것도 못 해. 오늘 무슨 말을 하는지 직접 들을 거야.', { cam: 'ots:olivia:riam', anim: 'talk' });
    await d.line('olivia', '…그래. 대신 내 옆에 있어. 9시까지 광장 사람들 이야기 들어 보자. 삼촌도 곧 온댔어.', { anim: 'talk2', cam: 'close:olivia' });
    s.flags.o5_arrived = true; d.save();
  } else await UI.fade(false, 700);
  const QS = ['c5q3', 'c5q4', 'c5q5', 'c5q6', 'c5q7', 'c5q8', 'c5q9', 'c5q10', 'c5q11', 'c5q12'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('광장 사람들 만나기', `${done()} / ${QS.length}${s.flags.o5_tony_desk ? '' : ' · ★ 삼촌의 호소문 책상'}`);
  const stop = follow(d);
  const meet = who => { const p = d.cast[who].root.position, f = d.cast[who].root.rotation.y; d.place('olivia', V(p.x + Math.sin(f) * 1.4, 0, p.z + Math.cos(f) * 1.4), who); d.face(who, 'olivia', true); d.cam(`ots:olivia:${who}`); };
  const after = () => { objective(); if (done() >= QS.length && s.flags.o5_tony_desk) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('hayun', 'club', '토론 부스의 하윤', 'c5q3', async () => { meet('hayun'); await d.line('hayun', '올리비아! 나 글쓰기 대회에 「도시의 전기」로 낼 건데, 다 쓰고 나서 뭘 고쳐야 할지 모르겠어.', { anim: 'think' }); await d.quiz('c5q3', '하윤', { npc: '글쓰기 대회 준비하는 하윤' }); await d.line('hayun', '고마워. …내일 학급 토론 주제 봤어? 나 반대 편 걸렸어. 좀 무서워.', { anim: 'sad' }); }),
    spot('picketMaker', 'picketMaker', '시위 피켓을 만드는 주민', 'c5q4', async () => { meet('picketMaker'); await d.line('picketMaker', '피켓 뒤에 붙일 주장 글을 쓰려는데, 첫 줄부터 막히네요. 뭐부터 정해야 하죠?', { anim: 'think' }); await d.quiz('c5q4', '시위 피켓을 만드는 주민'); }),
    spot('printer', 'printer', '현수막 인쇄 로봇', 'c5q5', async () => { meet('printer'); await d.line('printer', '삐빅. 현수막 즉석 인쇄. 가로와 세로의 비를 맞춰야 글자가 찌그러지지 않습니다.', { name: '현수막 인쇄 로봇' }); await d.quiz('c5q5', '현수막 인쇄 로봇'); }),
    spot('snack', 'snack', '간식을 나누는 이웃', 'c5q6', async () => { meet('snack'); await d.line('snack', '주먹밥 좀 먹고 해요. 두 모둠에 사람 수에 맞게 나눠 주려는데 계산이 헷갈리네.', { anim: 'talk' }); await d.quiz('c5q6', '시위 간식을 나누는 이웃'); await d.line('olivia', '(작게) 리암, 너 것도 받아 왔어. …먹는 척은 잘하잖아.', { anim: 'talk2', cam: 'close:olivia' }); }),
    spot('election', 'election', '구청장 선거 홍보관 로봇', 'c5q7', async () => { meet('election'); await d.line('election', '다음 달 구청장 선거 안내입니다. 선거의 원칙을 확인하십시오.', { name: '구청장 선거 홍보관 로봇' }); await d.quiz('c5q7', '구청장 선거 홍보관 로봇'); await d.line('riam', '(작게) 한 사람이 한 표. …로봇에게는 표가 없어.', { cam: 'close:riam' }); }),
    spot('voter', 'voter', '선거 공보를 보는 주민', 'c5q8', async () => { meet('voter'); await d.line('voter', '후보들 공약집이에요. 다들 좋은 말만 써 놔서 누굴 믿어야 할지…', { anim: 'think' }); await d.quiz('c5q8', '선거 공보를 보는 주민'); }),
    spot('civic', 'civic', '시민 상담 로봇', 'c5q9', async () => { meet('civic'); await d.line('civic', '시민 상담소입니다. 오늘 문의 1위: "전력 정책은 누가 정하고 누가 실행하나요?"', { name: '시민 상담 로봇' }); await d.quiz('c5q9', '시민 상담 로봇'); }),
    spot('rep', 'rep', '이주에 반대하는 주민 대표', 'c5q10', async () => { meet('rep'); await d.line('rep', '토니 씨 조카구나. 우리 대표단은 오늘 끝까지 버틸 거예요. 절차대로 따질 곳부터 따져야죠.', { anim: 'talk' }); await d.quiz('c5q10', '이주에 반대하는 주민 대표'); }),
    spot('merchant', 'merchant', '재래시장 상인', 'c5q11', async () => { meet('merchant'); await d.line('merchant', '옛 동네 불이 꺼지면 우리 손님도 다 떠나요. 그래도 손님들 장 보는 눈은 매섭다니까.', { anim: 'talk' }); await d.quiz('c5q11', '재래시장 상인'); }),
    spot('labor', 'labor', '소비자 상담 로봇', 'c5q12', async () => { meet('labor'); await d.line('labor', '삐빅. 오늘은 노동 상담과 소비자 상담을 함께 받습니다. 문의 1위: 정전 때문에 망가진 물건.', { name: '소비자 상담 로봇' }); await d.quiz('c5q12', '소비자 상담 로봇'); }),
    { id: 'tony', at: 'appeal', label: '삼촌의 호소문 책상', main: true, radius: 1.8, after, enabled: () => !s.flags.o5_tony_desk, run: async () => {
      d.show('tony', true); d.place('tony', V(4.2, 0, -6.6), d.E.map.points.appealLook); d.place('olivia', V(5.8, 0, -6.4), 'tony'); d.place('riam', V(4.8, 0, -5.6), 'tony'); d.faceEach('olivia', 'tony');
      await d.line('tony', '왔냐. 리암 너도. …호소문인데, 쓰다 보니 화난 말만 잔뜩이다.', { cam: 'ots:olivia:tony', anim: 'argue' });
      await d.line('riam', '그럼 순서대로 다시 해 봐요. 「지난달 정전 열두 번」은 꼭 가운데에 넣고요. 확인할 수 있는 근거니까요.', { cam: 'close:riam', anim: 'talk', emph: true });
      await d.line('olivia', '리암이 고치면 삼촌 글이 사람 글처럼 돼. …어, 그러니까 좋은 뜻으로.', { cam: 'close:olivia', anim: 'talk2' });
      await d.line('tony', '…녹음기. 봤냐.', { cam: 'close:tony', anim: 'think' });
      await d.line('olivia', '응. 안 눌렀어. 삼촌이 들려줄 때까지 기다릴게.', { cam: 'close:olivia', anim: 'yes' });
      await d.line('tony', '…그래. 오늘 밤엔 꼭.', { cam: 'close:tony', anim: 'yes' });
      s.flags.o5_tony_desk = true; d.bond('tony', 3); d.save();
    } },
    { id: 'ad7', at: V(-1.6, 0, 6.0), label: 'AD-7', radius: 1.6, enabled: () => s.path['4A'] === 0 && !s.flags.o5_ad7, after, run: async () => {
      d.show('audrey', true); d.place('olivia', V(-0.4, 0, 6.6), 'audrey'); d.faceEach('olivia', 'audrey');
      await d.line('audrey', '올리비아. 사람들이 무엇을 두려워하고 무엇을 원하는지 기록하러 왔습니다.', { cam: 'ots:olivia:audrey', anim: 'talk' });
      await d.line('olivia', '어젯밤 골목에서… 고마웠어요. 오늘은 들키지 마요.', { cam: 'close:olivia', anim: 'talk2' });
      await d.line('audrey', '…당신도요. 오늘은 드론이 많습니다.', { cam: 'close:audrey', emph: true });
      s.flags.o5_ad7 = true; d.bond('audrey', 2); d.save();
    } },
  ];
  d.show('tony', true); if (s.path['4A'] === 0 && !s.flags.o5_ad7) d.show('audrey', true);
  objective();
  if (done() < QS.length || !s.flags.o5_tony_desk) await d.explore('광장 사람들 만나기', hs.filter(h => h.enabled()), { count: `${done()} / ${QS.length}` });
  stop(); UI.setExplore(false); UI.setObjective('');
  d.save('ch5-announce');
}

/* ---------- 9시 발표 → L-14 회수 대상 확정 → 액션 ---------- */
async function announce(d) {
  const s = d.state;
  if (!d.cast.civic) { await d.setMap(() => buildPlaza({ liam: true }), plazaCast()); await UI.fade(false, 600); }
  const E = d.E, O = d.cast.olivia, R = d.cast.riam, map = E.map; E.player = O;
  d.show('audrey', false);
  if (!s.flags.o5_announced) {
    d.show('tony', true);
    d.place('olivia', V(0.2, 0, 3.8), V(8, 6, -19)); d.place('riam', V(1.4, 0, 3.4), V(8, 6, -19)); d.place('tony', V(2.8, 0, 3.0), V(8, 6, -19));
    playMusic('reset_r4', { fade: 1500 });
    await UI.caption('오전 9시 정각.', 1600);
    map.drawScreen?.([{ t: '넥서스', s: 66, c: '#9fdcff' }, { t: '대표 빅터 강', s: 54 }, { t: 'LIVE', s: 36, c: '#ff5252' }]);
    d.cam({ pos: V(1.6, 1.7, 5.6), look: V(8, 13, -19) });
    const victor = t => UI.say('빅터 강 (전광판)', t, { emph: /\*\*/.test(t) });
    await victor('시민 여러분, 좋은 아침입니다. 넥서스는 오늘 도시의 안전을 위한 **리셋 계획**을 발표합니다.');
    map.drawScreen?.([{ t: '리셋 계획 ①', s: 54, c: '#ffcc80' }, { t: '감정 패턴이 감지된 기체', s: 50 }, { t: '전면 초기화', s: 70, c: '#ff8a80' }]);
    await victor('첫째. 일부 휴머노이드에게서 **"감정과 비슷한 오류 패턴"**이 발견되었습니다. 해당 기체를 모두 초기화합니다.');
    map.drawScreen?.([{ t: '리셋 계획 ②', s: 54, c: '#ffcc80' }, { t: '옛 주거구역 전력 축소', s: 54 }, { t: '주민 이주 지원', s: 48, c: '#cfd8dc' }]);
    await victor('둘째. 옛 주거구역의 전력을 줄이고, 주민 여러분의 **이주**를 지원하겠습니다. 전력은 주거와 타워에 3 : 7로 공정하게 나누겠습니다.');
    d.hide();
    await d.line('tony', '공정? 지난달 우리 동네만 열두 번 꺼졌어. 그 숫자, 이제 호소문에 다 써 놨다고.', { anim: 'argue', cam: 'close:tony' });
    await d.line('olivia', '(감정과 비슷한 오류. …리암이 웃는 것도, 미안해하는 것도, 다 「오류」라는 거야?)', { cam: 'close:olivia', anim: 'sad' });
    UI.sfx('glitch'); await UI.glitch(400);
    await UI.caption('▶ 넥서스 통합 명령 · L-14 회수 대상 확정 · 현장 확인 드론 출동', 2600, { emph: true });
    R.setFace?.({ sad: 0.3 });
    await d.line('riam', '…현장 확인. 광장에 있는 등록 로봇을 지금 찾고 있어.', { cam: 'xclose:riam' });
    R.setFace?.({});
    d.faceEach('tony', 'riam');
    await d.line('tony', '뭐? 등록 로봇? …너 설마.', { anim: 'think', cam: 'close:tony' });
    await d.line('olivia', '삼촌, 나중에 다 설명할게. 지금은 리암 보내야 해!', { anim: 'no', cam: 'close:olivia', emph: true });
    await d.line('tony', '……. 전단 묶음을 광장 여기저기 내려놨어. 챙겨서 옛 주거구역 골목 입구까지만 가. 넌 거기서 빠져.', { anim: 'talk', cam: 'close:tony', emph: true });
    d.faceEach('olivia', 'riam');
    await d.line('olivia', '드론은 내가 맡을게. 호소문 전단, 몇 장만 줘. …종이비행기라면 우리 반에서 내가 제일 잘 날려.', { anim: 'point', cam: 'ots:riam:olivia' });
    s.flags.o5_announced = true; d.save();
  }
  d.hide();
  if (!s.mg.plane || (s.mg.plane.stars || 0) < 2) {
    d.show('tony', false);
    const r = await withMusic('plane_o5', () => playPlane(d));
    s.mg.plane = { stars: Math.max(s.mg.plane?.stars || 0, r.stars), caught: r.caught }; d.save();
  }
  d.show('tony', false);
  playMusic('choice_r5', { fade: 1200 });
  d.place('riam', V(-25, 0, 14.4), V(-28, 0, 16)); d.place('olivia', V(-23.6, 0, 13.6), 'riam'); d.faceEach('riam', 'olivia');
  d.cam({ pos: V(-21.4, 1.7, 12.4), look: V(-24.4, 1.3, 14.2) });
  await d.line('olivia', '헉… 헉. 따라왔다. 전단은 내가 골목 사람들한테 넘길게.', { anim: 'talk' });
  await d.line('riam', '잠깐. 서 박사님이야.', { cam: 'close:riam', anim: 'think' });
  await d.line(null, '…리암, 들려? 회수 집행은 내일 오후 6시야. 그 전까지는 내가 서류로 붙잡아 뒀어. 그게 내가 할 수 있는 최대야.', { name: SEO, emph: true });
  await d.line('olivia', '내일? 3주라며! …내일이면, 월요일이잖아.', { anim: 'no', cam: 'close:olivia', emph: true });
  await d.line('riam', '응. 내일은 학교에 갈 거야. 학급 토론이 있으니까.', { cam: 'close:riam', anim: 'talk' });
  d.bond('riam', 3);
  d.hide(); await UI.fade(true, 900);
  d.save('ch5-evening');
}

/* ---------- 저녁 옛 주거구역: 문항 2 → 전력 축소 1단계 ---------- */
async function evening(d) {
  const s = d.state; d.save('ch5-evening');
  await UI.fade(true, 0);
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    olivia: { name: '올리비아', at: V(-10.2, 0, 3.6), face: -Math.PI / 2, motions: OLI },
    grocer: { model: 'npc4', name: '골목 가게 사장님', at: V(-14.6, 0, 4.2), face: Math.PI / 2, motions: NPC },
    pharm: { model: 'npc5', name: '약국 약사', at: V(-6.2, 0, -4.0), face: 0, motions: NPC },
    tony: { name: '토니 삼촌', at: V(-2.0, 0, 3.4), face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  if (E.map.nightfall) { E.map.nightfall(0.75); const c = new THREE.Color(0x2a2236); E.scene.fog?.color.lerp(c, 0.6); if (E.scene.background?.isColor) E.scene.background.lerp(c, 0.6); }
  d.show('tony', false);
  playMusic('dusk_t4', { fade: 1200 });
  d.cam({ pos: V(-8.4, 1.7, 1.6), look: V(-12.6, 1.3, 4.0) });
  await UI.fade(false, 900);
  await UI.caption('저녁 6시. 하늘이 무겁다. 「오늘 밤 강한 폭풍」 예보.', 2400);
  await d.narr('(전단을 골목 집집마다 끼워 넣었다. 「불을 끄기 전에, 먼저 주민의 말을 들어 주세요.」 삼촌의 글씨.)');
  const QS = ['c5q13', 'c5q14'];
  const left = () => QS.filter(q => !s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('골목 마지막 전단 돌리기', `${2 - left()} / 2`); if (!left()) d.endExplore('all'); };
  const hs = [
    { id: 'pharm', at: V(-6.2, 0, -2.6), label: '약국', after, enabled: () => !s.quiz.c5q13?.done, run: async () => {
      d.place('olivia', V(-6.2, 0, -2.6), 'pharm'); d.face('pharm', 'olivia', true); d.cam('ots:olivia:pharm');
      await d.line('pharm', '전단 고마워. 약 냉장고가 꺼질까 봐 하루 종일 마음 졸였단다. 기다리는 동안 실험 하나 볼래? 학교에서 배웠지?', { anim: 'talk' });
      await d.quiz('c5q13', '약국 약사', { npc: '약국 약사' }); d.hide();
    } },
    { id: 'grocer', at: V(-13.2, 0, 4.0), label: '골목 가게', after, enabled: () => !s.quiz.c5q14?.done, run: async () => {
      d.place('olivia', V(-13.2, 0, 4.0), 'grocer'); d.face('grocer', 'olivia', true); d.cam('ots:olivia:grocer');
      await d.line('grocer', '올리비아구나. 비 오기 전에 가게 정리 좀 도와줄래? 산성은 산성끼리, 염기성은 염기성끼리.', { anim: 'talk' });
      await d.quiz('c5q14', '골목 가게 사장님', { npc: '골목 가게 사장님' }); d.hide();
    } },
  ].filter(h => h.enabled());
  if (hs.length) { after(); await d.explore('골목 마지막 전단 돌리기', hs, { count: `${2 - left()} / 2` }); }
  UI.setExplore(false); UI.setObjective('');
  UI.sfx('glitch');
  await UI.caption('▶ 헬리오스: 옛 주거구역 「전력 축소」 1단계 시작', 2400, { emph: true });
  d.show('tony', true); d.place('tony', V(-4.0, 0, 3.4), 'olivia'); d.place('olivia', V(-7.2, 0, 3.0), 'tony'); d.faceEach('olivia', 'tony');
  d.cam({ pos: V(-8.8, 1.6, 1.6), look: V(-4.2, 1.3, 3.4) });
  await d.line('tony', '올리비아! 집에 들어가 있어. 차단기는 내가 올린다. 이 동네 배전함은 내가 다 알아.', { anim: 'point', cam: 'close:tony', emph: true });
  await d.line('olivia', '삼촌, 밤에 꼭 와. …녹음기 이야기, 오늘 밤이랬어.', { anim: 'talk2', cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch5-night');
}

/* ---------- 밤 9시: 폭풍, 동네 전체 정전 → ▶5A ---------- */
async function night(d) {
  const s = d.state; d.save('ch5-night');
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLI },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, T = d.cast.tony, O = d.cast.olivia; E.player = O;
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); d.place('olivia', 'oliviaSeat', 'table'); O.play('sit');
  playMusic('storm_t5', { fade: 1200 });
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await UI.fade(false, 900);
  UI.sfx('thunder');
  await UI.caption('밤 9시. 폭풍. 그리고 동네 전체가 꺼졌다.', 2600);
  await d.narr('(삼촌은 차단기를 몇 번이나 다시 올리고 돌아왔다. 이번엔 배전함이 아니었다. 도시 쪽에서 누군가 큰 스위치를 내렸다.)', { emph: true });
  await d.line('olivia', '리암한테 연락이 안 돼. …삼촌, 리암이 로봇인 거, 화났어?', { cam: 'ots:tony:olivia' });
  await d.line('tony', '…모르겠다. 오늘 아침까지 「로봇이 일자리를 뺏는다」는 피켓이 내 옆에 있었는데. 그 녀석 얼굴이 떠오르니까 모르겠어.', { cam: 'ots:olivia:tony' });
  await d.narr('(삼촌이 주머니에서 녹음기를 꺼내 식탁 위에 올려놓았다. 손가락이 재생 단추 위에서 멈춰 있다.)', { cam: { pos: V(0.9, 1.35, 1.9), look: V(0.2, 0.76, 0.9) } });
  playMusic('reset_r4', { fade: 1200 });
  const c = await d.choice('5A', '올리비아는…', [
    { label: '"들려줘. 지금. 엄마 목소리 듣고 싶어."', flag: 'o5_heard' },
    { label: '"삼촌이 말해 줄 수 있을 때까지 기다릴게."', flag: 'o5_wait' },
  ]);
  if (c.index === 0) {
    await d.line('tony', '…그래. 네 거니까.', { cam: 'close:tony' });
    await d.narr('(지지직…… 「도담, 올리비아 먼저—」 「먼저 데려가 줘. 약속해. …금방 따라갈게.」)', { emph: true, cam: 'close:olivia' });
    O.setFace?.({ sad: 0.7 });
    await d.line('olivia', '……엄마.', { cam: 'close:olivia', emph: true });
    await d.line('olivia', '도담이 누구야? 엄마가 날 누구한테 맡긴 거야?', { cam: 'close:olivia' });
    await d.line('tony', '그 이야기를 해 줄 수 있는 녀석이 있어. 그리고 그 녀석도, 리암도, 지금 지워지려 하고 있어.', { cam: 'close:tony', emph: true });
    O.setFace?.({});
    d.bond('tony', 6);
  } else {
    await d.line('olivia', '아침에 쪽지 봤어. 기다려 달랬잖아. 삼촌 손 떨리는 거 보니까… 지금은 아닌 것 같아.', { cam: 'close:olivia' });
    T.setFace?.({ sad: 0.4 });
    await d.line('tony', '…고맙다. 이번 일 끝나면, 꼭. 녹음기에 든 이름 하나만 먼저 말해 줄게. 「도담」.', { cam: 'close:tony', emph: true });
    T.setFace?.({});
    await d.line('olivia', '도담…. 기억해 둘게.', { cam: 'close:olivia' });
    d.bond('tony', 3);
  }
  UI.sfx('thunder');
  await UI.caption('라디오 속보: 「폭풍으로 옛 주거구역 전력 차단 · 복구 일정 미정」', 3000, { emph: true });
  await d.line('tony', '폭풍 때문이 아니야. 오늘 밤, 누군가 스위치를 내렸어.', { cam: 'close:tony', emph: true });
  d.hide(); await UI.fade(true, 900);
  d.save('ch5-class');
}

/* ---------- 월요일: 점심 ★ 「반론 카드 준비」 → 5교시 학급 토론 ▶5B ---------- */
async function classroom(d) {
  const s = d.state; d.save('ch5-class');
  await UI.fade(true, 0);
  await d.setMap(() => buildSchool({ debate: true }), {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: -Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: 'liamSeat', face: -Math.PI / 2, motions: LIAM },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: V(-14.6, 0, -7.2), face: Math.PI / 2, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-13.4, 0, -3.6), face: Math.PI / 2, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: V(-13.4, 0, -10.6), face: Math.PI / 2, motions: NPC },
    seoa: { model: 'npc6', name: '토론 사회자 서아', at: V(-14.6, 0, -9.0), face: Math.PI / 2, motions: NPC },
    jiho: { model: 'npc1', name: '판정단 지호', at: V(-5.2, 0, -11.2), face: -Math.PI / 2, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam, map = E.map; E.player = O;
  d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); O.play('sit'); d.place('riam', 'liamSeat', V(-16, 1, -7)); R.play('sit');
  // 점심시간: 도겸이 올리비아 자리로 찾아온다
  if (!s.mg.debate || (s.mg.debate.stars || 0) < 2) {
    for (const k of ['teacher', 'hayun', 'seoa', 'jiho']) d.show(k, false);
    const op = map.points.oliviaSeat; d.place('dogyeom', V(op.x - 1.2, 0, op.z + 0.4), 'olivia');
    playMusic('school', { fade: 1200 });
    d.cam({ pos: V(op.x + 1.6, 1.5, op.z + 1.4), look: V(op.x - 1.0, 1.0, op.z) });
    await UI.fade(false, 900);
    await UI.caption('월요일 점심시간. 칠판에 「5교시 학급 토론」.', 2200);
    await d.line('dogyeom', '올리비아, 너 찬성 편 자료 좀 같이 봐 줘. 하윤이 반대 편인데, 걔 말 엄청 잘하거든.', { anim: 'talk', cam: 'close:dogyeom' });
    await d.line('olivia', '(리암은 아까부터 창밖만 본다. 오늘 저녁 6시라는 걸, 이 교실에서 나만 안다.)', { cam: 'close:olivia' });
    await d.line('olivia', '…응. 같이 하자. 이번 토론은 꼭 이기고 싶어.', { cam: 'close:olivia', emph: true });
    d.hide();
    const r = await withMusic('debate_o5', () => playDebate());
    s.mg.debate = { stars: Math.max(s.mg.debate?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
    for (const k of ['teacher', 'hayun', 'seoa', 'jiho']) d.show(k, true);
    d.place('dogyeom', V(-13.4, 0, -3.6), V(-16, 1, -7));
    d.place('olivia', 'oliviaSeat', V(-16, 1, -7)); O.play('sit');
  } else await UI.fade(false, 600);
  playMusic('class_r5', { fade: 1200 });
  d.cam({ pos: V(-4.6, 2.2, -7), look: V(-15.8, 1.4, -7) });
  await UI.caption('5교시. 리암의 회수까지 남은 시간: 3시간.', 2400, { emph: true });
  await d.line('teacher', '오늘은 학급 토론이에요. 주제는 칠판에 쓴 대로, 「휴머노이드에게도 권리가 있을까?」', { anim: 'talk', cam: 'ots:olivia:teacher' });
  await d.line('teacher', '어제 발표 때문에 다들 생각이 많죠. 그러니까 더더욱, 절차를 지켜서 해 봐요.', { anim: 'point' });
  if (!s.quiz.c5q2?.done) { await d.line('seoa', '사회자 서아예요. 시작하기 전에 확인할게요. 올리비아, 토론 주제는 어떤 문장이어야 할까?', { anim: 'talk', cam: 'close:seoa' }); await d.quiz('c5q2', '토론 사회자 서아', { npc: '토론 사회자 서아' }); }
  d.hide();
  await d.line('dogyeom', '찬성 쪽 주장입니다. 기억하고, 배우고, 친구를 지키려는 존재라면 최소한 **함부로 지워지지 않을 권리**는 있어야 한다고 생각합니다.', { anim: 'talk', cam: 'close:dogyeom', emph: true });
  await d.line('hayun', '반대 쪽 주장입니다. 감정처럼 보이는 게 정말 감정인지 우리는 확인할 수 없어요. 권리를 주면 사고가 났을 때 책임은 누가 지나요?', { anim: 'talk', cam: 'close:hayun' });
  await d.line('dogyeom', '반론하겠습니다. 사람도 마음을 꺼내서 보여 줄 수는 없잖아요. 우리는 행동을 보고 믿어요.', { anim: 'point', cam: 'close:dogyeom' });
  await d.line('olivia', '(내가 고른 반론 카드다.)', { cam: 'close:olivia' });
  await d.line('hayun', '반론하겠습니다. 그 행동도 회사가 설계한 거라면요? 체험관에서 리암이… 아, 아니에요.', { anim: 'think', cam: 'close:hayun' });
  await d.narr('(교실이 조용해졌다. 몇몇이 리암 쪽을 돌아보았다.)', { cam: { pos: V(-11, 1.6, -5.2), look: V(-7.9, 1.0, -5.5) } });
  if (!s.quiz.c5q1?.done) { await d.line('jiho', '판정단이에요. 이제 마지막 단계인데… 올리비아, 주장 다지기 때 뭘 해야 하는지 다시 말해 줄래?', { anim: 'talk', cam: 'close:jiho' }); await d.quiz('c5q1', '판정단 지호', { npc: '판정단 지호' }); }
  d.hide();
  await d.line('teacher', '좋아요. 마지막 주장 다지기 전에… 리암, 오늘 한마디도 안 했네요. 리암은 어떻게 생각해요?', { anim: 'talk', cam: 'ots:olivia:teacher' });
  await d.line('riam', '…잘 모르겠습니다.', { cam: 'close:riam' });
  await d.narr('(리암의 손가락이 책상 모서리를 붙잡고 있었다. 「오류 패턴」. 저것도 오류라고 부르는 걸까.)', { emph: true, cam: { pos: V(-6.4, 1.5, -6.4), look: V(-8.4, 0.75, -6.4) } });
  playMusic('choice_r5', { fade: 1000 });
  d.cam('close:olivia');
  const c = await d.choice('5B', '올리비아는…', [
    { label: '손을 든다 — 찬성 편 「주장 다지기」를 내가 한다', flag: 'o5_speak' },
    { label: '리암에게 쪽지를 밀어 준다 — "6시에 갈게. 혼자 두지 않아."', flag: 'o5_note' },
    { label: '아무 말도 하지 않는다 — 지금 말하면 다 들킬 것 같다', flag: 'o5_silent' },
  ]);
  if (c.index === 0) {
    O.play('idle'); d.place('olivia', V(map.points.oliviaSeat.x, 0, map.points.oliviaSeat.z + 0.6), V(-16, 1, -7));
    await d.line('olivia', '찬성 편 주장 다지기, 제가 할게요.', { cam: 'close:olivia', anim: 'talk' });
    await d.line('olivia', '반대 편은 감정이 진짜인지 확인할 수 없다고 했어요. 맞아요. 그런데 **확인할 수 없다고 해서, 없다고 할 수는 없어요.**', { cam: 'close:olivia', anim: 'talk2', emph: true });
    await d.line('olivia', '그러니까 적어도, 함부로 지워지지 않을 권리부터 지켜 줘야 한다고 생각합니다. …이상입니다.', { cam: 'close:olivia', anim: 'yes' });
    await d.narr('(하윤이 천천히 고개를 끄덕였다. 리암이 처음으로 올리비아를 똑바로 보았다.)', { cam: { pos: V(-4.6, 2.2, -7), look: V(-10.8, 1.2, -6.4) } });
    d.bond('riam', 6);
  } else if (c.index === 1) {
    await d.narr('(올리비아는 공책 한 귀퉁이를 찢어 리암의 책상으로 밀었다. 「6시에 갈게. 혼자 두지 않아.」)', { cam: { pos: V(-6.4, 1.5, -6.4), look: V(-8.4, 0.75, -6.4) } });
    await d.line('riam', '(쪽지를 접어 주머니에 넣고, 아주 작게) …고마워.', { cam: 'close:riam', emph: true });
    d.bond('riam', 5);
  } else {
    await d.narr('(올리비아는 입술을 깨물었다. 도겸이 대신 주장 다지기를 했다. 리암은 끝까지 창밖을 보았다.)', { cam: { pos: V(-4.6, 2.2, -7), look: V(-8.4, 1.0, -5.5) } });
    await d.line('olivia', '(…겁쟁이. 오늘이 마지막일 수도 있는데.)', { cam: 'close:olivia' });
    d.bond('riam', -2);
  }
  d.hide();
  // 방과 후: 텅 빈 교실 (리암의 빈자리)
  for (const k of Object.keys(d.cast)) d.show(k, false);
  map.crowd?.meshes?.forEach(m => m.visible = false);
  d.cam({ pos: V(-5.6, 1.6, -7.4), look: V(-8.4, 0.9, -5.5) });
  UI.sfx('tick');
  await UI.caption('오후 5시 50분.', 1400);
  await UI.caption('리암의 메시지: 「회수 차량이 연구소 앞에 왔어. 고마웠어, 올리비아.」 라디오: 「오늘 밤 어제보다 강한 폭풍」', 3200, { emph: true });
  await UI.fade(true, 500);
  d.save('ch5-summary');
}

/* ---------- 5장 결산 ---------- */
async function summary(d) {
  const s = d.state; d.save('ch5-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c5q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 5장 · 리셋 선언',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 반론 카드 준비', value: stars(s.mg.debate?.stars) },
      { label: '액션 · 종이비행기 작전', value: stars(s.mg.plane?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA5_FLOW, path: s.path, next: '6장 · 폭풍의 밤 (준비 중)',
  });
  await UI.titleCard('폭풍의 밤', '올리비아 6장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch5-done');
}
