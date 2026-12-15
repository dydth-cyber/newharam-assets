// 올리비아 6장 「폭풍의 밤」 — 월요일 밤. 리암 6장과 같은 밤.
//   저녁 6시 서 박사 연구소: 회수 차량은 이미 떠남 → 7시 돔 체육관 대피소: 넥서스 조끼를 입은 리암(문항 6) → 9시 이송 재개
//   → 9시 10분, 엄마의 녹음기를 찾으러 물에 잠긴 골목으로(문항 4) → 리암에게 메시지, 서 박사 "신호가 끊겼어"
//   → 🗺 ▶6A 토니를 기다림(차 · 라디오와 전광판 ★ + 액션 「빗길 우회로」) / 혼자 쫓아감(옥상 · 휴대폰과 전광판 ★ + 액션 「옥상 건너기」) — 문항 2씩
//   → 모든 길이 만나는 곳: 큰길 서쪽 끝 이송차 사고 현장, 회수 드론이 리암을 데려감 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildRooftop } from './maps4.js';
import { buildShelter } from './maps6.js';
import { buildLab } from './maps_r1.js';
import { playMedia } from './mg_media.js';
import { playDrive } from './mg_drive.js';
import { playRoofRun } from './mg_roofrun.js';
import { makeDrone } from './mg_chase.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit', 'pickup', 'kneel'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'run'];
const LIAM = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'think', 'wave', 'point', 'sad', 'kneel'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'sad', 'point'];
const SEO_M = ['idle', 'talk', 'think', 'sad', 'yes', 'no'];
const DRIVER = { model: 'npc5', name: '이송차 운전사', motions: ['idle', 'talk', 'think', 'yes', 'no', 'sad', 'point', 'kneel'] };
const SEO = '서지안 박사 (전화)';
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const OLIVIA6_FLOW = [
  { id: '6A', label: '🗺 리암을 찾아서', options: [{ label: '토니를 기다린다 (침수 도로 우회)' }, { label: '혼자 쫓아간다 (옥상 연결다리)' }] },
];
export const OLIVIA6_SCENES = ['ch6-start', 'ch6-shelter', 'ch6-alley', 'ch6-branch', 'ch6-crash', 'ch6-summary', 'ch6-done'];

export async function runOlivia6(d, scene) {
  const i = Math.max(0, OLIVIA6_SCENES.indexOf(scene));
  if (i <= 0) await lab(d);
  if (i <= 1) await shelter(d);
  if (i <= 2) await alley(d);
  if (i <= 3) await (d.state.path['6A'] === 1 ? roofAlone(d) : carTony(d));
  if (i <= 4) await crash(d);
  if (i <= 5) await summary(d);
}

function follow(d, who, dist = 1.6) {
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
function explorer(d, QS, title, main) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective(title, `${done()} / ${QS.length}${main && !main() ? ' · ★ 주요 퀘스트' : ''}`);
  const meetAt = (who, pos) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); d.cam(`ots:olivia:${who}`); };
  return { done, objective, meetAt };
}

