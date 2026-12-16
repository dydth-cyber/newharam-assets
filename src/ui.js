// 화면 위 인터페이스: 대화창, 선택지, 알림, 조이스틱, 결산, 메뉴
import { input, IS_MOBILE, TOUCH, QUALITY } from './engine.js';
import { playSfx, playMusic, currentMusic, duckMusic, audioSettings, setVolumes } from './audio.js';

export const $ = (s, r = document) => r.querySelector(s);
export const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
export const ui = {};
const settings = (() => { try { return JSON.parse(localStorage.getItem('nh-settings') || '{}'); } catch { return {}; } })();
settings.textSpeed ??= 32; settings.fontScale ??= 1;
const saveSettings = () => { try { localStorage.setItem('nh-settings', JSON.stringify(settings)); } catch {} };
document.documentElement.style.setProperty('--fs', settings.fontScale);

/* ---------- 효과음 (작은 합성음) ---------- */
let actx = null;
export function sfx(type) {
  if (playSfx(type)) return;
  if (audioSettings.sfx <= 0) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); g.gain.value *= audioSettings.sfx;
    const P = { tick: [880, 0.03, 'square', 0.03], ok: [660, 0.18, 'triangle', 0.12], good: [523, 0.35, 'triangle', 0.14], bad: [180, 0.25, 'sawtooth', 0.08], choice: [440, 0.12, 'sine', 0.1], up: [700, 0.25, 'sine', 0.1], down: [300, 0.3, 'sine', 0.1], whoosh: [220, 0.2, 'sine', 0.06] }[type] || [440, 0.1, 'sine', 0.05];
    o.type = P[2]; o.frequency.setValueAtTime(P[0], t);
    if (type === 'good') { o.frequency.setValueAtTime(523, t); o.frequency.setValueAtTime(659, t + 0.1); o.frequency.setValueAtTime(784, t + 0.2); }
    if (type === 'up') o.frequency.linearRampToValueAtTime(1000, t + 0.2);
    if (type === 'down') o.frequency.linearRampToValueAtTime(200, t + 0.25);
    g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + P[1]);
    o.start(t); o.stop(t + P[1] + 0.02);
  } catch {}
}

/* ---------- 기본 틀 ---------- */
export function mountUI(engine) {
  ui.engine = engine;
  const root = h('div', 'ui'); root.id = 'ui'; document.body.appendChild(root); ui.root = root;
  root.innerHTML = `
    <div class="hud" id="hud">
      <div class="obj" id="obj"><small>목표</small><span id="objText"></span><em id="objCount"></em></div>
      <button class="mbtn" id="menuBtn" aria-label="메뉴">☰</button>
    </div>
    <div class="toasts" id="toasts"></div>
    <div class="prompt" id="prompt"><b>${TOUCH.on ? '' : 'E'}</b><span></span></div>
    <div class="joy" id="joy"><i></i></div>
    <button class="actbtn" id="actBtn">조사</button>
    <div class="dlg" id="dlg">
      <div class="portrait" id="portrait"></div>
      <div class="dbody"><b class="dname" id="dname"></b><div class="dtext" id="dtext"></div><span class="dnext" id="dnext">▼</span></div>
      <div class="dlog-btn" id="logBtn" title="대화 기록">기록</div>
    </div>
    <div class="caption" id="caption"></div>
    <div class="choices" id="choices"><div class="cq" id="cq"></div><div class="copts" id="copts"></div><div class="ctimer" id="ctimer"><i></i></div></div>
    <div class="card" id="card"></div>
    <div class="fade" id="fade"></div>
    <div class="modal" id="modal"></div>
    <div class="rotate" id="rotate"><div>📱 → ⟲<br>휴대폰을 <b>가로로</b> 돌려 주세요</div></div>`;
  // 조사 버튼·키
  const act = $('#actBtn'); act.addEventListener('pointerdown', e => { e.preventDefault(); input.interact = true; });
  $('#prompt').addEventListener('pointerdown', e => { e.preventDefault(); input.interact = true; });
  engine.onNearChange = hs => {
    const p = $('#prompt'); if (hs) { p.querySelector('span').textContent = hs.label; p.classList.add('show'); act.classList.add('ready'); } else { p.classList.remove('show'); act.classList.remove('ready'); }
  };
  setupJoystick(); setupCameraDrag();
  // 전체 화면 버튼 (항상 오른쪽 위)
  const fs = h('button', 'fsbtn'); fs.id = 'fsBtn'; fs.setAttribute('aria-label', '전체 화면'); fs.title = '전체 화면'; document.body.appendChild(fs);
  const fsIcon = () => { fs.innerHTML = document.fullscreenElement ? '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'; };
  fsIcon(); document.addEventListener('fullscreenchange', fsIcon); document.addEventListener('webkitfullscreenchange', fsIcon);
  fs.onclick = toggleFullscreen;
  $('#menuBtn').onclick = openMenu; $('#logBtn').onclick = e => { e.stopPropagation(); openLog(); };
  setExplore(false);
}
export function setExplore(on) {
  ui.root.classList.toggle('exploring', on);
  ui.engine.frozenPlayer = !on;
  if (!on) {
    input.joy.x = input.joy.y = 0; ui.engine.onNearChange?.(null); ui.engine.nearHot = null;
    // 걷던 중에 대화가 시작되면 제자리걸음이 남지 않도록 멈춤 자세로
    const pl = ui.engine.player; if (pl && (pl.state === 'walk' || pl.state === 'run')) pl.play('idle', 0.2);
  }
}
export function setObjective(text, count = '') { $('#objText').textContent = text || ''; $('#objCount').textContent = count; $('#obj').classList.toggle('show', !!text); }

