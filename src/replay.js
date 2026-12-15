// 미니게임 다시 하기 — 한 인물의 이야기를 끝까지 마치면, 그 인물이 지나온 길과 지나친 갈래의 미니게임을 모두 다시 할 수 있음
// map: 3D 액션은 원래 장소와 인물을 다시 세워서 실행, 패널형은 그대로 실행
import { THREE } from './engine.js';
import { buildRecycleCenter, buildOldTown } from './maps.js';
import { buildFarmHall } from './maps3.js';
import { buildWorkshop, buildRooftop } from './maps4.js';
import { buildPlaza } from './maps5.js';
import { buildHall } from './maps8.js';
import { buildSchool, buildLab, buildVault } from './maps_r1.js';
import { buildHideout } from './maps9.js';
import { buildServerRoom } from './maps10.js';
import { buildArchive } from './maps3.js';
import { playSortLine } from './mg_sortline.js';
import { playGraph } from './mg_graph.js';
import { playHeatRun } from './mg_heatrun.js';
import { playDodge } from './mg_dodge.js';
import { playRatio } from './mg_ratio.js';
import { playInterview } from './mg_interview.js';
import { playRhythm } from './mg_rhythm.js';
import { playFirewall } from './mg_firewall.js';
import { playPower } from './mg_power.js';
import { playDrone } from './mg_drone.js';
import { playMemRun } from './mg_memrun.js';
import { playMemNet } from './mg_memnet.js';
import { playTestimony } from './mg_testimony.js';
import { playLoading } from './mg_loading.js';
import { playForklift } from './mg_forklift.js';
import { playCircuit } from './mg_circuit.js';
import { playScooter } from './mg_scooter.js';
import { playBattery } from './mg_battery.js';
import { playFactcheck } from './mg_factcheck.js';
import { playHandcar } from './mg_handcar.js';
import { playTower } from './mg_tower.js';
import { playChase } from './mg_chase.js';
import { playRecorder } from './mg_recorder.js';
import { playBreaker } from './mg_breaker.js';
import { playBoat } from './mg_boat.js';
import { playGenerator } from './mg_generator.js';
import { playLaser } from './mg_laser.js';
import { playCustoms } from './mg_customs.js';
import { playShred } from './mg_shred.js';
import { playProposal } from './mg_proposal.js';
import { playBlackout } from './mg_blackout.js';
import { playSnap } from './mg_snap.js';
import { playMapQuest } from './mg_mapquest.js';
import { playIcePush } from './mg_icepush.js';
import { playShadow } from './mg_shadow.js';
import { playPlant } from './mg_plant.js';
import { playCatch } from './mg_catch.js';
import { playTimeline } from './mg_timeline.js';
import { playFlash } from './mg_flash.js';
import { playPlane } from './mg_plane.js';
import { playDebate } from './mg_debate.js';
import { playMedia } from './mg_media.js';
import { playDrive } from './mg_drive.js';
import { playRoofRun } from './mg_roofrun.js';
import { playVent } from './mg_vent.js';
import { playMemory } from './mg_memory.js';
import { playSpeech } from './mg_speech.js';
import { playPhoto } from './mg_photo.js';
import { playBookclub } from './mg_bookclub.js';
import { playDodgeball } from './mg_dodgeball.js';
import { playAlleyRun } from './mg_alleyrun.js';
import { playIdiom } from './mg_idiom.js';
import { playPestGuard } from './mg_pestguard.js';
import { playCardNews } from './mg_cardnews.js';
import { playPoem } from './mg_poem.js';
import { playLanterns } from './mg_lanterns.js';
import { playAppeal } from './mg_appeal.js';
import { playStealth } from './mg_stealth.js';
import { playFloodCross } from './mg_floodcross.js';
import { playCircle6 } from './mg_circle6.js';
import { playFireStop } from './mg_firestop.js';
import { playCareer } from './mg_career.js';
import { playPlanes } from './mg_planes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = ['idle', 'walk', 'run', 'talk', 'yes', 'no', 'wave', 'point', 'think', 'sad', 'pickup', 'kneel'];
const who = (id, at, extra = {}) => ({ [id]: { at, face: Math.PI, motions: M, ...extra } });
const npc = (id, model, name, at) => ({ [id]: { model, name, at, face: Math.PI, motions: M } });
const bot = (id, name, tint, at) => ({ [id]: { robot: 'bitty', name, tint, at, face: Math.PI } });
const oldTown = mode => () => buildOldTown(mode ? { mode } : {});