/* ---------- 저녁 6시, 서 박사 연구소 ---------- */
async function lab(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch6-start') s.chapterStart = { ...s.bonds };
  delete s.path['6A']; for (const f of ['o6_wait', 'o6_alone', 'o6_rec', 'o6_in']) delete s.flags[f];
  d.save('ch6-start');
  await UI.fade(true, 0); await UI.titleCard('폭풍의 밤', '올리비아 6장');
  await d.setMap(() => buildLab({ mode: 'night' }), {
    olivia: { name: '올리비아', at: V(0, 0, 3.2), face: Math.PI, motions: OLI },
    seo: { model: 'seo_ji_an', name: '서지안 박사', at: 'seo', face: Math.PI * 0.8, motions: SEO_M },
  });
  const E = d.E; E.player = d.cast.olivia;
  playMusic('lab', { fade: 1200 });
  d.place('olivia', V(0.6, 0, 1.6), 'seo'); d.faceEach('olivia', 'seo');
  d.cam('two:olivia:seo');
  await UI.fade(false, 900);
  UI.sfx('thunder');
  await UI.caption('월요일 저녁 6시 2분. 서지안 박사 연구소.', 2200);
  await d.line('olivia', '헉, 헉… 리암은요? 6시라고 했잖아요!', { anim: 'no', cam: 'close:olivia', emph: true });
  await d.line('seo', '…5분 전에 떠났어. 회수 차량이 일찍 왔거든. 미안해, 올리비아. 서류로 붙잡을 수 있는 건 여기까지였어.', { cam: 'ots:olivia:seo', anim: 'sad' });
  await d.line('seo', '방금 연락이 왔어. 강이 넘쳐서 차가 하람 초등학교 앞에서 멈췄대. 거기 돔 체육관이 오늘 밤 대피소야.', { anim: 'talk' });
  await d.line('olivia', '우리 학교요? …지금 갈게요.', { anim: 'talk2', cam: 'close:olivia' });
  await d.line('seo', '올리비아. 리암은 오늘 아침에 이렇게 물었어. "내가 없어지면, 올리비아가 기억해 줄까요?"', { cam: 'close:seo', emph: true });
  d.hide(); await UI.fade(true, 700);
  d.save('ch6-shelter');
}

