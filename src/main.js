// 시작 화면 → 로그인 → 캐릭터 선택 → 이야기
import { Engine, IS_MOBILE, TOUCH, characterInfo, THREE } from './engine.js';
import * as UI from './ui.js';
import { Director } from './director.js';
import { runAudrey } from './story_audrey.js';
import { runRiam } from './story_riam.js';
import { runTony } from './story_tony.js';
import { runOlivia } from './story_olivia.js';
import { playIcePush } from './mg_icepush.js';
import { playShadow } from './mg_shadow.js';
import { playCatch } from './mg_catch.js';
import { playPlant } from './mg_plant.js';
import { playFlash } from './mg_flash.js';
import { playTimeline } from './mg_timeline.js';
import { playPlane } from './mg_plane.js';
import { playDebate } from './mg_debate.js';
import { playMedia } from './mg_media.js';
import { playDrive } from './mg_drive.js';
import { playRoofRun } from './mg_roofrun.js';
import { playVent } from './mg_vent.js';
import { playMemory } from './mg_memory.js';
import { playSpeech } from './mg_speech.js';
import { playPhoto } from './mg_photo.js';
import { playSnap } from './mg_snap.js';
import { playMapQuest } from './mg_mapquest.js';
import { playLoading } from './mg_loading.js';
import { playForklift } from './mg_forklift.js';
import { playCircuit } from './mg_circuit.js';
import { playScooter } from './mg_scooter.js';
import { playFactcheck } from './mg_factcheck.js';
import { playBattery } from './mg_battery.js';
import { playHandcar } from './mg_handcar.js';
import { playTower } from './mg_tower.js';
import { playChase } from './mg_chase.js';
import { playRecorder } from './mg_recorder.js';
import { playBreaker } from './mg_breaker.js';
import { playBoat } from './mg_boat.js';
import { playGenerator } from './mg_generator.js';
import { playLaser } from './mg_laser.js';
import { playShred } from './mg_shred.js';
import { playCustoms } from './mg_customs.js';
import { playProposal } from './mg_proposal.js';
import { playBlackout } from './mg_blackout.js';
import { playBookclub } from './mg_bookclub.js';
import { playIdiom } from './mg_idiom.js';
import { playCardNews } from './mg_cardnews.js';
import { playPoem } from './mg_poem.js';
import { playDodgeball } from './mg_dodgeball.js';
import { playAlleyRun } from './mg_alleyrun.js';
import { playPestGuard } from './mg_pestguard.js';
import { playLanterns } from './mg_lanterns.js';
import { playAppeal } from './mg_appeal.js';
import { playStealth } from './mg_stealth.js';
import { playFloodCross } from './mg_floodcross.js';
import { playCircle6 } from './mg_circle6.js';
import { playFireStop } from './mg_firestop.js';
import { playCareer } from './mg_career.js';
import { playPlanes } from './mg_planes.js';
import { playIntro } from './intro.js';
import { loginPanel, teacherDash } from './account.js';
import { REPLAY } from './replay.js';
import { replayEnding as endAudrey, ENDINGS as AUD_END } from './story_audrey8.js';
import { replayEnding as endTony, TONY_ENDINGS } from './story_tony8.js';
import { replayEnding as endRiam, RIAM_ENDINGS } from './story_riam.js';
import { replayEnding as endOlivia, OLIVIA_ENDINGS } from './story_olivia8.js';
import { withMusic } from './audio.js';
import { playHeatRun } from './mg_heatrun.js';
import { playPower } from './mg_power.js';
import { playFirewall } from './mg_firewall.js';
import { playDrone } from './mg_drone.js';
import { playMemNet } from './mg_memnet.js';
import { playTestimony } from './mg_testimony.js';
import { playMemRun } from './mg_memrun.js';
import { playDodge } from './mg_dodge.js';
import { playRhythm } from './mg_rhythm.js';
import { playInterview } from './mg_interview.js';

const B = window.NH_BRIDGE || null; // 구글 시트(Apps Script)에서 실행될 때 주어짐
const LOCAL_KEY = 'nh-save-v1';
const blank = () => ({ v: 1, chars: {} });
const blankChar = () => ({ scene: 'opening', flags: {}, bonds: null, path: {}, quiz: {}, answers: {}, mg: {} });
// 한 번이라도 이야기를 끝까지 마쳤는지 (마지막 장을 다시 하거나 처음부터 다시 해도 남음)
const isCleared = (sv, ST) => !!(sv && (sv.cleared || sv.endingsSeen?.length || (ST && sv.scene === ST.last)));
// 미니게임 최고 별 기록 (s.mg는 이야기 진행용이라 처음부터 다시 하면 지워지므로 따로 모아 둠)
const bestOf = sv => { const b = { ...(sv?.mgBest || {}) }; for (const [k, v] of Object.entries(sv?.mg || {})) { const st = typeof v === 'object' ? v?.stars : 0; if (st) b[k] = Math.max(b[k] || 0, st); } return b; };

