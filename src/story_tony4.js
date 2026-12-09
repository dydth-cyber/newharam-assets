// 토니 4장 「같은 꿈」 — 토요일. 오드리·리암 4장과 같은 날.
//  아침 수리점(올리비아의 면담 숙제 c4q3·c4q4, 엘라의 상자) → 토요일 수리점 손님들(문항 8, 세 무리로 들어옴)
//  → 주요 퀘스트 「하람 타워 모형 다시 쌓기」 → 해 질 녘 배달에서 돌아오는 길: 순찰 드론이 AD-7의 정체를 밝힘
//  → 액션 「드론보다 먼저」 → 막다른 골목 ▶4A(이야기를 듣는다 / 쫓아낸다) → 밤의 수리점(같은 꿈, 계단 위 올리비아)
//  → ▶4B(B-7 정보를 어떻게) → 늦은 밤 혼자 수리(c4q13·c4q14, 엘라의 녹음기) → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop } from './maps4.js';
import { playTower } from './mg_tower.js';
import { playChase, makeDrone } from './mg_chase.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'pickup', 'carry', 'sit', 'wave', 'run'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sad'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const AUD = ['idle', 'walk', 'talk', 'look', 'think', 'sad', 'run', 'yes', 'no'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const canvasMesh = (w, h, pw, ph, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }));
};

export const TONY4_FLOW = [
  { id: '4A', label: '막다른 골목의 AD-7', options: [{ label: '이야기를 듣는다' }, { label: '쫓아낸다' }] },
  { id: '4B', label: '리셋 서버실 B-7', options: [{ label: 'AD-7에게 알린다' }, { label: '휴먼 퍼스트에 넘긴다' }, { label: '혼자 간직한다' }] },
];
export const TONY4_SCENES = ['ch4-start', 'ch4-shop', 'ch4-tower', 'ch4-dusk', 'ch4-night', 'ch4-late', 'ch4-summary', 'ch4-done'];

export async function runTony4(d, at, IDX) {
  if (at() <= IDX['ch4-tower']) await shopDay(d, at, IDX);
  if (at() <= IDX['ch4-dusk']) await dusk(d);
  if (at() <= IDX['ch4-night']) await night(d);
  if (at() <= IDX['ch4-late']) await late(d);
  if (at() <= IDX['ch4-summary']) await summary(d);
}

// 엘라의 상자 (식탁 위) — 리암 4장 밤에 올리비아·리암이 여는 그 상자
function ellaBox(map) {
  const p = map.points.table; const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.8 })); box.position.y = 0.12; g.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.36), new THREE.MeshStandardMaterial({ color: 0x6d4c41 })); lid.position.y = 0.26; g.add(lid);
  const tag = canvasMesh(160, 60, 0.2, 0.075, (x, w, h) => { x.fillStyle = '#fff8e1'; x.fillRect(0, 0, w, h); x.fillStyle = '#5d4037'; x.font = '800 30px "Noto Sans KR",sans-serif'; x.fillText('엘라', 44, 42); }); tag.position.set(0, 0.14, 0.172); g.add(tag);
  g.position.set(p.x + 0.35, p.y, p.z - 0.05); map.group.add(g); map.points.ellaBox = g.position.clone();
  return g;
}

/* ---------- 토요일 아침 · 수리점 손님들 · 타워 모형 ---------- */
const SHOP_CAST = () => ({
  tony: { at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
  olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLIVIA_M },
  books: { model: 'npc5', name: '헌책방 주인', at: V(-2.2, 0, 2.6), face: Math.PI, motions: NPC },
  cleaner: { robot: 'bitty', name: '수리 맡기러 온 청소 로봇', tint: 0.55, at: V(1.9, 0, 2.6), face: Math.PI },
  bakebot: { robot: 'bitty', name: '빵집 반죽 로봇', tint: 0.12, at: V(-3.6, 0, -0.6), face: Math.PI / 2 },
  kid: { model: 'npc3', name: '블록 가게 집 아이', at: V(-2.2, 0, 2.6), face: Math.PI, motions: NPC },
  uncle: { model: 'npc4', name: '실향민 2세 아주머니', at: V(1.9, 0, 2.6), face: Math.PI, motions: NPC },
  guide: { robot: 'bitty', name: '동네 역사관 해설 로봇', tint: 0.78, at: V(0.2, 0, 2.7), face: Math.PI },
});
async function shopDay(d, at, IDX) {
  const s = d.state;
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), SHOP_CAST());
  const E = d.E, T = d.cast.tony; E.player = T;
  const box = ellaBox(E.map);
  // 작업대 위 맡겨진 물건들 (대사에 나오는 물건): 오디오북 재생기, 반죽기 모터, 지구본 전등
  ['books', 'cleaner', 'bakebot', 'kid', 'uncle', 'guide'].forEach(k => d.show(k, false));
  if (at() <= IDX['ch4-start']) await morning(d, box);
  if (at() <= IDX['ch4-shop']) await customers(d);
  if (at() <= IDX['ch4-tower']) await towerQuest(d);
}

