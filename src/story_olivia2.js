// 올리비아 2장 「꺼지는 불빛」 — 토요일(폭염 경보 7일째). 리암·토니·오드리 2장과 같은 날.
//   아침 8시 혼자 있는 수리점 ▶2A(삼촌의 쪽지와 고지서) → 11시 옛 주거구역 사진 답사(문항 10, 리암이 말 걸고 올리비아가 찍음)
//   → 12시 30분 주요 퀘스트 「한낮의 그림자 기록」 → 14시 순환 정전 → 액션 「녹기 전에!」(얼음 밀기)
//   → 17시 수리점 앞, 삼촌과 리암의 첫 만남 → 19시 정전된 저녁(문항 2) "고철로 녹여 버려야 돼" ▶2B
//   → 21시 옥상(문항 2) "같이 찍자" → 21시 30분 혼자 남은 옥상, 가게 문 앞의 낯선 목소리 ▶2C → 일기 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import { playIcePush } from './mg_icepush.js';
import { playShadow } from './mg_shadow.js';
import * as UI from './ui.js';
import { playMusic, withMusic, playAmbience } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const OLI = ['idle', 'walk', 'run', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look', 'wave', 'sad', 'sit', 'pickup'];
const TONY = ['idle', 'walk', 'talk', 'talk2', 'argue', 'point', 'think', 'no', 'yes', 'sad', 'look', 'sit', 'kneel'];
const LIAM = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'think', 'look', 'wave', 'sit', 'point'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad', 'sit', 'point'];
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

export const OLIVIA2_FLOW = [
  { id: '2A', label: '삼촌의 쪽지와 고지서', options: [{ label: '고지서를 사진으로 남긴다' }, { label: '서랍에 숨긴다' }, { label: '응원 메시지를 보낸다' }] },
  { id: '2B', label: '"고철로 녹여 버려야 돼"', options: [{ label: '리암 편을 든다' }, { label: '삼촌 손을 잡고 말한다' }] },
  { id: '2C', label: '가게 문 앞의 낯선 목소리', options: [{ label: '수첩에 적어 둔다' }, { label: '내일 삼촌에게 묻기로 한다' }, { label: '못 들은 척한다' }] },
];
export const OLIVIA2_SCENES = ['ch2-start', 'ch2-town', 'ch2-dinner', 'ch2-roof', 'ch2-summary', 'ch2-done'];

export async function runOlivia2(d, scene) {
  const i = Math.max(0, OLIVIA2_SCENES.indexOf(scene));
  if (i <= 0) await morning(d);
  if (i <= 1) await town(d);
  if (i <= 2) await dinner(d);
  if (i <= 3) await roof(d);
  if (i <= 4) await summary(d);
}

// 리암이 올리비아 옆을 따라 걷기
function follow(d, who = 'riam', dist = 1.6) {
  const E = d.E, F = d.cast[who];
  const hook = dt => {
    if (!E.player || !F?.root.visible || F.frozen) return;
    const p = E.player.root.position, q = F.root.position; const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
    if (L > dist) { const sp = Math.min(L - dist, dt * (L > 4 ? 4.4 : 2.5)); q.x += dx / L * sp; q.z += dz / L * sp; F.faceTowards(p); F.play(L > 4 ? 'run' : 'walk'); }
    else F.play('idle');
  };
  E.hooks.add(hook); return () => E.hooks.delete(hook);
}

/* ================= 토요일 아침 8시, 혼자 있는 수리점 ▶2A ================= */
function addNote(map) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#fff59d'; g.fillRect(0, 0, 256, 200); g.fillStyle = '#3e2723'; g.font = '700 22px "Noto Sans KR",sans-serif';
  ['일자리 센터 다녀옴.', '점심은 냉장고에.', '정전 오면 냉장고', '문 열지 마.  - 삼촌'].forEach((t, i) => g.fillText(t, 14, 40 + i * 42));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const p = map.points.table; const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.003, 0.125), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  m.position.set(p.x + 0.25, p.y + 0.004, p.z - 0.1); m.rotation.y = -0.2; map.group.add(m); map.points.note = V(p.x + 0.25, p.y, p.z - 0.1);
  // 고지서 (1장과 같은 자리)
  const c2 = document.createElement('canvas'); c2.width = 256; c2.height = 180; const g2 = c2.getContext('2d');
  g2.fillStyle = '#f4efe2'; g2.fillRect(0, 0, 256, 180); g2.fillStyle = '#1f3b57'; g2.fillRect(0, 0, 256, 34); g2.fillStyle = '#fff'; g2.font = '800 20px "Noto Sans KR",sans-serif'; g2.fillText('뉴하람 전력공사', 12, 24);
  g2.fillStyle = '#333'; g2.font = '600 16px "Noto Sans KR",sans-serif'; g2.fillText('전기 요금 고지서', 14, 62); g2.fillText('4개월 미납', 14, 86);
  g2.strokeStyle = '#c62828'; g2.lineWidth = 5; g2.strokeRect(120, 100, 124, 56); g2.fillStyle = '#c62828'; g2.font = '900 22px "Noto Sans KR",sans-serif'; g2.fillText('최종 독촉', 132, 138);
  const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.15), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.9 })); b.position.set(p.x - 0.55, p.y + 0.006, p.z - 0.25); b.rotation.y = 0.15; map.group.add(b);
  map.points.bills = V(p.x - 0.55, p.y, p.z - 0.25);
  return b;
}