// key: 저장 기록(s.mg)의 이름 · base: 같은 미니게임의 다른 갈래 · branch: 갈래 표시
export const REPLAY = {
  audrey: [
    { key: 'sortline', ch: 1, name: '분류 라인', music: 'game', play: () => playSortLine({}) },
    { key: 'graph', ch: 2, name: '그래프 조립', music: 'game', play: () => playGraph() },
    { key: 'heatrun', ch: 2, name: '폭염 수거 달리기', music: 'game', play: () => playHeatRun() },
    { key: 'dodge', ch: 3, name: '흔들리는 온실', music: 'tension', play: () => playDodge() },
    { key: 'ratio', id: 'ratio:qc', ch: 3, name: '부품 추적', branch: '품질 검사 라인', music: 'game', play: () => playRatio('qc') },
    { key: 'ratio', id: 'ratio:archive', ch: 3, name: '부품 추적', branch: '기록 보관소 잠입', music: 'game', play: () => playRatio('archive') },
    { key: 'interview', ch: 4, name: '마음을 여는 면담', music: 'game', play: () => playInterview() },
    { key: 'rhythm', ch: 4, name: '라디오 리듬 수리', play: () => playRhythm() },
    { key: 'firewall', ch: 5, name: '기억 방화벽', music: 'firewall', play: () => playFirewall() },
    { key: 'power', id: 'power:recall', ch: 5, name: '전력 분배기', branch: '회수 센터', music: 'game', play: () => playPower('recall') },
    { key: 'power', id: 'power:drain', ch: 5, name: '전력 분배기', branch: '지하 배수로', music: 'game', play: () => playPower('drain') },
    { key: 'power', id: 'power:center', ch: 5, name: '전력 분배기', branch: '밤의 순환센터', music: 'game', play: () => playPower('center') },
    { key: 'drone', ch: 6, name: '구조 드론', music: 'drone', map: oldTown('flood'), cast: who('audrey', V(-6, 0, 0)), play: d => playDrone(d.E) },
    { key: 'memrun', ch: 7, name: '기억 터널', music: 'memrun', play: () => playMemRun() },
    { key: 'memnet', ch: 7, name: '기억 조각 전개도', music: 'memspace', map: () => buildWorkshop({ mode: 'dawn' }), cast: who('audrey', V(0.6, 0, 2.0)), play: d => playMemNet(d.E) },
    { key: 'testimony', ch: 8, name: '증언 준비', music: 'rehearsal', play: () => playTestimony() },
  ],
  tony: [
    { key: 'loading', ch: 1, name: '적재 퍼즐', music: 'loading_t1', map: buildRecycleCenter, cast: who('tony', 'gate'), play: d => playLoading(d, { at: V(4, 0, 2.6) }) },
    { key: 'forklift', ch: 1, name: '마지막 지게차 운행', music: 'forklift_t1', map: buildRecycleCenter, cast: who('tony', 'gate'), play: d => playForklift(d, { driver: 'tony' }) },
    { key: 'circuit', ch: 2, name: '회로 수리', music: 'circuit_t2', play: () => playCircuit() },
    { key: 'scooter', ch: 2, name: '폭염 출장 수리', music: 'ride_t2', map: buildOldTown, cast: who('tony', 'tony'), play: d => playScooter(d, { rider: 'tony' }) },
    { key: 'battery', ch: 3, name: '야간 분류 라인', branch: '야간 일 수락', music: 'battery_t3', map: () => buildRecycleCenter({ mode: 'night' }), cast: who('tony', 'gate'), play: d => playBattery(d, { at: V(-1.0, 0, 1.4) }) },
    { key: 'factcheck', id: 'factcheck:company', ch: 3, name: '진짜와 가짜 가려내기', branch: '사내 방송', music: 'factcheck_t3', play: () => playFactcheck('company') },
    { key: 'factcheck', id: 'factcheck:hf', ch: 3, name: '진짜와 가짜 가려내기', branch: '휴먼 퍼스트', music: 'factcheck_t3', play: () => playFactcheck('hf') },
    { key: 'handcar', ch: 3, name: '폐선 터널 탈출', branch: '휴먼 퍼스트', music: 'handcar_t3', map: buildHideout, cast: who('tony', 'spawn'), play: d => playHandcar(d) },
    { key: 'tower', ch: 4, name: '하람 타워 모형 다시 쌓기', music: 'tower_t4', play: () => playTower() },
    { key: 'chase', ch: 4, name: '드론보다 먼저', music: 'chase_t4', map: oldTown('dusk'), cast: who('tony', V(-17, 0, 2.4)), play: d => playChase(d, { runner: 'tony' }) },
    { key: 'recorder', ch: 5, name: '엘라의 녹음기 살리기', music: 'rec_t5', play: () => playRecorder() },
    { key: 'breaker', ch: 5, name: '꺼지지 마', music: 'breaker_t5', map: oldTown('dusk'), cast: who('tony', V(-11.4, 0, 4.0)), play: d => playBreaker(d, { runner: 'tony' }) },
    { key: 'boat', ch: 6, name: '고무보트 구조대', music: 'boat_t6', map: oldTown('flood'),
      cast: { ...who('tony', V(-9, 0, 4.2)), ...npc('kid', 'npc3', '블록 가게 집 아이', V(-27, 0, -6.0)), ...npc('pharm', 'npc5', '약국 약사', V(-4.6, 0, -6.1)), ...npc('grocer', 'npc4', '골목 가게 사장님', V(9.5, 0, 6.0)), ...npc('kang', 'npc1', '강 씨', V(25.0, 0, 6.0)) },
      play: d => playBoat(d, { people: [{ id: 'kid', name: '블록 가게 집 아이', x: -27, z: -6.0 }, { id: 'pharm', name: '약국 약사', x: -4.6, z: -6.1 }, { id: 'grocer', name: '골목 가게 사장님', x: 9.5, z: 6.0 }, { id: 'kang', name: '강 씨', x: 25.0, z: 6.0 }] }) },
    { key: 'generator', ch: 6, name: '대피소 발전기 살리기', music: 'gen_t6', play: () => playGenerator() },
    { key: 'laser', ch: 7, name: '레이저 경비망', branch: '리셋 서버실', music: 'server_t7', map: buildServerRoom, cast: who('tony', 'spawn'), play: d => playLaser(d, { runner: 'tony' }) },
    { key: 'customs', id: 'customs:server', ch: 7, name: '송장·세관 서류 맞추기', branch: '리셋 서버실', music: 'customs_t7', play: () => playCustoms('server') },
    { key: 'customs', id: 'customs:archive', ch: 7, name: '송장·세관 서류 맞추기', branch: '기록 보관소', music: 'customs_t7', play: () => playCustoms('archive') },
    { key: 'shred', ch: 7, name: '파쇄 로봇보다 먼저', branch: '기록 보관소', music: 'shred_t7', map: buildArchive, cast: who('tony', 'spawn'), play: d => playShred(d, { runner: 'tony' }) },
    { key: 'proposal', ch: 8, name: '모두의 제안서', music: 'proposal_t8', play: () => playProposal() },
    { key: 'blackout', ch: 8, name: '어둠 속 배전반', music: 'blackout_t8', map: buildHall, cast: who('tony', 'tony'), play: d => playBlackout(d, { runner: 'tony' }) },
  ],
  olivia: [
    { key: 'snap', ch: 1, name: '등굣길 사진 수첩', music: 'snap_o1', map: buildOldTown, cast: who('olivia', V(-12, 0, 5.2), { name: '올리비아' }), play: d => playSnap(d, { runner: 'olivia' }) },
    { key: 'mapquest', ch: 1, name: '지속가능 지도 첫 장', music: 'map_o1', play: d => playMapQuest({ photos: d.state.photos || null }) },
    { key: 'icepush', ch: 2, name: '녹기 전에!', music: 'ice_o2', map: buildOldTown, cast: { ...who('olivia', V(10, 0, -3), { name: '올리비아' }), ...who('riam', V(11, 0, -3), { name: '리암' }) }, play: d => playIcePush(d, { runner: 'olivia', helper: 'riam' }) },
    { key: 'shadow', ch: 2, name: '한낮의 그림자 기록', music: 'shadow_o2', play: () => playShadow() },
    { key: 'plant', ch: 3, name: '수직농장 관찰 도감', music: 'plant_o3', play: () => playPlant() },
    { key: 'catch', ch: 3, name: '토마토를 받아라!', music: 'catch_o3', map: buildFarmHall, cast: { ...who('olivia', 'spawn', { name: '올리비아' }), ...who('riam', V(0.6, 0, -1.2), { name: '리암' }) }, play: d => playCatch(d, { runner: 'olivia', helper: 'riam' }) },
    { key: 'timeline', ch: 4, name: '동네 기억 연표', music: 'timeline_o4', play: () => playTimeline() },
    { key: 'flash', ch: 4, name: '번쩍! 드론의 눈을 가려라', music: 'flash_o4', map: oldTown('dusk'), cast: { ...who('olivia', V(-9, 0, 3.6), { name: '올리비아' }), ...who('audrey', V(-9, 0, 5.0), { name: 'AD-7' }) }, play: d => playFlash(d, { runner: 'olivia', fugitive: 'audrey' }) },
    { key: 'plane', ch: 5, name: '종이비행기 작전', music: 'plane_o5', map: () => buildPlaza({ liam: true }), cast: { ...who('olivia', V(1.4, 0, 14.6), { name: '올리비아' }), ...who('riam', V(0.4, 0, 13.4), { name: '리암' }) }, play: d => playPlane(d) },
    { key: 'debate', ch: 5, name: '반론 카드 준비', music: 'debate_o5', play: () => playDebate() },
    { key: 'media', id: 'media:car', ch: 6, name: '라디오와 전광판으로 리암 찾기', branch: '토니를 기다림', music: 'media_o6', play: () => playMedia('car') },
    { key: 'drive', ch: 6, name: '빗길 우회로', branch: '토니를 기다림', music: 'drive_o6', map: oldTown('flood'), cast: who('olivia', V(-6.4, 0, 3.4), { name: '올리비아' }), play: d => playDrive(d) },
    { key: 'media', id: 'media:roof', ch: 6, name: '휴대폰과 전광판으로 길 찾기', branch: '혼자 쫓아감', music: 'media_o6', play: () => playMedia('roof') },
    { key: 'roofrun', ch: 6, name: '옥상 건너기', branch: '혼자 쫓아감', music: 'roof_o6', map: () => buildRooftop({ towers: true, dark: true }), cast: who('olivia', 'spawn', { name: '올리비아' }), play: d => playRoofRun(d) },
    { key: 'vent', ch: 7, name: '환풍 통로', music: 'vent_o7', map: () => buildLab({ mode: 'night' }), cast: who('olivia', V(0.6, 0, 1.6), { name: '올리비아' }), play: d => playVent(d) },
    { key: 'memory', ch: 7, name: '도담의 기억 복원', music: 'memory_o7', play: () => playMemory() },
    { key: 'speech', ch: 8, name: '발언문 만들기', music: 'speech_o8', play: () => playSpeech() },
    { key: 'photo', ch: 8, name: '공청회 기록 사진', music: 'photo_o8', map: buildHall,
      cast: { ...who('olivia', 'olivia', { name: '올리비아' }), ...who('riam', V(0.2, 0, 14.6), { name: '리암' }), ...who('tony', 'tony', { name: '토니 삼촌' }), seo: { model: 'seo_ji_an', name: '서지안 박사', at: V(-3.0, 0, 15.2), face: Math.PI, motions: M }, ...npc('dogyeom', 'npc2', '도겸', V(-2.2, 0, 7.4)), ...npc('librarian', 'npc4', '사서', 'librarian'), ...npc('farmer', 'npc5', '도시 농부', 'farmer'), ...bot('ngo', '국제 구호 단체 홍보 로봇', 0.55, 'ngo'), ...bot('kids', '견학 안내 로봇', 0.08, 'kids') },
      play: d => playPhoto(d, { moments: [
        { id: 'farmer', label: '도시 농부가 새싹 화분을 나눠 준다', anim: 'wave' }, { id: 'librarian', label: '사서가 자료집을 건넨다', anim: 'talk' }, { id: 'kids', label: '견학 온 아이들이 안내 로봇과 손뼉을 마주친다', h: 1.0 },
        { id: 'tony', label: '삼촌이 호소문을 다시 읽는다', anim: 'think' }, { id: 'riam', label: '리암이 반 친구들을 보며 웃는다', anim: 'yes' }, { id: 'dogyeom', label: '도겸이 응원 현수막을 흔든다', anim: 'wave' },
        { id: 'ngo', label: '구호 단체 로봇이 대피소 사진을 보여 준다', h: 1.0 }, { id: 'seo', label: '서 박사가 연구 노트를 덮는다', anim: 'think' }] }) },
  ],
  riam: [
    { key: 'bookclub', ch: 1, name: '도서관 독서 토의', music: 'bookclub', play: () => playBookclub() },
    { key: 'dodgeball', ch: 1, name: '체육 시간 피구', map: () => buildSchool({ mode: 'dusk' }),
      cast: { ...who('riam', 'entrance'), ...npc('dogyeom', 'npc2', '도겸', V(6.4, 0, 13.1)), ...npc('hayun', 'npc3', '하윤', V(1.8, 0, 15)), ...npc('jiho', 'npc1', '반 친구 지호', V(11.2, 0, 15)) },
      play: d => playDodgeball(d, { center: V(6.4, 0, 15), throwers: ['dogyeom', 'hayun', 'jiho'] }) },
    { key: 'alleyrun', ch: 2, name: '골목 달리기 시합', map: buildOldTown, cast: { ...who('riam', V(-10, 0, 4)), ...who('olivia', V(-11, 0, 4.6), { name: '올리비아' }) }, play: d => playAlleyRun(d) },
    { key: 'idiom', ch: 2, name: '저녁 식탁의 관용어', music: 'idiom', play: () => playIdiom() },
    { key: 'pestguard', ch: 3, name: '스마트팜 지키기', map: buildFarmHall, cast: who('riam', 'spawn'),
      play: d => playPestGuard(d, { stand: V(-5, 0, 2.6), camPos: V(-2.6, 3.3, 7.2), camLook: V(-11.5, 1.2, -3.5), spawnBox: [-3, 3, -9, 1], slots: [V(-7.9, 1.4, -9), V(-7.9, 2.2, -5.4), V(-7.9, 1.0, -4.6), V(-7.9, 1.8, -1), V(-7.9, 1.2, 3), V(-11.4, 2.6, -1)] }) },
    { key: 'cardnews', id: 'cardnews:honest', ch: 3, name: '카드 뉴스 만들기', branch: '믿고 고백', music: 'card_r3', play: () => playCardNews('honest') },
    { key: 'cardnews', id: 'cardnews:nexus', ch: 3, name: '카드 뉴스 만들기', branch: '기억 삭제 요청', music: 'card_r3', play: () => playCardNews('nexus') },
    { key: 'poem', ch: 4, name: '엘라의 시와 9년 전 기사', music: 'poem_r4', play: () => playPoem() },
    { key: 'lanterns', ch: 4, name: '불빛 하나 켜 두기', map: buildRooftop, cast: who('riam', 'spawn'), play: d => playLanterns(d, { stand: V(-0.4, 0, -4.7) }) },
    { key: 'appeal', ch: 5, name: '토니의 호소문', music: 'appeal_r5', play: () => playAppeal() },
    { key: 'stealth', ch: 5, name: '광장 빠져나가기', music: 'stealth_r5', map: () => buildPlaza({ liam: true }), cast: who('riam', 'spawn'),
      play: d => playStealth(d, { start: V(8.3, 0, -13.6), exit: V(-25.5, 0, 15), packs: [V(-9, 0, -4), V(10, 0, 7.4), V(-12.5, 0, 5.4), V(11, 0, -4.5), V(-17, 0, -3), V(19, 0, 8), V(-2.5, 0, 9), V(0, 0, -5.5)] }) },
    { key: 'floodcross', ch: 6, name: '흙탕물 건너기', music: 'cross_r6', map: () => buildOldTown({ mode: 'flood', bike: true }), cast: who('riam', V(-28.4, 0, -5.0)), play: d => playFloodCross(d) },
    { key: 'circle6', id: 'circle6:area', ch: 6, name: '원형 위험 구역', branch: '운전자 돕기', music: 'circle_r6', play: () => playCircle6('area') },
    { key: 'circle6', id: 'circle6:gate', ch: 6, name: '원형 순찰 경로', branch: '혼자 회수 센터로', music: 'circle_r6', play: () => playCircle6('gate') },
    { key: 'circle6', id: 'circle6:wheel', ch: 6, name: '자전거 바퀴로 길 재기', branch: '올리비아에게 감', music: 'circle_r6', play: () => playCircle6('wheel') },
    { key: 'firestop', ch: 7, name: '불길 차단', map: buildVault, cast: who('riam', 'spawn'), play: d => playFireStop(d) },
    { key: 'career', ch: 8, name: '나는 무엇이 될 수 있을까', music: 'career_r8', play: () => playCareer() },
    { key: 'planes', ch: 8, name: '응원 비행기 받기', music: 'planes_r8', map: buildHall,
      cast: { ...who('riam', V(0.2, 0, 14.6)), ...npc('dogyeom', 'npc2', '도겸', V(-2.2, 0, 7.4)), ...npc('hayun', 'npc3', '하윤', V(0, 0, 7.4)), ...npc('jiho', 'npc1', '반 친구 지호', V(2.2, 0, 7.4)) },
      play: d => playPlanes(d, { throwers: ['dogyeom', 'hayun', 'jiho'] }) },
  ],
};
