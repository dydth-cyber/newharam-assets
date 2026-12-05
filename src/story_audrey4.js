// 오드리 · 4장 「같은 꿈」
// 흐름: 아침 순환센터(외출) → 해 질 녘 옛 주거구역(문항 12 + 주요 퀘스트 「마음을 여는 면담」)
//       → 순찰 드론에 정체가 드러남(▶4A) → 토니 수리점(▶4B · 기억 섬광 3) → 옥상 밤하늘(문항 2 · 별지도 앱 · ▶4C) → 결산
import { THREE } from './engine.js';
import { buildRecycleCenter, buildOldTown } from './maps.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import * as UI from './ui.js';
import { playInterview } from './mg_interview.js';
import { starApp, SNAME } from './starapp.js';
import { playMusic, withMusic } from './audio.js';
import { playRhythm } from './mg_rhythm.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad'];
const wait = ms => new Promise(r => setTimeout(r, ms));

export const AUDREY_FLOW_4 = [
  { id: '4A', label: '정체가 드러난 순간', options: [{ label: '인정한다' }, { label: '달아난다' }, { label: '침묵' }] },
  { id: '4B', label: '토니에게 기억을', options: [{ label: '모두 말함' }, { label: '도담은 숨김' }, { label: '말하지 않음' }] },
  { id: '4C', label: '올리비아에게', options: [{ label: '말한다' }, { label: '아직은' }] },
];
export const CH4_SCENES = ['ch4-start', 'ch4-town', 'ch4-shop', 'ch4-roof', 'ch4-summary', 'ch4-done'];

const MEMORY_3 = [
  { art: 'noise', t: '', ms: 450 },
  { art: 'face', t: '연기 너머, 한 사람의 얼굴.', ms: 2400 },
  { art: 'door', t: '"…먼저 데려가 줘. 약속해."', ms: 2600 },
  { art: 'stairs', t: '"금방 따라갈게."', ms: 2300 },
  { art: 'noise', t: '', ms: 500 },
];