async function morning(d, box) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch4-start');
  s.chapterStart = { ...s.bonds };
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); d.place('olivia', 'oliviaSeat', 'table'); d.cast.olivia.play('sit');
  await UI.titleCard('같은 꿈', '토니 4장');
  playMusic('home_t1', { fade: 1500 });
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await UI.fade(false, 1200);
  await UI.caption('토요일 아침. 닷새 전 그 꿈이, 아직 머릿속에서 떠나지 않는다.', 2800);
  await d.narr('(계단을 올라가던 것은 사람이 아니었다. 그리고 리셋 서버실 「B-7」. 토니는 그 두 가지를 아무에게도 말하지 못했다.)', { emph: true, cam: 'close:tony' });
  await d.line('olivia', '삼촌, 나 오늘 「동네 기억 지도」 과제 2부 해야 돼. 동네 어른을 면담하는 건데… 삼촌을 면담할래.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '나를? 할 얘기도 없는데.', { cam: 'ots:olivia:tony', anim: 'talk2' });
  await d.line('olivia', '주제는 「엄마가 살던 동네」야. 질문은 미리 만들어 놨어. 이상한 거 있으면 골라 줘.', { anim: 'point' });
  await d.quiz('c4q3', '올리비아의 면담 질문지', { npc: '올리비아의 면담 질문지' });
  await d.line('tony', '…엄마는 저녁마다 골목 가로등 아래서 동네 꼬마들한테 책을 읽어 줬어. 전기 끊긴 날엔 손전등 들고.', { cam: 'close:tony', anim: 'think', emph: true });
  await d.line('olivia', '처음 듣는 얘기야. 적어 둘게. 보고서엔 어떻게 써야 하지?', { cam: 'close:olivia', anim: 'talk2' });
  await d.quiz('c4q4', '올리비아의 면담 보고서', { npc: '올리비아의 면담 보고서' });
  d.place('tony', V(-0.2, 0, 2.0), V(0.55, 0.8, 0.85)); T.play('idle');
  await d.narr('(토니는 창고 선반에서 먼지 쌓인 상자 하나를 꺼내 식탁에 올려 두었다. 「엘라」라고 적힌 상자.)', { cam: { pos: V(1.4, 1.5, 2.6), look: E.map.points.ellaBox } });
  await d.line('tony', '네 엄마 물건이야. 9년 동안 못 열었다. …과제에 필요하면 봐도 돼.', { cam: 'ots:olivia:tony', anim: 'talk' });
  await d.line('olivia', '…저녁에 리암이랑 같이 열어 봐도 돼? 혼자는 좀 무서워서.', { cam: 'close:olivia', anim: 'sad' });
  await d.line('tony', '그래. 그 녀석이면 괜찮겠지.', { anim: 'yes' });
  d.cast.olivia.play('idle'); d.show('olivia', false);
  await UI.caption('올리비아는 리암과 동네 조사를 하러 나갔다. 오전 10시, 수리점 셔터를 올렸다.', 2600);
  d.save('ch4-shop');
}

