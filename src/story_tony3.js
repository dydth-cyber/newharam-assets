// 토니 3장 「들켜버린 마음」 — 월요일. 엘라의 9주기, 하람 타워 추모 공원.
// 오드리 3장(넥서스 감시 · 수직농장 배달)·리암 3장(수직농장 체험학습 사고)과 같은 날을 토니 쪽에서 봄.
//  아침 수리점 → 10:00 추모 공원 추모식 · 둘러보기(문항 9) → ▶3A 🗺 넥서스 하청 야간 일 / 휴먼 퍼스트 모임
//  → 14:00 학교 전화(사고) → 16:00 올리비아 도착 · 숙제(c3q8) · ▶3B → 밤 갈림길(문항 4 + 주요 퀘스트 + 액션) → 늦은 밤 같은 꿈
import { THREE } from './engine.js';
import { buildRecycleCenter } from './maps.js';
import { buildRuins } from './maps7.js';
import { buildHideout } from './maps9.js';
import { buildWorkshop } from './maps4.js';
import { playFactcheck } from './mg_factcheck.js';
import { playBattery } from './mg_battery.js';
import { playHandcar } from './mg_handcar.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sadwalk', 'look', 'pickup', 'carry', 'sit', 'wave', 'run', 'typing'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'point', 'argue', 'sad'];
const OLIVIA_M = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit'];
const AUD = ['idle', 'walk', 'talk', 'look', 'think', 'pickup'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const canvasMesh = (w, h, pw, ph, draw, emissive = 0) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, emissive: emissive ? 0xffffff : 0, emissiveMap: emissive ? t : null, emissiveIntensity: emissive, side: THREE.DoubleSide }));
};

export const TONY3_FLOW = [
  { id: '3A', label: '엘라의 기일 밤', map: true, options: [{ label: '넥서스 하청 야간 일' }, { label: '휴먼 퍼스트 모임' }] },
  { id: '3B', label: '올리비아가 숨긴 것', options: [{ label: '"고맙다고 전해 줘"' }, { label: '"뭘 숨기는 거야"' }, { label: '"로봇이 사고 낸 거지?"' }] },
];
export const TONY3_SCENES = ['ch3-start', 'ch3-memorial', 'ch3-explore', 'ch3-afternoon', 'ch3-night', 'ch3-home', 'ch3-summary', 'ch3-done'];

export async function runTony3(d, at, IDX) {
  const s = d.state;
  if (at() <= IDX['ch3-start']) await morning(d);
  if (at() <= IDX['ch3-afternoon']) await park(d, at, IDX);
  if (at() <= IDX['ch3-night']) { if (s.path['3A'] === 1) await nightHideout(d); else await nightCenter(d); }
  if (at() <= IDX['ch3-home']) await lateNight(d);
  if (at() <= IDX['ch3-summary']) await ch3Summary(d);
}

/* ---------- 월요일 아침 수리점 ---------- */
async function morning(d) {
  const s = d.state; d.save('ch3-start');
  s.chapterStart = { ...s.bonds };
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    tony: { at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
    olivia: { name: '올리비아', at: 'stairs', face: Math.PI, motions: OLIVIA_M },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  // 식탁 위 엘라의 사진 액자 (대사에 나오는 물건)
  { const p = E.map.points.table; const f = canvasMesh(200, 260, 0.2, 0.26, (g, w, h) => { g.fillStyle = '#5d4037'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3e5d0'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#8d6e63'; g.beginPath(); g.arc(w / 2, 110, 46, 0, 7); g.fill(); g.fillRect(w / 2 - 60, 160, 120, 80); g.fillStyle = '#c62828'; g.font = '700 22px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('엘라', w / 2, 236); });
    f.position.set(p.x + 0.3, p.y + 0.14, p.z - 0.25); f.rotation.y = 0.3; E.map.group.add(f); E.map.points.ella = f.position.clone(); }
  d.place('tony', 'tonySeat', 'table'); T.play('sit');
  await UI.titleCard('들켜버린 마음', '토니 3장');
  playMusic('home_t1', { fade: 1500 });
  { const p = E.map.points.ella; d.cam({ pos: V(p.x + 0.7, p.y + 0.35, p.z + 0.6), look: p }); }
  await UI.fade(false, 1200);
  await UI.caption('월요일 아침 7시. 9년 전 오늘, 엘라가 떠났다.', 2800);
  d.show('olivia', true); d.place('olivia', V(3.2, 0, 1.7), 'tony');
  await d.line('olivia', '삼촌, 나 오늘 체험학습이야. 미래 수직농장. 넥서스가 지은 데.', { cam: 'ots:tony:olivia', anim: 'talk' });
  T.setFace?.({ sad: 0.3 });
  await d.line('tony', '하필 오늘이냐. …엄마 기일인 거 알지?', { cam: 'close:tony', anim: 'talk2' });
  await d.line('olivia', '알아. 끝나면 추모 공원으로 바로 갈게. 오후 네 시. 국화 사 와.', { cam: 'close:olivia', anim: 'yes', emph: true });
  await d.line('tony', '삼촌은 아침부터 가 있을게. 유족회 추모식이 열 시야.', { anim: 'yes' });
  T.setFace?.({});
  d.hide(); await UI.fade(true, 700);
  d.save('ch3-memorial');
}

/* ---------- 하람 타워 추모 공원 (낮 ~ 오후 네 시) ---------- */
const PARK_CAST = () => ({
  tony: { at: V(2.0, 0, 3.2), face: Math.PI / 2, motions: [...TONY, 'kneel'] },
  ma: { model: 'npc5', name: '마 반장 (유족회 대표)', at: V(12.2, 0, 0.4), face: -Math.PI / 2, motions: NPC },
  kang: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: V(4.4, 0, -2.8), face: Math.PI / 2, motions: NPC },
  filmer: { model: 'npc4', name: '추모 영상을 찍는 청년', at: V(5.4, 0, 4.0), face: 0, motions: NPC },
  florist: { robot: 'bitty', name: '꽃 파는 로봇', tint: 0.9, at: 'stallBot', face: 0 },
  gardener: { robot: 'bitty', name: '화단 정리 로봇', tint: 0.3, at: V(12.6, 0, 3.6), face: Math.PI / 2 },
  olivia: { name: '올리비아', at: V(-6, 0, 0.6), face: Math.PI / 2, motions: OLIVIA_M },
});
async function park(d, at, IDX) {
  const s = d.state;
  await UI.fade(true, 0);
  await d.setMap(() => buildRuins({ memorial: true }), PARK_CAST());
  const E = d.E, T = d.cast.tony; E.player = T;
  d.show('olivia', false);
  // 촬영 청년의 카메라 (대사에 나오는 물건)
  { const cam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.1), new THREE.MeshStandardMaterial({ color: 0x212121 })); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.6 })); lens.rotation.x = Math.PI / 2; lens.position.z = 0.08; cam.add(lens); const tri = new THREE.Group(); for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0x424242 })); l.position.y = 0.68; l.rotation.z = Math.cos(i * 2.1) * 0.18; l.rotation.x = Math.sin(i * 2.1) * 0.18; tri.add(l); } cam.position.y = 1.42; tri.add(cam); tri.position.set(6.0, 0, 4.0); tri.rotation.y = Math.PI / 2; E.map.group.add(tri); }
  playMusic('ruins_t3', { fade: 1200 });
  if (at() <= IDX['ch3-memorial']) await ceremony(d);
  if (at() <= IDX['ch3-explore']) await exploreParkQ(d);
  if (at() <= IDX['ch3-afternoon']) await afternoon(d);
}

