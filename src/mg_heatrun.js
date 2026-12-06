// 2장 액션 미니게임 「폭염 수거 달리기」 — 3차선 달리기: 재활용품 줍기, 장애물 피하기(차선 바꾸기·점프), 체온 관리
import { stage, introHtml, resultHtml, fx, bar, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { sfx } from './ui.js';

const DUR = 45, ZMAX = 60, K = 7.5;
const TYPES = {
  can: { kind: 'item', pts: 10, col: '#e53935', label: '+10' }, bottle: { kind: 'item', pts: 10, col: '#43a047', label: '+10' }, box: { kind: 'item', pts: 10, col: '#a1887f', label: '+10' },
  battery: { kind: 'item', pts: 30, col: '#fdd835', label: '+30 배터리!' }, ice: { kind: 'cool', pts: 5, col: '#4fc3f7', label: '시원해!' },
  cone: { kind: 'obs', jump: true }, vent: { kind: 'obs', jump: true }, robot: { kind: 'obs', jump: false }, barrier: { kind: 'obs', jump: false },
};

export function playHeatRun() {
  return new Promise(async resolve => {
    const S = stage('heatrun'); const F = fx();
    const st = { t: 0, speed: 16, lane: 0, lx: 0, jy: 0, vy: 0, heat: 20, score: 0, items: 0, hits: 0, inv: 0, objs: [], spawn: 0.6, run: 0, over: false, deco: [], blink: 0 };
    for (let z = 0; z < ZMAX; z += 6) st.deco.push({ z, side: -1, h: rnd(0.6, 1.4), c: pick(['#c2563a', '#9c4f3b', '#d08a4b', '#7b5d4a']) }, { z: z + 3, side: 1, h: rnd(0.6, 1.4), c: pick(['#b8443a', '#8d5a44', '#c4733f', '#6d5a50']) });
    const geo = () => { const W = S.W, H = S.H; return { W, H, hz: H * 0.36, by: H * 0.98, cx: W / 2, rw: Math.min(W * 0.46, H * 0.9) }; };
    const proj = (z, lane, G) => { const s0 = 1 / (1 + K), s = (1 / (1 + K * z / ZMAX) - s0) / (1 - s0); return { y: G.hz + (G.by - G.hz) * s, x: G.cx + lane * G.rw * 0.62 * s, s }; };
    const lanesX = [-1, 0, 1];

    // 입력
    const move = d => { const n = clamp(st.lane + d, -1, 1); if (n !== st.lane) { st.lane = n; sfx('tick'); } };
    const jump = () => { if (st.jy <= 0.001) { st.vy = 7.2; sfx('whoosh'); } };
    S.onUp = t => { const dx = t.x - t.x0, dy = t.y - t.y0; if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1); else if (dy < -30 || (Math.abs(dx) < 14 && Math.abs(dy) < 14)) jump(); };

    const spawn = () => {
      const r = Math.random(), lane = pick(lanesX);
      if (r < 0.42) { const t = pick(['cone', 'vent', 'robot', 'barrier', 'cone', 'vent']); st.objs.push({ type: t, lane, z: ZMAX, ...TYPES[t] });
        if (st.t > 15 && Math.random() < 0.35) { const l2 = pick(lanesX.filter(x => x !== lane)); st.objs.push({ type: 'robot', lane: l2, z: ZMAX + 2, ...TYPES.robot }); } }
      else if (r < 0.9) { const t = Math.random() < 0.1 ? 'battery' : pick(['can', 'bottle', 'box']); for (let i = 0; i < 3; i++) st.objs.push({ type: t, lane, z: ZMAX + i * 3, ...TYPES[t], bob: Math.random() * 6 }); }
      else st.objs.push({ type: 'ice', lane, z: ZMAX, ...TYPES.ice, bob: 0 });
    };

    const update = dt => {
      st.t += dt; st.run += dt * st.speed; st.speed = 16 + st.t * 0.32; st.inv = Math.max(0, st.inv - dt); st.blink += dt;
      if (S.any('arrowleft', 'a')) move(-1); if (S.any('arrowright', 'd')) move(1); if (S.any('arrowup', 'w', ' ')) jump();
      st.lx = lerp(st.lx, st.lane, 1 - Math.pow(0.0001, dt));
      st.vy -= 22 * dt; st.jy = Math.max(0, st.jy + st.vy * dt); if (st.jy === 0 && st.vy < 0) { if (st.vy < -6) F.burst(S.W / 2 + st.lx * 60, S.H * 0.9, 'rgba(200,180,150,.8)', 6, 80); st.vy = 0; }
      st.heat = clamp(st.heat + dt * (1.4 + st.t * 0.02), 0, 100);
      st.spawn -= dt; if (st.spawn <= 0) { spawn(); st.spawn = Math.max(0.42, 1.05 - st.t * 0.012) * rnd(0.8, 1.2); }
      for (const d of st.deco) { d.z -= st.speed * dt; if (d.z < -2) { d.z += ZMAX + 4; d.h = rnd(0.6, 1.4); } }
      const G = geo();
      for (const o of st.objs) {
        o.z -= st.speed * dt;
        if (!o.done && o.z < 1.1 && o.z > -0.6 && Math.abs(o.lane - st.lx) < 0.45) {
          if (o.kind === 'obs') { if (o.jump && st.jy > 0.55) continue; if (st.inv > 0) continue; o.done = true; st.hits++; st.heat = clamp(st.heat + 18, 0, 100); st.inv = 1.0; S.shake = 10; sfx('bad'); F.text(G.cx + st.lx * G.rw * 0.62, G.H * 0.62, '앗 뜨거!', '#ff7043', 26); }
          else { o.done = true; o.gone = true; st.score += o.pts; if (o.kind === 'cool') { st.heat = clamp(st.heat - 22, 0, 100); sfx('up'); } else { st.items++; sfx(o.type === 'battery' ? 'win' : 'ok'); } const p = proj(Math.max(0, o.z), o.lane, G); F.burst(p.x, p.y - 30, o.col, 12, 180); F.text(p.x, p.y - 60, o.label, o.kind === 'cool' ? '#81d4fa' : '#fff59d', 22); }
        }
      }
      st.objs = st.objs.filter(o => o.z > -3 && !o.gone);
      F.update(dt);
      if (st.heat >= 100) { st.over = true; sfx('down'); S.end('over'); }
      if (st.t >= DUR) { sfx('win'); S.end('clear'); }
    };

    const drawWorld = (g, W, H) => {
      const G = geo();
      // 하늘
      const sk = g.createLinearGradient(0, 0, 0, G.hz); sk.addColorStop(0, '#f4a259'); sk.addColorStop(0.6, '#f7c873'); sk.addColorStop(1, '#fde2a6'); g.fillStyle = sk; g.fillRect(0, 0, W, G.hz + 2);
      const sun = g.createRadialGradient(W * 0.72, G.hz * 0.45, 0, W * 0.72, G.hz * 0.45, G.hz * 0.6); sun.addColorStop(0, 'rgba(255,255,230,1)'); sun.addColorStop(0.18, 'rgba(255,240,180,.95)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, G.hz);
      // 먼 도시 실루엣
      g.fillStyle = 'rgba(150,90,70,.55)'; for (let i = 0, x = 0; x < W; i++) { const w = 30 + ((i * 53) % 40), hh = 30 + ((i * 97) % 70); g.fillRect(x, G.hz - hh, w, hh); x += w + 4; }
      g.fillStyle = 'rgba(120,70,60,.7)'; for (let i = 0, x = -20; x < W; i++) { const w = 46 + ((i * 31) % 50), hh = 18 + ((i * 71) % 40); g.fillRect(x, G.hz - hh, w, hh); x += w + 10; }
      // 땅
      g.fillStyle = '#b88a5a'; g.fillRect(0, G.hz, W, H - G.hz);
      // 도로 (사다리꼴)
      const p0 = proj(ZMAX, 0, G), p1 = proj(0, 0, G);
      const edge = (z, side, w = 1.0) => { const p = proj(z, side * 1.62 * w, G); return p; };
      g.fillStyle = '#4a4744'; g.beginPath(); const a = edge(ZMAX, -1), b = edge(ZMAX, 1), c = edge(-1, 1), d = edge(-1, -1); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.fill();
      // 인도 띠
      for (const side of [-1, 1]) { g.fillStyle = '#cdb79a'; g.beginPath(); const e1 = edge(ZMAX, side), e2 = edge(ZMAX, side * 1.5), e3 = edge(-1, side * 1.5), e4 = edge(-1, side); g.moveTo(e1.x, e1.y); g.lineTo(e2.x, e2.y); g.lineTo(e3.x, e3.y); g.lineTo(e4.x, e4.y); g.fill(); }
      // 연석 줄무늬 + 차선 점선 (흐르는 느낌)
      const ph = (st.run % 6);
      for (let z = -ph; z < ZMAX; z += 6) { const z2 = z + 3; for (const side of [-1, 1]) { const q1 = edge(Math.max(0, z), side), q2 = edge(Math.max(0, z2), side), q3 = edge(Math.max(0, z2), side * 1.06), q4 = edge(Math.max(0, z), side * 1.06); g.fillStyle = '#d84b3a'; g.beginPath(); g.moveTo(q1.x, q1.y); g.lineTo(q2.x, q2.y); g.lineTo(q3.x, q3.y); g.lineTo(q4.x, q4.y); g.fill(); }
        for (const lx of [-0.5, 0.5]) { const u1 = proj(Math.max(0, z), lx, G), u2 = proj(Math.max(0, z + 2), lx, G); g.strokeStyle = 'rgba(255,240,200,.85)'; g.lineWidth = Math.max(1, 5 * u1.s); g.beginPath(); g.moveTo(u1.x, u1.y); g.lineTo(u2.x, u2.y); g.stroke(); } }
      // 열기 아지랑이
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = G.hz + 8 + i * 9; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * 0.05 + st.t * 4 + i) * 2); g.stroke(); }
      // 양옆 건물 (멀리서부터)
      const deco = st.deco.slice().sort((a, b) => b.z - a.z);
      for (const dd of deco) { if (dd.z < 0) continue; const n = proj(dd.z, dd.side * 1.55, G), f = proj(dd.z + 5, dd.side * 1.55, G); const hn = 260 * n.s * dd.h, hf = 260 * f.s * dd.h; const out = proj(dd.z, dd.side * 3.6, G);
        g.fillStyle = dd.c; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(n.x, n.y); g.lineTo(n.x, n.y - hn); g.lineTo(f.x, f.y - hf); g.fill();
        g.fillStyle = shade(dd.c, 0.82); g.beginPath(); g.moveTo(n.x, n.y); g.lineTo(out.x, n.y); g.lineTo(out.x, n.y - hn); g.lineTo(n.x, n.y - hn); g.fill();
        g.fillStyle = 'rgba(255,230,170,.55)'; for (let k = 1; k < 4; k++) { const yy = n.y - hn * k / 4.2; g.fillRect(Math.min(n.x, out.x) + Math.abs(out.x - n.x) * 0.18, yy, Math.abs(out.x - n.x) * 0.22, hn * 0.1); g.fillRect(Math.min(n.x, out.x) + Math.abs(out.x - n.x) * 0.6, yy, Math.abs(out.x - n.x) * 0.22, hn * 0.1); }
        g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(Math.min(n.x, out.x), n.y - hn, Math.abs(out.x - n.x), 6 * n.s); }
      // 물건·장애물
      for (const o of st.objs.slice().sort((a, b) => b.z - a.z)) { if (o.z < -1.5) continue; drawObj(g, o, proj(Math.max(-1.4, o.z), o.lane, G), st.t); }
      // 오드리 (뒷모습)
      drawRunner(g, G.cx + st.lx * G.rw * 0.62, G.H * 0.9, Math.min(1.25, G.rw / 260), st, st.inv > 0 && Math.floor(st.blink * 12) % 2);
      // 열기 테두리
      if (st.heat > 70) { const a2 = (st.heat - 70) / 30; const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(255,60,20,0)'); v.addColorStop(1, `rgba(255,60,20,${0.45 * a2 * (0.75 + 0.25 * Math.sin(st.t * 8))})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      F.draw(g);
      // HUD
      const m = 14; bar(g, m, m, Math.min(280, W * 0.42), 26, st.heat / 100, st.heat > 70 ? '#ef5350' : st.heat > 45 ? '#ffa726' : '#66bb6a', `체온 ${(36 + st.heat * 0.06).toFixed(1)}°`);
      bar(g, m, m + 34, Math.min(280, W * 0.42), 14, st.t / DUR, '#4fc3f7');
      g.textAlign = 'right'; g.textBaseline = 'top'; g.font = '900 28px "Noto Sans KR",sans-serif'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.4)'; g.strokeText(`${st.score}점`, W - 16, m + 56); g.fillStyle = '#fff'; g.fillText(`${st.score}점`, W - 16, m + 56);
      g.font = '700 14px "Noto Sans KR",sans-serif'; g.fillText(`주운 재활용품 ${st.items}`, W - 16, m + 90);
    };

    await S.panel(introHtml({ tag: '2장 · 액션', title: '폭염 수거 달리기', mobile: S.mobile,
      story: '골목이 좁아 수거 트럭이 못 들어간다. 손수레를 끌고 달리며 재활용품을 주워 모으자. 아스팔트는 38도. 체온이 넘치면 멈춘다!',
      rules: ['캔·병·종이 상자를 주우면 점수, <b>배터리</b>는 큰 점수', '고깔·뜨거운 증기 구멍은 <b>점프</b>로 넘고, 배달 로봇·바리케이드는 <b>옆 차선</b>으로 피하기', '부딪히거나 시간이 지나면 체온이 올라요. <b>파란 냉각 팩</b>으로 식히기', '45초 동안 버티면 성공'],
      kb: '← → (A D) 차선 바꾸기 · ↑ / 스페이스 점프', touch: '왼쪽·오른쪽으로 밀기: 차선 바꾸기 · 위로 밀거나 톡 누르기: 점프' }));
    for (;;) {
      Object.assign(st, { t: 0, speed: 16, lane: 0, lx: 0, jy: 0, vy: 0, heat: 20, score: 0, items: 0, hits: 0, inv: 0, objs: [], spawn: 0.6, run: 0, over: false });
      await S.countdown(drawWorld);
      window.__ARC = { win: () => { st.t = DUR; st.score = Math.max(st.score, 400); } };
      const res = await S.loop(update, drawWorld);
      const stars = res === 'over' ? 1 : st.score >= 380 && st.hits <= 2 ? 3 : st.score >= 220 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'over' ? '과열! 잠깐 쉬어야 해요' : '수거 완료', lines: [`점수 <b>${st.score}</b> · 주운 재활용품 <b>${st.items}</b>개 · 부딪힘 <b>${st.hits}</b>번`, res === 'over' ? '다시 하면 냉각 팩을 꼭 챙겨 보세요.' : '★★★: 380점 이상 + 부딪힘 2번 이하'] }));
      if (again === 1) { S.close(); resolve({ stars, score: st.score }); return; }
    }
  });
}

