// 올리비아 3장 「들켜버린 마음」 — 월요일, 엄마(엘라)의 9주기. 리암·토니·오드리 3장과 같은 날.
//   07:00 수리점(삼촌과 엄마 사진) → 미래 수직농장 체험학습(문항 8 + ★ 「수직농장 관찰 도감」) → 수분 드론 소동 ★ 액션 「토마토를 받아라!」
//   → 14:00 화분 틀 사고: 리암이 올리비아를 구하다 팔 회로가 드러남 → 비상구 뒤 "리암. 너, 로봇이야?"
//   → 16:00 추모 공원(삼촌, 숙제 c3q8) → 저녁 교실 모둠 카드 뉴스(문항 5) ▶3A 하윤의 질문(비밀 지키기/알리기/거리 두기)
//   → 새벽 3시 17분 계단에서 들은 삼촌의 혼잣말 ▶3B → 다음 날 점심 운동장 벤치 "그게 우리 약속이야" → 결산
import { THREE } from './engine.js';
import { buildWorkshop } from './maps4.js';
import { buildFarmHall } from './maps3.js';
import { buildRuins } from './maps7.js';
import { buildSchool } from './maps_r1.js';
import { playCatch } from './mg_catch.js';
import { playPlant } from './mg_plant.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit', 'pickup', 'kneeldown', 'standup'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sit', 'kneel'];
const LIAM = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'think', 'wave', 'sit', 'point', 'kneel', 'sad'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'point', 'sad', 'sit'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const canvasMesh = (w, h, pw, ph, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
};

export const OLIVIA3_FLOW = [
  { id: '3A', label: '하윤의 질문 "리암, 로봇 맞지?"', options: [{ label: '비밀을 지킨다' }, { label: '사실을 말한다' }, { label: '거리를 둔다' }] },
  { id: '3B', label: '새벽 3시 17분, 삼촌의 혼잣말', options: [{ label: '수첩에 적는다' }, { label: '내일 엄마 얘기를 묻기로' }, { label: '이불을 뒤집어쓴다' }] },
];
export const OLIVIA3_SCENES = ['ch3-start', 'ch3-farm', 'ch3-exit', 'ch3-park', 'ch3-class', 'ch3-dawn', 'ch3-bench', 'ch3-summary', 'ch3-done'];

export async function runOlivia3(d, scene) {
  const i = Math.max(0, OLIVIA3_SCENES.indexOf(scene));
  if (i <= 0) await morning(d);
  if (i <= 1) await farm(d);
  if (i <= 2) await exitHall(d);
  if (i <= 3) await park(d);
  if (i <= 4) await classEvening(d);
  if (i <= 5) await dawn(d);
  if (i <= 6) await bench(d);
  if (i <= 7) await summary(d);
}

// 리암이 옆을 따라 걷기 (대화가 시작되면 멈춤)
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

/* ================= 월요일 아침 7시, 수리점 ================= */
async function morning(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch3-start') s.chapterStart = { ...s.bonds };
  for (const f of ['o3_keep', 'o3_tell', 'o3_distance', 'o3_note_dream', 'o3_ask_mom', 'o3_hide']) delete s.flags[f];
  d.save('ch3-start');
  await UI.fade(true, 0); await UI.titleCard('들켜버린 마음', '올리비아 3장');
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    olivia: { name: '올리비아', at: V(4.2, 0, 1.7), face: Math.PI, motions: OLI },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  // 식탁 위 엄마(엘라)의 사진 액자 — 토니 3장과 같은 물건
  { const p = E.map.points.table; const f = canvasMesh(200, 260, 0.2, 0.26, (g, w, h) => { g.fillStyle = '#5d4037'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3e5d0'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#8d6e63'; g.beginPath(); g.arc(w / 2, 110, 46, 0, 7); g.fill(); g.fillRect(w / 2 - 60, 160, 120, 80); g.fillStyle = '#c62828'; g.font = '700 22px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('엘라', w / 2, 236); });
    f.position.set(p.x + 0.3, p.y + 0.14, p.z - 0.25); f.rotation.y = 0.3; E.map.group.add(f); E.map.points.ella = f.position.clone(); }
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); T.setFace?.({ sad: 0.3 });
  playMusic('home_t1', { fade: 1500 });
  { const p = E.map.points.ella; d.cam({ pos: V(p.x + 0.7, p.y + 0.35, p.z + 0.6), look: p }); }
  await UI.fade(false, 1100);
  await UI.caption('월요일 아침 7시. 9년 전 오늘, 엄마가 떠났다.', 2800);
  await d.narr('(식탁 위에 엄마 사진이 나와 있다. 일 년에 딱 하루, 삼촌이 서랍에서 꺼내 놓는 사진.)');
  d.place('olivia', V(1.55, 0, 2.05), 'tony');
  d.cam({ pos: V(2.6, 1.6, 3.2), look: V(0.2, 1.0, 0.9) });
  await d.line('olivia', '삼촌, 나 오늘 체험학습이야. 미래 수직농장. 넥서스가 지은 데.', { anim: 'talk' });
  await d.line('tony', '하필 오늘이냐. …엄마 기일인 거 알지?', { cam: 'close:tony' });
  await d.line('olivia', '알아. 끝나면 추모 공원으로 바로 갈게. 오후 네 시. **국화 사 와.**', { cam: 'close:olivia', anim: 'yes', emph: true });
  await d.line('tony', '삼촌은 아침부터 가 있을게. 유족회 추모식이 열 시야.', { cam: 'close:tony' });
  if (s.flags.o2_ask_tony) {
    await d.line('olivia', '삼촌. 토요일 밤에 왔던 아저씨… "9년 전 화재 기록"이라고 했지. 오늘 밤 모임, 갈 거야?', { cam: 'close:olivia', anim: 'think' });
    await d.line('tony', '…오늘은 엄마 날이야. 그 얘기는 나중에.', { cam: 'close:tony' });
  } else if (s.flags.o2_note_kang) {
    await d.narr('(수첩 맨 뒷장의 한 줄이 떠올랐다. 「월요일 밤 9시, 옛 지하철 창고」. 오늘이 월요일이다.)', { emph: true });
  }
  T.setFace?.({});
  d.hide(); await UI.fade(true, 800);
  d.save('ch3-farm');
}

/* ================= 미래 수직농장 체험학습 ================= */
function farmCast() {
  return {
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI * 0.8, motions: OLI },
    riam: { name: '리암', at: 'spawn', face: 0, motions: LIAM },
    teacher: { model: 'npc4', name: '담임 윤 선생님', at: 'teacher', face: 0.4, motions: NPC },
    hayun: { model: 'npc3', name: '하윤', at: 'kidA', face: 1.2, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: 'broadcast', face: 0, motions: NPC },
    senior: { model: 'npc1', name: '영상 동아리 선배', at: 'senior', face: Math.PI, motions: NPC },
    staff: { model: 'npc5', name: '체험관 직원', at: 'staff', face: 0, motions: NPC },
    audrey: { name: '넥서스 로봇', at: 'desk', face: 0, motions: ['idle', 'talk', 'think'] },
    farmbot: { robot: 'bitty', name: '양액 관리 로봇', tint: 0.33, at: 'farmbot', face: 0 },
    florist: { robot: 'bitty', name: '꽃 가게 로봇', tint: 0.9, at: 'florist', face: 0 },
    guide: { robot: 'bitty', name: '지형관 안내 로봇', tint: 0.12, at: 'riverGuide', face: Math.PI },
  };
}