async function customers(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch4-shop');
  d.show('olivia', false);
  playMusic('shop_t4', { fade: 1200 });
  d.place('tony', V(-2.4, 0, -2.3), Math.PI);
  d.cam({ pos: V(3.4, 2.4, 3.2), look: V(-1.0, 0.9, -0.4) });
  await UI.fade(false, 600);
  const W1 = ['books', 'cleaner', 'bakebot'], W2 = ['kid', 'uncle'], W3 = ['guide'];
  const QS = ['c4q1', 'c4q2', 'c4q5', 'c4q6', 'c4q7', 'c4q9', 'c4q10', 'c4q12'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  const meet = who => { const p = d.cast[who].root.position; stand(V(p.x + (p.x < 0 ? 0.9 : -0.9), 0, p.z - 0.9), who); d.face(who, 'tony', true); };
  const runWave = async (ids, hs, label) => {
    ids.forEach(k => d.show(k, true));
    const after = async () => { UI.setObjective('토요일 수리점 · 손님 맞기', `${doneCount()} / ${QS.length}`); if (hs.every(h => !h.enabled())) d.endExplore('all'); };
    hs.forEach(h => h.after = after);
    UI.setObjective('토요일 수리점 · 손님 맞기', `${doneCount()} / ${QS.length}`);
    if (hs.some(h => h.enabled())) await d.explore(label, hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
    UI.setExplore(false);
    ids.forEach(k => d.show(k, false));
  };
  const spot = (id, who, label, qs, run) => ({ id, at: d.cast[who].root.position.clone(), label, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  // 첫째 무리 (오전)
  await runWave(W1, [
    spot('books', 'books', '헌책방 주인 (오디오북 재생기)', ['c4q1', 'c4q2'], async () => {
      meet('books');
      await d.line('books', '토니 씨, 이 오디오북 재생기 좀 봐 줘요. 손님들한테 동화를 틀어 주는 건데 자꾸 끊겨요.', { cam: 'ots:tony:books', anim: 'talk' });
      await d.line('tony', '헤드가 닳았네. 고치는 동안 그 책 얘기나 해 줘요.', { cam: 'ots:books:tony', anim: 'think' });
      await d.line('books', '할아버지랑 멈춘 시계 이야기예요. 들어 봐요.', { anim: 'talk' });
      await d.quiz('c4q1', '헌책방 주인', { npc: '헌책방 주인' });
      await d.line('books', '토니 씨 같지 않아요? 버리지 않고 고치는 사람.', { anim: 'yes', cam: 'close:books' });
      await d.line('books', '아, 하나 더. 「멈춘 시계탑」 줄거리 카드를 손주가 다 섞어 놨지 뭐예요.', { anim: 'point' });
      await d.quiz('c4q2', '헌책방 주인', { npc: '헌책방 주인' });
      await d.line('tony', '다 됐어요. 이제 끝까지 나올 거예요.', { anim: 'yes', cam: 'close:tony' });
    }),
    spot('cleaner', 'cleaner', '수리 맡기러 온 청소 로봇', ['c4q5'], async () => {
      meet('cleaner');
      await d.line('cleaner', '삐빅. 충전 전선이 끊어졌습니다. 넥서스 센터는 「새 제품을 구매하세요」라고만 합니다.', { cam: { pos: V(2.2, 1.3, 0.6), look: V(1.9, 0.6, 2.6) } });
      await d.line('tony', '…나도 그 말 많이 들었다. 앉아 봐. 전선 이어 줄게.', { cam: 'close:tony', anim: 'talk' });
      await d.quiz('c4q5', '수리 맡기러 온 청소 로봇', { npc: '수리 맡기러 온 청소 로봇' });
      await d.line('cleaner', '수리 완료 신호 확인. 감사합니다. …사람이 고쳐 준 건 처음입니다.', { anim: 'yes' });
      await d.line('tony', '이번 주에만 그 말 두 번째 듣는다.', { cam: 'close:tony', anim: 'think' });
      d.bond('robots', 2);
    }),
    spot('bakebot', 'bakebot', '빵집 반죽 로봇 (반죽기 모터)', ['c4q6'], async () => {
      meet('bakebot');
      await d.line('bakebot', '반죽기 모터가 덜컹거려요. 오늘 빵을 몇 번 구울 수 있는지도 계산해야 하는데, 계산 회로까지 덜컹거려요.', { cam: { pos: V(-2.6, 1.3, 0.6), look: V(-3.6, 0.6, -0.6) } });
      await d.quiz('c4q6', '빵집 반죽 로봇', { npc: '빵집 반죽 로봇' });
      await d.line('bakebot', '아주머니가 토니 씨한테 갓 구운 빵을 갖다 드리래요. 이따 저녁에요.', { anim: 'yes' });
    }),
  ], '토요일 수리점 · 손님 맞기');
  // 둘째 무리 (오후)
  await UI.caption('오후 1시. 손님이 또 들어온다.', 1800);
  await runWave(W2, [
    spot('kid', 'kid', '블록 가게 집 아이 (무너진 진열 모형)', ['c4q7'], async () => {
      meet('kid');
      await d.line('kid', '아저씨, 우리 가게 진열 모형이 무너졌어요. 아빠가 설계도는 남겨 놨는데, 블록이 몇 개 필요한지 모르겠어요.', { cam: 'ots:tony:kid', anim: 'talk' });
      await d.quiz('c4q7', '블록 가게 집 아이', { npc: '블록 가게 집 아이' });
      await d.line('kid', '우아, 딱 맞아요! 아저씨 블록 천재다.', { anim: 'yes' });
    }),
    spot('uncle', 'uncle', '실향민 2세 아주머니 (라디오 · 사진첩)', ['c4q9', 'c4q10', 'c4q12'], async () => {
      meet('uncle');
      await d.line('uncle', '아버지 라디오예요. 아버지는 고향이 휴전선 너머였어요. 이 라디오로 남북 소식을 듣다 돌아가셨죠.', { cam: 'ots:tony:uncle', anim: 'sad' });
      await d.quiz('c4q9', '실향민 2세 아주머니', { npc: '실향민 2세 아주머니' });
      stand(V(-2.4, 0, -2.3), E.map.points.rec); d.cam({ pos: V(-1.2, 1.5, -1.6), look: V(-2.4, 1.0, -3.2) });
      await d.narr('(납땜을 마치자 라디오가 지직거리다 맑아졌다. 「특집 — 남과 북, 70년」.)');
      await d.quiz('c4q10', '라디오 특집', { npc: '라디오 특집' });
      meet('uncle');
      await d.line('uncle', '고마워요. 이건 아버지가 일하던 공장 사진첩인데… 시대별로 정리 좀 해 주실래요? 끝 장이 비어 있어서요.', { anim: 'talk' });
      await d.quiz('c4q12', '옛 공장 사진첩', { npc: '옛 공장 사진첩' });
      await d.line('uncle', '잃어버린 걸 되찾는 기분이네요. 고장 난 건 다 버려야 하는 줄 알았는데.', { anim: 'yes', cam: 'close:uncle', emph: true });
    }),
  ], '토요일 수리점 · 손님 맞기');
  d.save('ch4-tower');
}

async function towerQuest(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch4-tower');
  d.show('guide', true); d.place('guide', V(-1.0, 0, -1.3), 'tony'); d.place('tony', V(-2.4, 0, -2.3), 'guide'); d.face('guide', 'tony', true);
  // 작업대 위 무너진 모형
  if (!E.map.points.model) { const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: 0x6d4c41 })); g.add(base); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0xcfc8bc })); c.position.set((Math.random() - 0.5) * 0.45, 0.065 + (i % 3) * 0.02, (Math.random() - 0.5) * 0.45); c.rotation.set(Math.random(), Math.random(), Math.random()); g.add(c); } g.position.set(-2.3, 0.94, -3.1); E.map.group.add(g); E.map.points.model = g.position.clone(); }
  playMusic('shop_t4', { fade: 600 });
  await UI.caption('오후 3시. 마지막 손님.', 1600);
  await d.line('guide', '동네 역사관 해설 로봇입니다. 전시하던 「옛 하람 타워」 모형이 넘어져 부서졌습니다. 고쳐 주실 수 있습니까?', { cam: 'ots:tony:guide' });
  T.setFace?.({ sad: 0.4 });
  await d.line('tony', '…하람 타워.', { cam: 'close:tony', emph: true });
  T.setFace?.({});
  if (!s.quiz.c4q11?.done) {
    await d.line('guide', '역사관은 오늘 「민주주의의 발전」 전시도 합니다. 고치시는 동안 문제 하나 내 드릴까요?', { anim: 'talk' });
    await d.quiz('c4q11', '동네 역사관 해설 로봇', { npc: '동네 역사관 해설 로봇' });
  }
  if (!s.quiz.c4q8?.done) {
    await d.line('guide', '모형 받침에 층별 사진이 붙어 있었습니다. 먼저 이것부터 맞혀 보시겠습니까?', { anim: 'point' });
    await d.quiz('c4q8', '건축 모형 사진', { npc: '건축 모형 사진' });
  }
  d.cam({ pos: V(-1.6, 1.5, -2.0), look: E.map.points.model });
  await d.line('tony', '엘라가 살던 층이 몇 층이었더라. …다시 쌓아 보자.', { cam: 'close:tony', anim: 'think', emph: true });
  d.hide();
  if (!s.mg.tower || s.mg.tower.stars < 2) {
    const r = await withMusic('tower_t4', () => playTower());
    s.mg.tower = { stars: Math.max(s.mg.tower?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  }
  playMusic('shop_t4', { fade: 800 });
  await d.line('guide', '복원 확인. 원래보다 단단합니다. …토니 씨, 이 타워에 아시는 분이 사셨습니까?', { cam: 'ots:tony:guide', anim: 'talk' });
  await d.line('tony', '여동생이. 9층에.', { cam: 'close:tony', anim: 'sad', emph: true });
  await d.line('guide', '…모형의 9층에 불을 하나 켜 두겠습니다. 역사관에서는 그렇게 기억합니다.', { anim: 'yes', emph: true });
  d.bond('robots', 3);
  d.show('guide', false); d.hide();
  await UI.fade(true, 700);
  d.save('ch4-dusk');
}

/* ---------- 해 질 녘: 정체가 드러남 → 액션 → 막다른 골목 ▶4A ---------- */
async function dusk(d) {
  const s = d.state; d.save('ch4-dusk');
  await UI.fade(true, 0);
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    tony: { at: V(-17, 0, 2.4), face: Math.PI / 2, motions: [...TONY, 'run'] },
    audrey: { name: 'AD-7', at: V(-9, 0, 5.0), face: 0, motions: AUD },
    baker: { model: 'npc6', name: '빵집 아주머니', at: V(-12.6, 0, 3.2), face: 0, motions: NPC },
    painter: { model: 'npc2', name: '골목 화가', at: V(-7.2, 0, 1.8), face: 0, motions: NPC },
    books: { model: 'npc5', name: '헌책방 주인', at: V(-5.4, 0, 2.6), face: 0, motions: NPC },
  });
  const E = d.E, T = d.cast.tony, A = d.cast.audrey; E.player = T;
  // 해가 짐
  if (E.map.nightfall) { let k = 0; const fogC = E.scene.fog?.color.clone(), bgC = E.scene.background?.isColor ? E.scene.background.clone() : null, nightC = new THREE.Color(0x2a2236);
    const nf = dt => { k = Math.min(1, k + dt / 2.5); E.map.nightfall(k); if (fogC) E.scene.fog.color.copy(fogC).lerp(nightC, k * 0.8); if (bgC) E.scene.background.copy(bgC).lerp(nightC, k * 0.8); if (k >= 1) E.hooks.delete(nf); }; E.hooks.add(nf); }
  playMusic('dusk_t4', { fade: 1200 });
  d.place('audrey', V(-9, 0, 5.0), V(-9, 2.5, 7.6)); ['baker', 'painter', 'books'].forEach(k => d.face(k, 'audrey'));
  T.play('carry');
  d.cam({ pos: V(-20, 1.8, -1.0), look: V(-10, 1.6, 4) });
  await UI.fade(false, 900);
  await UI.caption('해 질 녘. 고친 물건들을 배달하고 돌아오는 길.', 2400);
  await d.narr('(수리점 앞에 사람들이 모여 있다. 가운데에 낯익은 뒷모습. 순환센터의 그 신입이다.)', { cam: { pos: V(-15, 1.6, 0.6), look: V(-9, 1.5, 5) } });
  // 드론
  const dr = makeDrone(); dr.position.set(-20, 12, 0); E.scene.add(dr);
  let t = 0; const from = dr.position.clone(), to = V(-9, 5.2, 4.8);
  const hook = dt => { t += dt; dr.userData.rotors.forEach((r, i) => r.rotation.y += dt * 40 * (i % 2 ? 1 : -1)); const k = Math.min(1, t / 2.2); dr.position.lerpVectors(from, to, 1 - (1 - k) ** 3); dr.position.y += Math.sin(t * 3) * 0.05; };
  E.hooks.add(hook); playMusic('tension', { fade: 500 }); UI.sfx?.('whoosh');
  d.cam({ pos: V(-13, 1.2, 1.2), look: V(-10, 4.5, 4.4) });
  await wait(2300);
  UI.sfx?.('glitch');
  await d.line(null, '헬리오스 순찰. 등록 휴머노이드 확인. 넥서스 AD-7.', { emph: true, name: '순찰 드론', cam: { pos: V(-6.4, 1.1, 2.2), look: V(-9, 2.6, 5) } });
  await d.line('baker', '……로봇이었어요?', { anim: 'sad', cam: 'ots:audrey:baker' });
  await d.line('painter', '넥서스 로봇이 왜 우리 동네에서 9년 전 일을 캐묻고 다녀?', { anim: 'point', cam: 'ots:audrey:painter' });
  d.walk('tony', V(-11.6, 0, 3.6), { speed: 2.2, anim: 'walk' }); await wait(1600); T.play('idle'); d.faceEach('tony', 'audrey');
  await d.line('tony', '…너.', { cam: 'ots:audrey:tony' });
  await d.narr('(AD-7의 눈이 토니와 마주쳤다. 그리고 다음 순간, 사람들 사이로 달려 나갔다.)', { emph: true, cam: 'close:audrey' });
  A.play('run'); d.walk('audrey', V(-24, 0, -2.2), { speed: 6, anim: 'run' }); await wait(900); d.show('audrey', false);
  E.hooks.delete(hook); const leave = dt => { dr.position.x -= dt * 4; dr.userData.rotors.forEach(r => r.rotation.y += dt * 40); if (dr.position.x < -40) { E.hooks.delete(leave); E.scene.remove(dr); } }; E.hooks.add(leave);
  await d.line('books', '드론이 쫓아가요! 저대로 잡히면 끝이에요!', { cam: 'ots:tony:books', anim: 'point' });
  await d.line('tony', '이 동네 골목은 내가 제일 잘 알아. 먼저 찾는다.', { cam: 'close:tony', anim: 'argue', emph: true });
  ['baker', 'painter', 'books'].forEach(k => d.show(k, false)); d.hide();
  if (!s.mg.chase || s.mg.chase.stars < 2) {
    const r = await withMusic('chase_t4', () => playChase(d, { runner: 'tony' }));
    s.mg.chase = { stars: Math.max(s.mg.chase?.stars || 0, r.stars), spotted: r.spotted }; d.save();
  }
  // 막다른 골목
  playMusic('dusk_t4', { fade: 800 });
  await UI.caption('골목 끝, 공사 가림막 뒤.', 1800);
  d.show('audrey', true); d.place('audrey', V(-34, 0, -1.4), Math.PI / 2); A.play('sad');
  d.place('tony', V(-31.2, 0, 0.9), 'audrey'); T.play('idle'); d.faceEach('tony', 'audrey');
  await d.line('tony', '도망쳐 봤자 여긴 막다른 길이야. 드론은 따돌렸다.', { cam: 'ots:audrey:tony', anim: 'talk' });
  await d.line('audrey', '…사람들이 겁을 먹었습니다. 제가 있으면 안 되는 곳이라고 판단했습니다.', { cam: 'close:audrey' });
  await d.line('tony', '왜 우리 동네에서 9년 전 일을 묻고 다녔어. 대답해.', { cam: 'ots:audrey:tony', anim: 'argue' });
  await d.line('audrey', '저는… 같은 꿈을 꿉니다. 연기, 계단, 그리고 「이 아이 먼저」라는 목소리.', { cam: 'close:audrey', emph: true });
  T.setFace?.({ surprised: 0.4 });
  await d.narr('(토니의 숨이 멎었다. 그건 9년 동안 토니만 알던 꿈이었다.)', { emph: true, cam: 'close:tony' });
  T.setFace?.({});
  const c = await d.choice('4A', '토니는 AD-7에게…', [
    { label: '"…따라와. 그 얘기, 처음부터 들어야겠다."', flag: 't4_listen' },
    { label: '"로봇이 내 꿈을 흉내 내? 다시는 이 동네에 오지 마."', flag: 't4_kick' },
  ]);
  if (c.index === 0) {
    await d.line('audrey', '…감사합니다. 처음으로, 누군가 끝까지 듣겠다고 했습니다.', { cam: 'close:audrey', anim: 'yes' });
    d.bond('audrey', 10); d.bond('robots', 5);
  } else {
    await d.line('audrey', '…알겠습니다. 다시 오지 않겠습니다.', { cam: 'close:audrey', anim: 'sad' });
    await d.narr('(AD-7은 고개를 숙이고 가림막 틈으로 사라졌다. 토니는 한참 동안 그 자리에 서 있었다.)');
    d.bond('audrey', -4); d.bond('robots', -3);
  }
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-night');
}