export async function chapter4(d) {
  const s = d.state;
  s.bonds.olivia ??= 0;
  if (s.flags.met_olivia || s.bonds.olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch3-done' || s.scene === 'ch4-start') await ch4Start(d);
  if (s.scene === 'ch4-town') await ch4Town(d);
  if (s.scene === 'ch4-shop') await ch4Shop(d);
  if (s.scene === 'ch4-roof') await ch4Roof(d);
  if (s.scene === 'ch4-summary') await ch4Summary(d);
}

/* ================= 아침: 외출 ================= */
async function ch4Start(d) {
  const s = d.state;
  s.chapterStart = { ...s.bonds }; d.save('ch4-start');
  const cast = {
    audrey: { at: V(1.6, 0, -4.4), face: Math.PI, motions: [...COMMON, 'typing', 'sad'] },
    bitty: { robot: 'bitty', name: '비티', at: V(0.2, 0, -3.6), face: Math.PI / 2 },
  };
  if (s.flags.vernon_trust) cast.vernon = { at: V(4.2, 0, -1.2), face: Math.PI, motions: ['idle', 'walk', 'talk', 'think', 'yes', 'no'] };
  await d.setMap(() => buildRecycleCenter({ mode: 'day' }), cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  await UI.fade(true, 0); await UI.titleCard('같은 꿈', '4장'); await UI.fade(false, 800);
  await UI.caption('토요일 아침. 넥서스 순환센터.', 2000);
  d.faceEach('audrey', 'bitty'); A.play('idle');
  d.cam({ pos: V(-0.4, 1.5, -2.0), look: V(1.2, 1.0, -4.4) });
  await d.line('bitty', '오드리, 오늘 정기 점검 휴무일이지? 삐릭. 나는 증거물이라 못 나가지만.', { name: '비티' });
  await d.line('audrey', '휴무일 계획: 없음. …정정합니다. 확인하고 싶은 주소가 있습니다.', { cam: 'close:audrey' });
  await d.line('audrey', '9년 전 화재 기록의 주소. 옛 주거구역, 하람 타워 자리.', { cam: 'close:audrey' });
  if (s.flags.told_bitty_dodam) await d.line('bitty', '도담이 기억하는 곳이구나. …그 아이를 찾으러 가는 거지?', { name: '비티', anim: 'yes' });
  else await d.line('bitty', '거기 뭐가 있는데? …말 안 해도 돼. 표정이 없어도 알 것 같아.', { name: '비티' });
  if (s.flags.vernon_trust) {
    await d.walk('vernon', V(2.8, 0, -3.4), { faceAfter: 'audrey' }); d.faceEach('audrey', 'vernon');
    await d.line('vernon', '외출하려면 허가증이 필요하지. 정기 점검 외출, 네 시간. 내가 서명했다.', { cam: 'ots:audrey:vernon', name: '감독관 버논', anim: 'talk' });
    await d.line('vernon', '…헬리오스 순찰 드론은 등록 로봇을 보면 큰 소리로 신원을 확인한다. 사람들 앞에서 놀라지 마라.', { cam: 'close:vernon', name: '감독관 버논', anim: 'think' });
    s.flags.ch4_pass = true;
  } else {
    await d.narr('(외출 허가 신청: 응답 없음. 감독관 버논은 오늘 본사 감사에 불려 갔다.)', { cam: 'xclose:audrey' });
    await d.line('audrey', '허가 없는 외출. 규칙 위반 예상 수준: 중간.', { cam: 'xclose:audrey' });
    if (s.flags.first_violation) await d.line('audrey', '…두 번째 위반입니다. 첫 번째보다 처리 시간이 짧습니다.', { cam: 'xclose:audrey' });
    s.flags.zone_violation = true;
  }
  await d.line('bitty', '다녀와. 그리고 돌아와서 다 얘기해 줘. 삐릭!', { name: '비티', anim: 'wave', cam: { pos: V(-0.4, 1.5, -2.0), look: V(0.6, 0.6, -3.8) } });
  d.hide(); await UI.fade(true, 700);
  d.save('ch4-town');
}

/* ================= 해 질 녘 옛 주거구역 ================= */
async function ch4Town(d) {
  const s = d.state;
  await d.setMap(() => buildOldTown({ mode: 'dusk' }), {
    audrey: { at: 'spawn', face: Math.PI / 2, motions: [...COMMON, 'sad', 'run', 'walkstop'] },
    painter: { model: 'npc2', name: '골목 벽에 시를 쓰는 화가', at: 'painter', face: Math.PI, motions: NPC },
    bookseller: { model: 'npc5', name: '헌책방 주인', at: 'bookseller', face: Math.PI, motions: NPC },
    reporter: { model: 'npc3', name: '동네 신문 기자', at: 'reporter', face: 0, motions: [...NPC, 'point'] },
    kid: { model: 'npc4', name: '면담 숙제를 하는 아이', at: 'kid', face: Math.PI, motions: [...NPC, 'point'] },
    baker: { model: 'npc6', name: '빵집 아주머니', at: 'baker', face: Math.PI, motions: NPC },
    refugee: { model: 'npc1', name: '실향민 2세 아저씨', at: 'refugee', face: 0, motions: [...NPC, 'sit', 'sitdown', 'standup'] },
    customer: { robot: 'bitty', name: '수리 맡기러 온 청소 로봇', tint: 0.55, at: 'customer', face: Math.PI },
    guide: { robot: 'bitty', name: '동네 역사관 해설 로봇', tint: 0.78, at: 'guide', face: 0 },
    tony: { at: V(-36, 0, 2.2), face: Math.PI / 2, motions: ['idle', 'walk', 'run', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'carry', 'point', 'look'] },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  d.show('tony', false);
  await UI.fade(false, 900);
  if (!s.flags.ch4_arrived) {
    d.cam({ pos: V(-30, 2.6, -2.4), look: V(-10, 2.6, 4) });
    await UI.caption('해 질 녘. 옛 주거구역.', 2200);
    await d.narr('(정전 안내문이 바람에 펄럭인다. 가로등이 하나둘 켜지고, 골목 끝 언덕 위로 검게 그을린 빈 터가 보인다.)', { cam: { pos: V(-27, 1.7, 0.4), look: V(-8, 3.2, 9) } });
    d.cam('close:audrey');
    await d.line('audrey', '하람 타워 자리. 기억 섬광 속 계단의 각도와… 일치합니다.', { emph: true, cam: 'xclose:audrey' });
    await d.line('audrey', '그날 구조된 아이를 찾으려면, 그날을 기억하는 주민에게 물어야 합니다.', { cam: 'close:audrey' });
    d.place('kid', V(-24, 0, 3.6), 'audrey'); d.place('audrey', V(-25.6, 0, 2.4), 'kid'); d.look('kid', 'audrey'); d.look('audrey', 'kid');
    await d.line('kid', '9년 전 불난 거요? 그건 빵집 아주머니가 제일 잘 알아요. 그 타워에 사셨거든요.', { cam: 'ots:audrey:kid', anim: 'point' });
    await d.line('kid', '근데 아주머니는 예의 없는 사람한테는 아무 말도 안 해 줘요. 저도 면담 숙제하다 쫓겨났어요.', { anim: 'no' });
    d.place('kid', 'kid', Math.PI);
    s.flags.ch4_arrived = true; d.save('ch4-town');
  }
  const QS = Array.from({ length: 12 }, (_, i) => 'c4q' + (i + 1));
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const meet = (who, side = 1) => { const p = d.pt(who); d.place('audrey', V(p.x, 0, p.z - side * 1.5), who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const objective = () => UI.setObjective('옛 주거구역 주민 만나기', `${done()} / 12${s.flags.ch4_interviewed ? '' : ' · ★ 면담'}`);
  const after = () => { objective(); if (done() >= 12 && s.flags.ch4_interviewed) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const look = (pos, tgt, cam) => { d.place('audrey', pos, tgt); d.cam(cam); };
  const hs = [
    spot('painter', 'painter', '골목 벽에 시를 쓰는 화가', 'c4q1', async () => { meet('painter'); await d.line('painter', '불 꺼진 골목이 쓸쓸해서 벽에 시를 썼어요. 읽어 볼래요?', { cam: 'ots:audrey:painter', anim: 'talk' }); await d.quiz('c4q1', '골목 벽에 시를 쓰는 화가'); await d.line('painter', '맞아요. 한 번 말하면 지나가지만, 두 번 말하면 마음에 남거든요.', { anim: 'yes' }); }),
    spot('bookseller', 'bookseller', '헌책방 주인', 'c4q2', async () => { meet('bookseller'); await d.line('bookseller', '책 정리하다 줄거리 카드를 다 섞어 버렸지 뭐예요. 순서 좀 맞춰 줄래요?', { cam: 'ots:audrey:bookseller', anim: 'think' }); await d.quiz('c4q2', '헌책방 주인'); await d.line('bookseller', '이야기는 늘 이렇게 흘러가요. 우리 동네 이야기는 아직 절정쯤일까요.', { anim: 'talk' }); }),
    spot('reporter', 'reporter', '동네 신문 기자', 'c4q3', async () => { meet('reporter', -1); await d.line('reporter', '내일 신문에 동네 사람들 인터뷰를 실을 건데, 질문지를 같이 봐 줄래요?', { cam: 'ots:audrey:reporter', anim: 'talk' }); await d.quiz('c4q3', '동네 신문 기자'); await d.line('reporter', '좋아요. 질문이 좋아야 대답도 좋아지죠.', { anim: 'yes' }); }),
    spot('kid', 'kid', '면담 숙제를 하는 아이', 'c4q4', async () => { meet('kid'); await d.line('kid', '면담은 겨우 했는데 보고서에 뭘 써야 할지 모르겠어요.', { cam: 'ots:audrey:kid', anim: 'think' }); await d.quiz('c4q4', '면담 숙제를 하는 아이'); await d.line('kid', '아하! 이제 쓸 수 있겠다. 고마워요, 언니!', { anim: 'wave' }); }),
    spot('customer', 'customer', '수리 맡기러 온 청소 로봇', 'c4q5', async () => { d.place('audrey', V(-11.6, 0, 3.8), 'customer'); d.face('customer', 'audrey', true); d.cam({ pos: V(-10, 1.5, 3.2), look: V(-11.6, 0.8, 5.4) }); await d.line('customer', '삐빅. 수리점 주인이 배달 나갔어요. 기다리는 동안 전선을 잘라 두래요. 계산이 어려워요.', { name: '수리 맡기러 온 청소 로봇' }); await d.quiz('c4q5', '수리 맡기러 온 청소 로봇'); await d.line('customer', '잘라 두기 완료! 주인은 무뚝뚝하지만 뭐든 고쳐 줘요. 로봇도요. 삐빅.', { name: '수리 맡기러 온 청소 로봇' }); }),
    spot('baker', 'baker', '빵집 아주머니', 'c4q6', async () => { meet('baker'); await d.line('baker', '밀가루 계산 좀 도와줄래요? 반죽하느라 손이 바빠서요.', { cam: 'ots:audrey:baker', anim: 'talk' }); await d.quiz('c4q6', '빵집 아주머니'); await d.line('baker', '셈이 빠르네. 고마워요.', { anim: 'yes' }); }),
    spot('toyshop', 'toyshop', '블록 장난감 가게 진열장', 'c4q7', async () => { look(V(33, 0, 4.0), V(33, 1, 6.9), { pos: V(31.8, 1.7, 4.4), look: V(33, 1.0, 6.9) }); await d.narr('(진열장 안에 알록달록한 쌓기나무 모형이 있다. 유리에 붙은 쪽지: 「똑같이 만들어 보세요!」)'); await d.quiz('c4q7', '블록 장난감 가게'); }),
    spot('model', 'model', '건축 모형 전시', 'c4q8', async () => { look(V(10, 0, -4.2), V(10, 1, -6.9), { pos: V(11.2, 1.7, -4.4), look: V(10, 1.0, -6.9) }); await d.narr('(「옛 하람 타워 복원 모형」 옆에 층별 설계도가 붙어 있다.)'); await d.quiz('c4q8', '건축 모형 전시'); }),
    spot('refugee', 'refugee', '실향민 2세 아저씨', 'c4q9', async () => { meet('refugee', -1); await d.line('refugee', '우리 아버지 고향은 휴전선 너머예요. 해마다 임진각 철조망 앞에서 고향 쪽을 보며 절을 하셨죠. 저도 늘 따라갔고요.', { cam: 'ots:audrey:refugee', anim: 'sad' }); await d.line('refugee', '그런데 요즘은 그 아픈 자리들이 조금씩 바뀌고 있대요.', { anim: 'think' }); await d.quiz('c4q9', '실향민 2세 아저씨'); await d.line('refugee', '아픈 자리가 만나는 자리가 되는 날이 오겠죠. 아버지가 그날을 보셨으면 좋겠어요.', { anim: 'yes' }); }),
    spot('museum', 'museum', '통일 박물관 안내판', 'c4q10', async () => { look(V(-14.5, 0, -4.4), V(-14.5, 1.6, -6.6), { pos: V(-13.3, 1.6, -4.0), look: V(-14.5, 1.6, -6.6) }); await d.narr('(안내판 아래 사진들이 흩어져 있다. 분야별 칸이 비어 있다.)'); await d.quiz('c4q10', '통일 박물관 안내판'); }),
    spot('guide', 'guide', '동네 역사관 해설 로봇', 'c4q11', async () => { d.place('audrey', V(24, 0, -3.8), 'guide'); d.face('guide', 'audrey', true); d.cam({ pos: V(25.4, 1.5, -3.4), look: V(24, 0.8, -5.4) }); await d.line('guide', '동네 역사관입니다. 1987년 여름, 이 골목에도 시민들이 모였습니다.', { name: '동네 역사관 해설 로봇' }); await d.quiz('c4q11', '동네 역사관 해설 로봇'); await d.line('guide', '시민의 목소리가 제도를 바꾼 날입니다. 다음 전시로 이동하십시오.', { name: '동네 역사관 해설 로봇' }); }),
    spot('album', 'album', '옛 공장 사진첩', 'c4q12', async () => { look(V(21.2, 0, -4.6), V(21.2, 1, -6.8), { pos: V(22.4, 1.6, -4.4), look: V(21.2, 0.9, -6.8) }); await d.narr('(「우리 동네 사람들이 일했던 공장」 사진첩. 사진이 빠져나와 순서가 뒤섞였다.)'); await d.quiz('c4q12', '옛 공장 사진첩'); }),
    { id: 'interview', at: 'baker', label: '★ 빵집 아주머니와 면담', main: true, radius: 1.9, after, enabled: () => !s.flags.ch4_interviewed, run: async () => { await interview(d); d.hide(); } },
  ];
  if (done() < 12 || !s.flags.ch4_interviewed) { objective(); await d.explore('옛 주거구역 주민 만나기', hs.filter(h => h.enabled()), { count: `${done()} / 12` }); }
  UI.setExplore(false); UI.setObjective('');
  await reveal(d);
}

/* ----- 주요 퀘스트: 면담 ----- */
async function interview(d) {
  const s = d.state, A = d.cast.audrey;
  const p = d.pt('baker'); d.place('audrey', V(p.x, 0, p.z - 1.5), 'baker'); d.face('baker', 'audrey', true); d.look('baker', 'audrey');
  await d.narr('(오드리가 빵집 앞에 섰다. 고소한 냄새. 아주머니가 반죽을 하다 고개를 든다.)', { cam: 'ots:audrey:baker' });
  await d.line('audrey', '면담을 시작합니다. 목적, 질문, 예절, 정리. 순서대로.', { cam: 'close:audrey' });
  const r = await withMusic('game', () => playInterview());
  s.mg.interview = { stars: Math.max(r.stars, s.mg.interview?.stars || 0), mistakes: r.mistakes };
  s.flags.ch4_interviewed = true; d.save();
  d.place('audrey', V(p.x, 0, p.z - 1.5), 'baker'); A.play('idle');
  await d.line('baker', '…엘라 딸은 지금 저기 토니네 수리점에서 커요. 열네 살쯤 됐겠네요.', { emph: true, cam: 'ots:audrey:baker', anim: 'talk' });
  A.setFace({ surprised: 0.2 });
  await d.line('audrey', '토니. …순환센터에서 만난, 그 토니.', { cam: 'xclose:audrey' });
  A.setFace({});
  await d.line('baker', '아는 사이예요? 그럼 잘됐네. 그 집 불 꺼지면 안 돼요. 삼촌이랑 조카, 둘이서 버티는 집이거든요.', { anim: 'sad' });
}

/* ----- 정체가 드러남 ▶4A ----- */
function makeDrone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7), new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 0.4, roughness: 0.4 })); g.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff5252 })); eye.position.set(0, -0.1, 0.3); g.add(eye);
  const rotors = [];
  for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), new THREE.MeshBasicMaterial({ color: 0x90a4ae, transparent: true, opacity: 0.5 })); r.position.set(x, 0.12, z); g.add(r); rotors.push(r); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.y = -2.15; g.add(cone);
  const spot = new THREE.SpotLight(0xd6f0ff, 40, 12, 0.45, 0.4, 1.4); spot.position.set(0, -0.1, 0); g.add(spot); g.add(spot.target); spot.target.position.set(0, -5, 0);
  g.userData = { rotors, eye };
  return g;
}