/* ---------- 저녁 7시, 돔 체육관 대피소 (문항 6) ---------- */
async function shelter(d) {
  const s = d.state; d.save('ch6-shelter');
  await UI.fade(true, 0);
  await d.setMap(buildShelter, {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-1.4, 0, 6.0), face: 0, motions: LIAM },
    driver: { ...DRIVER, at: V(3.2, 0, 9.0), face: Math.PI },
    tony: { name: '토니 삼촌', at: V(-3.6, 0, 6.8), face: 2.6, motions: TONY },
    speaker: { model: 'npc6', name: '대피소 반장', at: V(0, 0.3, -10.0), face: 0, motions: NPC },
    staff: { model: 'npc1', name: '담요를 나누는 직원', at: V(-6.2, 0, -1.8), face: 1.2, motions: NPC },
    manager: { model: 'npc4', name: '돔 체육관 관리인', at: V(7.0, 0, 3.8), face: -2.0, motions: NPC },
    band: { model: 'npc3', name: '안전 띠를 두르는 자원봉사자', at: V(7.8, 0, 6.6), face: -2.4, motions: NPC },
    place: { robot: 'bitty', name: '배치 안내 로봇', tint: 0.55, at: V(-7.6, 0, 4.4), face: 2.2 },
    activist: { model: 'npc2', name: '구호 단체 활동가', at: V(-9.2, 0, -2.6), face: 1.6, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playMusic('shelter_r6', { fade: 1500 });
  if (!s.flags.o6_in) {
    await UI.fade(false, 900);
    await UI.caption('저녁 7시. 하람 초등학교 돔 체육관 · 임시 대피소.', 2400);
    await d.narr('(체육관 안은 젖은 사람들로 가득했다. 그리고 담요 더미 옆, 넥서스 마크가 찍힌 조끼를 입은 아이— 리암.)', { emph: true, cam: { pos: V(5.6, 3.2, 10.4), look: V(-1, 1.2, 5) } });
    d.place('olivia', V(0.6, 0, 7.4), 'riam'); d.faceEach('olivia', 'riam'); d.cam('two:olivia:riam');
    const b5 = s.path['5B'];
    if (b5 === 1) await d.line('olivia', '…6시에 간다고 했잖아. 연구소에 갔는데 차가 벌써 떠났어. 그런데 여기서 만나네.', { anim: 'sad', emph: true });
    else if (b5 === 0) await d.line('olivia', '토론 끝나고 반 애들이 탄원서 썼어. 하윤이 맨 먼저 이름 적었어. …너한테 주려고 들고 왔는데, 다 젖었다.', { anim: 'talk', emph: true });
    else await d.line('olivia', '……. 교실에서 아무 말도 못 했어. 미안해. 그래서 왔어.', { anim: 'sad', emph: true });
    await d.line('riam', '길이 열릴 때까지 대피소를 도우래. 홍보 사진도 찍는대. …그래도 담요 나르는 건 좋아.', { cam: 'close:riam', anim: 'talk' });
    d.faceEach('tony', 'olivia');
    await d.line('tony', '수리점은 물에 잠겼다. 우리는 여기 있을 거야. 올리비아, 리암 눈에 띄는 데 있어. 둘 다.', { anim: 'talk', cam: 'close:tony' });
    await d.line('olivia', '(엄마 녹음기, 2층 선반에 두고 나왔는데…. 물이 2층까지 차면—)', { cam: 'close:olivia' });
    s.flags.o6_in = true; d.save();
  } else await UI.fade(false, 800);
  const QS = ['c6q1', 'c6q6', 'c6q7', 'c6q8', 'c6q9', 'c6q10'];
  const X = explorer(d, QS, '대피소 돕기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('speaker', V(0, 0, -8.0), '대피소 반장', 'c6q1', async () => { X.meetAt('speaker', V(0, 0, -8.0)); d.cam({ pos: V(1.6, 1.6, -6.6), look: V(0, 1.9, -10) }); await d.line('speaker', '넥서스에서 광고지를 잔뜩 보내 왔네. 비상 배터리 광고야. 이거 벽에 붙여도 될까?', { anim: 'think' }); await d.quiz('c6q1', '대피소 반장'); }),
    spot('staff', V(-4.6, 0, -1.4), '담요를 나누는 직원', 'c6q6', async () => { X.meetAt('staff', V(-4.6, 0, -1.2)); await d.line('staff', '담요가 모자라서 천을 잘라 나눠야 해. 똑같이. 계산 좀 도와줄래?', { anim: 'talk' }); await d.quiz('c6q6', '담요를 나누는 직원'); await d.line('staff', '아까 저 넥서스 조끼 입은 애도 똑같이 계산해 주더라. 착한 애야.', { anim: 'yes' }); }),
    spot('manager', V(5.6, 0, 2.8), '돔 체육관 관리인', 'c6q7', async () => { X.meetAt('manager', V(5.6, 0, 2.6)); await d.line('manager', '올리비아구나. 이 체육관 바닥이 완전한 원인 거 알지? 6학년이면 원주율 배웠겠네.', { anim: 'talk' }); await d.quiz('c6q7', '돔 체육관 관리인'); }),
    spot('band', V(6.4, 0, 5.4), '안전 띠를 두르는 자원봉사자', 'c6q8', async () => { X.meetAt('band', V(6.2, 0, 5.2)); await d.line('band', '전선이 지나는 바깥쪽에 안전 띠를 둘러야 해. 띠를 얼마나 잘라 와야 할까?', { anim: 'think' }); await d.quiz('c6q8', '안전 띠를 두르는 자원봉사자'); }),
    spot('activist', V(-8.2, 0, -1.4), '구호 단체 활동가', 'c6q9', async () => { X.meetAt('activist', V(-8.0, 0, -1.2)); d.cam({ pos: V(-6.4, 1.8, -0.4), look: V(-11, 2.2, -4.6) }); await d.line('activist', '우리는 세계 여러 곳에서 구호 활동을 해. 사람이 많이 사는 곳일수록 도움도 많이 필요하지.', { anim: 'talk' }); await d.quiz('c6q9', '구호 단체 활동가'); }),
    spot('place', V(-6.4, 0, 3.2), '배치 안내 로봇', 'c6q10', async () => { X.meetAt('place', V(-6.2, 0, 3.0)); d.cam({ pos: V(-4.8, 1.5, 2.2), look: V(-7.6, 0.8, 4.4) }); await d.line('place', '삐. 구역별 배치 안내. 오늘 밤 이 구역은 인구 밀도가 매우 높습니다. 참고 자료: 세계에서 인구가 적은 지역.', { name: '배치 안내 로봇' }); await d.quiz('c6q10', '배치 안내 로봇'); }),
  ];
  X.objective();
  if (X.done() < QS.length) await d.explore('대피소 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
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
  d.save('ch6-alley');
}

/* ---------- 밤 9시 10분, 물에 잠긴 골목 (문항 4) → 🗺 6A ---------- */
async function alley(d) {
  const s = d.state; d.save('ch6-alley');
  await UI.fade(true, 0);
  const map = await d.setMap(() => buildOldTown({ mode: 'flood' }), {
    olivia: { name: '올리비아', at: V(34.2, 0, -5.4), face: -Math.PI / 2, motions: OLI },
    rumor: { model: 'npc4', name: '지붕 위에서 소리치는 주민', at: 'rumor', face: Math.PI, motions: NPC },
    cardnews: { model: 'npc1', name: '창문으로 영상을 보여 주는 주민', at: 'cardnews', face: 0, motions: NPC },
    teen: { model: 'npc2', name: '사진 찍는 중학생', at: 'teen', face: Math.PI, motions: NPC },
    volunteer: { model: 'npc3', name: '모래주머니를 쌓는 자원봉사자', at: 'volunteer', face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  playMusic('flood_r6', { fade: 1000 });
  await UI.fade(false, 800);
  if (!s.flags.o6_alley_in) {
    d.cam({ pos: V(30.8, 2.0, -3.4), look: V(34.2, 1.0, -5.4) });
    await UI.caption('밤 9시 10분. 옛 주거구역 · 물에 잠긴 큰길.', 2200);
    await d.narr('(삼촌 몰래 대피소를 빠져나왔다. 엄마의 녹음기. 이번에는 내가 지킨다. 흙탕물이 무릎까지 찬다.)', { emph: true });
    s.flags.o6_alley_in = true; d.save();
  }
  const QS = ['c6q2', 'c6q3', 'c6q4', 'c6q5'];
  const X = explorer(d, QS, '수리점까지 가기', () => s.flags.o6_rec);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.flags.o6_rec) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const front = (n, dz) => { const p = d.pt(n); return V(p.x, 0, p.z + dz); };
  const hs = [
    spot('teen', 'teen', '사진 찍는 중학생', 'c6q3', async () => { X.meetAt('teen', front('teen', -1.6)); await d.line('teen', '대피소 사람들 사진 찍었는데, 이거 지금 다 올리면 조회 수 대박이겠지?', { anim: 'talk' }); await d.quiz('c6q3', '사진 찍는 중학생'); await d.line('olivia', '(사진은 남기는 거지, 남을 구경거리로 만드는 게 아니야. …엄마도 그랬을까.)', { cam: 'close:olivia' }); }),
    spot('volunteer', 'volunteer', '모래주머니를 쌓는 자원봉사자', 'c6q5', async () => { X.meetAt('volunteer', front('volunteer', -1.6)); await d.line('volunteer', '여기 둑 구간 나누는 것만 도와줘! 그럼 골목 길 터 줄게!', { anim: 'talk' }); await d.quiz('c6q5', '모래주머니를 쌓는 자원봉사자'); }),
    spot('cardnews', 'cardnews', '창문으로 영상을 보여 주는 주민', 'c6q2', async () => { X.meetAt('cardnews', front('cardnews', 1.6)); await d.line('cardnews', '얘! 이 영상들 봤니? 둑이 폭파됐대! 어떤 걸 믿어야 할지 모르겠어.', { anim: 'think' }); await d.quiz('c6q2', '창문으로 영상을 보여 주는 주민'); }),
    spot('rumor', 'rumor', '지붕 위에서 소리치는 주민', 'c6q4', async () => { X.meetAt('rumor', front('rumor', -1.6)); d.cam({ pos: V(-18.6, 1.4, 3.6), look: V(-20, 3.6, 8) }); await d.line('rumor', '저 전광판 좀 봐! 넥서스 타워는 끄떡없대! 나도 이사 갈까 봐!', { anim: 'point' }); await d.quiz('c6q4', '지붕 위에서 소리치는 주민'); }),
    { id: 'shop', at: V(-9, 0, 5.2), label: '★ 토니 수리점 (엄마의 녹음기)', main: true, radius: 1.8, after, enabled: () => !s.flags.o6_rec, run: async () => {
      d.place('olivia', V(-9, 0, 5.2), V(-9, 1.6, 7.4)); d.cam({ pos: V(-7.2, 1.6, 3.0), look: V(-9, 1.6, 7.0) });
      await d.narr('(셔터 아래로 물이 콸콸 들어간다. 계단으로 뛰어 올라가 2층 선반— 있다. 엄마의 녹음기. 비닐봉지로 세 겹 쌌다.)', { emph: true });
      O.play('pickup');
      await d.line('olivia', '찾았다. …엄마, 이번엔 내가 지켰어.', { cam: 'close:olivia', emph: true });
      s.flags.o6_rec = true; d.save();
    } },
  ];
  X.objective();
  if (X.done() < QS.length || !s.flags.o6_rec) await d.explore('수리점까지 가기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.place('olivia', V(-6.4, 0, 3.4), V(-12, 1, 3.4));
  d.cam({ pos: V(-4.6, 1.6, 2.2), look: V(-6.6, 1.3, 3.6) });
  UI.sfx('tick');
  await d.narr('(메시지 보냄: 「대피소에서 나왔어. 토니 수리점 쪽 골목. 물이 너무 빨리 차. 리암 어디야」)', { emph: true });
  await d.narr('(…읽지 않음.)');
  await d.line(null, '올리비아? 리암이 탄 이송차 신호가 끊겼다 이어졌다 해. 넥서스 회수 드론이 그 신호를 쫓고 있어. …어디야? 혼자야?', { name: SEO, emph: true });
  UI.sfx('tick');
  await d.line(null, '올리비아! 대피소에 없어서 미치는 줄 알았다! 거기 꼼짝 말고 있어. 차 가지고 간다. 10분, 아니 15분.', { name: '토니 삼촌 (전화)', emph: true });
  playMusic('choice_r5', { fade: 800 });
  d.cam('close:olivia');
  const c = await d.choice('6A', '물은 계속 차오른다. 올리비아는…', [
    { label: '삼촌을 기다린다 — 같이 가야 리암을 찾을 수 있어', flag: 'o6_wait' },
    { label: '혼자 쫓아간다 — 15분이면 너무 늦어', flag: 'o6_alone' },
  ]);
  if (c.index === 0) { await d.line('olivia', '…알았어. 기다릴게. 대신 빨리 와.', { cam: 'close:olivia' }); d.bond('tony', 5); }
  else { UI.sfx('glitch'); await d.line('olivia', '삼촌, 미안. 길은 내가 찾을게. 옥상으로 가면 물이 없어.', { cam: 'close:olivia', emph: true }); d.bond('riam', 5); }
  d.hide(); await UI.fade(true, 700);
  d.save('ch6-branch');
}

/* ---------- 🗺 ① 토니를 기다림: 차 (★ 라디오와 전광판 · 문항 2 · 액션 「빗길 우회로」) ---------- */
async function carTony(d) {
  const s = d.state; d.save('ch6-branch');
  await UI.fade(true, 0);
  const map = await d.setMap(() => buildOldTown({ mode: 'flood' }), {
    olivia: { name: '올리비아', at: V(-6.4, 0, 3.4), face: Math.PI / 2, motions: OLI },
    tony: { name: '토니 삼촌', at: V(4.0, 0, 2.4), face: -Math.PI / 2, motions: TONY },
    traffic: { robot: 'bitty', name: '교통정리 로봇', tint: 0.08, at: 'traffic', face: -Math.PI / 2 },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  playMusic('flood_r6', { fade: 1000 });
  await UI.fade(false, 800);
  if (!s.flags.o6_car_in) {
    await UI.caption('밤 9시 25분.', 1600);
    d.place('tony', V(-4.6, 0, 3.0), 'olivia'); d.faceEach('olivia', 'tony'); d.cam('two:olivia:tony');
    await d.line('tony', '이 녀석이…! 혼자 물에 들어가면 어떡해!', { anim: 'argue', cam: 'close:tony' });
    await d.line('olivia', '엄마 녹음기. 2층에서 찾았어. …그리고 리암이 탄 차 신호가 끊겼대.', { anim: 'talk2', cam: 'close:olivia' });
    T.setFace?.({ sad: 0.3 });
    await d.line('tony', '……. 혼내는 건 나중에 하자. 차는 골목 입구에 있어. 리암부터 찾는다. 길 안내는 네가 해.', { anim: 'talk', cam: 'close:tony', emph: true });
    T.setFace?.({});
    s.flags.o6_car_in = true; d.save();
  }
  if (!s.mg.media || (s.mg.media.stars || 0) < 2) {
    d.cam({ pos: V(-3.0, 1.4, 1.6), look: V(-8, 1.0, 2.0) });
    await d.narr('(낡은 차 안. 와이퍼가 삐걱거린다. 라디오가 지직거리고, 앞 유리 너머로 도로 전광판들이 번쩍인다.)');
    d.hide();
    const r = await withMusic('media_o6', () => playMedia('car'));
    s.mg.media = { stars: Math.max(s.mg.media?.stars || 0, r.stars), mistakes: r.mistakes, variant: 'car' }; d.save();
    playMusic('flood_r6', { fade: 800 });
  }
  if (!s.quiz.c6q11?.done) {
    d.faceEach('olivia', 'tony'); d.cam('ots:olivia:tony');
    await d.line('tony', '물속에선 차가 기어가. 아까 구조 보트가 우릴 앞질러 가더라. 같은 시간인데 말이야.', { anim: 'think' });
    await d.quiz('c6q11', '토니 삼촌', { npc: '토니 삼촌' });
  }
  if (!s.quiz.c6q12?.done) {
    d.cam({ pos: V(15.6, 1.5, 0.6), look: V(18, 0.8, 2.4) });
    await d.line('traffic', '삐. 침수 구간 우회 차량 안내. 출발 전 안전 수칙을 확인하십시오.', { name: '교통정리 로봇' });
    await d.quiz('c6q12', '교통정리 로봇', { npc: '교통정리 로봇' });
  }
  d.hide();
  if (!s.mg.drive || (s.mg.drive.stars || 0) < 2) {
    const r = await withMusic('drive_o6', () => playDrive(d));
    s.mg.drive = { stars: Math.max(s.mg.drive?.stars || 0, r.stars), hits: r.hits }; d.save();
  }
  await UI.fade(true, 600);
  d.save('ch6-crash');
}

/* ---------- 🗺 ② 혼자 쫓아감: 옥상 (★ 휴대폰과 전광판 · 문항 2 · 액션 「옥상 건너기」) ---------- */
async function roofAlone(d) {
  const s = d.state; d.save('ch6-branch');
  await UI.fade(true, 0);
  await d.setMap(() => buildRooftop({ towers: true, dark: true }), {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI, motions: OLI },
    keeper: { robot: 'bitty', name: '옥상 관리 로봇', tint: 0.3, at: 'keeper', face: 0 },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('flood_r6', { fade: 1000 });
  await UI.fade(false, 800);
  if (!s.flags.o6_roof_in) {
    d.cam({ pos: V(6.8, 2.2, 4.4), look: V(0, 1.2, -3) });
    await UI.caption('밤 9시 20분. 수리점 건물 옥상.', 1800);
    await d.narr('(비상계단을 끝까지 올랐다. 아래는 온통 흙탕물. 위로는 옥상과 옥상이 공사용 판자로 이어져 있다.)', { emph: true });
    s.flags.o6_roof_in = true; d.save();
  }
  const QS = ['c6q11', 'c6q12'];
  const X = explorer(d, QS, '옥상에서 길 찾기', () => s.mg.media && s.mg.media.stars >= 2);
  const after = () => { X.objective(); if (X.done() >= QS.length && s.mg.media?.stars >= 2) d.endExplore('all'); };
  const hs = [
    { id: 'edge', at: 'edge', label: '옥상 끝 (물길 내려다보기)', after, enabled: () => !s.quiz.c6q11?.done, run: async () => {
      d.place('olivia', 'edge', V(-1.2, 0, -12)); d.cam({ pos: V(0.6, 2.4, -2.6), look: V(-2, -2, -14) });
      await d.narr('(아래 큰길. 토니 삼촌 차 같은 차가 물속을 기어가고, 그 옆을 구조 보트가 미끄러지듯 앞질러 간다.)');
      await d.quiz('c6q11', '옥상에서 본 물길', { npc: '옥상에서 본 물길' }); d.hide();
    } },
    { id: 'keeper', at: 'keeper', label: '옥상 관리 로봇', after, enabled: () => !s.quiz.c6q12?.done, run: async () => {
      const p = d.pt('keeper'); d.place('olivia', V(p.x + 1.2, 0, p.z + 0.8), 'keeper'); d.face('keeper', 'olivia', true); d.cam('ots:olivia:keeper');
      await d.line('keeper', '삐. 폭풍 경보. 어린이는 옥상 출입 금지입니다. …아래 도로 안전 안내를 대신 읽어 드릴까요?', { name: '옥상 관리 로봇' });
      await d.quiz('c6q12', '옥상 관리 로봇', { npc: '옥상 관리 로봇' }); d.hide();
    } },
    { id: 'phone', at: 'center', label: '★ 휴대폰과 전광판으로 길 찾기', main: true, radius: 1.8, after, enabled: () => !s.mg.media || (s.mg.media.stars || 0) < 2, run: async () => {
      d.place('olivia', 'center', V(-1.2, 1.6, -12)); d.cam({ pos: V(1.6, 1.8, 1.8), look: V(-0.6, 1.4, -2) });
      await d.narr('(휴대폰 배터리 18%. 옥상 너머 타워 지역의 대형 전광판들이 번쩍인다.)');
      d.hide();
      const r = await withMusic('media_o6', () => playMedia('roof'));
      s.mg.media = { stars: Math.max(s.mg.media?.stars || 0, r.stars), mistakes: r.mistakes, variant: 'roof' }; d.save();
      playMusic('flood_r6', { fade: 800 });
    } },
  ].filter(h => h.enabled());
  X.objective();
  if (hs.length) await d.explore('옥상에서 길 찾기', hs, { count: `${X.done()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  d.hide();
  if (!s.mg.roofrun || (s.mg.roofrun.stars || 0) < 2) {
    const r = await withMusic('roof_o6', () => playRoofRun(d));
    s.mg.roofrun = { stars: Math.max(s.mg.roofrun?.stars || 0, r.stars), falls: r.falls }; d.save();
  }
  await UI.fade(true, 600);
  d.save('ch6-crash');
}

/* ---------- 모든 길이 만나는 곳: 큰길 서쪽 끝 이송차 사고 현장 ---------- */
async function crash(d) {
  const s = d.state; d.save('ch6-crash');
  const withTony = s.path['6A'] !== 1;
  await UI.fade(true, 0);
  const map = await d.setMap(() => buildOldTown({ mode: 'flood' }), {
    olivia: { name: '올리비아', at: V(-21.6, 0, -2.6), face: -Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: V(-28.4, 0, -5.0), face: 0, motions: LIAM },
    driver: { ...DRIVER, at: V(-30.2, 0, -3.8), face: Math.PI / 2 },
    tony: { name: '토니 삼촌', at: V(-20.4, 0, -1.6), face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);
  if (!withTony) d.show('tony', false);
  d.cast.driver.play('kneel'); R.play('kneel'); d.face('riam', 'driver');
  playMusic('flood_r6', { fade: 1000 });
  d.cam({ pos: V(-19.4, 2.2, -0.6), look: V(-29, 1.0, -4.4) });
  await UI.fade(false, 900);
  await UI.caption('밤 9시 50분. 큰길 서쪽 끝, 다리 앞.', 2000);
  await d.narr(withTony ? '(헤드라이트 불빛 속에, 비스듬히 멈춘 넥서스 이송차. 경광등이 빙글빙글 돈다. 그 옆에— 다친 운전사의 다리를 붙들고 있는 리암.)' : '(역 비상 통로를 빠져나오자 바로 앞에 비스듬히 멈춘 넥서스 이송차. 경광등이 빙글빙글 돈다. 그 옆에— 다친 운전사의 다리를 붙들고 있는 리암.)', { emph: true });
  d.place('olivia', V(-26.4, 0, -3.6), 'riam'); R.play('idle'); d.place('riam', V(-28.0, 0, -4.6), 'olivia'); d.faceEach('olivia', 'riam');
  if (withTony) d.place('tony', V(-24.6, 0, -5.4), 'riam');
  d.cam('two:olivia:riam');
  await d.line('olivia', '리암!', { anim: 'point', emph: true });
  await d.line('riam', '올리비아…? 어떻게 여길—', { cam: 'close:riam', anim: 'think' });
  await d.line('olivia', withTony ? '라디오랑 전광판. 믿을 만한 것만 이었어. 삼촌이 운전했고.' : '휴대폰이랑 전광판. 믿을 만한 것만 골랐어. 옥상으로 왔어. …혼자.', { cam: 'close:olivia', anim: 'talk2', emph: true });
  await d.line('driver', '이 아이가 나를 끌어냈어. 회수 센터로 도망칠 수도 있었는데. …내가 증언할 거예요, 언젠가.', { cam: 'close:driver' });
  if (withTony) {
    await d.line('tony', '리암. 대피소에서 담요 나르던 거 봤다. …같이 가자. 집으로.', { cam: 'close:tony', anim: 'talk', emph: true });
    d.bond('tony', 3);
  }
  // 회수 드론
  const drone = makeDrone(); drone.position.set(-26, 9, -12); map.group.add(drone);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); map.group.add(beam);
  let t0 = performance.now();
  const hook = () => { const t = Math.min(1, (performance.now() - t0) / 1800); drone.position.set(-26 - 2 * t, 9 - 3 * t, -12 + 7.4 * t); beam.position.set(drone.position.x, drone.position.y - 3.5, drone.position.z); beam.material.opacity = 0.25 * t; };
  E.hooks.add(hook);
  playMusic('capture_r6', { fade: 600 });
  d.hide(); d.cam({ pos: V(-22.2, 3.2, 0.8), look: V(-28.0, 2.2, -4.6) });
  UI.sfx('glitch'); await UI.glitch(250);
  await UI.caption('[넥서스 회수 드론] L-14 신호 확인 · 회수를 집행합니다', 2400, { emph: true });
  await d.line('olivia', '안 돼! 놔! 리암, 내 손 잡아—!', { anim: 'no', emph: true, cam: 'close:olivia' });
  await d.narr('(하얀 탐조등이 리암을 감쌌다. 올리비아의 손끝에서, 리암의 젖은 소매가 미끄러져 나갔다.)', { emph: true, cam: { pos: V(-25.4, 1.6, -2.4), look: V(-28.0, 1.2, -4.6) } });
  await d.line('riam', '…기억 저장. 올리비아. 토니. 서 박사님. 도겸, 하윤, 지호… 대피소의 담요. 지우지 마세요.', { cam: 'xclose:riam' });
  d.show('riam', false); E.hooks.delete(hook); drone.parent?.remove(drone); beam.parent?.remove(beam);
  if (withTony) await d.line('tony', '……올리비아. 올리비아! 물에서 나와. 같이 찾자. 꼭 찾는다.', { cam: 'close:tony', anim: 'sad', emph: true });
  else await d.narr('(올리비아는 흙탕물 속에 주저앉았다. 주머니 속 비닐봉지 안에서, 엄마의 녹음기가 단단했다.)', { emph: true, cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 1200);
  await UI.caption('밤 11시. 넥서스 본사 지하 · 리셋 대기열.', 2600, { emph: true });
  d.save('ch6-summary');
}

/* ---------- 6장 결산 ---------- */
async function summary(d) {
  const s = d.state; d.save('ch6-summary');
  const qs = Array.from({ length: 12 }, (_, i) => 'c6q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  const alone = s.path['6A'] === 1;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 6장 · 폭풍의 밤',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: `주요 퀘스트 · ${alone ? '휴대폰과 전광판으로 길 찾기' : '라디오와 전광판으로 리암 찾기'}`, value: stars(s.mg.media?.stars) },
      { label: `액션 · ${alone ? '옥상 건너기' : '빗길 우회로'}`, value: stars(alone ? s.mg.roofrun?.stars : s.mg.drive?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA6_FLOW, path: s.path, next: '7장 · 9년 전 그날 (준비 중)',
  });
  await UI.titleCard('9년 전 그날', '올리비아 7장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch6-done');
}