function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return `rgb(${r},${g},${b})`; }

function drawObj(g, o, p, t) {
  const s = p.s * 1.1; if (s < 0.02) return; const x = p.x, y = p.y;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 0, 40 * s, 10 * s, 0, 0, 7); g.fill();
  const bob = o.kind !== 'obs' ? Math.sin(t * 5 + (o.bob || 0)) * 6 * s - 26 * s : 0;
  g.translate(0, bob);
  switch (o.type) {
    case 'can': g.fillStyle = '#c62828'; rrect(g, -12 * s, -40 * s, 24 * s, 40 * s, 5 * s); g.fill(); g.fillStyle = '#eceff1'; g.fillRect(-12 * s, -40 * s, 24 * s, 6 * s); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-7 * s, -34 * s, 4 * s, 28 * s); break;
    case 'bottle': g.fillStyle = 'rgba(76,175,80,.85)'; rrect(g, -11 * s, -44 * s, 22 * s, 44 * s, 8 * s); g.fill(); g.fillRect(-5 * s, -56 * s, 10 * s, 14 * s); g.fillStyle = '#1b5e20'; g.fillRect(-6 * s, -60 * s, 12 * s, 5 * s); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-6 * s, -38 * s, 4 * s, 30 * s); break;
    case 'box': g.fillStyle = '#b58a5c'; g.fillRect(-20 * s, -34 * s, 40 * s, 34 * s); g.fillStyle = '#9c7048'; g.fillRect(-20 * s, -34 * s, 40 * s, 8 * s); g.fillStyle = '#e8d3b0'; g.fillRect(-4 * s, -34 * s, 8 * s, 34 * s); break;
    case 'battery': g.shadowColor = '#fff176'; g.shadowBlur = 18 * s; g.fillStyle = '#212121'; rrect(g, -12 * s, -46 * s, 24 * s, 46 * s, 4 * s); g.fill(); g.fillStyle = '#fdd835'; g.fillRect(-12 * s, -46 * s, 24 * s, 16 * s); g.fillRect(-4 * s, -52 * s, 8 * s, 6 * s); g.shadowBlur = 0; g.fillStyle = '#fdd835'; g.font = `900 ${18 * s}px sans-serif`; g.textAlign = 'center'; g.fillText('+', 0, -14 * s); break;
    case 'ice': g.shadowColor = '#81d4fa'; g.shadowBlur = 20 * s; g.fillStyle = '#4fc3f7'; rrect(g, -18 * s, -30 * s, 36 * s, 30 * s, 8 * s); g.fill(); g.shadowBlur = 0; g.fillStyle = '#e1f5fe'; g.font = `900 ${16 * s}px sans-serif`; g.textAlign = 'center'; g.fillText('❄', 0, -9 * s); break;
    case 'cone': g.fillStyle = '#ff6d00'; g.beginPath(); g.moveTo(-18 * s, 0); g.lineTo(18 * s, 0); g.lineTo(5 * s, -50 * s); g.lineTo(-5 * s, -50 * s); g.fill(); g.fillStyle = '#fff'; g.fillRect(-12 * s, -24 * s, 24 * s, 7 * s); g.fillStyle = '#e65100'; g.fillRect(-22 * s, -4 * s, 44 * s, 5 * s); break;
    case 'vent': { const pulse = 0.6 + 0.4 * Math.sin(t * 10); g.fillStyle = '#3e2723'; g.beginPath(); g.ellipse(0, -2 * s, 40 * s, 11 * s, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,110,40,${0.7 * pulse})`; g.beginPath(); g.ellipse(0, -2 * s, 30 * s, 7 * s, 0, 0, 7); g.fill();
      for (let i = 0; i < 4; i++) { const yy = -((t * 60 + i * 18) % 70) * s; g.fillStyle = `rgba(255,255,255,${0.35 * (1 + yy / (70 * s))})`; g.beginPath(); g.arc(Math.sin(t * 3 + i) * 10 * s, yy - 8 * s, (8 + i * 2) * s, 0, 7); g.fill(); } break; }
    case 'robot': g.fillStyle = '#eceff1'; rrect(g, -26 * s, -78 * s, 52 * s, 62 * s, 12 * s); g.fill(); g.fillStyle = '#26c6da'; rrect(g, -18 * s, -70 * s, 36 * s, 18 * s, 6 * s); g.fill(); g.fillStyle = '#004d40'; g.fillRect(-10 * s, -64 * s, 6 * s, 6 * s); g.fillRect(4 * s, -64 * s, 6 * s, 6 * s); g.fillStyle = '#ff7043'; rrect(g, -20 * s, -44 * s, 40 * s, 16 * s, 4 * s); g.fill(); g.fillStyle = '#37474f'; for (const wx of [-18, 18]) { g.beginPath(); g.arc(wx * s, -10 * s, 10 * s, 0, 7); g.fill(); } break;
    case 'barrier': g.fillStyle = '#eee'; g.fillRect(-42 * s, -46 * s, 84 * s, 22 * s); g.save(); g.beginPath(); g.rect(-42 * s, -46 * s, 84 * s, 22 * s); g.clip(); g.fillStyle = '#e53935'; for (let k = -6; k < 8; k++) { g.beginPath(); g.moveTo((k * 16) * s, -46 * s); g.lineTo((k * 16 + 10) * s, -46 * s); g.lineTo((k * 16 - 12) * s, -24 * s); g.lineTo((k * 16 - 22) * s, -24 * s); g.fill(); } g.restore(); g.fillStyle = '#616161'; g.fillRect(-36 * s, -24 * s, 6 * s, 24 * s); g.fillRect(30 * s, -24 * s, 6 * s, 24 * s); break;
  }
  g.restore();
}

function drawRunner(g, x, y, sc, st, hide) {
  if (hide) return;
  const t = st.t * 11, jy = st.jy * 34 * sc, sw = Math.sin(t);
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0, 34 * sc * (1 - st.jy * 0.15), 9 * sc, 0, 0, 7); g.fill();
  g.translate(0, -jy);
  const air = st.jy > 0.05;
  // 다리
  g.strokeStyle = '#2b2b33'; g.lineWidth = 11 * sc; g.lineCap = 'round';
  const l1 = air ? 0.5 : sw, l2 = air ? -0.3 : -sw;
  g.beginPath(); g.moveTo(-8 * sc, -48 * sc); g.lineTo(-10 * sc + l1 * 6 * sc, -22 * sc); g.lineTo(-9 * sc, -4 * sc - Math.max(0, l1) * 10 * sc); g.stroke();
  g.beginPath(); g.moveTo(8 * sc, -48 * sc); g.lineTo(10 * sc + l2 * 6 * sc, -22 * sc); g.lineTo(9 * sc, -4 * sc - Math.max(0, l2) * 10 * sc); g.stroke();
  g.fillStyle = '#f5f5f5'; for (const [fx, l] of [[-9, l1], [9, l2]]) { g.beginPath(); g.ellipse(fx * sc, -3 * sc - Math.max(0, l) * 10 * sc, 7 * sc, 4 * sc, 0, 0, 7); g.fill(); }
  // 몸통
  g.fillStyle = '#26262c'; rrect(g, -17 * sc, -88 * sc, 34 * sc, 44 * sc, 10 * sc); g.fill();
  g.fillStyle = '#3a3a44'; g.fillRect(-17 * sc, -52 * sc, 34 * sc, 6 * sc);
  // 팔
  g.strokeStyle = '#e8b89a'; g.lineWidth = 8 * sc;
  g.beginPath(); g.moveTo(-16 * sc, -82 * sc); g.lineTo(-24 * sc, -62 * sc - sw * 8 * sc); g.stroke();
  g.beginPath(); g.moveTo(16 * sc, -82 * sc); g.lineTo(24 * sc, -62 * sc + sw * 8 * sc); g.stroke();
  g.strokeStyle = '#26262c'; g.lineWidth = 10 * sc; g.beginPath(); g.moveTo(-15 * sc, -84 * sc); g.lineTo(-19 * sc, -74 * sc); g.moveTo(15 * sc, -84 * sc); g.lineTo(19 * sc, -74 * sc); g.stroke();
  // 머리 (단발 뒷모습)
  g.fillStyle = '#e8b89a'; g.fillRect(-5 * sc, -96 * sc, 10 * sc, 10 * sc);
  g.fillStyle = '#7a4a32'; g.beginPath(); g.ellipse(0, -110 * sc, 19 * sc, 20 * sc, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-19 * sc, -112 * sc); g.quadraticCurveTo(-22 * sc, -92 * sc, -14 * sc, -88 * sc); g.lineTo(14 * sc, -88 * sc); g.quadraticCurveTo(22 * sc, -92 * sc, 19 * sc, -112 * sc); g.fill();
  g.strokeStyle = 'rgba(255,210,170,.35)'; g.lineWidth = 2 * sc; g.beginPath(); g.arc(0, -112 * sc, 13 * sc, -2.6, -1.4); g.stroke();
  g.restore();
}