async function reveal(d) {
  const s = d.state, E = d.E, A = d.cast.audrey, T = d.cast.tony;
  if (E.map.nightfall) { let k = 0; const fogC = E.scene.fog?.color.clone(), bgC = E.scene.background?.isColor ? E.scene.background.clone() : null, night = new THREE.Color(0x2a2236);
    const nf = dt => { k = Math.min(1, k + dt / 2.5); E.map.nightfall(k); if (fogC) E.scene.fog.color.copy(fogC).lerp(night, k * 0.8); if (bgC) E.scene.background.copy(bgC).lerp(night, k * 0.8); if (k >= 1) E.hooks.delete(nf); }; E.hooks.add(nf); }
  await UI.caption('해가 졌다. 가로등 불빛이 골목을 채운다.', 2600);
  d.place('audrey', V(-9, 0, 5.0), V(-9, 2.5, 7.6)); A.play('idle');
  // 주민들이 모여 있는 자리
  d.place('baker', V(-12.6, 0, 3.2), 'audrey'); d.place('kid', V(-6.6, 0, 3.6), 'audrey'); d.place('painter', V(-7.2, 0, 1.8), 'audrey');
  d.place('reporter', V(-10.6, 0, 1.4), 'audrey'); d.place('refugee', V(-12, 0, 1.0), 'audrey'); d.place('bookseller', V(-5.4, 0, 2.6), 'audrey');
  d.show('customer', false); d.show('guide', false);
  d.cam({ pos: V(-9, 1.7, 2.2), look: V(-9, 2.6, 7.6) });
  await d.narr('(「토니 수리점」 간판 아래. 셔터는 내려져 있고, 「배달 중 · 금방 옵니다」 쪽지가 붙어 있다.)');
  await d.line('audrey', '…기다립니다.', { cam: 'close:audrey' });
  // 드론
  d.hide(); playMusic('tension', { fade: 500 });
  const dr = makeDrone(); dr.position.set(-20, 12, 0); E.scene.add(dr);
  let t = 0; const from = dr.position.clone(), to = V(-9, 5.2, 4.8);
  const hook = dt => { t += dt; dr.userData.rotors.forEach((r, i) => r.rotation.y += dt * 40 * (i % 2 ? 1 : -1)); const k = Math.min(1, t / 2.2); dr.position.lerpVectors(from, to, 1 - (1 - k) ** 3); dr.position.y += Math.sin(t * 3) * 0.05; };
  E.hooks.add(hook);
  UI.sfx('whoosh');
  d.cam({ pos: V(-13, 1.2, 1.2), look: V(-10, 4.5, 4.4) });
  await wait(2300);
  UI.sfx('glitch');
  await d.line(null, `헬리오스 순찰. 등록 휴머노이드 확인. 넥서스 AD-7. ${s.flags.ch4_pass ? '외출 허가: 유효.' : '허가 구역 이탈. 기록합니다.'}`, { emph: true, name: '순찰 드론', portrait: false, cam: { pos: V(-6.4, 1.1, 2.4), look: V(-9, 2.6, 5.0) } });
  await d.line('kid', '…로봇이었어? 언니가?', { cam: 'ots:audrey:kid', anim: 'look' });
  await d.line('reporter', '넥서스 로봇이 왜 여기서 사람들한테 9년 전 일을 캐묻고 다녀?', { anim: 'point', cam: 'ots:audrey:reporter' });
  await d.line('baker', '……로봇이었어요?', { anim: 'sad', cam: 'ots:audrey:baker' });
  // 토니 등장
  d.show('tony'); d.place('tony', V(-17, 0, 2.4), V(-9, 0, 5)); T.play('carry');
  E.hooks.delete(hook); const leave = dt => { dr.position.y += dt * 2.5; dr.position.x += dt * 3; dr.userData.rotors.forEach(r => r.rotation.y += dt * 40); if (dr.position.y > 30) { E.hooks.delete(leave); E.scene.remove(dr); } };
  E.hooks.add(leave);
  await d.walk('tony', V(-11.4, 0, 4.2), { speed: 2.2, anim: 'walk' }); T.play('idle'); d.faceEach('tony', 'audrey');
  await d.line('tony', '…너.', { cam: 'ots:audrey:tony', face: { surprised: 0.3 } });
  T.setFace({});
  const recall = s.flags.tony_asked ? '"이 일을 좋아하셨습니까" 하고 묻던 로봇.' : s.flags.tony_silent ? '말 한마디 안 하던 그 로봇.' : '내 자리를 가져간 그 로봇.';
  await d.line('tony', `순환센터의 그 신입. ${recall} 여기까진 왜 왔어?`, { cam: 'ots:audrey:tony', anim: 'argue' });
  const c = await d.choice('4A', '모두가 오드리를 보고 있다.', [
    { label: '"네. 저는 넥서스의 휴머노이드 AD-7입니다. 숨기려던 것은 아닙니다."', flag: 'reveal_admit' },
    { label: '(사람들 사이로 달아난다)', flag: 'reveal_ran' },
    { label: '(아무 말도 하지 않는다)', flag: 'reveal_silent' },
  ], { timer: 10, timeoutIndex: 2 });
  if (c.index === 0) {
    await d.line('audrey', '네. 저는 넥서스의 휴머노이드 AD-7입니다. 숨기려던 것은 아닙니다.', { cam: 'close:audrey' });
    await d.line('audrey', '9년 전 하람 타워에서 구조된 아이를 찾고 있었습니다. 질문으로 불편을 드렸다면 사과드립니다.', { cam: 'close:audrey', anim: 'yes' });
    await d.line('baker', '…로봇이어도, 내 앞에선 누구보다 공손했어요. 그건 내가 봤어요.', { cam: 'ots:audrey:baker' });
    await d.line('tony', '……. 따라와. 여기서 구경거리 되지 말고.', { cam: 'ots:audrey:tony', anim: 'think' });
    d.bond('tony', 3);
  } else if (c.index === 1) {
    A.play('run'); d.hide();
    await d.walk('audrey', V(-30, 0, -2.2), { speed: 5, anim: 'run' });
    await UI.caption('골목 끝, 공사 가림막 뒤.', 1800);
    d.place('audrey', V(-34, 0, -1.4), Math.PI / 2); A.play('sad');
    d.place('tony', V(-31.4, 0, -0.4), 'audrey'); T.play('idle'); d.faceEach('tony', 'audrey');
    await d.line('tony', '도망쳐 봤자 여긴 막다른 길이야. 이 동네는 내가 제일 잘 알아.', { cam: 'ots:audrey:tony', anim: 'talk' });
    await d.line('audrey', '…사람들이 겁을 먹었습니다. 내가 있으면 안 되는 곳이라고 판단했습니다.', { cam: 'close:audrey' });
    await d.line('tony', '겁먹은 건 너 같은데. …로봇도 겁을 먹나.', { cam: 'close:tony', anim: 'think' });
    await d.line('tony', '따라와. 비 오기 전에.', { anim: 'point' });
  } else {
    A.setFace({ sad: 0.15 });
    await d.narr('(오드리는 아무 말도 하지 못했다. 처리 장치 안에서 대답 문장이 만들어졌다가, 지워지기를 반복했다.)', { cam: 'xclose:audrey' });
    A.setFace({});
    await d.line('reporter', '대답을 안 하네. 역시 뭔가 숨기는 거야.', { cam: 'ots:audrey:reporter' });
    await d.line('tony', '그만해. 로봇한테도 대답할 시간은 줘야지. …너, 따라와.', { cam: 'ots:audrey:tony', anim: 'argue' });
    d.bond('tony', 2);
  }
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-shop');
}

