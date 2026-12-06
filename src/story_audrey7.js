// 오드리 · 7장 「9년 전 그날」
// 흐름: 월요일 새벽 토니 수리점(문항 2 · ▶7A 함께 볼까) → 액션 「기억 터널」 → 주요 퀘스트 「기억 조각 전개도」 → 진실(기억 재생)
//       → 하람 타워 화재 현장: 걷기만 하는 조용한 구간 → 추모비(▶7B 올리비아의 물음) → 조사 현장 문항 6
//       → 정오 직전 시청 앞 광장(문항 2) → 원격 리셋 신호(▶7C 기억을 지킨다 / 맡긴다) → 리셋 집행 정지, 내일 공청회 → 결산
import { THREE } from './engine.js';
import { buildWorkshop } from './maps4.js';
import { buildPlaza } from './maps5.js';
import { buildRuins } from './maps7.js';
import * as UI from './ui.js';
import { playMusic, withMusic, playAmbience } from './audio.js';
import { playMemRun } from './mg_memrun.js';
import { playMemNet } from './mg_memnet.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad'];
const TONY = ['idle', 'walk', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'point', 'look'];
const OLIVIA = ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const toC = (x, z) => Math.atan2(-x, -z);

// 진실: 도담의 기억 전체 (화재는 직접 보여 주지 않음 — 빛·실루엣·끊기는 말)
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

export const AUDREY_FLOW_7 = [
  { id: '7A', label: '기억을 열기 전에', options: [{ label: '함께 본다' }, { label: '혼자 먼저 본다' }] },
  { id: '7B', label: '"엄마는 무서웠을까요?"', options: [{ label: '있는 그대로 말한다' }, { label: '무섭지 않았다고 말한다' }] },
  { id: '7C', label: '정오의 리셋 신호', options: [{ label: '기억을 지킨다' }, { label: '기억을 맡긴다' }] },
];
export const CH7_SCENES = ['ch7-start', 'ch7-ruins', 'ch7-noon', 'ch7-summary', 'ch7-done'];

export async function chapter7(d) {
  const s = d.state;
  s.bonds.olivia ??= 0; s.mg ??= {};
  if (s.flags.met_olivia || s.bonds.olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch6-done' || s.scene === 'ch7-start') await ch7Start(d);
  if (s.scene === 'ch7-ruins') await ch7Ruins(d);
  if (s.scene === 'ch7-noon') await ch7Noon(d);
  if (s.scene === 'ch7-summary') await ch7Summary(d);
}
const bittyHere = s => !!(s.flags.ch5_with_bitty || s.flags.carried_bitty);

function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meetAt = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const look = (pos, tgt, cam) => { d.place('audrey', pos, tgt); d.cam(cam); };
  return { done, objective, meetAt, look };
}

