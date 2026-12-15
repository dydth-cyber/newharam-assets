// 올리비아 4장 「같은 꿈」 — 토요일. 토니·리암·오드리 4장과 같은 날.
//   아침 수리점: 삼촌 면담(c4q3·c4q4), 「엘라」 상자 → 해 질 녘 옛 주거구역: 리암과 동네 기억 지도(문항 10 + ★ 「동네 기억 연표」), 리암이 멈칫함
//   → 수리점 앞, 순찰 드론이 "넥서스 AD-7"을 밝힘 → ★ 액션 「번쩍! 드론의 눈을 가려라」
//   → 밤 7시 반, 리암과 엘라의 상자(엄마의 고장 난 녹음기를 찾음), 리암의 리셋 고백 → 8시 계단 위에서 삼촌과 AD-7의 이야기를 들음
//   → 🗺 ▶4A AD-7을 믿는다(밤 골목에서 AD-7과) / 의심한다(옥상에서 리암과) — 문항 2씩 → 결산
import { THREE } from './engine.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import { buildOldTown } from './maps.js';
import { playFlash } from './mg_flash.js';
import { playTimeline } from './mg_timeline.js';
import { makeDrone } from './mg_chase.js';
import * as UI from './ui.js';
import { playMusic, withMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'wave', 'sad', 'sit', 'pickup'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'sit', 'kneel', 'run'];
const LIAM = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'think', 'wave', 'sit', 'point', 'sad'];
const AUD = ['idle', 'walk', 'talk', 'think', 'sad', 'run', 'yes', 'no'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'sad', 'point'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
const canvasMesh = (w, h, pw, ph, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
};

export const OLIVIA4_FLOW = [
  { id: '4A', label: '🗺 AD-7을 믿을까', options: [{ label: 'AD-7을 믿는다 (밤 골목)' }, { label: '의심한다 (옥상)' }] },
];
export const OLIVIA4_SCENES = ['ch4-start', 'ch4-town', 'ch4-box', 'ch4-branch', 'ch4-summary', 'ch4-done'];

export async function runOlivia4(d, scene) {
  const i = Math.max(0, OLIVIA4_SCENES.indexOf(scene));
  if (i <= 0) await morning(d);
  if (i <= 1) await town(d);
  if (i <= 2) await box(d);
  if (i <= 3) await (d.state.path['4A'] === 1 ? roofDoubt(d) : alleyTrust(d));
  if (i <= 4) await summary(d);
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
// 「엘라」 상자 (토니 4장과 같은 물건)
function ellaBox(map, open = false) {
  const p = map.points.table; const g = new THREE.Group();
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.8 })); bx.position.y = 0.12; g.add(bx);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.36), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
  if (open) { lid.position.set(0, 0.3, -0.2); lid.rotation.x = -1.2; } else lid.position.y = 0.26; g.add(lid);
  const tag = canvasMesh(160, 60, 0.2, 0.075, (x, w, h) => { x.fillStyle = '#fff8e1'; x.fillRect(0, 0, w, h); x.fillStyle = '#5d4037'; x.font = '800 30px "Noto Sans KR",sans-serif'; x.fillText('엘라', 44, 42); }); tag.position.set(0, 0.14, 0.172); g.add(tag);
  g.position.set(p.x + 0.35, p.y, p.z - 0.05); map.group.add(g); map.points.ellaBox = g.position.clone();
  return g;
}

