// 오드리 · 6장 「폭풍의 밤」
// 흐름: 침수된 옛 주거구역(멈춘 이송차, ▶6A 뛰어든다/기다린다) → 거리 문항 6 + 주요 퀘스트 「구조 드론」
//       → 하람 돔 체육관 대피소(문항 6, ▶6B 소문 앞에서) → 발전기 고장(▶6C 내 배터리/발전기 수리) → 기억 섬광 4 → 새벽 → 결산
import { THREE } from './engine.js';
import { buildOldTown } from './maps.js';
import { buildShelter } from './maps6.js';
import * as UI from './ui.js';
import { playMusic, withMusic, playAmbience } from './audio.js';
import { playDrone } from './mg_drone.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad'];
const TONY = ['idle', 'walk', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'point', 'look'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

const MEMORY_4 = [
  { art: 'noise', t: '', ms: 450 },
  { art: 'battery', t: '계단 아래, 줄지어 선 둥근 탱크들이 붉게 달아오른다.', ms: 2600 },
  { art: 'stairs', t: '"도담아— 이 아이 먼저!"', ms: 2600 },
  { art: 'hand', t: '작은 손. 그리고 내 이름을 부르는 목소리.', ms: 2600 },
  { art: 'noise', t: '', ms: 500 },
];

export const AUDREY_FLOW_6 = [
  { id: '6A', label: '물에 잠긴 거리에서', options: [{ label: '지금 뛰어든다' }, { label: '구조대를 기다린다' }] },
  { id: '6B', label: '대피소의 소문 앞에서', options: [{ label: '밝히고 남는다' }, { label: '증거를 보여 준다' }, { label: '말없이 나간다' }] },
  { id: '6C', label: '꺼진 산소 발생기', options: [{ label: '내 배터리를 나눈다' }, { label: '발전기를 고친다' }] },
];
export const CH6_SCENES = ['ch6-start', 'ch6-shelter', 'ch6-summary', 'ch6-done'];

export async function chapter6(d) {
  const s = d.state;
  s.bonds.olivia ??= 0; s.bonds.bitty ??= 0; s.mg ??= {};
  if (s.flags.met_olivia || s.bonds.olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch5-done' || s.scene === 'ch6-start') await ch6Street(d);
  if (s.scene === 'ch6-shelter') await ch6Shelter(d);
  if (s.scene === 'ch6-summary') await ch6Summary(d);
}

function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meetAt = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const look = (pos, tgt, cam) => { d.place('audrey', pos, tgt); d.cam(cam); };
  return { done, objective, meetAt, look };
}
const faceZ = z => (z > 0 ? Math.PI : 0);

/* ================= 침수된 옛 주거구역 ================= */
async function ch6Street(d) {
  const s = d.state;
  if (s.scene !== 'ch6-start') s.chapterStart = { ...s.bonds };
  d.save('ch6-start');
  const tonyHere = !!s.flags.called_tony;
  const cast = {
    audrey: { at: 'spawn', face: Math.PI / 2, motions: [...COMMON, 'sad', 'run', 'kneel'] },
    bitty: { robot: 'bitty', name: '비티', at: 'bitty', face: Math.PI / 2 },
    tony: { at: 'tony', face: Math.PI, motions: TONY },
    rumor: { model: 'npc5', name: '소문을 퍼뜨리는 주민', at: 'rumor', face: Math.PI, motions: NPC },
    cardnews: { model: 'npc1', name: '카드 뉴스를 보는 주민', at: 'cardnews', face: 0, motions: NPC },
    teen: { model: 'npc2', name: '휴대폰을 든 중학생', at: 'teen', face: Math.PI, motions: NPC },
    volunteer: { model: 'npc3', name: '모래주머니를 쌓는 자원봉사자', at: 'volunteer', face: Math.PI, motions: NPC },
    driver: { model: 'npc4', name: '구급차 운전사', at: 'driver', face: 0, motions: NPC },
    traffic: { robot: 'bitty', name: '교통정리 로봇', tint: 0.08, at: 'traffic', face: -Math.PI / 2 },
    crew: { model: 'npc6', name: '구조대원', at: V(-10.4, 0, -4.4), face: -Math.PI / 2, motions: NPC },
  };
  const map = await d.setMap(() => buildOldTown({ mode: 'flood' }), cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!tonyHere) d.show('tony', false);
  if (map.storm) map.storm.onStrike = () => setTimeout(() => UI.sfx('thunder'), 300 + Math.random() * 900);

  if (!s.flags.ch6_in) {
    await UI.fade(true, 0); d.cam({ pos: V(-20, 4.2, -6.2), look: V(-31, 1.6, 1.4) });
    await UI.titleCard('폭풍의 밤', '6장'); await UI.fade(false, 900);
    await UI.caption('밤 10시 40분. 옛 주거구역. 둑이 넘쳤다.', 2400);
    await d.narr('(거리가 무릎까지 물에 잠겼다. 전봇대 하나가 기울어 끊어진 전선이 불꽃을 튄다. 창문마다 불빛 대신 손전등이 흔들린다.)', { emph: true });
    // 갈래마다 다른 도착
    if (s.flags.route5_recall) {
      d.cam('two:audrey:bitty');
      await d.narr('(광장을 떠난 이송차는 옛 주거구역을 가로지르다 물에 잠겨 멈췄다. 경비 로봇들은 폭풍 때문에 본사로 불려 갔다.)');
      await d.line('bitty', '오드리, 짐칸 문이 물 때문에 휘었어. 밀면 열릴 것 같아. …근데 명령은 "대기"야. 삐릭.', { name: '비티' });
    } else if (s.flags.route5_drain) {
      if (s.flags.bitty_waiting) await d.narr('(약속대로 공구를 들고 배수로로 돌아가, 비티의 관절을 말려 꺼냈다.)', { cam: 'two:audrey:bitty' });
      await d.line('bitty', '저기 멈춘 차… 넥서스 이송차야. 안에 로봇들이 실려 있어. 그리고 지붕 위에 사람들이!', { name: '비티', cam: 'two:audrey:bitty' });
    } else {
      await d.line('bitty', '센터에서 빠져나온 애들은 대피소로 보냈어. 그런데 여기… 이송차가 물에 갇혔어. 지붕에도 사람들이 있어!', { name: '비티', cam: 'two:audrey:bitty' });
      if (s.flags.robot_witness) await d.narr('(C-11이 차가운 몸으로 문을 받치고 서 있다. "냉장 운반 로봇은 물에 강합니다.")');
    }
    if (tonyHere) {
      d.cam('close:tony');
      await d.line('tony', '오드리! 연락 받고 공구 들고 왔어. …와, 이 정도일 줄은 몰랐네.', { anim: 'talk' });
      d.bond('tony', 3);
    }
    await d.narr('(멀리 지붕 위에서 누군가 손전등을 흔든다. "여기요! 아이가 있어요!")', { emph: true, cam: { pos: V(-24, 1.6, 0.2), look: V(10, 9, 12) } });
    await d.line('crew', '구조 보트가 모자라요! 구조 드론이 한 대 있는데, 조종하던 대원이 다쳤어요. 본부에서는 "기다리라"고만 해요.', { cam: { pos: V(-14.2, 1.5, -1.8), look: V(-10.4, 1.3, -4.4) }, anim: 'talk' });
    const recall = !!s.flags.route5_recall;
    const c = await d.choice('6A', '물은 계속 차오른다. 오드리는…', [
      { label: recall ? '짐칸 문을 밀고 나가 구조를 돕는다' : '지금 뛰어들어 구조를 돕는다', flag: 'rescue_now' },
      { label: recall ? '명령대로 짐칸에서 대기한다' : '구조대가 더 올 때까지 기다린다', flag: 'waited' },
    ], { timer: 12, timeoutIndex: 1 });
    if (c.index === 0) {
      if (recall) { UI.sfx('impact'); await UI.glitch(200); await d.line('audrey', '규칙 위반: 세 번째. …세는 것을, 그만두겠습니다.', { emph: true, cam: 'xclose:audrey' }); }
      else await d.line('audrey', '기다리는 동안 물은 기다려 주지 않습니다.', { emph: true, cam: 'xclose:audrey' });
      d.bond('bitty', 4); if (tonyHere) d.bond('tony', 3);
      await d.line('bitty', '그래, 가자! 삐릭!', { name: '비티', anim: 'yes' });
    } else {
      await d.line('audrey', '…명령을 기다리겠습니다.', { cam: 'close:audrey' });
      await UI.caption('10분 뒤.', 1600);
      await d.narr('(물이 한 뼘 더 차올랐다. 지붕 위의 손전등 불빛이 점점 다급해진다.)');
      await d.line('crew', '본부는 연락이 끊겼어요. …당신, 로봇이죠? 드론 조종할 수 있어요? 부탁이에요!', { anim: 'talk' });
      await d.line('audrey', '명령이 아니라 부탁이라면, 대답은 정해져 있습니다.', { emph: true, cam: 'xclose:audrey' });
    }
    s.flags.ch6_in = true; d.save('ch6-start');
  } else await UI.fade(false, 800);
  playMusic('flood', { fade: 1500 });

  const QS = ['c6q2', 'c6q3', 'c6q4', 'c6q5', 'c6q11', 'c6q12'];
  const X = explorer(d, QS, '물에 잠긴 거리');
  const after = () => { X.objective(s.flags.ch6_drone ? '' : '★ 구조 드론'); if (X.done() >= QS.length && s.flags.ch6_drone) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const P = n => d.pt(n);
  const front = (n, dz) => { const p = P(n); return V(p.x, 0, p.z + dz); };
  const hs = [
    spot('rumor', 'rumor', '소문을 퍼뜨리는 주민', 'c6q4', async () => { X.meetAt('rumor', front('rumor', -1.6)); d.cam('ots:audrey:rumor'); await d.line('rumor', '다들 들었어요? 넥서스 로봇들이 일부러 둑을 무너뜨렸대요! 단체 대화방에 다 퍼졌어요!', { anim: 'talk' }); await d.line('audrey', '확인된 정보입니까?', { cam: 'close:audrey' }); await d.line('rumor', '…다들 그렇다던데요?', { anim: 'think' }); await d.quiz('c6q4', '소문을 퍼뜨리는 주민'); await d.line('rumor', '그, 그렇긴 하네. 일단 올리기 전에 확인부터 할게요.', { anim: 'sad' }); }),
    spot('cardnews', 'cardnews', '카드 뉴스를 보는 주민', 'c6q2', async () => { X.meetAt('cardnews', front('cardnews', 1.6)); d.cam('ots:audrey:cardnews'); await d.line('cardnews', '「폭풍의 진짜 원인!」이라는 카드 뉴스가 왔는데… 이걸 믿어도 될까요?', { anim: 'think' }); await d.quiz('c6q2', '카드 뉴스를 보는 주민'); await d.line('cardnews', '만든 곳도 날짜도 없네. 넘겨 버려야겠어요.', { anim: 'no' }); }),
    spot('teen', 'teen', '휴대폰을 든 중학생', 'c6q3', async () => { X.meetAt('teen', front('teen', -1.6)); d.cam('ots:audrey:teen'); await d.line('teen', '밤새 폭풍 영상만 봤어요. 배터리 5% 남았는데 동생이 아직 저 위에…', { anim: 'sad' }); await d.quiz('c6q3', '휴대폰을 든 중학생'); await d.line('teen', '맞아요. 배터리는 구조 연락용으로 아껴야겠어요.', { anim: 'yes' }); s.flags.met_teen = true; }),
    spot('volunteer', 'volunteer', '모래주머니를 쌓는 자원봉사자', 'c6q5', async () => { X.meetAt('volunteer', front('volunteer', -1.6)); d.cam('ots:audrey:volunteer'); await d.line('volunteer', '둑을 구간별로 나눠서 모래주머니를 쌓고 있어요. 한 구간 길이를 알아야 사람을 나눠 보내죠!', { anim: 'talk' }); await d.quiz('c6q5', '모래주머니를 쌓는 자원봉사자'); await d.line('volunteer', '좋아요, 그만큼씩 맡기면 되겠다!', { anim: 'yes' }); }),
    spot('driver', 'driver', '구급차 운전사', 'c6q11', async () => { X.meetAt('driver', front('driver', 1.6)); d.cam('ots:audrey:driver'); await d.line('driver', '병원까지 가야 하는데 길이 다 막혔어요. 아까 달린 기록이라도 정리해야 보고를 하죠.', { anim: 'talk' }); await d.quiz('c6q11', '구급차 운전사'); await d.line('driver', '물속에선 그 반도 못 내요. 그래서 드론이 필요한 거예요.', { anim: 'think' }); }),
    spot('traffic', 'traffic', '교통정리 로봇', 'c6q12', async () => { X.meetAt('traffic', V(16.4, 0, 2.4)); d.cam({ pos: V(15.6, 1.5, 0.6), look: V(18, 0.8, 2.4) }); await d.line('traffic', '침수 구간. 차량 통제. 속력을 줄이게 하는 장치와 몸을 지키는 장치를 구분해 안내합니다. 삐.', { name: '교통정리 로봇' }); await d.quiz('c6q12', '교통정리 로봇'); await d.line('traffic', '안내 완료. 당신도… 넥서스 기체군요. 무사하길.', { name: '교통정리 로봇' }); }),
    { id: 'drone', at: 'drone', label: '★ 구조 드론 출동', main: true, radius: 2.0, after, enabled: () => !s.flags.ch6_drone, run: async () => { await droneQuest(d); d.hide(); } },
  ];
  if (X.done() < QS.length || !s.flags.ch6_drone) { X.objective(s.flags.ch6_drone ? '' : '★ 구조 드론'); await d.explore('물에 잠긴 거리', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 대피소로
  d.place('audrey', 'exit', V(40, 1, -8)); d.place('bitty', V(33.6, 0, -4.0), V(40, 1, -8));
  d.cam({ pos: V(28, 2.2, -1.2), look: V(36, 2.0, -6) });
  await d.narr('(구조한 사람들을 태운 보트가 하람 초등학교 돔 체육관으로 향한다. 오드리와 비티도 물살을 헤치며 뒤따른다.)');
  d.hide(); await UI.fade(true, 900); d.save('ch6-shelter');
}

async function droneQuest(d) {
  const s = d.state;
  d.place('audrey', V(-12, 0, -2.6), V(-12, 1, -5)); d.cam({ pos: V(-9.8, 1.6, -1.2), look: V(-12, 1.0, -5) });
  await d.line('crew', '조종기는 이거예요. 정찰 드론이 길마다 날아 본 기록도 있어요. 바람 때문에 길마다 속력이 달라요!', { anim: 'talk' });
  await d.line('audrey', '거리와 시간을 알면 속력을 구할 수 있습니다. 가장 빠른 길로 가겠습니다.', { cam: 'close:audrey' });
  d.hide();
  const r = await withMusic('drone', () => playDrone(d.E));
  s.mg.drone = { stars: Math.max(s.mg.drone?.stars || 0, r.stars), mistakes: r.mistakes };
  s.flags.ch6_drone = true; d.save();
  playMusic('flood', { fade: 1200 });
  await d.line('crew', '세 곳 모두 구조 완료! …고마워요. 로봇이든 아니든요.', { anim: 'yes', cam: { pos: V(-9.8, 1.6, -1.2), look: V(-10.4, 1.4, -4.4) } });
  await d.line('audrey', '"고맙다"는 말을 기록합니다. 오늘만 네 번째입니다.', { emph: true, cam: 'xclose:audrey' });
  if (s.flags.met_teen) await d.line('teen', '동생! 내 동생이 보트에 탔어요! 그 드론… 당신이 몬 거예요?', { anim: 'wave', cam: { pos: V(4.4, 1.6, 3.6), look: V(6.4, 1.4, 5.8) } });
  d.bond('bitty', 3);
}

/* ================= 하람 돔 체육관 대피소 ================= */
async function ch6Shelter(d) {
  const s = d.state;
  const tonyHere = !!s.flags.called_tony;
  const cast = {
    audrey: { at: 'spawn', face: Math.PI, motions: [...COMMON, 'sad', 'kneel'] },
    bitty: { robot: 'bitty', name: '비티', at: 'bitty', face: Math.PI },
    tony: { at: 'tony', face: Math.PI, motions: TONY },
    olivia: { name: '올리비아', at: 'olivia', face: -2.4, motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave'] },
    speaker: { model: 'npc6', name: '대피소 반장', at: V(0, 0.3, -10.0), face: 0, motions: [...NPC, 'point'] },
    staff: { model: 'npc1', name: '담요를 나누는 직원', at: V(-6.2, 0, -1.8), face: 1.2, motions: NPC },
    manager: { model: 'npc4', name: '돔 체육관 관리인', at: V(7.0, 0, 3.8), face: -2.0, motions: NPC },
    band: { model: 'npc3', name: '안전 띠를 두르는 자원봉사자', at: V(7.8, 0, 6.6), face: -2.4, motions: NPC },
    place: { robot: 'bitty', name: '배치 안내 로봇', tint: 0.55, at: V(-7.6, 0, 4.4), face: 2.2 },
    activist: { model: 'npc2', name: '구호 단체 활동가', at: V(-9.2, 0, -2.6), face: 1.6, motions: NPC },
    rumor: { model: 'npc5', name: '소문을 퍼뜨리던 주민', at: V(-2.6, 0, 4.6), face: 2.6, motions: NPC },
  };
  const map = await d.setMap(buildShelter, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  d.show('tony', false); if (!s.flags.met_olivia) d.show('olivia', false);
  if (!s.flags.ch6_shelter_in) {
    await UI.fade(false, 900);
    await UI.caption('밤 11시 50분. 하람 초등학교 돔 체육관 · 임시 대피소.', 2400);
    d.cam({ pos: V(5.6, 3.2, 10.4), look: V(-1, 1.2, -4) });
    await d.narr('(둥근 지붕을 두드리는 빗소리. 비상등 불빛 아래 간이 침대가 원을 그리며 놓여 있다. 젖은 사람들이 담요를 두르고 서로 기대 앉아 있다.)');
    await d.line('speaker', '구조된 분들, 이쪽으로! 체온부터 지켜야 해요. 담요는 저쪽, 물은 구호품 탁자에서 받아 가세요!', { cam: { pos: V(1.4, 1.8, -7.0), look: V(0, 1.8, -10) }, anim: 'point' });
    if (s.flags.met_olivia) {
      d.cam('two:audrey:olivia');
      await d.line('olivia', s.flags.told_olivia ? '언니…! 사라지지 말라고 했잖아요. 흠뻑 젖었잖아.' : '…로봇 언니? 여기까지 어떻게 왔어요?', { anim: 'talk' });
      await d.line('audrey', '물에 잠긴 길을 날아서 왔습니다. 정확히는, 드론이.', { cam: 'close:audrey' });
      d.bond('olivia', 2);
    }
    s.flags.ch6_shelter_in = true; d.save('ch6-shelter');
  } else await UI.fade(false, 800);
  playMusic('shelter', { fade: 1500 });

  const QS = ['c6q1', 'c6q6', 'c6q7', 'c6q8', 'c6q9', 'c6q10'];
  const X = explorer(d, QS, '대피소 돕기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('speaker', V(0, 0, -8.0), '대피소 반장', 'c6q1', async () => { X.meetAt('speaker', V(0, 0, -8.0)); d.cam({ pos: V(1.6, 1.6, -6.6), look: V(0, 1.9, -10) }); await d.line('speaker', '사람들이 제 말을 안 믿어요. 확성기로 말할 때 근거를 제대로 대야 하는데…', { anim: 'think' }); await d.quiz('c6q1', '대피소 반장'); await d.line('speaker', '그렇지. "제가 그렇게 느껴서요"로는 아무도 안 움직여요.', { anim: 'yes' }); }),
    spot('staff', V(-4.6, 0, -1.4), '담요를 나누는 직원', 'c6q6', async () => { X.meetAt('staff', V(-4.6, 0, -1.2)); d.cam('ots:audrey:staff'); await d.line('staff', '담요가 모자라서 천을 잘라 나눠야 해요. 똑같이 나눠야 서운한 사람이 없죠.', { anim: 'talk' }); await d.quiz('c6q6', '담요를 나누는 직원'); await d.line('staff', '좋아요, 그 길이로 자를게요!', { anim: 'yes' }); }),
    spot('manager', V(5.6, 0, 2.8), '돔 체육관 관리인', 'c6q7', async () => { X.meetAt('manager', V(5.6, 0, 2.6)); d.cam('ots:audrey:manager'); await d.line('manager', '이 체육관은 바닥이 완전한 원이에요. 아이들한테 원주율 설명하던 곳인데, 오늘은 대피소가 됐네요.', { anim: 'talk' }); await d.quiz('c6q7', '돔 체육관 관리인'); }),
    spot('band', V(6.4, 0, 5.4), '안전 띠를 두르는 자원봉사자', 'c6q8', async () => { X.meetAt('band', V(6.2, 0, 5.2)); d.cam('ots:audrey:band'); await d.line('band', '전선이 지나는 바깥쪽에 안전 띠를 둘러야 해요. 띠를 얼마나 잘라 가야 할지 몰라서요.', { anim: 'think' }); await d.quiz('c6q8', '안전 띠를 두르는 자원봉사자'); await d.line('band', '딱 맞네요! 모자라지도 남지도 않게.', { anim: 'yes' }); }),
    spot('place', V(-6.4, 0, 3.2), '배치 안내 로봇', 'c6q9', async () => { X.meetAt('place', V(-6.2, 0, 3.0)); d.cam({ pos: V(-4.8, 1.5, 2.2), look: V(-7.6, 0.8, 4.4) }); await d.line('place', '구역별 정원 초과 경고. 같은 공간에 사람이 늘고 있습니다. 삐.', { name: '배치 안내 로봇' }); await d.quiz('c6q9', '배치 안내 로봇'); await d.line('place', '인구 밀도 상승. 동쪽 구역을 새로 엽니다.', { name: '배치 안내 로봇' }); }),
    spot('activist', V(-8.2, 0, -1.4), '구호 단체 활동가', 'c6q10', async () => { X.meetAt('activist', V(-8.0, 0, -1.2)); d.cam({ pos: V(-6.4, 1.8, -0.4), look: V(-11, 2.2, -4.6) }); await d.line('activist', '우리 단체는 세계 곳곳에서 구호 활동을 해요. 나라마다 사람들의 나이 구성이 달라서, 필요한 도움도 달라요.', { anim: 'talk' }); await d.quiz('c6q10', '구호 단체 활동가'); await d.line('activist', '맞아요. 그래서 어떤 곳엔 분유가, 어떤 곳엔 돌봄 손길이 더 필요해요.', { anim: 'yes' }); }),
  ];
  if (X.done() < QS.length) { X.objective(); await d.explore('대피소 돕기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  if (!s.path['6B']) await rumorScene(d);
  await generatorScene(d, map);
}

/* ----- ▶6B 대피소의 소문 ----- */
async function rumorScene(d) {
  const s = d.state;
  d.place('audrey', V(-1.0, 0, 3.0), 'rumor'); d.face('rumor', 'audrey', true);
  d.cam({ pos: V(1.6, 1.7, 1.2), look: V(-2.6, 1.4, 4.6) });
  await d.line('rumor', '저기요, 다들 봐요! 저 사람, 넥서스 로봇이에요! 아까 이송차에서 내리는 거 봤어요!', { anim: 'point' });
  await d.narr('(웅성거림이 퍼진다. 담요를 두른 사람들이 아이를 끌어당긴다.)', { emph: true });
  await d.line('rumor', '넥서스 로봇들이 둑을 무너뜨렸다잖아요. 여기 있으면 안 돼요!', { anim: 'talk' });
  const ev = s.flags.reset_list_copied || s.flags.power_audit;
  const opts = [{ label: '"저는 넥서스의 AD-7입니다. 그리고 여기 남아 돕겠습니다."', flag: 'admit_shelter' }];
  if (ev) opts.push({ label: s.flags.reset_list_copied ? '증거를 보여 준다 — 이름이 적힌 리셋 명단' : '증거를 보여 준다 — 조작된 전력 기록', flag: 'show_evidence' });
  opts.push({ label: '말없이 밖으로 나간다', flag: 'left_shelter' });
  const c = await d.choice('6B', '모두의 눈이 오드리를 향한다.', opts, { timer: 14, timeoutIndex: opts.length - 1 });
  const pickFlag = opts[c.index].flag;
  s.path['6B'] = { admit_shelter: 0, show_evidence: 1, left_shelter: 2 }[pickFlag]; d.save();
  if (pickFlag === 'admit_shelter') {
    await d.line('audrey', '저는 넥서스의 AD-7입니다. 둑을 무너뜨리지 않았습니다. 그리고 여기 남아, 할 수 있는 일을 하겠습니다.', { emph: true, cam: 'close:audrey' });
    d.bond('olivia', 4);
  } else if (pickFlag === 'show_evidence') {
    await d.line('audrey', '확인된 정보만 말하겠습니다. 오늘 넥서스는 로봇을 "리셋"하려고 실어 갔습니다. 저도, 이 명단에 있습니다.', { emph: true, cam: 'close:audrey' });
    if (s.flags.power_audit) await d.line('audrey', '그리고 옛 주거구역 전력은 발표한 3 : 7보다 적게 보내졌습니다. 기록이 있습니다.', { cam: 'close:audrey' });
    await d.narr('(웅성거림이 다른 색으로 바뀐다. "우리 동네 불을 끈 게… 넥서스라고?")');
    s.flags.evidence_public = true; d.bond('olivia', 5);
  } else {
    d.place('audrey', V(0, 0, 11.2), V(0, 1, 14));
    await d.narr('(오드리는 대답 대신 돌아섰다. 비상구 손잡이가 차갑다.)', { cam: { pos: V(2.2, 1.6, 8.6), look: V(0, 1.4, 12) } });
  }
  // 구조된 동생의 형이 막아섬
  d.cam({ pos: V(3.6, 1.7, 7.2), look: V(1.0, 1.3, 6.0) });
  await UI.say('휴대폰을 든 중학생', '잠깐만요! 우리 동생을 지붕에서 구한 드론… 저 로봇이 조종했어요. 제가 봤어요!', { emph: true });
  if (s.flags.met_olivia) await UI.say('올리비아', '제가 아는 로봇이에요. 나쁜 소문보다… 제가 본 걸 믿을래요.');
  d.hide();
  await d.line('rumor', '……미안해요. 확인도 안 하고.', { anim: 'sad', cam: { pos: V(-0.6, 1.6, 2.6), look: V(-2.6, 1.4, 4.6) } });
  if (pickFlag === 'left_shelter') { d.place('audrey', V(-1.0, 0, 3.0), 'rumor'); await d.narr('(오드리는 비상구 앞에서 걸음을 멈추고, 다시 안으로 돌아왔다.)'); }
  s.flags.shelter_trust = true; d.save();
}

/* ----- ▶6C 꺼진 산소 발생기 ----- */
async function generatorScene(d, map) {
  const s = d.state, A = d.cast.audrey;
  const tonyCalled = !!s.flags.called_tony;
  playMusic('tension', { fade: 800 });
  UI.sfx('thunder'); await UI.glitch(300);
  map.lights?.hemi && (map.lights.hemi.intensity = 0.25);
  await UI.caption('쾅— 발전기가 멈췄다. 비상등이 하나씩 꺼진다.', 2400, { emph: true });
  d.place('audrey', V(7.6, 0, -4.6), V(9.2, 0.6, -6.6)); d.place('bitty', V(6.4, 0, -4.0), V(9.2, 0.6, -6.6));
  d.cam({ pos: V(5.4, 1.6, -2.6), look: V(9.2, 0.8, -6.6) });
  UI.sfx('alarm');
  await UI.say('대피소 반장', '의료 구역! 산소 발생기를 쓰는 분이 있어요! 전기가 없으면 오래 못 버텨요!', { emph: true });
  if (!tonyCalled) { d.show('tony', true); d.place('tony', V(-1.6, 0, 9.4), V(9.2, 0.6, -6.6)); await d.line('tony', '오드리?! 너 여기 있었어? …이웃들이랑 대피하다 보니. 얘기는 나중에! 발전기부터!', { anim: 'argue', cam: 'close:tony' }); d.bond('tony', 2); }
  else { d.show('tony', true); d.place('tony', V(-2.4, 0, 9.6), V(-3.4, 0.4, 11.2)); }
  await d.line('tony', '발전기 연료 펌프가 물을 먹었어. 고치려면 적어도 20분은 걸려.', { anim: 'think', cam: { pos: V(-0.6, 1.6, 7.6), look: V(-3.2, 0.8, 11.0) } });
  await d.line('bitty', '20분… 산소 발생기는 그만큼 못 버텨. 오드리, 너 코어에 아직 전기 남아 있잖아. 근데 그걸 쓰면…', { name: '비티', cam: 'two:audrey:bitty' });
  await d.line('audrey', '배터리가 30% 아래로 내려가면, 기억 저장소부터 전원이 끊깁니다. 오래된 기억부터… 지워질 수 있습니다.', { emph: true, cam: 'xclose:audrey' });
  const c = await d.choice('6C', '산소 발생기의 초록 불빛이 깜빡인다.', [
    { label: '내 배터리를 의료 장비에 연결한다 — 기억을 잃을 위험을 안고', flag: 'shared_core' },
    { label: '토니와 함께 발전기를 고친다 — 1초라도 빨리', flag: 'fixed_generator' },
  ], { timer: 12, timeoutIndex: 1 });
  if (c.index === 0) {
    playMusic('resolve', { fade: 1000 });
    A.play('kneel'); await wait(600);
    await d.line('audrey', '연결합니다. 이 장비는, 지금 숨 쉬는 사람의 것입니다.', { emph: true, cam: 'xclose:audrey' });
    UI.sfx('spark'); await UI.glitch(400);
    await UI.caption('AD-7 배터리 52% … 41% … 33% …', 2600, { emph: true });
    await d.line('tony', '오드리! 거기까지! 발전기 돌아간다! 손 떼!', { anim: 'argue', cam: 'close:tony' });
    await UI.caption('배터리 27%. 기억 저장소 전원 불안정.', 2200);
    await UI.memoryFlash(MEMORY_4);
    s.flags.memory_4 = true;
    d.bond('tony', 8); d.bond('bitty', 6); if (s.flags.met_olivia) d.bond('olivia', 6);
    await d.line('audrey', '…방금, 이름을 들었습니다. "도담아." 그건— 제 이름이었습니다.', { emph: true, cam: 'xclose:audrey' });
  } else {
    d.place('audrey', V(-2.0, 0, 9.6), V(-3.4, 0.4, 11.2)); d.place('tony', V(-4.6, 0, 9.8), V(-3.4, 0.4, 11.2));
    d.cam({ pos: V(-0.4, 1.4, 8.0), look: V(-3.4, 0.6, 11.0) });
    await d.line('audrey', '연료 펌프의 물을 빼겠습니다. 토니, 점화 플러그를.', { cam: 'close:audrey' });
    await d.line('tony', '…로봇 손이 이렇게 빠를 줄이야. 좋아, 지금!', { anim: 'yes', cam: 'close:tony' });
    UI.sfx('servo'); await wait(400); UI.sfx('spark');
    await UI.caption('7분 뒤. 발전기가 다시 돌기 시작했다.', 2200);
    await UI.say('대피소 반장', '산소 발생기 다시 켜졌어요! 아슬아슬했어요…');
    d.hide(); d.bond('tony', 6); d.bond('bitty', 2);
    UI.sfx('thunder'); await UI.glitch(250);
    await UI.memoryFlash(MEMORY_4.filter((_, i) => i !== 3));
    s.flags.memory_4 = true;
    await d.line('audrey', '천둥 소리와 함께… 계단 아래, 붉게 달아오른 탱크들이 보였습니다.', { emph: true, cam: 'xclose:audrey' });
  }
  map.lights?.hemi && (map.lights.hemi.intensity = 0.7);
  // 새벽
  playMusic('shelter', { fade: 1500 });
  await UI.fade(true, 900); await UI.caption('새벽 5시. 비가 그쳤다.', 2200);
  d.place('audrey', V(1.6, 0, 9.0), V(0, 1, 14)); d.place('bitty', V(2.8, 0, 9.4), 'audrey'); d.place('tony', V(0.2, 0, 9.8), 'audrey');
  await UI.fade(false, 900);
  d.cam({ pos: V(4.2, 1.7, 6.4), look: V(1.4, 1.3, 9.4) });
  await UI.say('라디오 (넥서스 긴급 공지)', '폭풍으로 인한 혼란을 막기 위해, 휴머노이드 일괄 리셋 일정을 **오늘 정오**로 앞당깁니다. 대상 기체는 본사 지하로 이동하십시오.', { emph: true });
  d.hide();
  if (s.flags.reset_list_copied) await d.line('audrey', '명단의 L-14. 리암도 이미 본사 지하에 있습니다.', { cam: 'close:audrey' });
  await d.line('bitty', '정오면… 일곱 시간밖에 안 남았어. 삐릭.', { name: '비티', anim: 'sad' });
  await d.line('tony', '본사 지하라… 9년 전 그 배터리 저장소가 있던 곳이랑 같은 회사네.', { anim: 'think', cam: 'close:tony' });
  await d.line('audrey', '제 기억 속 탱크들이 어디에 있었는지, 이제 알 것 같습니다.', { emph: true, cam: 'xclose:audrey' });
  await d.line('audrey', '9년 전 그날을 끝까지 기억해 내겠습니다. 리셋되기 전에.', { emph: true, cam: 'close:audrey' });
  d.hide(); await UI.fade(true, 900);
  d.save('ch6-summary');
}

/* ================= 결산 ================= */
async function ch6Summary(d) {
  const s = d.state; d.save('ch6-summary');
  const qs = Array.from({ length: 12 }, (_, i) => 'c6q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  const flow = AUDREY_FLOW_6.map(n => n.id === '6B' && !(s.flags.reset_list_copied || s.flags.power_audit) ? { ...n, options: n.options.map(o => (o.label === '증거를 보여 준다' ? { label: '???' } : o)) } : n);
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '6장 · 폭풍의 밤',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0), locked: !s.flags.met_olivia },
    ],
    quests: [
      { label: '주요 퀘스트 · 구조 드론', value: stars(s.mg.drone?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow, path: s.path, next: '7장 예고 보기',
  });
  await UI.titleCard('9년 전 그날', '7장 · 준비 중', 2600);
  s.chapterStart = { ...s.bonds }; d.save('ch6-done');
}