async function ceremony(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch3-memorial');
  d.place('tony', V(5.6, 0, 1.2), V(14, 0, 0.4));
  d.cam({ pos: V(1.0, 2.6, 6.8), look: V(13, 1.4, 0) });
  await UI.fade(false, 1200);
  await UI.caption('오전 10시. 하람 타워 추모 공원. 9주기 추모식.', 2600);
  d.faceEach('ma', 'tony'); d.face('ma', V(6, 0, 0.4));
  await d.line('ma', '9년 전 오늘, 이 타워 아래층 배터리 저장소에서 불이 났습니다. 서른두 명이 돌아오지 못했습니다.', { cam: { pos: V(9.6, 1.6, 1.6), look: V(12.2, 1.5, 0.4) }, anim: 'talk' });
  await d.line('ma', '그런데 우리는 아직도 그날의 기록을 볼 수 없습니다. 넥서스는 「안전 검토 중」이라며 **9년째 기록을 봉인**하고 있습니다.', { anim: 'argue', emph: true });
  await d.narr('(마 반장의 가족도 그날 이 타워에 있었다. 토니는 12년 동안 그 이야기를 한 번도 묻지 않았다.)', { cam: 'close:tony' });
  // 강 씨가 다가옴
  d.place('kang', V(4.6, 0, -0.2), 'tony'); d.faceEach('tony', 'kang');
  await d.line('kang', '토니 씨. 와 있었네요.', { cam: 'ots:tony:kang', anim: 'wave' });
  await d.line('kang', '들었어요? 넥서스가 곧 오래된 로봇들을 한꺼번에 **「리셋」**한대요. 기록을 지우려는 거라는 말도 있고요.', { anim: 'think', emph: true });
  await d.line('tony', '…로봇 기억을 지우는 게 9년 전 기록이랑 무슨 상관이에요.', { cam: 'ots:kang:tony', anim: 'talk2' });
  await d.line('kang', '그날 타워에 있던 구형 로봇들이 아직 도시에 남아 있다면요? 그 녀석들 머릿속이 유일한 목격자일지도 모르죠.', { cam: 'close:kang', anim: 'talk' });
  T.setFace?.({ sad: 0.4 });
  await d.narr('(토니의 머릿속에 꿈속 장면이 스쳤다. 계단을 거꾸로 올라가던 누군가.)', { emph: true, cam: 'close:tony' });
  T.setFace?.({});
  d.place('kang', V(4.4, 0, -2.8), Math.PI / 2);
  d.save('ch3-explore');
}

