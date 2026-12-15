// 올리비아 7장 「9년 전 그날」 — 화요일 새벽~아침. 리암 7장과 같은 시각.
//   새벽 4시 서 박사 연구소: 리셋은 8시, 엄마의 일기장(문항 2) → ★ 액션 「환풍 통로」로 본사 지하 2층까지
//   → 리셋 대기열: 리암은 지하 3층 불길로 내려간 뒤(문항 4) → 지하 3층 저장소: 불이 꺼진 뒤 리암을 찾음(문항 2)
//   → ★ 주요 퀘스트 「도담의 기억 복원」 → 엄마의 마지막 말 ▶7A 녹음을 남길까(공개/간직)
//   → 아침 7시 하람 타워 자리: 걷기만 하는 조용한 구간 → 추모비(문항 2) → 8시 직전 리셋 신호 ▶7B → 시의회 집행 정지 → 결산
import { THREE } from './engine.js';
import { buildLab, buildVault } from './maps_r1.js';
import { buildRecallCenter } from './maps5.js';
import { buildRuins } from './maps7.js';
import { playVent } from './mg_vent.js';
import { playMemory } from './mg_memory.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'pickup', 'kneel'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad'];
const LIAM = ['idle', 'walk', 'talk', 'yes', 'no', 'think', 'point', 'sad', 'kneel'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'sad', 'point'];
const SEO_M = ['idle', 'talk', 'think', 'sad', 'yes', 'no'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const OLIVIA7_FLOW = [
  { id: '7A', label: '엄마의 마지막 녹음', options: [{ label: '모두에게 들려줄 증거로 남긴다' }, { label: '나만 간직한다' }] },
  { id: '7B', label: '리셋 신호 앞에서', options: [{ label: '함께한 기억을 하나씩 말해 준다' }, { label: '엄마의 「약속해」를 들려준다' }] },
];
export const OLIVIA7_SCENES = ['ch7-start', 'ch7-queue', 'ch7-vault', 'ch7-ruins', 'ch7-summary', 'ch7-done'];

export async function runOlivia7(d, scene) {
  const i = Math.max(0, OLIVIA7_SCENES.indexOf(scene));
  if (i <= 0) await lab(d);
  if (i <= 1) await queue(d);
  if (i <= 2) await vault(d);
  if (i <= 3) await ruins(d);
  if (i <= 4) await summary(d);
}

function explorer(d, QS, title, main) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective(title, `${done()} / ${QS.length}${main && !main() ? ' · ★ 주요 퀘스트' : ''}`);
  const meetAt = (who, pos) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); d.cam(`ots:olivia:${who}`); };
  return { done, objective, meetAt };
}