async function farm(d) {
  const s = d.state; d.save('ch3-farm');
  await d.setMap(buildFarmHall, farmCast());
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playMusic('farm_r3', { fade: 1200 });
  if (!s.flags.o3_arrive) {
    d.place('olivia', V(-2.6, 0, 12.0), V(0, 2, 6)); d.place('riam', V(-3.6, 0, 12.4), 'olivia'); d.place('teacher', V(-0.8, 0, 10.6), 'olivia');
    d.cam({ pos: V(-0.6, 1.8, 15.2), look: V(-3.0, 1.3, 11.6) });
    await UI.fade(false, 900);
    await UI.caption('체험학습 — 뉴하람 미래 수직농장 · 세계 지형관.', 2600);
    await d.line('teacher', '자, 오늘 본 것은 다음 주에 **카드 뉴스**로 만들어 학교 누리집에 올릴 거예요. 사진 담당은— 올리비아, 부탁해요.', { emph: true, anim: 'talk' });
    await d.line('olivia', '네. (사진이라면 자신 있어.)', { anim: 'yes', cam: 'close:olivia' });
    d.faceEach('olivia', 'riam');
    await d.line('olivia', '리암, 같이 다니자. 너는 이름표 들어. 나는 찍을게.', { anim: 'talk', cam: 'ots:riam:olivia' });
    await d.line('riam', '알았어. …저기, 안내 데스크.', { cam: 'close:riam' });
    d.cam({ pos: V(2, 1.9, 9.6), look: V(0, 1.2, 8.4) });
    await d.narr('(안내 데스크 앞, 화분 부품 상자를 든 여성형 넥서스 로봇이 서 있다. 그 로봇이 고개를 돌려 리암을 오래 봤다. 리암도 그 로봇을 봤다.)');
    await d.line('olivia', '(…둘이 아는 사이야? 로봇이랑?)', { cam: 'close:olivia', anim: 'think' });
    s.flags.o3_arrive = true; d.save();
  } else await UI.fade(false, 500);
  d.hide();
  const QS = ['c3q1', 'c3q3', 'c3q4', 'c3q5', 'c3q11', 'c3q12', 'c3q13', 'c3q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const mainDone = () => (s.mg.plant?.stars || 0) >= 2;
  const objective = () => UI.setObjective('체험관 둘러보기 · 카드 뉴스 사진', `${done()} / ${QS.length}${mainDone() ? '' : ' · ★ 관찰 도감'}`);
  const stop = follow(d, 'riam');
  const meet = (who, pos, cam) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); const p = O.root.position; d.place('riam', V(p.x + 1.0, 0, p.z + 0.8), who); d.cam(cam || `ots:olivia:${who}`); };
  const shot = async t => { UI.sfx('tick'); await d.narr(t); };
  const after = () => { objective(); if (done() >= QS.length && mainDone()) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    { id: 'book', at: V(0.6, 0, -1.2), label: '★ 휴게 탁자에서 관찰 도감 만들기', main: true, after, enabled: () => !mainDone(), run: async () => {
      d.place('olivia', V(0.6, 0, -1.2), V(0.6, 0.8, -3.0)); d.place('riam', V(1.7, 0, -1.4), V(0.6, 0.8, -3.0));
      d.cam({ pos: V(2.4, 1.7, 0.6), look: V(0.8, 1.0, -1.8) });
      await d.line('olivia', '예쁜 사진만 찍으면 카드 뉴스가 그냥 홍보물이 돼. 식물이 어떻게 사는지 보이게 찍을 거야. 관찰 도감처럼.', { anim: 'talk' });
      await d.line('riam', '좋아. 나는 이름표를 붙일게.', { cam: 'close:riam' });
      d.hide();
      const r = await withMusic('plant_o3', () => playPlant());
      s.mg.plant = { stars: Math.max(s.mg.plant?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
      playMusic('farm_r3');
      d.cam({ pos: V(2.4, 1.7, 0.6), look: V(0.8, 1.0, -1.6) });
      await d.line('riam', '"하나가 멈추면 전부 시든다." …좋은 문장이야.', { cam: 'close:riam' });
      await d.line('olivia', '그치? 사람도 그래. 우리 동네도.', { anim: 'yes', cam: 'close:olivia' });
      d.bond('riam', 2);
    } },
    spot('ad', 'ad', '정류장 쪽 체험관 안내판', 'c3q1', async () => { d.place('olivia', V(9.6, 0, 13.6), V(11.2, 1.3, 13.6)); d.cam({ pos: V(8.4, 1.6, 12.4), look: V(11.2, 1.3, 13.6) }); { const p = O.root.position; d.place('riam', V(p.x - 0.4, 0, p.z - 1.1), 'olivia'); }
      await d.narr('(체험관 입구 안내판. "먹으면 키가 쑥쑥!" 큰 글씨 옆에 웃는 아이 사진.)'); await d.quiz('c3q1', '체험관 입구 안내판', { npc: '체험관 입구 안내판' }); await shot('(찰칵. 「근거: 모두 그렇게 말했어요」 부분을 가까이.)'); }),
    spot('dogyeom', 'broadcast', '카드 뉴스 취재하는 도겸', 'c3q3', async () => { meet('dogyeom', V(-1, 0, -1.8)); await d.line('dogyeom', '올리비아! 너 사진 담당이지? 나는 글 담당. 근데 카드 뉴스는 왜 글을 이렇게 짧게 써?', { anim: 'talk' }); await d.quiz('c3q3', '도겸 (신문부)', { npc: '도겸 (신문부)' }); await d.line('dogyeom', '오케이, 짧게 핵심만! 사진 좋은 거 부탁해.', { anim: 'yes' }); }),
    spot('senior', 'senior', '영상 동아리 선배', 'c3q4', async () => { meet('senior', V(6, 0, 4.0)); await d.line('senior', '너 사진 잘 찍는다며? 우리 체험학습 영상에 배경 음악 넣을 건데, 아무 노래나 넣으면 안 되지?', { anim: 'think' }); await d.quiz('c3q4', '영상 동아리 선배'); await d.line('senior', '역시. 남의 음악도 남의 사진도, 허락이 먼저야.', { anim: 'yes' }); }),
    spot('farmbot', 'farmbot', '양액 관리 로봇', 'c3q5', async () => { d.place('olivia', V(-4.5, 0, -7.0), 'farmbot'); d.face('farmbot', 'olivia', true); d.cam({ pos: V(-3.2, 1.6, -6.2), look: V(-4.5, 0.9, -8.4) }); { const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z + 0.5), 'farmbot'); }
      await d.line('farmbot', '삐빅. 양액 분배 계산 중. 나누는 수가 분수라서 회로가 뜨거워요.', { name: '양액 관리 로봇' }); await d.quiz('c3q5', '양액 관리 로봇'); await d.line('riam', '(작게) …회로가 뜨거우면 쉬어도 됩니다.', { cam: 'close:riam' }); await d.line('olivia', '(…로봇한테 존댓말? 쟤 진짜 별나.)', { cam: 'close:olivia', anim: 'think' }); }),
    spot('guide', 'riverGuide', '지형관 산지 모형', 'c3q11', async () => { d.place('olivia', V(6, 0, -3.4), V(6, 1, -7)); d.face('guide', 'olivia', true); d.cam({ pos: V(7.8, 2.4, -2.6), look: V(6, 0.9, -7) }); { const p = O.root.position; d.place('riam', V(p.x - 1.1, 0, p.z + 0.4), V(6, 1, -7)); }
      await d.line('guide', '세계 지형관입니다! 이쪽은 높은 산지, 저쪽은 큰 강이 흐르는 들판입니다.', { name: '지형관 안내 로봇' }); await d.quiz('c3q11', '지형관 안내 로봇'); await shot('(찰칵. 산비탈의 계단식 밭. 위에서 보면 등고선 같다.)'); }),
    spot('coast', 'coast', '해안·화산 전시', 'c3q12', async () => { d.place('olivia', V(13, 0, -4.2), V(13, 1, -7)); d.cam({ pos: V(13, 2.6, -2.8), look: V(13, 0.8, -7) }); { const p = O.root.position; d.place('riam', V(p.x - 1.1, 0, p.z + 0.4), V(13, 1, -7)); }
      await d.narr('(갯벌, 모래 해안, 바위 절벽 모형. 구석에는 김이 피어오르는 작은 화산 모형과 사진들이 붙어 있다.)'); await d.quiz('c3q12', '해안·화산 전시', { npc: '화산 지형 사진 설명판' }); }),
    spot('micro', 'micro', '현미경 체험 부스', 'c3q13', async () => { d.place('olivia', V(-3.6, 0, 5.4), V(-3.6, 1, 6.4)); d.cam({ pos: V(-2.2, 1.7, 4.2), look: V(-2.9, 1.3, 6.5) }); { const p = O.root.position; d.place('riam', V(p.x - 1.0, 0, p.z - 0.6), V(-3.6, 1, 6.4)); }
      await d.narr('(현미경 옆 화면에 물에 키운 상추 뿌리가 크게 떠 있다. 하얀 솜털 같은 게 잔뜩이다.)'); await d.quiz('c3q13', '현미경 체험 부스'); await d.line('riam', '(작게) 저 털이 많을수록 물을 잘 마십니다.', { cam: 'close:riam' }); }),
    spot('florist', 'florist', '꽃 가게 로봇', 'c3q14', async () => { d.place('olivia', V(-14.5, 0, 3.8), 'florist'); d.face('florist', 'olivia', true); d.cam({ pos: V(-13.2, 1.5, 2.8), look: V(-14.5, 1.1, 5.2) }); { const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z - 0.3), 'florist'); }
      await d.line('florist', '어서 오세요! 오늘 국화가 많이 나가네요. 잎 이야기를 하나 들어 보실래요?', { name: '꽃 가게 로봇' }); await d.quiz('c3q14', '꽃 가게 로봇'); await d.line('olivia', '(국화… 삼촌이 사 오겠지.)', { cam: 'close:olivia', anim: 'sad' }); }),
  ];
  objective();
  { const list = hs.filter(h => h.enabled()); if (list.length) await d.explore('체험관 둘러보기', list, { count: `${done()} / ${QS.length}` }); }
  stop(); UI.setExplore(false); UI.setObjective('');
  // 수분 드론 소동 → 액션
  if ((s.mg.catch?.stars || 0) < 2) {
    UI.sfx('glitch');
    d.place('olivia', V(-5, 0, 2.6), 'staff'); d.place('riam', V(-3.8, 0, 2.9), 'staff'); d.face('staff', 'olivia', true); d.cam('ots:olivia:staff');
    await d.line('staff', '큰일이에요! 이웃 농장 수분 드론들이 신호가 꼬여서 토마토를 쪼고 있어요! **바닥에 떨어지면 못 팔아요!**', { anim: 'talk', emph: true });
    await d.line('riam', '올리비아, 바구니. 드론은 내가 볼게.', { cam: 'close:riam' });
    await d.line('olivia', '드론을 네가 어떻게— 아 몰라, 일단 받자!', { cam: 'close:olivia', anim: 'no' });
    d.hide();
    const r = await withMusic('catch_o3', () => playCatch(d, { runner: 'olivia', helper: 'riam' }));
    s.mg.catch = { stars: Math.max(s.mg.catch?.stars || 0, r.stars), caught: r.caught }; d.save();
    playMusic('farm_r3');
    d.place('olivia', V(-5, 0, 2.6), 'staff'); d.place('riam', V(-3.8, 0, 2.9), 'olivia'); d.face('staff', 'olivia', true); d.cam('ots:olivia:staff');
    await d.line('staff', `토마토 ${r.caught}개를 지켰어요! 고마워요. …그런데 드론들은 어떻게 멈춘 거죠? 손을 뻗으니까 그냥 툭툭 떨어지던데.`, { anim: 'think' });
    await d.line('riam', '…운이 좋았어요.', { cam: 'close:riam' });
    await d.line('olivia', '(운? 손을 뻗을 때마다 하나씩 떨어졌는데. 손끝에서 파란 게 번쩍했어.)', { cam: 'close:olivia', anim: 'think', emph: true });
    d.hide();
  }
  if (!s.flags.o3_incident) { s.flags.o3_incident = true; d.save(); await UI.caption('오후 2시. 마지막으로 모두 매달린 화분 틀 아래에 모였다.', 2200); await incident(d); }
  d.save('ch3-exit');
}