/* ================= 새벽: 토니 수리점 ================= */
async function ch7Start(d) {
  const s = d.state;
  if (s.scene !== 'ch7-start') { s.chapterStart = { ...s.bonds }; }
  d.save('ch7-start');
  const cast = {
    audrey: { at: V(0.2, 0, 0.6), face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: 'tony', face: 0.6, motions: TONY },
    olivia: { name: '올리비아', at: V(2.2, 0, 1.6), face: -2.2, motions: OLIVIA },
  };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(-1.4, 0, 1.8), face: 2.4 };
  await d.setMap(() => buildWorkshop({ mode: 'dawn' }), cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  if (!s.flags.ch7_in) {
    await UI.fade(true, 0); await UI.titleCard('9년 전 그날', '7장'); await UI.fade(false, 900);
    await UI.caption('월요일 새벽 5시 40분. 토니 수리점.', 2200);
    d.cam({ pos: V(1.6, 1.6, 2.8), look: V(-1.6, 1.0, -2.4) });
    await d.narr('(비가 그쳤다. 유리문 너머로 푸른 새벽빛이 스며든다. 작업대 위 라디오가 같은 말을 되풀이한다.)');
    await UI.say('라디오', '넥서스는 오늘 **정오**, 감정 패턴이 확인된 휴머노이드 전체에 원격 리셋을 집행한다고 밝혔습니다…', { emph: true }); d.hide();
    if (s.flags.shared_core) await d.line('tony', '밤새 네 배터리 붙잡고 있었다. 27 %에서 겨우 61 %까지 올렸어. 다시는 그런 짓 하지 마.', { cam: 'close:tony', anim: 'argue' });
    else await d.line('tony', '발전기 고친 손이 아직도 떨리네. …일어났어?', { cam: 'close:tony', anim: 'talk' });
    await d.line('tony', '정오까지 여섯 시간. 그 전에 네 코어에 남은 기억을 **끝까지** 열어 봐야 해. 증거가 되든, 아니든.', { emph: true, cam: 'ots:audrey:tony', anim: 'point' });
    await d.line('tony', '돌봄 로봇 진단 단자를 고쳐 놨다. 누나가 쓰던 거야. 작업대에 있어.', { anim: 'think' });
    s.flags.ch7_in = true; d.save('ch7-start');
  } else await UI.fade(false, 700);

  const QS = ['c7q3', 'c7q4'];
  const X = explorer(d, QS, '기억을 열기 전에');
  const after = () => { X.objective(s.flags.ch7_dived ? '' : '★ 진단 단자'); if (X.done() >= QS.length && s.flags.ch7_dived) d.endExplore('all'); };
  const hs = [
    { id: 'diary', at: V(-2.2, 0, -2.4), label: '엘라의 일기장', after, enabled: () => !s.quiz.c7q3?.done, run: async () => {
      X.meetAt('tony', V(-1.6, 0, -1.6)); d.cam('ots:audrey:tony');
      await d.line('tony', '2층 상자에서 찾았다. 누나 일기장이야. 시를 자주 썼거든. 올리비아 태어나고 나서 특히.', { anim: 'sad' });
      await d.quiz('c7q3', '엘라의 일기장 속 시');
      await d.line('tony', '누나는… 말 대신 이런 걸로 마음을 남겼어.', { cam: 'close:tony', anim: 'think' }); d.hide();
    } },
    { id: 'note', at: V(2.2, 0, 1.0), label: s.flags.met_olivia ? '올리비아' : '계단의 공책', after, enabled: () => !s.quiz.c7q4?.done, run: async () => {
      if (s.flags.met_olivia) { X.meetAt('olivia', V(1.0, 0, 1.0)); d.cam('ots:audrey:olivia'); await d.line('olivia', '잠이 안 와서… 국어 숙제했어요. 이야기 바꿔 쓰기. 근데 자꾸 엄마 이야기로 쓰게 돼요.', { anim: 'sad' }); }
      else { X.look(V(2.0, 0, 1.4), V(3.6, 0.6, 2.4), { pos: V(1.2, 1.5, 0.6), look: V(3.6, 0.6, 2.4) }); await d.narr('(계단에 공책 한 권이 펼쳐져 있다. 「이야기 바꿔 쓰기」 — 삐뚤빼뚤한 글씨.)'); }
      await d.quiz('c7q4', '이야기 바꿔 쓰기 공책');
      if (s.flags.met_olivia) await d.line('olivia', '바꿔 쓰면… 다른 끝이 될 수도 있잖아요. 그래서 자꾸 쓰게 돼요.', { cam: 'close:olivia', anim: 'look' }); d.hide();
    } },
    { id: 'rec', at: 'rec', label: '★ 진단 단자에 연결', main: true, radius: 1.8, after, enabled: () => !s.flags.ch7_dived, run: async () => { await dive(d); d.hide(); } },
  ];
  if (X.done() < QS.length || !s.flags.ch7_dived) { X.objective(s.flags.ch7_dived ? '' : '★ 진단 단자'); await d.explore('기억을 열기 전에', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 다음: 화재 현장으로
  d.place('audrey', V(0.4, 0, 2.6), V(0, 1, 5));
  d.cam({ pos: V(-1.2, 1.7, -0.6), look: V(0.2, 1.3, 3.2) });
  if (s.flags.met_olivia) await d.line('olivia', '…엄마가 있던 곳에 가 보고 싶어요. 지금, 해 뜰 때.', { emph: true, anim: 'look' });
  else await d.line('tony', '하람 타워 자리에 가 보자. 아직 조사 천막이 있을 거야.', { anim: 'talk' });
  await d.line('tony', '…그래. 가자. 정오 전에.', { cam: 'close:tony', anim: 'yes' });
  d.hide(); await UI.fade(true, 900); d.save('ch7-ruins');
}

async function dive(d) {
  const s = d.state, E = d.E, A = d.cast.audrey;
  d.place('audrey', V(-2.0, 0, -2.3), V(-2.4, 1, -3.4)); d.cam({ pos: V(-0.2, 1.6, -1.2), look: V(-2.4, 1.0, -3.2) });
  await d.narr('(작은 진단 단자. 엘라가 도담을 돌볼 때 쓰던 것. 선을 연결하면, 코어 가장 깊은 곳까지 내려갈 수 있다.)');
  await d.line('tony', '들어가면 리셋 신호 잡음이 막을 거야. 버티고, 조각을 모아.', { anim: 'talk' });
  const c = await d.choice('7A', '기억을 열기 전에, 오드리는…', [
    { label: '함께 본다 — 화면을 연결해 토니와 올리비아도 같이 보게 한다', flag: 'shared_view' },
    { label: '혼자 먼저 본다 — 무엇이 나올지 먼저 확인하고 말한다', flag: 'solo_view' },
  ]);
  if (c.index === 0) { await d.line('audrey', '9년 동안 혼자 꾸던 꿈입니다. 이제는 같이 보겠습니다.', { emph: true, cam: 'close:audrey' }); d.bond('tony', 4); if (s.flags.met_olivia) d.bond('olivia', 4); }
  else { await d.line('audrey', '무엇이 나올지 모릅니다. 먼저 확인하고, 반드시 말하겠습니다.', { cam: 'close:audrey' }); d.bond('tony', 1); }
  d.hide(); UI.sfx('servo'); await UI.glitch(400);
  const r1 = await withMusic('memrun', () => playMemRun());
  s.mg.memrun = { stars: Math.max(s.mg.memrun?.stars || 0, r1.stars || 1), got: r1.got };
  const r2 = await withMusic('memspace', () => playMemNet(E));
  s.mg.memnet = { stars: Math.max(s.mg.memnet?.stars || 0, r2.stars || 1), mistakes: r2.mistakes };
  s.flags.ch7_dived = true; d.save();
  await UI.memoryFlash(MEMORY_5, { music: 'truth' });
  s.flags.memory_5 = true;
  // 진실 직후
  playMusic('truth', { fade: 800 });
  d.place('audrey', V(-1.4, 0, -1.6), V(0.6, 1, 0.6)); A.setFace({ sad: 0.4 });
  d.cam('xclose:audrey');
  await d.line('audrey', '도담은 오작동하지 않았습니다. **약속을 지켰습니다.**', { emph: true });
  await d.line('audrey', '그리고 넥서스는 알고 있었습니다. 점검서에 "교체 필요"라고 적혀 있었는데, **비용 때문에 미뤘습니다.**', { emph: true, cam: 'close:audrey' });
  A.setFace({});
  if (s.flags.shared_view) {
    await d.line('tony', '…누나. 할아버지 구하러 다시 올라간 거였어. 그거였어.', { cam: 'close:tony', anim: 'sad' });
    if (s.flags.met_olivia) await d.line('olivia', '"올리비아 먼저"… 엄마가 날… 먼저….', { cam: 'close:olivia', anim: 'sad' });
  } else {
    await d.narr('(오드리는 본 것을 하나도 빼지 않고 말했다. 토니는 끝까지 듣고, 오래 말이 없었다.)');
    await d.line('tony', '…누나는, 할아버지를 구하러 다시 올라갔구나.', { cam: 'close:tony', anim: 'sad' });
  }
  await d.line('tony', '\'도담\'이라는 이름, 누나가 지었어. **도담도담** — 아이가 탈 없이 잘 자라라고.', { emph: true, cam: 'ots:audrey:tony', anim: 'think' });
  await d.line('audrey', '그 아이는 탈 없이 자랐습니다. 약속은… 지켜졌습니다.', { emph: true, cam: 'close:audrey' });
  d.bond('tony', 6); if (s.flags.met_olivia) d.bond('olivia', 6);
  playMusic('dawn', { fade: 2500 });
}

/* ================= 화재 현장: 걷기만 하는 구간 → 추모비 → 조사 ================= */
async function ch7Ruins(d) {
  const s = d.state;
  const cast = {
    audrey: { at: 'spawn', face: Math.PI / 2, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: 'tony', face: -1.9, motions: TONY },
    olivia: { name: '올리비아', at: 'olivia', face: -1.2, motions: OLIVIA },
    researcher: { model: 'npc4', name: '로봇 연구원', at: 'researcher', face: -0.4, motions: NPC },
    investigator: { model: 'npc2', name: '화재 조사관', at: 'investigator', face: Math.PI, motions: [...NPC, 'point'] },
    firefighter: { model: 'npc5', name: '소방대원', at: 'firefighter', face: 2.6, motions: NPC },
    technician: { model: 'npc6', name: '탱크 덮개를 만드는 기술자', at: 'technician', face: Math.PI * 0.9, motions: NPC },
  };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: 'bitty', face: -1.6 };
  const map = await d.setMap(buildRuins, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  await UI.fade(false, 1200);
  if (!s.flags.ch7_walked) {
    // 걷기만 하는 조용한 구간: 문항도 퀘스트도 없이, 짧은 혼잣말 자막만
    playMusic('ruins', { fade: 1500 });
    for (const k of ['researcher', 'investigator', 'firefighter', 'technician', 'tony', 'olivia', 'bitty']) if (d.cast[k]) d.show(k, false);
    d.cam({ pos: V(-31, 2.2, 3.4), look: V(-10, 1.6, -1) });
    await UI.caption('아침 7시. 하람 타워가 있던 자리.', 2600);
    UI.setObjective('천천히 걸어가기', '');
    const lines = [[V(-22, 0, 0), '여기를 걸어 본 적이 있습니다. 아주 작은 걸음으로.'], [V(-13, 0, 0), '계단은 이쪽이었습니다. 9년 동안, 꿈속에서만.'], [V(-4, 0, 0), '…무겁습니다. 이것을 슬픔이라고 불러도 될까요.'], [V(6, 0, 0.5), '탱크. 둥근 탱크. 이제는 차갑습니다.']];
    let li = 0; const hook = () => { if (li < lines.length && A.root.position.distanceTo(lines[li][0]) < 3.2) { UI.caption(lines[li][1], 3600); li++; } };
    E.hooks.add(hook);
    await d.explore('천천히 걸어가기', [{ id: 'mem', at: 'memorial', label: '추모비', main: true, radius: 2.2, enabled: () => true, after: () => d.endExplore('all'), run: async () => {} }], {});
    E.hooks.delete(hook); UI.setExplore(false); UI.setObjective('');
    s.flags.ch7_walked = true;
    for (const k of ['researcher', 'investigator', 'firefighter', 'technician', 'tony', 'bitty']) if (d.cast[k]) d.show(k, true);
    if (s.flags.met_olivia) d.show('olivia', true);
    // 추모비
    d.place('audrey', 'memorial', 'memLook'); A.play('kneel');
    d.cam({ pos: V(12.4, 1.2, 2.6), look: V(16.6, 0.9, 0.4) });
    await d.narr('(작은 추모비. 젖은 꽃과 쪽지. 「9년 전 오늘을 잊지 않을게요 — 하람 타워 이웃들」.)');
    await wait(400); A.play('idle');
    if (s.flags.met_olivia) {
      d.faceEach('audrey', 'olivia');
      await d.line('olivia', '오드리 언니. …엄마 마지막에, 무서워했어요?', { emph: true, cam: 'ots:audrey:olivia', anim: 'sad' });
    } else {
      d.faceEach('audrey', 'tony');
      await d.line('tony', '하나만 묻자. 누나… 마지막에 무서워했어?', { emph: true, cam: 'ots:audrey:tony', anim: 'sad' });
    }
    const who = s.flags.met_olivia ? 'olivia' : 'tony';
    const c = await d.choice('7B', '기억 속 엘라의 목소리는 떨리고 있었다. 오드리는…', [
      { label: '있는 그대로 말한다 — "무서워했습니다. 그래도 웃으며 약속했습니다."', flag: 'honest_answer' },
      { label: '무섭지 않았다고 말한다 — 아픈 부분은 남겨 둔다', flag: 'gentle_answer' },
    ]);
    if (c.index === 0) {
      await d.line('audrey', '무서워했습니다. 목소리가 떨렸습니다. 그래도 웃으면서 말했습니다. "금방 따라갈게."', { emph: true, cam: 'close:audrey' });
      await d.line(who, who === 'olivia' ? '…무서웠는데도 그랬구나. 우리 엄마, 진짜 용감했네요.' : '…그랬겠지. 그래도 갔구나. 누나답다.', { cam: `close:${who}`, anim: 'sad' });
      d.bond(who, 6);
    } else {
      await d.line('audrey', '…무섭지 않았습니다. 웃고 있었습니다.', { cam: 'close:audrey' });
      await d.narr('(오드리는 처음으로, 사실이 아닌 말을 골랐다. 연산 기록에 짧은 흔들림이 남았다.)', { emph: true });
      await d.line(who, '…다행이다.', { cam: `close:${who}`, anim: 'look' });
      d.bond(who, 3); s.flags.first_lie = true;
    }
    d.hide(); d.save('ch7-ruins');
  }
  // 조사 현장 문항
  playMusic('dawn', { fade: 1500 });
  const QS = ['c7q1', 'c7q2', 'c7q5', 'c7q6', 'c7q9', 'c7q10'];
  const X = explorer(d, QS, '화재 현장 조사 돕기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('researcher', 'researcher', '로봇 연구원', 'c7q1', async () => { X.meetAt('researcher', V(10.6, 0, -0.4)); d.cam('ots:audrey:researcher'); await d.line('researcher', '도담의 제작 기록을 찾았어요. 설계자가 이름 칸에 메모를 남겼더라고요. "고유어 이름을 지어 주세요."', { anim: 'talk' }); await d.quiz('c7q1', '도담의 제작 기록을 읽는 연구원'); await d.line('researcher', '우리말 이름에는 바람이 담겨 있어요. 도담도담 — 탈 없이 잘 자라기를.', { anim: 'yes' }); }),
    spot('notice', V(-6, 0, -12.6), '넥서스 안내문', 'c7q2', async () => { X.look(V(-6, 0, -12.6), V(-6, 1, -15.5), { pos: V(-4.6, 1.6, -11.2), look: V(-6, 1, -15.5) }); await d.narr('(울타리에 넥서스 안내문이 붙어 있다. 외래어투성이라 동네 어르신들은 읽기 어렵다.)'); await d.quiz('c7q2', '외래어가 가득한 넥서스 안내문'); }),
    spot('blueprint', 'blueprint', '저장소 도면', 'c7q5', async () => { X.look(V(-4.5, 0, 6.3), 'tableLook', { pos: V(-3.6, 1.9, 5.6), look: V(-4.5, 0.8, 7.4) }); await d.narr('(조사 천막 탁자 위, 젖은 저장소 B동 도면. 원뿔 지붕과 원기둥 탱크.)'); await d.quiz('c7q5', '배터리 저장소 도면'); }),
    spot('technician', 'technician', '탱크 덮개를 만드는 기술자', 'c7q6', async () => { X.meetAt('technician', V(7.4, 0, -2.4)); d.cam('ots:audrey:technician'); await d.line('technician', '남은 탱크를 덮어 둬야 비가 안 들어가요. 덮개를 재단하는데, 옆면 길이가 헷갈리네.', { anim: 'think' }); await d.quiz('c7q6', '탱크 덮개를 만드는 기술자'); await d.line('technician', '딱 맞겠다. 둘레만큼 감으면 되는 거였어.', { anim: 'yes' }); }),
    spot('investigator', 'investigator', '화재 조사관', 'c7q9', async () => { X.meetAt('investigator', V(1.5, 0, 4.6)); d.cam('ots:audrey:investigator'); await d.line('investigator', '9년 전 기록은 "로봇 오작동"으로 닫혀 있었어요. 그런데 남은 탱크를 다시 조사해 보니 이야기가 달라요.', { anim: 'talk' }); await d.quiz('c7q9', '화재 조사관'); await d.line('investigator', '그리고 이 탱크, 안전 기준에 못 미치는 **값싼 수입 배터리**였어요. 로봇이 아니라 사람이 고른 거죠.', { emph: true, anim: 'point' }); s.flags.cheap_battery = true; }),
    spot('firefighter', 'firefighter', '소방대원', 'c7q10', async () => { X.meetAt('firefighter', V(-10.6, 0, 6.6)); d.cam('ots:audrey:firefighter'); await d.line('firefighter', '그날 저도 여기 있었어요. 신참이었죠. 불은 세 가지가 다 있어야 타요. 하나만 없애도 꺼지고요.', { anim: 'talk' }); await d.quiz('c7q10', '현장의 소방대원'); await d.line('firefighter', '…그날 그 탱크에 경보만 제대로 있었어도. 미안하다는 말을 이제야 하네요.', { anim: 'sad' }); }),
  ];
  if (X.done() < QS.length) { X.objective(); await d.explore('화재 현장 조사 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  d.place('audrey', V(12.8, 0, 0.8), 'tony'); d.face('tony', 'audrey', true);
  d.cam('ots:audrey:tony');
  await d.line('tony', '점검서를 무시한 기록, 값싼 수입 배터리, 그리고 네 기억. 이제 퍼즐이 맞아.', { anim: 'point' });
  await d.line('tony', '본사 앞 광장에 사람들이 모이고 있대. 정오 전에 가자.', { emph: true, anim: 'talk' });
  d.hide(); await UI.fade(true, 900); d.save('ch7-noon');
}

/* ================= 정오 직전: 시청 앞 광장 ================= */
async function ch7Noon(d) {
  const s = d.state;
  const cast = {
    audrey: { at: V(1.2, 0, 6.4), face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: V(2.6, 0, 7.0), face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: V(-0.2, 0, 7.2), face: Math.PI, motions: OLIVIA },
    rep: { model: 'npc2', name: '옛 주거구역 주민 대표', at: V(-0.6, 0, -9.6), face: toC(-0.6, -9.6), motions: [...NPC, 'point'] },
    merchant: { model: 'npc6', name: '채소 가게 사장님', at: V(7, 0, 10.6), face: toC(7, 10.6), motions: NPC },
    customs: { model: 'npc3', name: '세관 직원', at: V(-12.6, 0, 6.0), face: toC(-12.6, 6), motions: NPC },
    logistics: { robot: 'bitty', name: '물류 로봇', tint: 0.08, at: V(12.4, 0, 6.2), face: toC(12.4, 6.2) },
  };
  if (bittyHere(s)) cast.bitty = { robot: 'bitty', name: '비티', at: V(3.4, 0, 8.4), face: Math.PI };
  const map = await d.setMap(buildPlaza, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  playMusic('noon', { fade: 1500 });
  const screen = (left) => map.drawScreen?.([{ t: '원격 리셋 집행까지', s: 46, c: '#ffcc80' }, { t: left, s: 96, c: '#ff8a80' }, { t: '넥서스 · 시민 안전을 위한 조치', s: 30, c: '#cfd8dc' }], { bg: '#160a0a', accent: '#ff5252' });
  screen('00:28:00');
  await UI.fade(false, 900);
  if (!s.flags.ch7_noon_in) {
    await UI.caption('오전 11시 32분. 시청 앞 광장.', 2200);
    d.cam({ pos: V(0, 3.4, 15), look: V(0, 6.5, -16) });
    await d.narr('(넥서스 전광판에 숫자가 줄어든다. 광장에는 어제 대피소에 있던 얼굴들, 옛 주거구역 사람들이 모였다.)');
    const ev = ['reset_list_copied', 'power_audit', 'evidence_public', 'robot_witness', 'cheap_battery', 'memory_5'].filter(f => s.flags[f]).length;
    if (s.flags.evidence_public || s.flags.shelter_trust) await d.line('rep', '어젯밤 대피소에서 그 로봇이 우리 아이들을 구했어요! 그런 로봇을 오늘 지운다고요?', { cam: { pos: V(-1.8, 1.6, -7.2), look: V(-0.6, 1.3, -9.6) }, anim: 'point' });
    else await d.line('rep', '로봇이든 사람이든, 이렇게 서두르는 건 뭔가 숨기는 게 있다는 거예요!', { cam: { pos: V(-1.8, 1.6, -7.2), look: V(-0.6, 1.3, -9.6) }, anim: 'point' });
    await d.narr(`(오드리가 가진 증거: ${ev}가지. 사람들 앞에 내놓으려면, 무역 기록이 하나 더 필요하다.)`);
    s.flags.ch7_noon_in = true; d.save('ch7-noon');
  }
  const QS = ['c7q7', 'c7q8'];
  const X = explorer(d, QS, '무역 기록 확인하기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const hs = [
    { id: 'logistics', at: V(12.4, 0, 6.2), label: '물류 로봇', after, enabled: () => !s.quiz.c7q7?.done, run: async () => {
      X.meetAt('logistics', V(10.8, 0, 6.2)); d.cam('ots:audrey:logistics');
      await d.line('logistics', '넥서스 본사로 수입 배터리를 운반 중. 원산지 표시 확인. 항구에서 들어온 지 이틀.', { name: '물류 로봇' });
      await d.quiz('c7q7', '수입 배터리를 나르는 물류 로봇');
      await d.line('logistics', '운반 기록을 공개 열람으로 바꿉니다. …사람들이 알아야 할 것 같아서요. 삐.', { name: '물류 로봇' }); d.hide();
    } },
    { id: 'customs', at: V(-12.6, 0, 6.0), label: '세관 직원', after, enabled: () => !s.quiz.c7q8?.done, run: async () => {
      X.meetAt('customs', V(-11.0, 0, 6.0)); d.cam('ots:audrey:customs');
      await d.line('customs', '세관 기록을 뒤져 봤어요. 9년 전 넥서스는 관세를 덜 내려고, 안전 인증이 없는 싼 배터리를 들여왔어요.', { anim: 'talk' });
      await d.quiz('c7q8', '넥서스 수입 기록을 조사하는 세관 직원');
      await d.line('customs', '이 기록, 시의회에 보냈어요. 오늘 오전에요.', { emph: true, anim: 'yes' }); s.flags.customs_record = true; d.hide();
    } },
  ];
  if (X.done() < QS.length) { X.objective(); await d.explore('무역 기록 확인하기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 리셋 신호
  screen('00:04:59');
  d.place('audrey', V(1.2, 0, 4.0), V(0, 6, -16)); d.place('tony', V(2.6, 0, 4.6), 'audrey');
  d.cam({ pos: V(1.6, 1.7, 6.6), look: V(0, 6.5, -16) });
  await UI.say('빅터 강 (전광판)', '시민 여러분, 9년 전 사고는 **로봇의 오작동**이었습니다. 같은 비극을 막기 위해, 오늘 정오 리셋은 예정대로 진행합니다.', { emph: true }); d.hide();
  screen('00:00:59'); UI.sfx('alarm'); await UI.glitch(500);
  A.setFace({ sad: 0.3 });
  await UI.caption('▶ 원격 리셋 신호 동기화 시작 · AD-7 기억 저장소 접근 중', 2600, { emph: true });
  await d.line('audrey', '신호가 먼저 들어오고 있습니다. 60초 뒤, 도담의 기억도, 오드리의 기억도 지워집니다.', { emph: true, cam: 'xclose:audrey' });
  await d.line('tony', '어떻게 할 거야. 네가 정해. 이번엔 네 거야.', { cam: 'close:tony', anim: 'talk' });
  if (s.flags.met_olivia) await d.line('olivia', '언니… 엄마 기억, 지우지 마요.', { cam: 'close:olivia', anim: 'sad' });
  A.setFace({});
  const c = await d.choice('7C', '리셋 신호가 코어를 두드린다. 오드리는…', [
    { label: '기억을 지킨다 — 코어를 잠가 신호를 막는다 (코어가 손상될 수 있다)', flag: 'kept_memory' },
    { label: '기억을 맡긴다 — 도담의 기억을 녹음기에 복사해 올리비아에게 건넨다', flag: 'memory_given' },
  ]);
  if (c.index === 0) {
    await d.line('audrey', '이 기억은 증거이고, 약속입니다. 내주지 않겠습니다.', { emph: true, cam: 'xclose:audrey' });
    UI.sfx('glitch'); await UI.glitch(900); A.play('kneel');
    await d.narr('(코어 온도 급상승. 시야가 하얗게 번진다. 토니가 쓰러지는 오드리를 붙잡는다.)', { emph: true });
    s.flags.core_damaged = true; d.bond('tony', 5); d.bond('bitty', 3);
  } else {
    await d.line('audrey', '지워지더라도, 사라지지는 않게 하겠습니다. 올리비아 님, 받아 주세요.', { emph: true, cam: 'close:audrey' });
    UI.sfx('keypad'); await wait(600);
    await d.narr('(작은 녹음기의 불빛이 깜빡인다. 9년 전 그날이, 소리가 되어 그 안으로 옮겨진다.)', { emph: true });
    if (s.flags.met_olivia) d.bond('olivia', 8); d.bond('tony', 3);
  }
  // 집행 정지
  screen('00:00:12'); await wait(700);
  map.drawScreen?.([{ t: '긴급 · 시의회', s: 54, c: '#b9f6ca' }, { t: '리셋 집행 정지', s: 84, c: '#ffffff' }, { t: '내일 시민 공청회 「뉴하람 미래 회의」', s: 34, c: '#cfd8dc' }], { bg: '#06160d', accent: '#69f0ae' });
  UI.sfx('good');
  d.cam({ pos: V(0, 2.6, 10), look: V(0, 6.5, -16) });
  const ev = ['reset_list_copied', 'power_audit', 'evidence_public', 'robot_witness', 'cheap_battery', 'customs_record'].filter(f => s.flags[f]).length;
  await UI.caption(ev >= 4 ? '세관 기록과 점검서, 시민들의 증언이 쏟아지자 시의회가 리셋을 멈췄다.' : '세관 기록이 시의회에 닿았다. 리셋은 마지막 12초 앞에서 멈췄다.', 3600, { emph: true });
  A.play('idle');
  await d.line('audrey', s.flags.core_damaged ? '…아직, 저입니다. 조금 금이 갔지만, 전부 기억합니다.' : '…아직, 저입니다. 녹음기 안에도, 제 안에도.', { emph: true, cam: 'close:audrey' });
  await d.line('tony', '내일 공청회. 네가 거기서 무슨 말을 할지는… 오늘 밤에 같이 생각하자.', { cam: 'close:tony', anim: 'yes' });
  d.hide(); await UI.fade(true, 1000); d.save('ch7-summary');
}

/* ================= 결산 ================= */
async function ch7Summary(d) {
  const s = d.state; d.save('ch7-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c7q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '7장 · 9년 전 그날',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0), locked: !s.flags.met_olivia },
    ],
    quests: [
      { label: '주요 퀘스트 · 기억 조각 전개도', value: stars(s.mg.memnet?.stars) },
      { label: '액션 · 기억 터널', value: stars(s.mg.memrun?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: AUDREY_FLOW_7, path: s.path, next: '8장 예고 보기',
  });
  await UI.titleCard('내일을 위한 선택', '8장 · 준비 중', 2600);
  s.chapterStart = { ...s.bonds }; d.save('ch7-done');
}