let profile = { name: '체험 학생', id: null }, saveData = blank();
let outbox = []; // 아직 시트로 못 보낸 오답 기록

async function loadSave() {
  if (B) return;
  try { saveData = JSON.parse(localStorage.getItem(LOCAL_KEY)) || blank(); } catch { saveData = blank(); }
}
let saveTimer = 0, sending = false;
const obKey = () => 'nh-outbox-' + profile.id;
// 미니게임 이름·장 정보를 저장 기록에 함께 실어 보냄 (새 장이 생겨도 Apps Script를 고칠 필요 없음)
const MG_META = { icepush: ['녹기 전에! (올리비아)', 2], shadow: ['한낮의 그림자 기록 (올리비아)', 2], catch: ['토마토를 받아라! (올리비아)', 3], plant: ['수직농장 관찰 도감 (올리비아)', 3], flash: ['번쩍! 드론의 눈을 가려라 (올리비아)', 4], timeline: ['동네 기억 연표 (올리비아)', 4], plane: ['종이비행기 작전 (올리비아)', 5], debate: ['반론 카드 준비 (올리비아)', 5], media: ['리암의 위치 찾기 (올리비아)', 6], drive: ['빗길 우회로 (올리비아)', 6], roofrun: ['옥상 건너기 (올리비아)', 6], vent: ['환풍 통로 (올리비아)', 7], memory: ['도담의 기억 복원 (올리비아)', 7], speech: ['발언문 만들기 (올리비아)', 8], photo: ['공청회 기록 사진 (올리비아)', 8], sortline: ['분류 라인', 1], graph: ['그래프 조립', 2], heatrun: ['폭염 수거 달리기', 2], ratio: ['부품 추적', 3], dodge: ['흔들리는 온실', 3], interview: ['마음을 여는 면담', 4], rhythm: ['라디오 리듬 수리', 4], power: ['전력 분배기', 5], firewall: ['기억 방화벽', 5], drone: ['구조 드론', 6], memnet: ['기억 조각 전개도', 7], memrun: ['기억 터널', 7], testimony: ['증언 준비', 8], bookclub: ['도서관 독서 토의 (리암)', 1], idiom: ['저녁 식탁의 관용어 (리암)', 2], cardnews: ['카드 뉴스 만들기 (리암)', 3], poem: ['엘라의 시와 9년 전 기사 (리암)', 4], dodgeball: ['체육 시간 피구 (리암)', 1], alleyrun: ['골목 달리기 시합 (리암)', 2], pestguard: ['스마트팜 지키기 (리암)', 3], lanterns: ['불빛 하나 켜 두기 (리암)', 4], appeal: ['토니의 호소문 (리암)', 5], stealth: ['광장 빠져나가기 (리암)', 5], floodcross: ['흙탕물 건너기 (리암)', 6], circle6: ['원의 둘레와 넓이 (리암)', 6], firestop: ['불길 차단 (리암)', 7], loading: ['적재 퍼즐 (토니)', 1], forklift: ['마지막 지게차 운행 (토니)', 1], circuit: ['회로 수리 (토니)', 2], scooter: ['폭염 출장 수리 (토니)', 2], factcheck: ['진짜와 가짜 가려내기 (토니)', 3], battery: ['야간 분류 라인 (토니)', 3], handcar: ['폐선 터널 탈출 (토니)', 3], tower: ['하람 타워 모형 다시 쌓기 (토니)', 4], chase: ['드론보다 먼저 (토니)', 4], recorder: ['엘라의 녹음기 살리기 (토니)', 5], breaker: ['꺼지지 마 (토니)', 5], boat: ['고무보트 구조대 (토니)', 6], generator: ['대피소 발전기 살리기 (토니)', 6], laser: ['레이저 경비망 (토니)', 7], shred: ['파쇄 로봇보다 먼저 (토니)', 7], customs: ['송장·세관 서류 맞추기 (토니)', 7], proposal: ['모두의 제안서 (토니)', 8], snap: ['등굣길 사진 수첩 (올리비아)', 1], mapquest: ['지속가능 지도 첫 장 (올리비아)', 1], blackout: ['어둠 속 배전반 (토니)', 8], career: ['나는 무엇이 될 수 있을까 (리암)', 8], planes: ['응원 비행기 받기 (리암)', 8] };
function tagMg(o) { if (!o || typeof o !== 'object') return; if (o.mg && typeof o.mg === 'object') for (const k in o.mg) { const m = MG_META[k]; if (m && o.mg[k] && typeof o.mg[k] === 'object') { o.mg[k].name = m[0]; o.mg[k].ch = m[1]; } } for (const k in o) if (o[k] && typeof o[k] === 'object' && k !== 'mg') tagMg(o[k]); }
// 저장: 기기에는 바로, 구글 시트에는 학생 한 명당 20초에 한 번까지만 보냄 (한 반이 동시에 해도 시트가 버티게)
// 실패하면 잠시 뒤 저절로 다시 보냄. 장 끝·저장하고 나가기 때는 바로 보냄(flushSave).
const SEND_GAP = 20000; let lastSent = 0, sendFails = 0;
async function doSave(force = false) {
  tagMg(saveData); saveData.savedAt = Date.now();
  const json = JSON.stringify(saveData);
  try { localStorage.setItem(profile.id ? LOCAL_KEY + '-' + profile.id : LOCAL_KEY, json); if (profile.id) localStorage.setItem(obKey(), JSON.stringify(outbox)); } catch {}
  if (!(B && profile.kind === 'student')) return true;
  const wait = lastSent + SEND_GAP - Date.now();
  if (!force && wait > 0) { clearTimeout(saveTimer); saveTimer = setTimeout(() => doSave(), wait + Math.random() * 3000); return true; }
  if (sending) { persist(); return false; }
  sending = true; const n = Math.min(outbox.length, 150);
  try {
    await B.call('saveGame', profile.code, profile.no, profile.pw, json, JSON.stringify(outbox.slice(0, n)));
    outbox.splice(0, n); try { localStorage.setItem(obKey(), JSON.stringify(outbox)); } catch {}
    lastSent = Date.now(); sendFails = 0; return true;
  } catch {
    sendFails++; clearTimeout(saveTimer);
    saveTimer = setTimeout(() => doSave(true), Math.min(90000, 12000 * sendFails) + Math.random() * 8000);
    if (sendFails >= 2) UI.toast('저장이 잠시 늦어지고 있어요. 기기에는 저장돼 있고, 곧 다시 보낼게요.', 'down', 3500);
    return false;
  }
  finally { sending = false; }
}
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => doSave(), 400);
}
// 지금 바로 저장 (보내는 중이면 끝날 때까지 기다렸다가 한 번 더)
async function flushSave() {
  clearTimeout(saveTimer);
  for (let i = 0; i < 60 && sending; i++) await new Promise(r => setTimeout(r, 150));
  return doSave(true);
}
// 창을 닫거나 다른 앱으로 갈 때 아직 안 보낸 기록이 있으면 보내 봄
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && B && profile.kind === 'student' && saveData.savedAt > lastSent) doSave(true); });