async function morning(d) {
  const s = d.state;
  if (!s.chapterStart || !Object.keys(s.chapterStart).length || s.scene !== 'ch2-start') s.chapterStart = { ...s.bonds };
  for (const f of ['o2_bill_photo', 'o2_bill_hide', 'o2_bill_msg', 'o2_side_liam', 'o2_hold_tony', 'o2_note_kang', 'o2_ask_tony', 'o2_ignore_kang', 'o2_met']) delete s.flags[f];
  d.save('ch2-start');
  await UI.fade(true, 0); await UI.titleCard('꺼지는 불빛', '올리비아 2장');
  const map = await d.setMap(() => buildWorkshop({ mode: 'dawn', dinner: true }), {
    olivia: { name: '올리비아', at: V(3.2, 0, 1.7), face: -Math.PI / 2, motions: OLI },
  });
  const E = d.E, O = d.cast.olivia; E.player = O;
  const bill = addNote(map);
  playMusic('morning_o2', { fade: 1500 });
  d.cam({ pos: V(1.6, 1.6, 3.0), look: V(0.4, 1.0, 0.6) });
  await UI.fade(false, 1000);
  await UI.caption('토요일 아침 8시. 폭염 경보 7일째. 수리점.', 2400);
  await d.narr('(삼촌은 벌써 나가고 없다. 선풍기는 미지근한 바람만 돌린다.)');
  d.place('olivia', V(0.2, 0, 0.6), 'note');
  d.cam({ pos: V(1.2, 1.75, 1.9), look: E.map.points.note });
  await d.narr('(식탁 위 노란 쪽지. 「일자리 센터 다녀옴. 점심은 냉장고에. 정전 오면 냉장고 문 열지 마. - 삼촌」)');
  await d.line('olivia', '…일자리 센터. 어제가 마지막 출근이었으니까.', { cam: 'close:olivia', anim: 'sad' });
  d.cam({ pos: V(-1.3, 1.75, 1.7), look: E.map.points.bills });
  await d.narr('(쪽지 밑에 깔린 고지서 한 장. 「최종 독촉」. 지난번보다 한 달이 늘었다.)', { emph: true });
  const c = await d.choice('2A', '올리비아는 고지서를…', [
    { label: '사진으로 남긴다 — 기록해 두면 언젠가 쓸모가 있을 거야', flag: 'o2_bill_photo' },
    { label: '서랍에 숨긴다 — 삼촌이 오늘은 이걸 안 봤으면', flag: 'o2_bill_hide' },
    { label: '삼촌에게 응원 메시지를 보낸다 — "삼촌 파이팅. 점심 꼭 먹어."', flag: 'o2_bill_msg' },
  ]);
  if (c.index === 0) {
    UI.sfx('tick'); await d.narr('(찰칵. 오늘의 첫 사진. 「최종 독촉」. …지도에 넣을 수는 없는 사진이다.)');
    await d.line('olivia', '우리 동네만 불이 꺼지는데, 요금은 꼬박꼬박 오네. 이것도 기록이야.', { cam: 'close:olivia', anim: 'think' });
  } else if (c.index === 1) {
    O.play('pickup'); await wait(400); bill.visible = false;
    await d.line('olivia', '(오늘은 일자리 구하러 간 날이잖아. 이것까지 보면 삼촌 너무 지칠 거야.)', { cam: 'close:olivia', anim: 'sad' });
    d.bond('tony', 2);
  } else {
    await d.narr('(띵. 몇 분 뒤 답장이 왔다. 「번호표 137번. 아직 멀었다. 너도 물 많이 마셔.」)');
    await d.line('olivia', '137번… 삼촌 앞에 136명이나 있다는 거야?', { cam: 'close:olivia', anim: 'think' });
    d.bond('tony', 4);
  }
  await d.line('olivia', '11시에 리암 만나기로 했지. 카메라, 수첩, 물병. …리암은 진짜 올까?', { cam: 'close:olivia', anim: 'talk' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch2-town');
}

/* ================= 11시 사진 답사 → 12시 30분 그림자 → 14시 정전 → 얼음 → 17시 수리점 ================= */
function townCast() {
  return {
    olivia: { name: '올리비아', at: V(-27.2, 0, 3.0), face: Math.PI / 2, motions: OLI },
    riam: { name: '리암', at: V(-25.6, 0, 1.6), face: -Math.PI / 2, motions: LIAM },
    tony: { name: '토니 삼촌', at: 'tony', face: 0, motions: TONY },
    dogyeom: { model: 'npc2', name: '도겸', at: 'student', face: Math.PI, motions: NPC },
    manager: { model: 'npc6', name: '관리인 아저씨', at: 'manager', face: 0, motions: NPC },
    fanner: { model: 'npc5', name: '부채질하는 이웃', at: 'fanner', face: 0, motions: NPC },
    immigrant: { model: 'npc4', name: '이주민 아주머니', at: 'immigrant', face: Math.PI, motions: NPC },
    volunteer: { model: 'npc1', name: '쉼터 자원봉사자', at: 'volunteer', face: Math.PI / 2, motions: NPC },
    caster: { robot: 'bitty', name: '기상 캐스터 로봇', tint: 0.58, at: 'caster', face: 0 },
    courier: { robot: 'bitty', name: '배달 로봇', tint: 0.08, at: 'courier', face: -Math.PI / 2 },
    repair: { robot: 'bitty', name: '정전 복구 로봇', tint: 0.12, at: 'repair', face: 0 },
  };
}
// 그림자 재기용 막대 (화분에 꽂은 막대 + 빨간 실)
function addStick(map, at) {
  const g = new THREE.Group(); g.position.copy(at);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0xa1887f, roughness: 0.8 })); pot.position.y = 0.15; g.add(pot);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x6d4c41 })); st.position.y = 0.8; g.add(st);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.55), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.45, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.31, 0.4); g.add(sh);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xe53935 })); str.position.set(0, 0.7, 0.33); str.rotation.x = -0.62; g.add(str);
  map.group.add(g); map.points.stick = at.clone(); map.points.stickLook = V(at.x, 0.7, at.z);
}

