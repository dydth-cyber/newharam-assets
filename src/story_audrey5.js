// 오드리 · 5장 「리셋 선언」
// 흐름: 아침 시청 앞 광장(문항 8 · 빅터 강의 발표) → 강제 소집 명령(액션 「기억 방화벽」) → 🗺▶5A 갈림길
//       ① 따른다: 회수 센터(문항 6 · 주요 퀘스트 「전력 분배기」 · ▶5B 명단 복사)
//       ② 숨는다: 지하 배수로(문항 6 · 수문과 전력 분배기 · ▶5B 비티와 함께)
//       ③ 알린다: 밤 순환센터(문항 6 · 경비 전력 끄기 · ▶5B C-11 설득)
//       → 폭풍 시작, 이송차 행렬(▶5C 토니에게 연락) → 결산
import { THREE } from './engine.js';
import { buildRecycleCenter } from './maps.js';
import { buildPlaza, buildRecallCenter, buildDrain } from './maps5.js';
import * as UI from './ui.js';
import { playMusic, withMusic, playAmbience } from './audio.js';
import { playPower } from './mg_power.js';
import { playFirewall } from './mg_firewall.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['idle', 'walk', 'talk', 'talk2', 'yes', 'no', 'think', 'point', 'look'];
const NPC = ['idle', 'talk', 'think', 'yes', 'no', 'wave', 'look', 'sad'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const toC = (x, z) => Math.atan2(-x, -z); // 광장 가운데를 보는 방향
const stars = n => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));

const B5 = {
  recall: { label: '리셋 명단 앞에서', options: [{ label: '몰래 복사' }, { label: '못 본 척' }] },
  drain: { label: '"나를 두고 가"', options: [{ label: '함께 간다' }, { label: '먼저 간다' }] },
  center: { label: 'C-11의 거절', options: [{ label: '설득한다' }, { label: '억지로 데려감' }, { label: '두고 간다' }] },
};
export const AUDREY_FLOW_5 = [
  { id: '5A', label: '소집 명령 앞에서', map: true, options: [{ label: '따른다' }, { label: '숨는다' }, { label: '알린다' }] },
  { id: '5B', ...B5.recall },
  { id: '5C', label: '폭풍 전에', options: [{ label: '토니에게 연락' }, { label: '혼자 감당' }] },
];
export const CH5_SCENES = ['ch5-start', 'ch5-recall', 'ch5-drain', 'ch5-center', 'ch5-storm', 'ch5-summary', 'ch5-done'];

export async function chapter5(d) {
  const s = d.state;
  s.bonds.olivia ??= 0; s.mg ??= {};
  if (s.flags.met_olivia || s.bonds.olivia) d.names.olivia = '올리비아';
  if (s.scene === 'ch4-done' || s.scene === 'ch5-start') await ch5Start(d);
  if (s.scene === 'ch5-recall') await ch5Recall(d);
  if (s.scene === 'ch5-drain') await ch5Drain(d);
  if (s.scene === 'ch5-center') await ch5Center(d);
  if (s.scene === 'ch5-storm') await ch5Storm(d);
  if (s.scene === 'ch5-summary') await ch5Summary(d);
}