import { playMusic } from './audio.js';
function titleScreen() {
  playMusic('theme');
  return new Promise(res => {
    const t = UI.h('div', 'title'); document.body.appendChild(t);
    t.innerHTML = `
      <div class="tbg"></div>
      <div class="tcard">
        <small>6학년 전 과목 복습 · 선택형 스토리 게임</small>
        <h1>뉴하람 시</h1>
        <p class="tsub">2070년대, 사람과 휴머노이드가 함께 사는 도시.<br>당신의 선택이 네 사람의 내일을 바꿉니다.</p>
        <div id="lhost"></div>
        <button class="tlink" id="worldBtn">뉴하람 시는 어떤 곳일까? (세계관 보기)</button>
        <p class="tkeys">${TOUCH.on ? '왼쪽 조이스틱으로 이동 · 오른쪽 화면을 끌어 시점 돌리기 · [조사] 버튼' : 'WASD·방향키 이동 · Shift 달리기 · 마우스 끌기 시점 · E/스페이스 조사·대사 넘기기'}</p>
      </div>`;
    t.querySelector('#worldBtn').onclick = () => playIntro();
    loginPanel(t.querySelector('#lhost')).then(async r => {
      if (r.kind === 'student') {
        profile = { kind: 'student', id: r.code + '-' + r.no, code: r.code, no: r.no, pw: r.pw, name: r.name };
        try { saveData = r.save ? JSON.parse(r.save) : blank(); } catch { saveData = blank(); }
        // 시트로 미처 못 보낸 더 새로운 기록이 이 기기에 있으면 그걸 이어서 씀 (다음 저장 때 시트로 감)
        try { const loc = JSON.parse(localStorage.getItem(LOCAL_KEY + '-' + profile.id) || 'null'); if (loc && (loc.savedAt || 0) > (saveData.savedAt || 0)) { saveData = loc; setTimeout(() => doSave(true), 3000); } } catch {}
        try { outbox = JSON.parse(localStorage.getItem(obKey()) || '[]'); } catch { outbox = []; }
        t.remove(); res(); return;
      }
      if (r.kind === 'teacher') {
        t.remove();
        const go = await teacherDash(r);
        if (go === 'logout') { res(titleScreen()); return; }
        profile = { kind: 'guest', name: r.name + ' 선생님', id: null };
        try { saveData = JSON.parse(localStorage.getItem(LOCAL_KEY)) || blank(); } catch { saveData = blank(); }
        res(); return;
      }
      t.remove(); res();
    });
  });
}