async function town(d) {
  const s = d.state; d.save('ch2-town');
  const map = await d.setMap(buildOldTown, townCast());
  addStick(map, V(4.6, 0, 5.6));
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playAmbience('cicada');
  d.cast.fanner.play('sit');
  d.show('tony', false);
  if (s.flags.o2_blackout) { E.map.blackout?.(); playMusic('tension'); } else playMusic('walk_o2', { fade: 1200 });
  // 첫 만남 (한 번만)
  if (!s.flags.o2_met) {
    d.place('olivia', V(-27.2, 0, 3.0), 'riam'); d.place('riam', V(-25.6, 0, 1.6), 'olivia');
    d.cam({ pos: V(-21.6, 2.0, -1.2), look: V(-27, 1.3, 2.6) });
    await UI.fade(false, 900);
    await UI.caption('오전 11시. 옛 주거구역. 낮 최고 38도.', 2400);
    await d.line('olivia', '…진짜 왔네. 안 올 줄 알았어.', { anim: 'look', cam: 'ots:riam:olivia' });
    await d.line('riam', '약속했으니까.', { cam: 'ots:olivia:riam' });
    await d.narr('(리암은 손등으로 이마를 쓱 닦았다. 그런데 손등이 하나도 젖지 않았다.)', { emph: true });
    await d.line('olivia', '(…땀이 안 나나? 이 날씨에?)', { cam: 'close:olivia', anim: 'think' });
    await d.line('olivia', '오늘은 동네 사람들 사진이랑 이야기를 모을 거야. 지도에 붙이게. 누가 어디서 얼마나 더운지, 불은 언제 꺼지는지.', { anim: 'talk' });
    await d.line('olivia', '너는 사람들한테 말 걸어. 나는 찍을게. …나 원래 낯선 사람한테 말 잘 못 걸거든.', { anim: 'look' });
    await d.line('riam', '나는 낯선 사람한테 말을 잘 걸어. 어제까지 모든 사람이 낯선 사람이었거든.', { cam: 'close:riam' });
    await d.line('olivia', '…그게 무슨 말이야. 됐어, 가자.', { anim: 'no', cam: 'close:olivia' });
    UI.sfx('whoosh');
    await d.narr('(부릉— 낡은 스쿠터 한 대가 큰길을 지나갔다. 짐칸에 부품 상자를 가득 싣고.)');
    await d.line('olivia', '어, 삼촌 스쿠터다. 일자리 센터 간다더니… 출장 수리 뛰나 보네. 이 더위에.', { anim: 'point', cam: 'close:olivia' });
    s.flags.o2_met = true; d.save();
  } else await UI.fade(false, 600);
  d.hide();
  const QS = ['c2q1', 'c2q2', 'c2q3', 'c2q4', 'c2q7', 'c2q8', 'c2q10', 'c2q11', 'c2q12', 'c2q13'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const mainDone = () => (s.mg.shadow?.stars || 0) >= 2;
  const iceDone = () => (s.mg.icepush?.stars || 0) >= 2;
  const objective = () => UI.setObjective(s.flags.o2_blackout ? '정전된 동네 기록하기' : '리암과 동네 사진 답사', `${done()} / ${QS.length}${!mainDone() ? ' · ★ 한낮의 그림자' : ''}${s.flags.o2_blackout ? ' · 정전 중' : ''}`);
  const stop = follow(d, 'riam');
  const meet = (who, pos, cam) => { d.place('olivia', pos, who); d.face(who, 'olivia', true); d.look('olivia', who); d.look(who, 'olivia'); const p = d.cast.olivia.root.position; d.place('riam', V(p.x + 1.1, 0, p.z + 0.7), who); d.cam(cam || `ots:olivia:${who}`); };
  const shutter = async (t) => { UI.sfx('tick'); await d.narr(t || '(찰칵. 한 장 더.)'); };
  let busy = false;
  const iceGame = async () => {
    UI.setExplore(false);
    d.place('olivia', V(16.8, 0, 3.4), V(16.8, 0, -4)); d.place('riam', V(15.6, 0, 3.6), V(16.8, 0, -4)); d.place('volunteer', V(18.4, 0, -5.4), 'olivia'); d.face('olivia', 'volunteer');
    d.cam({ pos: V(15.0, 2.4, 6.6), look: V(17.4, 0.8, -2.0) });
    await d.line('volunteer', '얘들아! 쉼터 냉장고가 꺼졌어. 저기 얼음 수레도 냉동고가 멈췄고. 얼음이 다 녹기 전에 **그늘에 내놓은 아이스박스로 옮겨야 해!**', { anim: 'point', emph: true });
    await d.line('volunteer', '할머니들 드실 얼음물이야. 하나라도 더!', { anim: 'talk' });
    await d.line('riam', '얼음덩이가 커. 들 수는 없지만, 밀 수는 있어. …너가 방향을 정해. 나는 길을 볼게.', { cam: 'close:riam' });
    d.hide();
    const r = await withMusic('ice_o2', () => playIcePush(d, { runner: 'olivia', helper: 'riam' }));
    s.mg.icepush = { stars: Math.max(s.mg.icepush?.stars || 0, r.stars), delivered: r.delivered }; d.save();
    playMusic('tension', { fade: 600 });
    d.place('olivia', V(17.2, 0, -3.0), 'volunteer'); d.place('riam', V(16.0, 0, -2.8), 'volunteer'); d.place('volunteer', V(18.4, 0, -5.4), 'olivia');
    d.cam('two:olivia:volunteer');
    await d.line('volunteer', r.delivered >= 4 ? '네 덩이 다! 오늘 쉼터는 얼음물 걱정 없겠다. 고마워!' : '이만큼이면 저녁까지는 버티겠다. 고마워, 둘 다!', { anim: 'yes' });
    await d.line('volunteer', '…근데 너, 얼음을 그렇게 오래 밀었는데 손이 하나도 안 빨갛네?', { anim: 'look', cam: 'close:volunteer' });
    await d.line('riam', '(이마를 닦는 시늉을 한다) …차가웠어요. 아주 많이.', { cam: 'close:riam' });
    await d.line('olivia', '(…또 이마. 아까부터 닦는데, 닦을 게 없잖아.)', { cam: 'close:olivia', anim: 'think' });
    d.bond('riam', 3);
  };
  const after = async () => {
    objective();
    if (!s.flags.o2_blackout && done() >= 5 && mainDone() && !busy) {
      busy = true; s.flags.o2_blackout = true; d.save(); UI.setExplore(false);
      await UI.fade(true, 250); E.map.blackout?.(); playMusic('tension', { fade: 300 }); await UI.fade(false, 250);
      await UI.caption('14시 00분. 옛 주거구역의 불이 한꺼번에 꺼졌다.', 2400, { emph: true });
      const p = O.root.position; d.place('riam', V(p.x + 1.0, 0, p.z + 0.6), 'olivia'); d.faceEach('riam', 'olivia'); d.cam('two:olivia:riam');
      await d.line('olivia', '…또야. 이번 주만 세 번째.', { anim: 'sad' });
      await d.line('olivia', '저기 봐. 타워 쪽 전광판은 그대로 켜져 있어. **꺼지는 건 늘 우리 동네야.**', { emph: true, anim: 'point', cam: 'close:olivia' });
      await d.narr('(리암이 고개를 살짝 돌리고 작게 중얼거렸다. 누구랑 이야기하는 것처럼.)');
      await d.line('riam', '(작게) …전력 배분은 누가 정합니까?', { cam: 'close:riam' });
      await d.line('olivia', '응? 누구한테 묻는 거야?', { cam: 'close:olivia', anim: 'look' });
      await d.line('riam', '…혼잣말. 헬리오스라는 도시 관리 AI가 정한대. 기준은 "효율".', { cam: 'close:riam' });
      await d.line('olivia', '효율? 누구한테 효율인데. …찍어 둘 거야. 꺼진 간판, 멈춘 선풍기, 다. 지도에 넣을 거야.', { anim: 'talk', cam: 'close:olivia' });
      if (!iceDone()) await iceGame();
      d.hide(); objective(); UI.setExplore(true); E.follow(); busy = false;
    }
    if (done() >= QS.length && mainDone() && s.flags.o2_blackout) d.endExplore('all');
  };
  const spot = (id, at, label, qs, run) => ({ id, at, label, after, enabled: () => qs.some(q => !s.quiz[q]?.done), run: async () => { await run(); d.hide(); } });
  const hs = [
    { id: 'shadow', at: V(4.6, 0, 4.6), label: '★ 한낮의 그림자 재기 (화분의 막대)', main: true, after, enabled: () => !mainDone(), run: async () => {
      d.place('olivia', V(3.8, 0, 4.4), 'stickLook'); d.place('riam', V(5.4, 0, 4.4), 'stickLook');
      d.cam({ pos: V(4.6, 1.9, 2.2), look: V(4.6, 0.6, 5.4) });
      if (!s.flags.o2_noon) {
        await UI.caption('12시 30분. 그늘이 발밑으로 쪼그라들었다.', 2200);
        await d.line('olivia', '이상하다. 아까는 그늘이 길었는데, 지금은 거의 없어. 그늘 지도를 만들려면 언제 그늘이 제일 작은지 알아야 해.', { anim: 'think', cam: 'close:olivia' });
        await d.line('riam', '재 보자. 막대랑 실만 있으면 해가 얼마나 높은지 알 수 있어.', { cam: 'close:riam' });
        await d.line('olivia', '…너 그런 건 또 어떻게 알아. 좋아. 9시 반부터 한 시간마다 찍어 둔 그림자 사진도 있어.', { anim: 'yes', cam: 'close:olivia' });
        s.flags.o2_noon = true; d.save();
      }
      d.hide();
      const r = await withMusic('shadow_o2', () => playShadow());
      s.mg.shadow = { stars: Math.max(s.mg.shadow?.stars || 0, r.stars), mistakes: r.mistakes }; d.save();
      if (s.flags.o2_blackout) playMusic('tension'); else playMusic('walk_o2');
      d.cam({ pos: V(4.6, 1.9, 2.2), look: V(4.6, 0.9, 4.6) });
      if ((r.stars || 0) >= 2) {
        await d.line('olivia', '그늘이 제일 작을 때가 제일 더운 게 아니라, 그보다 두 시간쯤 뒤가 제일 덥대. …그럼 두 시쯤이 제일 위험하겠네.', { anim: 'talk', cam: 'close:olivia' });
        await d.line('riam', '두 시. …정전 안내문에 적혀 있던 시각이야.', { cam: 'close:riam' });
        await d.line('olivia', '…가장 더운 시간에 전기를 끊는다고? 그건 진짜 지도에 넣어야겠다.', { anim: 'no', emph: true, cam: 'close:olivia' });
        d.bond('riam', 2);
      } else await d.line('olivia', '음… 아직 헷갈려. 다시 해 보자.', { anim: 'think', cam: 'close:olivia' });
    } },
    spot('dogyeom', 'student', '학교 신문부 도겸', ['c2q1'], async () => {
      meet('dogyeom', V(12.8, 0, 5.2));
      await d.line('dogyeom', '어? 올리비아! 리암이랑 같이 왔어? …둘이 짝꿍이지, 참.', { anim: 'wave' });
      await d.line('riam', '도겸아, 뭐 하고 있어?', { cam: 'close:riam' });
      await d.line('dogyeom', '나 신문부잖아. 「폭염 속 우리 동네」 기사 마감인데, 끝맺음 문장이 이상하대. 올리비아, 너 글 잘 쓰잖아. 좀 봐 줘!', { anim: 'talk' });
      await d.quiz('c2q1', '도겸 (학교 신문부)', { npc: '도겸 (학교 신문부)' });
      await d.line('dogyeom', '오, 고마워! 기사에 너희 지도 과제도 소개해 줄게.', { anim: 'yes' });
      await shutter('(찰칵. 신문 게시판 앞에서 브이를 그리는 도겸.)');
    }),
    spot('manager', 'manager', '정전 안내문 붙이는 관리인 아저씨', ['c2q2'], async () => {
      meet('manager', V(-20, 0, -4.8));
      await d.line('riam', '안녕하세요. 무엇을 붙이고 계세요?', { cam: 'close:riam' });
      await d.line('manager', '정전 안내문 하나, 쉼터 안내문 하나. 급하게 쓰느라 엉망이야. 학생, 이것 좀 고쳐 줄래?', { anim: 'think' });
      await d.quiz('c2q2', '관리인 아저씨');
      await d.line('manager', '고맙다. …「14시~22시 순환 정전」. 순환이라는데, 왜 맨날 우리 차례인지 몰라.', { anim: 'no', cam: 'close:manager' });
      await shutter('(찰칵. 안내문의 "순환 정전" 글자를 가까이.)');
    }),
    spot('fanner', 'fanner', '부채질하는 이웃', ['c2q3'], async () => {
      meet('fanner', V(2.6, 0, -4.6));
      await d.line('fanner', '올리비아 왔구나. 친구야? 아유, 더운데 고생이다.', { anim: 'talk' });
      await d.line('riam', '안녕하세요. 많이 더우시죠?', { cam: 'close:riam' });
      await d.line('fanner', '덥지. 그래도 아까 쉼터 탁자 옮길 때 옆집 사람들이 다 나와서 거들어 줬어.', { anim: 'yes' });
      await d.quiz('c2q3', '부채질하는 이웃');
      await d.line('fanner', '그렇지! 이런 날일수록 서로 챙겨야 해.', { anim: 'yes' });
      await shutter('(찰칵. 부채 끝에 매달린 작은 방울이 흔들렸다.)');
    }),
    spot('notebook', V(31.4, 0, -5.4), '그늘 벤치 (내 답사 수첩)', ['c2q4'], async () => {
      d.place('olivia', V(31.9, 0, -5.4), V(31.4, 0.5, -6.4));
      d.place('riam', V(30.6, 0, -5.2), 'olivia');
      d.cam({ pos: V(28.8, 1.6, -3.6), look: V(31.4, 0.8, -6.2) });
      await d.line('olivia', '잠깐 쉬자. 오늘 다닌 걸 기록문으로 적어 두려는데, 문장이 뒤죽박죽이야.', { anim: 'think' });
      await d.quiz('c2q4', '올리비아의 답사 수첩', { npc: '올리비아의 답사 수첩' });
      await d.line('riam', '정리하니까 보기 좋다. 너 이런 거 잘하네.', { cam: 'close:riam' });
      await d.line('olivia', '…그건 내가 너한테 하려던 말인데.', { anim: 'look', cam: 'close:olivia' });
    }),
    spot('immigrant', 'immigrant', '폭염을 피해 온 이주민 아주머니', ['c2q7'], async () => {
      meet('immigrant', V(-14, 0, 4.4));
      await d.line('riam', '사진 한 장 찍어도 될까요? 동네 지도를 만들고 있어요.', { cam: 'close:riam' });
      await d.line('immigrant', '찍어도 돼요. 대신 우리 고향 얘기도 지도에 써 줄래요? 고향 집은 지붕이 이렇게— 뾰족하고 아주 가팔랐어요.', { anim: 'talk' });
      await d.quiz('c2q7', '이주민 아주머니');
      await d.line('immigrant', '고향은 너무 더워져서 떠나왔는데… 여기 여름도 만만치 않네요.', { anim: 'sad', cam: 'close:immigrant' });
      await shutter();
    }),
    spot('poster', 'poster', '세계 기후 여행 포스터', ['c2q8'], async () => {
      d.place('olivia', V(8, 0, 5.8), V(8, 2, 8)); d.cam({ pos: V(8, 1.7, 3.6), look: V(8, 2.2, 7.6) });
      { const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z - 0.6), 'olivia'); }
      await d.line('olivia', '이 포스터, 엄마가 어릴 때부터 붙어 있었대. 색이 다 바랬어. 엄마는 여기 나온 데 다 가 보고 싶어 했대.', { anim: 'look' });
      await d.quiz('c2q8', '세계 기후 여행 포스터');
      await d.line('riam', '…언젠가 가 보면 되잖아. 사진 찍으러.', { cam: 'close:riam' });
      await shutter('(찰칵. 빛바랜 포스터. 엄마가 보던 것과 같은 포스터.)');
    }),
    spot('volunteer', 'volunteer', '무더위 쉼터 자원봉사자', ['c2q10'], async () => {
      meet('volunteer', V(27.8, 0, -4.8));
      await d.line('volunteer', '물 한 잔씩 마시고 가요. 둘 다 얼굴이— 어머, 넌 하나도 안 빨갛네?', { anim: 'talk' });
      await d.line('riam', '(이마를 닦는 시늉을 한다) …더워요. 아주 많이.', { cam: 'close:riam' });
      await d.line('olivia', '(…또 이마.)', { cam: 'close:olivia', anim: 'think' });
      await d.line('volunteer', '게시판에 메모 좀 붙여 줄래? 동네 어르신들이 경제 얘기를 하도 하셔서.', { anim: 'point' });
      await d.quiz('c2q10', '쉼터 자원봉사자');
      await d.line('volunteer', '고마워. 잘살게 됐다는데, 왜 우리 동네는 이렇게 덥고 깜깜한지 몰라.', { anim: 'sad' });
    }),
    spot('caster', 'caster', '기상 캐스터 로봇', ['c2q11'], async () => {
      d.place('olivia', V(20, 0, -4.2), 'caster'); d.face('caster', 'olivia', true); d.cam({ pos: V(18.6, 1.4, -3.2), look: V(20, 0.9, -5.8) });
      { const p = O.root.position; d.place('riam', V(p.x - 1.1, 0, p.z + 0.6), 'caster'); }
      await d.line('caster', '삐빅. 오늘의 날씨! 낮 최고 38도, 폭염 경보 7일째입니다! 태양은 12시 31분에 남중합니다!', { name: '기상 캐스터 로봇' });
      await d.line('olivia', '로봇이 날씨 알려 주는 건 편한데… 저 로봇은 안 덥겠지.', { anim: 'look' });
      await d.quiz('c2q11', '기상 캐스터 로봇');
    }),
    spot('courier', 'courier', '나무 그늘의 배달 로봇', ['c2q12'], async () => {
      d.place('olivia', V(32, 0, -3.8), 'courier'); d.face('courier', 'olivia', true); d.cam({ pos: V(30.6, 1.5, -2.6), look: V(33.6, 0.8, -4.6) });
      { const p = O.root.position; d.place('riam', V(p.x - 1.1, 0, p.z + 0.6), 'courier'); }
      await d.line('courier', '삐빅… 배터리 과열 방지를 위해 그늘을 찾는 중. 그늘 밖 바닥이 너무 뜨겁습니다.', { name: '배달 로봇' });
      await d.quiz('c2q12', '배달 로봇');
      await d.line('riam', '(작게) …저 로봇도 쉬고 싶었을까.', { cam: 'close:riam' });
      await d.line('olivia', '응? 로봇이 쉬고 싶은 게 어딨어. …근데 저렇게 그늘에 숨어 있으니까 좀 그렇게 보이긴 한다.', { anim: 'look', cam: 'close:olivia' });
    }),
    spot('repair', 'repair', '정전 복구 로봇', ['c2q13'], async () => {
      d.place('olivia', V(-26, 0, -4.6), 'repair'); d.face('repair', 'olivia', true); d.cam({ pos: V(-24.4, 1.5, -3.4), look: V(-26, 0.9, -6) });
      { const p = O.root.position; d.place('riam', V(p.x + 1.1, 0, p.z + 0.6), 'repair'); }
      await d.line('repair', '변압기와 가로등 회로 점검 중. 확인 항목을 읽어 주십시오.', { name: '정전 복구 로봇' });
      await d.quiz('c2q13', '정전 복구 로봇');
      await shutter('(찰칵. 「⚡ 변압기」 앞에 선 작은 복구 로봇.)');
    }),
  ];
  objective();
  { const list = hs.filter(h => h.enabled()); if (list.length) await d.explore('리암과 동네 사진 답사', list, { count: `${done()} / ${QS.length}` }); }
  stop(); UI.setExplore(false); UI.setObjective('');
  if (!s.flags.o2_blackout) { s.flags.o2_blackout = true; E.map.blackout?.(); }
  if (!iceDone()) await iceGame();
  // 17시 수리점 앞 — 리암·토니 2장 「토니와 만남」과 같은 장면 (올리비아 쪽에서)
  playMusic('walk_o2', { fade: 900 });
  d.show('tony', true); d.cast.tony.play('kneel');
  d.place('riam', V(-8.4, 0, 3.6), 'tony'); d.place('olivia', V(-9.8, 0, 3.8), 'tony');
  d.cam({ pos: V(-6.6, 1.6, 1.8), look: V(-9.2, 1.0, 5.6) });
  await UI.caption('오후 5시. 수리점 앞.', 1800);
  await d.narr('(골목 끝까지 달리기 시합도 했다. 리암은 숨 한 번 안 찼다. 나는 죽는 줄 알았는데.)');
  await d.line('olivia', '카메라 배터리 다 됐다… 정전이라 충전도 못 하고. 우리 삼촌 수리점에 보조 배터리 있어.', { anim: 'think', cam: 'close:olivia' });
  await d.line('olivia', '삼촌! 나 왔어. 얘는 리암. 전학생이야, 지도 과제 짝꿍.', { anim: 'wave' });
  d.cast.tony.play('idle'); d.faceEach('tony', 'riam');
  await d.line('tony', '…올리비아가 친구를 데려왔어? 처음이네.', { anim: 'look', cam: 'ots:riam:tony' });
  await d.line('tony', '근데 너, 신발이 왜 이렇게 깨끗해? 타워 동네 애냐?', { anim: 'think', cam: 'close:tony' });
  await d.line('riam', '…그건 비밀이에요. 대신 아저씨 수리점은 언제부터 하셨어요?', { cam: 'close:riam' });
  await d.line('tony', '허, 말 돌리는 거 봐라. …3년 됐다. 센터 일 끝나고 밤에만 하던 거지만.', { anim: 'talk', cam: 'close:tony' });
  await d.line('olivia', '(신발. …그러고 보니 오늘 그렇게 걸었는데 먼지 하나 없네.)', { cam: 'close:olivia', anim: 'look' });
  await d.line('tony', '됐다. 들어와. 정전이라 찬 건 없지만, 밥은 먹고 가.', { anim: 'talk', cam: 'close:tony' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch2-dinner');
}

/* ================= 19시 정전된 수리점의 저녁 ▶2B ================= */
async function dinner(d) {
  const s = d.state; d.save('ch2-dinner');
  await d.setMap(() => buildWorkshop({ mode: 'blackout', dinner: true }), {
    olivia: { name: '올리비아', at: V(3.6, 0, 2.6), face: Math.PI, motions: OLI },
    riam: { name: '리암', at: V(0.6, 0, 2.6), face: Math.PI, motions: LIAM },
    tony: { name: '토니 삼촌', at: V(2.3, 0, -0.9), face: Math.PI, motions: TONY },
  });
  const E = d.E, O = d.cast.olivia, T = d.cast.tony, R = d.cast.riam; E.player = O;
  playMusic('home_r2', { fade: 1200 });
  T.play('kneel');
  d.cam({ pos: V(-0.6, 1.8, 2.6), look: V(2.2, 0.6, -1.2) });
  await UI.fade(false, 900);
  await UI.caption('저녁 7시. 정전 다섯 시간째. 2층이 찜통이라 가게 바닥에 상을 폈다.', 2800);
  if (!s.quiz.c2q14?.done) {
    d.place('olivia', V(1.5, 0, -0.6), 'junkLook');
    await d.line('tony', '선풍기라도 돌려야지. …아, 나사가 고물 상자로 떨어졌네. 이 깜깜한 데서 어떻게 찾냐.', { anim: 'no', cam: 'close:tony' });
    await d.line('tony', '건전지에 못이랑 에나멜선 감아서 전자석 하나 만들자. 올리비아, 랜턴 좀 비춰 봐.', { anim: 'talk', cam: 'ots:olivia:tony' });
    await d.line('olivia', '삼촌, 이거 과학 시간에 했던 거다. 나침반 옆에 두니까 바늘이 막 돌아갔었어.', { anim: 'point', cam: 'close:olivia' });
    await d.quiz('c2q14', '삼촌의 전자석', { npc: '토니 삼촌의 손수 만든 전자석', pre: '삼촌이 건전지·못·에나멜선으로 전자석을 만들어 고물 상자 속 나사를 찾으려 해요.' });
    UI.sfx('good');
    await d.narr('(딸깍. 못 끝에 나사 세 개가 달라붙었다. 삼촌이 오늘 처음으로 씩 웃었다.)', { cam: { pos: V(1.6, 1.3, -0.2), look: V(2.5, 0.4, -1.6) } });
    await d.line('tony', '봐라. 전기 끊겨도 건전지 하나면 다 된다. 사람 손으로 고치면.', { anim: 'yes', cam: 'close:tony' });
  }
  if (!s.quiz.c2q9?.done) {
    d.place('olivia', 'radioSpot', 'radioLook'); d.place('tony', V(-2.0, 0, -1.6), 'radioLook'); T.play('idle');
    d.cam({ pos: V(-1.6, 1.6, -0.8), look: V(-3.7, 1.0, -3.2) });
    await d.line(null, '…뉴하람 시는 올해도 경제성장률 최고치를 기록했습니다. 생활은 그 어느 때보다 편리해졌으며—', { name: '건전지 라디오 뉴스' });
    await d.line('tony', '성장? 누구 성장. 그 성장 덕분에 우리 동네는 불이 꺼지는데.', { anim: 'argue', cam: 'close:tony' });
    await d.quiz('c2q9', '건전지 라디오 뉴스', { npc: '건전지 라디오 뉴스' });
    await d.line('tony', '그래. 좋은 것만 말하고, 나머지는 라디오가 안 해 주지.', { anim: 'no', cam: 'close:tony' });
  }
  for (const [k, seat] of [['riam', 'riamSeat'], ['olivia', 'oliviaSeat'], ['tony', 'tonySeat']]) { d.place(k, seat, 'table'); d.cast[k].play('sit'); }
  d.cam({ pos: V(1.9, 1.75, 3.4), look: V(0.2, 0.7, 0.9) });
  await d.line('olivia', '삼촌 반찬 진짜 많이 했다. 손님 온다고.');
  await d.line('tony', '손님은 무슨. 먹어. 랜턴 건전지 아까우니까 빨리.');
  await d.narr('(리암은 숟가락을 입 근처까지만 가져갔다가 내렸다. 한 번, 두 번. 밥이 줄지 않는다.)');
  await d.line('olivia', '(…얘 아까부터 한 숟가락도 안 먹었어. 입에 안 맞나?)', { cam: 'close:olivia', anim: 'look' });
  playMusic('tension', { fade: 600 });
  await d.line('olivia', '리암네 동네는 로봇이 많아? 우리 동네엔 요즘 넥서스 로봇이 자꾸 와.', { cam: 'close:olivia' });
  T.setFace?.({ angry: 0.35 });
  await d.line('tony', '넥서스 깡통들. 오늘 일자리 센터 갔더니 거기까지 로봇이더라. 눈엣가시야.', { cam: 'close:tony' });
  await d.line('tony', '진짜야. 그 깡통들은 **다 고철로 녹여 버려야 돼.** 그래야 사람이 산다.', { emph: true, cam: 'close:tony' });
  T.setFace?.({});
  await d.narr('(리암의 숟가락이 멈췄다. 아주 잠깐. 식탁 밑에서 리암의 손이 떨렸다. 올리비아만 그걸 봤다.)', { emph: true, cam: 'close:riam' });
  await d.line('riam', '로봇도… 사람을 도우려고 만든 거잖아요. 오늘 본 배달 로봇은 그늘에서 쉬고 있었어요. 더워서요.', { cam: 'close:riam' });
  await d.line('tony', '…학생이 뭘 안다고. 그 로봇 하나가 사람 셋 일을 한다.', { cam: 'close:tony' });
  d.cam({ pos: V(3.2, 1.45, 2.6), look: V(1.4, 1.0, 0.6) });
  const c = await d.choice('2B', '삼촌 말도, 리암 말도 알 것 같다. 올리비아는…', [
    { label: '리암 편을 든다 — "삼촌. 리암 말도 맞아."', flag: 'o2_side_liam' },
    { label: '삼촌 손을 잡고 조용히 말한다 — "삼촌, 로봇이 정한 거 아니잖아."', flag: 'o2_hold_tony' },
  ]);
  if (c.index === 0) {
    await d.line('olivia', '삼촌. 리암 말도 맞아. …로봇이 일자리를 뺏은 게 아니라, **그렇게 정한 사람들이 있잖아.**', { emph: true, cam: 'close:olivia' });
    await d.narr('(삼촌은 대답하지 않고 랜턴만 바라봤다. 리암이 식탁 밑에서 주먹을 천천히 폈다.)');
    d.bond('riam', 5); d.bond('tony', 1);
  } else {
    await d.narr('(올리비아는 삼촌의 기름 묻은 손등 위에 손을 얹었다.)');
    await d.line('olivia', '삼촌, 로봇이 정한 거 아니잖아. …**그렇게 정한 사람들이 있잖아.** 미운 건 그 사람들이지.', { emph: true, cam: 'close:olivia' });
    await d.narr('(삼촌은 대답하지 않고 랜턴만 바라봤다. 그런데 손은 빼지 않았다.)');
    d.bond('tony', 5); d.bond('riam', 2);
  }
  playMusic('home_r2', { fade: 1500 });
  await d.line('olivia', '리암. 다 먹었으면 옥상 가자. 보여 줄 거 있어.', { cam: 'close:olivia' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch2-roof');
}

/* ================= 21시 옥상 → 21시 30분 혼자 남은 옥상 ▶2C ================= */
async function roof(d) {
  const s = d.state; d.save('ch2-roof');
  await d.setMap(() => buildRooftop({ towers: true, dark: true }), {
    olivia: { name: '올리비아', at: 'spawn', face: Math.PI, motions: OLI },
    riam: { name: '리암', at: 'edge', face: Math.PI, motions: LIAM },
  });
  const E = d.E, O = d.cast.olivia, R = d.cast.riam; E.player = O;
  playMusic('roof_r2', { fade: 1500 });
  d.face('riam', V(-1.2, 1, -20));
  d.cam({ pos: V(4.6, 2.0, 3.6), look: V(-2, 4, -30) });
  await UI.fade(false, 1000);
  await UI.caption('밤 9시. 옥상에서 내려다본 옛 주거구역은 깜깜했다. 저 멀리 타워 지역만 빼고.', 3000);
  const QS = ['c2q5', 'c2q6'];
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = () => UI.setObjective('옥상에서 오늘 기록 정리하기', `${done()} / 2${done() >= 2 ? ' · 리암에게 가기' : ''}`);
  const hs = [
    { id: 'ad', at: V(-3.6, 0, -4.9), label: '멀리 보이는 헬리오스 광고판', after: objective, enabled: () => !s.quiz.c2q5?.done, run: async () => {
      d.place('olivia', V(-3.6, 0, -4.9), d.P.adLook); d.cam({ pos: V(-2.4, 1.7, -3.2), look: d.P.adLook });
      await d.narr('(타워 꼭대기의 거대한 광고판. "냉방을 줄이면 도시가 숨 쉽니다." 정전된 동네를 향해 환하게 빛나고 있다.)');
      await d.quiz('c2q5', '헬리오스 광고판', { npc: '헬리오스 에너지 공사 광고판' });
      await d.line('olivia', '불 꺼진 동네에 대고 전기 아끼라는 광고. …이것도 찍어 둬야지.', { anim: 'no', cam: 'close:olivia' });
      UI.sfx('tick');
      d.hide(); } },
    { id: 'note', at: V(3.4, 0, 1.4), label: '탁자 위 내 수첩', after: objective, enabled: () => !s.quiz.c2q6?.done, run: async () => {
      d.place('olivia', V(3.4, 0, 1.4), d.P.notebook); d.cam({ pos: V(4.0, 1.7, 0.6), look: d.P.notebook });
      await d.narr('(랜턴 옆에 펼쳐 둔 수첩. 「우리 동네 하루 전기」 띠그래프 밑그림. 띠 길이를 아직 못 정했다.)');
      await d.quiz('c2q6', '올리비아의 수첩', { npc: '올리비아의 띠그래프 수첩' });
      await d.line('olivia', '됐다. 이걸 지도 옆에 붙이면, 누가 봐도 알겠지.', { anim: 'yes', cam: 'close:olivia' });
      d.hide(); } },
    { id: 'liv', at: V(-0.4, 0, -4.4), label: '★ 난간 앞의 리암', main: true, radius: 1.8, after: objective, enabled: () => true, run: async () => {
      if (done() < 2) { await d.line('riam', '천천히 해. 나는 여기서 불빛 세고 있을게.', { cam: 'close:riam' }); d.hide(); return; }
      return 'end'; }, once: false },
  ];
  objective();
  for (;;) { const r = await d.explore('옥상에서 오늘 기록 정리하기', hs.filter(h => h.enabled()), { count: `${done()} / 2` }); if (r === 'liv' && done() >= 2) break; if (done() >= 2 && r === 'all') break; }
  UI.setExplore(false); UI.setObjective('');
  d.place('olivia', V(-1.3, 0, -4.9), V(-1.3, 1, -30)); d.place('riam', V(-0.2, 0, -4.7), V(-0.2, 1, -30));
  d.cam({ pos: V(-0.8, 1.5, -2.2), look: V(-1.0, 1.2, -6.5) });
  await d.line('olivia', '봐. 왼쪽은 우리 동네, 오른쪽 저 멀리가 타워. 같은 도시인데 딴 세상 같지.', { anim: 'point' });
  UI.sfx('tick');
  await d.narr('(찰칵. 깜깜한 동네와 환한 타워를 한 장에 담았다.)');
  d.faceEach('olivia', 'riam');
  await d.line('olivia', '…아까 삼촌 말. 미안해. 삼촌 원래 그런 사람 아니야. 넥서스에서 잘리고 나서 그래.', { anim: 'sad', cam: { pos: V(1.0, 1.5, -3.4), look: V(-1.3, 1.35, -4.9) } });
  await d.line('olivia', '너 아까 삼촌한테 그렇게 말해 준 거… 고마웠어. 근데 너, 손 떨렸어. 싫으면 싫다고 해도 돼.', { emph: true, anim: 'look' });
  await d.line('riam', '…올리비아는 로봇을 어떻게 생각해?', { cam: 'close:riam' });
  await d.line('olivia', '나? …모르겠어. 9년 전 이맘때도 이렇게 더웠대. 그날 엄마가— 아, 됐다. 이건 나중에.', { anim: 'sad', cam: 'close:olivia' });
  await d.narr('(말을 삼키고 카메라를 들었다.)');
  await d.line('olivia', '이리 와. **같이 찍자.** 지도 마지막 장에 붙일 거야. "이 지도를 만든 사람들".', { emph: true, anim: 'wave', cam: { pos: V(0.9, 1.6, -2.6), look: V(-0.75, 1.2, -4.8) } });
  d.place('riam', V(-0.6, 0, -4.8), V(0, 1.4, -2)); d.place('olivia', V(-1.1, 0, -4.8), V(0, 1.4, -2));
  d.cam({ pos: V(-0.85, 1.45, -3.2), look: V(-0.85, 1.4, -4.8) });
  R.setFace?.({ happy: 0.6 }); O.setFace?.({ happy: 0.5 });
  UI.sfx('good');
  await UI.fade(true, 120); await UI.fade(false, 300);
  await d.narr('(찰칵. 사진 속 리암은 웃고 있었다. 교실에서 본 그 정확한 웃음이 아니었다. 처음 보는 얼굴이었다.)', { emph: true });
  R.setFace?.({}); O.setFace?.({});
  d.bond('riam', 4);
  await d.line('riam', '…나 이제 가야 해. 집에서 기다리는 사람이 있어.', { cam: 'close:riam', anim: 'wave' });
  d.show('riam', false);
  // 21시 30분 — 혼자 남은 옥상. 아래층 가게 문 앞의 목소리 (토니 2장 「휴먼 퍼스트 회원의 방문」)
  playMusic('roof_r2', { fade: 800 });
  d.place('olivia', V(-1.0, 0, -4.9), V(-1.0, 0, 3));
  d.cam({ pos: V(-2.6, 1.6, -3.0), look: V(-0.8, 1.2, -5.2) });
  await UI.caption('밤 9시 30분.', 1600);
  UI.sfx('tick');
  await d.narr('(딸랑. 아래층 가게 문 종소리. 낯선 아저씨 목소리가 계단을 타고 올라왔다.)');
  await d.line(null, '…모레 월요일 밤 아홉 시. 옛 지하철 창고. 9년 전 화재 기록이 봉인됐다는 얘기, 토니 씨도 들었잖아요.', { name: '아래층의 낯선 목소리' });
  await d.line('olivia', '(9년 전… 화재? 엄마가— 그날?)', { cam: 'close:olivia', anim: 'sad', emph: true });
  const c = await d.choice('2C', '문이 닫히고, 삼촌의 발소리가 오래 멈춰 있었다. 올리비아는…', [
    { label: '수첩에 적어 둔다 — 「월요일 밤 9시, 옛 지하철 창고, 9년 전 화재 기록」', flag: 'o2_note_kang' },
    { label: '내일 삼촌에게 직접 묻기로 한다', flag: 'o2_ask_tony' },
    { label: '못 들은 척한다 — 지금은 알고 싶지 않다', flag: 'o2_ignore_kang' },
  ]);
  if (c.index === 0) { await d.narr('(사각사각. 지도 수첩 맨 뒷장에, 지도와 상관없는 한 줄.)', { emph: true }); }
  else if (c.index === 1) { await d.line('olivia', '(내일 물어볼 거야. 삼촌은 거짓말을 못 하니까.)', { cam: 'close:olivia', anim: 'think' }); d.bond('tony', 3); }
  else { await d.line('olivia', '(…오늘은 그냥, 좋은 사진 한 장으로 끝내고 싶어.)', { cam: 'close:olivia', anim: 'sad' }); }
  await d.narr('(밤, 올리비아의 일기. 「토요일. 오늘의 사진 여섯 장. 리암은 땀을 안 흘린다. 밥도 안 먹는다. 그런데 사진 속에서는 웃었다. …진짜로.」)', { emph: true });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch2-summary');
}

async function summary(d) {
  const s = d.state; d.save('ch2-summary');
  const qs = Array.from({ length: 14 }, (_, i) => 'c2q' + (i + 1));
  const done = qs.filter(q => s.quiz[q]?.done).length, first = qs.filter(q => s.quiz[q]?.correct).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '올리비아 2장 · 꺼지는 불빛',
    bonds: [
      { name: '리암', value: s.bonds.riam, delta: s.bonds.riam - (s.chapterStart.riam ?? s.bonds.riam) },
      { name: '토니 삼촌', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
    ],
    quests: [
      { label: '주요 퀘스트 · 한낮의 그림자 기록', value: stars(s.mg.shadow?.stars) },
      { label: '액션 · 녹기 전에!', value: stars(s.mg.icepush?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow: OLIVIA2_FLOW, path: s.path, next: '3장 · 들켜버린 마음 (준비 중)',
  });
  await UI.titleCard('들켜버린 마음', '올리비아 3장 · 준비 중', 2400);
  s.chapterStart = { ...s.bonds }; d.save('ch2-done');
}