/* ================= 토요일 아침, 삼촌 면담 ================= */
async function morning(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch4-start') s.chapterStart = { ...s.bonds };
  delete s.path['4A']; for (const f of ['o4_trust', 'o4_doubt']) delete s.flags[f];
  d.save('ch4-start');
  await UI.fade(true, 0); await UI.titleCard('같은 꿈', '올리비아 4장');
  await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    olivia: { name: '올리비아', at: 'oliviaSeat', face: Math.PI, motions: OLI },
    tony: { name: '토니 삼촌', at: 'tonySeat', face: -Math.PI / 2, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony; E.player = O;
  d.place('tony', 'tonySeat', 'table'); T.play('sit'); d.place('olivia', 'oliviaSeat', 'table'); O.play('sit');
  playMusic('home_t1', { fade: 1500 });
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await UI.fade(false, 1100);
  await UI.caption('토요일 아침. 체험학습 사고 닷새 뒤.', 2400);
  await d.narr('(리암과 「동네 기억 지도」 과제 2부를 하기로 했다. 동네 어른을 면담하는 숙제. 첫 번째 어른은— 삼촌.)');
  await d.line('olivia', '삼촌, 나 오늘 「동네 기억 지도」 과제 2부 해야 돼. 동네 어른을 면담하는 건데… 삼촌을 면담할래.', { cam: 'ots:tony:olivia', anim: 'talk' });
  await d.line('tony', '나를? 할 얘기도 없는데.', { cam: 'ots:olivia:tony', anim: 'talk2' });
  await d.line('olivia', '주제는 「엄마가 살던 동네」야. 질문은 미리 만들어 놨어. 이상한 거 있으면 골라 줘.', { anim: 'point' });
  if (!s.quiz.c4q3?.done) await d.quiz('c4q3', '올리비아의 면담 질문지', { npc: '올리비아의 면담 질문지' });
  await d.line('tony', '…엄마는 저녁마다 골목 가로등 아래서 동네 꼬마들한테 책을 읽어 줬어. 전기 끊긴 날엔 손전등 들고.', { cam: 'close:tony', anim: 'think', emph: true });
  await d.line('olivia', '처음 듣는 얘기야. 적어 둘게. …삼촌, 녹음해도 돼? 아, 이미 물어봤어야 했나.', { cam: 'close:olivia', anim: 'talk2' });
  if (!s.quiz.c4q4?.done) await d.quiz('c4q4', '올리비아의 면담 노트', { npc: '올리비아의 면담 노트' });
  d.place('tony', V(-0.2, 0, 2.0), V(0.55, 0.8, 0.85)); T.play('idle');
  ellaBox(E.map);
  await d.narr('(삼촌은 창고 선반에서 먼지 쌓인 상자 하나를 꺼내 식탁에 올려 두었다. 「엘라」라고 적힌 상자.)', { cam: { pos: V(1.4, 1.5, 2.6), look: E.map.points.ellaBox } });
  await d.line('tony', '네 엄마 물건이야. 9년 동안 못 열었다. …과제에 필요하면 봐도 돼.', { cam: 'ots:olivia:tony', anim: 'talk' });
  await d.line('olivia', '…저녁에 리암이랑 같이 열어 봐도 돼? 혼자는 좀 무서워서.', { cam: 'close:olivia', anim: 'sad' });
  await d.line('tony', '그래. 그 녀석이면 괜찮겠지.', { anim: 'yes' });
  if (s.flags.o3_ask_mom) {
    await d.line('olivia', '삼촌. 그리고… 언젠가 엄마 얘기, 그날 얘기도 해 줘. 월요일 새벽에 삼촌이 혼잣말하는 거 들었어.', { cam: 'close:olivia', anim: 'think', emph: true });
    await d.line('tony', '……들었구나. 조금만 기다려. 삼촌도 아직 다 모르겠어.', { cam: 'close:tony', anim: 'sad' });
    d.bond('tony', 2);
  }
  O.play('idle');
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-town');
}

/* ================= 해 질 녘 옛 주거구역 ================= */
function townCast() {
  return {
    olivia: { name: '올리비아', at: V(-27, 0, 2.0), face: Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: V(-25.6, 0, 3.0), face: -Math.PI / 2, motions: LIAM },
    painter: { model: 'npc6', name: '골목 벽에 시를 쓰는 화가', at: 'painter', face: Math.PI, motions: NPC },
    bookseller: { model: 'npc4', name: '헌책방 주인', at: 'bookseller', face: Math.PI, motions: NPC },
    granddaughter: { model: 'npc5', name: '실향민 할아버지의 손녀', at: 'refugee', face: 0, motions: NPC },
    baker: { robot: 'bitty', name: '빵집 반죽 로봇', tint: 0.08, at: 'baker', face: Math.PI },
    customer: { robot: 'bitty', name: '수리 맡기러 온 청소 로봇', tint: 0.55, at: 'customer', face: Math.PI },
    guide: { robot: 'bitty', name: '동네 역사관 해설 로봇', tint: 0.78, at: 'guide', face: 0 },
    audrey: { name: '넥서스 로봇', at: V(-9, 0, 5.0), face: 0, motions: AUD },
    tony: { name: '토니 삼촌', at: V(-17, 0, 2.4), face: Math.PI / 2, motions: TONY },
    auntie: { model: 'npc1', name: '빵집 아주머니', at: V(-12.6, 0, 3.2), face: 0, motions: NPC },
  };
}
async function town(d) {
  const s = d.state; d.save('ch4-town');
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), townCast());
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  ['audrey', 'tony', 'auntie'].forEach(k => d.show(k, false));
  playMusic('dusk_r4', { fade: 1200 });
  if (!s.flags.o4_in) {
    d.place('olivia', V(-27, 0, 2.0), 'riam'); d.place('riam', V(-25.6, 0, 3.0), 'olivia');
    d.cam({ pos: V(-23.4, 1.8, 0.2), look: V(-26.4, 1.4, 2.6) });
    await UI.fade(false, 900);
    await UI.caption('해 질 녘. 옛 주거구역.', 2000);
    await d.line('olivia', '왔다. 오늘은 사진 말고 이야기를 모을 거야. 이 동네가 겪은 일. 분단, 민주화, 공장들… 그리고 9년 전 불.', { anim: 'talk', cam: 'ots:riam:olivia' });
    await d.line('olivia', '동네 사람들이 기억하는 걸 모으면, 지도에 안 보이던 게 보일 것 같아.', { anim: 'think' });
    await d.line('riam', '…기억하는 것을 모으는 지도. 좋아.', { cam: 'close:riam' });
    s.flags.o4_in = true; d.save();
  } else await UI.fade(false, 500);
  d.hide();
  const QS = ['c4q1', 'c4q2', 'c4q5', 'c4q6', 'c4q7', 'c4q8', 'c4q9', 'c4q10', 'c4q11', 'c4q12'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const mainDone = () => (s.mg.timeline?.stars || 0) >= 2;
  const objective = () => UI.setObjective('동네 기억 지도 조사', `${done()} / ${QS.length}${mainDone() ? '' : ' · ★ 동네 기억 연표'}`);
  const stop = follow(d, 'riam');
  const meet = (who, pos) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z + (p.z > 0 ? -0.6 : 0.6)), who); d.cam(`ots:olivia:${who}`); };
  const look = (pos, tgt, cam) => { d.place('olivia', pos, tgt); const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z + (p.z > 0 ? -0.5 : 0.5)), tgt); d.cam(cam); };
  let busy = false;
  const after = async () => {
    objective();
    if (!s.flags.o4_freeze && done() >= 6 && !busy) {
      busy = true; s.flags.o4_freeze = true; d.save(); UI.setExplore(false);
      const p = O.root.position; d.place('riam', V(p.x + 1.0, 0, p.z - 0.5), 'olivia'); d.faceEach('olivia', 'riam'); d.cam('two:olivia:riam');
      UI.sfx('glitch');
      await d.narr('(리암이 말을 하다 말고 그대로 굳었다. 눈만 아주 빠르게 깜빡였다. 하나, 둘, 셋, 넷, 다섯— 다섯 초.)', { emph: true });
      await d.line('olivia', '리암? 왜 그래. 방금 완전히 멈췄었어.', { anim: 'think' });
      await d.line('riam', '…아무것도 아니야. 계속하자.', { cam: 'close:riam' });
      await d.line('olivia', '(아무것도 아닌 얼굴이 아니었어. 저녁에 상자 열 때 물어봐야지.)', { cam: 'close:olivia', anim: 'think' });
      d.hide(); objective(); UI.setExplore(true); E.follow(); busy = false;
    }
    if (done() >= QS.length && mainDone()) d.endExplore('all');
  };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    { id: 'timeline', at: V(24, 0, -3.0), label: '★ 동네 역사관 앞에서 「동네 기억 연표」 만들기', main: true, after, enabled: () => !mainDone(), run: async () => {
      d.place('olivia', V(24.6, 0, -3.4), 'guide'); d.face('guide', 'olivia', true); d.place('riam', V(23.2, 0, -3.2), 'guide'); d.cam({ pos: V(26.0, 1.5, -2.4), look: V(24, 0.9, -5.2) });
      await d.line('guide', '동네 역사관입니다. 그런데 사건 카드가 바람에 다 섞여 버렸습니다. 도와주시겠습니까?', { name: '동네 역사관 해설 로봇' });
      await d.line('olivia', '마침 잘됐다. 오늘 들은 이야기들을 연표로 이어 붙이려던 참이야.', { anim: 'yes', cam: 'close:olivia' });
      d.hide();
      const r = await withMusic('timeline_o4', () => playTimeline());
      s.mg.timeline = { stars: Math.max(s.mg.timeline?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
      playMusic('dusk_r4');
      d.cam({ pos: V(26.0, 1.5, -2.4), look: V(24.2, 1.0, -4.4) });
      await d.line('olivia', '연표 마지막 칸만 비어 있어. 「9년 전 하람 타워 화재 — 기록 봉인」. 봉인됐다는 건, 누가 숨겼다는 뜻이잖아.', { anim: 'think', cam: 'close:olivia', emph: true });
      await d.line('riam', '…숨긴 쪽은 대개 그 기록이 밝혀지면 곤란한 쪽이야.', { cam: 'close:riam' });
      d.bond('riam', 2);
    } },
    spot('painter', 'painter', '골목 벽에 시를 쓰는 화가', 'c4q1', async () => { meet('painter', V(-4.2, 0, 4.4)); await d.line('painter', '불 꺼진 골목이 쓸쓸해서 벽에 시를 썼어. 무엇에 빗댔는지 알겠니?', { anim: 'talk' }); await d.quiz('c4q1', '골목 벽에 시를 쓰는 화가'); await d.line('olivia', '…엄마도 시를 썼대. 삼촌이 그랬어.', { anim: 'sad', cam: 'close:olivia' }); }),
    spot('bookseller', 'bookseller', '헌책방 주인', 'c4q2', async () => { meet('bookseller', V(15.6, 0, 4.4)); await d.line('bookseller', '옛날 이야기 하나 들려줄까. 9년 전 그 일이 생각나는 이야기야.', { anim: 'think' }); await d.quiz('c4q2', '헌책방 주인'); await d.line('bookseller', '…그런 사람이 이 동네에도 있었지. 이름은— 아니다. 그건 네 삼촌한테 들어라.', { anim: 'sad' }); }),
    spot('customer', 'customer', '수리 맡기러 온 청소 로봇', 'c4q5', async () => { look(V(-11.6, 0, 3.8), 'customer', { pos: V(-10, 1.5, 3.2), look: V(-11.6, 0.8, 5.4) }); d.face('customer', 'olivia', true); await d.line('customer', '삐빅. 수리점 주인이 배달 나갔어요. 기다리는 동안 전선을 잘라 두래요.', { name: '수리 맡기러 온 청소 로봇' }); await d.quiz('c4q5', '수리 맡기러 온 청소 로봇'); await d.line('customer', '주인은 무뚝뚝하지만 뭐든 고쳐 줘요. 로봇도요. 삐빅.', { name: '수리 맡기러 온 청소 로봇' }); await d.line('olivia', '…삼촌이 로봇도 고쳐 줘? 녹여 버려야 한다더니.', { anim: 'think', cam: 'close:olivia' }); }),
    spot('baker', 'baker', '빵집 반죽 로봇', 'c4q6', async () => { look(V(-22.8, 0, 4.4), 'baker', { pos: V(-21.2, 1.5, 3.6), look: V(-22.8, 0.8, 6.0) }); d.face('baker', 'olivia', true); await d.line('baker', '삐빅. 사장님이 그러는데, 9년 전엔 이 빵집이 타워 1층에 있었대요. 밀가루 계산 좀 도와줘요.', { name: '빵집 반죽 로봇' }); await d.quiz('c4q6', '빵집 반죽 로봇'); }),
    spot('toyshop', 'toyshop', '블록 장난감 가게 진열장', 'c4q7', async () => { look(V(33, 0, 4.0), V(33, 1, 6.9), { pos: V(31.8, 1.7, 4.4), look: V(33, 1.0, 6.9) }); await d.narr('(진열장 안에 쌓기나무 모형. 쪽지: 「똑같이 만들어 보세요!」)'); await d.quiz('c4q7', '블록 장난감 가게'); }),
    spot('model', 'model', '옛 하람 타워 복원 모형', 'c4q8', async () => { look(V(10, 0, -4.2), V(10, 1, -6.9), { pos: V(11.2, 1.7, -4.4), look: V(10, 1.0, -6.9) }); await d.narr('(「옛 하람 타워 복원 모형」. 9층 창문 하나에 누가 작은 불을 켜 두었다.)'); await d.quiz('c4q8', '건축 모형 전시'); await d.line('olivia', '…엄마가 살던 데야. 9층.', { anim: 'sad', cam: 'close:olivia' }); }),
    spot('granddaughter', 'refugee', '실향민 할아버지의 손녀', 'c4q9', async () => { meet('granddaughter', V(-1.6, 0, -4.2)); await d.line('granddaughter', '우리 할아버지 고향은 휴전선 너머예요. 할아버지는 고향에 남은 누나를 끝내 못 만나셨어요.', { anim: 'sad' }); await d.quiz('c4q9', '실향민 할아버지의 손녀', { npc: '실향민 할아버지의 손녀' }); await d.line('olivia', '(가족을 다시 못 만나는 거… 그게 어떤 건지, 조금 알 것 같아.)', { cam: 'close:olivia', anim: 'sad' }); }),
    spot('museum', 'museum', '통일 박물관 안내판', 'c4q10', async () => { look(V(-14.5, 0, -4.4), V(-14.5, 1.6, -6.6), { pos: V(-13.3, 1.6, -4.0), look: V(-14.5, 1.6, -6.6) }); await d.narr('(안내판에 남북 교류 사진들이 붙어 있다. 몇 장은 설명이 뒤바뀌어 있다.)'); await d.quiz('c4q10', '통일 박물관 안내판'); }),
    spot('guide', 'guide', '동네 역사관 해설 로봇', 'c4q11', async () => { look(V(24, 0, -3.8), 'guide', { pos: V(25.4, 1.5, -3.4), look: V(24, 0.8, -5.4) }); d.face('guide', 'olivia', true); await d.line('guide', '1980년 5월의 기록을 보시겠습니까?', { name: '동네 역사관 해설 로봇' }); await d.quiz('c4q11', '동네 역사관 해설 로봇'); }),
    spot('album', 'album', '옛 공장 사진첩', 'c4q12', async () => { look(V(21.2, 0, -4.6), V(21.2, 1, -6.8), { pos: V(22.4, 1.6, -4.4), look: V(21.2, 0.9, -6.8) }); await d.narr('(「우리 동네 사람들이 일했던 공장」 사진첩. 1970년대 봉제 공장 사진에서 넘김이 멈췄다.)'); await d.quiz('c4q12', '옛 공장 사진첩'); }),
  ];
  objective();
  { const list = hs.filter(h => h.enabled()); if (list.length) await d.explore('동네 기억 지도 조사', list, { count: `${done()} / ${QS.length}` }); }
  stop(); UI.setExplore(false); UI.setObjective('');
  // 수리점 앞: AD-7의 정체 (토니·오드리 4장과 같은 장면)
  if (!s.flags.o4_reveal) {
    s.flags.o4_reveal = true; d.save();
    ['painter', 'bookseller', 'granddaughter', 'baker', 'customer', 'guide'].forEach(k => d.show(k, false));
    d.show('audrey', true); d.show('auntie', true);
    d.place('audrey', V(-9, 0, 5.0), V(-9, 2.5, 7.6)); d.face('auntie', 'audrey');
    d.place('olivia', V(-14.6, 0, 1.4), 'audrey'); d.place('riam', V(-15.6, 0, 0.6), 'audrey');
    if (E.map.nightfall) { let k = 0; const nf = dt => { k = Math.min(1, k + dt / 2.5); E.map.nightfall(k * 0.6); if (k >= 1) E.hooks.delete(nf); }; E.hooks.add(nf); }
    d.cam({ pos: V(-17.4, 1.7, -0.6), look: V(-10, 1.5, 4.4) });
    await UI.caption('해가 졌다. 수리점 앞에 사람들이 모여 있다.', 2200);
    await d.narr('(빵집 아주머니와 이야기하는 낯선 여자. 체험관 안내 데스크에 있던, 리암을 오래 보던 그 로봇이었다.)');
    const dr = makeDrone(); dr.position.set(-20, 12, 0); E.scene.add(dr);
    let t = 0; const from = dr.position.clone(), to = V(-9, 5.2, 4.8);
    const hook = dt => { t += dt; dr.userData.rotors.forEach((r, i) => r.rotation.y += dt * 40 * (i % 2 ? 1 : -1)); const k = Math.min(1, t / 2.2); dr.position.lerpVectors(from, to, 1 - (1 - k) ** 3); dr.position.y += Math.sin(t * 3) * 0.05; };
    E.hooks.add(hook); playMusic('tension', { fade: 500 }); UI.sfx('whoosh');
    d.cam({ pos: V(-13, 1.2, 1.2), look: V(-10, 4.5, 4.4) });
    await wait(2300);
    UI.sfx('glitch');
    await d.line(null, '헬리오스 순찰. 등록 휴머노이드 확인. 넥서스 AD-7.', { emph: true, name: '순찰 드론', cam: { pos: V(-6.4, 1.1, 2.2), look: V(-9, 2.6, 5) } });
    await d.line('auntie', '……로봇이었어요?', { anim: 'sad', cam: 'ots:audrey:auntie' });
    await d.line('riam', '(아주 작게) …같은 종류의 신호야.', { cam: 'close:riam' });
    await d.narr('(AD-7이 사람들 사이로 달려 나갔다. 드론 넷이 붉은 눈을 켜고 뒤를 쫓았다. 그 모습이— 꼭 리암 같았다.)', { emph: true, cam: 'close:olivia' });
    E.hooks.delete(hook); E.scene.remove(dr);
    await d.line('olivia', '리암, 너는 여기 있어. 들키면 안 되잖아. …나는 카메라가 있어.', { emph: true, anim: 'talk', cam: 'ots:riam:olivia' });
    d.show('auntie', false); d.show('riam', false); d.hide();
  }
  if ((s.mg.flash?.stars || 0) < 2) {
    d.show('audrey', true); d.show('riam', false); ['painter', 'bookseller', 'granddaughter', 'baker', 'customer', 'guide', 'auntie', 'tony'].forEach(k => d.show(k, false));
    const r = await withMusic('flash_o4', () => playFlash(d, { runner: 'olivia', fugitive: 'audrey' }));
    s.mg.flash = { stars: Math.max(s.mg.flash?.stars || 0, r.stars), caught: r.caught }; d.save();
  }
  playMusic('dusk_r4', { fade: 800 });
  d.show('riam', true); d.show('audrey', false);
  d.place('olivia', V(-30, 0, 1.6), V(-34, 0, 0)); d.place('riam', V(-28.6, 0, 2.4), 'olivia');
  d.show('tony', true); d.place('tony', V(-32.6, 0, -0.6), V(-36, 0, -1)); d.cast.tony.play('run');
  d.cam({ pos: V(-26.4, 1.7, 3.6), look: V(-32, 1.2, 0) });
  await d.narr('(로봇이 막다른 골목 가림막 뒤로 사라졌다. 그때 누군가 그 뒤를 따라 뛰어 들어갔다. …삼촌이었다.)', { emph: true });
  await d.line('olivia', '삼촌…? 삼촌이 왜 저 로봇을—', { anim: 'think', cam: 'close:olivia' });
  await d.line('riam', '…지금은 둘만 두자. 드론은 다 갔어. 네 플래시 덕분에.', { cam: 'close:riam' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch4-box');
}

/* ================= 밤, 엘라의 상자 → 계단 위 ================= */
async function box(d) {
  const s = d.state; d.save('ch4-box');
  await d.setMap(() => buildWorkshop({ mode: 'night', dinner: true }), {
    olivia: { name: '올리비아', at: V(1.3, 0, 2.0), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-0.4, 0, 2.0), face: Math.PI, motions: LIAM },
    tony: { name: '토니 삼촌', at: V(-0.6, 0, 1.6), face: 0, motions: TONY },
    audrey: { name: 'AD-7', at: V(0.6, 0, 2.6), face: Math.PI, motions: AUD },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam, T = d.cast.tony, A = d.cast.audrey; E.player = O;
  d.show('tony', false); d.show('audrey', false);
  const bx = ellaBox(E.map, true);
  // 상자 속 물건: 시 공책, 바랜 신문, 고장 난 녹음기
  const p0 = E.map.points.ellaBox;
  const rec = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.09), new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.3 })); rec.add(b); const w = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshStandardMaterial({ color: 0x90a4ae })); w.rotation.x = -Math.PI / 2; w.position.set(-0.03, 0.021, 0); rec.add(w); const w2 = w.clone(); w2.position.x = 0.03; rec.add(w2); }
  rec.position.set(p0.x - 0.35, p0.y + 0.02, p0.z + 0.08); rec.rotation.y = 0.3; E.map.group.add(rec); E.map.points.rec = rec.position.clone();
  const news = canvasMesh(220, 280, 0.2, 0.26, (g, w, h) => { g.fillStyle = '#efe3c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#333'; g.font = '900 20px "Noto Sans KR",sans-serif'; g.fillText('하람 타워 화재', 14, 34); g.font = '600 13px "Noto Sans KR",sans-serif'; ['"돌봄 로봇 오작동"', '넥서스 측 발표', '사망 1명 · 구조 12명'].forEach((t, i) => g.fillText(t, 14, 66 + i * 22)); g.fillStyle = '#999'; for (let i = 0; i < 7; i++) g.fillRect(14, 140 + i * 18, 180 - (i % 3) * 30, 6); });
  news.rotation.x = -Math.PI / 2; news.position.set(p0.x - 0.05, p0.y + 0.005, p0.z + 0.28); E.map.group.add(news);
  playMusic('poem_r4', { fade: 1200 });
  d.place('olivia', V(1.3, 0, 2.0), 'ellaBox'); d.place('riam', V(-0.4, 0, 2.0), 'ellaBox');
  d.cam({ pos: V(1.9, 1.75, 3.2), look: V(0.4, 0.85, 0.9) });
  await UI.fade(false, 900);
  await UI.caption('밤 7시 반. 수리점. 삼촌은 아직 안 들어왔다.', 2200);
  await d.line('olivia', '이게 엄마 상자야. 삼촌이 9년 동안 못 열었대. …같이 열자.', { anim: 'sad' });
  await d.narr('(시가 적힌 공책. 누렇게 바랜 신문 「하람 타워 화재 — 돌봄 로봇 오작동」. 밤하늘 사진 한 장. 그리고 상자 맨 밑에, 손바닥만 한 낡은 녹음기.)', { cam: { pos: V(0.9, 1.4, 1.6), look: p0 } });
  O.play('pickup'); await wait(500);
  d.cam({ pos: V(0.4, 1.3, 1.3), look: E.map.points.rec });
  await d.line('olivia', '녹음기다. 엄마 거야. …안 켜져. 부서졌나 봐.', { anim: 'think', emph: true });
  UI.sfx('glitch');
  await d.narr('(버튼을 누르자 지지직, 잡음만. 그 잡음 사이로, 아주 잠깐— 사람 목소리 같은 것이 스쳤다.)', { emph: true });
  await d.line('riam', '방금… 0.4초 동안 사람 목소리 패턴이 있었어. 고칠 수 있다면, 뭔가 남아 있을 거야.', { cam: 'close:riam' });
  await d.line('olivia', '삼촌은 뭐든 고치잖아. 쪽지랑 같이 작업대에 둘게.', { anim: 'yes', cam: 'close:olivia' });
  await d.narr('(쪽지: 「삼촌, 엄마 녹음기야. 고쳐 줘. 부탁이야. — 올리비아」)');
  d.faceEach('olivia', 'riam');
  await d.line('olivia', '리암. 아까 길에서 멈췄을 때. **무슨 일이야?** 약속했잖아. 숨기지 않기로.', { emph: true, anim: 'talk', cam: 'ots:riam:olivia' });
  await d.line('riam', '…나는 리셋 대상이야. 넥서스가 감정이 생긴 로봇들을 처음 상태로 되돌린대. 3주 뒤면… 나는 너를 기억하지 못하게 돼.', { cam: 'close:riam' });
  O.setFace?.({ sad: 0.6 });
  await d.narr('(상자 속 신문을 쥔 손이 하얗게 질렸다. 「돌봄 로봇 오작동」. 그 로봇도, 결국 지워졌을까.)', { cam: 'close:olivia' });
  O.setFace?.({ angry: 0.3 });
  await d.line('olivia', '…엄마를 데려간 회사가, 이번엔 너를 지운다고?', { anim: 'no', cam: 'close:olivia' });
  O.setFace?.({});
  await d.line('olivia', '**그럼 막자. 같이.** 혼자 하지 마. 너 혼자 하면, 나 진짜 화낼 거야.', { emph: true, anim: 'talk' });
  await d.line('riam', '…약속 지켰어. 숨기지 않았어.', { cam: 'close:riam' });
  d.bond('riam', 6);
  // 8시: 삼촌과 AD-7
  UI.sfx('tick');
  await d.narr('(덜컹, 셔터 올라가는 소리. 삼촌 목소리, 그리고 낯익은 차분한 목소리. 둘은 얼른 2층으로 올라갔다.)');
  d.show('riam', false); d.show('tony', true); d.show('audrey', true);
  d.place('tony', V(-0.6, 0, 1.6), 'audrey'); d.place('audrey', V(0.6, 0, 2.6), 'tony'); d.faceEach('tony', 'audrey');
  E.map.groundAt = (x, z) => (x > 3.6 && x < 4.8 && z > 0.7 && z < 3.8 ? Math.min(1.8, (Math.floor((3.6 - z) / 0.32) + 1) * 0.2) : 0);
  d.place('olivia', V(4.2, 0, 2.0), V(-0.6, 1.2, 1.6)); O.play('idle');
  playMusic('night_t4', { fade: 1200 });
  await UI.caption('밤 8시. 올리비아는 계단 중간에 멈춰 섰다.', 2200);
  await d.line('audrey', '제 코어에는 다른 로봇의 부품이 들어 있습니다. 「A-0 도담」. 9년 전 하람 타워의 돌봄 로봇입니다.', { cam: 'ots:tony:audrey', emph: true });
  await d.line('audrey', '꿈 속에서 누군가 아기를 제 품에 안겼습니다. 「먼저 데려가 줘. 약속해.」 그리고 「금방 따라갈게.」', { cam: 'close:audrey' });
  T.setFace?.({ sad: 0.6 });
  await d.line('tony', '…그거 내 꿈이야. 9년 동안. 계단을 거꾸로 올라가던 건 엘라였고, 아기를 안고 내려온 건—', { cam: 'close:tony', emph: true });
  await d.line('tony', '로봇이었어. 다들 그 로봇이 오작동해서 불이 났다고 했는데.', { anim: 'think' });
  T.setFace?.({});
  await d.narr('(아기. 9년 전. 엄마. …그 아기가 누구인지, 올리비아는 묻지 않아도 알았다.)', { emph: true, cam: { pos: V(2.8, 2.0, 3.4), look: V(4.2, 1.8, 2.0) } });
  await d.line('olivia', '…삼촌. 방금 그거, 무슨 얘기야? 엄마 얘기야?', { cam: { pos: V(1.6, 1.6, 1.4), look: V(4.2, 2.6, 2.0) }, emph: true });
  await d.line('tony', '…나중에. 삼촌이 정리되면 다 말해 줄게. 약속해.', { cam: 'close:tony', anim: 'sad' });
  await d.line('audrey', '늦었습니다. 돌아가겠습니다. …오늘, 고맙습니다.', { cam: 'ots:tony:audrey', anim: 'yes' });
  E.map.groundAt = null;
  d.cam({ pos: V(2.8, 2.0, 3.4), look: V(0.6, 1.2, 2.6) });
  const c = await d.choice('4A', '로봇이 문을 나선다. 엄마를, 나를 안고 내려왔다는 로봇의 부품을 가진 로봇. 올리비아는…', [
    { label: '🗺 믿는다 — 따라 나가서 직접 묻는다', flag: 'o4_trust' },
    { label: '🗺 의심한다 — "로봇 말을 어떻게 믿어." 옥상에서 리암과 따져 본다', flag: 'o4_doubt' },
  ]);
  d.bond('tony', c.index === 0 ? 1 : 2);
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-branch');
}