const CHARS = [
  { id: 'audrey', name: '오드리', role: '신형 노동 안드로이드', q: '내가 느끼는 이것은 감정일까, 오류일까?', ready: true },
  { id: 'tony', name: '토니', role: '올리비아의 삼촌, 수리공', q: '내가 미워한 건 기계였을까?', ready: true },
  { id: 'olivia', name: '올리비아', role: '14살, 기록하는 아이', q: '사람과 로봇의 우정도 진짜일까?', ready: true },
  { id: 'riam', name: '리암', role: '정체를 숨긴 안드로이드 학생', q: '시켜서 하는 친절도 진짜 친절일까?', ready: true },
];
const CHAPTERS = [{ scene: 'opening', label: '오프닝' }, { scene: 'ch1-start', label: '1장' }, { scene: 'ch2-start', label: '2장' }, { scene: 'ch3-start', label: '3장' }, { scene: 'ch4-start', label: '4장' }, { scene: 'ch5-start', label: '5장' }, { scene: 'ch6-start', label: '6장' }, { scene: 'ch7-start', label: '7장' }, { scene: 'ch8-start', label: '8장' }];
// 캐릭터마다 체험 모드 장 목록·마지막 장면·다시 하기
const STORY = {
  olivia: { chapters: () => [{ scene: 'opening', label: '오프닝' }, { scene: 'ch1-start', label: '1장' }, { scene: 'ch2-start', label: '2장' }, { scene: 'ch3-start', label: '3장' }, { scene: 'ch4-start', label: '4장' }, { scene: 'ch5-start', label: '5장' }, { scene: 'ch6-start', label: '6장' }, { scene: 'ch7-start', label: '7장' }, { scene: 'ch8-start', label: '8장' }], last: 'ch8-done', doneMsg: '올리비아의 이야기를 끝까지 마쳤어요! 다른 선택으로 다른 결말도 찾아보세요', replay: { scene: 'ch8-start', label: '8장 다시 하기 (다른 결말)' } },
  tony: { chapters: () => [{ scene: 'opening', label: '오프닝' }, { scene: 'ch1-start', label: '1장' }, { scene: 'ch2-start', label: '2장' }, { scene: 'ch3-start', label: '3장' }, { scene: 'ch4-start', label: '4장' }, { scene: 'ch5-start', label: '5장' }, { scene: 'ch6-start', label: '6장' }, { scene: 'ch7-start', label: '7장' }, { scene: 'ch8-start', label: '8장' }], last: 'ch8-done', doneMsg: '토니의 이야기를 끝까지 마쳤어요', replay: { scene: 'ch8-start', label: '8장 다시 하기 (다른 결말 보기)' } },
  audrey: { chapters: () => CHAPTERS, last: 'ch8-done', doneMsg: '오드리의 이야기를 모두 마쳤어요', replay: { scene: 'ch8-start', label: '8장 다시 하기 (다른 결말 보기)' } },
  riam: { chapters: () => [{ scene: 'opening', label: '오프닝' }, { scene: 'ch1-start', label: '1장' }, { scene: 'ch2-start', label: '2장' }, { scene: 'ch3-start', label: '3장' }, { scene: 'ch4-start', label: '4장' }, { scene: 'ch5-start', label: '5장' }, { scene: 'ch6-start', label: '6장' }, { scene: 'ch7-start', label: '7장' }, { scene: 'ch8-start', label: '8장' }], last: 'ch8-done', doneMsg: '리암의 이야기를 끝까지 마쳤어요! 다른 선택으로 다른 결말도 찾아보세요', replay: { scene: 'ch8-start', label: '8장 다시 하기 (다른 결말)' } },
};
function selectScreen() {
  return new Promise(res => {
    const t = UI.h('div', 'select'); document.body.appendChild(t);
    t.innerHTML = `<h2>${UI.esc(profile.name)}, 누구의 이야기를 따라갈까요?</h2>
      <div class="chars">${CHARS.map(c => {
        const sv = saveData.chars[c.id];
        const sc = sv?.scene || 'opening'; const chn = sc === 'done' ? 1 : +(sc.match(/^ch(\d)/)?.[1] || 0);
        const prog = !sv || sc === 'opening' ? '처음부터' : sc === 'done' ? '2장 시작하기' : /done$/.test(sc) ? `${chn}장 완료` : `${chn || 1}장 이어서 하기`;
        return `<button class="char ${c.ready ? '' : 'locked'}" data-id="${c.id}" ${c.ready ? '' : 'disabled'}>
          <span class="cn">${c.name}</span><span class="cr">${c.role}</span><span class="cq">“${c.q}”</span>
          <span class="cp">${c.ready ? prog : '준비 중'}</span></button>`; }).join('')}</div>
      <p class="snote">네 사람의 이야기를 모두 보면 숨겨진 결말이 열려요.</p>`;
    t.querySelectorAll('.char:not(.locked)').forEach(b => b.onclick = async () => {
      const id = b.dataset.id; const sv = saveData.chars[id];
      let fresh = !sv;
      const ST = STORY[id] || STORY.audrey;
      if (!profile.id && STORY[id]) {
        // 체험 모드: 장을 골라서 들어가기
        const pick = await new Promise(r => {
          const box = UI.h('div', 'resume');
          const cont = sv && sv.scene !== 'opening' && sv.scene !== ST.last;
          box.innerHTML = `<div class="rcard"><b>체험 모드 · 어디서부터 볼까요?</b><div class="rbtns">${cont ? '<button class="btn" data-s="">이어서 하기</button>' : ''}${ST.chapters().map(c => `<button class="btn ghost" data-s="${c.scene}">${c.label}</button>`).join('')}</div>${sv && isCleared(sv, ST) ? '<div class="rbtns rextra"><button class="btn ghost" data-s="@mg">🎮 미니게임 다시 하기</button><button class="btn ghost" data-s="@end">🎬 본 결말 다시 보기</button></div>' : ''}<button class="btn ghost rclose" data-x="1">돌아가기</button></div>`;
          t.appendChild(box);
          box.querySelectorAll('button').forEach(x => x.onclick = () => { UI.sfx('ok'); box.remove(); r(x.dataset.x ? null : x.dataset.s); });
        });
        if (pick === null) return;
        if (pick === '@mg' || pick === '@end') { t.remove(); res({ id, action: pick === '@mg' ? 'mg' : 'end' }); return; }
        if (pick) { const c = blankChar(); c.scene = pick; if (pick !== 'opening') c.flags.introSeen = true; c.chapterStart = {}; if (sv) { c.cleared = isCleared(sv, ST); c.endingsSeen = sv.endingsSeen || []; c.mgBest = bestOf(sv); } saveData.chars[id] = c; }
        t.remove(); res({ id }); return;
      }
      if (sv && sv.scene !== 'opening') {
        fresh = await new Promise(r => {
          const box = UI.h('div', 'resume');
          const last = sv.scene === ST.last;
          const extra = isCleared(sv, ST) ? `<div class="rbtns rextra"><button class="btn ghost" data-f="3">🎮 미니게임 다시 하기</button><button class="btn ghost" data-f="4">🎬 본 결말 다시 보기</button></div>` : '';
          box.innerHTML = `<div class="rcard"><b>${last ? ST.doneMsg : sv.scene === 'done' ? '1장을 마쳤어요' : '저장된 기록이 있어요'}</b><div class="rbtns">${last ? `<button class="btn" data-f="2">${ST.replay.label}</button>` : `<button class="btn" data-f="0">${sv.scene === 'done' ? '2장 시작하기' : '이어서 하기'}</button>`}<button class="btn ghost" data-f="1">처음부터 다시 하기</button></div>${extra}<p class="rnote">${isCleared(sv, ST) ? '처음부터 다시 해도 본 결말과 미니게임 기록은 남아요.' : '이야기를 끝까지 마치면 미니게임 다시 하기와 결말 다시 보기가 열려요.'}</p><button class="btn ghost rclose" data-f="9">돌아가기</button></div>`;
          t.appendChild(box);
          box.querySelectorAll('button').forEach(x => x.onclick = () => { box.remove(); const f = x.dataset.f; if (f === '2') { sv.scene = ST.replay.scene; sv.chapterStart = { ...sv.bonds }; } r(f === '1' ? true : f === '3' || f === '4' || f === '9' ? f : false); });
        });
        if (fresh === '9') return;
        if (fresh === '3' || fresh === '4') { t.remove(); res({ id, action: fresh === '3' ? 'mg' : 'end' }); return; }
      }
      if (fresh) { const keep = sv ? { cleared: isCleared(sv, ST), endingsSeen: sv.endingsSeen || [], mgBest: bestOf(sv), moveHint: !!sv.flags?.moveHint } : null; const c = blankChar(); if (keep) { c.cleared = keep.cleared; c.endingsSeen = keep.endingsSeen; c.mgBest = keep.mgBest; c.flags.moveHint = keep.moveHint; } saveData.chars[id] = c; }
      t.remove(); res({ id });
    });
  });
}

