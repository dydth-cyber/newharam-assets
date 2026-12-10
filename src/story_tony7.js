// 토니 7장 「9년 전 그날」 — 월요일. 오드리 7장과 같은 날을 토니 쪽에서 봄.
//  새벽 5시 40분 수리점: 엘라의 일기장·올리비아의 공책(문항 2) → 진단 단자로 도담의 기억을 함께 봄(진실) → 처음으로 「오드리」라고 부름
//  → 아침 7시 하람 타워 화재 현장: 걷기만 하는 조용한 구간 → 추모비 → 조사 현장 문항 4 → "본사 안으로 들어간다"
//  → 9시 40분 넥서스 본사 로비(문항 2) → 🗺 7A 서버실 / 기록 보관소
//     · 서버실: 문항 2 → 액션 「레이저 경비망」 → 주요 퀘스트 「지워지기 직전의 송장 데이터」
//     · 기록 보관소: 문항 2 → 주요 퀘스트 「수입 계약서와 세관 서류」 → 액션 「파쇄 로봇보다 먼저」
//  → 빅터 강과 대면 ▶7B 거래 → 11시 32분 시청 앞 광장: 리셋 신호, 12초 전 집행 정지 → 결산
import { THREE } from './engine.js';
import { buildWorkshop } from './maps4.js';
import { buildPlaza } from './maps5.js';
import { buildRuins } from './maps7.js';
import { buildArchive } from './maps3.js';
import { buildNexusLobby, buildServerRoom } from './maps10.js';
import { playLaser } from './mg_laser.js';
import { playShred } from './mg_shred.js';
import { playCustoms } from './mg_customs.js';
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
const toC = (x, z) => Math.atan2(-x, -z);

// 도담의 기억 (오드리 7장과 같은 장면 — 화재는 빛·실루엣·말로만)
const MEMORY_5 = [
  { art: 'noise', t: '', ms: 500 },
  { art: 'report', t: '9년 전 여름. 저장소 B동 점검서: "배터리 과열 위험, 교체 필요." 그 아래 붉은 도장 — 교체 보류(비용).', ms: 3400 },
  { art: 'battery', t: '폭염이 이어진 밤. 계단 아래 둥근 탱크들이 붉게 달아오른다. 경보는 울리지 않았다.', ms: 3200 },
  { art: 'promise', t: '"도담아, 올리비아 먼저 데려가 줘. 약속해." "엘라 님도 함께—" "5층에 할아버지가 혼자 계셔. 금방 따라갈게."', ms: 4200 },
  { art: 'stairs', t: '도담은 계단을 내려간다. 품 안의 작은 아이가 깨지 않도록, 한 칸씩.', ms: 3200 },
  { art: 'outside', t: '밖. 아이는 무사하다. 도담은 문을 본다. 기다린다. …엘라는 돌아오지 않았다.', ms: 3800 },
  { art: 'news', t: '사흘 뒤. 넥서스 발표: "화재 원인은 돌봄 로봇 A-0의 오작동." 도담은 회수되고, 이름은 지워졌다.', ms: 3600 },
  { art: 'hand', t: '그래도 남은 것. 작은 손의 온기. 그리고 약속.', ms: 3000 },
  { art: 'noise', t: '', ms: 500 },
];

export const TONY7_FLOW = [
  { id: '7A', label: '본사 지하로', options: [{ label: 'B-7 리셋 서버실' }, { label: 'B-4 기록 보관소' }] },
  { id: '7B', label: '빅터 강의 거래', options: [{ label: '거절한다' }, { label: '받아들인다' }] },
];
export const TONY7_SCENES = ['ch7-start', 'ch7-ruins', 'ch7-hq', 'ch7-branch', 'ch7-noon', 'ch7-summary', 'ch7-done'];

export async function runTony7(d, at, IDX) {
  if (at() <= IDX['ch7-start']) await shop(d);
  if (at() <= IDX['ch7-ruins']) await ruins(d);
  if (at() <= IDX['ch7-hq']) await lobby(d);
  if (at() <= IDX['ch7-branch']) await branch(d);
  if (at() <= IDX['ch7-noon']) await noon(d);
  if (at() <= IDX['ch7-summary']) await summary(d);
}

function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meet = (who, dist = 1.3) => { const p = d.cast[who].root.position, t = d.cast.tony.root.position; const dx = t.x - p.x, dz = t.z - p.z, L = Math.hypot(dx, dz) || 1; d.place('tony', V(p.x + dx / L * dist, 0, p.z + dz / L * dist), who); d.face(who, 'tony', true); d.look('tony', who); d.look(who, 'tony'); };
  const meetAt = (who, pos) => { d.place('tony', pos, who); d.face(who, 'tony', true); d.look('tony', who); d.look(who, 'tony'); };
  return { done, objective, meet, meetAt };
}

