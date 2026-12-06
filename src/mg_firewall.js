// 5장 액션 미니게임 「기억 방화벽」 — 세로 슈팅: 쏟아지는 '리셋 명령'을 막고 기억 조각을 지켜라
import { stage, introHtml, resultHtml, fx, bar, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { sfx } from './ui.js';

const DUR = 48;
const WORDS = ['RESET', 'ERASE', 'SYNC', 'WIPE', 'NULL'];
const MEMS = ['계단', '작은 손', '라디오', '별', '비티', '토니', '빵 냄새', '사진'];

export function playFirewall() {
  return new Promise(async resolve => {
    const S = stage('firewall'); const F = fx();
    const st = {};
    const reset = () => Object.assign(st, { t: 0, x: 0.5, tx: 0.5, hp: 3, inv: 0, shot: 0, bullets: [], foes: [], ebul: [], mems: [], got: 0, kills: 0, spawn: 0.5, memT: 3, boss: null, bossDone: false, cols: Array.from({ length: 26 }, () => ({ y: Math.random(), sp: rnd(0.08, 0.25), s: Array.from({ length: 14 }, () => '0123456789ABCDEF'[Math.random() * 16 | 0]).join('') })), drag: false });
    reset();
    const geo = () => { const W = S.W, H = S.H; const u = Math.min(W, H * 0.75); const fw = Math.min(W, u * 1.15); return { W, H, u, fx: (W - fw) / 2, fw, py: H - Math.max(70, H * 0.12) }; };
    const X = (nx, G) => G.fx + nx * G.fw;
    S.onDown = p => { st.drag = true; const G = geo(); st.tx = clamp((p.x - G.fx) / G.fw, 0.04, 0.96); };
    S.onMove = t => { const G = geo(); st.tx = clamp((t.x - G.fx) / G.fw, 0.04, 0.96); };
    S.onUp = () => { st.drag = false; };
    // 휴대폰: 화면 왼쪽·오른쪽 끝에 누르고 있으면 움직이는 버튼
    if (S.mobile) {
      const mk = (cls, txt, dir) => { const b = document.createElement('button'); b.className = 'fwbtn ' + cls; b.innerHTML = txt; b.setAttribute('aria-label', dir < 0 ? '왼쪽으로' : '오른쪽으로');
        const on = e => { e.preventDefault(); e.stopPropagation(); st.hold = dir; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch {} };
        const off = e => { e.preventDefault(); if (st.hold === dir) st.hold = 0; b.classList.remove('on'); };
        b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', e => e.preventDefault());
        S.wrap.appendChild(b); return b; };
      mk('l', '◀', -1); mk('r', '▶', 1);
    }

    const addFoe = (kind, x, y, extra = {}) => st.foes.push({ kind, x, y, hp: kind === 'big' ? 4 : kind === 'boss' ? 60 : 1, r: kind === 'big' ? 0.06 : kind === 'boss' ? 0.14 : 0.035, word: pick(WORDS), t: 0, ph: Math.random() * 6, fire: rnd(1.5, 3.5), ...extra });
    const wave = () => {
      const T = st.t;
      if (T < 14) { const n = 5; const y0 = -0.05; for (let i = 0; i < n; i++) addFoe('grunt', 0.15 + i * 0.175, y0 - (i % 2) * 0.05, { vy: 0.07, sway: 0.08 }); return 2.6; }
      if (T < 30) { if (Math.random() < 0.5) { const x = rnd(0.1, 0.9); addFoe('diver', x, -0.05, { vy: 0.12 }); addFoe('diver', clamp(x + rnd(-0.3, 0.3), 0.08, 0.92), -0.12, { vy: 0.12 }); } else addFoe('big', rnd(0.2, 0.8), -0.06, { vy: 0.06, sway: 0.05 }); for (let i = 0; i < 3; i++) addFoe('grunt', rnd(0.1, 0.9), -0.05 - i * 0.06, { vy: 0.09, sway: 0.06 }); return 1.7; }
      if (!st.boss && !st.bossDone) { st.boss = true; addFoe('boss', 0.5, -0.15, { vy: 0.05, word: '강제 리셋' }); sfx('glitch'); F.text(geo().W / 2, geo().H * 0.3, '강제 리셋 프로토콜 접근!', '#ff8a80', 26); }
      addFoe(Math.random() < 0.6 ? 'grunt' : 'diver', rnd(0.1, 0.9), -0.05, { vy: 0.1, sway: 0.05 }); return 1.4;
    };
    const hit = G => { if (st.inv > 0) return; st.hp--; st.inv = 1.4; S.shake = 12; sfx('bad'); F.burst(X(st.x, G), G.py, '#ff5252', 18, 260); F.text(X(st.x, G), G.py - 40, '기억 손상!', '#ff8a80', 22); if (st.hp <= 0) { sfx('down'); S.end('over'); } };

    const update = dt => {
      const G = geo(); st.t += dt; st.inv = Math.max(0, st.inv - dt);
      for (const c of st.cols) { c.y += c.sp * dt; if (c.y > 1.2) { c.y = -0.3; } }
      const kx = (S.down('arrowright', 'd') ? 1 : 0) - (S.down('arrowleft', 'a') ? 1 : 0);
      if (kx) st.tx = clamp(st.tx + kx * dt * 0.9, 0.04, 0.96);
      if (st.hold) st.tx = clamp(st.tx + st.hold * dt * 1.05, 0.04, 0.96);
      st.x = lerp(st.x, st.tx, 1 - Math.pow(0.00005, dt));
      // 자동 발사
      st.shot -= dt; if (st.shot <= 0) { st.shot = 0.16; st.bullets.push({ x: st.x - 0.015, y: G.py / G.H - 0.04 }, { x: st.x + 0.015, y: G.py / G.H - 0.04 }); }
      for (const b of st.bullets) b.y -= dt * 1.5;
      st.bullets = st.bullets.filter(b => b.y > -0.05 && !b.dead);
      // 적
      st.spawn -= dt; if (st.spawn <= 0) st.spawn = wave();
      const px = st.x, py = G.py / G.H;
      for (const f of st.foes) {
        f.t += dt;
        if (f.kind === 'diver' && f.t > 0.8 && !f.locked) { f.locked = true; f.vx = (px - f.x) * 0.6; f.vy = 0.38; }
        if (f.kind === 'boss') { f.y = Math.min(0.2, f.y + f.vy * dt); f.x = 0.5 + Math.sin(f.t * 0.7) * 0.28; }
        else { f.y += f.vy * dt; f.x += (f.vx || 0) * dt + (f.sway ? Math.cos(f.t * 2 + f.ph) * f.sway * dt * 2 : 0); }
        f.fire -= dt; if (f.fire <= 0 && f.y > 0.02 && f.y < 0.7) { if (f.kind === 'boss') { for (let k = -2; k <= 2; k++) st.ebul.push({ x: f.x, y: f.y + 0.08, vx: k * 0.09, vy: 0.32 }); f.fire = 1.3; } else if (f.kind !== 'diver') { st.ebul.push({ x: f.x, y: f.y + 0.03, vx: (px - f.x) * 0.25, vy: 0.3 }); f.fire = rnd(2.2, 4); } else f.fire = 99; }
        for (const b of st.bullets) { if (b.dead) continue; if (Math.abs(b.x - f.x) < f.r * 0.9 && Math.abs(b.y - f.y) < f.r * (G.fw / G.H) * 0.9 + 0.01) { b.dead = true; f.hp--; f.flash = 0.08; if (f.hp <= 0) { f.dead = true; st.kills++; sfx(f.kind === 'boss' ? 'win' : 'spark'); F.burst(X(f.x, G), f.y * G.H, f.kind === 'boss' ? '#ffd54f' : '#ff7043', f.kind === 'boss' ? 40 : 12, f.kind === 'boss' ? 380 : 200); if (f.kind === 'boss') { st.bossDone = true; S.shake = 16; F.text(G.W / 2, G.H * 0.35, '강제 리셋 차단!', '#fff59d', 32); } if (f.kind === 'big') for (const s of [-1, 1]) addFoe('grunt', f.x + s * 0.04, f.y, { vy: 0.12, vx: s * 0.12 }); } } }
        if (!f.dead && Math.abs(f.x - px) < f.r + 0.03 && Math.abs(f.y - py) < 0.04 + f.r * 0.5) { if (f.kind !== 'boss') f.dead = true; hit(G); }
        f.flash = Math.max(0, (f.flash || 0) - dt);
      }
      st.foes = st.foes.filter(f => !f.dead && f.y < 1.1);
      for (const e of st.ebul) { e.x += e.vx * dt; e.y += e.vy * dt; if (Math.abs(e.x - px) < 0.025 && Math.abs(e.y - py) < 0.03) { e.dead = true; hit(G); } }
      st.ebul = st.ebul.filter(e => !e.dead && e.y < 1.05 && e.x > -0.05 && e.x < 1.05);
      // 기억 조각
      st.memT -= dt; if (st.memT <= 0) { st.mems.push({ x: rnd(0.08, 0.92), y: -0.04, s: pick(MEMS), t: 0 }); st.memT = rnd(2.4, 3.6); }
      for (const m of st.mems) { m.t += dt; m.y += dt * 0.16; m.x += Math.sin(m.t * 2) * dt * 0.05; if (Math.abs(m.x - px) < 0.05 && Math.abs(m.y - py) < 0.05) { m.got = true; st.got++; sfx('up'); F.burst(X(m.x, G), m.y * G.H, '#80deea', 14, 180); F.text(X(m.x, G), m.y * G.H - 26, `기억: ${m.s}`, '#b2ebf2', 20); if (st.got % 4 === 0 && st.hp < 3) { st.hp++; F.text(X(px, G), G.py - 60, '무결성 +1', '#a5d6a7', 22); } } }
      st.mems = st.mems.filter(m => !m.got && m.y < 1.05);
      F.update(dt, 200);
      if (st.bossDone && st.foes.length === 0 && st.t > 30) S.end('clear');
      if (st.t >= DUR + 8) S.end(st.bossDone ? 'clear' : 'time');
    };

    const draw = (g, W, H) => {
      const G = geo();
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a0614'); bg.addColorStop(1, '#0a1a24'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // 흐르는 코드 기둥
      g.font = '12px monospace'; g.textAlign = 'center';
      st.cols.forEach((c, i) => { const x = (i + 0.5) / st.cols.length * W; for (let k = 0; k < c.s.length; k++) { const y = (c.y * H) - k * 14; if (y < -14 || y > H) continue; g.fillStyle = `rgba(${k === 0 ? '180,255,255' : '60,200,220'},${(1 - k / c.s.length) * 0.22})`; g.fillText(c.s[k], x, y); } });
      // 경기장 테두리 + 격자
      g.strokeStyle = 'rgba(111,211,255,.12)'; g.lineWidth = 1; for (let y = (st.t * 60) % 40; y < H; y += 40) { g.beginPath(); g.moveTo(G.fx, y); g.lineTo(G.fx + G.fw, y); g.stroke(); }
      g.strokeStyle = 'rgba(111,211,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(G.fx, 0); g.lineTo(G.fx, H); g.moveTo(G.fx + G.fw, 0); g.lineTo(G.fx + G.fw, H); g.stroke();
      // 기억 조각
      for (const m of st.mems) { const x = X(m.x, G), y = m.y * H, s = G.u * 0.03; g.save(); g.translate(x, y); g.rotate(m.t * 1.5); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(128,222,234,.25)'; g.beginPath(); g.arc(0, 0, s * 1.8, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#b2ebf2'; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.7, 0); g.lineTo(0, s); g.lineTo(-s * 0.7, 0); g.closePath(); g.fill(); g.restore(); g.fillStyle = 'rgba(224,247,250,.8)'; g.font = '700 11px "Noto Sans KR",sans-serif'; g.fillText(m.s, x, y + s * 2.2); }
      // 적
      for (const f of st.foes) { const x = X(f.x, G), y = f.y * H, r = f.r * G.fw;
        if (f.kind === 'boss') { g.save(); g.translate(x, y); g.fillStyle = f.flash ? '#fff' : '#b71c1c'; rrect(g, -r, -r * 0.6, r * 2, r * 1.2, 12); g.fill(); g.strokeStyle = '#ff8a80'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffebee'; g.font = `900 ${Math.round(r * 0.32)}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.word, 0, -r * 0.05); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(-r, r * 0.7, r * 2, 8); g.fillStyle = '#ff5252'; g.fillRect(-r, r * 0.7, r * 2 * f.hp / 60, 8); g.restore(); continue; }
        g.save(); g.translate(x, y); g.rotate(Math.sin(f.t * 3 + f.ph) * 0.1);
        g.fillStyle = f.flash ? '#ffffff' : f.kind === 'big' ? '#8e24aa' : f.kind === 'diver' ? '#ff6f00' : '#d32f2f'; rrect(g, -r, -r * 0.62, r * 2, r * 1.24, r * 0.25); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${Math.max(9, Math.round(r * 0.5))}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.kind === 'diver' ? '▼' : f.word, 0, 1); g.restore(); }
      // 적 탄
      for (const e of st.ebul) { const x = X(e.x, G), y = e.y * H; g.fillStyle = 'rgba(255,82,82,.35)'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#ffcdd2'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
      // 내 탄
      g.fillStyle = '#80deea'; for (const b of st.bullets) { const x = X(b.x, G), y = b.y * H; g.fillRect(x - 2, y - 10, 4, 14); }
      // 코어 (플레이어)
      { const x = X(st.x, G), y = G.py, s = G.u * 0.045; if (!(st.inv > 0 && Math.floor(st.t * 14) % 2)) { g.save(); g.translate(x, y);
        g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 0, 0, 0, s * 2.4); gl.addColorStop(0, 'rgba(111,211,255,.55)'); gl.addColorStop(1, 'rgba(111,211,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, s * 2.4, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#e0f7fa'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + st.t; g.lineTo(Math.cos(a) * s, Math.sin(a) * s); } g.closePath(); g.fill();
        g.fillStyle = '#26c6da'; g.beginPath(); g.arc(0, 0, s * 0.5, 0, 7); g.fill(); g.fillStyle = '#004d40'; g.font = `900 ${Math.round(s * 0.55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 0, 1);
        g.restore(); } }
      F.draw(g);
      // HUD
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 15px "Noto Sans KR",sans-serif'; g.fillStyle = '#b2ebf2'; g.fillText('코어 무결성', 16, 26);
      for (let i = 0; i < 3; i++) { g.fillStyle = i < st.hp ? '#4dd0e1' : 'rgba(255,255,255,.15)'; rrect(g, 104 + i * 26, 16, 20, 20, 5); g.fill(); }
      bar(g, 190, 18, Math.min(220, W * 0.3), 16, Math.min(1, st.t / DUR), '#ef5350', st.bossDone ? '차단 완료' : '리셋 신호 수신 중');
      g.textAlign = 'right'; g.fillStyle = '#b2ebf2'; g.font = '900 18px "Noto Sans KR",sans-serif'; g.fillText(`지킨 기억 ${st.got}`, W - 16, 26);
    };

    await S.panel(introHtml({ tag: '5장 · 액션', title: '기억 방화벽', mobile: S.mobile,
      story: '넥서스의 소집 명령이 오드리의 코어로 강제로 밀려든다. 리셋 명령을 막아 내고, 흩어지는 기억 조각을 붙잡아라!',
      rules: ['방화벽 펄스는 <b>자동으로</b> 나가요. 움직여서 조준하고 피하기', '빨간 신호에 닿으면 <b>코어 무결성</b>이 줄어요. 3칸이 모두 사라지면 실패', '파란 <b>기억 조각</b>을 4개 모을 때마다 무결성 1칸 회복', '마지막에 나타나는 <b>강제 리셋 프로토콜</b>을 막아 내기'],
      kb: '← → (A D) 이동', touch: '화면 <b>왼쪽 끝 ◀</b>, <b>오른쪽 끝 ▶</b> 버튼을 누르고 있으면 움직여요 (가운데를 끌어도 돼요)' }));
    for (;;) {
      reset(); await S.countdown(draw);
      window.__ARC = { win: () => { st.foes = []; st.bossDone = true; st.t = Math.max(st.t, 31); st.got = Math.max(st.got, 6); } };
      const res = await S.loop(update, draw);
      const stars = res === 'over' ? 1 : res === 'clear' && st.hp >= 3 && st.got >= 6 ? 3 : res === 'clear' ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'over' ? '코어가 흔들렸다… 다시!' : res === 'clear' ? '강제 리셋 차단!' : '버텨 냈지만 프로토콜이 남았다', lines: [`코어 무결성 <b>${Math.max(0, st.hp)}</b> · 지킨 기억 <b>${st.got}</b>개 · 막은 명령 <b>${st.kills}</b>개`, '★★★: 차단 + 무결성 3칸 + 기억 6개 이상'] }));
      if (again === 1) { S.close(); resolve({ stars, got: st.got }); return; }
    }
  });
}