/* ---------- 밤의 수리점 ---------- */
async function night(d) {
  const s = d.state; d.save('ch4-night');
  const listen = s.path['4A'] !== 1;
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), {
    tony: { at: V(-0.6, 0, 1.6), face: 0, motions: TONY },
    audrey: { name: 'AD-7', at: V(0.6, 0, 2.6), face: Math.PI, motions: AUD },
    olivia: { name: '올리비아', at: 'olivia', face: -Math.PI / 2, motions: OLIVIA_M },
  });
  const E = d.E, T = d.cast.tony, A = d.cast.audrey; E.player = T; ellaBox(E.map);
  d.show('olivia', false);
  playMusic('night_t4', { fade: 1200 });
  await UI.fade(false, 900);
  if (listen) {
    d.faceEach('tony', 'audrey');
    await UI.caption('밤 8시. 수리점. 셔터를 반쯤 내렸다.', 2200);
    if (s.path['1B'] === 0) {
      await d.narr('(작업대 위, 1장 마지막 날 몰래 챙겨 온 낡은 라디오가 갑자기 지직거리며 노래를 틀었다.)', { cam: { pos: V(-1.4, 1.4, -1.8), look: V(-3.7, 1.0, -3.2) } });
      await d.line('audrey', '그 라디오… 그날 「보고 항목에서 제외」했던 라디오입니다.', { cam: 'ots:tony:audrey' });
      await d.line('tony', '그래. 네가 눈감아 줬지. 고쳐 놨다.', { cam: 'ots:audrey:tony', anim: 'yes' });
      s.flags.t4_radio = true;
    }
    await d.line('audrey', '제 코어에는 다른 로봇의 부품이 들어 있습니다. 「A-0 도담」. 9년 전 하람 타워의 돌봄 로봇입니다.', { cam: 'close:audrey', emph: true });
    await d.line('audrey', '꿈 속에서 누군가 아기를 제 품에 안겼습니다. 「먼저 데려가 줘. 약속해.」 그리고 「금방 따라갈게.」', { cam: 'close:audrey' });
    T.setFace?.({ sad: 0.6 });
    await d.narr('(토니는 벽의 사진을 보았다. 엘라와, 엘라가 안고 있는 아기 올리비아.)', { cam: { pos: V(0.6, 1.7, -2.2), look: E.map.points.photo } });
    await d.line('tony', '…그거 내 꿈이야. 9년 동안. 계단을 거꾸로 올라가던 건 엘라였고, 아기를 안고 내려온 건—', { cam: 'close:tony', emph: true });
    await d.line('tony', '로봇이었어. 다들 그 로봇이 오작동해서 불이 났다고 했는데.', { anim: 'think' });
    T.setFace?.({});
    await d.line('audrey', '그 기록은 넥서스가 봉인했습니다. 그리고 넥서스는 곧 저 같은 로봇들을 리셋하려 합니다.', { cam: 'ots:tony:audrey' });
  } else {
    d.show('audrey', false); d.place('tony', V(-2.4, 0, -2.3), Math.PI); T.play('idle');
    await UI.caption('밤 8시. 수리점. 셔터를 끝까지 내렸다.', 2200);
    await d.narr('(작업대 앞에 앉았지만 손이 움직이지 않았다. "같은 꿈을 꿉니다." 그 목소리가 귀에서 떠나지 않는다.)', { cam: 'close:tony' });
    await d.narr('(벽의 사진. 엘라와 아기 올리비아. 그리고 꿈속에서 아기를 안고 내려오던 그것.)', { cam: { pos: V(0.6, 1.7, -2.2), look: E.map.points.photo } });
  }
  // 계단 위 올리비아
  d.show('olivia', true); { const O = d.cast.olivia; O.root.position.set(4.2, 1.2, 2.0); O.root.rotation.y = -Math.PI / 2; O.play('look'); }
  await d.line('olivia', '…삼촌. 방금 그거, 무슨 얘기야? 엄마 얘기야?', { cam: { pos: V(1.6, 1.6, 1.4), look: V(4.2, 2.6, 2.0) }, emph: true });
  await d.narr(listen ? '(올리비아는 언제부터 계단 위에 있었을까. 2층에서 리암과 엘라의 상자를 열어 보던 참이었다.)' : '(올리비아가 계단 위에서 내려다보고 있었다. 동네에서 들은 소문을 이미 알고 있는 얼굴이었다.)');
  await d.line('tony', '…나중에. 삼촌이 정리되면 다 말해 줄게. 약속해.', { cam: 'close:tony', anim: 'sad' });
  d.show('olivia', false);
  // ▶ 4B
  const c = await d.choice('4B', '리셋 서버실 「본사 지하 3층 B-7」. 토니는 이 정보를…', [
    { label: listen ? 'AD-7에게 알려 준다. "너 같은 로봇들이 지워지는 곳이야."' : '쪽지에 적어 순환센터 냉각실 문틈에 꽂아 둔다. (AD-7에게)', flag: 't4_tell_audrey' },
    { label: '휴먼 퍼스트 강 씨에게 넘긴다. "사람들이 알아야 해."', flag: 't4_tell_hf' },
    { label: '아무에게도 말하지 않는다. 아직은.', flag: 't4_keep' },
  ]);
  if (c.index === 0) {
    if (listen) { await d.line('audrey', '…B-7. 기록하겠습니다. 토니 씨, 왜 저에게 알려 주십니까?', { cam: 'close:audrey' }); await d.line('tony', '엘라라면 그랬을 거니까.', { cam: 'close:tony', emph: true }); }
    else await d.narr('(늦은 밤, 토니는 순환센터 담장 너머로 쪽지를 접어 넣었다. 「B-7. 조심해라. — 수리점」)');
    d.bond('audrey', 6); d.bond('robots', 4);
  } else if (c.index === 1) {
    await d.line(null, '본사 지하 B-7이라고요? 이건 큰일이에요. 월요일 집회에서 공개하죠.', { name: '강 씨 (통화 중)' });
    await d.narr('(전화를 끊고 나서야, 토니는 「리셋 대상」 명단에 AD-7이 있었다는 걸 떠올렸다.)');
    d.bond('robots', -1);
  } else {
    await d.narr('(토니는 도면을, 혹은 일정표를 작업대 서랍 깊숙이 넣었다. 누구 편인지 정하기엔 아직 너무 많은 걸 모른다.)');
  }
  if (listen) { await d.line('audrey', '늦었습니다. 돌아가겠습니다. …오늘, 고맙습니다.', { cam: 'ots:tony:audrey', anim: 'yes' }); d.show('audrey', false); }
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-late');
}