/* ================= 새벽 5시 40분: 수리점 ================= */
async function shop(d) {
  const s = d.state;
  if (d.state.scene !== 'ch7-start') s.chapterStart = { ...s.bonds };
  d.save('ch7-start');
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), {
    tony: { at: 'tony', face: 0.6, motions: TONY },
    audrey: { name: 'AD-7', at: V(0.2, 0, 0.6), face: Math.PI, motions: AUD },
    olivia: { name: '올리비아', at: V(2.2, 0, 1.6), face: -2.2, motions: OLIVIA_M },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  if (!s.flags.t7_in) {
    await UI.titleCard('9년 전 그날', '토니 7장');
    playMusic('dawn', { fade: 1500 });
    d.cam({ pos: V(1.6, 1.6, 2.8), look: V(-1.6, 1.0, -2.4) });
    await UI.fade(false, 900);
    await UI.caption('월요일 새벽 5시 40분. 토니 수리점.', 2200);
    await d.narr('(비가 그쳤다. 대피소에서 돌아온 셋. 바닥엔 아직 흙탕물 자국. 유리문 너머로 푸른 새벽빛이 스며든다.)');
    await UI.say('라디오', '넥서스는 오늘 **정오**, 감정 패턴이 확인된 휴머노이드 전체에 원격 리셋을 집행한다고 밝혔습니다…', { emph: true }); d.hide();
    d.faceEach('tony', 'audrey');
    await d.line('audrey', '정오가 되면, 제 안의 그날 기억도 지워집니다. 그 전에 끝까지 열어 보고 싶습니다.', { cam: 'ots:tony:audrey', anim: 'talk' });
    await d.line('tony', '돌봄 로봇 진단 단자를 밤새 고쳐 놨다. 누나가 도담 돌볼 때 쓰던 거야. 작업대에 있어.', { cam: 'ots:audrey:tony', anim: 'point' });
    await d.line('tony', '정오까지 여섯 시간. …이번엔 **나도 같이 본다.** 9년 동안 눈 감고 산 건 나였으니까.', { cam: 'close:tony', anim: 'think', emph: true });
    s.flags.t7_in = true; d.save('ch7-start');
  } else { playMusic('dawn', { fade: 800 }); await UI.fade(false, 700); }

  const QS = ['c7q3', 'c7q4'];
  const X = explorer(d, QS, '기억을 열기 전에');
  const after = () => { X.objective(s.flags.t7_watched ? '' : '★ 진단 단자'); if (X.done() >= QS.length && s.flags.t7_watched) d.endExplore('all'); };
  const hs = [
    { id: 'diary', at: V(-2.2, 0, -2.4), label: '엘라의 일기장', after, enabled: () => !s.quiz.c7q3?.done, run: async () => {
      d.place('tony', V(-1.6, 0, -1.6), V(-2.4, 0.9, -3.2)); d.cam({ pos: V(-0.4, 1.6, -0.8), look: V(-2.2, 1.0, -2.8) });
      await d.narr('(2층 상자에서 꺼낸 엘라의 일기장. 시를 적은 쪽이 접혀 있다. 제목은 「오빠의 손」.)');
      await d.line('tony', '……나 얘기잖아, 이거.', { cam: 'close:tony', anim: 'sad' });
      await d.quiz('c7q3', '엘라의 일기장 속 시');
      await d.line('tony', '고장 난 것만 고치는 손이라고 생각했는데. 누나는 그렇게 봤구나.', { cam: 'close:tony', anim: 'think' }); d.hide();
    } },
    { id: 'note', at: V(2.2, 0, 1.0), label: '올리비아', after, enabled: () => !s.quiz.c7q4?.done, run: async () => {
      X.meetAt('olivia', V(1.0, 0, 1.0)); d.cam('ots:tony:olivia');
      await d.line('olivia', '잠이 안 와서… 국어 숙제했어. 이야기 바꿔 쓰기. 근데 자꾸 엄마 이야기로 쓰게 돼.', { anim: 'sad' });
      await d.quiz('c7q4', '올리비아의 바꿔 쓰기 공책', { npc: '올리비아' });
      await d.line('olivia', '바꿔 쓰면… 다른 끝이 될 수도 있잖아. 그래서 자꾸 써.', { cam: 'close:olivia', anim: 'look' }); d.hide();
    } },
    { id: 'rec', at: 'rec', label: '★ 진단 단자 · 함께 보기', main: true, radius: 1.8, once: false, after, enabled: () => !s.flags.t7_watched, run: async () => { await watch(d); d.hide(); } },
  ];
  if (X.done() < QS.length || !s.flags.t7_watched) { X.objective(s.flags.t7_watched ? '' : '★ 진단 단자'); await d.explore('기억을 열기 전에', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  d.place('tony', V(0.4, 0, 2.6), V(0, 1, 5)); d.place('olivia', V(1.6, 0, 2.2), 'tony');
  d.cam({ pos: V(-1.2, 1.7, -0.6), look: V(0.6, 1.3, 3.0) });
  await d.line('olivia', '…엄마가 있던 곳에 가 보고 싶어. 지금, 해 뜰 때.', { emph: true, anim: 'look' });
  await d.line('tony', '그래. 가자. 정오 전에.', { cam: 'close:tony', anim: 'yes' });
  d.hide(); await UI.fade(true, 900); d.save('ch7-ruins');
}

async function watch(d) {
  const s = d.state, A = d.cast.audrey;
  d.place('audrey', V(-2.0, 0, -2.3), V(-2.4, 1, -3.4)); d.place('tony', V(-0.9, 0, -1.6), 'audrey'); d.place('olivia', V(-0.6, 0, -2.6), 'audrey');
  d.cam({ pos: V(0.4, 1.6, -0.9), look: V(-2.2, 1.1, -2.9) });
  await d.narr('(AD-7이 목 뒤의 덮개를 열고 선을 꽂았다. 작업대 모니터가 지직거리더니, 흐린 화면이 떠올랐다.)');
  await d.line('audrey', '리셋 신호 잡음이 섞여 있습니다. 조각을 맞추는 동안… 옆에 있어 주십시오.', { cam: 'close:audrey', anim: 'talk' });
  await d.line('tony', '안 간다. 여기 있어.', { cam: 'close:tony', anim: 'yes' }); d.hide();
  UI.sfx('servo'); await UI.glitch(500);
  await UI.memoryFlash(MEMORY_5, { music: 'truth' });
  s.flags.t7_watched = true; s.flags.memory_5 = true; d.save();
  playMusic('truth', { fade: 800 });
  A.setFace?.({ sad: 0.4 });
  await d.line('audrey', '도담은 오작동하지 않았습니다. **약속을 지켰습니다.**', { emph: true, cam: 'xclose:audrey' });
  A.setFace?.({});
  await d.line('olivia', '"올리비아 먼저"… 엄마가 날… 먼저….', { cam: 'close:olivia', anim: 'sad' });
  await d.line('tony', '…누나. 할아버지 구하러 다시 올라간 거였어. 그거였어.', { cam: 'close:tony', anim: 'sad', emph: true });
  await d.line('tony', '9년 동안 로봇을 미워했어. 누나를 데려간 게 로봇이라고 믿었으니까. 그런데 그 로봇은… 누나 부탁을 끝까지 지켰어.', { cam: 'ots:audrey:tony', anim: 'sad' });
  await d.line('tony', '\'도담\'이라는 이름, 누나가 지었어. **도담도담** — 아이가 탈 없이 잘 자라라고.', { emph: true, cam: 'close:tony', anim: 'think' });
  d.faceEach('tony', 'audrey');
  await d.line('tony', '이제 번호로 안 부를게. 올리비아가 부르는 이름이 있더라. …**오드리.**', { emph: true, cam: 'ots:audrey:tony', anim: 'talk' });
  d.cast.audrey.name = '오드리'; if (d.names) d.names.audrey = '오드리';
  await d.line('audrey', '…오드리. 기록합니다. 처음으로, 토니 씨가 불러 준 이름입니다.', { name: '오드리', cam: 'close:audrey', anim: 'yes' });
  await d.line('tony', '넥서스는 알고 있었어. "교체 필요"를 "보류"로 바꾼 건 사람이야. 로봇이 아니라.', { cam: 'close:tony', anim: 'argue', emph: true });
  d.bond('audrey', 6); d.bond('robots', 5); d.bond('olivia', 4);
  s.flags.t7_named = true;
}

/* ================= 아침 7시: 하람 타워 화재 현장 ================= */
async function ruins(d) {
  const s = d.state; d.save('ch7-ruins');
  await UI.fade(true, 0);
  await d.setMap(buildRuins, {
    tony: { at: 'spawn', face: Math.PI / 2, motions: TONY },
    audrey: { name: '오드리', at: 'tony', face: -1.9, motions: AUD },
    olivia: { name: '올리비아', at: 'olivia', face: -1.2, motions: OLIVIA_M },
    investigator: { model: 'npc2', name: '화재 조사관', at: 'investigator', face: Math.PI, motions: NPC },
    firefighter: { model: 'npc5', name: '소방대원', at: 'firefighter', face: 2.6, motions: NPC },
    technician: { model: 'npc6', name: '탱크 덮개를 만드는 기술자', at: 'technician', face: Math.PI * 0.9, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  if (!s.flags.t7_walked) {
    playMusic('ruins', { fade: 1500 });
    for (const k of ['investigator', 'firefighter', 'technician', 'audrey', 'olivia']) d.show(k, false);
    d.cam({ pos: V(-31, 2.2, 3.4), look: V(-10, 1.6, -1) });
    await UI.fade(false, 1200);
    await UI.caption('아침 7시. 하람 타워가 있던 자리.', 2600);
    UI.setObjective('천천히 걸어가기', '');
    const lines = [[V(-22, 0, 0), '9년 만이다. 여기까지 걸어 들어온 건.'], [V(-13, 0, 0), '계단은 저쪽이었지. 누나는 저 계단을… 다시 올라갔어.'], [V(-4, 0, 0), '…미안해, 누나. 엉뚱한 걸 미워했어.'], [V(6, 0, 0.5), '둥근 탱크. 저게 그날 붉게 달아올랐던 거구나.']];
    let li = 0; const hook = () => { if (li < lines.length && T.root.position.distanceTo(lines[li][0]) < 3.2) { UI.caption(lines[li][1], 3600); li++; } };
    E.hooks.add(hook);
    await d.explore('천천히 걸어가기', [{ id: 'mem', at: 'memorial', label: '추모비', main: true, radius: 2.2, enabled: () => true, after: () => d.endExplore('all'), run: async () => {} }], {});
    E.hooks.delete(hook); UI.setExplore(false); UI.setObjective('');
    s.flags.t7_walked = true;
    for (const k of ['investigator', 'firefighter', 'technician', 'audrey', 'olivia']) d.show(k, true);
    d.place('tony', 'memorial', 'memLook');
    d.cam({ pos: V(12.4, 1.2, 2.6), look: V(16.6, 0.9, 0.4) });
    await d.narr('(작은 추모비. 젖은 꽃과 쪽지. 「9년 전 오늘을 잊지 않을게요 — 하람 타워 이웃들」.)');
    d.place('audrey', V(13.6, 0, 2.2), 'tony'); d.place('olivia', V(13.0, 0, -0.6), 'memLook');
    d.faceEach('tony', 'audrey');
    await d.line('tony', '하나만 묻자. 누나… 마지막에 무서워했어?', { emph: true, cam: 'ots:audrey:tony', anim: 'sad' });
    await d.line('audrey', '…목소리가 떨렸습니다. 그래도 웃으면서 말했습니다. "금방 따라갈게."', { emph: true, cam: 'close:audrey', anim: 'sad' });
    await d.line('tony', '…그랬겠지. 무서운데도 갔구나. 누나답다.', { cam: 'close:tony', anim: 'sad' });
    await d.line('olivia', '삼촌. 나 이제 엄마 이야기, 슬프게만 안 쓸래. 엄마가 얼마나 용감했는지 쓸 거야.', { cam: 'close:olivia', anim: 'look', emph: true });
    d.bond('olivia', 4);
    d.hide(); d.save('ch7-ruins');
  } else { playMusic('dawn', { fade: 1000 }); await UI.fade(false, 800); }
  // 조사 현장 문항 4
  playMusic('dawn', { fade: 1500 });
  d.place('audrey', V(12.8, 0, 0.8), 'tony'); d.place('olivia', 'olivia', 'memLook');
  const QS = ['c7q5', 'c7q6', 'c7q9', 'c7q10'];
  const X = explorer(d, QS, '화재 현장 조사 돕기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('blueprint', 'blueprint', '저장소 도면', 'c7q5', async () => { d.place('tony', V(-4.5, 0, 6.3), 'tableLook'); d.cam({ pos: V(-3.6, 1.9, 5.6), look: V(-4.5, 0.8, 7.4) }); await d.narr('(조사 천막 탁자 위, 젖은 저장소 B동 도면. 원뿔 지붕과 원기둥 탱크.)'); await d.quiz('c7q5', '배터리 저장소 도면'); }),
    spot('technician', 'technician', '탱크 덮개를 만드는 기술자', 'c7q6', async () => { X.meetAt('technician', V(7.4, 0, -2.4)); d.cam('ots:tony:technician'); await d.line('technician', '토니 씨 아니에요? 수리점. …남은 탱크를 덮어 둬야 비가 안 들어가요. 옆면 길이가 헷갈리네.', { anim: 'think' }); await d.quiz('c7q6', '탱크 덮개를 만드는 기술자'); await d.line('technician', '딱 맞겠다. 둘레만큼 감으면 되는 거였어.', { anim: 'yes' }); }),
    spot('investigator', 'investigator', '화재 조사관', 'c7q9', async () => { X.meetAt('investigator', V(1.5, 0, 4.6)); d.cam('ots:tony:investigator'); await d.line('investigator', '9년 전 기록은 "로봇 오작동"으로 닫혀 있었어요. 그런데 남은 탱크를 다시 조사해 보니 이야기가 달라요.', { anim: 'talk' }); await d.quiz('c7q9', '화재 조사관'); await d.line('investigator', '탱크 안 배터리, 안전 기준에 못 미치는 **값싼 수입 배터리**였어요. 로봇이 아니라 사람이 고른 거죠. 수입 서류만 있으면 확실해지는데….', { emph: true, anim: 'point' }); s.flags.cheap_battery = true; }),
    spot('firefighter', 'firefighter', '소방대원', 'c7q10', async () => { X.meetAt('firefighter', V(-10.6, 0, 6.6)); d.cam('ots:tony:firefighter'); await d.line('firefighter', '그날 저도 여기 있었어요. 신참이었죠. 사람들이 엘리베이터 쪽으로 몰렸었어요.', { anim: 'sad' }); await d.quiz('c7q10', '현장의 소방대원'); await d.line('firefighter', '…그날 그 탱크에 경보만 제대로 있었어도. 미안하다는 말을 이제야 하네요.', { anim: 'sad' }); }),
  ];
  if (X.done() < QS.length) { X.objective(); await d.explore('화재 현장 조사 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  d.place('tony', V(11.6, 0, 1.4), 'audrey'); d.place('audrey', V(12.8, 0, 0.8), 'tony'); d.place('olivia', V(12.4, 0, 2.6), 'tony');
  d.cam('ots:audrey:tony');
  await d.line('tony', '점검서를 무시한 기록, 값싼 수입 배터리, 그리고 네 기억. 이제 퍼즐이 맞아. …남은 조각은 넥서스 안에 있어.', { anim: 'point' });
  await d.line('audrey', '본사 앞 광장에 사람들이 모이고 있습니다. 저는 조사관님과 증언을 정리하겠습니다.', { cam: 'close:audrey', anim: 'talk' });
  await d.line('tony', '11시 반, 광장에서 만나. 난 **본사 안으로 들어간다.** 빅터 강한테 직접 물어볼 거야.', { emph: true, cam: 'close:tony', anim: 'argue' });
  await d.line('olivia', '삼촌. 엄마처럼 "금방 따라갈게" 하고 안 오면, 나 진짜 화낼 거야.', { cam: 'close:olivia', anim: 'sad', emph: true });
  await d.line('tony', '…돌아온다. 이번엔 진짜로.', { cam: 'close:tony', anim: 'yes' });
  d.hide(); await UI.fade(true, 900); d.save('ch7-hq');
}

/* ================= 9시 40분: 넥서스 본사 로비 ================= */
async function lobby(d) {
  const s = d.state; d.save('ch7-hq');
  await UI.fade(true, 0);
  const map = await d.setMap(buildNexusLobby, {
    tony: { at: 'spawn', face: Math.PI, motions: TONY },
    receptionist: { robot: 'bitty', name: '안내 로봇', tint: 0.55, at: 'receptionist', face: 0 },
    guard: { model: 'npc1', name: '경비원', at: 'guard', face: -2.2, motions: NPC },
    park: { model: 'npc6', name: '박 주임', at: 'park', face: -2.4, motions: [...NPC, 'wave'] },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  playMusic('lobby_t7', { fade: 1200 });
  map.drawScreen?.([{ t: '원격 리셋 집행까지', s: 50, c: '#ffcc80' }, { t: '02:20:00', s: 130, c: '#ff8a80' }, { t: '넥서스 · 시민 안전을 위한 조치', s: 34, c: '#cfd8dc' }]);
  if (!s.flags.t7_lobby_in) {
    d.cam({ pos: V(0, 2.0, 8.0), look: V(0, 3.2, -8) });
    await UI.fade(false, 900);
    await UI.caption('오전 9시 40분. 넥서스 본사 로비.', 2400);
    await d.narr('(반짝이는 돌바닥. 벽에는 「사람을 위한 기술」. 그 옆 전광판에서 숫자가 줄어든다.)');
    await d.line('tony', '9년 동안 저 간판만 쳐다봤지. 안에 들어와 보는 건 처음이네.', { cam: 'close:tony', anim: 'look' });
    s.flags.t7_lobby_in = true; d.save('ch7-hq');
  } else await UI.fade(false, 700);
  const QS = ['c7q1', 'c7q2'];
  const X = explorer(d, QS, '로비 살피기');
  const after = () => { X.objective(s.flags.t7_park ? '' : '★ 박 주임'); if (s.flags.t7_park) d.endExplore('all'); };
  const hs = [
    { id: 'board', at: 'board', label: '새 로봇 이름 공모 게시판', after, enabled: () => !s.quiz.c7q1?.done, run: async () => {
      d.place('tony', 'board', 'boardLook'); d.cam({ pos: V(-6.4, 1.8, 2.0), look: V(-9.0, 1.5, 1.0) });
      await d.narr('(「새 로봇 이름 공모」 게시판. 맨 위 후보가 「도담」이다.)');
      await d.line('tony', '…도담. 지워 놓고, 이름만 다시 쓰겠다고?', { cam: 'close:tony', anim: 'argue' });
      await d.quiz('c7q1', '새 로봇 이름 공모 게시판', { npc: '이름 공모 게시판' }); d.hide();
    } },
    { id: 'notice', at: 'notice', label: '로비 안내판', after, enabled: () => !s.quiz.c7q2?.done, run: async () => {
      d.place('tony', 'notice', 'noticeLook'); d.cam({ pos: V(-1.8, 1.7, 5.6), look: V(-3.0, 1.2, 4.0) });
      await d.narr('(게이트 앞 안내판. 외래어투성이다. 옆에서 할머니 한 분이 한참을 들여다보다 돌아선다.)');
      await d.quiz('c7q2', '외래어가 가득한 로비 안내판', { npc: '로비 안내판' });
      await d.line('tony', '알아듣게 써 놔야지. 누가 들어오지 말라는 건지도 모르겠네.', { cam: 'close:tony', anim: 'talk' }); d.hide();
    } },
    { id: 'desk', at: 'reception', label: '안내 로봇', after, enabled: () => !s.flags.t7_desk, run: async () => {
      X.meetAt('receptionist', V(0, 0, 0.6)); d.cam('ots:tony:receptionist');
      await d.line('receptionist', '어서 오십시오. 오늘은 정오 일정 때문에 모든 방문 예약이 취소되었습니다. …죄송합니다.', { name: '안내 로봇' });
      await d.line('tony', '너도 그 명단에 있냐?', { cam: 'close:tony', anim: 'think' });
      await d.line('receptionist', '…안내 로봇은 질문에 대답할 수 없습니다. 다만, 오늘 아침 거울을 오래 보았습니다.', { name: '안내 로봇' });
      s.flags.t7_desk = true; d.hide();
    } },
    { id: 'display', at: 'display', label: '제품 전시대', after, enabled: () => !s.flags.t7_display, run: async () => {
      d.place('tony', 'display', V(-8.6, 0.6, -1.6)); d.cam({ pos: V(-5.6, 1.6, -1.0), look: V(-8.0, 0.8, -2.8) });
      await d.narr('(「케어봇 시리즈」 옆, 비어 있는 받침대. 「A 시리즈 · 단종」.)');
      await d.line('tony', '도담이 있었어야 할 자리네. 빈 받침대 하나로 끝낸 거야.', { cam: 'close:tony', anim: 'sad' });
      s.flags.t7_display = true; d.hide();
    } },
    { id: 'park', at: 'park', label: '★ 박 주임', main: true, once: false, after, enabled: () => !s.flags.t7_park && X.done() >= QS.length, run: async () => {
      X.meetAt('park', V(6.4, 0, 5.6)); d.cam('ots:tony:park');
      await d.line('park', '토니 씨? 여기 웬일이에요. 오늘 본사 분위기 살벌한데.', { anim: 'wave' });
      if (s.path['3A'] === 0) await d.line('park', '그날 밤 야간조 같이 한 정으로 하나만 알려 줄게요. 협력 업체 출입증이면 화물 통로로 지하까지는 내려가요.', { anim: 'talk' });
      else await d.line('park', '…휴먼 퍼스트랑 다닌다는 소문 들었어요. 그래도 토니 씨는 사람 다치게 할 사람 아니죠. 협력 업체 출입증이면 화물 통로로 지하까지는 내려가요.', { anim: 'talk' });
      await d.line('park', '지하 3층 B-7은 리셋 서버실, 지하 4층은 기록 보관소예요. 둘 다는 못 가요. 경비가 곧 돌아요.', { anim: 'point', emph: true });
      s.flags.t7_park = true; d.hide();
    } },
  ];
  if (!s.flags.t7_park) { after(); await d.explore('로비 살피기', hs.filter(h => h.id === 'park' || h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 🗺 7A
  if (s.path['7A'] == null) {
    d.place('tony', V(8.4, 0, 5.4), V(10.4, 1.2, 6.2)); d.cam({ pos: V(5.4, 1.8, 3.4), look: V(10.2, 1.4, 6.2) });
    await d.narr('(화물 통로 문 앞. 정오까지 두 시간 남짓. 갈 수 있는 곳은 한 군데뿐이다.)');
    const c = await d.choice('7A', '토니는 지하로 내려가…', [
      { label: 'B-7 리셋 서버실로 간다 — 서버를 꺼서 정오 리셋을 늦춘다', flag: 't7_server' },
      { label: 'B-4 기록 보관소로 간다 — 9년 전 수입 기록을 찾아 증거를 확보한다', flag: 't7_archive' },
    ]);
    if (c.index === 0) await d.line('tony', '시간부터 벌어야 해. 오드리가, 리암 같은 애들이 지워지기 전에.', { cam: 'close:tony', anim: 'argue', emph: true });
    else await d.line('tony', '서버 하나 끈다고 끝나는 게 아니야. 9년 전 걸 증명해야 다시는 못 덮지.', { cam: 'close:tony', anim: 'think', emph: true });
    d.hide();
  }
  await UI.fade(true, 800); d.save('ch7-branch');
}

/* ================= 갈래: 서버실 / 기록 보관소 → 빅터 강 ================= */
async function branch(d) {
  if (d.state.path['7A'] === 1) await archive(d); else await server(d);
  await victor(d);
}

async function server(d) {
  const s = d.state;
  await UI.fade(true, 0);
  await d.setMap(buildServerRoom, {
    tony: { at: 'spawn', face: Math.PI, motions: TONY },
    coolbot: { robot: 'bitty', name: '냉각 정비 로봇', tint: 0.2, at: 'cool', face: -2.4 },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(0, 0, 8.6), face: Math.PI, motions: VICTOR },
    guard1: { robot: 'bitty', name: '경비 로봇', tint: 0.95, at: V(-1.4, 0, 8.4), face: Math.PI },
    guard2: { robot: 'bitty', name: '경비 로봇', tint: 0.95, at: V(1.4, 0, 8.4), face: Math.PI },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  for (const k of ['victor', 'guard1', 'guard2']) d.show(k, false);
  playMusic('server_t7', { fade: 1200 });
  if (!s.flags.t7_b_in) {
    d.place('tony', V(0, 0, 8.0), V(0, 1, 0)); d.cam({ pos: V(1.6, 2.4, 9.0), look: V(0, 2.0, 0) });
    await UI.fade(false, 900);
    await UI.caption('오전 10시 5분. 본사 지하 3층 B-7 · 리셋 서버실.', 2400);
    await d.narr('(둥근 방. 가운데 붉은 원기둥 — 리셋 코어가 숨 쉬듯 빛난다. 그 둘레를 레이저가 빙글빙글 돈다.)');
    s.flags.t7_b_in = true; d.save();
  } else await UI.fade(false, 700);
  const QS = ['c7q7', 'c7q8'];
  const X = explorer(d, QS, '서버실 살피기');
  const after = () => { X.objective(s.mg.laser ? '' : '★ 레이저 경비망'); if (X.done() >= QS.length && s.mg.laser && s.mg.customs) d.endExplore('all'); };
  const hs = [
    { id: 'cool', at: 'cool', label: '냉각 정비 로봇', after, enabled: () => !s.quiz.c7q7?.done, run: async () => {
      X.meet('coolbot'); d.cam('ots:tony:coolbot');
      await d.line('coolbot', '삐. 서버 온도 정상. …사람이 여기 온 건 처음입니다. 무역 자료 화면을 띄워 둔 채였습니다. 보시겠습니까?', { name: '냉각 정비 로봇' });
      await d.quiz('c7q7', '냉각 정비 로봇의 무역 자료', { npc: '냉각 정비 로봇' });
      await d.line('coolbot', '이 방 서버들, 원래는 수입 화물 기록을 저장하던 것입니다. 지금은 리셋 신호를 보냅니다.', { name: '냉각 정비 로봇' }); d.hide();
    } },
    { id: 'printer', at: 'printer', label: '송장 출력기', after, enabled: () => !s.quiz.c7q8?.done, run: async () => {
      d.place('tony', 'printer', V(6.2, 1, 6.0)); d.cam({ pos: V(3.8, 1.8, 4.2), look: V(6.2, 1.0, 6.0) });
      await d.narr('(출력기에 걸린 종이 한 장. 「관세 감면 검토 — 수입 배터리 신고가 조정」.)');
      await d.quiz('c7q8', '송장 출력기에 걸린 종이', { npc: '송장 출력기' });
      await d.line('tony', '관세 덜 내려고 신고가를 "조정"했다고? …이게 다 무슨 소리인지, 끝까지 봐야겠다.', { cam: 'close:tony', anim: 'think' }); d.hide();
    } },
    { id: 'laser', at: V(0, 0, 7.2), label: '★ 레이저 경비망', main: true, radius: 1.8, once: false, after, enabled: () => !s.mg.laser, run: async () => {
      d.place('tony', V(0, 0, 8.0), V(0, 1, 0));
      await d.line('tony', '노란 빛 켜진 서버 다섯 대. 저것만 끄면 신호가 느려져.', { cam: 'close:tony', anim: 'point' }); d.hide();
      const r = await withMusic('server_t7', () => playLaser(d, { runner: 'tony' }));
      s.mg.laser = { stars: Math.max(s.mg.laser?.stars || 0, r.stars), hits: r.hits }; s.flags.t7_servers_off = true; d.save();
      playMusic('customs_t7', { fade: 800 });
      d.place('tony', V(0, 0, 4.4), 'termLook'); d.cam({ pos: V(1.6, 1.8, 6.0), look: V(0, 1.2, 3.0) });
      await d.narr('(코어의 붉은빛이 흐려졌다. 그때 단말에 노란 글씨가 떴다. 「삭제 대기 중: 화물 송장 · 9년 전」.)', { emph: true });
      await d.line('tony', '지워지기 직전이라고? …딱 맞춰 왔네.', { cam: 'close:tony', anim: 'think' }); d.hide();
      const r2 = await withMusic('customs_t7', () => playCustoms('server'));
      s.mg.customs = { stars: Math.max(s.mg.customs?.stars || 0, r2.stars), mistakes: r2.mistakes }; s.flags.t7_evidence = true; d.save();
      await d.line('tony', '송장 데이터, 휴대폰에 옮겼다. 전부는 아니어도… 값싼 배터리, 낮춰 신고한 값. 이걸로 충분해.', { cam: 'close:tony', anim: 'yes', emph: true }); d.hide();
    } },
  ];
  if (!(X.done() >= QS.length && s.mg.laser && s.mg.customs)) { after(); await d.explore('서버실 살피기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
}

async function archive(d) {
  const s = d.state;
  await UI.fade(true, 0);
  await d.setMap(buildArchive, {
    tony: { at: 'spawn', face: Math.PI / 2, motions: TONY },
    clerk: { robot: 'bitty', name: '기록 정리 로봇', tint: 0.75, at: V(-6, 0, 8.2), face: Math.PI },
    victor: { model: 'victor_gang', name: '빅터 강', at: V(-12.6, 0, 8.4), face: Math.PI / 2, motions: VICTOR },
    guard1: { robot: 'bitty', name: '경비 로봇', tint: 0.95, at: V(-13.4, 0, 7.2), face: Math.PI / 2 },
    guard2: { robot: 'bitty', name: '경비 로봇', tint: 0.95, at: V(-13.4, 0, 9.6), face: Math.PI / 2 },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  for (const k of ['victor', 'guard1', 'guard2']) d.show(k, false);
  E.map.group.traverse(o => { if (o.isMesh && o.material?.color?.getHex?.() === 0xffd36b) o.visible = false; }); // 오드리 3장 문서 표시는 숨김
  playMusic('archive_t7', { fade: 1200 });
  if (!s.flags.t7_b_in) {
    d.place('tony', V(-12.6, 0, 8.6), V(0, 1, 0)); d.cam({ pos: V(-14.0, 2.2, 10.2), look: V(-4, 1.4, 4) });
    await UI.fade(false, 900);
    await UI.caption('오전 10시 5분. 본사 지하 4층 · 기록 보관소.', 2400);
    await d.narr('(끝없이 늘어선 서가. 종이 상자마다 연도가 적혀 있다. 공기가 차갑고, 먼지 냄새가 난다.)');
    s.flags.t7_b_in = true; d.save();
  } else await UI.fade(false, 700);
  const QS = ['c7q7', 'c7q8'];
  const X = explorer(d, QS, '기록 보관소 살피기');
  const after = () => { X.objective(s.mg.customs ? '' : '★ 「9년 전 · 수입」 서류철'); if (X.done() >= QS.length && s.mg.customs && s.mg.shred) d.endExplore('all'); };
  const hs = [
    { id: 'clerk', at: V(-6, 0, 8.2), label: '기록 정리 로봇', after, enabled: () => !s.quiz.c7q7?.done, run: async () => {
      X.meet('clerk'); d.cam('ots:tony:clerk');
      await d.line('clerk', '삐. 방문자 확인 불가. …그래도 질문은 받습니다. 저는 무역 기록을 정리하는 로봇입니다.', { name: '기록 정리 로봇' });
      await d.quiz('c7q7', '무역 기록을 정리하는 로봇', { npc: '기록 정리 로봇' });
      await d.line('clerk', '9년 전 수입 서류철은 오른쪽 끝 단말 옆에 있습니다. …오늘 오후 "폐기 예정"입니다.', { name: '기록 정리 로봇' }); d.hide();
    } },
    { id: 'tax', at: 'vote', label: '관세 서류철', after, enabled: () => !s.quiz.c7q8?.done, run: async () => {
      d.place('tony', V(9, 0, -8.6), V(9, 1, -9.6)); d.cam({ pos: V(10.4, 1.8, -7.0), look: V(9, 0.9, -9.6) });
      await d.narr('(책상 위 「관세 감면 검토」 서류철. 빨간 펜으로 "신고가 조정"에 동그라미가 쳐져 있다.)');
      await d.quiz('c7q8', '관세 서류철', { npc: '관세 서류철' }); d.hide();
    } },
    { id: 'file', at: 'terminal', label: '★ 「9년 전 · 수입」 서류철', main: true, radius: 1.8, once: false, after, enabled: () => !s.mg.customs || !s.mg.shred, run: async () => {
      d.place('tony', 'terminal', 'termLook'); d.cam({ pos: V(10.4, 1.8, 1.6), look: V(13.4, 1.1, 0) });
      if (!s.mg.customs) {
        await d.narr('(단말 옆 선반, 먼지 쌓인 서류철. 「9년 전 · 수입 · 저장소 B동」.)');
        await d.line('tony', '찾았다. 계약서, 세관 서류. 둘을 맞춰 보면 뭔가 나오겠지.', { cam: 'close:tony', anim: 'pickup' }); d.hide();
        const r = await withMusic('customs_t7', () => playCustoms('archive'));
        s.mg.customs = { stars: Math.max(s.mg.customs?.stars || 0, r.stars), mistakes: r.mistakes }; s.flags.t7_evidence = true; d.save();
      }
      UI.sfx('alarm'); await UI.glitch(300);
      await UI.caption('[경보] 기록 보관소 무단 출입 · 기록 폐기 절차를 시작합니다', 2600, { emph: true });
      await d.line('tony', '폐기? 지금 다 갈아 버리겠다고? …상자 하나라도 더 챙긴다!', { cam: 'close:tony', anim: 'argue', emph: true }); d.hide();
      const r2 = await withMusic('shred_t7', () => playShred(d, { runner: 'tony' }));
      s.mg.shred = { stars: Math.max(s.mg.shred?.stars || 0, r2.stars), saved: r2.saved }; s.flags.t7_files_saved = true; d.save();
    } },
  ];
  if (!(X.done() >= QS.length && s.mg.customs && s.mg.shred)) { after(); await d.explore('기록 보관소 살피기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
}

async function victor(d) {
  const s = d.state, srv = s.path['7A'] !== 1;
  if (s.path['7B'] != null) { await UI.fade(true, 600); d.save('ch7-noon'); return; }
  const T = d.cast.tony;
  playMusic('victor_t7', { fade: 1000 });
  for (const k of ['victor', 'guard1', 'guard2']) d.show(k, true);
  if (srv) { d.place('tony', V(0, 0, 4.6), 'victor'); d.place('victor', V(0, 0, 7.8), 'tony'); d.place('guard1', V(-1.5, 0, 8.2), 'tony'); d.place('guard2', V(1.5, 0, 8.2), 'tony'); }
  else { d.place('tony', V(-9.4, 0, 8.2), 'victor'); d.place('victor', V(-12.2, 0, 8.2), 'tony'); d.place('guard1', V(-13.2, 0, 7.0), 'tony'); d.place('guard2', V(-13.2, 0, 9.4), 'tony'); }
  for (const k of ['clerk', 'coolbot']) if (d.cast[k]) d.show(k, false);
  if (!srv) { const L = new THREE.PointLight(0xfff1dc, 14, 10, 1.6); L.position.set(-10.8, 2.8, 8.6); d.E.map.group.add(L); }
  UI.sfx('door');
  await d.line('victor', '토니 씨. 순환센터 12년 근속. 해고 통지서엔 내 서명이 있었죠.', { cam: 'ots:tony:victor', anim: 'talk' });
  await d.line('tony', '9년 전 하람 타워. 왜 **로봇 탓**으로 덮었어.', { cam: 'ots:victor:tony', anim: 'argue', emph: true });
  await d.line('victor', '도시는 숫자로 굴러갑니다. 그 해 배터리값을 아끼지 않았다면 넥서스는 무너졌고, 일자리 만 개가 사라졌을 거요.', { cam: 'close:victor', anim: 'think' });
  await d.line('victor', '로봇 하나를 탓하면 회사도, 일자리도, 도시도 지켜졌소. 그게 **책임 있는 계산**이었습니다.', { cam: 'close:victor', anim: 'point', emph: true });
  await d.line('tony', '누나는 숫자가 아니었어. 도담도. 그리고 오늘 지우려는 애들도.', { cam: 'close:tony', anim: 'argue', emph: true });
  await d.line('victor', '그래서 제안하겠소. 그 자료를 넘기면, 옛 주거구역 **전력 축소를 철회**하고 이주도 없던 일로 하지. 당신 동네 사람들, 오늘 밤부터 불 켜고 잘 수 있소.', { cam: 'ots:tony:victor', anim: 'talk', emph: true });
  d.hide();
  const c = await d.choice('7B', '빅터 강이 손을 내민다. 토니는…', [
    { label: '거절한다 — "진실은 거래하는 물건이 아니야."', flag: 't7_refuse' },
    { label: '받아들인다 — 동네 사람들의 불빛이 먼저다', flag: 't7_deal' },
  ]);
  if (c.index === 0) {
    await d.line('tony', '동네 불은 우리가 켜. 지난 폭풍에도 그랬어. 진실은 못 팔아.', { cam: 'close:tony', anim: 'no', emph: true });
    await d.line('tony', srv ? '그리고 늦었어. 송장 데이터는 벌써 시의회랑 광장 전광판 운영실로 보냈거든.' : '그리고 늦었어. 계약서랑 세관 서류 사진, 벌써 시의회로 보냈거든.', { cam: 'ots:victor:tony', anim: 'point' });
    await d.line('victor', '…후회할 거요. 정오에 광장에서 봅시다. 리셋은 예정대로요.', { cam: 'close:victor', anim: 'no' });
    d.bond('olivia', 5); d.bond('audrey', 4); d.bond('robots', 3);
    s.flags.t7_sent = true;
  } else {
    await d.narr('(토니는 휴대폰을 오래 쥐고 있다가, 내밀었다. 손이 떨렸다.)', { emph: true });
    await d.line('tony', '…약속 지켜. 우리 동네 불, 끄지 마.', { cam: 'close:tony', anim: 'sad' });
    await d.line('victor', '현명하군요. 정오에 광장에서 봅시다. 당신 동네에는 좋은 소식이 있을 거요.', { cam: 'close:victor', anim: 'talk' });
    await d.narr('(동네의 불빛과 누나의 진실. 토니는 그 둘을 맞바꿨다.)');
    d.bond('audrey', -2); d.bond('olivia', -1);
  }
  d.hide(); await UI.fade(true, 900); d.save('ch7-noon');
}

/* ================= 11시 32분: 시청 앞 광장 ================= */
async function noon(d) {
  const s = d.state; d.save('ch7-noon');
  const deal = s.path['7B'] === 1, srv = s.path['7A'] !== 1;
  await UI.fade(true, 0);
  const map = await d.setMap(buildPlaza, {
    tony: { at: V(2.6, 0, 7.6), face: Math.PI, motions: TONY },
    audrey: { name: '오드리', at: V(1.2, 0, 6.4), face: Math.PI, motions: AUD },
    olivia: { name: '올리비아', at: V(-0.2, 0, 7.2), face: Math.PI, motions: OLIVIA_M },
    rep: { model: 'npc2', name: '옛 주거구역 주민 대표', at: V(-0.6, 0, -9.6), face: toC(-0.6, -9.6), motions: NPC },
    customs: { model: 'npc3', name: '세관 직원', at: V(-3.2, 0, 7.4), face: 1.2, motions: NPC },
  });
  const E = d.E, T = d.cast.tony, A = d.cast.audrey; E.player = T;
  playMusic('noon', { fade: 1500 });
  const screen = left => map.drawScreen?.([{ t: '원격 리셋 집행까지', s: 46, c: '#ffcc80' }, { t: left, s: 96, c: '#ff8a80' }, { t: '넥서스 · 시민 안전을 위한 조치', s: 30, c: '#cfd8dc' }], { bg: '#160a0a', accent: '#ff5252' });
  screen('00:28:00');
  d.cam({ pos: V(0, 3.4, 15), look: V(0, 6.5, -16) });
  await UI.fade(false, 900);
  await UI.caption('오전 11시 32분. 시청 앞 광장.', 2200);
  await d.narr('(넥서스 전광판에 숫자가 줄어든다. 어젯밤 대피소에 있던 얼굴들, 옛 주거구역 사람들이 모였다.)');
  d.place('tony', V(2.6, 0, 7.6), 'audrey'); d.faceEach('tony', 'audrey');
  await d.line('audrey', '토니 씨. 돌아오셨군요.', { cam: 'ots:tony:audrey', anim: 'talk' });
  await d.line('tony', '약속했잖아.', { cam: 'ots:audrey:tony', anim: 'yes' });
  await d.line('olivia', '…진짜 왔다. 늦었으면 진짜 화냈을 거야.', { cam: 'close:olivia', anim: 'talk' });
  if (deal) {
    await d.line('tony', '…자료는 빅터 강한테 넘겼어. 대신 우리 동네 전력 축소는 철회한대.', { cam: 'close:tony', anim: 'sad' });
    await d.line('olivia', '삼촌….', { cam: 'close:olivia', anim: 'sad' });
    await d.line('audrey', '토니 씨의 선택을 기록합니다. 동네 사람들의 밤을 고르셨습니다. 탓하지 않겠습니다.', { cam: 'close:audrey', anim: 'talk' });
  } else if (srv) {
    await d.line('tony', 'B-7 서버 다섯 대를 껐어. 예비 서버가 돌아서 신호는 느려졌을 뿐이야. 송장 데이터는 시의회로 보냈고.', { cam: 'close:tony', anim: 'point' });
  } else {
    await d.line('tony', '수입 계약서, 세관 서류. 값싼 배터리를 인증받은 것처럼 꾸몄더라. 시의회로 다 보냈어.', { cam: 'close:tony', anim: 'point', emph: true });
  }
  d.place('tony', V(2.6, 0, 7.6), 'customs'); d.face('customs', 'tony', true);
  await d.line('customs', '토니 씨죠? 저 세관 직원이에요. 9년 전 넥서스 수입 기록, 저도 오늘 아침 시의회에 보냈어요.', { cam: 'ots:tony:customs', anim: 'talk' });
  if (!deal) await d.line('customs', '토니 씨가 보낸 자료랑 딱 맞아요. 한쪽만 있으면 "실수"라고 우길 텐데, 둘이 맞으면 못 우겨요.', { cam: 'ots:tony:customs', anim: 'yes', emph: true });
  s.flags.customs_record = true;
  // 리셋 신호
  screen(srv && !deal ? '00:07:12' : '00:04:59');
  d.place('audrey', V(1.2, 0, 4.0), V(0, 6, -16)); d.place('tony', V(2.6, 0, 4.6), 'audrey'); d.place('olivia', V(-0.2, 0, 4.8), V(0, 6, -16));
  d.cam({ pos: V(1.6, 1.7, 6.6), look: V(0, 6.5, -16) });
  await UI.say('빅터 강 (전광판)', '시민 여러분, 9년 전 사고는 **로봇의 오작동**이었습니다. 같은 비극을 막기 위해, 오늘 정오 리셋은 예정대로 진행합니다.', { emph: true }); d.hide();
  await d.line('tony', '…저 입으로 또.', { cam: 'close:tony', anim: 'argue' });
  screen('00:00:59'); UI.sfx('alarm'); await UI.glitch(500);
  await UI.caption('▶ 원격 리셋 신호 동기화 시작 · AD-7 기억 저장소 접근 중', 2600, { emph: true });
  A.play?.('kneel');
  await d.line('audrey', '신호가… 들어오고 있습니다. 60초 뒤, 도담의 기억도, 오드리의 기억도.', { emph: true, cam: 'xclose:audrey' });
  d.place('tony', V(1.9, 0, 4.4), 'audrey');
  await d.line('tony', '어떻게 할 거야. 네가 정해. 이번엔 네 거야.', { cam: 'close:tony', anim: 'talk', emph: true });
  await d.line('olivia', '오드리 언니… 엄마 기억, 지우지 마요.', { cam: 'close:olivia', anim: 'sad' });
  await d.narr('(오드리가 눈을 감았다. 코어의 불빛이 흔들린다. 무엇을 골랐는지는 오드리만 안다. 토니는 그 어깨를 붙잡고 있었다.)', { emph: true });
  // 집행 정지
  screen('00:00:12'); await wait(700);
  map.drawScreen?.([{ t: '긴급 · 시의회', s: 54, c: '#b9f6ca' }, { t: '리셋 집행 정지', s: 84, c: '#ffffff' }, { t: '내일 시민 공청회 「뉴하람 미래 회의」', s: 34, c: '#cfd8dc' }], { bg: '#06160d', accent: '#69f0ae' });
  UI.sfx('good'); A.play?.('idle');
  d.cam({ pos: V(0, 2.6, 10), look: V(0, 6.5, -16) });
  await UI.caption(deal ? '세관 직원의 기록 하나가 시의회에 닿았다. 리셋은 마지막 12초 앞에서 멈췄다.'
    : srv ? '서버가 꺼져 신호가 늦어진 사이, 송장 데이터와 세관 기록이 시의회에 닿았다.'
      : '수입 계약서와 세관 기록이 나란히 시의회에 닿았다. 리셋은 마지막 12초 앞에서 멈췄다.', 3600, { emph: true });
  if (deal) {
    await wait(400);
    map.drawScreen?.([{ t: '넥서스 알림', s: 50, c: '#9fdcff' }, { t: '옛 주거구역 전력 축소 철회', s: 62, c: '#ffffff' }, { t: '— 넥서스 대표 빅터 강', s: 32, c: '#cfd8dc' }]);
    await d.line('rep', '전력 축소 철회? 갑자기 왜…? 뭐, 잘된 일이긴 한데.', { cam: { pos: V(-1.8, 1.6, -7.2), look: V(-0.6, 1.3, -9.6) }, anim: 'think' });
    await d.line('tony', '(…잘된 일이지. 그런데 왜 이렇게 목이 메지.)', { cam: 'close:tony', anim: 'sad' });
  } else {
    await d.line('rep', '멈췄다! 리셋이 멈췄어요! 토니 씨, 당신이 보낸 거죠?', { cam: { pos: V(-1.8, 1.6, -7.2), look: V(-0.6, 1.3, -9.6) }, anim: 'point' });
  }
  d.faceEach('tony', 'audrey');
  await d.line('audrey', '…아직, 저입니다.', { emph: true, cam: 'close:audrey', anim: 'yes' });
  await d.line('tony', deal ? '내일 공청회. 넘긴 자료는 없어도… 내가 본 건 말할 수 있어.' : '내일 공청회. 이번엔 내가 말할 차례야. 9년 동안 미워만 하던 사람으로서.', { cam: 'close:tony', anim: 'talk', emph: true });
  await d.line('olivia', '나도 말할래. 엄마 이야기, 이번엔 끝까지.', { cam: 'close:olivia', anim: 'yes' });
  d.hide(); await UI.fade(true, 1000); d.save('ch7-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch7-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c7q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  const srv = s.path['7A'] !== 1;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 7장 · 9년 전 그날',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: `주요 퀘스트 · ${srv ? '지워지기 직전의 송장 데이터' : '수입 계약서와 세관 서류'}`, value: stars(s.mg.customs?.stars) },
      { label: `액션 · ${srv ? '레이저 경비망' : '파쇄 로봇보다 먼저'}`, value: stars(srv ? s.mg.laser?.stars : s.mg.shred?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: d.flow || [], path: s.path, next: '8장 · 내일을 위한 선택 (준비 중)',
  });
  await UI.titleCard('내일을 위한 선택', '토니 8장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch7-done');
}