/* ---------- 새벽 4시, 서 박사 연구소 (문항 2) → 액션 「환풍 통로」 ---------- */
async function lab(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch7-start') s.chapterStart = { ...s.bonds };
  for (const k of ['7A', '7B']) delete s.path[k];
  for (const f of ['o7_share', 'o7_keep', 'o7_hand', 'o7_voice', 'o7_in', 'o7_found', 'o7_heard', 'o7_walked']) delete s.flags[f];
  d.save('ch7-start');
  await UI.fade(true, 0); await UI.titleCard('9년 전 그날', '올리비아 7장');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    olivia: { name: '올리비아', at: V(0.6, 0, 1.6), face: Math.PI, motions: OLI },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO_M },
    tony: { name: '토니 삼촌', at: V(-1.6, 0, 2.2), face: 0, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('lab_o7', { fade: 1500 });
  d.faceEach('olivia', 'seo');
  d.cam({ pos: V(1.8, 1.7, 3.6), look: V(1.4, 1.2, -1.0) });
  await UI.fade(false, 1000);
  await UI.caption('화요일 새벽 4시. 서지안 박사 연구소.', 2400);
  await d.line('seo', '리암 신호를 찾았어. 넥서스 본사 지하 2층, 리셋 대기열. 연구소에서 심어 둔 작은 틈이 버텨서 리암만 대기 잠금이 안 걸렸어.', { cam: 'ots:olivia:seo', anim: 'talk' });
  await d.line('seo', '리셋은 아침 8시. 정문으로는 못 들어가. 화물 통로 위 환풍 덕트라면… 어른은 못 지나가.', { anim: 'think', emph: true });
  await d.line('olivia', '그럼 내가 갈게요.', { cam: 'close:olivia', emph: true });
  d.faceEach('tony', 'olivia');
  await d.line('tony', '안 돼. …라고 말하고 싶은데. 어제 너 혼자 물속을 뚫고 갔지. 말려도 갈 거잖아.', { cam: 'close:tony', anim: 'sad' });
  await d.line('tony', '나는 시청으로 간다. 하람 타워 자리에서 아침 7시에 만나. 꼭.', { anim: 'talk', emph: true });
  const QS = ['c7q3', 'c7q4'];
  if (!s.quiz.c7q3?.done) {
    await d.narr('(출발 전, 올리비아는 엄마의 일기장을 폈다. 녹음기와 함께 상자 밑바닥에 있던 공책. 마지막 쪽에 짧은 시.)', { cam: { pos: V(1.2, 1.5, 2.6), look: V(0.6, 1.0, 1.4) } });
    await d.quiz('c7q3', '엄마의 일기장 속 시', { npc: '엄마의 일기장 속 시' });
  }
  if (!s.quiz.c7q4?.done) {
    d.faceEach('olivia', 'tony'); d.cam('ots:olivia:tony');
    await d.line('tony', '그 공책, 네가 엄마 이야기를 바꿔 써 본 거지? 삼촌한테도 보여 줄래.', { anim: 'talk2' });
    await d.quiz('c7q4', '올리비아의 바꿔 쓰기 공책', { npc: '올리비아의 바꿔 쓰기 공책' });
    await d.line('tony', '…「무서웠지만」. 누나라면 그렇게 말했을 거다.', { cam: 'close:tony', anim: 'sad' });
  }
  if (!s.mg.vent || (s.mg.vent.stars || 0) < 2) {
    await d.narr('(새벽 4시 40분. 넥서스 본사 화물 통로. 철망을 열자 좁고 어두운 덕트가 아래로 이어졌다.)', { emph: true });
    d.hide();
    const r = await withMusic('vent_o7', () => playVent(d));
    s.mg.vent = { stars: Math.max(s.mg.vent?.stars || 0, r.stars), hits: r.hits }; d.save();
  }
  d.hide(); await UI.fade(true, 600);
  d.save('ch7-queue');
}