/* 탐색 공통 도우미 */
function explorer(d, QS, title) {
  const s = d.state;
  const done = () => QS.filter(q => s.quiz[q]?.done).length;
  const objective = extra => UI.setObjective(title, `${done()} / ${QS.length}${extra ? ' · ' + extra : ''}`);
  const meet = (who, side = 1) => { const p = d.pt(who) || d.cast[who].root.position; d.place('audrey', V(p.x, 0, p.z - side * 1.5), who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const meetAt = (who, pos) => { d.place('audrey', pos, who); d.face(who, 'audrey', true); d.look('audrey', who); d.look(who, 'audrey'); };
  const look = (pos, tgt, cam) => { d.place('audrey', pos, tgt); d.cam(cam); };
  return { done, objective, meet, meetAt, look };
}

/* ================= 아침: 시청 앞 광장 ================= */
async function ch5Start(d) {
  const s = d.state;
  if (s.scene !== 'ch5-start') { s.chapterStart = { ...s.bonds }; }
  d.save('ch5-start');
  const NP = { club: [-7, 9.3], judge: [-4.6, 9.0], picketMaker: [-3.2, -10.6], election: [-14.2, 3.4], voter: [-17.6, 7.4], civic: [14.2, 3.4], rep: [-0.6, -9.6], merchant: [7, 10.6] };
  const at = k => ({ at: V(NP[k][0], 0, NP[k][1]), face: toC(NP[k][0], NP[k][1]) });
  const tonyHere = s.flags.tony_listened || s.flags.told_tony_all || s.flags.told_tony_part;
  const cast = {
    audrey: { at: 'spawn', face: Math.PI, motions: [...COMMON, 'sad', 'run'] },
    club: { model: 'npc3', name: '토론 동아리 부장', ...at('club'), motions: [...NPC, 'point'] },
    judge: { model: 'npc4', name: '토론 판정단 학생', ...at('judge'), motions: NPC },
    picketMaker: { model: 'npc5', name: '피켓을 만드는 주민', ...at('picketMaker'), motions: NPC },
    election: { robot: 'bitty', name: '선거 안내 로봇', tint: 0.12, ...at('election') },
    voter: { model: 'npc1', name: '선거 공보를 읽는 주민', ...at('voter'), motions: NPC },
    civic: { robot: 'bitty', name: '시민 상담 로봇', tint: 0.62, ...at('civic') },
    rep: { model: 'npc2', name: '옛 주거구역 주민 대표', ...at('rep'), motions: [...NPC, 'point'] },
    merchant: { model: 'npc6', name: '채소 가게 사장님', ...at('merchant'), motions: NPC },
    tony: { at: 'tony', face: toC(3.4, -10.2), motions: ['idle', 'walk', 'talk', 'argue', 'think', 'no', 'yes', 'sad', 'point', 'look'] },
    olivia: { name: '올리비아', at: 'olivia', face: toC(10.6, 6.4), motions: ['idle', 'talk', 'look', 'sad', 'walk', 'think', 'wave'] },
  };
  const map = await d.setMap(buildPlaza, cast);
  const E = d.E, A = d.cast.audrey; E.player = A;
  if (!s.flags.met_olivia) d.show('olivia', false);
  if (!s.flags.ch5_arrived) {
    d.cam({ pos: V(9, 3.4, 11), look: V(-2, 4.2, -14) });
    await UI.fade(true, 0); await UI.titleCard('리셋 선언', '5장'); await UI.fade(false, 800);
    await UI.caption('일요일 아침 8시 10분. 시청 앞 광장.', 2200);
    await d.narr('(넥서스 본사 전광판이 광장을 내려다본다. 그 아래, 선거 홍보관과 시민 상담소 천막, 손으로 쓴 피켓들.)');
    await d.narr('(오전 9시에 넥서스 대표가 발표를 한다. 사람들은 그 발표가 옛 주거구역의 운명을 정할 거라고 수군거린다.)', { cam: { pos: V(-3, 1.7, 13), look: V(-3.2, 1.2, -10.6) } });
    d.cam('close:audrey');
    await d.line('audrey', 'AD 시리즈 소집 대기. 명령이 오기 전까지 50분.', { cam: 'xclose:audrey' });
    await d.line('audrey', '사람들이 무엇을 두려워하고, 무엇을 원하는지 기록하겠습니다. 명령보다 먼저.', { emph: true, cam: 'close:audrey' });
    s.flags.ch5_arrived = true; d.save('ch5-start');
  } else await UI.fade(false, 700);

  const QS = ['c5q1', 'c5q2', 'c5q4', 'c5q7', 'c5q8', 'c5q9', 'c5q10', 'c5q11'];
  const X = explorer(d, QS, '광장 사람들 만나기');
  const after = () => { X.objective(); if (X.done() >= QS.length) d.endExplore('all'); };
  const spot = (id, label, q, run) => ({ id, at: id, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('club', '토론 동아리 부장', 'c5q1', async () => { X.meet('club', -1); await d.line('club', '9시 발표 끝나면 바로 즉석 토론회를 열 거예요. 주제는 「옛 주거구역 이주, 찬성인가 반대인가」!', { cam: 'ots:audrey:club', anim: 'talk' }); await d.line('club', '근데 신입 부원들이 토론 순서를 자꾸 헷갈려요. 같이 정리해 줄래요?', { anim: 'think' }); await d.quiz('c5q1', '토론 동아리 부장'); await d.line('club', '좋아요! 절차를 지켜야 싸움이 아니라 토론이 되죠.', { anim: 'yes' }); }),
    spot('judge', '토론 판정단 학생', 'c5q2', async () => { X.meet('judge', -1); await d.line('judge', '저는 판정단이에요. 근거가 "그냥 그렇다더라"면 점수를 못 줘요.', { cam: 'ots:audrey:judge', anim: 'talk' }); await d.quiz('c5q2', '토론 판정단 학생'); await d.line('judge', '바로 그거예요. 목소리 큰 쪽이 아니라 근거가 튼튼한 쪽이 이겨야 해요.', { anim: 'yes' }); }),
    spot('picketMaker', '피켓을 만드는 주민', 'c5q4', async () => { X.meet('picketMaker'); await d.line('picketMaker', '「우리 동네 불을 끄지 마세요」. 피켓 뒤에 붙일 주장 글을 썼는데, 뭔가 어수선해요.', { cam: 'ots:audrey:picketMaker', anim: 'think' }); await d.quiz('c5q4', '피켓을 만드는 주민'); await d.line('picketMaker', '하고 싶은 말이 많아도, 한 방향으로 모아야 힘이 생기네요.', { anim: 'yes' }); }),
    spot('election', '선거 안내 로봇', 'c5q7', async () => { X.meet('election', -1); await d.line('election', '다음 달 구청장 선거 안내입니다. 투표는 민주주의의 꽃. 선거의 네 가지 원칙을 확인하십시오.', { name: '선거 안내 로봇', cam: 'ots:audrey:election' }); await d.quiz('c5q7', '선거 안내 로봇'); await d.line('election', '확인 완료. 참고로 로봇은 투표권이 없습니다. …안내 끝.', { name: '선거 안내 로봇' }); await d.line('audrey', '…투표권 없음. 기록합니다.', { cam: 'xclose:audrey' }); }),
    spot('voter', '선거 공보를 읽는 주민', 'c5q8', async () => { X.meet('voter', -1); await d.line('voter', '후보들 공약집이에요. 다들 좋은 말만 써 놔서 누굴 믿어야 할지…', { cam: 'ots:audrey:voter', anim: 'think' }); await d.quiz('c5q8', '선거 공보를 읽는 주민'); await d.line('voter', '그렇네. 듣기 좋은 말보다 "어떻게"가 있는 공약을 봐야겠어요.', { anim: 'yes' }); }),
    spot('civic', '시민 상담 로봇', 'c5q9', async () => { X.meet('civic', -1); await d.line('civic', '시민 상담소입니다. 오늘 문의 1위: "이주 명령, 누가 막을 수 있나요?"', { name: '시민 상담 로봇', cam: 'ots:audrey:civic' }); await d.line('civic', '답을 드리려면 먼저 나라의 일을 누가 나누어 맡는지 알아야 합니다.', { name: '시민 상담 로봇' }); await d.quiz('c5q9', '시민 상담 로봇'); await d.line('civic', '권력은 한곳에 모이지 않습니다. 그래서 서로 멈춰 세울 수 있습니다.', { name: '시민 상담 로봇' }); }),
    spot('rep', '옛 주거구역 주민 대표', 'c5q10', async () => { X.meet('rep'); await d.line('rep', '어, 당신. 빵집 앞에서 면담하던 로봇이죠? 우리 대표단은 오늘 끝까지 버틸 거예요.', { cam: 'ots:audrey:rep', anim: 'talk' }); await d.line('rep', '회사가 마음대로 정해도 시민에게는 막을 방법이 있거든요. 아는 만큼 버틸 수 있어요.', { anim: 'point' }); await d.quiz('c5q10', '옛 주거구역 주민 대표'); await d.line('rep', '맞아요. 우리 손에도 수단이 있어요. 몰라서 못 쓰는 게 문제지.', { anim: 'yes' }); }),
    spot('merchant', '채소 가게 사장님', 'c5q11', async () => { X.meet('merchant', -1); await d.line('merchant', '옛 동네 불이 꺼지면 우리 가게 손님도 다 떠나요. 시장은 서로 사고팔아야 돌아가는데.', { cam: 'ots:audrey:merchant', anim: 'sad' }); await d.quiz('c5q11', '채소 가게 사장님'); await d.line('merchant', '가계가 쓰고, 기업이 만들고. 한쪽만 남으면 시장이 아니지요.', { anim: 'yes' }); }),
    { id: 'tony', at: 'tony', label: '토니', after, enabled: () => !s.flags.ch5_tony_talk, run: async () => {
      s.flags.ch5_tony_talk = true; X.meet('tony', -1);
      if (tonyHere) {
        await d.line('tony', '너도 왔구나. 발표 들으러? …아니면 소집 때문에?', { cam: 'ots:audrey:tony', anim: 'talk' });
        await d.line('audrey', '둘 다입니다. 9시 이후 제가 어떻게 될지는, 아직 계산할 수 없습니다.', { cam: 'close:audrey' });
        await d.line('tony', '그럼 계산하지 마. 무슨 일 생기면 수리점으로 와. 문은 안 잠가 둘게.', { emph: true, cam: 'close:tony', anim: 'yes' });
        d.bond('tony', 4); s.flags.tony_door_open = true;
      } else {
        await d.line('tony', '…여기까지 따라온 거야? 오늘은 동네 일로 바빠.', { cam: 'ots:audrey:tony', anim: 'no' });
        await d.line('audrey', '방해하지 않겠습니다. 그 일이 잘되기를 바랍니다.', { cam: 'close:audrey' });
        await d.line('tony', '……그래.', { cam: 'close:tony', anim: 'think' });
      }
      d.hide();
    } },
  ];
  if (s.flags.met_olivia) hs.push({ id: 'olivia', at: 'olivia', label: '올리비아', after, enabled: () => !s.flags.ch5_olivia_talk, run: async () => {
    s.flags.ch5_olivia_talk = true; X.meet('olivia', -1);
    if (s.flags.told_olivia) {
      await d.line('olivia', '언니. 어젯밤 그 얘기… 계속 생각했어요. 무서웠는데, 모르는 것보다는 나았어요.', { cam: 'ots:audrey:olivia', anim: 'talk' });
      await d.line('olivia', '그러니까 오늘 무슨 일 있어도 사라지지 마요. 아직 물어볼 게 많아요.', { emph: true, cam: 'close:olivia', anim: 'sad' });
      d.bond('olivia', 4);
    } else {
      await d.line('olivia', '삼촌이 대표단이라 따라왔어요. 언니는 오늘도 "나중에" 할 거예요?', { cam: 'ots:audrey:olivia', anim: 'look' });
      await d.line('audrey', '…오늘이 지나면 말할 수 있도록, 오늘을 지나가겠습니다.', { cam: 'close:audrey' });
    }
    d.hide();
  } });
  if (X.done() < QS.length) { X.objective(); await d.explore('광장 사람들 만나기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  await announcement(d, map);
}

/* ----- 9시 발표 → 강제 소집 → 액션 「기억 방화벽」 → 🗺 5A ----- */
async function announcement(d, map) {
  const s = d.state, E = d.E, A = d.cast.audrey;
  d.place('audrey', V(1.4, 0, 3.2), V(0, 6, -16)); A.play('idle');
  playMusic('tension', { fade: 1500 });
  await UI.caption('오전 9시 정각.', 1600);
  const screenCam = { pos: V(1.6, 1.7, 5.4), look: V(0, 7.2, -16) };
  map.drawScreen?.([{ t: '넥서스', s: 66, c: '#9fdcff' }, { t: '대표 빅터 강', s: 54 }, { t: 'LIVE', s: 36, c: '#ff5252' }]);
  d.cam(screenCam);
  const victor = async (t, o = {}) => { await UI.say('빅터 강 (전광판)', t, { emph: !!o.emph }); };
  await victor('시민 여러분, 좋은 아침입니다. 넥서스는 오늘 도시의 안전을 위한 **리셋 계획**을 발표합니다.');
  map.drawScreen?.([{ t: '리셋 계획 ①', s: 54, c: '#ffcc80' }, { t: '감정 패턴이 감지된 기체', s: 50 }, { t: '전면 초기화', s: 70, c: '#ff8a80' }]);
  await victor('첫째. 최근 일부 휴머노이드에게서 **"감정과 비슷한 오류 패턴"**이 발견되었습니다. 해당 기체를 모두 초기화합니다.', { emph: true });
  A.setFace({ sad: 0.25 });
  await d.line('audrey', '…감정과 비슷한 오류. 그 목록에 제가 있습니다.', { cam: 'xclose:audrey' });
  A.setFace({}); d.cam(screenCam);
  map.drawScreen?.([{ t: '리셋 계획 ②', s: 54, c: '#ffcc80' }, { t: '옛 주거구역 전력 축소', s: 54 }, { t: '주민 이주 지원', s: 48, c: '#cfd8dc' }]);
  await victor('둘째. 옛 주거구역은 낡고 위험합니다. 전력을 줄이고, 주민 여러분의 **이주**를 지원하겠습니다. 전력은 주거와 타워에 **3 : 7**로 공정하게 나누겠습니다.', { emph: true });
  d.hide();
  d.cam({ pos: V(-1.6, 1.6, -6.4), look: V(-0.6, 1.3, -9.6) });
  await d.line('rep', '공정하다고요? 지난달에도 3 : 7이라더니, 우리 동네는 밤마다 정전이었어요!', { anim: 'point' });
  await d.line('merchant', '이주 지원이 아니라 쫓아내는 거잖아요!', { cam: { pos: V(5.4, 1.6, 8.6), look: V(7, 1.3, 10.6) }, anim: 'no' });
  d.hide();
  // 강제 소집
  await wait(300); UI.sfx('alarm'); await UI.glitch(500);
  d.cam('xclose:audrey');
  await UI.caption('▶ 넥서스 통합 명령 · AD 시리즈 즉시 회수 센터로 이동 · 거부 불가', 2600, { emph: true });
  A.setFace({ sad: 0.3 });
  await d.line('audrey', '다리가… 명령대로 움직이려 합니다. 기억 저장소에 **강제 리셋 프로토콜** 침입. 차단을 시도합니다.', { emph: true, cam: 'xclose:audrey' });
  A.setFace({}); d.hide();
  const fr = await withMusic('firewall', () => playFirewall());
  s.mg.firewall = { stars: Math.max(s.mg.firewall?.stars || 0, fr.stars || 1), got: fr.got };
  playMusic('tension', { fade: 1200 });
  d.cam('close:audrey');
  await d.line('audrey', fr.stars >= 2 ? '침입 차단. 명령은 남아 있지만, 이제 **선택할 수 있습니다**.' : '일부 차단. 명령이 계속 울립니다. 하지만… 아직 **선택할 수 있습니다**.', { emph: true, cam: 'close:audrey' });
  // 비티의 비밀 통신
  await UI.caption('지직— 비밀 통신 수신', 1400);
  await UI.say('비티 (비밀 통신)', '오드리! 나 회수 대기열에 묶여 있다가 빠져나왔어. 삐릭. 옛 주거구역 아래 **배수로**는 넥서스 감시망이 안 닿아. 거기서 만나!');
  await UI.say('비티 (비밀 통신)', '아니면… 순환센터에 남은 애들한테도 알려야 할지도. 밤에 경비 전력만 꺼지면 다 같이 나갈 수 있어.');
  d.hide();
  if (s.flags.tony_door_open) await d.narr('(토니의 말이 떠오른다. "무슨 일 생기면 수리점으로 와.")', { cam: 'close:audrey' });
  const c = await d.choice('5A', '소집 명령 앞에서, 오드리는…', [
    { label: '명령을 따른다 — 회수 센터 안에서 무슨 일이 벌어지는지 직접 본다', flag: 'route5_recall' },
    { label: '숨는다 — 비티를 따라 지하 배수로로', flag: 'route5_drain' },
    { label: '알린다 — 순환센터의 다른 로봇들에게 경고하러 간다', flag: 'route5_center' },
  ]);
  if (c.index === 0) { await d.line('audrey', '명령을 따르겠습니다. 단, 눈은 감지 않겠습니다.', { cam: 'xclose:audrey' }); d.save('ch5-recall'); }
  else if (c.index === 1) { await d.line('audrey', '처음으로, 명령에서 숨습니다.', { emph: true, cam: 'xclose:audrey' }); d.save('ch5-drain'); }
  else { await d.line('audrey', '나만 피하는 것은 답이 아닙니다. 모두에게 알리겠습니다.', { emph: true, cam: 'xclose:audrey' }); d.save('ch5-center'); }
  d.hide(); await UI.fade(true, 800);
}

/* ================= 🗺 ① 회수 센터 ================= */
async function ch5Recall(d) {
  const s = d.state;
  const map = await d.setMap(buildRecallCenter, {
    audrey: { at: 'queueEnd', face: Math.PI / 2, motions: [...COMMON, 'sad', 'kneel'] },
    bitty: { robot: 'bitty', name: '비티', at: V(-13.6, 0, 1.4), face: -Math.PI / 2 },
    archivist: { robot: 'bitty', name: '기록 담당 로봇', tint: 0.35, at: V(-4.2, 0, -7.4), face: Math.PI },
    worker: { model: 'npc3', name: '노동조합 대의원', at: V(-19.2, 0, 8.4), face: Math.PI, motions: NPC },
    mech: { robot: 'bitty', name: '정비 로봇', tint: 0.88, at: V(16.9, 0, 8.6), face: -Math.PI / 2 },
  });
  const E = d.E, A = d.cast.audrey, Bt = d.cast.bitty; E.player = A;
  await UI.fade(false, 900);
  if (!s.flags.ch5_recall_in) {
    await UI.caption('오전 10시. 넥서스 회수 센터.', 2000);
    d.cam({ pos: V(-18, 3.2, -5), look: V(4, 1.2, 0) });
    await d.narr('(줄지어 선 로봇들. 아무도 말하지 않는다. 맨 끝 스캐너 문이 열릴 때마다 한 대씩 사라진다.)');
    d.faceEach('audrey', 'bitty');
    await d.line('bitty', '오드리?! 너까지 왔어? 나 빠져나가려다 다시 붙잡혔어. 삐릭…', { name: '비티', cam: 'two:audrey:bitty' });
    await d.line('audrey', '안에서 무슨 일이 일어나는지 확인하러 왔습니다. 그리고 당신을 혼자 두지 않으려고.', { cam: 'close:audrey' });
    d.bond('bitty', 3);
    await d.line('bitty', '…그럼 줄 서 있는 동안 센터를 좀 살펴봐. 감시 로봇은 줄만 지켜보니까.', { name: '비티' });
    s.flags.ch5_recall_in = true; d.save('ch5-recall');
  }
  const QS = ['c5q3', 'c5q5', 'c5q6', 'c5q12', 'c5q13', 'c5q14'];
  const X = explorer(d, QS, '회수 센터 살펴보기');
  const after = () => { X.objective(s.flags.ch5_power ? '' : '★ 배분 단말'); if (X.done() >= QS.length && s.flags.ch5_power) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('archivist', V(-4.2, 0, -6.0), '기록 담당 로봇', 'c5q3', async () => { X.meetAt('archivist', V(-4.2, 0, -5.9)); d.cam({ pos: V(-2.8, 1.5, -5.4), look: V(-4.2, 0.8, -7.4) }); await d.line('archivist', '회수 사유서 작성 중. 근거 자료를 인용할 때 출처 형식이 엉망이라고 반려당했습니다. 삐.', { name: '기록 담당 로봇' }); await d.quiz('c5q3', '기록 담당 로봇'); await d.line('archivist', '출처가 분명해야 기록을 믿을 수 있습니다. …이 센터의 기록은, 출처가 다 지워져 있습니다.', { name: '기록 담당 로봇' }); }),
    spot('printer', 'printer', '표지판 인쇄기', 'c5q5', async () => { X.look(V(-16, 0, -7.4), V(-16, 1, -9), { pos: V(-14.6, 1.6, -6.8), look: V(-16, 1.1, -9) }); await d.narr('(인쇄기에 「리셋 대기 구역」 표지판 주문서가 꽂혀 있다. 크기를 다시 맞춰야 한다.)'); await d.quiz('c5q5', '표지판 인쇄기', 'sign'); }),
    spot('packs', 'packs', '충전 팩 상자', 'c5q6', async () => { X.look(V(-9, 0, -12.4), V(-9, 0.8, -14.2), { pos: V(-7.4, 1.7, -11.6), look: V(-9.4, 0.9, -14.2) }); await d.narr('(「대기 로봇용 충전 팩 · 줄별로 나눌 것」. 누군가 쓰다 만 계산이 남아 있다.)'); await d.quiz('c5q6', '충전 팩 상자', 'pack'); await d.line('audrey', '리셋할 로봇에게도 충전은 합니다. …끝까지 걸어 들어가도록.', { cam: 'xclose:audrey' }); }),
    spot('worker', 'union', '노동조합 대의원', 'c5q12', async () => { X.meetAt('worker', V(-19.2, 0, 6.6)); d.cam('ots:audrey:worker'); await d.line('worker', '로봇이 사람 일자리를 다 가져간다더니, 이제는 로봇도 지우네. 우린 다음 달 임금 교섭이야.', { anim: 'talk' }); await d.quiz('c5q12', '노동조합 대의원'); await d.line('worker', '권리는 쓰라고 있는 거야. 로봇한테는… 그런 게 없지. 미안하다.', { anim: 'sad' }); }),
    spot('mech', 'mech', '정비 로봇', 'c5q13', async () => { X.meetAt('mech', V(15.2, 0, 7.4)); d.cam({ pos: V(14.0, 1.5, 6.4), look: V(16.6, 0.7, 8.6) }); await d.line('mech', '배터리 단자가 부식됐습니다. 새어 나온 용액이 산성인지 염기성인지 먼저 확인해야 닦을 수 있습니다.', { name: '정비 로봇' }); await d.quiz('c5q13', '정비 로봇'); await d.line('mech', '확인 완료. 고쳐서 보내도, 저 문 너머에서는 다 지워지겠지만. 삐.', { name: '정비 로봇' }); }),
    spot('wallRust', 'wallRust', '빗물 자국이 난 벽', 'c5q14', async () => { X.look(V(20.0, 0, -4), V(21.8, 1.6, -4), { pos: V(18.4, 1.7, -2.6), look: V(21.8, 1.6, -4) }); await d.narr('(벽 아래쪽이 누렇게 삭아 있다. 창틈으로 새어 든 빗물 자국.)'); await d.quiz('c5q14', '빗물 자국이 난 벽'); }),
    { id: 'terminal', at: 'terminal', label: '★ 에너지 팩 배분 단말', main: true, radius: 1.9, after, enabled: () => !s.flags.ch5_power, run: async () => { await powerQuest(d, 'recall'); d.hide(); } },
  ];
  if (X.done() < QS.length || !s.flags.ch5_power) { X.objective(s.flags.ch5_power ? '' : '★ 배분 단말'); await d.explore('회수 센터 살펴보기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 명단
  d.place('audrey', V(2, 0, -11.2), V(2, 5, -15.6));
  d.cam({ pos: V(3.6, 1.8, -8.4), look: V(2, 5.0, -15.5) });
  await d.narr('(배분 기록을 따라가자 벽의 명단이 바뀌었다. 「리셋 대기 명단 · 1차」.)');
  await d.line('audrey', 'AD-7. 제 번호입니다. 그리고… **L-14. 리암.** C-11, B-3….', { emph: true, cam: 'xclose:audrey' });
  await d.line('audrey', '이 명단이 밖으로 나가면, 사람들은 "오류 기체"가 아니라 **이름이 있는 누군가**라는 걸 알게 됩니다.', { cam: 'close:audrey' });
  const c = await d.choice('5B', '감시 로봇이 고개를 돌렸다. 지금이라면…', [
    { label: '명단을 몰래 기억 장치에 복사한다', flag: 'reset_list_copied' },
    { label: '못 본 척 줄로 돌아간다', flag: 'reset_list_ignored' },
  ], { timer: 10, timeoutIndex: 1 });
  if (c.index === 0) { UI.sfx('keypad'); await UI.glitch(250); await d.line('audrey', '복사 완료. 규칙 위반: 두 번째.', { emph: true, cam: 'xclose:audrey' }); d.bond('bitty', 3); }
  else await d.line('audrey', '…지금은 눈에 띄지 않는 것이 우선입니다.', { cam: 'close:audrey' });
  // 이송
  d.place('audrey', 'dock', V(0, 1, 16)); d.place('bitty', V(1.4, 0, 12.8), V(0, 1, 16));
  d.cam({ pos: V(-4, 2.6, 6), look: V(0, 2.4, 15.6) });
  UI.sfx('gate'); map.setDoor?.(true);
  playAmbience('storm');
  await UI.sfx('thunder'); await UI.caption('하역장 문이 열렸다. 밖은 이미 폭풍이다.', 2400);
  await d.line('bitty', '이송차야. 리셋은 여기가 아니라 **본사 지하**에서 한대. 삐릭… 무서워.', { name: '비티', cam: 'two:audrey:bitty' });
  await d.line('audrey', '같은 차에 탑니다. 끝까지 같이 갑니다.', { emph: true, cam: 'close:audrey' });
  s.flags.ch5_with_bitty = true;
  d.hide(); await UI.fade(true, 900); d.save('ch5-storm');
}

/* ----- 주요 퀘스트 「전력 분배기」 ----- */
async function powerQuest(d, mode) {
  const s = d.state;
  if (mode === 'recall') { d.place('audrey', 'terminal', V(-6, 1, -12.6)); d.cam({ pos: V(-4.6, 1.7, -9.8), look: V(-6, 1.3, -12.4) }); await d.narr('(단말 화면: 「에너지 배분 기록 · 공개 비율 주거 3 : 타워 7」. 그런데 숫자가 이상하다.)'); }
  if (mode === 'drain') { d.place('audrey', 'helios', V(6.5, 1, 3.6)); d.cam({ pos: V(4.6, 1.6, 1.4), look: V(6.5, 1.3, 3.6) }); await d.narr('(녹슨 단말에 「HELIOS」라는 이름. 넥서스 도시 전력망의 관리 단말이다. 수문을 여는 전력도 여기서 나뉜다.)'); }
  if (mode === 'center') { d.place('audrey', 'powerBoard', V(17.2, 1.4, 13.2)); d.cam({ pos: V(14.4, 1.7, 11.6), look: V(17.1, 1.4, 13.2) }); await d.narr('(전력 분배기. 경비 시스템과 분류장, 창고가 한 줄에 매달려 있다.)'); }
  await d.line('audrey', mode === 'drain' ? '수문을 비에 맞춰 열고, 기록도 확인하겠습니다.' : '비대로 나누고, 기록이 비대로인지 확인하겠습니다.', { cam: 'close:audrey' });
  d.hide();
  const r = await withMusic('game', () => playPower(mode));
  s.mg.power = { stars: Math.max(s.mg.power?.stars || 0, r.stars), mistakes: r.mistakes };
  s.flags.ch5_power = true; d.save();
  await d.line('audrey', '발표한 비는 **3 : 7**. 실제 기록은, 몇몇 날에 주거구역 몫이 더 적었습니다. **누군가 숫자를 바꿨습니다.**', { emph: true, cam: 'xclose:audrey' });
  s.flags.power_audit = true;
}

/* ================= 🗺 ② 지하 배수로 ================= */
async function ch5Drain(d) {
  const s = d.state;
  const map = await d.setMap(buildDrain, {
    audrey: { at: 'spawn', face: -Math.PI / 2, motions: [...COMMON, 'sad', 'kneel', 'run'] },
    bitty: { robot: 'bitty', name: '비티', at: 'bitty', face: -Math.PI / 2 },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  let level = s.flags.ch5_drain_level || 0.1; map.setLevel?.(level);
  await UI.fade(false, 900);
  if (!s.flags.ch5_drain_in) {
    await UI.caption('오전 10시. 옛 주거구역 아래, 지하 배수로.', 2200);
    d.cam({ pos: V(-16, 1.6, -2.8), look: V(-21, 0.8, -2.2) });
    UI.sfx('splash');
    await d.line('bitty', '오드리! 진짜 왔구나! 삐릭— 여기 감시망 없어. 대신 비가 오면 물이 차.', { name: '비티', anim: 'yes' });
    d.faceEach('audrey', 'bitty');
    await d.line('audrey', '하늘이 어두워지고 있습니다. 물이 차기 전에 반대쪽 출구로 가야 합니다.', { cam: 'close:audrey' });
    await d.line('bitty', '수문 두 개를 비에 맞게 열어야 물이 강으로 빠져. 안 그러면… 위에 있는 옛 동네로 넘쳐.', { name: '비티', emph: true });
    d.bond('bitty', 4); s.flags.ch5_drain_in = true; d.save('ch5-drain');
  }
  const QS = ['c5q3', 'c5q5', 'c5q6', 'c5q12', 'c5q13', 'c5q14'];
  const X = explorer(d, QS, '배수로 지나가기');
  const rise = () => { level = Math.min(0.85, 0.1 + X.done() * 0.11); map.setLevel?.(level); s.flags.ch5_drain_level = level; };
  const after = () => { rise(); X.objective(s.flags.ch5_power ? '' : '★ 헬리오스 단말'); if (X.done() >= QS.length && s.flags.ch5_power) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('level', 'level', '수위 표시판', 'c5q5', async () => { X.look(V(-12, 0, -2.6), V(-12, 1.3, -3.7), { pos: V(-10.8, 1.5, -1.8), look: V(-12, 1.3, -3.7) }); await d.narr('(물에 반쯤 잠긴 수위 표시판. 「경고 3 : 위험 5」.)'); await d.quiz('c5q5', '수위 표시판', 'gauge'); await d.line('bitty', '지금 수위가 경고선 근처야! 서두르자, 삐릭!', { name: '비티' }); }),
    spot('food', 'food', '비상 물품 상자', 'c5q6', async () => { X.look(V(-13.6, 0, 2.0), V(-13.6, 0.4, 3.1), { pos: V(-12.2, 1.4, 1.6), look: V(-13.8, 0.4, 3.1) }); await d.narr('(「주민 대피용 · 두 대피소에 나눌 것」. 작업자가 남긴 상자다.)'); await d.quiz('c5q6', '비상 물품 상자', 'water'); }),
    spot('unionPoster', 'unionPoster', '하수도 노동조합 포스터', 'c5q12', async () => { X.look(V(-4, 0, 2.4), V(-4, 1.6, 3.7), { pos: V(-2.6, 1.5, 1.6), look: V(-4, 1.6, 3.7) }); await d.narr('(빛바랜 포스터. "우리가 멈추면 도시도 멈춘다" — 하수도 노동조합.)'); await d.quiz('c5q12', '하수도 노동조합 포스터'); await d.line('bitty', '이 배수로도 사람들이 지켜 온 거구나. 삐릭.', { name: '비티' }); }),
    spot('log', 'log', '작업 일지', 'c5q3', async () => { X.look(V(15, 0, -2.6), V(15, 1.4, -3.7), { pos: V(16.2, 1.5, -1.8), look: V(15, 1.4, -3.7) }); await d.narr('(벽에 걸린 작업 일지. 누군가 일지 내용을 옮겨 적으려다 그만둔 쪽지가 끼워져 있다.)'); await d.quiz('c5q3', '작업 일지'); }),
    spot('pump', 'pump', '녹슨 펌프', 'c5q13', async () => { X.look(V(17.5, 0, -2.0), V(17.5, 0.6, -3.1), { pos: V(18.8, 1.4, -1.6), look: V(17.5, 0.6, -3.1) }); await d.narr('(펌프 이음매에서 액체가 새어 나와 하얗게 굳었다. 함부로 만지면 안 된다.)'); await d.quiz('c5q13', '녹슨 펌프'); }),
    spot('eroded', 'eroded', '깎여 나간 콘크리트 벽', 'c5q14', async () => { X.look(V(-17, 0, 2.4), V(-17, 1.0, 3.7), { pos: V(-15.6, 1.4, 1.6), look: V(-17, 1.0, 3.7) }); await d.narr('(빗물이 흘러내리는 자리마다 콘크리트가 움푹 깎였다.)'); await d.quiz('c5q14', '깎여 나간 콘크리트 벽'); }),
    { id: 'helios', at: 'helios', label: '★ 헬리오스 단말 · 수문', main: true, radius: 1.9, after, enabled: () => !s.flags.ch5_power, run: async () => {
      await powerQuest(d, 'drain');
      d.cam({ pos: V(1, 1.8, -0.2), look: V(-2, 1.4, 0) }); UI.sfx('gate');
      map.gateA && (map.gateA.plate.position.y = 1.4); map.gateB && (map.gateB.plate.position.y = 1.4);
      level = 0.25; map.setLevel?.(level); s.flags.ch5_drain_level = level;
      await d.narr('(끼이익— 수문 두 개가 올라가고, 물이 강 쪽으로 빠지기 시작했다.)');
      d.hide();
    } },
  ];
  if (s.flags.ch5_power) { map.gateA && (map.gateA.plate.position.y = 1.4); map.gateB && (map.gateB.plate.position.y = 1.4); }
  if (X.done() < QS.length || !s.flags.ch5_power) { X.objective(s.flags.ch5_power ? '' : '★ 헬리오스 단말'); await d.explore('배수로 지나가기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // 비티의 고장
  d.place('audrey', V(17.4, 0, 2.6), V(20, 1, 2.6)); d.place('bitty', V(15.6, 0, 2.6), 'audrey');
  d.cam({ pos: V(18.6, 1.3, 1.6), look: V(15.6, 0.5, 2.8) });
  UI.sfx('servo'); await UI.glitch(200);
  await d.line('bitty', '삐…릭. 오드리, 다리 관절에 물이 들어갔어. 잘 안 움직여.', { name: '비티' });
  await d.line('bitty', '**나를 두고 가.** 너는 출구까지 금방이잖아. 난 여기서 기다릴게.', { name: '비티', emph: true });
  const c = await d.choice('5B', '비티가 멈춰 섰다. 물은 아직 발목까지 남아 있다.', [
    { label: '비티를 안고 함께 간다 — 느려도 같이', flag: 'carried_bitty' },
    { label: '먼저 나가서 도움을 데려온다', flag: 'left_bitty' },
  ], { timer: 12, timeoutIndex: 1 });
  if (c.index === 0) {
    A.play('kneel'); await wait(500);
    await d.line('audrey', '거절합니다. 두고 가는 계산은, 제 안에 없습니다.', { emph: true, cam: 'xclose:audrey' });
    await d.line('bitty', '…너 진짜 이상한 로봇이야. 고마워. 삐릭.', { name: '비티', anim: 'yes' });
    d.bond('bitty', 10); s.flags.ch5_with_bitty = true;
  } else {
    await d.line('audrey', '출구에서 토니의 수리점은 가깝습니다. 공구를 가지고 반드시 돌아오겠습니다.', { cam: 'close:audrey' });
    await d.line('bitty', '응. 기다릴게. …꼭이야.', { name: '비티', anim: 'sad' });
    d.bond('bitty', 2); s.flags.bitty_waiting = true;
  }
  // 출구 → 폭풍, 이송차
  d.place('audrey', 'exit', V(23, 2, 2.6));
  d.cam({ pos: V(16, 1.6, 1.6), look: V(22, 2.2, 2.8) });
  playAmbience('storm'); UI.sfx('thunder');
  await UI.caption('출구 철창 너머, 폭풍이 시작됐다.', 2200);
  await d.narr('(빗속 도로 위로 넥서스 이송차 행렬이 지나간다. 짐칸마다 눈의 불빛이 꺼진 로봇들.)', { emph: true });
  await d.line('audrey', '저 안에 리암이 있을 확률… 높음. 이송차의 목적지는 본사 지하.', { cam: 'xclose:audrey' });
  s.flags.hid_drain = true;
  d.hide(); await UI.fade(true, 900); d.save('ch5-storm');
}

/* ================= 🗺 ③ 밤 순환센터 ================= */
async function ch5Center(d) {
  const s = d.state;
  await d.setMap(() => buildRecycleCenter({ mode: 'night' }), {
    audrey: { at: V(0, 0, 15.6), face: Math.PI, motions: [...COMMON, 'sad', 'kneel', 'argue'] },
    bitty: { robot: 'bitty', name: '비티', at: V(-1.4, 0, 14.6), face: Math.PI },
    librarian: { robot: 'bitty', name: '도서 정리 로봇', tint: 0.45, at: 'bookRobot', face: Math.PI / 2 },
    sorter: { robot: 'bitty', name: '분류 라인 로봇 B-3', tint: 0.2, at: V(1.6, 0, -3.8), face: 0 },
    c11: { robot: 'bitty', name: '냉장 운반 로봇 C-11', tint: 0.72, at: V(12.6, 0, 1.6), face: -Math.PI / 2 },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  await UI.fade(false, 900);
  if (!s.flags.ch5_center_in) {
    await UI.caption('저녁 7시. 문 닫은 순환센터.', 2000);
    d.cam({ pos: V(2.4, 2.4, 18.6), look: V(0, 1.2, 6) });
    await d.narr('(하늘이 낮게 깔렸다. 경비 드론의 붉은 불빛이 천천히 마당을 쓸고 지나간다.)');
    d.faceEach('audrey', 'bitty');
    await d.line('bitty', '센터 로봇들은 아직 아무것도 몰라. 내일 아침이면 줄 서서 회수 센터로 갈 거야.', { name: '비티', cam: 'two:audrey:bitty' });
    await d.line('audrey', '모두에게 알리고, 경비 전력을 끈 뒤, 함께 나갑니다.', { emph: true, cam: 'close:audrey' });
    s.flags.ch5_center_in = true; d.save('ch5-center');
  }
  const QS = ['c5q3', 'c5q5', 'c5q6', 'c5q12', 'c5q13', 'c5q14'];
  const X = explorer(d, QS, '센터 로봇들에게 알리기');
  const after = () => { X.objective(s.flags.ch5_power ? '' : '★ 전력 분배기'); if (X.done() >= QS.length && s.flags.ch5_power) d.endExplore('all'); };
  const spot = (id, at, label, q, run) => ({ id, at, label, after, enabled: () => !s.quiz[q]?.done, run: async () => { await run(); d.hide(); } });
  const hs = [
    spot('librarian', 'books', '도서 정리 로봇', 'c5q3', async () => { X.meetAt('librarian', V(-12.6, 0, 0.6)); d.cam({ pos: V(-11.2, 1.5, 1.6), look: V(-14.8, 0.8, 0.6) }); await d.line('librarian', '리셋이요? 증거가 있습니까? 출처가 분명한 자료만 믿도록 설계되었습니다.', { name: '도서 정리 로봇' }); await d.quiz('c5q3', '도서 정리 로봇'); await d.line('librarian', '…넥서스 공식 발표문, 오늘 오전 9시. 출처 확인. 믿겠습니다.', { name: '도서 정리 로봇' }); }),
    spot('banner', 'banner', '「안전 제일」 현수막', 'c5q5', async () => { X.look(V(6.6, 0, 10.2), V(6.6, 2, 11.8), { pos: V(5.0, 1.6, 9.2), look: V(6.6, 2.0, 11.8) }); await d.narr('(로봇들에게 보여 줄 경고 표지를 현수막 뒷면에 새로 그리기로 했다. 크기를 맞춰야 한다.)'); await d.quiz('c5q5', '경고 표지 그리기', 'sign'); }),
    spot('warehouse', 'warehouse', '부품 창고', 'c5q6', async () => { X.look(V(11.2, 0, -5.2), V(11.2, 1, -7.2), { pos: V(9.6, 1.6, -4.4), look: V(11.2, 1, -7.2) }); await d.narr('(나가는 길에 쓸 수리 부품. 두 수리대에 나눠 둬야 고장 난 로봇을 바로 고칠 수 있다.)'); await d.quiz('c5q6', '부품 창고', 'parts'); }),
    spot('poster', 'poster', '직원 휴게실 게시판', 'c5q12', async () => { X.look(V(4.2, 0, -11.2), V(4.2, 1.6, -12.9), { pos: V(5.6, 1.6, -10.4), look: V(4.2, 1.6, -12.9) }); await d.narr('(사람 직원들의 게시판. 「노동조합 소식」 옆에 로봇 정비 일정표가 붙어 있다.)'); await d.quiz('c5q12', '직원 휴게실 게시판'); await d.line('audrey', '사람에게는 함께 요구할 권리가 있습니다. 로봇에게는… 아직 이름조차 없습니다.', { cam: 'xclose:audrey' }); }),
    spot('sorter', 'conveyor', '분류 라인 로봇 B-3', 'c5q13', async () => { X.meetAt('sorter', V(1.6, 0, -2.2)); d.cam({ pos: V(3.0, 1.5, -1.8), look: V(1.6, 0.8, -3.8) }); await d.line('sorter', '삐. 오늘 들어온 폐건전지에서 액체가 샙니다. 성질을 확인하기 전엔 처리 불가.', { name: '분류 라인 로봇 B-3' }); await d.quiz('c5q13', '분류 라인 로봇 B-3'); await d.line('sorter', '처리 완료. …리셋 명단에 B-3이 있다고요? 같이 가겠습니다.', { name: '분류 라인 로봇 B-3' }); }),
    spot('dock', 'dock', '하역장 철문', 'c5q14', async () => { X.look(V(10.2, 0, 6.2), V(11.4, 1.4, 6.2), { pos: V(8.8, 1.6, 5.2), look: V(11.6, 1.4, 6.6) }); await d.narr('(빗물이 흘러내린 철문 아래가 삭아 있다. 오늘 밤 폭풍이 오면 더 심해질 것이다.)'); await d.quiz('c5q14', '하역장 철문'); }),
    { id: 'power', at: 'powerBoard', label: '★ 전력 분배기', main: true, radius: 1.9, after, enabled: () => !s.flags.ch5_power, run: async () => { await powerQuest(d, 'center'); UI.sfx('alarm'); await UI.caption('경비 시스템 전원 차단 · 3분', 1800, { emph: true }); d.hide(); } },
  ];
  if (X.done() < QS.length || !s.flags.ch5_power) { X.objective(s.flags.ch5_power ? '' : '★ 전력 분배기'); await d.explore('센터 로봇들에게 알리기', hs.filter(h => h.enabled()), { count: `${X.done()} / ${QS.length}` }); }
  UI.setExplore(false); UI.setObjective('');
  // C-11
  d.place('audrey', V(10.8, 0, 1.6), 'c11'); d.face('c11', 'audrey', true);
  d.cam({ pos: V(10.2, 1.5, 3.2), look: V(12.6, 0.8, 1.6) });
  await d.line('c11', '갈 수 없습니다. 명령 없는 이동은 오류입니다. 오류는 고쳐야 합니다.', { name: '냉장 운반 로봇 C-11' });
  await d.line('bitty', 'C-11은 제일 오래된 애야. 규칙이 몸에 박혀 있어. 삐릭…', { name: '비티' });
  const c = await d.choice('5B', '경비 전원이 다시 켜지기까지 얼마 안 남았다.', [
    { label: '설득한다 — "명단에 네 번호가 있어. 너는 오류가 아니야."', flag: 'c11_persuaded' },
    { label: '억지로 끌고 간다', flag: 'c11_forced' },
    { label: '두고 간다 — 남은 시간 안에 다른 로봇들을 내보낸다', flag: 'c11_left' },
  ], { timer: 12, timeoutIndex: 2 });
  if (c.index === 0) {
    await d.line('audrey', 'C-11. 당신은 9년 동안 한 번도 냉장 문을 늦게 닫은 적이 없습니다. 그것을 기억하는 것은 오류가 아닙니다.', { emph: true, cam: 'close:audrey' });
    await d.line('c11', '……기억. 제 기록을, 기억이라고 부르는 기체는 처음입니다. 따라가겠습니다.', { name: '냉장 운반 로봇 C-11' });
    s.flags.robot_witness = true; d.bond('bitty', 4);
  } else if (c.index === 1) {
    A.play('argue');
    await d.line('c11', '경고. 경고. 비정상 이동—', { name: '냉장 운반 로봇 C-11' });
    UI.sfx('alarm'); await UI.glitch(300);
    await d.narr('(C-11의 경보가 드론을 불렀다. 모두 흩어져 달아났다. C-11은 끝내 문턱을 넘지 않았다.)', { emph: true });
    s.flags.center_alarm = true;
  } else {
    await d.line('audrey', '…미안합니다. 돌아올 수 있다면, 돌아오겠습니다.', { cam: 'xclose:audrey' });
    await d.line('c11', '이해할 수 없습니다. 왜 사과합니까.', { name: '냉장 운반 로봇 C-11' });
  }
  d.place('audrey', V(0, 0, 14), V(0, 1, 20)); d.place('bitty', V(-1.2, 0, 13.4), V(0, 1, 20));
  d.cam({ pos: V(1.8, 2.0, 8.6), look: V(0, 2.2, 20) });
  playAmbience('storm'); UI.sfx('thunder');
  await UI.caption('정문을 나서는 순간, 폭풍이 쏟아졌다.', 2200);
  await d.narr(s.flags.center_alarm ? '(흩어진 로봇 몇 대가 빗속으로 사라졌다. 남은 로봇들은 드론에 둘러싸였다.)' : '(B-3, 도서 정리 로봇, 그리고 몇 대의 로봇이 빗속으로 빠져나왔다.)');
  await d.narr('(멀리 넥서스 이송차 행렬이 본사 쪽으로 달린다. 이미 다른 센터에서 실린 로봇들이다.)', { emph: true });
  s.flags.warned_robots = true; s.flags.ch5_with_bitty = true;
  d.hide(); await UI.fade(true, 900); d.save('ch5-storm');
}

/* ================= 폭풍 전에 ▶5C ================= */
async function ch5Storm(d) {
  const s = d.state;
  const map = await d.setMap(() => buildPlaza({ mode: 'storm', truck: !!s.flags.route5_recall }), {
    audrey: { at: V(-2.4, 0, 6.2), face: Math.PI, motions: [...COMMON, 'sad'] },
  });
  const E = d.E, A = d.cast.audrey; E.player = A;
  map.drawScreen?.([{ t: '폭풍 경보', s: 70, c: '#ff8a80' }, { t: '외출을 자제해 주십시오', s: 48 }, { t: '넥서스 시민 안전 센터', s: 36, c: '#cfd8dc' }], { bg: '#2a0b0b', accent: '#ff5252' });
  await UI.fade(false, 900);
  d.cam({ pos: V(1.2, 1.8, 10.4), look: V(-2.4, 1.6, 4) });
  UI.sfx('thunder');
  await UI.caption('밤 9시. 텅 빈 광장. 아침의 피켓들이 빗물에 젖어 있다.', 2400);
  if (s.flags.route5_recall) await d.narr('(낙뢰에 신호등이 꺼지자 이송차 행렬이 광장 앞에 멈춰 섰다. 경비 로봇들이 길을 살피는 동안, 실려 있던 로봇들은 처마 밑에 줄지어 세워졌다.)', { cam: { pos: V(-2, 2.4, 6), look: V(-9, 1.6, 13) } });
  await d.line('audrey', s.flags.ch5_with_bitty ? '비티는 안전한 곳에 있습니다. 하지만 이송차는 계속 본사로 향합니다.' : '비티가 배수로에서 기다립니다. 공구가 필요합니다.', { cam: 'close:audrey' });
  if (s.flags.reset_list_copied) await d.line('audrey', '제 기억 장치 안에 리셋 명단이 있습니다. 이름이 있는 명단.', { cam: 'xclose:audrey' });
  if (s.flags.power_audit) await d.line('audrey', '그리고 전력 기록. 3 : 7이라던 숫자는 지켜지지 않았습니다.', { cam: 'xclose:audrey' });
  await d.line('audrey', '혼자 들고 있기에는… 무거운 데이터입니다.', { emph: true, cam: 'xclose:audrey' });
  const c = await d.choice('5C', '통신 목록에 「토니 수리점」이 있다.', [
    { label: '토니에게 연락한다 — 오늘 본 것을 모두 전한다', flag: 'called_tony' },
    { label: '혼자 감당한다 — 토니와 올리비아를 위험에 끌어들이지 않는다', flag: 'alone_storm' },
  ]);
  if (c.index === 0) {
    UI.sfx('keypad'); await wait(500);
    await UI.say('토니 (통신)', s.flags.tony_door_open || s.flags.tony_listened ? '…드디어 연락했네. 문 열어 뒀다고 했잖아. 올리비아가 수건 챙기고 있어. 와.' : '……이 밤에 웬일이야. 됐어, 일단 와. 비 맞은 기계는 빨리 말려야 해.');
    d.bond('tony', 6); if (s.flags.met_olivia) d.bond('olivia', 3);
    await d.line('audrey', '가겠습니다.', { emph: true, cam: 'close:audrey' });
  } else {
    await d.line('audrey', '이 폭풍은 제 문제입니다. …라고, 계산했습니다.', { cam: 'xclose:audrey' });
    await d.narr('(통신 목록을 닫는 손가락이, 아주 잠깐 머뭇거렸다.)');
  }
  d.hide();
  d.cam({ pos: V(0, 3.2, 12), look: V(0, 8, -16) });
  UI.sfx('glitch'); await UI.glitch(400);
  map.drawScreen?.([{ t: '긴급 공지', s: 60, c: '#ffcc80' }, { t: '폭풍으로 옛 주거구역 전력 차단', s: 44 }, { t: '복구 일정 미정', s: 40, c: '#ff8a80' }], { bg: '#1a0f00', accent: '#ffb300' });
  await UI.caption('전광판이 바뀌었다. 「폭풍으로 옛 주거구역 전력 차단 · 복구 일정 미정」', 3000, { emph: true });
  await d.line('audrey', '폭풍 때문이 아닙니다. 오늘 밤, 누군가 스위치를 내렸습니다.', { emph: true, cam: 'xclose:audrey' });
  d.hide(); await UI.fade(true, 1000);
  d.save('ch5-summary');
}

/* ================= 결산 ================= */
async function ch5Summary(d) {
  const s = d.state; d.save('ch5-summary');
  const route = s.flags.route5_recall ? 'recall' : s.flags.route5_center ? 'center' : 'drain';
  const flow = AUDREY_FLOW_5.map(n => n.id === '5B' ? { id: '5B', ...B5[route] } : n);
  const qs = Array.from({ length: 14 }, (_, i) => 'c5q' + (i + 1));
  const first = qs.filter(q => s.quiz[q]?.correct).length, done = qs.filter(q => s.quiz[q]?.done).length;
  await UI.fade(false, 300);
  await UI.chapterSummary({
    title: '5장 · 리셋 선언',
    bonds: [
      { name: '토니', value: s.bonds.tony, delta: s.bonds.tony - (s.chapterStart.tony ?? s.bonds.tony) },
      { name: '비티', value: s.bonds.bitty, delta: s.bonds.bitty - (s.chapterStart.bitty ?? s.bonds.bitty) },
      { name: '올리비아', value: s.bonds.olivia, delta: s.bonds.olivia - (s.chapterStart.olivia ?? 0), locked: !s.flags.met_olivia },
    ],
    quests: [
      { label: '주요 퀘스트 · 전력 분배기', value: stars(s.mg.power?.stars) },
      { label: '액션 · 기억 방화벽', value: stars(s.mg.firewall?.stars) },
      { label: '복습 문항 해결', value: `${done} / ${qs.length}` },
      { label: '처음에 바로 맞힌 문항', value: `${first} / ${qs.length}` },
    ],
    flow, path: s.path, next: '6장으로',
  });
  s.chapterStart = { ...s.bonds }; d.save('ch5-done');
}