/* ---------- 늦은 밤: 혼자 하는 수리 (c4q13 · c4q14) · 엘라의 녹음기 ---------- */
async function late(d) {
  const s = d.state; d.save('ch4-late');
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), { tony: { at: V(-2.4, 0, -2.3), face: Math.PI, motions: TONY } });
  const E = d.E, T = d.cast.tony; E.player = T;
  // 작업대 위: 지구본 전등, 엘라의 별자리판, 고장 난 녹음기와 쪽지
  const globe = new THREE.Group(); { const sph = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ color: 0x4f8fc0, emissive: 0x1a3a5a, roughness: 0.5 })); sph.position.y = 0.22; globe.add(sph); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x5d4037 })); st.position.y = 0.04; globe.add(st); const ax = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xbfa36a, metalness: 0.7 })); ax.position.y = 0.22; ax.rotation.z = 0.4; globe.add(ax); globe.position.set(-3.3, 0.92, -3.1); E.map.group.add(globe); E.hooks.add(dt => sph.rotation.y += dt * 0.6); }
  const plani = canvasMesh(256, 256, 0.3, 0.3, (x, w, h) => { x.fillStyle = '#0d1b3a'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { x.globalAlpha = Math.random() * 0.8 + 0.2; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.globalAlpha = 1; x.strokeStyle = '#ffd54f'; x.lineWidth = 2; x.beginPath(); x.moveTo(100, 90); x.lineTo(110, 130); x.lineTo(150, 135); x.lineTo(160, 95); x.moveTo(110, 130); x.lineTo(125, 160); x.lineTo(150, 135); x.stroke(); x.fillStyle = '#ffd54f'; x.font = '700 18px "Noto Sans KR",sans-serif'; x.fillText('엘라의 별자리판', 60, 230); });
  plani.rotation.x = -Math.PI / 2; plani.position.set(-2.4, 0.93, -3.0); E.map.group.add(plani);
  const note = canvasMesh(200, 140, 0.18, 0.13, (x, w, h) => { x.fillStyle = '#fff9c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#5d4037'; x.font = '700 19px "Noto Sans KR",sans-serif'; x.fillText('삼촌, 엄마 상자에', 10, 34); x.fillText('있던 녹음기야.', 10, 62); x.fillText('고칠 수 있어?', 10, 90); x.fillText('- 올리비아', 90, 124); });
  note.rotation.x = -Math.PI / 2; note.position.set(-1.6, 0.93, -2.95); E.map.group.add(note);
  playMusic('night_t4', { fade: 1000 });
  T.play('idle');
  d.cam({ pos: V(-1.2, 1.6, -1.4), look: V(-2.6, 0.95, -3.1) });
  await UI.fade(false, 900);
  await UI.caption('밤 11시. 잠이 오지 않는다. 남은 수리나 하자.', 2400);
  if (!s.quiz.c4q13?.done) {
    await d.narr('(옆집 아이가 맡긴 지구본 전등. 축이 빠져 거꾸로 돌고 있었다.)', { cam: { pos: V(-2.7, 1.3, -2.4), look: V(-3.3, 1.1, -3.1) } });
    await d.quiz('c4q13', '지구본 전등', { npc: '지구본 전등' });
    await d.line('tony', '이제 제대로 돈다. 해는 매일 뜨고, 매일 진다. …누가 뭘 잃든.', { cam: 'close:tony', anim: 'think' });
  }
  if (!s.quiz.c4q14?.done) {
    await d.narr('(작업대 한쪽에 올리비아가 엘라의 상자에서 꺼내 둔 별자리판이 놓여 있었다. 돌림판이 뻑뻑하게 굳어 있다.)', { cam: { pos: V(-2.2, 1.4, -2.2), look: V(-2.4, 0.93, -3.0) } });
    await d.quiz('c4q14', '엘라의 별자리판', { npc: '엘라의 별자리판' });
    await d.line('tony', '엘라는 겨울마다 오리온자리를 찾았지. 「오빠, 저기 허리띠 세 개.」', { cam: 'close:tony', anim: 'sad', emph: true });
  }
  await d.narr('(그 옆에 올리비아의 쪽지와 낡은 녹음기. 전원을 넣자 지지직 잡음 사이로, 아주 잠깐 목소리 같은 것이 스쳤다.)', { cam: { pos: V(-1.2, 1.3, -2.3), look: V(-1.6, 0.93, -2.95) }, emph: true });
  await d.line('tony', '…엘라?', { cam: 'close:tony' });
  await d.line('tony', '고칠 수 있어. 고쳐야지. 시간이 좀 걸리겠지만.', { anim: 'yes', emph: true });
  await UI.caption('창밖, 타워 전광판에 글자가 흘렀다. 「넥서스, 곧 ‘리셋 계획’ 발표」', 3200);
  d.hide(); await UI.fade(true, 900);
  d.save('ch4-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch4-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c4q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 4장 · 같은 꿈',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 하람 타워 모형 다시 쌓기', value: stars(s.mg.tower?.stars) },
      { label: '액션 · 드론보다 먼저', value: stars(s.mg.chase?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: d.flow || [], path: s.path, next: '5장 · 리셋 선언 (준비 중)',
  });
  await UI.titleCard('리셋 선언', '토니 5장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch4-done');
}