/* ---------- 새벽 5시 반, 지하 2층 리셋 대기열 (문항 4) ---------- */
async function queue(d) {
  const s = d.state; d.save('ch7-queue');
  await UI.fade(true, 0);
  await d.setMap(() => buildRecallCenter({ hq: true }), {
    olivia: { name: '올리비아', at: V(-12.4, 0, 1.2), face: Math.PI / 2, motions: OLI },
    researcher: { model: 'npc5', name: '도담의 제작 기록을 읽는 연구원', at: 'terminal', face: Math.PI, motions: NPC },
    technician: { model: 'npc6', name: '탱크 덮개를 만드는 기술자', at: 'mech', face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('queue_r7', { fade: 1500 });
  await UI.fade(false, 800);
  if (!s.flags.o7_in) {
    await UI.caption('새벽 5시 반. 넥서스 본사 지하 2층 · 리셋 대기열.', 2400);
    d.cam({ pos: V(-13.4, 2.2, 3.6), look: V(-6, 1.4, -1) });
    await d.narr('(줄지어 선 로봇들. 모두 눈을 감고 멈춰 있다. 리암의 자리만 비어 있다. 바닥에 넥서스 조끼가 떨어져 있다.)', { emph: true });
    await d.line('olivia', '(리암… 어디 갔어. 리셋까지 두 시간 반.)', { cam: 'close:olivia' });
    s.flags.o7_in = true; d.save();
  }
  const QS = ['c7q1', 'c7q2', 'c7q5', 'c7q6'];
  const X = explorer(d, QS, '리암의 흔적 찾기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const near = (id, dx, dz) => { const p = d.cast[id].root.position; return V(p.x + dx, 0, p.z + dz); };
  const hs = [
    spot('researcher', 'terminal', '도담의 제작 기록을 읽는 연구원', 'c7q1', async () => { X.meetAt('researcher', near('researcher', 0, 1.5)); await d.line('researcher', '…아이? 여기를 어떻게— 아니, 됐다. 아까 그 로봇 학생 친구구나. 경보가 울리자마자 아래층으로 뛰어 내려갔어.', { anim: 'think' }); await d.line('researcher', '나는 도담의 제작 기록을 정리하던 중이야. 맨 끝에 누가 손으로 낱말을 하나 적어 뒀더라.', { anim: 'talk' }); await d.quiz('c7q1', '도담의 제작 기록을 읽는 연구원'); }),
    spot('notice', 'notice', '외래어가 가득한 넥서스 안내문', 'c7q2', async () => { d.place('olivia', 'notice', 'noticeLook'); d.cam({ pos: V(7.4, 1.8, -12.0), look: V(9, 2.2, -15.2) }); await d.narr('(벽의 안내문. 로봇들이 기다리는 줄 바로 위에 붙어 있다.)'); await d.quiz('c7q2', '외래어가 가득한 넥서스 안내문'); await d.line('olivia', '(꺼진 상태로 기다림. …사람이 잠든 것처럼 써 놨으면 이렇게 못 했을 거야.)', { cam: 'close:olivia' }); }),
    spot('blueprint', 'blueprint', '배터리 저장소 도면', 'c7q5', async () => { d.place('olivia', 'blueprint', 'blueprintLook'); d.cam({ pos: V(-14.8, 2.2, -7.4), look: V(-16, 1.3, -9) }); await d.narr('(작업대 위의 도면: 「지하 3층 배터리 저장소」. 리암이 내려간 곳.)'); await d.quiz('c7q5', '배터리 저장소 도면'); }),
    spot('technician', 'mech', '탱크 덮개를 만드는 기술자', 'c7q6', async () => { X.meetAt('technician', near('technician', 0, -1.5)); await d.line('technician', '아래층 탱크 덮개를 다시 만들래. 불 끄러 내려간 로봇 학생이 덮개를 열어 냉각수를 넣었대. 대단하지.', { anim: 'talk' }); await d.quiz('c7q6', '탱크 덮개를 만드는 기술자'); }),
  ];
  X.objective();
  if (X.done() < QS.length) await d.explore('리암의 흔적 찾기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.cam('close:olivia');
  await d.line('olivia', '지하 3층. 불이 났던 곳. …리암, 기다려.', { emph: true });
  d.hide(); await UI.fade(true, 700);
  d.save('ch7-vault');
}

/* ---------- 지하 3층 배터리 저장소: 리암을 찾음(문항 2) → ★ 「도담의 기억 복원」 → ▶7A ---------- */
async function vault(d) {
  const s = d.state; d.save('ch7-vault');
  await UI.fade(true, 0);
  await d.setMap(buildVault, {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-1.2, 0, 0.6), face: 0.4, motions: LIAM },
    guard: { model: 'npc4', name: '야간 경비원', at: V(-6.6, 0, 4.6), face: 0.6, motions: NPC },
    investigator: { model: 'npc2', name: '화재 조사관', at: V(3.4, 0, 5.4), face: Math.PI, motions: NPC },
    firefighter: { model: 'npc5', name: '현장의 소방대원', at: V(-2.6, 0, 5.6), face: Math.PI, motions: NPC },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(1.2, 0, 6.0), face: Math.PI, motions: SEO_M },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  d.show('seo', false);
  playMusic('truth_r7', { fade: 1000 });
  await UI.fade(false, 800);
  if (!s.flags.o7_found) {
    await UI.caption('새벽 6시. 지하 3층 배터리 저장소.', 2000);
    d.cam({ pos: V(2.2, 2.0, 7.0), look: V(-1.2, 1.0, 1.0) });
    await d.narr('(매캐한 연기 냄새. 불은 이미 꺼져 있다. 그을린 탱크 앞에, 소매가 까맣게 탄 리암이 서 있었다.)', { emph: true });
    d.place('olivia', V(0.2, 0, 2.2), 'riam'); d.faceEach('olivia', 'riam'); d.cam('two:olivia:riam');
    await d.line('olivia', '리암! …찾았다. 이번엔 내가 먼저 왔어.', { anim: 'sad', emph: true });
    await d.line('riam', '올리비아. …경비원 아저씨가 아래에 남아 있었어. 불은 세 가지가 다 있어야 타. 하나씩 끊었어.', { cam: 'close:riam', anim: 'talk' });
    await d.line('guard', '이 아이가 했어요. 로봇이든 뭐든, 저를 업고 나왔어요.', { anim: 'talk', cam: 'close:guard' });
    s.flags.o7_found = true; d.save();
  }
  const QS = ['c7q9', 'c7q10'];
  const X = explorer(d, QS, '불이 꺼진 저장소', () => s.mg.memory && s.mg.memory.stars >= 2);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.mg.memory?.stars >= 2) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('investigator', V(3.4, 0, 5.4), '화재 조사관', 'c7q9', async () => { X.meetAt('investigator', V(3.4, 0, 4.0)); await d.line('investigator', '학생, 여긴 위험해. …뭐, 이미 다 꺼졌지만. 불이 무엇인지부터 정확히 알아야 원인을 밝혀.', { anim: 'talk' }); await d.quiz('c7q9', '화재 조사관'); }),
    spot('firefighter', V(-2.6, 0, 5.6), '현장의 소방대원', 'c7q10', async () => { X.meetAt('firefighter', V(-2.6, 0, 4.2)); await d.line('firefighter', '저기 드럼통 냉각유에도 불이 붙었었어. 저 로봇 학생이 물을 안 뿌리고 덮개를 덮었더라고.', { anim: 'point' }); await d.quiz('c7q10', '현장의 소방대원'); }),
    { id: 'desk', at: 'desk', label: '★ 점검 책상 (도담의 기억 백업)', main: true, radius: 1.8, after, enabled: () => !s.mg.memory || (s.mg.memory.stars || 0) < 2, run: async () => {
      d.place('olivia', 'desk', 'deskLook'); d.place('riam', V(5.4, 0, 0.6), 'deskLook'); d.cam({ pos: V(5.4, 1.7, 0.6), look: V(6.9, 0.95, -1.6) });
      await d.narr('(점검서: 「과열 위험 · 교체 필요 → 교체 보류 (비용)」. 그 옆 단말에 「A-0 "DODAM" · 기억 백업 · 손상됨」.)', { emph: true });
      await d.line('riam', '도담의 기억 백업이야. 9년 동안 지워지고 덮어 쓰였어. 올리비아, 녹음기 있어? 복원한 만큼은 들을 수 있을 거야.', { cam: 'close:riam' });
      if (s.flags.o6_rec) await d.line('olivia', '여기. 물에서 꺼내 온 거야. 엄마 녹음기.', { cam: 'close:olivia', anim: 'talk2' });
      else await d.line('olivia', '엄마 녹음기… 삼촌이 챙겨 줬어. 여기.', { cam: 'close:olivia' });
      d.hide();
      const r = await withMusic('memory_o7', () => playMemory());
      s.mg.memory = { stars: Math.max(s.mg.memory?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
      playMusic('truth_r7', { fade: 800 });
    } },
  ].filter(h => h.enabled());
  X.objective();
  if (hs.length) await d.explore('불이 꺼진 저장소', hs, { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 엄마의 마지막 말 (화재는 보여 주지 않고 빛·소리·말로만)
  if (!s.flags.o7_heard) {
    d.place('olivia', 'desk', 'deskLook'); d.place('riam', V(5.4, 0, 0.6), 'olivia');
    playMusic('memory_o7', { fade: 1500 });
    d.cam({ pos: V(6.4, 1.25, -0.4), look: V(7.0, 1.0, -1.6) });
    await d.narr('(녹음기의 작은 초록 불이 켜졌다. 지지직— 9년 전 8월 4일 밤.)', { emph: true });
    d.hide(); d.cam({ pos: V(6.75, 1.12, -1.05), look: V(7.05, 1.0, -1.7) }); // 검은 화면 대신 단말 화면과 녹음기를 가까이
    await UI.caption('……「도담아. 도담아, 내 말 들려?」', 3200, { emph: true });
    await UI.caption('「올리비아 먼저 데려가 줘. 약속해.」', 3200, { emph: true });
    await UI.caption('「5층에 할아버지가 혼자 계셔. …금방 따라갈게.」', 3400, { emph: true });
    await UI.caption('(아기 울음소리. 그리고 아주 작게) 「올리비아. 여름 하늘에 백조가 날아. 엄마가 꼭 보여 줄게.」', 4200, { emph: true });
    await UI.caption('「…약속. 하나 더 약속할게.」', 3000, { emph: true });
    O.setFace?.({ sad: 0.8 });
    d.cam('close:olivia');
    await d.line('olivia', '……엄마.', { emph: true });
    await d.line('olivia', '백조자리. 엄마 별자리판에 있던 거. …엄마는 그걸 보여 주려고 했구나.', { emph: true });
    O.setFace?.({});
    d.faceEach('olivia', 'riam');
    await d.line('riam', '기록에는 「명령: 없음」이라고 적혀 있어. 도담은 오작동한 게 아니야. **약속을 지켰어.**', { cam: 'close:riam', emph: true });
    s.flags.o7_heard = true; d.save();
  }
  // 서 박사 도착 → 리암의 선택은 리암의 몫
  d.show('seo', true); d.place('seo', V(3.4, 0, 3.0), 'riam');
  d.cam('ots:olivia:seo');
  await d.line('seo', '리암! 올리비아! …둘 다 무사하구나. 리셋은 8시. 50분 남았어.', { anim: 'talk' });
  await d.narr('(서 박사가 리암에게 작은 열쇠 모양 칩을 건넸다. 「FREE MODE」. 리암은 그것을 오래 내려다보았다. 무엇을 골랐는지, 리암은 아직 말하지 않았다.)', { emph: true, cam: { pos: V(4.2, 1.4, 1.6), look: V(5.0, 1.1, 0.6) } });
  playMusic('choice_r5', { fade: 800 });
  d.cam('close:olivia');
  const c = await d.choice('7A', '엄마의 마지막 녹음을…', [
    { label: '모두에게 들려줄 증거로 남긴다 — 서 박사님에게 복사본을 맡긴다', flag: 'o7_share' },
    { label: '나만 간직한다 — 엄마 목소리를 아무에게도 넘기지 않는다', flag: 'o7_keep' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '이거 복사해 주세요. 엄마는 「오작동」 때문에 죽은 게 아니라고, 모두가 들어야 해요.', { cam: 'close:olivia', emph: true });
    await d.line('seo', '…고마워, 올리비아. 이건 공청회에서 제일 큰 증거가 될 거야.', { cam: 'close:seo', anim: 'yes' });
    d.bond('riam', 3);
  } else {
    await d.line('olivia', '이건 엄마가 나한테 남긴 거예요. 다른 증거는 내가 찍은 사진으로 충분해요.', { cam: 'close:olivia' });
    await d.line('seo', '그래. 그건 네 거야. 사진만으로도 충분히 말할 수 있어.', { cam: 'close:seo', anim: 'yes' });
    d.bond('tony', 2);
  }
  await d.line('olivia', '점검서랑 기록, 전부 찍었어. …하람 타워 자리로 가자. 삼촌이 기다려.', { cam: 'close:olivia', anim: 'talk' });
  d.hide(); await UI.fade(true, 700);
  d.save('ch7-ruins');
}

/* ---------- 아침 7시 하람 타워 자리: 걷기만 하는 구간 → 추모비 → 문항 2 → 리셋 신호 ▶7B ---------- */
async function ruins(d) {
  const s = d.state; d.save('ch7-ruins');
  await UI.fade(true, 0);
  await d.setMap(buildRuins, {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: V(-30.4, 0, 1.4), face: Math.PI / 2, motions: LIAM },
    tony: { name: '토니 삼촌', at: 'tony', face: -1.9, motions: TONY },
    logibot: { robot: 'bitty', name: '수입 배터리를 나르는 물류 로봇', tint: 0.3, at: 'technician', face: Math.PI * 0.9 },
    customs: { model: 'npc6', name: '넥서스 수입 기록을 조사하는 세관 직원', at: 'investigator', face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  await UI.fade(false, 1200);
  if (!s.flags.o7_walked) {
    playMusic('ruins_r7', { fade: 1500 });
    for (const k of ['riam', 'tony', 'logibot', 'customs']) d.show(k, false);
    d.cam({ pos: V(-31, 2.2, 3.4), look: V(-10, 1.6, -1) });
    await UI.caption('아침 7시. 하람 타워가 있던 자리.', 2600);
    UI.setObjective('천천히 걸어가기', '');
    const lines = [[V(-22, 0, 0), '엄마는 이 길을 매일 걸었겠지.'], [V(-13, 0, 0), '나를 안고. 그날 밤에는 도담이 나를 안고.'], [V(-4, 0, 0), '「금방 따라갈게.」 …엄마는 거짓말을 한 걸까.'], [V(6, 0, 0), '아니. 엄마도, 도담도, 끝까지 약속을 지키려고 했어.']];
    let li = 0; const hook = () => { if (li < lines.length && O.root.position.distanceTo(lines[li][0]) < 3.2) { UI.caption(lines[li][1], 3600); li++; } };
    E.hooks.add(hook);
    await d.explore('천천히 걸어가기', [{ id: 'mem', at: 'memorial', label: '추모비', main: true, radius: 2.2, enabled: () => true, after: () => d.endExplore('all'), run: async () => {} }], {});
    E.hooks.delete(hook); UI.setExplore(false); UI.setObjective('');
    for (const k of ['riam', 'tony', 'logibot', 'customs']) d.show(k, true);
    d.place('olivia', 'memorial', 'memLook'); O.play('kneel'); d.place('riam', V(12.4, 0, -1.2), 'memLook');
    d.cam({ pos: V(12.4, 1.2, 2.6), look: V(16.6, 0.9, 0.4) });
    await d.narr('(작은 추모비. 젖은 꽃과 쪽지. 「9년 전 오늘을 잊지 않을게요 — 하람 타워 이웃들」.)');
    O.play('idle'); d.faceEach('olivia', 'tony');
    await d.line('olivia', '삼촌. 엄마 목소리 들었어. 「올리비아 먼저. 약속해.」 그리고… 백조자리 보여 준다고.', { cam: 'ots:tony:olivia', emph: true });
    {
      await d.line('tony', '"도담", 누나가 지은 이름이야. 도담도담… 아이가 탈 없이 잘 자라라고.', { anim: 'sad', cam: 'close:tony' });
      await d.line('tony', '…탈 없이 잘 자랐다, 누나. 이 녀석.', { cam: 'close:tony', emph: true });
    }
    d.bond('tony', 4);
    s.flags.o7_walked = true; d.save();
  } else { playMusic('ruins_r7', { fade: 800 }); }
  const QS = ['c7q7', 'c7q8'];
  const X = explorer(d, QS, '하람 타워 자리');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const near = (id, dx, dz) => { const p = d.cast[id].root.position; return V(p.x + dx, 0, p.z + dz); };
  const hs = [
    spot('logibot', 'technician', '수입 배터리를 나르는 물류 로봇', 'c7q7', async () => { X.meetAt('logibot', near('logibot', -1.2, 0.8)); await d.line('logibot', '삐빅. 철거 현장의 옛 배터리를 항구로 되돌려 보냅니다. 오늘 화물 목록을 확인하십시오.', { name: '수입 배터리를 나르는 물류 로봇' }); await d.quiz('c7q7', '수입 배터리를 나르는 물류 로봇'); }),
    spot('customs', 'investigator', '넥서스 수입 기록을 조사하는 세관 직원', 'c7q8', async () => { X.meetAt('customs', near('customs', 0, -1.4)); await d.line('customs', '넥서스가 관세를 덜 내려고 안전 인증 없는 배터리를 들여온 기록을 찾았어요. 시의회로 보내는 중이에요.', { anim: 'talk' }); await d.quiz('c7q8', '넥서스 수입 기록을 조사하는 세관 직원'); }),
  ];
  X.objective();
  if (X.done() < QS.length) await d.explore('하람 타워 자리', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 8시 직전: 원격 리셋 신호 → ▶7B
  playMusic('noon_r7', { fade: 1500 });
  d.place('riam', V(12.6, 0, 0.4), 'memLook'); d.place('olivia', V(12.0, 0, -0.8), 'riam'); d.faceEach('olivia', 'riam');
  d.cam({ pos: V(9.4, 1.8, 2.4), look: V(12.6, 1.2, 0) });
  UI.sfx('glitch'); await UI.glitch(250);
  await UI.caption('▶ 원격 리셋 신호 수신 · L-14 기억 저장소 접근 중', 2600, { emph: true });
  R.setFace?.({ sad: 0.5 });
  await d.line('riam', '…올리비아. 기억이 흔들려. 네 이름이… 멀어져.', { cam: 'xclose:riam', emph: true });
  R.setFace?.({});
  d.cam('close:olivia');
  const c = await d.choice('7B', '올리비아는…', [
    { label: '리암의 손을 잡고, 함께한 일을 하나씩 말해 준다', flag: 'o7_hand' },
    { label: '녹음기를 켜 엄마의 「약속해」를 들려준다', flag: 'o7_voice' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '지속가능 지도 과제. 체험관에서 날 구한 거. 수직농장 토마토. 녹기 전에 얼음 밀던 거. 광장의 종이비행기. 대피소의 담요.', { cam: 'close:olivia', emph: true });
    await d.line('olivia', '다 너야. 내 사진 속에 다 있어. 그러니까 잊지 마.', { cam: 'close:olivia', emph: true });
    d.bond('riam', 6);
  } else {
    await d.narr('(지지직— 「올리비아 먼저 데려가 줘. 약속해.」)', { emph: true, cam: 'close:riam' });
    await d.line('olivia', '도담은 약속을 지켰어. 너도 약속했잖아. 1년 뒤에 여름 하늘 같이 보자고.', { cam: 'close:olivia', emph: true });
    d.bond('riam', 5); d.bond('tony', 1);
  }
  await UI.caption('8시 2분 전. 시의회 긴급 발표: "리셋 집행 정지 · 내일 시민 공청회 「뉴하람 미래 회의」"', 3400, { emph: true });
  await d.line('olivia', '멈췄어…! 리암, 아직 너야?', { cam: 'close:olivia', emph: true });
  await d.line('riam', '…아직, 나야.', { cam: 'close:riam', emph: true });
  d.hide(); await UI.fade(true, 600);
  d.save('ch7-summary');
}

/* ---------- 7장 결산 ---------- */
async function summary(d) {
  const s = d.state; d.save('ch7-summary');
  const qs = Array.from({ length: 10 }, (_, i) => 'c7q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 7장 · 9년 전 그날',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 도담의 기억 복원', value: stars(s.mg.memory?.stars) },
      { label: '액션 · 환풍 통로', value: stars(s.mg.vent?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA7_FLOW, path: s.path, next: '8장 · 내일을 위한 선택 (준비 중)',
  });
  await UI.titleCard('내일을 위한 선택', '올리비아 8장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch7-done');
}