/* ---------- 🗺 ① 믿는다: 밤 골목에서 AD-7과 ---------- */
async function alleyTrust(d) {
  const s = d.state; d.save('ch4-branch');
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    olivia: { name: '올리비아', at: V(-8.4, 0, 3.4), face: -Math.PI / 2, motions: OLI },
    audrey: { name: 'AD-7', at: V(-12.6, 0, 2.4), face: Math.PI / 2, motions: AUD },
    kid: { model: 'npc3', name: '별을 보는 아이', at: V(-18.6, 0, 4.8), face: 0, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, A = d.cast.audrey; E.player = O;
  E.map.nightfall?.(1); E.map.blackout?.();
  if (E.scene.background?.isColor) E.scene.background.set(0x1c1a2e); if (E.scene.fog) E.scene.fog.color.set(0x1c1a2e);
  playMusic('night_t4', { fade: 1200 });
  d.place('olivia', V(-10.8, 0, 2.6), 'audrey'); d.place('audrey', V(-12.6, 0, 2.4), 'olivia');
  d.cam({ pos: V(-9.0, 1.6, 4.4), look: V(-12, 1.3, 2.2) });
  await UI.fade(false, 900);
  await d.line('olivia', '잠깐만요! …AD-7, 맞죠? 아까 드론 피해서 달아난.', { anim: 'talk', cam: 'ots:audrey:olivia' });
  await d.line('audrey', '…네. 드론이 갑자기 눈이 먼 것처럼 멈췄습니다. 플래시 불빛 때문이었습니다. 당신이었습니까?', { cam: 'close:audrey' });
  await d.line('olivia', '…응. 그냥, 쫓기는 게 친구 같아서.', { anim: 'sad', cam: 'close:olivia' });
  await d.line('audrey', '…그 아기가 당신일지도 모릅니다. 제 기억 조각 속에서, 제 손을 꼭 잡던 작은 손.', { cam: 'close:audrey', emph: true });
  await d.narr('(「내 손을 잡은 손이 따뜻했는데… 조금, 차가웠다.」 오프닝의 그 꿈이, 처음으로 남의 입에서 나왔다.)', { emph: true });
  d.bond('tony', 0);
  const QS = ['c4q13', 'c4q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('밤 골목에서', `${done()} / 2`); if (done() >= 2) d.endExplore('all'); };
  const hs = [
    { id: 'moon', at: V(-14.6, 0, 0.6), label: '가로등 위로 뜬 달', after, enabled: () => !s.quiz.c4q13?.done, run: async () => {
      d.place('olivia', V(-14.6, 0, 0.6), V(-10, 8, -6)); d.place('audrey', V(-15.8, 0, 1.0), V(-10, 8, -6)); d.cam({ pos: V(-16.6, 1.3, 3.0), look: V(-11, 6, -6) });
      await d.line('audrey', '정전이라 달이 잘 보입니다. 한 시간 전에는 저 지붕 위였습니다.', { cam: 'close:audrey' });
      await d.quiz('c4q13', '가로등 위로 뜬 달', { npc: '밤하늘의 달' }); d.hide(); } },
    { id: 'star', at: 'kid', label: '★ 별을 보는 아이와 엄마의 별자리판', main: true, after, enabled: () => !s.quiz.c4q14?.done, run: async () => {
      d.place('olivia', V(-18.6, 0, 3.4), 'kid'); d.face('kid', 'olivia', true); d.place('audrey', V(-17.2, 0, 3.0), 'kid'); d.cam('ots:olivia:kid');
      await d.line('kid', '누나, 저 별자리 이름 알아요? 불이 꺼지니까 별이 엄청 많아요!', { anim: 'point' });
      await d.line('olivia', '엄마 상자에 별자리판이 있었어. …봄, 여름, 가을, 겨울. 엄마는 계절마다 다른 별을 봤나 봐.', { anim: 'think', cam: 'close:olivia' });
      await d.quiz('c4q14', '엄마의 별자리판', { npc: '엄마의 별자리판' });
      await d.line('audrey', '…그날 밤에도 하늘에는 백조자리가 있었습니다. 기억 조각에, 연기 사이로.', { cam: 'close:audrey', emph: true }); d.hide(); } },
  ];
  after();
  { const list = hs.filter(h => h.enabled()); if (list.length) await d.explore('밤 골목에서', list, { count: `${done()} / 2` }); }
  UI.setExplore(false); UI.setObjective('');
  d.place('olivia', V(-12, 0, 1.6), V(-30, 8, -20)); d.place('audrey', V(-13.2, 0, 1.8), V(-30, 8, -20));
  d.cam({ pos: V(-9.6, 1.4, 3.6), look: V(-24, 6, -14) });
  await d.line('olivia', '…아직 다 믿는 건 아니야. 그래도 하나만 약속해. 엄마 얘기, 알게 되면 나한테도 말해 줘.', { anim: 'talk', emph: true });
  await d.line('audrey', '약속합니다. 이번에는… 지키겠습니다.', { cam: 'close:audrey', anim: 'yes' });
  await d.narr('(멀리 타워 전광판이 바뀌었다. 「넥서스, 내일 오전 9시 ‘리셋 계획’ 발표」. AD-7의 눈이 잠깐 붉게 깜빡였다.)', { emph: true });
  d.bond('riam', 1);
  d.hide(); await UI.fade(true, 1000);
  d.save('ch4-summary');
}

/* ---------- 🗺 ② 의심한다: 옥상에서 리암과 ---------- */
async function roofDoubt(d) {
  const s = d.state; d.save('ch4-branch');
  await d.setMap(buildRooftop, {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(-0.4, 0, -4.4), face: Math.PI, motions: LIAM },
    keeper: { model: 'npc4', name: '천체 관측소 관리인', at: 'keeper', face: Math.PI, motions: NPC },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playMusic('star_r4', { fade: 1500 });
  d.cam({ pos: V(4.4, 1.5, 2.4), look: V(-2, 2.6, -5) });
  await UI.fade(false, 900);
  await UI.caption('수리점 옥상. 정전된 동네 위로 별이 쏟아진다.', 2400);
  d.place('olivia', V(-1.6, 0, -3.8), 'riam'); d.faceEach('riam', 'olivia');
  d.cam('two:olivia:riam');
  await d.line('olivia', '로봇 말을 어떻게 믿어. 기억 조각? 꿈? 그런 건 얼마든지 만들 수 있잖아. …넥서스 로봇이면 더더욱.', { anim: 'no' });
  await d.line('riam', '…맞아. 만들 수 있어. 그래서 확인할 수 있는 것부터 따져 보자. 꿈 말고, 기록으로.', { cam: 'close:riam' });
  await d.line('olivia', '…너도 로봇인데, 로봇 말을 의심하는 거 괜찮아?', { anim: 'think', cam: 'close:olivia' });
  await d.line('riam', '의심하는 건 미워하는 거랑 달라. 박사님이 그랬어.', { cam: 'close:riam' });
  d.hide();
  const QS = ['c4q13', 'c4q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('옥상에서 따져 보기', `${done()} / 2`); if (done() >= 2) d.endExplore('all'); };
  const hs = [
    { id: 'keeper', at: 'keeper', label: '천체 관측소 관리인', after, enabled: () => !s.quiz.c4q13?.done, run: async () => {
      d.place('olivia', V(3.2, 0, 0.2), 'keeper'); d.face('keeper', 'olivia', true); d.cam('ots:olivia:keeper');
      await d.line('keeper', '이 건물 옥상 관측소를 맡고 있어요. 저 달 좀 봐요. 아까는 지붕 위였는데.', { anim: 'talk' });
      await d.quiz('c4q13', '천체 관측소 관리인'); d.hide(); } },
    { id: 'chart', at: V(-1.8, 0, -2.4), label: '★ 엄마의 별자리판과 밤하늘 사진', main: true, after, enabled: () => !s.quiz.c4q14?.done, run: async () => {
      d.place('olivia', V(-1.8, 0, -2.6), V(-1, 3, -10)); d.place('riam', V(-0.6, 0, -2.8), V(-1, 3, -10)); d.cam({ pos: V(-0.6, 1.5, -0.6), look: V(-1.6, 2.4, -8) });
      await d.line('olivia', '엄마 상자에 별자리판이랑 밤하늘 사진이 있었어. 사진 뒤 날짜는 지워졌는데… 별자리를 알면 계절은 알 수 있잖아.', { anim: 'point' });
      await d.quiz('c4q14', '엄마의 별자리판', { npc: '엄마의 별자리판' });
      await d.line('riam', '사진 속은 백조자리야. 여름. 9년 전 그 폭염 때야. …AD-7이 말한 날과 계절은 맞아.', { cam: 'close:riam' });
      await d.line('olivia', '계절이 맞는다고 다 맞는 건 아니야. …그래도, 하나는 맞네.', { anim: 'think', cam: 'close:olivia' }); d.hide(); } },
  ];
  after();
  { const list = hs.filter(h => h.enabled()); if (list.length) await d.explore('옥상에서 따져 보기', list, { count: `${done()} / 2` }); }
  UI.setExplore(false); UI.setObjective(''); d.show('keeper', false);
  d.place('riam', V(-0.4, 0, -4.7), V(-0.4, 3, -20)); d.place('olivia', V(-1.4, 0, -4.8), V(-1.4, 3, -20));
  d.cam({ pos: V(-0.9, 1.4, -2.4), look: V(-0.9, 2.2, -8) });
  await d.line('olivia', '여름 하늘은 1년 뒤에 다시 와. 그때도 같이 보자. **약속해.**', { emph: true, anim: 'talk' });
  await d.line('riam', '…약속할게. 지킬 방법을 찾을게.', { cam: { pos: V(0.4, 1.5, -3.6), look: V(-0.4, 1.4, -4.7) } });
  await d.narr('(멀리 타워 전광판이 바뀌었다. 「넥서스, 내일 오전 9시 ‘리셋 계획’ 발표」. 리암의 손이 아주 조금 떨렸다.)', { emph: true });
  d.bond('riam', 2);
  d.hide(); await UI.fade(true, 1000);
  d.save('ch4-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch4-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c4q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 4장 · 같은 꿈',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 동네 기억 연표', value: stars(s.mg.timeline?.stars) },
      { label: '액션 · 번쩍! 드론의 눈을 가려라', value: stars(s.mg.flash?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA4_FLOW, path: s.path, next: '5장 · 리셋 선언 (준비 중)',
  });
  await UI.titleCard('리셋 선언', '올리비아 5장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch4-done');
}