function setupJoystick() {
  const joy = $('#joy'), knob = joy.querySelector('i'); let id = null, cx = 0, cy = 0;
  const R = 52;
  const start = e => { if (id !== null) return; id = e.pointerId; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); joy.setPointerCapture(id); };
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.joy.x = dx / R; input.joy.y = -dy / R; input.joy.run = d > R * 0.95; };
  const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; input.joy.x = input.joy.y = 0; input.joy.run = false; };
  joy.addEventListener('pointerdown', start); joy.addEventListener('pointermove', move); joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
}
function setupCameraDrag() {
  const cv = ui.engine.canvas; let id = null, lx = 0;
  cv.addEventListener('pointerdown', e => { if (!ui.root.classList.contains('exploring')) return; if (TOUCH.on && e.clientX < innerWidth * 0.4) return; id = e.pointerId; lx = e.clientX; });
  addEventListener('pointermove', e => { if (e.pointerId !== id) return; input.camDrag -= (e.clientX - lx) * 0.006; lx = e.clientX; });
  addEventListener('pointerup', e => { if (e.pointerId === id) id = null; });
}

/* ---------- 알림 (유대 변화 등) ---------- */
export function toast(text, kind = '', ms = 2600) {
  const t = h('div', 'toast ' + kind, text); $('#toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, ms);
}
// 처음 움직일 때 한 번 보여 주는 조작 안내
export function moveHint() {
  document.querySelector('.movehint')?.remove();
  const rows = TOUCH.on
    ? [['🕹️', '왼쪽 조이스틱으로 <b>이동</b>'], ['💨', '조이스틱을 끝까지 밀면 <b>달리기</b>'], ['👆', '오른쪽 화면을 손가락으로 끌면 <b>화면이 돌아가요</b>'], ['💬', '가까이 가서 <b>[조사]</b> 버튼으로 말 걸기']]
    : [['⌨️', 'WASD·방향키로 <b>이동</b>'], ['💨', '<b>Shift</b>를 누른 채 움직이면 <b>달리기</b>'], ['🖱️', '마우스로 화면을 끌거나 <b>Q·R</b>로 <b>화면 돌리기</b> — 돌린 방향 기준으로 걸어요'], ['💬', '가까이 가서 <b>E</b>로 말 걸기·조사']];
  const box = h('div', 'movehint', `<b class="mht">움직이는 방법</b>${rows.map(([i, t]) => `<p><span>${i}</span><span>${t}</span></p>`).join('')}<button class="btn mhok">알겠어요</button>`);
  document.body.appendChild(box); requestAnimationFrame(() => box.classList.add('show'));
  const close = () => { box.classList.remove('show'); setTimeout(() => box.remove(), 400); };
  box.querySelector('.mhok').onclick = e => { e.stopPropagation(); close(); };
  setTimeout(close, 9000);
}
export function bondToast(name, delta) {
  if (!delta) return;
  sfx(delta > 0 ? 'up' : 'down');
  toast(`<span class="arrow">${delta > 0 ? '▲' : '▼'}</span> ${esc(name)}${/[가-힣]$/.test(name) && (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '이' : '가'} 이 선택을 기억할 거예요`, delta > 0 ? 'up' : 'down');
}

/* ---------- 대화 ---------- */
const log = [];
let advanceFn = null;
function onAdvance(e) {
  if (e.type === 'keydown' && !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
  if (e.type === 'pointerdown' && (e.target.closest('.modal,.choices,.mbtn,.menu,.dlog-btn,.hud') )) return;
  if (advanceFn) { e.preventDefault?.(); advanceFn(); }
}
addEventListener('pointerdown', onAdvance); addEventListener('keydown', onAdvance);
export function waitTap() { return new Promise(r => { advanceFn = () => { advanceFn = null; r(); }; }); }

let sayId = 0, saying = false;
// 중요한 대사: **낱말** 은 강조색으로. 글자를 하나씩 보여 줄 때도 강조가 유지되게 HTML로 만든다.
function richSlice(text, n) {
  const parts = text.split('**'); let out = '', left = n;
  for (let k = 0; k < parts.length && left > 0; k++) { const t = parts[k].slice(0, left); left -= t.length; out += k % 2 ? `<b class="key">${esc(t)}</b>` : esc(t); }
  return out;
}
export async function say(speaker, text, { actor = null, emph = false } = {}) {
  const myId = ++sayId; saying = true; duckMusic(true);
  const dlg = $('#dlg'), tx = $('#dtext'), nm = $('#dname'), nx = $('#dnext');
  ui.root.classList.add('talking');
  dlg.classList.add('show'); dlg.classList.toggle('noname', !speaker); dlg.classList.toggle('noface', !actor);
  dlg.classList.remove('emph'); if (emph) { void dlg.offsetWidth; dlg.classList.add('emph'); }
  nm.textContent = speaker || ''; tx.textContent = ''; nx.classList.remove('show');
  const plain = text.replaceAll('**', '');
  log.push({ speaker, text: plain, emph });
  // 얼굴 초상 위치
  const E = ui.engine;
  if (actor && actor.vrm) {
    await new Promise(r => requestAnimationFrame(r));
    const r = $('#portrait').getBoundingClientRect();
    E.portrait = { actor, rect: [r.left, innerHeight - r.bottom, r.width, r.height], bg: E.map?.portraitBg };
  } else E.portrait = null;
  // 한 글자씩
  let skip = false; advanceFn = () => { skip = true; };
  const rich = emph || text.includes('**'); const speed = settings.textSpeed * (emph ? 0.6 : 1);
  if (emph) sfx('choice');
  // 시간 기준으로 글자를 늘리되, 화면 갱신은 한 프레임에 한 번만 (휴대폰은 두 글자씩·효과음도 덜 자주) → 버벅임 줄이기
  { const t0 = performance.now(), step = IS_MOBILE ? 2 : 1, tickEvery = IS_MOBILE ? 6 : 3; let shown = 0;
    while (!skip && shown < plain.length) {
      await new Promise(r => requestAnimationFrame(r));
      const n = Math.min(plain.length, Math.floor((performance.now() - t0) / 1000 * speed) + 1);
      if (n - shown < step && n < plain.length) continue;
      if (rich) tx.innerHTML = richSlice(text, n); else tx.textContent = plain.slice(0, n);
      if (Math.floor(n / tickEvery) > Math.floor(shown / tickEvery)) sfx('tick');
      shown = n;
    } }
  if (rich) tx.innerHTML = richSlice(text, plain.length); else tx.textContent = plain;
  // 중요한 대사는 다 나온 뒤 잠깐 머물러야 넘어갈 수 있음 (훑어 넘기지 않게)
  if (emph) { advanceFn = () => {}; await wait(Math.min(2200, 700 + plain.length * 25)); }
  nx.classList.add('show');
  await waitTap(); sfx('whoosh');
  saying = false;
  // 다음 대사가 곧바로 이어지지 않으면 대화창을 닫음 (마지막 말이 남아 있지 않게)
  setTimeout(() => { if (sayId === myId && !saying) hideDialog(); }, 220);
}
export function hideDialog() { duckMusic(false); $('#dlg').classList.remove('show'); ui.root.classList.remove('talking'); ui.engine.portrait = null; }
export async function caption(text, ms = 0, { emph = false } = {}) {
  hideDialog(); const c = $('#caption'); c.textContent = text; c.classList.toggle('emph', emph); c.classList.add('show');
  if (emph && ms) ms += 800;
  if (ms) await wait(ms); else { await wait(400); await waitTap(); }
  c.classList.remove('show'); await wait(300);
}
export async function titleCard(big, small = '', ms = 2600) {
  hideDialog(); const c = $('#card'); c.innerHTML = `<small>${esc(small)}</small><h1>${esc(big)}</h1>`; c.classList.add('show'); sfx('title');
  await wait(ms); c.classList.remove('show'); await wait(500);
}
export async function fade(on, ms = 600) { const f = $('#fade'); f.style.transition = `opacity ${ms}ms`; f.classList.toggle('show', on); await wait(ms); }
export async function glitch(ms = 300) { sfx('glitch'); document.body.classList.add('glitch'); await wait(ms); document.body.classList.remove('glitch'); }

/* ---------- 선택지 ---------- */
export function choose(q, options, { timer = 0, timeoutIndex = -1 } = {}) {
  hideDialog();
  return new Promise(res => {
    // 모바일에서 대화를 넘기다 실수로 고르지 않도록: 누르면 '선택'만 되고, [확인]을 눌러야 확정
    const box = $('#choices'), opts = $('#copts'), tm = $('#ctimer'); let done = false, raf = 0, sel = -1;
    $('#cq').textContent = q || ''; opts.innerHTML = '';
    box.querySelector('.cconfirm')?.remove();
    const conf = h('div', 'cconfirm', `<span class="chint">고른 다음 <b>확인</b>을 눌러야 정해져요</span><button class="btn cok" id="cok" disabled>확인</button>`);
    box.appendChild(conf); const ok = conf.querySelector('#cok');
    const pick = (i, timedOut = false) => {
      if (done || i < 0) return; done = true; cancelAnimationFrame(raf); sfx('choice');
      [...opts.children].forEach((b, j) => { b.classList.toggle('picked', j === i); b.classList.remove('sel'); });
      ok.disabled = true; conf.classList.add('done');
      if (timedOut) $('#cq').textContent = '시간이 지났다…';
      setTimeout(() => { box.classList.remove('show'); tm.classList.remove('show'); conf.remove(); removeEventListener('keydown', key); res({ index: i, timedOut }); }, timedOut ? 900 : 450);
    };
    const select = i => {
      if (done) return; sel = i; sfx('tick');
      [...opts.children].forEach((b, j) => { b.classList.toggle('sel', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      ok.disabled = false; conf.classList.add('ready');
      conf.querySelector('.chint').innerHTML = `<b>${i + 1}번</b>을 골랐어요. 맞으면 <b>확인</b>`;
    };
    options.forEach((o, i) => {
      const b = h('button', 'copt', `<span class="k">${i + 1}</span><span>${esc(o)}</span>`);
      b.onclick = e => { e.stopPropagation(); select(i); }; opts.appendChild(b);
    });
    ok.onclick = e => { e.stopPropagation(); if (sel >= 0) pick(sel); };
    conf.onclick = e => e.stopPropagation();
    const key = e => { const i = '123456'.indexOf(e.key); if (i >= 0 && i < options.length) select(i); else if ((e.key === 'Enter' || e.key === ' ') && sel >= 0) { e.preventDefault(); pick(sel); } };
    addEventListener('keydown', key);
    box.classList.add('show');
    if (timer) {
      tm.classList.add('show'); const bar = tm.querySelector('i'); const t0 = performance.now();
      // 시간이 다 되면: 골라 둔 것이 있으면 그것으로, 없으면 '아무것도 하지 않음' 쪽으로
      const tick = now => { const r = 1 - (now - t0) / (timer * 1000); bar.style.transform = `scaleX(${Math.max(0, r)})`; if (r <= 0) return pick(sel >= 0 ? sel : timeoutIndex, sel < 0); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    } else tm.classList.remove('show');
  });
}

/* ---------- 모달(문항·결산 등) ---------- */
export function openModal(html, cls = '') {
  const m = $('#modal'); m.className = 'modal show ' + cls; m.innerHTML = `<div class="sheet">${html}</div>`; return m.firstChild;
}
export function closeModal() { const m = $('#modal'); m.className = 'modal'; m.innerHTML = ''; }

/* ---------- 결산 화면 ---------- */
export function chapterSummary({ title, bonds, quests, flow, path, next }) {
  playMusic('theme');
  return new Promise(res => {
    const bondRows = bonds.map(b => `
      <div class="brow ${b.locked ? 'locked' : ''}">
        <span class="bn">${esc(b.name)}</span>
        <div class="bbar"><i style="width:${b.locked ? 0 : b.value}%"></i></div>
        <span class="bd ${b.delta > 0 ? 'up' : b.delta < 0 ? 'down' : ''}">${b.locked ? '아직 만나지 않음' : (b.delta > 0 ? '▲ ' : b.delta < 0 ? '▼ ' : '') + (b.delta ? Math.abs(b.delta) : '변화 없음')}</span>
      </div>`).join('');
    const qRows = quests.map(q => `<div class="qrow"><span>${esc(q.label)}</span><b>${esc(q.value)}</b></div>`).join('');
    const sheet = openModal(`
      <small class="eyebrow">챕터 결산</small><h2>${esc(title)}</h2>
      <div class="sumgrid">
        <section><h3>유대</h3>${bondRows}</section>
        <section><h3>퀘스트 진척도</h3>${qRows}</section>
      </div>
      <section class="flowsec"><h3>나의 선택 흐름</h3><div class="flow" id="flowWrap"></div><p class="fhint">밝은 길은 내가 간 길, <b>???</b>는 아직 가 보지 않은 길이에요.</p></section>
      <div class="sumfoot"><button class="btn" id="sumNext">${esc(next || '계속')}</button></div>`, 'summary');
    drawFlow($('#flowWrap', sheet), flow, path);
    sfx('good');
    $('#sumNext', sheet).onclick = () => { closeModal(); res(); };
  });
}
/* ---------- 엔딩 카드 (6갈래 중 본 것만 밝게) ---------- */
export function endingCard({ key, title, sub, text, seen = [], all = {}, who = '오드리', hint = '결말은 마지막 선택과, 토니·비티·올리비아가 오드리를 얼마나 믿는지에 따라 달라져요. 순위는 없어요.' }) {
  return new Promise(res => {
    const cells = ['A', 'B', 'C'].map(k => ['high', 'low'].map(l => { const id = `${k}-${l}`, e = all[id], on = seen.includes(id);
      return `<div class="ecell ${on ? 'on' : ''} ${id === key ? 'now' : ''}"><small>${esc(e?.sub || '')}</small><b>${on ? esc(e?.title || '') : '???'}</b></div>`; }).join('')).join('');
    const sheet = openModal(`
      <small class="eyebrow">엔딩</small><h2 class="etitle">${esc(title)}</h2><p class="esub">${esc(sub || '')}</p>
      <p class="etext">${esc(text || '')}</p>
      <section><h3>${who}의 결말 <span class="ecount">${seen.length} / 6</span></h3><div class="egrid">${cells}</div>
      <p class="fhint">${hint}</p></section>
      <div class="sumfoot"><button class="btn" id="endNext">계속</button></div>`, 'summary ending');
    sfx('title');
    $('#endNext', sheet).onclick = () => { closeModal(); res(); };
  });
}
function drawFlow(el, flow, path) {
  // flow: [{id, label, options:[{label}]}] 순서대로, path: {id: index}
  // 선택이 많아지면 칸이 겹치지 않게 한 칸 너비를 고정하고 옆으로 넘겨 보게 함 (가장 최근 선택이 보이도록 오른쪽 끝으로 이동)
  const colW = Math.max(1000 / flow.length, 168), W = Math.max(1000, colW * flow.length), H = 250, wide = W > 1000;
  const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" ${wide ? `style="width:${Math.round(W * 0.9)}px;max-width:none"` : ''}>`;
  let prev = null;
  flow.forEach((node, ci) => {
    const x = colW * ci + colW / 2, n = node.options.length;
    const picked = path[node.id];
    const ys = node.options.map((_, i) => 40 + (H - 80) * (n === 1 ? 0.5 : i / (n - 1)));
    if (prev) {
      for (let i = 0; i < n; i++) {
        const on = prev.picked !== undefined && picked === i;
        const py = prev.ys[prev.picked ?? 0] ?? H / 2;
        svg += `<path class="e ${on ? 'on' : ''}" d="M${prev.x + 70} ${py} C${(prev.x + x) / 2} ${py},${(prev.x + x) / 2} ${ys[i]},${x - 70} ${ys[i]}"/>`;
      }
    }
    node.options.forEach((o, i) => {
      const on = picked === i, seen = picked !== undefined;
      svg += `<g class="n ${on ? 'on' : ''}"><rect x="${x - 70}" y="${ys[i] - 18}" width="140" height="36" rx="18"/><text x="${x}" y="${ys[i] + 5}" text-anchor="middle">${esc(on ? cut(o.label, 9) : '???')}</text>${on ? `<title>${esc(o.label)}</title>` : ''}</g>`;
    });
    svg += `<text class="col" x="${x}" y="16" text-anchor="middle">${node.map ? "🗺 " : ""}${esc(cut(node.label, 10))}<title>${esc(node.label)}</title></text>`;
    prev = { x, ys, picked };
  });
  el.innerHTML = svg + '</svg>';
  if (wide) requestAnimationFrame(() => { el.scrollLeft = el.scrollWidth; });
}

/* ---------- 전체 화면 ---------- */
export async function toggleFullscreen() {
  const d = document, el = d.documentElement;
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || d.fullscreenEnabled === false) throw new Error('blocked');
    await req.call(el, { navigationUI: 'hide' });
    try { await screen.orientation?.lock?.('landscape'); } catch {}
  } catch {
    // 구글 사이트 안에 넣으면 막힐 수 있음 → 새 창으로 열기 안내
    let url = '';
    try { if (window.NH_BRIDGE?.call) url = await window.NH_BRIDGE.call('appUrl'); } catch {}
    const s = openModal(`<h2>전체 화면</h2><p>이 화면 안에서는 전체 화면이 막혀 있어요.</p>
      ${url ? `<p><b>새 창으로 열기</b>를 누른 뒤, 새 창에서 다시 전체 화면 버튼을 눌러 보세요.</p><div class="mbtns"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">새 창으로 열기</a></div>` : ''}
      <p class="mhint">노트북은 키보드의 <b>F11</b>, 크롬북은 <b>전체 화면 키(□)</b>를 눌러도 화면을 크게 볼 수 있어요. 휴대폰은 가로로 돌려 주세요.</p>
      <div class="mbtns"><button class="btn ghost" id="fsClose">닫기</button></div>`, 'small');
    $('#fsClose', s).onclick = closeModal;
  }
}
/* ---------- 메뉴 ---------- */
function openMenu() {
  const s = openModal(`
    <h2>메뉴</h2>
    <div class="menu">
      <label>글자 속도 <input type="range" id="spd" min="12" max="80" value="${settings.textSpeed}"></label>
      <label>글자 크기 <input type="range" id="fsz" min="0.9" max="1.3" step="0.05" value="${settings.fontScale}"></label>
      <label>배경 음악 <input type="range" id="vbgm" min="0" max="1" step="0.05" value="${audioSettings.bgm}"></label>
      <label>효과음 <input type="range" id="vsfx" min="0" max="1" step="0.05" value="${audioSettings.sfx}"></label>
      <p class="credit">음악: 「뉴하람 시」를 위해 새로 작곡 + CC0 곡(Ondrosik, Tsorthan Grove, TokyoGeisha, TinyWorlds) · 환경음·효과음: Freesound CC0 녹음, Kenney (CC0), earshot</p>
      <label>그래픽 품질
        <select id="qual"><option value="low">가벼움</option><option value="mid">보통</option><option value="high">좋음</option></select></label>
      <p class="mhint">그래픽 품질은 다시 접속하면 적용돼요.</p>
      <button class="btn ghost" id="fsOpen">전체 화면 켜기·끄기</button>
      <button class="btn ghost" id="logOpen">대화 기록 보기</button>
      ${window.__NH?.exitStory ? '<button class="btn ghost msave" id="saveExit">💾 저장하고 나가기</button><p class="mhint">지금까지 진행한 곳까지 저장하고 인물 고르기 화면으로 돌아가요. 다음에 마지막 장면부터 이어서 할 수 있어요.</p>' : ''}
      <button class="btn" id="mClose">닫기</button>
    </div>`, 'small');
  $('#qual', s).value = QUALITY.level;
  $('#spd', s).oninput = e => { settings.textSpeed = +e.target.value; saveSettings(); };
  $('#vbgm', s).oninput = e => setVolumes({ bgm: +e.target.value });
  $('#vsfx', s).oninput = e => { setVolumes({ sfx: +e.target.value }); sfx('ok'); };
  $('#fsz', s).oninput = e => { settings.fontScale = +e.target.value; document.documentElement.style.setProperty('--fs', settings.fontScale); saveSettings(); };
  $('#qual', s).onchange = e => { try { localStorage.setItem('nh-quality', e.target.value); } catch {} };
  $('#logOpen', s).onclick = openLog; $('#mClose', s).onclick = closeModal;
  const se = $('#saveExit', s); if (se) se.onclick = async () => { se.disabled = true; closeModal(); const ok = await window.__NH.saveExit?.(); if (!ok) se.disabled = false; }; $('#fsOpen', s).onclick = () => { closeModal(); toggleFullscreen(); };
}
function openLog() {
  const s = openModal(`<h2>대화 기록</h2><div class="log">${log.slice(-80).map(l => `<p${l.emph ? ' style="color:#ffd98a;font-weight:700"' : ''}>${l.speaker ? `<b>${esc(l.speaker)}</b> ` : ''}${esc(l.text)}</p>`).join('') || '<p>아직 대화가 없어요.</p>'}</div><button class="btn" id="lClose">닫기</button>`, 'small');
  const lg = $('.log', s); lg.scrollTop = lg.scrollHeight; $('#lClose', s).onclick = closeModal;
}

/* ---------- 불러오기 화면 ---------- */
export function loading(on, text = '불러오는 중') {
  let l = $('#loading');
  if (!l) { l = h('div', 'loading'); l.id = 'loading'; l.innerHTML = `<div><b id="lText"></b><div class="lbar"><i id="lBar"></i></div><small id="lSub"></small></div>`; document.body.appendChild(l); }
  $('#lText').textContent = text; l.classList.toggle('show', on);
}
export function loadingProgress(loaded, total) {
  const b = $('#lBar'); if (!b) return;
  b.style.width = total ? Math.min(100, loaded / total * 100) + '%' : '30%';
  $('#lSub').textContent = total ? `${(loaded / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB` : '';
}

/* ---------- 기억 조각 (글리치 회상) ---------- */
export async function memoryFlash(frags, opts = {}) {
  const mus = opts.music || 'memory'; const before = currentMusic(); playMusic(mus, { fade: 600 });
  const r = await memoryFlash0(frags, opts); if (before && before !== mus) playMusic(before, { fade: 2500 }); return r;
}
function memoryFlash0(frags, { ms = 2300 } = {}) {
  return new Promise(res => {
    const el = h('div', 'memory'); document.body.appendChild(el);
    el.innerHTML = `<svg class="mart" viewBox="0 0 1100 600" preserveAspectRatio="xMidYMid slice"></svg><div class="mtext"></div><div class="mscan"></div>`;
    const svg = el.querySelector('.mart'), tx = el.querySelector('.mtext');
    const ART = {
      heat: `<rect width="1100" height="600" fill="#1a0c08"/><ellipse cx="550" cy="420" rx="520" ry="260" fill="#ff7a2f" opacity=".22"/><ellipse cx="550" cy="470" rx="300" ry="120" fill="#ffb36b" opacity=".2"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${300 + i * 70}" cy="${260 - (i % 3) * 40}" r="${80 + i * 6}" fill="#2a1d1a" opacity=".45"/>`).join('')}`,
      door: `<rect width="1100" height="600" fill="#0d0b0b"/><rect x="430" y="110" width="240" height="420" fill="#2a1712"/><rect x="450" y="130" width="200" height="400" fill="#ff8a3d" opacity=".35"/><rect x="440" y="120" width="220" height="410" fill="none" stroke="#6b3a24" stroke-width="10"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${480 + i * 30}" cy="${200 - i * 18}" r="${50 + i * 10}" fill="#1c1514" opacity=".5"/>`).join('')}`,
      hand: `<rect width="1100" height="600" fill="#120d0c"/><ellipse cx="550" cy="300" rx="420" ry="230" fill="#ff8a3d" opacity=".12"/><path d="M380 520 Q470 360 560 330 Q600 320 610 340 Q620 360 590 380 Q640 360 660 372 Q672 386 640 404 Q690 392 700 410 Q706 428 660 440 Q700 440 700 458 Q696 476 640 476 L520 520 Z" fill="#d9c2b0" opacity=".85"/><path d="M700 120 Q760 160 740 230 Q720 280 690 300 Q676 310 668 296 Q660 280 690 250 Q710 220 690 170 Z" fill="#f2dccb" opacity=".7"/>`,
      stairs: `<rect width="1100" height="600" fill="#0e0a09"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${260 + i * 70}" y="${470 - i * 48}" width="${560 - i * 40}" height="22" fill="#3a2a22" opacity="${0.9 - i * 0.08}"/>`).join('')}<ellipse cx="760" cy="150" rx="320" ry="160" fill="#ff8a3d" opacity=".18"/>${Array.from({ length: 7 }, (_, i) => `<circle cx="${620 + i * 50}" cy="${120 + (i % 2) * 40}" r="${70 + i * 8}" fill="#1d1614" opacity=".55"/>`).join('')}<path d="M420 360 q30 -60 70 -40 q40 20 20 70 q-20 50 -70 40 z" fill="#f0d9c6" opacity=".55"/>`,
      face: `<rect width="1100" height="600" fill="#100b0a"/><ellipse cx="550" cy="330" rx="430" ry="250" fill="#ff8a3d" opacity=".14"/><path d="M430 600 Q440 420 500 380 Q550 360 600 380 Q660 420 670 600 Z" fill="#2b1d18"/><ellipse cx="550" cy="270" rx="78" ry="96" fill="#d9b9a2" opacity=".55"/><path d="M462 270 Q470 160 550 158 Q635 160 640 280 Q650 380 610 430 Q630 330 600 230 Q560 200 500 230 Q470 330 490 430 Q450 380 462 270 Z" fill="#3b261c" opacity=".9"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${200 + i * 90}" cy="${90 + (i % 3) * 50}" r="${80 + (i % 4) * 22}" fill="#1b1412" opacity=".6"/>`).join('')}<rect x="500" y="250" width="100" height="16" fill="#100b0a" opacity=".55"/>`,
      battery: `<rect width="1100" height="600" fill="#0c0807"/><ellipse cx="550" cy="430" rx="560" ry="220" fill="#ff6a2a" opacity=".2"/>${Array.from({ length: 6 }, (_, i) => { const x = 150 + i * 150, hh = 250 + (i % 2) * 30; return `<rect x="${x}" y="${470 - hh}" width="100" height="${hh}" fill="#2b1e19"/><ellipse cx="${x + 50}" cy="${470 - hh}" rx="50" ry="14" fill="#4a332a"/><ellipse cx="${x + 50}" cy="470" rx="50" ry="14" fill="#1a110e"/><rect x="${x + 36}" y="${470 - hh + 40}" width="28" height="12" fill="${i === 2 ? '#ff5722' : '#5d4037'}" opacity=".9"/>`; }).join('')}<rect x="380" y="40" width="340" height="50" fill="#3e2a1f"/><text x="550" y="74" font-size="28" text-anchor="middle" fill="#ffab91" font-family="sans-serif">NEXUS BATTERY · 출입 금지</text>`,
      report: `<rect width="1100" height="600" fill="#0d0c0b"/><g transform="rotate(-4 550 300)"><rect x="330" y="70" width="440" height="470" fill="#d9d2c3"/>${Array.from({ length: 11 }, (_, i) => `<rect x="370" y="${150 + i * 30}" width="${260 + (i * 37) % 100}" height="8" fill="#8a8172"/>`).join('')}<text x="370" y="125" font-size="28" font-weight="700" fill="#3a332b">배터리 저장소 B동 점검서</text><rect x="520" y="400" width="220" height="80" fill="none" stroke="#c62828" stroke-width="6"/><text x="532" y="452" font-size="30" font-weight="800" fill="#c62828">교체 보류 · 비용</text></g>`,
      promise: `<rect width="1100" height="600" fill="#0f0b0a"/><ellipse cx="560" cy="330" rx="460" ry="260" fill="#ff8a3d" opacity=".12"/><path d="M300 600 Q310 380 360 340 Q395 320 430 340 Q470 380 480 600 Z" fill="#2b1d18"/><ellipse cx="395" cy="285" rx="52" ry="62" fill="#3a2820"/><path d="M450 400 L600 330" stroke="#3a2820" stroke-width="28" stroke-linecap="round"/><rect x="640" y="250" width="130" height="250" rx="40" fill="#5e6c76"/><circle cx="705" cy="215" r="48" fill="#73828c"/><ellipse cx="705" cy="350" rx="44" ry="34" fill="#f3c99a" opacity=".85"/>`,
      outside: `<rect width="1100" height="600" fill="#0b0d12"/><rect x="560" y="0" width="360" height="600" fill="#24191a"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${590 + (i % 3) * 110}" y="${40 + Math.floor(i / 3) * 140}" width="70" height="80" fill="#ff8a3d" opacity="${0.35 + (i % 4) * 0.12}"/>`).join('')}<rect x="0" y="470" width="1100" height="130" fill="#14161b"/><rect x="250" y="300" width="120" height="230" rx="40" fill="#5e6c76"/><circle cx="310" cy="268" r="44" fill="#73828c"/><ellipse cx="310" cy="390" rx="40" ry="30" fill="#f3c99a" opacity=".8"/>`,
      news: `<rect width="1100" height="600" fill="#0a0d12"/><rect x="180" y="90" width="740" height="420" rx="18" fill="#132232"/><rect x="180" y="90" width="740" height="70" rx="18" fill="#1f4e79"/><text x="215" y="138" font-size="32" font-weight="800" fill="#e3eef6">넥서스 발표</text><text x="215" y="260" font-size="40" font-weight="800" fill="#ffffff">"화재 원인은 돌봄 로봇</text><text x="215" y="320" font-size="40" font-weight="800" fill="#ffffff">A-0의 오작동"</text><rect x="215" y="380" width="420" height="14" fill="#5d7489"/><rect x="215" y="410" width="300" height="14" fill="#5d7489"/>`,
      noise: `<rect width="1100" height="600" fill="#05080c"/>${Array.from({ length: 60 }, () => `<rect x="${Math.random() * 1100}" y="${Math.random() * 600}" width="${40 + Math.random() * 300}" height="${2 + Math.random() * 6}" fill="#6fd3ff" opacity="${Math.random() * 0.35}"/>`).join('')}`,
    };
    let i = 0;
    const next = () => {
      if (i >= frags.length) { el.classList.add('out'); setTimeout(() => { el.remove(); res(); }, 500); return; }
      const f = frags[i++]; svg.innerHTML = ART[f.art] || ART.noise; tx.textContent = f.t || '';
      el.classList.remove('jolt'); void el.offsetWidth; el.classList.add('jolt'); sfx('bad');
      setTimeout(next, f.ms || ms);
    };
    next();
  });
}
