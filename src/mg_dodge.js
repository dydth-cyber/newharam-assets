// 3장 액션 미니게임 「흔들리는 온실」 — 위에서 내려다보는 피하기: 떨어지는 화분, 굴러오는 화분, 회전 스프링클러를 피하고 새싹 모으기
import { stage, introHtml, resultHtml, fx, bar, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { sfx } from './ui.js';

const DUR = 40;
export function playDodge() {
  return new Promise(async resolve => {
    const S = stage('dodge'); const F = fx();
    const st = {};
    const reset = () => Object.assign(st, { t: 0, px: 0.5, py: 0.6, vx: 0, vy: 0, hearts: 3, inv: 0, seeds: 0, hz: [], items: [], cracks: [], spawn: 1.0, seedT: 1.5, face: 0, step: 0, over: false, joy: null });
    reset();
    // 경기장 (화면 비율에 맞춰)
    const A = () => { const m = 18, top = 70; const w = S.W - m * 2, h = S.H - top - m; return { x: m, y: top, w, h, u: Math.min(w, h) }; };
    const toS = (x, y, R) => [R.x + x * R.w, R.y + y * R.h];
    // 터치: 누른 자리 기준 가상 조이스틱
    S.onDown = p => { st.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (st.joy) { st.joy.x = t.x; st.joy.y = t.y; } };
    S.onUp = () => { st.joy = null; };

    const addPot = (x, y, delay = 1.0) => st.hz.push({ k: 'pot', x: clamp(x, 0.06, 0.94), y: clamp(y, 0.08, 0.92), t: 0, d: delay, r: 0.085, col: pick(['#c0703f', '#a65a32', '#d08850']) });
    const addRoll = () => { const side = pick(['l', 'r', 't', 'b']); const p = Math.random() * 0.8 + 0.1; const sp = rnd(0.32, 0.5) + st.t * 0.004;
      const o = side === 'l' ? { x: -0.08, y: p, vx: sp, vy: 0 } : side === 'r' ? { x: 1.08, y: p, vx: -sp, vy: 0 } : side === 't' ? { x: p, y: -0.08, vx: 0, vy: sp } : { x: p, y: 1.08, vx: 0, vy: -sp };
      st.hz.push({ k: 'roll', ...o, r: 0.045, t: 0, warn: 0.7, rot: 0 }); };
    const addBeam = () => { const cx = pick([0.5, 0.25, 0.75]), cy = pick([0.5, 0.3, 0.7]); st.hz.push({ k: 'beam', x: cx, y: cy, a: Math.random() * Math.PI * 2, w: (Math.random() < 0.5 ? 1 : -1) * rnd(0.9, 1.3), t: 0, warn: 1.0, life: 3.4, len: 0.62 }); };
    const wave = () => {
      const T = st.t, r = Math.random();
      if (T > 26 && r < 0.25) { const n = 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * 0.3; addPot(st.px + Math.cos(a) * 0.16, st.py + Math.sin(a) * 0.2, 1.1); } return 1.6; }
      if (T > 12 && r < 0.45) { addBeam(); return 1.2; }
      if (r < 0.75) { addPot(st.px + rnd(-0.12, 0.12), st.py + rnd(-0.12, 0.12), Math.max(0.7, 1.1 - T * 0.008)); if (T > 8) addPot(Math.random(), Math.random()); return Math.max(0.45, 1.0 - T * 0.012); }
      addRoll(); if (T > 18) addRoll(); return 0.9;
    };
    const hurt = (R) => { if (st.inv > 0) return; st.hearts--; st.inv = 1.3; S.shake = 12; sfx('bad'); const [x, y] = toS(st.px, st.py, R); F.text(x, y - 30, '앗!', '#ff8a65', 26); if (st.hearts <= 0) { st.over = true; sfx('down'); S.end('over'); } };

    const update = dt => {
      const R = A(); st.t += dt; st.inv = Math.max(0, st.inv - dt);
      // 이동
      let ix = (S.down('arrowright', 'd') ? 1 : 0) - (S.down('arrowleft', 'a') ? 1 : 0), iy = (S.down('arrowdown', 's') ? 1 : 0) - (S.down('arrowup', 'w') ? 1 : 0);
      if (st.joy) { const dx = st.joy.x - st.joy.x0, dy = st.joy.y - st.joy.y0, L = Math.hypot(dx, dy); if (L > 8) { ix = dx / Math.max(L, 50); iy = dy / Math.max(L, 50); } }
      const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; }
      const sp = 0.42; st.vx = lerp(st.vx, ix * sp, 1 - Math.pow(0.0005, dt)); st.vy = lerp(st.vy, iy * sp, 1 - Math.pow(0.0005, dt));
      st.px = clamp(st.px + st.vx * dt * (R.u / R.w), 0.04, 0.96); st.py = clamp(st.py + st.vy * dt * (R.u / R.h), 0.06, 0.94);
      if (L > 0.1) { st.face = Math.atan2(iy, ix); st.step += dt * 10; }
      // 생성
      st.spawn -= dt; if (st.spawn <= 0) st.spawn = wave();
      st.seedT -= dt; if (st.seedT <= 0 && st.items.length < 3) { st.items.push({ x: rnd(0.1, 0.9), y: rnd(0.12, 0.88), t: 0 }); st.seedT = rnd(2.2, 3.4); }
      const P = { x: st.px * R.w, y: st.py * R.h }, pr = R.u * 0.028;
      for (const hz of st.hz) {
        hz.t += dt;
        if (hz.k === 'pot' && !hz.hit && hz.t >= hz.d) { hz.hit = true; sfx('impact'); const [x, y] = toS(hz.x, hz.y, R); F.burst(x, y, hz.col, 16, 220); F.burst(x, y, '#5d4037', 8, 140); st.cracks.push({ x: hz.x, y: hz.y, t: 0 }); S.shake = Math.max(S.shake, 4);
          if (Math.hypot(P.x - hz.x * R.w, P.y - hz.y * R.h) < hz.r * R.u + pr) hurt(R); }
        if (hz.k === 'roll') { if (hz.t > hz.warn) { hz.x += hz.vx * dt * (R.u / R.w); hz.y += hz.vy * dt * (R.u / R.h); hz.rot += dt * 8; if (Math.hypot(P.x - hz.x * R.w, P.y - hz.y * R.h) < hz.r * R.u + pr) hurt(R); } }
        if (hz.k === 'beam') { hz.a += hz.w * dt * (hz.t > hz.warn ? 1 : 0.25); if (hz.t > hz.warn && hz.t < hz.life) { const ex = Math.cos(hz.a), ey = Math.sin(hz.a); const cx = hz.x * R.w, cy = hz.y * R.h; const rx = P.x - cx, ry = P.y - cy; const along = rx * ex + ry * ey; const perp = Math.abs(rx * ey - ry * ex); if (along > 0 && along < hz.len * R.u && perp < pr + R.u * 0.012) hurt(R); } }
      }
      st.hz = st.hz.filter(h => (h.k === 'pot' ? h.t < h.d + 0.4 : h.k === 'roll' ? h.x > -0.2 && h.x < 1.2 && h.y > -0.2 && h.y < 1.2 : h.t < h.life));
      st.cracks.forEach(c => c.t += dt); st.cracks = st.cracks.filter(c => c.t < 3);
      for (const it of st.items) { it.t += dt; if (!it.got && Math.hypot(P.x - it.x * R.w, P.y - it.y * R.h) < pr + R.u * 0.035) { it.got = true; st.seeds++; sfx('ok'); const [x, y] = toS(it.x, it.y, R); F.burst(x, y, '#9ccc65', 12, 150); F.text(x, y - 24, '새싹 +1', '#c5e1a5', 20); } }
      st.items = st.items.filter(i => !i.got && i.t < 6);
      F.update(dt, 260);
      if (st.t >= DUR) { sfx('win'); S.end('clear'); }
    };

    const draw = (g, W, H) => {
      const R = A();
      // 배경 (온실 바깥)
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1e3a2f'); bg.addColorStop(1, '#0f2219'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // 바닥 타일
      g.save(); rrect(g, R.x, R.y, R.w, R.h, 14); g.clip();
      g.fillStyle = '#d7d2c2'; g.fillRect(R.x, R.y, R.w, R.h);
      const ts = R.u / 9; for (let y = R.y; y < R.y + R.h; y += ts) for (let x = R.x; x < R.x + R.w; x += ts) { const k = ((x / ts | 0) + (y / ts | 0)) % 2; g.fillStyle = k ? '#ccc6b4' : '#d9d4c4'; g.fillRect(x, y, ts - 2, ts - 2); }
      // 화단 둘레 + 잎 그림자
      g.fillStyle = 'rgba(40,90,40,.18)'; for (let i = 0; i < 14; i++) { const x = R.x + ((i * 137) % 100) / 100 * R.w, y = R.y + ((i * 59) % 100) / 100 * R.h; g.beginPath(); g.ellipse(x, y, R.u * 0.08, R.u * 0.04, i, 0, 7); g.fill(); }
      // 금 간 자리
      for (const c of st.cracks) { const [x, y] = toS(c.x, c.y, R); g.globalAlpha = 1 - c.t / 3; g.strokeStyle = '#6d5a45'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const a = k * 1.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R.u * 0.06, y + Math.sin(a) * R.u * 0.06); g.stroke(); } g.fillStyle = '#7a4a2a'; g.beginPath(); g.arc(x, y, R.u * 0.025, 0, 7); g.fill(); g.globalAlpha = 1; }
      // 새싹 화분
      for (const it of st.items) { const [x, y] = toS(it.x, it.y, R); const s = R.u * 0.03 * (1 + Math.sin(it.t * 6) * 0.06); const fade = it.t > 4.5 ? 0.4 + 0.6 * (Math.floor(it.t * 8) % 2) : 1; g.globalAlpha = fade;
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + s * 0.9, s * 1.2, s * 0.4, 0, 0, 7); g.fill(); g.fillStyle = '#c0703f'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = '#4e342e'; g.beginPath(); g.arc(x, y, s * 0.72, 0, 7); g.fill();
        g.fillStyle = '#8bc34a'; g.beginPath(); g.ellipse(x - s * 0.35, y - s * 0.25, s * 0.55, s * 0.28, -0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + s * 0.35, y - s * 0.3, s * 0.55, s * 0.28, 0.6, 0, 7); g.fill(); g.globalAlpha = 1; }
      // 위험: 떨어지는 화분 그림자 / 스프링클러 / 굴러오는 화분
      for (const hz of st.hz) {
        if (hz.k === 'pot' && !hz.hit) { const [x, y] = toS(hz.x, hz.y, R); const k = clamp(hz.t / hz.d, 0, 1), r = hz.r * R.u;
          g.strokeStyle = `rgba(220,40,30,${0.4 + 0.5 * k})`; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]);
          g.fillStyle = `rgba(0,0,0,${0.15 + 0.35 * k})`; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill();
          // 떨어지는 화분 (위에서 커지며)
          const fall = (1 - k) * R.u * 0.5; const s = r * (0.55 + 0.45 * k); g.save(); g.translate(x, y - fall); g.fillStyle = hz.col; g.beginPath(); g.arc(0, 0, s * 0.62, 0, 7); g.fill(); g.fillStyle = '#4e342e'; g.beginPath(); g.arc(0, 0, s * 0.44, 0, 7); g.fill(); g.fillStyle = '#66bb6a'; for (let i = 0; i < 5; i++) { const a = i * 1.26; g.beginPath(); g.ellipse(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, s * 0.22, s * 0.1, a, 0, 7); g.fill(); } g.restore(); }
        if (hz.k === 'roll') { const [x, y] = toS(hz.x, hz.y, R), r = hz.r * R.u;
          if (hz.t < hz.warn) { const dx = Math.sign(hz.vx), dy = Math.sign(hz.vy); const [wx, wy] = toS(clamp(hz.x, 0.03, 0.97), clamp(hz.y, 0.03, 0.97), R); g.fillStyle = `rgba(255,80,50,${0.5 + 0.5 * Math.sin(hz.t * 20)})`; g.save(); g.translate(wx, wy); g.rotate(Math.atan2(dy, dx)); g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-8, 10); g.fill(); g.restore(); }
          else { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + r * 0.8, r, r * 0.35, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.rotate(hz.rot); g.fillStyle = '#b5673d'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#8a4a28'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, r * (0.4 + k * 0.2), k, k + 2); g.stroke(); } g.restore(); } }
        if (hz.k === 'beam') { const [x, y] = toS(hz.x, hz.y, R); const L2 = hz.len * R.u; const on = hz.t > hz.warn;
          g.save(); g.translate(x, y); g.rotate(hz.a);
          if (!on) { g.strokeStyle = 'rgba(41,182,246,.7)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(0, 0); g.lineTo(L2, 0); g.stroke(); g.setLineDash([]); }
          else { const gr = g.createLinearGradient(0, 0, L2, 0); gr.addColorStop(0, 'rgba(129,212,250,.95)'); gr.addColorStop(1, 'rgba(129,212,250,.15)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -3); g.lineTo(L2, -R.u * 0.025); g.lineTo(L2, R.u * 0.025); g.lineTo(0, 3); g.fill();
            for (let i = 0; i < 10; i++) { const d = ((st.t * 300 + i * 40) % L2); g.fillStyle = 'rgba(225,245,254,.85)'; g.beginPath(); g.arc(d, Math.sin(i * 7 + st.t * 9) * R.u * 0.012, 2.4, 0, 7); g.fill(); } }
          g.restore(); g.fillStyle = '#546e7a'; g.beginPath(); g.arc(x, y, R.u * 0.022, 0, 7); g.fill(); g.fillStyle = '#90a4ae'; g.beginPath(); g.arc(x, y, R.u * 0.011, 0, 7); g.fill(); }
      }
      // 오드리 (위에서 본 모습)
      { const [x, y] = toS(st.px, st.py, R); const s = R.u * 0.03; if (!(st.inv > 0 && Math.floor(st.t * 14) % 2)) {
        g.save(); g.translate(x, y); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, s * 0.5, s * 1.25, s * 0.7, 0, 0, 7); g.fill(); g.rotate(st.face + Math.PI / 2);
        const sw = Math.sin(st.step) * s * 0.35; g.fillStyle = '#2b2b33'; g.beginPath(); g.ellipse(-s * 0.4, sw, s * 0.25, s * 0.42, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 0.4, -sw, s * 0.25, s * 0.42, 0, 0, 7); g.fill();
        g.fillStyle = '#26262c'; g.beginPath(); g.ellipse(0, 0, s * 1.05, s * 0.6, 0, 0, 7); g.fill(); g.fillStyle = '#e8b89a'; g.beginPath(); g.arc(-s * 1.05, -sw * 0.6, s * 0.2, 0, 7); g.arc(s * 1.05, sw * 0.6, s * 0.2, 0, 7); g.fill();
        g.fillStyle = '#7a4a32'; g.beginPath(); g.arc(0, -s * 0.05, s * 0.62, 0, 7); g.fill(); g.fillStyle = '#8d5a3d'; g.beginPath(); g.arc(0, -s * 0.25, s * 0.4, 0, 7); g.fill(); g.restore(); } }
      g.restore();
      // 유리 틀
      g.strokeStyle = 'rgba(200,235,220,.5)'; g.lineWidth = 3; rrect(g, R.x, R.y, R.w, R.h, 14); g.stroke();
      // 생장등 빛줄기
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = R.x + R.w * (0.2 + i * 0.3); const gr = g.createLinearGradient(x, R.y, x, R.y + R.h); gr.addColorStop(0, 'rgba(255,100,200,.10)'); gr.addColorStop(1, 'rgba(255,100,200,0)'); g.fillStyle = gr; g.fillRect(x - R.w * 0.08, R.y, R.w * 0.16, R.h); } g.globalCompositeOperation = 'source-over';
      F.draw(g);
      // 조이스틱 표시
      if (st.joy) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(st.joy.x0, st.joy.y0, 46, 0, 7); g.stroke(); const dx = st.joy.x - st.joy.x0, dy = st.joy.y - st.joy.y0, L = Math.min(46, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(st.joy.x0 + Math.cos(a) * L, st.joy.y0 + Math.sin(a) * L, 20, 0, 7); g.fill(); }
      // HUD
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `900 26px "Noto Sans KR",sans-serif`;
      for (let i = 0; i < 3; i++) { g.fillStyle = i < st.hearts ? '#ff5252' : 'rgba(255,255,255,.2)'; heart(g, 30 + i * 34, 34, 13); }
      bar(g, 130, 24, Math.min(260, W * 0.35), 20, st.t / DUR, '#4fc3f7', `버티기 ${Math.max(0, Math.ceil(DUR - st.t))}초`);
      g.textAlign = 'left'; g.fillStyle = '#c5e1a5'; g.font = '900 20px "Noto Sans KR",sans-serif'; g.fillText(`새싹 ${st.seeds}`, 140 + Math.min(260, W * 0.35), 34);
    };

    await S.panel(introHtml({ tag: '3장 · 액션', title: '흔들리는 온실', mobile: S.mobile,
      story: '세계 지형관 천장의 화분 틀이 흔들리기 시작했다! 떨어지는 화분을 피하면서, 바닥에 떨어진 새싹 화분을 구해 내자.',
      rules: ['<b>빨간 점선 원</b>: 곧 화분이 떨어지는 자리. 그림자가 다 차기 전에 피하기', '<b>빨간 화살표</b> 쪽에서 화분이 굴러와요', '<b>파란 점선</b>이 보이면 곧 스프링클러 물줄기가 돌아요', '하트 3개로 40초 버티기 · <b>새싹</b>을 모으면 별이 늘어요'],
      kb: '방향키 / WASD 로 이동', touch: '화면 아무 곳이나 누른 채 끌면 그쪽으로 이동' }));
    for (;;) {
      reset(); await S.countdown(draw);
      window.__ARC = { win: () => { st.t = DUR; st.seeds = Math.max(st.seeds, 8); } };
      const res = await S.loop(update, draw);
      const stars = res === 'over' ? 1 : st.hearts === 3 && st.seeds >= 8 ? 3 : st.hearts >= 2 || st.seeds >= 6 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'over' ? '앗, 너무 많이 부딪혔어요' : '모두 피했다!', lines: [`남은 하트 <b>${Math.max(0, st.hearts)}</b> · 구한 새싹 <b>${st.seeds}</b>개`, '★★★: 하트 3개 그대로 + 새싹 8개 이상'] }));
      if (again === 1) { S.close(); resolve({ stars, seeds: st.seeds, hearts: st.hearts }); return; }
    }
  });
}
function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); }
