// 4장 액션 미니게임 「라디오 리듬 수리」 — 3줄 리듬 게임. 박자에 맞춰 누를수록 잡음이 걷히고 노래가 또렷해진다
import { stage, introHtml, resultHtml, fx, bar, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { sfx } from './ui.js';
import { audioSettings } from './audio.js';

const BPM = 104, BEAT = 60 / BPM, BARS = 20, LEAD = 1.6; // 노트가 위에서 판정선까지 내려오는 시간
const WIN_P = 0.065, WIN_G = 0.13;
const SCALE = [[45, 48, 52], [50, 53, 57], [52, 55, 59], [48, 52, 55]]; // 마디별 화음(미디 번호) — 각 줄의 음
const LANE_COL = ['#ff8a65', '#ffd54f', '#4fc3f7'];

function chart() {
  const notes = [];
  for (let b = 1; b < BARS; b++) {
    const lvl = b < 5 ? 0 : b < 11 ? 1 : 2;
    for (let s = 0; s < 8; s++) { // 8분음표 칸
      const t = (b * 4 + s / 2) * BEAT;
      let p = s % 2 === 0 ? (lvl === 0 ? (s % 4 === 0 ? 0.9 : 0.35) : 0.75) : (lvl === 0 ? 0 : lvl === 1 ? 0.22 : 0.42);
      if (b % 4 === 3 && s >= 6) p = 0; // 숨 쉬는 자리
      if (Math.random() < p) { const lane = (b * 3 + s * 2 + (Math.random() * 3 | 0)) % 3; notes.push({ t, lane, chord: (b - 1) % 4 }); if (lvl === 2 && s % 4 === 0 && Math.random() < 0.3) notes.push({ t, lane: (lane + 1 + (Math.random() * 2 | 0)) % 3, chord: (b - 1) % 4 }); }
    }
  }
  // 같은 시각·같은 줄 중복 제거
  const seen = new Set(); return notes.filter(n => { const k = n.t.toFixed(3) + n.lane; if (seen.has(k)) return false; seen.add(k); return true; });
}

export function playRhythm() {
  return new Promise(async resolve => {
    const S = stage('rhythm'); const F = fx();
    let ac = null, master, staticGain, noiseBuf;
    const st = {};
    const reset = () => Object.assign(st, { notes: chart(), t0: 0, perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, clarity: 0, flash: [0, 0, 0], judge: null, sched: 0, running: false, end: (BARS + 1) * 4 * BEAT });
    reset(); window.__RST = st;
    // 화면·판정은 항상 화면 시계로, 소리는 그 시각을 오디오 시계로 바꿔 예약 (기기마다 오디오 시계가 멈추거나 늦을 수 있어서)
    let audioClock = true; const clk = () => performance.now() / 1000; const aoff = () => (ac ? ac.currentTime - clk() : 0);
    const now = () => clk() - st.t0;
    const vol = () => Math.max(0.0001, (audioSettings.bgm ?? 0.6) * 0.9 + 0.1);
    const initAudio = () => {
      if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = vol(); master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.6; staticGain = ac.createGain(); staticGain.gain.value = 0.0; n.connect(bp).connect(staticGain).connect(master); n.start();
    };
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const pluck = (m, at, g = 0.25, dur = 0.5, type = 'triangle') => { const o = ac.createOscillator(), e = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.value = 2400; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + 0.008); e.gain.exponentialRampToValueAtTime(0.0008, at + dur); o.connect(f).connect(e).connect(master); o.start(at); o.stop(at + dur + 0.05); };
    const kick = at => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.14); e.gain.setValueAtTime(0.55, at); e.gain.exponentialRampToValueAtTime(0.001, at + 0.22); o.connect(e).connect(master); o.start(at); o.stop(at + 0.25); };
    const hat = (at, g = 0.08) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const e = ac.createGain(); e.gain.setValueAtTime(g, at); e.gain.exponentialRampToValueAtTime(0.001, at + 0.05); s.connect(hp).connect(e).connect(master); s.start(at, Math.random()); s.stop(at + 0.06); };
    const snare = at => { const s = ac.createBufferSource(); s.buffer = noiseBuf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; const e = ac.createGain(); e.gain.setValueAtTime(0.18, at); e.gain.exponentialRampToValueAtTime(0.001, at + 0.16); s.connect(bp).connect(e).connect(master); s.start(at, Math.random()); s.stop(at + 0.18); pluck(50, at, 0.08, 0.1, 'square'); };
    // 반주 미리 예약 (반 박자씩)
    const schedule = () => {
      const ahead = now() + 0.4;
      while (st.sched * BEAT / 2 < ahead && st.sched * BEAT / 2 < st.end) {
        const step = st.sched, t = st.t0 + step * BEAT / 2 + aoff(), bar = Math.floor(step / 8), ch = SCALE[(Math.max(0, bar - 1)) % 4];
        if (t < ac.currentTime) { st.sched++; continue; }
        if (step % 2 === 0) { if ((step / 2) % 2 === 0) kick(t); else snare(t); }
        hat(t, step % 2 ? 0.05 : 0.08);
        if (step % 4 === 0) pluck(ch[0] - 12, t, 0.22, BEAT * 1.8, 'sawtooth');
        if (bar === 0 && step % 2 === 0) pluck(ch[(step / 2) % 3] + 12, t, 0.05, 0.3);
        st.sched++;
      }
    };
    const judge = (lane) => {
      const T = now(); st.flash[lane] = 0.18;
      let best = null, bd = 9; for (const n of st.notes) { if (n.done || n.lane !== lane) continue; const d = Math.abs(n.t - T); if (d < bd) { bd = d; best = n; } }
      if (!best || bd > WIN_G + 0.05) return; // 빈 누름은 벌점 없음
      best.done = true; const ch = SCALE[best.chord];
      if (bd <= WIN_P) { st.perfect++; st.judge = { s: '정확!', c: '#fff176', t: 0 }; } else if (bd <= WIN_G) { st.good++; st.judge = { s: '좋아', c: '#a5d6a7', t: 0 }; } else { st.miss++; st.combo = 0; st.judge = { s: '빗나감', c: '#ef9a9a', t: 0 }; return; }
      st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo);
      if (audioClock) { pluck(ch[lane] + 12, ac.currentTime, 0.28, 0.6); pluck(ch[lane] + 24, ac.currentTime, 0.06, 0.35, 'sine'); } else sfx('tick');
      const L = layout(); F.burst(L.lx(lane), L.hit, LANE_COL[lane], 10, 200);
    };
    const KEYS = [['d', 'arrowleft', '1'], ['f', 'arrowdown', '2', ' '], ['j', 'arrowright', '3']];
    S.onDown = p => { const L = layout(); if (p.y < L.top) return; const lane = clamp(Math.floor((p.x - L.x0) / L.lw), 0, 2); judge(lane); };
    const layout = () => { const W = S.W, H = S.H; const lw = Math.min(130, W * 0.24), x0 = W / 2 - lw * 1.5; return { W, H, lw, x0, top: H * 0.2, hit: H * 0.84, lx: i => x0 + lw * (i + 0.5) }; };

    const update = dt => {
      if (!st.running) return; if (audioClock) schedule();
      for (let i = 0; i < 3; i++) { if (S.any(...KEYS[i])) judge(i); st.flash[i] = Math.max(0, st.flash[i] - dt); }
      const T = now();
      for (const n of st.notes) if (!n.done && T - n.t > WIN_G) { n.done = true; n.missed = true; st.miss++; st.combo = 0; st.judge = { s: '놓침', c: '#ef9a9a', t: 0 }; if (staticGain) { staticGain.gain.cancelScheduledValues(ac.currentTime); staticGain.gain.setValueAtTime(0.35, ac.currentTime); } }
      const total = st.perfect + st.good + st.miss; const acc = total ? (st.perfect + st.good * 0.6) / total : 1;
      st.clarity = lerp(st.clarity, clamp(acc * Math.min(1, total / 12) * (0.6 + Math.min(st.combo, 20) / 50), 0, 1), dt * 2);
      if (staticGain) staticGain.gain.setTargetAtTime(0.32 * (1 - st.clarity) + 0.01, ac.currentTime, 0.2);
      if (st.judge) st.judge.t += dt; F.update(dt, 300);
      if (T > st.end + 0.3) { S.end('done'); }
    };

    const draw = (g, W, H) => {
      const L = layout(), T = now();
      // 배경: 수리점 작업대 느낌
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1d15'); bg.addColorStop(1, '#120c08'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,190,120,.05)'; for (let i = 0; i < 9; i++) g.fillRect(0, H * 0.12 * i, W, 2);
      // 작업등 불빛 + 양옆 스피커 (박자에 맞춰 울림)
      const glow = g.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W, H) * 0.6); glow.addColorStop(0, `rgba(255,190,110,${0.12 + 0.18 * st.clarity})`); glow.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
      const beatK = Math.max(0, 1 - ((T % BEAT + BEAT) % BEAT) / BEAT * 3);
      const spR = Math.min(H * 0.22, (L.x0 - 20) * 0.42);
      if (spR > 30) for (const sx of [L.x0 / 2, L.x0 + L.lw * 3 + (W - L.x0 - L.lw * 3) / 2]) { const sy = H * 0.55;
        rrect(g, sx - spR * 1.35, sy - spR * 1.6, spR * 2.7, spR * 3.2, 18); g.fillStyle = '#4e342e'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; g.stroke();
        for (const [cy, rr] of [[sy - spR * 0.55, spR * 0.85], [sy + spR * 0.95, spR * 0.42]]) { const pr = rr * (1 + beatK * 0.05 * (0.4 + st.clarity)); g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(sx, cy, pr, 0, 7); g.fill(); g.strokeStyle = '#8d6e63'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#2e2e2e'; g.beginPath(); g.arc(sx, cy, pr * 0.55, 0, 7); g.fill(); g.fillStyle = '#5d4037'; g.beginPath(); g.arc(sx, cy, pr * 0.18, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.06)'; for (let k = 0.3; k < 1; k += 0.15) { g.beginPath(); g.arc(sx, cy, pr * k, 0, 7); g.stroke(); } } }
      // 라디오 다이얼 (위)
      const dw = Math.min(520, W * 0.86), dx = W / 2 - dw / 2, dy = 14, dh = Math.min(84, H * 0.13);
      rrect(g, dx, dy, dw, dh, 14); const dg = g.createLinearGradient(0, dy, 0, dy + dh); dg.addColorStop(0, '#6d4c41'); dg.addColorStop(1, '#3e2723'); g.fillStyle = dg; g.fill();
      rrect(g, dx + 14, dy + 12, dw - 28, dh - 24, 8); g.fillStyle = `rgba(255,214,140,${0.25 + 0.6 * st.clarity})`; g.fill();
      g.fillStyle = '#3e2723'; g.font = `700 ${Math.round(dh * 0.17)}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i <= 10; i++) { const x = dx + 24 + (dw - 48) * i / 10; g.fillRect(x - 1, dy + 14, 2, i % 5 ? 8 : 14); if (i % 2 === 0) g.fillText(String(88 + i * 2), x, dy + dh - 22); }
      const prog = clamp(T / st.end, 0, 1), nx = dx + 24 + (dw - 48) * (0.15 + 0.7 * prog) + Math.sin(T * 13) * (1 - st.clarity) * 8;
      g.fillStyle = '#c62828'; g.fillRect(nx - 2, dy + 10, 4, dh - 20);
      g.fillStyle = `rgba(255,255,255,${0.9 * st.clarity})`; g.font = `900 ${Math.round(dh * 0.2)}px "Noto Sans KR",sans-serif`; g.fillText(st.clarity > 0.6 ? '♪ 신호 또렷함' : st.clarity > 0.3 ? '신호 잡는 중…' : '지지직…', W / 2, dy + dh + 18);
      // 잡음 줄
      g.globalAlpha = (1 - st.clarity) * 0.35; for (let i = 0; i < 22; i++) { g.fillStyle = Math.random() < 0.5 ? '#fff' : '#000'; g.fillRect(Math.random() * W, Math.random() * H, rnd(10, 80), 1); } g.globalAlpha = 1;
      // 레인
      for (let i = 0; i < 3; i++) { const x = L.x0 + L.lw * i; const lg = g.createLinearGradient(0, L.top, 0, L.hit + 40); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, `rgba(255,255,255,${0.06 + st.flash[i] * 1.2})`); g.fillStyle = lg; g.fillRect(x + 4, L.top, L.lw - 8, L.hit - L.top + 40); g.strokeStyle = 'rgba(255,220,180,.12)'; g.lineWidth = 2; g.strokeRect(x + 4, L.top, L.lw - 8, L.hit - L.top + 40); }
      // 박자선
      g.strokeStyle = 'rgba(255,220,180,.10)'; for (let k = Math.ceil((T) / BEAT); k * BEAT < T + LEAD; k++) { const y = L.hit - (k * BEAT - T) / LEAD * (L.hit - L.top); g.lineWidth = k % 4 === 0 ? 3 : 1; g.beginPath(); g.moveTo(L.x0 + 4, y); g.lineTo(L.x0 + L.lw * 3 - 4, y); g.stroke(); }
      // 노트
      for (const n of st.notes) { if (n.done && !n.missed) continue; const dtn = n.t - T; if (dtn > LEAD || dtn < -0.3) continue; const y = L.hit - dtn / LEAD * (L.hit - L.top); const x = L.lx(n.lane), r = L.lw * 0.3;
        g.globalAlpha = n.missed ? 0.25 : 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 6, r, r * 0.45, 0, 0, 7); g.fill();
        const ng = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r); ng.addColorStop(0, '#fff'); ng.addColorStop(0.35, LANE_COL[n.lane]); ng.addColorStop(1, shadeHex(LANE_COL[n.lane])); g.fillStyle = ng; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * 0.4, y); g.lineTo(x + r * 0.4, y); g.stroke(); g.globalAlpha = 1; }
      // 판정선 + 손잡이 버튼
      g.strokeStyle = 'rgba(255,230,190,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(L.x0, L.hit); g.lineTo(L.x0 + L.lw * 3, L.hit); g.stroke();
      const lbl = S.mobile ? ['', '', ''] : ['D / ←', 'F / ↓', 'J / →'];
      for (let i = 0; i < 3; i++) { const x = L.lx(i), r = L.lw * 0.34 * (1 + st.flash[i] * 0.8); g.fillStyle = '#2b2b2b'; g.beginPath(); g.ellipse(x, L.hit, r, r * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = LANE_COL[i]; g.lineWidth = 3 + st.flash[i] * 18; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(lbl[i], x, L.hit + L.lw * 0.42); }
      F.draw(g);
      if (st.judge && st.judge.t < 0.5) { g.globalAlpha = 1 - st.judge.t / 0.5; g.font = `900 ${Math.round(34 + (1 - st.judge.t) * 8)}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(st.judge.s, W / 2, L.hit - (L.hit - L.top) * 0.42); g.fillStyle = st.judge.c; g.fillText(st.judge.s, W / 2, L.hit - (L.hit - L.top) * 0.42); g.globalAlpha = 1; }
      if (st.combo >= 4) { g.font = '900 22px "Noto Sans KR",sans-serif'; g.fillStyle = '#ffe0b2'; g.textAlign = 'center'; g.fillText(`${st.combo} 콤보`, W / 2, L.hit - (L.hit - L.top) * 0.42 + 36); }
      bar(g, 14, H - 26, Math.min(260, W * 0.4), 14, clamp(T / st.end, 0, 1), '#ffb74d');
    };

    await S.panel(introHtml({ tag: '4장 · 액션', title: '라디오 리듬 수리', mobile: S.mobile,
      story: '토니가 고치던 낡은 라디오. 박자에 맞춰 손잡이를 돌리면 잡음이 걷히고 노래가 돌아온다. 오드리의 정확한 손이 필요하다.',
      rules: ['내려오는 손잡이가 <b>판정선</b>에 닿는 순간 누르기', '박자가 맞을수록 <b>잡음이 사라지고 노래가 또렷해져요</b>', '여러 번 이어서 맞히면 콤보!'],
      kb: 'D F J 또는 ← ↓ → (세 줄)', touch: '세 줄 가운데 내려오는 줄을 톡 누르기' }));
    for (;;) {
      reset(); initAudio(); if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 600))]);
      { const c0 = ac.currentTime; await new Promise(r => setTimeout(r, 150)); audioClock = ac.state === 'running' && ac.currentTime > c0; } // 소리가 막힌 기기는 반주 없이
      master.gain.value = vol(); st.t0 = clk() + 1000;
      await S.countdown((g, W, H) => draw(g, W, H));
      st.t0 = clk() + LEAD; st.running = true;
      window.__ARC = { win: () => { st.notes.forEach(n => { if (!n.done) { n.done = true; st.perfect++; } }); st.t0 = clk() - st.end - 1; } };
      await S.loop(update, draw); st.running = false;
      const total = st.perfect + st.good + st.miss, acc = total ? (st.perfect + st.good * 0.6) / total : 0;
      const stars = acc >= 0.85 ? 3 : acc >= 0.6 ? 2 : 1;
      if (staticGain) staticGain.gain.setTargetAtTime(0.0, ac.currentTime, 0.3);
      pluck(57, ac.currentTime + 0.05, 0.2, 1.2); pluck(61, ac.currentTime + 0.15, 0.18, 1.2); pluck(64, ac.currentTime + 0.25, 0.18, 1.6);
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '라디오가 다시 노래한다' : '아직 잡음이 섞여 있어요', lines: [`정확도 <b>${Math.round(acc * 100)}%</b> · 정확 ${st.perfect} · 좋아 ${st.good} · 놓침 ${st.miss}`, `최대 콤보 <b>${st.maxCombo}</b>`, '★★★: 정확도 85% 이상'] }));
      if (again === 1) { S.close(); try { ac.close(); } catch {} resolve({ stars, accuracy: Math.round(acc * 100) }); return; }
    }
  });
}
function shadeHex(hex) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * 0.55 | 0},${((n >> 8) & 255) * 0.55 | 0},${(n & 255) * 0.55 | 0})`; }