/* ================= 토니 수리점 ▶4B ================= */
async function ch4Shop(d) {
  const s = d.state;
  const map = await d.setMap(buildWorkshop, {
    audrey: { at: 'audrey', face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    tony: { at: 'tony', face: 0, motions: ['idle', 'walk', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'typing', 'point', 'look', 'sit'] },
    olivia: { name: '올리비아', at: V(4.2, 0, 2.6), face: -Math.PI / 2, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think'] },
  });
  const E = d.E, A = d.cast.audrey, T = d.cast.tony, O = d.cast.olivia; E.player = A;
  O.root.position.y = 1.2; O.root.position.z = 2.0; d.show('olivia', false);
  T.play('typing'); d.cam({ pos: V(1.8, 1.6, 2.6), look: V(-2.4, 1.0, -3.0) });
  await UI.fade(false, 900);
  await UI.caption('토니 수리점. 셔터가 내려가고, 작업등 하나만 켜졌다.', 2200);
  await d.narr('(작업대 위에 뚜껑이 열린 라디오들, 납땜 냄새. 벽에는 공구가 빽빽하다.)');
  const oldRadio = s.flags.radio_saved || s.flags.radio_tony_kept;
  if (oldRadio) {
    d.cam({ pos: V(3.2, 1.5, 0.4), look: V(-2.4, 1.1, -3.2) });
    await d.narr('(작업대 위에 낯익은 라디오가 놓여 있다. 순환센터 폐가전 코너에서 수리 대기로 옮겨 두었던 그 라디오.)');
    await d.line('audrey', '그 라디오. 다시 소리가 납니까?', { cam: 'close:audrey' });
  }
  await d.line('tony', '…들어왔으면 손이라도 보태. 진공관은 갈았는데, 다이얼을 박자 맞춰 돌려야 잡음이 걷혀.', { cam: 'close:tony', anim: 'talk' });
  await d.line('tony', '로봇 손이 그런 건 정확하겠지.', { anim: 'think' });
  d.hide();
  const rr = await withMusic(null, () => playRhythm());
  s.mg.rhythm = { stars: Math.max(s.mg.rhythm?.stars || 0, rr.stars), accuracy: rr.accuracy };
  d.cam({ pos: V(1.8, 1.6, 2.6), look: V(-2.4, 1.0, -3.0) });
  await d.narr('(지직거리는 잡음 사이로 옛 노래가 흘러나왔다.)'); s.flags.radio_played = true;
  playMusic('memory', { fade: 1500 });
  await d.line('tony', rr.stars >= 2 ? '…제법이네. 엘라가 좋아하던 노래야.' : '…그래도 들리긴 하네. 엘라가 좋아하던 노래야.', { cam: 'close:tony', anim: 'sad' });
  d.faceEach('tony', 'audrey'); T.play('idle');
  await d.line('tony', '물어보고 다녔다며. 9년 전 일을. 왜?', { cam: 'ots:audrey:tony', anim: 'argue' });
  await d.line('audrey', '…설명하기 전에, 확인할 것이 있습니다.', { cam: 'close:audrey' });
  // 사진
  d.place('audrey', V(0.5, 0, -2.7), V(1.6, 1.9, -3.85));
  d.cam({ pos: V(2.6, 1.7, -1.7), look: V(1.5, 1.85, -3.85) });
  await d.narr('(벽에 걸린 사진. 웃는 여자와, 그 품에 안긴 아기.)');
  await UI.glitch(400);
  await UI.memoryFlash(MEMORY_3);
  A.setFace({ sad: 0.25 });
  await d.line('audrey', '이 사람의 목소리를… 들은 적이 있습니다.', { emph: true, cam: 'xclose:audrey' });
  A.setFace({});
  d.faceEach('tony', 'audrey');
  await d.line('tony', '내 동생이야. **엘라**. …9년 전에 죽었어.', { emph: true, cam: 'close:tony', anim: 'sad' });
  const c = await d.choice('4B', '토니에게 기억 섬광 이야기를 할까?', [
    { label: '모두 말한다 — 연기, 계단, "이 아이 먼저", 그리고 「도담」', flag: 'told_tony_all' },
    { label: '기억만 말하고, 「도담」이라는 이름은 아직 숨긴다', flag: 'told_tony_part' },
    { label: '말하지 않는다', flag: 'told_tony_none' },
  ]);
  const listens = (s.bonds.tony ?? 30) >= 35 || s.flags.tony_asked || s.flags.reveal_admit;
  if (c.index < 2) {
    await d.line('audrey', '제 기억 데이터 안에, 제 것이 아닌 장면이 있습니다. 연기. 계단. 누군가를 안고 내려가는 손.', { cam: 'close:audrey' });
    await d.line('audrey', '그리고 목소리. "이 아이 먼저." …"먼저 데려가 줘. 약속해."', { cam: 'xclose:audrey' });
    T.setFace({ surprised: 0.45 });
    await d.line('tony', '…그거.', { cam: 'xclose:tony' });
    await d.line('tony', '그거 **내 꿈**이야. 9년 동안, 거의 매일 밤. 연기, 계단, 그리고 엘라 목소리.', { emph: true, cam: 'close:tony', anim: 'no' });
    T.setFace({});
    if (c.index === 0) {
      await d.line('audrey', '제 코어 부품의 일부는 9년 전 회수된 돌봄 로봇 **「도담」**의 것입니다. 이 기억은, 아마 **도담의 기억**입니다.', { emph: true, cam: 'close:audrey' });
      await d.line('tony', '도담…. 엘라가 아기 돌보미 로봇을 그렇게 불렀어. 신문에선 그 로봇이 고장 나서 불이 났다고 했지.', { cam: 'close:tony', anim: 'think' });
    }
  } else {
    await d.line('audrey', '…아직 정리되지 않은 데이터입니다. 말씀드릴 수 없습니다.', { cam: 'close:audrey' });
    await d.line('tony', '그럼 우리 동네엔 왜 왔어. 사람 속을 다 뒤집어 놓고.', { cam: 'close:tony', anim: 'argue' });
  }
  if (listens && c.index < 2) {
    await d.line('tony', '…앉아. 처음부터 다시 말해 봐. 이번엔 천천히.', { cam: 'two:tony:audrey', anim: 'think' });
    s.flags.tony_listened = true; d.bond('tony', c.index === 0 ? 10 : 6);
  } else {
    await d.line('tony', '나가. …지금은 아무 말도 더 듣고 싶지 않아.', { cam: 'close:tony', anim: 'no' });
    s.flags.tony_kicked = true; d.bond('tony', c.index === 2 ? -6 : -2);
  }
  // 계단의 올리비아
  d.show('olivia'); O.play('look');
  d.cam({ pos: V(1.6, 1.6, 1.4), look: V(4.2, 1.9, 2.0) });
  await d.line('olivia', '…삼촌? 누구야?', { name: '올리비아', cam: { pos: V(1.6, 1.6, 1.4), look: V(4.2, 2.6, 2.0) } });
  if (s.flags.met_olivia || s.bonds.olivia) await d.line('olivia', '어… 체험관에서 봤던 그 로봇 언니?', { name: '올리비아', anim: 'think' });
  await d.line('tony', '올라가 있어, 올리비아.', { cam: 'close:tony' });
  await d.narr('(올리비아는 계단 위에서 잠깐 사진 쪽을 보다가, 위층으로 사라졌다.)', { cam: { pos: V(1.6, 1.6, 1.4), look: V(4.2, 2.6, 2.0) } });
  d.show('olivia', false);
  if (s.flags.tony_kicked) {
    await d.narr('(오드리가 셔터 쪽으로 걸어간다. 등 뒤에서 토니가 낮게 말했다.)', { cam: { pos: V(-1, 1.6, -1.6), look: V(0, 1.2, 3.4) } });
    await d.line('tony', '…옥상 계단은 바깥에 있어. 올리비아가 밤마다 거기 올라가. 혹시… 걔가 뭘 물어보면, 거짓말은 하지 마.', { cam: 'close:tony', anim: 'think' });
  } else {
    await d.narr('(한참 뒤, 토니가 작업대 불을 껐다.)', { cam: 'two:tony:audrey' });
    await d.line('tony', '올리비아가 옥상에 있을 거야. 밤마다 별 보러 올라가거든. …걔 엄마가 별을 좋아했어.', { cam: 'close:tony', anim: 'talk' });
  }
  d.hide(); await UI.fade(true, 800);
  d.save('ch4-roof');
}

/* ================= 옥상 ▶4C ================= */
async function ch4Roof(d) {
  const s = d.state;
  await d.setMap(buildRooftop, {
    audrey: { at: 'spawn', face: Math.PI, motions: [...COMMON, 'sad'] },
    keeper: { model: 'npc1', name: '천체 관측소 관리인', at: 'keeper', face: Math.PI, motions: NPC },
    stargazer: { model: 'npc4', name: '별을 보는 아이', at: 'kid', face: 0.4, motions: [...NPC, 'point'] },
    olivia: { name: '올리비아', at: 'olivia', face: Math.PI, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'yes', 'no'] },
  });
  const E = d.E, A = d.cast.audrey, O = d.cast.olivia; E.player = A;
  await UI.fade(false, 900);
  if (!s.flags.ch4_roof_arrived) {
    d.cam({ pos: V(4.4, 1.5, 2.4), look: V(-2, 2.6, -5) });
    await UI.caption('수리점 건물 옥상. 정전된 동네 위로 별이 쏟아진다.', 2400);
    await d.narr('(발아래 옛 주거구역은 깜깜하고, 멀리 타워 지역만 환하다. 그 대신 머리 위로 별이 선명하다. 난간 쪽에 망원경과 사람들이 있다.)', { cam: { pos: V(6, 2.2, 5), look: V(0, 8, -20) } });
    s.flags.ch4_roof_arrived = true; d.save();
  }
  const QS = ['c4q13', 'c4q14'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const after = () => { UI.setObjective('옥상의 사람들', `${done()} / 2`); if (done() >= 2) d.endExplore('all'); };
  const meet = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const season = s.flags.ch4_season || (s.flags.ch4_season = ['spring', 'summer', 'autumn', 'winter'][Math.floor(Math.random() * 4)]);
  const hs = [
    { id: 'keeper', at: 'keeper', label: '천체 관측소 관리인', after, enabled: () => !s.quiz.c4q13?.done, run: async () => { meet('keeper', V(3.2, 0, 0.2)); await d.line('keeper', '이 건물 옥상 관측소를 관리하는 사람이에요. 불이 꺼지니까 별이 더 잘 보이네요.', { cam: 'ots:audrey:keeper', anim: 'talk' }); await d.line('keeper', '해가 지면 왜 밤이 오는지 알아요? 로봇이니까 다 알겠죠?', { anim: 'think' }); await d.quiz('c4q13', '천체 관측소 관리인'); await d.line('keeper', '맞아요. 지금 이 순간에도 우리는 동쪽으로 돌고 있어요.', { anim: 'yes' }); d.hide(); } },
    { id: 'kid', at: 'kid', label: '별을 보는 아이', after, enabled: () => !s.quiz.c4q14?.done, run: async () => {
      meet('stargazer', V(-2.4, 0, -3.0));
      await d.line('stargazer', `이 사진, ${SNAME[season]}에 찍은 건데요. 무슨 별자리인지 모르겠어요. 별지도 앱 있어요?`, { cam: 'ots:audrey:stargazer', anim: 'point' });
      await d.line('audrey', '별지도 앱 실행. 사진의 날짜와 별 모양을 대조합니다.', { cam: 'close:audrey' });
      d.hide(); const r = await starApp(season, { who: '별을 보는 아이' }); s.flags.ch4_star_hints = r.hints;
      await d.line('stargazer', '와, 찾았다! 그런데 왜 계절마다 보이는 별자리가 달라요?', { cam: 'ots:audrey:stargazer', anim: 'think' });
      await d.quiz('c4q14', '별을 보는 아이');
      await d.line('stargazer', '지구가 돌아서 창문이 바뀌는 거구나. 신기하다!', { anim: 'wave' }); d.hide();
    } },
  ];
  if (done() < 2) { UI.setObjective('옥상의 사람들', `${done()} / 2`); await d.explore('옥상의 사람들', hs.filter(h => h.enabled()), { count: `${done()} / 2` }); }
  UI.setExplore(false); UI.setObjective('');
  // 올리비아
  d.show('keeper', false); d.show('stargazer', false);
  d.place('olivia', 'olivia', V(-1.2, 3, -12)); O.play('look');
  d.place('audrey', V(0.4, 0, -3.6), 'olivia'); A.play('idle');
  d.cam({ pos: V(1.8, 1.3, -2.2), look: V(-1.2, 1.4, -5.0) });
  await d.narr('(난간 끝, 올리비아가 낡은 별자리판을 하늘에 대고 있다.)');
  d.faceEach('olivia', 'audrey');
  await d.line('olivia', '엄마 거예요. 별자리판. 엄마는 별을 좋아했대요. 난 기억이 하나도 없지만.', { name: '올리비아', cam: 'ots:audrey:olivia', anim: 'talk' });
  await d.line('olivia', '아까 삼촌한테 무슨 얘기 했어요? 삼촌 얼굴이… 꿈꾸고 깬 날 얼굴이었어요.', { name: '올리비아', anim: 'think' });
  if (s.flags.audrey_first_lie || s.flags.liam_covered) await d.line('olivia', '체험관에서… 리암 지켜 줬잖아요. 그래서 언니는 거짓말 안 할 것 같아요.', { name: '올리비아', cam: 'close:olivia' });
  const c = await d.choice('4C', '기억 속 아기가 올리비아일지도 모른다.', [
    { label: '말한다 — "내 기억 속에, 연기 속에서 구조된 아기가 있습니다. 그 아기가 당신일지도 모릅니다."', flag: 'told_olivia' },
    { label: '아직은 말하지 않는다 — 확실해질 때까지', flag: 'kept_from_olivia' },
  ]);
  if (c.index === 0) {
    await d.line('audrey', '내 기억 속에, 연기 속에서 구조된 아기가 있습니다. 그 아기가… **당신일지도** 모릅니다.', { emph: true, cam: 'close:audrey' });
    O.setFace({ surprised: 0.4 });
    await d.line('olivia', '……무슨 말이에요? 로봇 기억 속에 내가 왜 있어요?', { name: '올리비아', cam: 'xclose:olivia', anim: 'no' });
    O.setFace({ sad: 0.3 });
    await d.line('olivia', '엄마는 사고로 죽었다고만 했어요. 아무도 그 이상은 말 안 해 줬어요. 근데 왜 하필… 언니가.', { name: '올리비아', cam: 'close:olivia', anim: 'sad' });
    await d.line('audrey', '확실하지 않은 것을 말해서 미안합니다. 하지만 숨기는 것이 더 큰 잘못이라고 판단했습니다.', { cam: 'close:audrey' });
    await d.line('olivia', '…생각 좀 할게요. 혼자서.', { name: '올리비아', cam: 'close:olivia' });
    O.setFace({}); d.bond('olivia', 6);
  } else {
    await d.line('audrey', '삼촌과 오래된 기억에 대해 이야기했습니다. 아직 확실하지 않은 기억이라, 지금은 다 말할 수 없습니다.', { cam: 'close:audrey' });
    await d.line('olivia', '…어른들은 다 그렇게 말해요. "나중에." 로봇도 똑같네요.', { name: '올리비아', cam: 'close:olivia', anim: 'sad' });
    await d.line('olivia', '그래도 거짓말은 안 했으니까. 그건 고마워요.', { name: '올리비아', anim: 'yes' });
    d.bond('olivia', 2);
  }
  // 리셋 예고
  d.hide();
  d.cam({ pos: V(2.6, 1.0, -1.4), look: V(-6, 6, -40) });
  await wait(600);
  UI.sfx('glitch'); await UI.glitch(300);
  await UI.caption('먼 타워 지역의 대형 전광판이 일제히 바뀌었다.', 2400);
  await UI.caption('「넥서스 · 내일 오전 9시, 시민 안전을 위한 ‘리셋 계획’ 발표」', 3000, { emph: true });
  A.setFace({ sad: 0.2 });
  await d.line('audrey', '시스템 알림 수신. 모든 AD 시리즈, 내일 08:00 회수 센터 소집 대기.', { emph: true, cam: 'xclose:audrey' });
  await d.line('audrey', '……같은 꿈을 꾸는 사람을 찾았는데. 내일이면 그 꿈이 지워질 수도 있습니다.', { emph: true, cam: 'xclose:audrey' });
  A.setFace({});
  d.hide(); await UI.fade(true, 900);
  d.save('ch4-summary');
}

/* ================= 결산 ================= */
async function ch4Summary(d) {
  const s = d.state; d.save('ch4-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c4q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const st = s.mg.interview?.stars || 0;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '4장 · 같은 꿈',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0) },
    ],
    quests: [
      { label: '주요 퀘스트 · 마음을 여는 면담', value: '★'.repeat(st) + '☆'.repeat(3 - st) },
      { label: '액션 · 라디오 리듬 수리', value: '★'.repeat(s.mg.rhythm?.stars || 0) + '☆'.repeat(3 - (s.mg.rhythm?.stars || 0)) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: AUDREY_FLOW_4, path: s.path, next: '5장 예고 보기',
  });
  await UI.titleCard('리셋 선언', '5장 · 준비 중', 2600);
  s.chapterStart = { ...s.bonds }; d.save('ch4-done');
}
