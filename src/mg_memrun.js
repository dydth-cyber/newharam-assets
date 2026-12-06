// 7장 액션 「기억 터널」 — 리셋 신호가 밀려오는 오드리의 코어 속을 달리며 도담의 기억 조각을 모은다
// 원통 터널 안쪽 벽을 따라 빛(오드리)이 돌고, 가운데에서 다가오는 기억 조각은 모으고 잡음 벽은 피한다
// 30초마다 빨라지고, 마지막에는 틈이 하나뿐인 '리셋 고리'가 연달아 온다
import { stage, introHtml, resultHtml, fx, rrect, clamp, lerp, rnd, pick, setGate, applyGate } from './arcade.js';
import { sfx } from './ui.js';

const DUR = 55;
const TAU = Math.PI * 2;
const WORDS = ['작은 손', '자장가', '복숭아 볼', '계단', '"먼저 데려가 줘"', '따뜻한 우유', '별자리판', '"금방 따라갈게"', '웃음소리', '빨간 우산', '노래', '창가'];

export function playMemRun() {
  return new Promise(async resolve => {
    const S = stage('memrun'); const F = fx();
    const st = {};
    const reset = () => Object.assign(st, { t: 0, a: Math.PI / 2, va: 0, hearts: 5, inv: 0, got: 0, miss: 0, obs: [], spawn: 0.8, gateT: 0, words: [], speed: 0.42, flash: 0 });
    // 화면 좌표: 깊이 z(0=멀리 가운데, 1=플레이어 고리) → 반지름
    const rad = z => { const Rm = Math.min(S.W, S.H) * 0.44; return Rm * Math.pow(z, 2.2) + 6; };
    const CX = () => S.W / 2, CY = () => S.H * 0.53;
    const toXY = (a, z) => [CX() + Math.cos(a) * rad(z), CY() + Math.sin(a) * rad(z) * 0.92];
    const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    // 터치: 화면을 누른 쪽으로 돈다 (왼쪽 절반 = 반시계, 오른쪽 = 시계), 또는 끌면 그 방향으로
    let touchDir = 0;
    S.onDown = p => { touchDir = p.x < S.W / 2 ? -1 : 1; };
    S.onMove = t => { touchDir = t.x < S.W / 2 ? -1 : 1; };
    S.onUp = () => { touchDir = 0; };

    const spawnObs = () => {
      const ph = st.t / DUR;
      if (ph > 0.78 && st.gateT <= 0) { // 리셋 고리: 틈이 하나
        const gap = rnd(0, TAU), w = lerp(1.15, 0.85, (ph - 0.78) / 0.22);
        st.obs.push({ kind: 'gate', a: gap, w, z: 0.02 }); st.gateT = 1.35; return;
      }
      const r = Math.random();
      if (r < 0.42) st.obs.push({ kind: 'frag', a: rnd(0, TAU), z: 0.02, w: 0.32, word: pick(WORDS) });
      else { const n = ph < 0.35 ? 1 : ph < 0.65 ? pick([1, 2]) : pick([2, 3]); const base = rnd(0, TAU); for (let i = 0; i < n; i++) st.obs.push({ kind: 'noise', a: base + i * TAU / n + rnd(-0.3, 0.3), w: lerp(0.55, 0.9, ph), z: 0.02 }); }
    };
    const hurt = () => { if (st.inv > 0) return; st.hearts--; st.inv = 1.2; S.shake = 12; st.flash = 1; sfx('bad'); const [x, y] = toXY(st.a, 1); F.text(x, y - 34, '리셋 잡음!', '#ff8a80', 24); if (st.hearts <= 0) { sfx('lose'); S.end('over'); } };

    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt); st.flash = Math.max(0, st.flash - dt * 2); st.gateT -= dt;
      const ph = st.t / DUR; st.speed = lerp(0.42, 0.78, ph);
      const dir = (S.down('arrowleft', 'a') ? -1 : 0) + (S.down('arrowright', 'd') ? 1 : 0) || touchDir;
      // 왼쪽을 누르면 화면에서 왼쪽으로 도는 느낌이 나도록 방향을 반대로
      st.va = lerp(st.va, -dir * 3.4, 1 - Math.pow(0.0005, dt)); st.a = (st.a + st.va * dt + TAU) % TAU;
      st.spawn -= dt; if (st.spawn <= 0) { spawnObs(); st.spawn = lerp(0.85, 0.42, ph) * rnd(0.8, 1.2); }
      for (const o of st.obs) {
        const prevZ = o.z; o.z += dt * st.speed * (0.35 + o.z * 1.6);
        if (prevZ < 0.93 && o.z >= 0.93 && !o.done) {
          const d = Math.abs(angDiff(st.a, o.a));
          if (o.kind === 'frag') { if (d < o.w / 2 + 0.16) { o.done = true; st.got++; sfx('coin'); const [x, y] = toXY(st.a, 1); F.burst(x, y, '#9fe7ff', 18, 200); st.words.push({ text: o.word, t: 0 }); } else st.miss++; }
          else if (o.kind === 'noise') { if (d < o.w / 2 + 0.08) { o.done = true; hurt(); } }
          else if (o.kind === 'gate') { if (d > o.w / 2 - 0.06) { o.done = true; hurt(); } else { sfx('tick'); F.text(CX(), CY() - 40, '통과!', '#b9f6ca', 22); } }
        }
      }
      st.obs = st.obs.filter(o => o.z < 1.25);
      st.words.forEach(w => w.t += dt); st.words = st.words.filter(w => w.t < 2.2);
      if (st.t >= DUR) { sfx('win'); S.end('clear'); }
    };

    const draw = (g, W, H) => {
      const cx = CX(), cy = CY();
      // 배경: 회색 기억 공간 + 붉은 가장자리(리셋 신호)
      const bg = g.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.75); bg.addColorStop(0, '#2a3440'); bg.addColorStop(0.55, '#141a21'); bg.addColorStop(1, `rgba(${60 + st.t / DUR * 80},14,18,1)`); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // 터널 고리 (흘러오는 선)
      const flow = (st.t * st.speed * 2.2) % 1;
      for (let i = 0; i < 14; i++) { const z = ((i + flow) / 14); const r = rad(z); g.strokeStyle = `rgba(159,231,255,${0.04 + z * 0.18})`; g.lineWidth = 1 + z * 2; g.beginPath(); g.ellipse(cx, cy, r, r * 0.92, 0, 0, TAU); g.stroke(); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + st.t * 0.05; const [x0, y0] = toXY(a, 0.05), [x1, y1] = toXY(a, 1.2); g.strokeStyle = 'rgba(159,231,255,.05)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      // 장애물·조각 (먼 것부터)
      for (const o of [...st.obs].sort((a, b) => a.z - b.z)) {
        if (o.done && o.kind !== 'gate') continue;
        const r = rad(o.z), alpha = clamp(o.z * 2.2, 0, 1);
        if (o.kind === 'frag') {
          const [x, y] = toXY(o.a, o.z), s = 4 + o.z * 22;
          g.save(); g.translate(x, y); g.rotate(st.t * 2 + o.a); g.globalAlpha = alpha; g.shadowColor = '#9fe7ff'; g.shadowBlur = 18;
          g.fillStyle = '#d9f6ff'; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.6, 0); g.lineTo(0, s); g.lineTo(-s * 0.6, 0); g.closePath(); g.fill(); g.restore();
        } else if (o.kind === 'noise') {
          g.save(); g.globalAlpha = alpha; g.strokeStyle = '#ff6e6e'; g.lineWidth = 3 + o.z * 22; g.lineCap = 'round';
          g.beginPath(); g.ellipse(cx, cy, r, r * 0.92, 0, o.a - o.w / 2, o.a + o.w / 2); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1 + o.z * 3; g.setLineDash([4, 6]); g.lineDashOffset = -st.t * 60; g.beginPath(); g.ellipse(cx, cy, r, r * 0.92, 0, o.a - o.w / 2, o.a + o.w / 2); g.stroke(); g.setLineDash([]); g.restore();
        } else if (o.kind === 'gate') {
          g.save(); g.globalAlpha = alpha * (o.done ? 0.3 : 1); g.strokeStyle = '#ff3d3d'; g.lineWidth = 4 + o.z * 26; g.shadowColor = '#ff1744'; g.shadowBlur = 16;
          g.beginPath(); g.ellipse(cx, cy, r, r * 0.92, 0, o.a + o.w / 2, o.a - o.w / 2 + TAU); g.stroke(); g.restore();
          if (o.z > 0.45 && !o.done) { const [x, y] = toXY(o.a, o.z); g.fillStyle = 'rgba(185,246,202,.9)'; g.font = `800 ${12 + o.z * 8}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.fillText('틈', x, y + 5); }
        }
      }
      // 플레이어 (오드리의 빛)
      const [px, py] = toXY(st.a, 1);
      g.save(); g.globalAlpha = st.inv > 0 && Math.floor(st.inv * 12) % 2 ? 0.35 : 1; g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px, py, 13, 0, TAU); g.fill();
      g.shadowBlur = 0; g.strokeStyle = '#9fe7ff'; g.lineWidth = 3; g.beginPath(); g.arc(px, py, 20, 0, TAU); g.stroke(); g.restore();
      // 떠오르는 기억 낱말
      g.textAlign = 'center';
      st.words.forEach((w, i) => { g.globalAlpha = clamp(1 - w.t / 2.2, 0, 1); g.fillStyle = '#e3f6ff'; g.font = '700 22px "Noto Sans KR",sans-serif'; g.fillText(w.text, cx, cy - 18 - w.t * 28 - i * 4); g.globalAlpha = 1; });
      if (st.flash > 0) { g.fillStyle = `rgba(255,40,40,${st.flash * 0.25})`; g.fillRect(0, 0, W, H); }
      F.update(1 / 60, 0); F.draw(g);
      // HUD
      g.textBaseline = 'middle'; g.textAlign = 'left';
      for (let i = 0; i < 5; i++) { g.fillStyle = i < st.hearts ? '#ff5252' : 'rgba(255,255,255,.2)'; heart(g, 30 + i * 34, 34, 13); }
      const bw = Math.min(260, W * 0.35); g.fillStyle = 'rgba(8,16,22,.7)'; rrect(g, 128, 22, bw, 22, 11); g.fill(); g.fillStyle = '#9fe7ff'; rrect(g, 128, 22, bw * clamp(st.t / DUR, 0, 1), 22, 11); g.fill();
      g.fillStyle = '#fff'; g.font = '700 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(st.t / DUR > 0.78 ? '리셋 고리! 틈으로 빠져나가요' : `코어 깊이 ${Math.round(st.t / DUR * 100)} %`, 128 + bw / 2, 33);
      g.textAlign = 'left'; g.fillStyle = '#d9f6ff'; g.font = '900 20px "Noto Sans KR",sans-serif'; g.fillText(`기억 조각 ${st.got}`, 140 + bw, 34);
      if (S.mobile && st.t < 6) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, H - 90, W / 2 - 4, 90); g.fillRect(W / 2 + 4, H - 90, W / 2 - 4, 90); g.fillStyle = '#e3f6ff'; g.font = '800 18px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('◀ 왼쪽으로 돌기', W / 4, H - 45); g.fillText('오른쪽으로 돌기 ▶', W * 3 / 4, H - 45); }
    };

    await S.panel(introHtml({ tag: '7장 · 액션', title: '기억 터널', mobile: S.mobile,
      story: '오드리의 코어 깊은 곳으로 내려간다. 리셋 신호가 밀려오기 전에, 흩어진 도담의 기억 조각을 하나라도 더 모아야 한다.',
      rules: ['<b>하늘빛 조각</b>: 기억 조각. 닿으면 모아요', '<b>빨간 잡음 벽</b>: 닿으면 하트가 줄어요', '마지막에는 <b>리셋 고리</b>가 와요. 고리에 난 <b>틈</b>으로 빠져나가야 해요', '하트는 5개! 끝까지 가면 ★★, 조각까지 7개 모으면 ★★★'],
      kb: '← → (A·D) 터널 벽을 따라 돌기', touch: '화면 왼쪽·오른쪽을 누르고 있으면 그쪽으로 돌기' }));
    for (;;) {
      reset(); await S.countdown(draw);
      window.__ARC = { win: () => { st.t = DUR; st.got = Math.max(st.got, 14); } };
      const res = await S.loop(update, draw);
      const stars = res === 'over' ? (st.got >= 5 ? 2 : 1) : st.got >= 7 ? 3 : 2; // 끝까지 가면 ★★ 이상, 조각 7개면 ★★★
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'over' ? '리셋 잡음에 밀려났어요' : '코어 깊은 곳에 닿았다!', lines: [`모은 기억 조각 <b>${st.got}</b>개 · 남은 하트 <b>${Math.max(0, st.hearts)}</b>`, '★★★: 끝까지 가고 조각 7개 이상 · ★★: 끝까지 가거나 조각 5개 이상'] }));
      if (again === 1) { S.close(); resolve({ stars, got: st.got, hearts: st.hearts }); return; }
    }
  });
}
function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); }