async function exploreParkQ(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch3-explore');
  playMusic('memorial_t3', { fade: 1200 });
  d.place('ma', V(12.2, 0, -1.6), Math.PI / 2);
  d.place('tony', V(5.6, 0, 1.2), V(14, 0, 0.4));
  d.cam({ pos: V(1.0, 2.6, 6.8), look: V(9, 1.0, 0) });
  await UI.fade(false, 700);
  const QS = ['c3q1', 'c3q2', 'c3q3', 'c3q4', 'c3q5', 'c3q11', 'c3q12', 'c3q13', 'c3q14'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = async () => { UI.setObjective('추모 공원 둘러보기', `${doneCount()} / ${QS.length}`); if (doneCount() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  const P = E.map.points;
  const hs = [
    spot('bill', 'billboard', '넥서스 광고판', ['c3q1'], async () => {
      stand(P.billboard, P.billboardLook); d.cam({ pos: V(-13.4, 1.7, 6.0), look: P.billboardLook });
      await d.narr('(추모 공원 바로 옆에 걸린 커다란 광고판. "넥서스 — 100% 안전".)');
      await d.line('tony', '여기서 서른두 명이 죽었는데, 그 옆에 「100% 안전」이라. 참 대단하다.', { cam: 'close:tony', anim: 'argue' });
      await d.quiz('c3q1', '넥서스 광고판');
    }),
    spot('notes', V(13.2, 0, -1.0), '추모 게시판의 쪽지들', ['c3q2'], async () => {
      stand(V(13.2, 0, -1.0), P.memLook); d.face('ma', 'tony'); d.cam({ pos: V(12.0, 1.5, -2.2), look: P.memLook });
      await d.narr('(오벨리스크 앞, 사람들이 붙여 둔 쪽지가 바람에 팔랑인다. 슬픔도, 분노도 섞여 있다.)');
      await d.quiz('c3q2', '추모 게시판', { npc: '추모 게시판' });
      await d.line('ma', '화나는 마음은 알아. 그래도 저런 말은 오히려 우리 이야기를 아무도 안 듣게 만들어.', { cam: 'ots:tony:ma', anim: 'sad' });
    }),
    spot('ma', V(11.0, 0, -1.6), '마 반장 (유족회 대표)', ['c3q3'], async () => {
      stand(V(10.9, 0, -1.6), 'ma'); d.faceEach('ma', 'tony');
      await d.line('ma', '토니, 마침 잘 왔다. 유족회에서 "기록을 공개하라"는 카드 뉴스를 만들 건데, 순서가 영 엉망이야.', { cam: 'ots:tony:ma', anim: 'think' });
      await d.quiz('c3q3', '마 반장', { npc: '마 반장' });
      await d.line('ma', '고맙다. 나는 9년 동안 소리만 질렀지, 사람들한테 제대로 보여 준 적은 없었어.', { cam: 'close:ma', anim: 'sad', emph: true });
      d.bond('robots', 1);
    }),
    spot('film', V(6.6, 0, 3.0), '추모 영상을 찍는 청년', ['c3q4'], async () => {
      stand(V(7.0, 0, 3.0), 'filmer'); d.faceEach('filmer', 'tony');
      await d.line('filmer', '안녕하세요. 추모식을 영상으로 남기려고요. 유족분들 얼굴도 크게 담으면 더 마음에 와닿을 것 같은데….', { cam: 'ots:tony:filmer', anim: 'talk' });
      await d.quiz('c3q4', '추모 영상을 찍는 청년', { npc: '추모 영상을 찍는 청년' });
      await d.line('filmer', '맞아요. 슬픈 날일수록 더 조심해야겠네요. 먼저 여쭤볼게요.', { anim: 'yes' });
    }),
    spot('stall', 'stall', '꽃 파는 로봇', ['c3q5'], async () => {
      stand(P.stall, 'florist'); d.face('florist', 'tony', true);
      await d.line('florist', '삐릭. 국화 사세요. 화분에 영양 듬뿍 양액을 나눠 주는 중이에요. 계산을 도와주실래요?', { cam: { pos: V(-3.6, 1.5, 5.2), look: V(-4.5, 0.9, 8.0) } });
      await d.quiz('c3q5', '꽃 파는 로봇', { npc: '꽃 파는 로봇' });
      await d.line('florist', '고맙습니다. 국화 한 다발은 덤이에요. 오늘은 슬픈 날이니까요. 삐릭.', { anim: 'yes' });
      await d.line('tony', '…로봇이 덤도 주냐.', { cam: 'close:tony' });
      s.flags.t3_mum = true; d.bond('robots', 2);
    }),
    spot('cards', 'postcards', '세계에서 온 추모 엽서 벽', ['c3q11', 'c3q12'], async () => {
      stand(P.postcards, P.postcardLook); d.cam({ pos: V(7.0, 1.6, 3.2), look: P.postcardLook });
      await d.narr('(세계 곳곳에서 보내온 추모 엽서. 사진 속 땅의 모습이 저마다 다르다.)');
      await d.line('tony', '엘라는 세계 일주가 꿈이었지. 이 엽서들 중 한 곳도 못 가 보고.', { cam: 'close:tony', anim: 'sad' });
      await d.quiz('c3q11', '추모 엽서 벽', { npc: '추모 엽서 벽' });
      await d.quiz('c3q12', '추모 엽서 벽', { npc: '추모 엽서 벽' });
    }),
    spot('bed', V(13.6, 0, 4.9), '국화 화단 (화단 정리 로봇)', ['c3q13', 'c3q14'], async () => {
      stand(V(13.6, 0, 4.9), 'gardener'); d.face('gardener', 'tony', true);
      await d.line('gardener', '어제 폭풍 같은 더위에 국화가 축 처졌어요. 물을 주니 다시 일어섰지요. 물은 어디로 올라갈까요?', { cam: { pos: V(14.6, 1.3, 5.8), look: V(13.2, 0.5, 3.4) } });
      await d.quiz('c3q13', '화단 정리 로봇', { npc: '화단 정리 로봇' });
      await d.line('gardener', '꽃은 지지만 씨를 남겨요. 그래서 이 화단은 9년째 꽃이 끊이지 않았어요.', { anim: 'talk' });
      await d.quiz('c3q14', '화단 정리 로봇', { npc: '화단 정리 로봇' });
      await d.line('tony', '…씨를 남긴다라.', { cam: 'close:tony', anim: 'think', emph: true });
    }),
  ];
  UI.setObjective('추모 공원 둘러보기', `${doneCount()} / ${QS.length}`);
  d.cam({ pos: V(1.0, 2.6, 6.8), look: V(9, 1.0, 0) });
  if (doneCount() < QS.length) await d.explore('추모 공원 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // ▶ 3A 🗺 오늘 밤
  playMusic('ruins_t3', { fade: 1000 });
  stand(V(9.6, 0, 3.6), Math.PI / 2); T.play('idle');
  d.cam({ pos: V(10.6, 1.6, 2.6), look: V(9.6, 1.3, 3.8) });
  await d.line(null, '형! 일자리 게시판에 붙어 있던 거 기억나요? 「넥서스 하청 — 야간 분류 보조」. 우리 센터 야간조예요. 오늘 밤부터 사람 하나 필요하대요.', { name: '박 주임 (통화 중)' });
  await d.line(null, '…넥서스 일이긴 한데, 그래도 형 자리잖아요. 밤 아홉 시까지만 답 줘요.', { name: '박 주임 (통화 중)' });
  d.place('kang', V(8.2, 0, 4.8), 'tony'); d.faceEach('tony', 'kang');
  const hfYes = !!s.flags.t2_hf_yes;
  await d.line('kang', hfYes ? '오늘 밤 아홉 시, 잊지 않았죠? 오늘 모임에서 **넥서스 본사 도면**을 보여 줄 거예요. 리셋을 어디서 하는지 알 수 있어요.' : '토니 씨, 그날은 거절했지만… 오늘 밤 모임은 달라요. **넥서스 본사 도면**을 구했어요. 리셋을 어디서 하는지 알 수 있어요.', { cam: 'ots:tony:kang', anim: 'talk', emph: true });
  await d.line('tony', '엘라 기일 밤에, 넥서스 일을 하러 가느냐, 넥서스랑 싸우는 사람들한테 가느냐….', { cam: 'close:tony', anim: 'think' });
  const c = await d.choice('3A', '오늘 밤, 토니는…', [
    { label: '박 주임에게 전화한다. "야간 일, 하겠습니다." (순환센터 야간조)', flag: 't3_night' },
    { label: '강 씨를 따라간다. "모임에 가 보죠." (휴먼 퍼스트 지하 아지트)', flag: 't3_hf' },
  ]);
  if (c.index === 0) {
    await d.line('tony', '밥은 먹어야죠. 그리고… 넥서스 안에서 봐야 보이는 것도 있을 거예요.', { cam: 'ots:kang:tony', anim: 'talk' });
    await d.line('kang', '…넥서스 편에 서겠다는 거네요. 후회하지 마요.', { cam: 'close:kang', anim: 'no' });
    d.bond('robots', 2);
  } else {
    await d.line('tony', '듣기만 할 겁니다. 9년 전 기록 얘기라면… 들어야겠어요.', { cam: 'ots:kang:tony', anim: 'yes' });
    await d.line('kang', '잘 생각했어요. 밤 아홉 시, 옛 지하철 창고.', { cam: 'close:kang', anim: 'yes' });
    d.bond('robots', -2);
  }
  d.place('kang', V(4.4, 0, -2.8), Math.PI / 2); d.show('kang', false);
  d.hide();
  d.save('ch3-afternoon');
}

async function afternoon(d) {
  const s = d.state, E = d.E, T = d.cast.tony; d.save('ch3-afternoon');
  d.show('kang', false); d.show('filmer', false); d.show('ma', false);
  E.map.memCrowd?.meshes.forEach(m => m.visible = false); // 추모식이 끝나 사람들이 돌아감
  playMusic('memorial_t3', { fade: 1000 });
  await UI.fade(true, 300);
  d.place('tony', V(12.4, 0, 2.2), V(16, 0, 0.4));
  // 오후 2시: 학교에서 온 전화
  d.cam({ pos: V(10.6, 1.6, 3.6), look: V(12.4, 1.4, 2.2) });
  await UI.fade(false, 700);
  await UI.caption('오후 2시. 휴대폰이 울렸다. 올리비아의 학교였다.', 2600);
  T.play('idle'); T.setFace?.({ sad: 0.5 });
  await d.line(null, '올리비아 삼촌 되시죠? 놀라지 마세요. 체험학습 중에 화분 틀이 떨어지는 사고가 있었는데, **올리비아는 다치지 않았어요.** 같은 반 친구가 막아 줬어요.', { name: '담임 윤 선생님 (통화 중)', emph: true });
  await d.line('tony', '…다친 데가 없다고요? 정말요? 지금 바로 갈게요!', { cam: 'close:tony', name: '토니 (통화 중)' });
  await d.line(null, '괜찮아요. 올리비아가 삼촌한테는 자기가 직접 말하겠다고, 오지 마시라고 했어요. 네 시에 추모 공원으로 간다고요.', { name: '담임 윤 선생님 (통화 중)' });
  T.setFace?.({});
  // 16:00 올리비아 도착
  await UI.fade(true, 600);
  d.show('olivia', true); d.place('olivia', V(10.8, 0, -0.2), 'tony'); d.place('tony', V(12.2, 0, 0.8), 'olivia');
  d.faceEach('tony', 'olivia');
  await UI.fade(false, 800);
  await UI.caption('오후 4시. 국화 한 다발을 든 올리비아가 왔다.', 2400);
  await d.line('tony', '올리비아! 어디 봐. 진짜 안 다쳤어?', { cam: 'ots:olivia:tony', anim: 'argue' });
  await d.line('olivia', '괜찮다니까. 리암이… 그 전학생 있잖아. 걔가 나를 밀어내고 대신 막았어.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '그 신발 깨끗한 녀석? 걔는 괜찮고?', { anim: 'think' });
  await d.line('olivia', '걔 팔이… 아, 아니. 괜찮아. 진짜 괜찮대.', { cam: 'close:olivia', anim: 'look' });
  await d.narr('(올리비아는 말끝을 흐렸다. 무언가를 삼킨 얼굴이었다.)', { emph: true });
  // 국화를 놓기
  d.place('olivia', V(14.5, 0, -0.3), V(16.5, 0, 0.4)); d.place('tony', V(14.3, 0, 1.0), V(16.5, 0, 0.4));
  d.cam({ pos: V(11.8, 1.5, 1.6), look: V(15.8, 0.8, 0.3) });
  await d.line('olivia', '엄마. 나 오늘 안 다쳤어. …친구가 구해 줬어.', { anim: 'sad', emph: true });
  if (s.flags.t3_mum) await d.narr('(토니가 꽃 파는 로봇에게서 받은 국화를 올리비아의 꽃 옆에 놓았다.)');
  d.faceEach('tony', 'olivia');
  await d.line('olivia', '아 맞다, 삼촌. 숙제 하나만. 학교 누리집 기사로 비율 비교하는 건데, 헷갈려.', { cam: 'ots:tony:olivia', anim: 'talk2' });
  await d.quiz('c3q8', '올리비아의 숙제', { npc: '올리비아의 숙제' });
  await d.line('olivia', '역시. 수는 많아도 비율은 다르다는 거지.', { anim: 'yes' });
  // ▶ 3B
  await d.line('olivia', '그리고 삼촌… 오늘 밤엔 친구네서 모둠 카드 뉴스 숙제 해. 늦을 거야.', { cam: 'close:olivia', anim: 'look' });
  T.setFace?.({ sad: 0.2 });
  const c = await d.choice('3B', '무언가를 숨기는 올리비아에게, 토니는…', [
    { label: '"그 리암이란 녀석한테 고맙다고 전해 줘. 다음에 밥 한번 먹자고."', flag: 't3_thank' },
    { label: '"너 뭐 숨기는 거 있지? 삼촌한테 다 말해."', flag: 't3_press' },
    { label: '"넥서스 체험관이라고? 거기 로봇들이 사고 낸 거 아냐?"', flag: 't3_blame' },
  ]);
  T.setFace?.({});
  if (c.index === 0) {
    await d.line('tony', '그 리암이란 녀석한테 고맙다고 전해 줘. 다음에 밥 한번 먹자고. 반찬 많이 해 둘게.', { cam: 'ots:olivia:tony', anim: 'yes' });
    await d.line('olivia', '…응. 꼭 전할게. 삼촌, 그 말 진짜지? **나중에 무슨 일이 있어도?**', { cam: 'close:olivia', anim: 'talk', emph: true });
    await d.line('tony', '삼촌이 언제 빈말하는 거 봤냐.', { anim: 'yes' });
    d.bond('olivia', 4); d.bond('robots', 2);
  } else if (c.index === 1) {
    await d.line('tony', '너 뭐 숨기는 거 있지? 얼굴에 다 쓰여 있어. 삼촌한테 다 말해.', { cam: 'ots:olivia:tony', anim: 'argue' });
    await d.line('olivia', '…지금은 못 해. 내 얘기가 아니라서. 삼촌도 나한테 말 안 하는 거 있잖아.', { cam: 'close:olivia', anim: 'no', emph: true });
    d.bond('olivia', -3);
  } else {
    await d.line('tony', '넥서스 체험관이라고? 거기 로봇들이 사고 낸 거 아냐? 내가 그럴 줄 알았어.', { cam: 'ots:olivia:tony', anim: 'argue' });
    await d.line('olivia', '로봇 때문 아니야! 화분 틀 나사가 풀려서 그런 거래. …삼촌은 왜 맨날 그렇게만 생각해?', { cam: 'close:olivia', anim: 'no', emph: true });
    d.bond('olivia', -2); d.bond('robots', -2);
  }
  await d.line('olivia', '나 먼저 갈게. 삼촌… 오늘 밤 조심해.', { anim: 'wave' });
  d.hide(); await UI.fade(true, 800);
  d.save('ch3-night');
}

/* ---------- 🗺 ① 밤의 순환센터 (넥서스 하청 야간조) ---------- */
async function nightCenter(d) {
  const s = d.state; d.save('ch3-night');
  await UI.fade(true, 0);
  await d.setMap(() => buildRecycleCenter({ mode: 'night' }), {
    tony: { at: 'gate', face: Math.PI, motions: TONY },
    junior: { model: 'npc6', name: '야간조장 박 주임', at: V(1.2, 0, 10.8), face: 0, motions: [...NPC, 'wave'] },
    jeong: { model: 'npc4', name: '야간조 정 씨', at: V(12.2, 0, -0.8), face: Math.PI / 2, motions: NPC },
    audrey: { name: 'AD-7', at: 'coldDoor', face: Math.PI, motions: AUD },
    bitty: { robot: 'bitty', name: '비티', at: V(13.8, 0, -12.2), face: Math.PI },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  const P = E.map.points;
  d.show('audrey', false); d.show('bitty', false);
  // 휴게실 소품: 사내 게시판 · 미니 농구대 · 빵 상자 · 신문 (대사에 나오는 물건)
  const lounge = P.lounge;
  const board = canvasMesh(512, 340, 1.6, 1.06, (g, w, h) => { g.fillStyle = '#6d4c41'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a97e'; g.fillRect(12, 12, w - 24, h - 24); const C = ['#fff', '#e3f2fd', '#fff8e1', '#ffebee', '#e8f5e9']; for (let i = 0; i < 8; i++) { const x = 26 + (i % 4) * 120, y = 30 + Math.floor(i / 4) * 150; g.fillStyle = C[i % 5]; g.fillRect(x, y, 104, 130); g.fillStyle = i % 3 === 0 ? '#c62828' : '#0d47a1'; g.fillRect(x, y, 104, 18); g.fillStyle = '#888'; for (let k = 0; k < 6; k++) g.fillRect(x + 8, y + 30 + k * 14, 86, 5); g.fillStyle = '#e53935'; g.beginPath(); g.arc(x + 52, y + 6, 5, 0, 7); g.fill(); } g.fillStyle = '#3e2723'; g.font = '900 22px "Noto Sans KR",sans-serif'; g.fillText('사내 게시판', 200, 330); });
  board.position.set(15.0, 1.6, -3.12); E.map.group.add(board); P.board = V(15.0, 0, -1.8); P.boardLook = board.position.clone();
  const hoop = new THREE.Group(); { const bb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff })); bb.position.y = 1.9; hoop.add(bb); const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 20), new THREE.MeshStandardMaterial({ color: 0xff5722 })); r.rotation.x = Math.PI / 2; r.position.set(0, 1.74, 0.15); hoop.add(r); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8), new THREE.MeshStandardMaterial({ color: 0x546e7a })); pole.position.set(0, 0.95, -0.05); hoop.add(pole); }
  hoop.position.set(10.5, 0, 0.6); hoop.rotation.y = Math.PI / 2; E.map.group.add(hoop); P.hoop = V(12.0, 0, 0.6); P.hoopLook = V(10.5, 1.8, 0.6);
  const buns = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.3), new THREE.MeshStandardMaterial({ color: 0xbcaaa4 })); buns.add(b); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd7a35e })); m.scale.y = 0.65; m.position.set(-0.13 + (i % 3) * 0.13, 0.09, -0.07 + Math.floor(i / 3) * 0.14); buns.add(m); } }
  buns.position.set(12.35, 0.97, -2.62); E.map.group.add(buns); P.buns = buns.position.clone();
  const paper = canvasMesh(256, 180, 0.42, 0.3, (g, w, h) => { g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = '900 24px "Noto Sans KR",sans-serif'; g.fillText('뉴하람 일보', 10, 30); g.fillStyle = '#555'; for (let k = 0; k < 8; k++) g.fillRect(10, 46 + k * 15, k % 3 ? 230 : 120, 6); });
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.3; paper.position.set(13.9, 0.42, 0.2); E.map.group.add(paper);
  playMusic('nightcenter_t3', { fade: 1200 });
  d.place('tony', V(0.2, 0, 12.0), Math.PI); d.faceEach('tony', 'junior');
  d.cam({ pos: V(4.5, 2.2, 16.5), look: V(0.6, 1.4, 10.6) });
  await UI.fade(false, 1000);
  await UI.caption('밤 9시. 순환센터. 쫓겨난 지 엿새 만에, 하청 야간조로.', 2800);
  await d.line('junior', '형… 진짜 왔네요. 고마워요. 요즘 배터리가 섞여 들어와서 파쇄기에서 불꽃이 자꾸 튀어요.', { cam: 'ots:tony:junior', anim: 'talk' });
  await d.line('tony', '배터리가 파쇄기에 들어가면 불난다. 9년 전 그날처럼.', { cam: 'close:tony', anim: 'no', emph: true });
  d.hide();
  if (!s.mg.battery || s.mg.battery.stars < 2) {
    const r = await withMusic('battery_t3', () => playBattery(d, { at: V(-1.0, 0, 1.4) }));
    s.mg.battery = { stars: Math.max(s.mg.battery?.stars || 0, r.stars), saved: r.saved }; d.save();
    playMusic('nightcenter_t3', { fade: 800 });
  }
  d.place('tony', V(1.6, 0, 6.6), 'junior'); d.place('junior', V(2.8, 0, 7.4), 'tony');
  await d.line('junior', '역시 형이에요. 로봇 분류기도 놓친 걸 다 잡았어요. …쉬었다 해요. 휴게실 가요.', { cam: 'ots:tony:junior', anim: 'yes' });
  // 쉬는 시간 둘러보기 (문항 4)
  const QS = ['c3q6', 'c3q7', 'c3q9', 'c3q10'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = async () => { UI.setObjective('쉬는 시간 · 휴게실', `${doneCount()} / ${QS.length}`); if (doneCount() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  d.place('junior', V(12.6, 0, -1.6), V(12.3, 0, -2.6));
  d.place('jeong', V(11.7, 0, 1.4), P.hoopLook);
  const hs = [
    spot('buns', V(12.0, 0, -1.5), '야식 빵 상자 (박 주임)', ['c3q6'], async () => {
      stand(V(11.8, 0, -1.4), 'junior'); d.faceEach('junior', 'tony');
      await d.line('junior', '야식 왔어요. 빵이 애매하게 남았네. 형이 좀 나눠 줘요.', { cam: 'ots:tony:junior', anim: 'talk' });
      await d.quiz('c3q6', '야식 빵 상자', { npc: '야식 빵 상자' });
      await d.line('junior', '형이 나누면 아무도 불평을 안 해요. 그게 신기해.', { anim: 'yes' });
    }),
    spot('hoop', 'hoop', '미니 농구대 (정 씨)', ['c3q7'], async () => {
      stand(V(12.2, 0, 0.2), P.hoopLook); d.faceEach('jeong', 'tony');
      await d.line('jeong', '형님이 그 유명한 토니 씨군요. 쉬는 시간마다 이거 해요. 제 기록 좀 봐 주실래요?', { cam: 'ots:tony:jeong', anim: 'talk' });
      await d.quiz('c3q7', '야간조 정 씨', { npc: '야간조 정 씨', pre: '정 씨가 휴게실 미니 농구대에서 던진 기록이에요.' });
      await d.line('jeong', '로봇들은 백 번 던지면 백 번 넣는대요. 재미없게.', { anim: 'talk' });
    }),
    spot('tv', 'tv', '휴게실 텔레비전 (넥서스 방송)', ['c3q9'], async () => {
      stand(V(14.6, 0, -0.6), V(16.8, 2, -0.6)); d.cam({ pos: V(13.6, 1.8, 0.4), look: V(16.8, 2.0, -0.6) });
      await d.line(null, '오늘 수직농장 체험관에서 있었던 일은 **단순한 시설 고장**이었습니다. 넥서스 로봇과는 관계없습니다.', { name: '넥서스 방송' });
      await d.line('tony', '휴먼 퍼스트 전단엔 「로봇이 아이를 공격했다」고 써 있던데. 둘 다 자기 말만 하네.', { cam: 'close:tony', anim: 'think' });
      await d.quiz('c3q9', '넥서스 방송', { npc: '넥서스 방송' });
    }),
    spot('paper', V(14.6, 0, 1.0), '탁자 위 신문', ['c3q10'], async () => {
      stand(V(14.6, 0, 1.0), paper.position); d.cam({ pos: V(15.0, 1.5, 1.5), look: paper.position });
      await d.narr('(누군가 두고 간 신문. 1면 제목: 「SNS에 퍼진 \'로봇 폭주\' 영상, 3년 전 다른 나라 사고로 밝혀져」)');
      await d.quiz('c3q10', '뉴하람 일보', { npc: '뉴하람 일보' });
    }),
  ];
  playMusic('memorial_t3', { fade: 1000 });
  if (doneCount() < QS.length) await d.explore('쉬는 시간 · 휴게실', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 주요 퀘스트: 사내 게시판
  playMusic('nightcenter_t3', { fade: 800 });
  d.place('tony', P.board, P.boardLook); d.place('junior', V(P.board.x + 1.2, 0, P.board.z + 0.4), 'tony');
  d.cam({ pos: V(P.board.x + 0.6, 1.7, P.board.z + 2.2), look: P.boardLook });
  await d.line('junior', '형, 이 게시판 좀 봐요. 「리셋은 헛소문」이라는 공지도 있고, 무슨 일정표도 있고. 뭐가 진짜인지 모르겠어요.', { cam: 'ots:tony:junior', anim: 'point' });
  await d.line('tony', '누가, 언제, 무슨 근거로 썼는지부터 보자. 고장 난 기계도 그렇게 고친다.', { cam: 'close:tony', anim: 'talk', emph: true });
  d.hide();
  if (!s.mg.factcheck || s.mg.factcheck.stars < 2) {
    const r = await withMusic('factcheck_t3', () => playFactcheck('company'));
    s.mg.factcheck = { stars: Math.max(s.mg.factcheck?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  }
  playMusic('nightcenter_t3', { fade: 800 });
  s.flags.t3_b7 = true; d.bond('robots', 3);
  await d.line('tony', '「리셋 대상: L-14, AD-7 외 41기 · 본사 지하 3층 B-7」. …AD-7? 그 신입 녀석 아니야?', { cam: 'close:tony', anim: 'think', emph: true });
  await d.line('junior', '맞아요. 요즘 밤마다 냉각실 앞에 서 있어요. 작은 로봇이랑. 꼭 뭘 지키는 것처럼.', { cam: 'ots:tony:junior', anim: 'talk' });
  // 멀리서 오드리와 비티를 봄 (말은 걸지 않음)
  d.show('audrey', true); d.show('bitty', true); d.place("audrey", V(15.7, 0, -11.9), V(15.1, 0, -11.2)); d.place("bitty", V(15.1, 0, -11.2), V(15.7, 0, -11.9));
  d.place("tony", V(16.3, 0, -7.6), V(15.7, 0, -11.9));
  d.cam({ pos: V(16.6, 1.6, -7.9), look: V(15.5, 1.0, -12.0) });
  await d.narr('(냉각실 문 앞, 희미한 불빛 속에 AD-7이 서 있었다. 작은 로봇이 그 곁에서 무언가 말하고 있었다.)', { emph: true });
  await d.narr('(토니는 말을 걸지 않았다. 그 로봇이 다음 주 월요일에 지워진다는 걸, 아직 아무에게도 말할 수 없었다.)');
  d.show('audrey', false); d.show('bitty', false);
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-home');
}

/* ---------- 🗺 ② 휴먼 퍼스트 지하 아지트 ---------- */
async function nightHideout(d) {
  const s = d.state; d.save('ch3-night');
  await UI.fade(true, 0);
  await d.setMap(buildHideout, {
    tony: { at: 'spawn', face: Math.PI / 2, motions: TONY },
    kang: { model: 'npc1', name: '휴먼 퍼스트 회원 강 씨', at: 'kang', face: -Math.PI / 2, motions: NPC },
    oh: { model: 'npc6', name: '회원 오 씨', at: V(-3.4, 0, -3.2), face: Math.PI, motions: NPC },
  });
  const E = d.E, T = d.cast.tony; E.player = T; const P = E.map.points;
  playMusic('hideout_t3', { fade: 1200 });
  d.place('tony', V(-4.6, 0, 3.6), V(8, 0, 0));
  d.cam({ pos: V(-7.0, 2.4, 5.2), look: V(6, 1.6, 0) });
  await UI.fade(false, 1000);
  await UI.caption('밤 9시. 옛 지하철 창고. 「휴먼 퍼스트」 월요 모임.', 2800);
  d.place('kang', P.stage, -Math.PI / 2);
  await d.line('kang', '여러분! 오늘은 9년 전 하람 타워 화재 9주기입니다. 넥서스는 그날 기록을 봉인했고, 이제는 **로봇들의 기억까지 지우려** 합니다!', { cam: { pos: V(4.2, 1.9, 1.6), look: V(8.2, 1.9, 0) }, anim: 'argue', emph: true });
  await d.line('kang', '그래서 오늘, 우리 회원이 본사 도면을 구해 왔습니다. 모임 끝나고 보여 드리죠.', { anim: 'point' });
  await d.narr('(박수와 고함. 누군가 "로봇 OUT!"을 외쳤다. 토니는 박수를 치지 않았다.)', { cam: 'close:tony' });
  // 둘러보기 (문항 4)
  const QS = ['c3q6', 'c3q7', 'c3q9', 'c3q10'];
  const doneCount = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = async () => { UI.setObjective('모임 뒤 아지트 둘러보기', `${doneCount()} / ${QS.length}`); if (doneCount() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => !qs.every(q => s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const stand = (pos, faceTo) => { d.place('tony', pos, faceTo); d.look('tony', null); };
  d.place('kang', V(6.4, 0, -2.4), Math.PI);
  const hs = [
    spot('buns', 'buns', '간식 상자 (회원 오 씨)', ['c3q6'], async () => {
      stand(V(-3.6, 0, -3.6), 'oh'); d.faceEach('oh', 'tony');
      await d.line('oh', '처음 왔죠? 빵 드세요. 회비로 산 건데 사람 수가 애매해서 나누기가 힘드네.', { cam: 'ots:tony:oh', anim: 'talk' });
      await d.quiz('c3q6', '간식 상자', { npc: '간식 상자' });
      await d.line('oh', '저는 넥서스 물류 창고에서 잘렸어요. 토니 씨는요? …아, 순환센터. 다들 비슷하네요.', { anim: 'sad' });
    }),
    spot('hoop', 'hoop', '낡은 농구 골대', ['c3q7'], async () => {
      stand(P.hoop, P.hoopLook); d.cam({ pos: V(-1.0, 1.6, -2.6), look: P.hoopLook });
      await d.narr('(골대 옆 벽에 분필로 적힌 기록. 회원들이 모임 전마다 공을 던졌나 보다.)');
      await d.quiz('c3q7', '골대 옆 기록', { npc: '골대 옆 기록', pre: '골대 옆 벽에 분필로 적힌 기록이에요.' });
    }),
    spot('screen', V(6.2, 0, 1.4), '프로젝터 화면 (강 씨)', ['c3q9'], async () => {
      stand(V(5.6, 0, 1.4), P.screenLook); d.faceEach('kang', 'tony');
      await d.line('kang', '넥서스 방송 봤어요? 「단순한 시설 고장」이래요. 웃기지도 않아.', { cam: 'ots:tony:kang', anim: 'argue' });
      await d.line('tony', '강 씨네 전단엔 「로봇이 아이를 공격했다」고 써 있던데요. 그날 거기 내 조카가 있었어요. 공격 같은 건 없었습니다.', { cam: 'close:tony', anim: 'talk', emph: true });
      await d.line('kang', '…그건, 사람들 눈길을 끌려면 어쩔 수 없어요.', { cam: 'close:kang', anim: 'no' });
      await d.quiz('c3q9', '두 매체', { npc: '넥서스 방송과 휴먼 퍼스트 전단' });
    }),
    spot('scrap', 'scrap', '신문 스크랩 벽', ['c3q10'], async () => {
      stand(P.scrap, P.scrapLook); d.cam({ pos: V(0.6, 1.6, 3.6), look: P.scrapLook });
      await d.narr('(9년 전 신문들. 「화재 원인 조사 중」, 「기록 봉인」. 그 옆에 누군가 빨간 펜으로 「로봇 폭주?」라고 써 놓았다.)');
      await d.quiz('c3q10', '신문 스크랩 벽', { npc: '신문 스크랩 벽' });
    }),
  ];
  playMusic('memorial_t3', { fade: 1000 });
  if (doneCount() < QS.length) await d.explore('모임 뒤 아지트 둘러보기', hs.filter(h => h.enabled()), { count: `${doneCount()} / ${QS.length}` });
  UI.setExplore(false); UI.setObjective('');
  // 주요 퀘스트: 전단 가려내기 → 도면
  playMusic('hideout_t3', { fade: 800 });
  d.place('tony', V(-4.6, 0, -3.8), P.flyersLook); d.place('kang', V(-3.2, 0, -3.4), 'tony'); d.faceEach('kang', 'tony');
  await d.line('kang', '토니 씨, 내일 뿌릴 전단이랑 자료 좀 골라 줘요. 그리고 이게 오늘의 도면이에요.', { cam: 'ots:tony:kang', anim: 'point' });
  await d.line('tony', '뿌리기 전에 진짜인지부터 봅시다. 가짜를 뿌리면 우리 말도 아무도 안 믿어요.', { cam: 'close:tony', anim: 'talk', emph: true });
  d.hide();
  if (!s.mg.factcheck || s.mg.factcheck.stars < 2) {
    const r = await withMusic('factcheck_t3', () => playFactcheck('hf'));
    s.mg.factcheck = { stars: Math.max(s.mg.factcheck?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
  }
  s.flags.t3_b7 = true; s.flags.t3_map = true; d.bond('robots', 2);
  playMusic('hideout_t3', { fade: 800 });
  await d.line('kang', '…가짜를 두 장이나 골라냈네. 토니 씨는 누구 편이에요?', { cam: 'close:kang', anim: 'think' });
  await d.line('tony', '진짜 편이요. 엘라 일만큼은, 거짓말 위에 쌓고 싶지 않아요.', { cam: 'close:tony', anim: 'no', emph: true });
  await d.line('tony', '「지하 3층 B-7, 리셋 서버실」. …여기서 기억을 지운다는 거군.', { anim: 'think' });
  // 경비 로봇 습격 → 핸드카 탈출
  playMusic('tension', { fade: 300 });
  UI.sfx?.('bad');
  await d.line('oh', '경비 로봇이다! 넥서스가 도면 냄새를 맡았어! 뒤쪽 선로로!', { cam: 'close:oh', anim: 'argue' });
  d.place('tony', V(-7.6, 0, 3.6), P.handcar);
  await d.line('kang', '토니 씨, 도면 들고 핸드카로 튀어요! 터널 끝이 하람역이에요!', { cam: 'ots:tony:kang', anim: 'point' });
  d.hide();
  if (!s.mg.handcar || s.mg.handcar.stars < 2) {
    const r = await withMusic('handcar_t3', () => playHandcar(d));
    s.mg.handcar = { stars: Math.max(s.mg.handcar?.stars || 0, r.stars) }; d.save();
  }
  await UI.fade(true, 600);
  await UI.caption('밤 11시. 폐선 터널 끝, 하람역. 숨이 턱까지 찼다. 품 안의 도면은 그대로였다.', 3000);
  d.save('ch3-home');
}

/* ---------- 늦은 밤: 같은 꿈 ---------- */
async function lateNight(d) {
  const s = d.state; d.save('ch3-home');
  await UI.fade(true, 0);
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), {
    tony: { at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, T = d.cast.tony; E.player = T;
  // 올리비아의 쪽지
  { const p = E.map.points.table; const n = canvasMesh(220, 160, 0.2, 0.15, (g, w, h) => { g.fillStyle = '#fff9c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d4037'; g.font = '700 22px "Noto Sans KR",sans-serif'; g.fillText('삼촌 먼저 잘게.', 14, 50); g.fillText('오늘 고마웠어.', 14, 86); g.fillText('- 올리비아', 90, 130); });
    n.rotation.x = -Math.PI / 2; n.position.set(p.x + 0.2, p.y + 0.005, p.z + 0.1); E.map.group.add(n); E.map.points.note = n.position.clone(); }
  playMusic('dream_t1', { fade: 600 });
  await UI.caption('새벽 3시 17분.', 1800);
  await UI.memoryFlash([
    { art: 'heat', t: '그날 밤. 배터리 저장소에서 타는 냄새.' },
    { art: 'stairs', t: '계단을 거꾸로 올라가는 누군가. 사람이 아니었다. …로봇이었다?' },
    { art: 'door', t: '"이 아이 먼저—"' },
    { art: 'hand', t: '작은 손. 그리고, 그 손을 잡은 금속의 손.' },
    { art: 'noise', t: '' },
  ], { music: 'dream_t1', ms: 2600 });
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); T.setFace?.({ sad: 0.5 });
  { const p = E.map.points.note; d.cam({ pos: V(p.x + 1.2, p.y + 0.6, p.z + 0.9), look: V(p.x - 0.2, p.y + 0.3, p.z) }); }
  await UI.fade(false, 1200);
  await d.narr('(꿈이 처음으로 달라졌다. 계단을 올라가던 그것은… 사람의 걸음이 아니었다.)', { emph: true });
  await d.line('tony', '…로봇이었어. 그날 엘라 곁에 있던 건.', { cam: 'close:tony', anim: 'think', emph: true });
  if (s.path['3A'] === 1) await d.line('tony', '도면 속 B-7. 거기서 그날을 본 로봇들의 기억을 지운다면….', { anim: 'think' });
  else await d.line('tony', '리셋 대상 AD-7. 그 녀석은… 몇 년이나 된 로봇이지?', { anim: 'think' });
  T.setFace?.({});
  await UI.caption('같은 시각, 도시 반대편. AD-7도 같은 꿈에서 깨어났다.', 3200);
  d.hide(); await UI.fade(true, 900);
  d.save('ch3-summary');
}

async function ch3Summary(d) {
  const s = d.state; d.save('ch3-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c3q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  const hf = s.path['3A'] === 1;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '토니 3장 · 들켜버린 마음',
    bonds: [
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? s.bonds.olivia) },
      { name: '오드리', value: s.bonds.audrey, delta: s.bonds.audrey - (s.chapterStart.audrey ?? s.bonds.audrey) },
      { name: '로봇에 대한 이해', value: s.bonds.robots, delta: s.bonds.robots - (s.chapterStart.robots ?? s.bonds.robots) },
    ],
    quests: [
      { label: '주요 퀘스트 · 진짜와 가짜 가려내기', value: stars(s.mg.factcheck?.stars) },
      hf ? { label: '액션 · 폐선 터널 탈출', value: stars(s.mg.handcar?.stars) } : { label: '액션 · 야간 분류 라인', value: stars(s.mg.battery?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: d.flow || [], path: s.path, next: '4장 · 같은 꿈 (준비 중)',
  });
  await UI.titleCard('같은 꿈', '토니 4장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch3-done');
}