async function boot() {
  const canvas = document.getElementById('c');
  let engine;
  try { engine = new Engine(canvas); } catch (e) {
    let gl2 = false; try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (_) {}
    const chrome = /Chrome\//.test(navigator.userAgent) && !/Edg\//.test(navigator.userAgent);
    document.body.innerHTML = gl2
      ? `<div class="fatal"><h2>게임을 여는 중 문제가 생겼어요</h2><p>새로고침(F5) 해 보고, 그래도 안 되면 선생님께 아래 내용을 알려 주세요.</p><p class="fcode">${String(e && e.message || e).replace(/</g, '&lt;').slice(0, 200)}</p></div>`
      : `<div class="fatal"><h2>이 브라우저에서 3D 그래픽(WebGL)이 꺼져 있어요</h2>${chrome ? '<ol><li>주소창에 <b>chrome://settings/system</b> 을 입력해요.</li><li><b>「가능한 경우 그래픽 가속 사용」</b>을 켜요.</li><li><b>다시 시작</b> 버튼을 눌러 크롬을 다시 열어요.</li></ol><p>그래도 안 되면 마이크로소프트 엣지나 웨일 브라우저로 열어 보세요.</p>' : '<p>브라우저 설정에서 하드웨어(그래픽) 가속을 켜고 다시 열어 보세요. 그래도 안 되면 다른 브라우저로 열어 보세요.</p>'}</div>`;
    return;
  }
  UI.mountUI(engine);
  window.__NH = Object.assign(window.__NH || {}, { engine, UI, mg: { heatrun: playHeatRun, dodge: playDodge, rhythm: playRhythm, interview: playInterview, power: playPower, firewall: playFirewall, drone: () => playDrone(engine), memnet: () => playMemNet(engine), memrun: playMemRun, testimony: playTestimony, bookclub: playBookclub, idiom: playIdiom, cardnews: playCardNews, poem: playPoem, dodgeball: o => playDodgeball(window.__NH.d, o), alleyrun: () => playAlleyRun(window.__NH.d), pestguard: o => playPestGuard(window.__NH.d, o), lanterns: o => playLanterns(window.__NH.d, o), appeal: playAppeal, stealth: o => playStealth(window.__NH.d, o), floodcross: () => playFloodCross(window.__NH.d), circle6: v => playCircle6(v), firestop: () => playFireStop(window.__NH.d), career: () => playCareer(), planes: () => playPlanes(window.__NH.d, { throwers: ['dogyeom', 'hayun', 'jiho'] }), loading: () => playLoading(window.__NH.d, { at: new THREE.Vector3(4, 0, 2.6) }), forklift: () => playForklift(window.__NH.d, { driver: 'tony' }), circuit: () => playCircuit(), scooter: () => playScooter(window.__NH.d, { rider: 'tony' }), factcheck: v => playFactcheck(v || 'company'), battery: () => playBattery(window.__NH.d, { at: new THREE.Vector3(-1, 0, 1.4) }), handcar: () => playHandcar(window.__NH.d), tower: () => playTower(), chase: () => playChase(window.__NH.d, { runner: 'tony' }), recorder: () => playRecorder(), breaker: () => playBreaker(window.__NH.d, { runner: 'tony' }), boat: () => { const d = window.__NH.d; const P = [['kid', '블록 가게 집 아이', -27, -6.0], ['pharm', '약국 약사', -4.6, -6.1], ['grocer', '골목 가게 사장님', 9.5, 6.0], ['kang', '강 씨', 25.0, 6.0]].filter(p => d.cast[p[0]]).map(([id, name, x, z]) => ({ id, name, x, z })); return playBoat(d, { people: P }); }, generator: () => playGenerator(), laser: () => playLaser(window.__NH.d, { runner: 'tony' }), shred: () => playShred(window.__NH.d, { runner: 'tony' }), customs: v => playCustoms(v || 'server'), proposal: () => playProposal(), snap: () => playSnap(window.__NH.d, { runner: 'olivia' }), mapquest: () => playMapQuest({}), icepush: () => playIcePush(window.__NH.d, { runner: 'olivia', helper: 'riam' }), shadow: () => playShadow(), catch: () => playCatch(window.__NH.d, { runner: 'olivia', helper: 'riam' }), plant: () => playPlant(), flash: () => playFlash(window.__NH.d, { runner: 'olivia', fugitive: 'audrey' }), timeline: () => playTimeline(), plane: () => playPlane(window.__NH.d, { runner: 'olivia', liam: 'riam' }), debate: () => playDebate(), media: v => playMedia(v || 'car'), drive: () => playDrive(window.__NH.d), roofrun: () => playRoofRun(window.__NH.d), vent: () => playVent(window.__NH.d), memory: () => playMemory(), speech: () => playSpeech(), photo: () => playPhoto(window.__NH.d, { moments: ['farmer','librarian','tony','riam','dogyeom','seo'].map(id => ({ id, label: id })) }), blackout: () => playBlackout(window.__NH.d, { runner: 'tony' }) } });
  await loadSave();
  // 인물 목록 미리 받기 (작음)
  characterInfo().catch(() => {});
  await titleScreen();
  const blankMap = () => engine.setMap({ group: new THREE.Group(), colliders: [], bounds: [-1, 1, -1, 1], points: {} });
  const RUN = { audrey: runAudrey, riam: runRiam, tony: runTony, olivia: runOlivia };
  for (;;) {
    const pick = await selectScreen();
    const id = pick.id;
    if (pick.action === 'mg') { await replayMenu(engine, id); blankMap(); continue; }
    if (pick.action === 'end') { await endingMenu(engine, id); blankMap(); continue; }
    const state = saveData.chars[id];
    const d = new Director(engine, state, () => persist());
    d.onWrong = w => { if (profile.kind === 'student') { outbox.push({ ...w, char: id }); if (outbox.length > 400) outbox.splice(0, outbox.length - 400); } };
    window.__NH.d = d;
    const hintHook = moveHintHook(engine, state);
    let exitNow; const exitP = new Promise(r => { exitNow = r; });
    window.__NH.exitStory = exitNow;
    try {
      const out = await Promise.race([RUN[id](d), exitP]);
      if (out === 'EXIT') { d.dead = true; cleanupAfterExit(engine); }
    } catch (e) {
      console.error(e); UI.loading(false);
      UI.openModal(`<h2>문제가 생겼어요</h2><p>${UI.esc(e.message || e)}</p><p>기록은 마지막 장면까지 저장되어 있어요. 다시 시작하면 이어서 할 수 있어요.</p><button class="btn" onclick="location.reload()">다시 시작</button>`, 'small');
      return;
    } finally { engine.hooks.delete(hintHook); window.__NH.exitStory = null; }
    if (state.scene === STORY[id]?.last) state.cleared = true;
    state.mgBest = bestOf(state);
    persist();
    blankMap();
    UI.setObjective('');
  }
}