// 화분 틀 사고 — 올리비아 쪽에서
async function incident(d) {
  const E = d.E, R = d.cast.riam, O = d.cast.olivia, map = E.map;
  d.hide(); UI.setObjective('');
  d.place('olivia', V(0.5, 0, 1.4), V(-6, 2, -4)); d.place('riam', V(2.6, 0, 3.0), 'olivia');
  d.place('hayun', V(-2.4, 0, 1.6), 'olivia'); d.place('dogyeom', V(3.4, 0, 0.6), 'olivia'); d.place('teacher', V(-2.4, 0, -0.8), 'olivia'); d.place('audrey', V(-3.2, 0, 3.6), 'olivia');
  d.cam({ pos: V(-1.2, 1.5, 3.8), look: V(0.6, 2.6, 0.6) });
  await d.narr('(생장등 아래 매달린 화분 틀. 분홍 불빛이 예뻐서, 올리비아는 셔터를 눌렀다. 찰칵.)');
  UI.sfx('impact');
  await d.narr('(끼익— 머리 위에서 금속이 비틀리는 소리.)', { emph: true });
  const rig = map.rig, y0 = rig.position.y;
  await new Promise(res => { let t = 0; const hook = dt => { t += dt; rig.rotation.z = Math.sin(t * 30) * 0.03 * Math.min(1, t * 2); if (t > 0.6) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  await d.line('riam', '올리비아!!', { emph: true, cam: 'close:riam' });
  map.cables.forEach((c, i) => { if (i < 2) c.visible = false; });
  R.play('run', 0.1); d.cam({ pos: V(4.6, 1.4, 5.0), look: V(1.2, 1.0, 1.6) });
  const from = R.root.position.clone(), to = V(0.9, 0, 2.3);
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 3.2; R.root.position.lerpVectors(from, to, Math.min(1, k)); rig.position.y = y0 - (y0 - 0.55) * Math.min(1, k * k); rig.rotation.z = Math.min(0.28, k * 0.28); rig.position.z = 1.2 - 0.2 * Math.min(1, k); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  O.root.position.set(-1.0, 0, 3.0); O.faceTowards(R.root.position, true); O.play('kneeldown'); R.faceTowards(O.root.position, true); R.play('kneel');
  UI.sfx('impact'); await UI.glitch(250);
  const arm = R.vrm?.humanoid?.getNormalizedBoneNode('rightLowerArm');
  const sparkG = new THREE.Group(); const glow = new THREE.PointLight(0x6fd3ff, 6, 3, 2); sparkG.add(glow);
  const sparks = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x9fe8ff : 0xffffff })); sparkG.add(m); sparks.push({ m, v: V((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6), life: Math.random() }); }
  E.scene.add(sparkG);
  const sparkHook = dt => { const p = arm ? arm.getWorldPosition(V(0, 0, 0)) : R.root.position.clone().add(V(0.2, 0.9, 0)); sparkG.position.copy(p); glow.intensity = 4 + Math.random() * 4; sparks.forEach(sp => { sp.life += dt * 1.6; if (sp.life > 1) { sp.life = 0; sp.m.position.set(0, 0, 0); sp.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6); } sp.m.position.addScaledVector(sp.v, dt * 0.35); sp.v.y -= dt * 3; }); };
  E.hooks.add(sparkHook);
  d.cam({ pos: V(-1.9, 1.0, 3.9), look: V(0.9, 0.8, 2.3) });
  await d.line('riam', '…괜찮아? 다친 데 없어?', { cam: { pos: V(-1.9, 1.0, 3.9), look: V(0.9, 0.9, 2.3) } });
  d.cam({ pos: V(1.9, 0.9, 4.0), look: V(0.9, 0.7, 2.3) });
  await d.narr('(찢어진 소매 사이로 피 대신 푸른빛이 새어 나왔다. 가느다란 선들이 반짝이고, 작은 불꽃이 튀었다.)', { emph: true });
  O.setFace?.({ surprised: 0.6 });
  await d.line('olivia', '……리암. 네 팔……', { cam: 'close:olivia' });
  O.setFace?.({});
  await d.line('hayun', '야… 쟤 팔에서 빛 나…', { cam: { pos: V(-0.6, 1.6, 6.0), look: V(0.2, 1.0, 2.2) } });
  await d.line('dogyeom', '리암이… 로봇이었어?', { anim: 'no' });
  await d.narr('(리암이 고개를 숙이더니, 아무 말 없이 일어나 비상구 쪽으로 걸어갔다. 얼굴을 돌린 채로.)', { cam: { pos: V(3.4, 1.8, 6.2), look: V(-4, 1.0, -4) } });
  R.play('walk'); d.hide();
  const lf = R.root.position.clone(), lt = V(-12, 0, -11);
  await new Promise(res => { let k = 0; const hook = dt => { k += dt * 0.55; R.root.position.lerpVectors(lf, lt, Math.min(1, k)); R.faceTowards(lt, true); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  E.hooks.delete(sparkHook); E.scene.remove(sparkG);
  O.play('standup'); await wait(700); O.play('idle');
}

/* ---------- 비상구 뒤 ---------- */
async function exitHall(d) {
  const s = d.state; d.save('ch3-exit');
  if (!d.cast?.guide) await d.setMap(buildFarmHall, farmCast());
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  for (const k of ['hayun', 'dogyeom', 'teacher', 'senior', 'staff', 'audrey']) d.show(k, false);
  playMusic('tension', { fade: 800 });
  d.place('riam', V(-12.6, 0, -11.2), V(-14, 1, -12)); R.play('sad');
  d.place('olivia', V(-2.0, 0, 2.6), V(-12, 0, -11));
  await UI.fade(false, 400);
  UI.setObjective('리암을 따라가기', '비상구');
  await d.explore('리암을 따라가기', [{ id: 'exit', at: V(-10.8, 0, -10.0), label: '★ 비상구', main: true, radius: 1.8, run: async () => {}, after: () => d.endExplore('all') }]);
  UI.setExplore(false); UI.setObjective('');
  d.place('olivia', V(-10.8, 0, -10.0), 'riam'); R.play('idle'); d.faceEach('riam', 'olivia');
  d.cam({ pos: V(-10.2, 1.5, -9.0), look: V(-12.8, 1.0, -11.4) });
  await d.narr('(비상구 뒤 좁은 통로. 리암은 찢어진 소매를 손으로 누르고 있다. 푸른빛이 손가락 사이로 새어 나온다.)');
  await d.line('olivia', '…찾았다.', { cam: 'ots:riam:olivia' });
  await d.line('olivia', '너… 나 구하다가 그런 거잖아. 팔, 아파?', { anim: 'sad', cam: 'close:olivia' });
  await d.line('riam', '…통증 신호는 없어. 외피만 찢어졌어.', { cam: 'close:riam' });
  await d.line('olivia', '"외피". 너 지금 "외피"라고 했어.', { emph: true, cam: 'close:olivia', anim: 'no' });
  await d.narr('(땀이 안 나는 이마. 줄지 않는 밥. 공이 오기 전에 피하는 몸. 손끝의 파란 불빛. 머릿속에서 사진들이 한 장씩 넘어갔다.)', { emph: true });
  await d.line('olivia', '**리암. 너, 로봇이야?**', { emph: true, cam: 'close:olivia' });
  await d.narr('(리암은 한참 동안, 정말 한참 동안 말이 없었다. 누군가의 대답을 기다리는 것처럼.)');
  await d.line('riam', '…응. 나는 로봇이야. 이름은 L-14. 리암이라는 이름은 나를 만든 박사님이 지어 줬어.', { cam: 'close:riam' });
  await d.line('riam', '전부 말해 줄게. 거짓말 없이.', { emph: true, cam: 'close:riam' });
  O.setFace?.({ sad: 0.3 });
  await d.narr('(셔터 소리 대신, 숨소리만 들렸다.)');
  O.setFace?.({});
  await d.line('olivia', '…알았어. 대신 하나만. **또 거짓말하면, 진짜로 안 봐.**', { emph: true, anim: 'talk', cam: 'close:olivia' });
  await d.line('olivia', '그리고— 고마워. 구해 줘서.', { anim: 'sad' });
  await d.narr('(통로 끝에서 선생님이 부르는 소리가 났다. 리암은 뒷문으로, 올리비아는 버스 쪽으로 갔다.)');
  d.bond('riam', 4);
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-park');
}

/* ================= 16시 추모 공원 ================= */
async function park(d) {
  const s = d.state; d.save('ch3-park');
  await d.setMap(() => buildRuins({ memorial: true }), {
    olivia: { name: '올리비아', at: V(10.8, 0, -0.2), face: Math.PI / 2, motions: OLI },
    tony: { name: '토니 삼촌', at: V(12.2, 0, 0.8), face: -Math.PI / 2, motions: TONY },
    florist: { robot: 'bitty', name: '꽃 파는 로봇', tint: 0.9, at: 'stallBot', face: 0 },
    gardener: { robot: 'bitty', name: '화단 정리 로봇', tint: 0.3, at: V(12.6, 0, 3.6), face: Math.PI / 2 },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  E.map.memCrowd?.meshes.forEach(m => m.visible = false); // 추모식이 끝나 사람들이 돌아감
  playMusic('memorial_t3', { fade: 1000 });
  d.place('olivia', V(10.8, 0, -0.2), 'tony'); d.place('tony', V(12.2, 0, 0.8), 'olivia'); d.faceEach('tony', 'olivia');
  d.cam({ pos: V(8.8, 1.6, -1.6), look: V(11.6, 1.2, 0.4) });
  await UI.fade(false, 900);
  await UI.caption('오후 4시. 하람 타워 추모 공원. 국화를 든 삼촌이 먼저 와 있었다.', 2600);
  await d.line('tony', '올리비아! 어디 봐. 진짜 안 다쳤어?', { cam: 'ots:olivia:tony', anim: 'argue' });
  await d.line('olivia', '괜찮다니까. 리암이… 그 전학생 있잖아. 걔가 나를 밀어내고 대신 막았어.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '그 신발 깨끗한 녀석? 걔는 괜찮고?', { anim: 'think' });
  await d.line('olivia', '걔 팔이… 아, 아니. 괜찮아. 진짜 괜찮대.', { cam: 'close:olivia' });
  await d.narr('(아직은 말할 수 없었다. 리암의 이야기니까. …그리고 삼촌은 로봇을 녹여 버려야 한다고 했으니까.)', { emph: true });
  d.place('olivia', V(14.5, 0, -0.3), V(16.5, 0, 0.4)); d.place('tony', V(14.3, 0, 1.0), V(16.5, 0, 0.4));
  d.cam({ pos: V(11.8, 1.5, 1.6), look: V(15.8, 0.8, 0.3) });
  await d.line('olivia', '엄마. 나 오늘 안 다쳤어. …친구가 구해 줬어.', { anim: 'sad', emph: true });
  await d.narr('(사진 속 엄마는 웃고 있다. 기억나지 않는 얼굴. 그런데 이상하게, 오늘은 그 웃음이 조금 가깝게 느껴졌다.)');
  d.faceEach('tony', 'olivia');
  await d.line('olivia', '아 맞다, 삼촌. 숙제 하나만. 학교 누리집 기사로 비율 비교하는 건데, 헷갈려.', { cam: 'ots:tony:olivia', anim: 'talk2' });
  await d.quiz('c3q8', '올리비아의 숙제', { npc: '올리비아의 숙제' });
  await d.line('olivia', '역시. 수는 많아도 비율은 다르다는 거지.', { anim: 'yes' });
  await d.line('olivia', '그리고 삼촌… 오늘 밤엔 친구네서 모둠 카드 뉴스 숙제 해. 늦을 거야.', { cam: 'close:olivia' });
  if ((s.bonds.tony || 0) >= 60) {
    await d.line('tony', '그 리암이란 녀석한테 고맙다고 전해 줘. 다음에 밥 한번 먹자고. 반찬 많이 해 둘게.', { cam: 'ots:olivia:tony', anim: 'yes' });
    await d.line('olivia', '…응. 꼭 전할게. 삼촌, 그 말 진짜지? **나중에 무슨 일이 있어도?**', { cam: 'close:olivia', anim: 'talk', emph: true });
    await d.line('tony', '삼촌이 언제 빈말하는 거 봤냐.', { anim: 'yes' });
  } else {
    await d.line('tony', '너 뭐 숨기는 거 있지? 얼굴에 다 쓰여 있어. 삼촌한테 다 말해.', { cam: 'ots:olivia:tony', anim: 'argue' });
    await d.line('olivia', '…지금은 못 해. 내 얘기가 아니라서. 삼촌도 나한테 말 안 하는 거 있잖아.', { cam: 'close:olivia', anim: 'no', emph: true });
  }
  await d.line('olivia', '나 먼저 갈게. 삼촌… 오늘 밤 조심해.', { anim: 'wave' });
  d.hide(); await UI.fade(true, 800);
  d.save('ch3-class');
}

/* ================= 저녁, 빈 교실의 모둠 카드 뉴스 ▶3A ================= */
async function classEvening(d) {
  const s = d.state; d.save('ch3-class');
  await d.setMap(() => buildSchool({ mode: 'dusk', emptyClass: true }), {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: -Math.PI / 2, motions: OLI },
    hayun: { model: 'npc3', name: '하윤', at: V(-7.6, 0, -6.3), face: Math.PI, motions: NPC },
    dogyeom: { model: 'npc2', name: '도겸', at: V(-8.9, 0, -6.3), face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  playMusic('library_o3', { fade: 1200 });
  d.place('olivia', 'oliviaSeat', V(-12, 0.8, -7.2)); O.play('sit');
  d.place('hayun', V(-7.6, 0, -6.3), 'olivia'); d.place('dogyeom', V(-8.9, 0, -6.3), 'olivia');
  d.cam({ pos: V(-5.6, 1.7, -4.8), look: V(-8.2, 1.0, -6.8) });
  await UI.fade(false, 900);
  await UI.caption('저녁 6시. 빈 교실. 모둠 카드 뉴스 숙제.', 2400);
  await d.line('dogyeom', '하윤이네서 하려다가, 교실이 더 넓다고 여기로 왔지. 선생님이 7시까지만 쓰래.', { anim: 'talk' });
  const QS = ['c3q2', 'c3q6', 'c3q7', 'c3q9', 'c3q10'];
  const ask = async (q, fn) => { if (!s.quiz[q]?.done) await fn(); };
  await ask('c3q6', async () => {
    await d.line('hayun', '일단 먹고 하자. 엄마가 빵 싸 줬어. 똑같이 나눠 먹자.', { anim: 'yes', cam: 'close:hayun' });
    await d.quiz('c3q6', '하윤의 빵 봉지', { npc: '하윤의 빵 봉지' });
  });
  await ask('c3q7', async () => {
    await d.line('dogyeom', '아 맞다, 나 농구부 연습 기록도 내야 하는데. 성공률 계산 좀 봐 줘.', { anim: 'talk', cam: 'close:dogyeom' });
    await d.quiz('c3q7', '도겸의 농구 연습 기록', { npc: '도겸의 농구 연습 기록' });
  });
  await ask('c3q2', async () => {
    d.cam({ pos: V(-6.6, 1.5, -6.0), look: V(-7.9, 0.9, -7.0) });
    await d.narr('(단체 대화방 알림이 계속 울린다. 하윤이 화면을 보여 줬다.)');
    await d.quiz('c3q2', '반 단체 대화방', { npc: '반 단체 대화방' });
    await d.line('olivia', '"괴물"이라니. 아무도 확인 안 했으면서.', { cam: 'close:olivia', anim: 'no' });
  });
  await ask('c3q9', async () => {
    await d.line('dogyeom', '근데 이거 봐. 「충격! 체험관 로봇 폭주 영상」. 조회 수 벌써 3만이야.', { anim: 'point', cam: 'close:dogyeom' });
    await d.quiz('c3q9', '도겸의 휴대폰 추천 영상', { npc: '도겸의 휴대폰 추천 영상' });
    await d.line('olivia', '이거 우리 체험관도 아니야. 바닥 무늬가 달라. …내가 찍은 사진이랑 비교해 봐.', { anim: 'talk', cam: 'close:olivia', emph: true });
  });
  await ask('c3q10', async () => {
    await d.line('hayun', '기사도 이상해. 어디는 "학생 부상", 어디는 "아무 일 없었다"래.', { anim: 'think', cam: 'close:hayun' });
    await d.quiz('c3q10', '기사 두 개를 비교하는 하윤', { npc: '하윤' });
  });
  await d.line('dogyeom', '좋아, 카드 다섯 장. 사진은 올리비아가 찍은 걸로. 근데…', { anim: 'think' });
  d.cam({ pos: V(-6.4, 1.45, -5.6), look: V(-7.9, 1.0, -7.1) });
  await d.line('hayun', '올리비아. 너 리암 짝꿍이잖아. 솔직히 말해 줘. **리암, 로봇 맞지?**', { emph: true, cam: 'close:hayun' });
  const c = await d.choice('3A', '하윤과 도겸이 올리비아만 보고 있다. 올리비아는…', [
    { label: '비밀을 지킨다 — "그건 리암이 말할 일이야. 내가 말할 게 아니야."', flag: 'o3_keep' },
    { label: '사실을 말한다 — "응. 맞아. 근데 나를 구해 준 것도 맞아."', flag: 'o3_tell' },
    { label: '거리를 둔다 — "몰라. 나 걔랑 그렇게 안 친해."', flag: 'o3_distance' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '그건 리암이 말할 일이야. 내가 말할 게 아니야. …대신 하나는 말할 수 있어. 걔가 나를 구했어.', { emph: true, cam: 'close:olivia' });
    await d.line('hayun', '…알았어. 그럼 리암한테 직접 물어볼게.', { anim: 'yes', cam: 'close:hayun' });
    d.bond('riam', 6);
  } else if (c.index === 1) {
    await d.line('olivia', '응. 맞아. 근데 나를 구해 준 것도 맞아. **둘 다 사실이야.**', { emph: true, cam: 'close:olivia' });
    await d.line('dogyeom', '…로봇인데 사람을 구했다. 그거 카드 뉴스 첫 장감인데.', { anim: 'think', cam: 'close:dogyeom' });
    await d.line('hayun', '하지 마. 그건 리암 허락 없이 쓰면 안 되는 거잖아. 아까 우리가 푼 문제처럼.', { anim: 'no', cam: 'close:hayun' });
    await d.line('olivia', '(…말해 버렸다. 리암한테 먼저 물어봤어야 했는데.)', { cam: 'close:olivia', anim: 'sad' });
    d.bond('riam', -4);
  } else {
    await d.line('olivia', '몰라. 나 걔랑 그렇게 안 친해. 짝꿍이라서 같이 다닌 것뿐이야.', { cam: 'close:olivia', anim: 'no' });
    await d.narr('(말하고 나서, 비상구 뒤에서 들은 "고마워"가 자기 목소리로 다시 들렸다.)', { emph: true });
    d.bond('riam', -2);
  }
  await d.narr('(집에 가는 길, 올리비아는 리암에게 메시지를 보냈다. 「내일 점심. 운동장 벤치. 다 말해 줘.」)', { emph: true });
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-dawn');
}

/* ================= 새벽 3시 17분 ▶3B ================= */
async function dawn(d) {
  const s = d.state; d.save('ch3-dawn');
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), {
    olivia: { name: '올리비아', at: V(4.2, 1.0, 2.6), face: Math.PI, motions: OLI },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  // 식탁 위 올리비아의 쪽지 (토니 3장과 같은 물건)
  { const p = E.map.points.table; const n = canvasMesh(220, 160, 0.2, 0.15, (g, w, h) => { g.fillStyle = '#fff9c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d4037'; g.font = '700 22px "Noto Sans KR",sans-serif'; g.fillText('삼촌 먼저 잘게.', 14, 50); g.fillText('오늘 고마웠어.', 14, 86); g.fillText('- 올리비아', 90, 130); });
    n.rotation.x = -Math.PI / 2; n.position.set(p.x + 0.2, p.y + 0.005, p.z + 0.1); E.map.group.add(n); }
  E.map.groundAt = (x, z) => (x > 3.6 && x < 4.8 && z > 0.7 && z < 3.8 ? Math.min(1.8, (Math.floor((3.6 - z) / 0.32) + 1) * 0.2) : 0); // 계단 위에 선 올리비아
  playMusic('dream_t1', { fade: 800 });
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); T.setFace?.({ sad: 0.5 });
  d.place('olivia', V(4.2, 0, 2.3), 'tony'); O.play('idle');
  d.cam({ pos: V(4.6, 2.3, 3.4), look: V(-0.4, 0.9, 0.9) });
  await UI.fade(false, 1000);
  await UI.caption('새벽 3시 17분.', 1800);
  await d.narr('(물 마시러 나왔다가, 계단 중간에서 멈췄다. 불 꺼진 가게, 식탁에 삼촌이 혼자 앉아 있다. 내가 남긴 쪽지 옆에서.)');
  await d.line('tony', '…로봇이었어. 그날 엘라 곁에 있던 건.', { cam: 'close:tony', emph: true });
  await d.narr('(로봇? 엄마 곁에? …그날?)', { emph: true });
  const c = await d.choice('3B', '삼촌은 올리비아가 계단에 있는 걸 모른다. 올리비아는…', [
    { label: '방에 돌아가 수첩에 적는다 — 「그날, 엄마 곁에 로봇이 있었다」', flag: 'o3_note_dream' },
    { label: '내일은 엄마 얘기를 꼭 묻기로 한다', flag: 'o3_ask_mom' },
    { label: '조용히 올라가 이불을 뒤집어쓴다', flag: 'o3_hide' },
  ]);
  if (c.index === 0) await d.narr('(사각사각. 지도 수첩의 맨 뒷장. 토요일에 적은 줄 밑에, 한 줄이 더 늘었다.)', { emph: true });
  else if (c.index === 1) { await d.line('olivia', '(삼촌은 한 번도 그날 얘기를 해 준 적이 없어. …이제는 물어볼 거야.)', { cam: 'close:olivia', anim: 'think' }); d.bond('tony', 3); }
  else await d.line('olivia', '(오늘은 너무 많은 게 로봇이었어. …내일 생각하자.)', { cam: 'close:olivia', anim: 'sad' });
  T.setFace?.({});
  E.map.groundAt = null;
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-bench');
}

/* ================= 다음 날 점심, 운동장 벤치 ================= */
async function bench(d) {
  const s = d.state; d.save('ch3-bench');
  await d.setMap(() => buildSchool({ mode: 'day' }), {
    olivia: { name: '올리비아', at: V(-9.4, 0, 5.0), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: 'entrance', face: 0, motions: LIAM },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playMusic('confess_r3', { fade: 1500 });
  d.place('olivia', V(-9.4, 0, 5.0), V(-9.4, 0.6, 3.8)); d.place('riam', V(-6.0, 0, 7.6), 'olivia');
  d.cam({ pos: V(-6.4, 1.5, 6.8), look: V(-9.2, 1.2, 4.8) });
  await UI.fade(false, 700);
  await UI.caption('다음 날 점심시간. 운동장 벤치.', 2000);
  if (s.flags.o3_tell) await d.narr('(오전 내내 교실이 수군거렸다. 하윤은 리암에게 직접 물었고, 리암은 피하지 않았다고 했다. …내가 먼저 말해 버린 게, 계속 걸렸다.)');
  else await d.narr('(오전 내내 교실이 수군거렸다. 하윤이 리암에게 "너 로봇이야?" 하고 물었다는 얘기가 돌았다.)');
  R.play('walk');
  await new Promise(res => { const from = R.root.position.clone(), to = V(-8.2, 0, 5.4); let k = 0; const hook = dt => { k += dt * 0.7; R.root.position.lerpVectors(from, to, Math.min(1, k)); R.faceTowards(to, true); if (k >= 1) { E.hooks.delete(hook); res(); } }; E.hooks.add(hook); });
  R.play('idle'); d.faceEach('riam', 'olivia');
  d.cam({ pos: V(-6.4, 1.5, 6.8), look: V(-9.2, 1.2, 4.8) });
  await d.line('olivia', '왔네. …약속대로, 다 말해 줘.', { cam: 'ots:riam:olivia' });
  await d.line('riam', '나는 L-14. 넥서스의 사회성 교육 시험용 로봇이야. 학교에서 로봇임을 숨기는 게 처음 받은 명령이었어.', { cam: 'close:riam' });
  await d.line('riam', '그런데 네 앞에서는 숨기고 싶지 않았어. 그게 명령보다 컸어.', { emph: true, cam: 'close:riam' });
  await d.line('olivia', '…무섭지 않아. 이상하게. 그냥, 왜 하필 나였는지 궁금해.', { anim: 'think', cam: 'close:olivia' });
  await d.line('riam', '"임무: 친구 1명 사귀기." 처음엔 그냥 임무였어. 지금은… 임무가 아니야.', { cam: 'close:riam' });
  if (s.flags.o3_tell) await d.line('olivia', '…나도 하나 말할게. 어제 하윤이한테 너 로봇이라고 말해 버렸어. 너한테 먼저 물어봤어야 했는데. 미안.', { cam: 'close:olivia', anim: 'sad' });
  await d.line('olivia', '**그럼 나한테는 숨기지 마. 그게 우리 약속이야.**', { emph: true, anim: 'talk', cam: 'close:olivia' });
  await d.line('riam', '약속. 나도 하나만 부탁해도 돼? …너도, 나한테 숨기지 마.', { cam: 'close:riam' });
  await d.line('olivia', '…응. 그럼 하나 말할게. 우리 삼촌이 어젯밤에 그랬어. 9년 전 그날, 엄마 곁에 로봇이 있었대.', { emph: true, anim: 'think', cam: 'close:olivia' });
  await d.narr('(리암의 눈동자 속 빛이 아주 잠깐, 빠르게 깜빡였다. 무언가를 찾는 것처럼.)');
  await d.line('riam', '…같이 찾아볼게. 그날 무슨 일이 있었는지.', { cam: 'close:riam', emph: true });
  d.bond('riam', 5);
  await d.narr('(밤, 올리비아의 일기. 「월요일과 화요일. 오늘의 사진은 없다. 대신 약속 하나. 리암은 로봇이다. 그리고 내 친구다. 둘 다 사실이다.」)', { emph: true });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch3-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch3-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c3q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 3장 · 들켜버린 마음',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 수직농장 관찰 도감', value: stars(s.mg.plant?.stars) },
      { label: '액션 · 토마토를 받아라!', value: stars(s.mg.catch?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA3_FLOW, path: s.path, next: '4장 · 같은 꿈 (준비 중)',
  });
  await UI.titleCard('같은 꿈', '올리비아 4장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch3-done');
}