// ---------- 처음 움직일 때 조작 안내 (인물마다 한 번) ----------
function moveHintHook(engine, state) {
  const hook = () => {
    if (state.flags?.moveHint || engine.mode !== 'follow' || !engine.player || engine.frozenPlayer) return;
    state.flags.moveHint = true; persist();
    UI.moveHint();
  };
  engine.hooks.add(hook); return hook;
}

// ---------- 저장하고 나가기 ----------
window.__NH = window.__NH || {};
window.__NH.saveExit = async () => {
  if (document.querySelector('.mg')) { UI.toast('미니게임을 마친 다음에 나갈 수 있어요.', 'down', 2600); return false; }
  if (!window.__NH.exitStory) { UI.toast('지금은 이야기 밖이에요.', '', 2000); return false; }
  UI.loading(true, '저장하는 중');
  const d = window.__NH.d; if (d?.state) { d.state.mgBest = bestOf(d.state); }
  const ok = await flushSave();
  UI.loading(false);
  if (!ok) { UI.toast('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'down', 3500); return false; }
  UI.toast('저장했어요. 다음에 마지막 장면부터 이어서 할 수 있어요.', '', 3000);
  window.__NH.exitStory?.('EXIT');
  return true;
};
function cleanupAfterExit(engine) {
  UI.hideDialog(); UI.closeModal(); UI.setExplore(false); UI.setObjective('');
  document.querySelector('#choices')?.classList.remove('show');
  ['#caption', '#card'].forEach(q => document.querySelector(q)?.classList.remove('show'));
  UI.fade(false, 300);
  engine.hooks.clear(); engine.player = null; engine.mode = 'shot'; engine.frozenPlayer = true;
  playMusic('theme', { fade: 800 });
}

// ---------- 미니게임 다시 하기 ----------
const CH_NAME = n => n ? `${n}장` : '';
function pickFrom(title, html) {
  return new Promise(res => {
    const box = UI.h('div', 'select replaysel'); document.body.appendChild(box);
    box.innerHTML = `<h2>${title}</h2>${html}<button class="btn ghost rback" data-k="">돌아가기</button>`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { UI.sfx('ok'); box.remove(); res(b.dataset.k); });
  });
}
async function replayMenu(engine, id) {
  const list = REPLAY[id] || [];
  for (;;) {
    const sv = saveData.chars[id]; const best = bestOf(sv);
    const seenPath = list.filter(e => sv.mg?.[e.key]);
    const rows = list.map((e, i) => { const st = best[e.key] || 0; return `<button class="rpl" data-k="${i + 1}"><span class="rch">${CH_NAME(e.ch)}</span><b>${UI.esc(e.name)}</b>${e.branch ? `<span class="rbr">🗺 ${UI.esc(e.branch)}</span>` : ''}<span class="rst">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`; }).join('');
    const k = await pickFrom(`🎮 ${CHARS.find(c => c.id === id)?.name || ''}의 미니게임 다시 하기`, `<p class="snote">이야기에서 지나친 갈래의 미니게임도 할 수 있어요. 기록은 가장 좋은 별만 남아요.${seenPath.length ? '' : ''}</p><div class="rplist">${rows}</div>`);
    if (!k) return;
    const e = list[+k - 1]; if (!e) continue;
    const tmp = JSON.parse(JSON.stringify(sv));
    const d = new Director(engine, tmp, () => {}); d.mainId = id; window.__NH.d = d;
    try {
      if (e.map) { await d.setMap(e.map, e.cast); const first = Object.keys(e.cast)[0]; engine.player = d.cast[first]; UI.loading(false); }
      const r = e.music ? await withMusic(e.music, () => e.play(d)) : await e.play(d);
      const st = r?.stars || 0;
      if (st) { sv.mgBest = { ...bestOf(sv), [e.key]: Math.max(best[e.key] || 0, st) }; persist(); }
    } catch (err) { console.error(err); UI.loading(false); UI.toast('이 미니게임을 여는 중 문제가 생겼어요.', 'down', 3000); }
    d.dead = true; engine.hooks.clear(); blankMapOf(engine); UI.setObjective(''); UI.setExplore(false); playMusic('theme', { fade: 800 });
  }
}
const blankMapOf = engine => engine.setMap({ group: new THREE.Group(), colliders: [], bounds: [-1, 1, -1, 1], points: {} });

// ---------- 본 결말 다시 보기 ----------
const END_DATA = { audrey: [AUD_END, endAudrey], tony: [TONY_ENDINGS, endTony], riam: [RIAM_ENDINGS, endRiam], olivia: [OLIVIA_ENDINGS, endOlivia] };
async function endingMenu(engine, id) {
  const [ALL, run] = END_DATA[id] || [];
  for (;;) {
    const sv = saveData.chars[id]; const seen = sv.endingsSeen || [];
    const rows = ['A', 'B', 'C'].flatMap(k => ['high', 'low'].map(l => `${k}-${l}`)).map(key => { const e = ALL?.[key]; const on = seen.includes(key);
      return `<button class="rpl rpe ${on ? '' : 'locked'}" ${on ? `data-k="${key}"` : 'disabled'}><span class="rch">${UI.esc(e?.sub || '')}</span><b>${on ? UI.esc(e?.title || '') : '???'}</b><span class="rst">${on ? '다시 보기' : '아직 못 본 결말'}</span></button>`; }).join('');
    const k = await pickFrom(`🎬 ${CHARS.find(c => c.id === id)?.name || ''}의 결말 다시 보기 <small>${seen.length} / 6</small>`, `<div class="rplist">${rows}</div>`);
    if (!k) return;
    const tmp = JSON.parse(JSON.stringify(sv)); tmp.ending = k;
    const d = new Director(engine, tmp, () => {}); d.mainId = id; window.__NH.d = d;
    try { await UI.fade(true, 400); await run(d); } catch (err) { console.error(err); UI.toast('결말을 여는 중 문제가 생겼어요.', 'down', 3000); }
    d.dead = true; UI.loading(false); UI.hideDialog(); engine.hooks.clear(); blankMapOf(engine); await UI.fade(false, 300); playMusic('theme', { fade: 800 });
  }
}
boot();
