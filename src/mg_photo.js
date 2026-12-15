// 올리비아 8장 액션 「공청회 기록 사진」 — 시민회관 로비(3D, 올리비아의 카메라 시점)
// 하윤(학교 신문부)의 부탁: 공청회 전 로비의 「지금」을 기록해 줘. 로비 곳곳에서 장면이 잠깐씩 반짝인다.
// 화면을 돌려 반짝이는 장면을 뷰파인더 가운데에 넣고 셔터! 장면은 몇 초 뒤 사라진다.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const TURN = 1.5, LIFE = 7.5, GAP = 1.1;

export function playPhoto(d, { shooter = 'olivia', moments = [] } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'photomg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.scene.add(root);
    const O = d.cast[shooter];
    const oVis = O?.root.visible; if (O) O.root.visible = false;
    const EYE = V3(0.4, 1.55, 12.4);
    const list = moments.filter(m => d.cast[m.id]?.root.visible);
    const mkSpark = () => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); g.add(ring); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.2, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -1.0; g.add(beam); root.add(g); return g; };
    const spark = mkSpark(); spark.visible = false;
    const st = {};
    const order = () => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const reset = () => { Object.assign(st, { win: st.win, t: 0, yaw: Math.PI, pitch: -0.05, queue: order(), cur: null, life: 0, gap: 1.0, shots: 0, got: 0, missed: 0, flash: 0, over: false, photos: [] }); };
    const curPos = () => { const a = d.cast[st.cur.id]; const p = a.root.position; return V3(p.x, (p.y || 0) + (st.cur.h ?? 1.3), p.z); };
    const btn = () => { const s = Math.max(84, Math.min(120, S.H * 0.24)); return { x: S.W - s - 70, y: S.H - s - 16, s }; };
    const shoot = () => {
      if (st.over) return;
      st.shots++; st.flash = 0.18; sfx('tick');
      if (!st.cur) return;
      const q = S.screen(curPos()), cx = S.W / 2, cy = S.H / 2, R = Math.min(S.W, S.H) * 0.16;
      if (q.z < 1 && Math.hypot(q.x - cx, q.y - cy) < R) {
        st.got++; st.photos.push(st.cur.label); sfx('good'); P.add(curPos().add(V3(0, 0.9, 0)), '찰칵! 기록 완료', '#b9f6ca');
        d.cast[st.cur.id].play?.('idle'); st.cur = null; spark.visible = false; st.gap = GAP;
      } else P.add(EYE.clone().add(V3(Math.sin(st.yaw) * 3, 0.4, Math.cos(st.yaw) * 3)), '빗나갔다', '#ffcc80');
    };
    S.onDown = p => { const b = btn(); if (p.x >= b.x && p.x <= b.x + b.s && p.y >= b.y && p.y <= b.y + b.s) { shoot(); return; } S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter' || e.key?.toLowerCase() === 'f') { e.preventDefault?.(); shoot(); } };
    window.addEventListener('keydown', onKey, true);
    const look = () => V3(EYE.x + Math.sin(st.yaw) * Math.cos(st.pitch), EYE.y + Math.sin(st.pitch), EYE.z + Math.cos(st.yaw) * Math.cos(st.pitch));
    const update = dt => {
      st.t += dt; st.flash = Math.max(0, st.flash - dt);
      if (st.win) { st.over = true; st.got = list.length; S.end('done'); return; }
      const k = S.stick();
      st.yaw -= k.x * TURN * dt; st.pitch = clamp(st.pitch + k.y * TURN * 0.6 * dt, -0.45, 0.4);
      if (st.cur) {
        st.life -= dt;
        const p = curPos(); spark.position.copy(p).add(V3(0, 0.75, 0)); spark.rotation.y += dt * 2; spark.scale.setScalar(st.life < 2 ? 0.8 + Math.sin(st.t * 14) * 0.2 : 1);
        if (st.life <= 0) { st.missed++; P.add(p.clone().add(V3(0, 0.9, 0)), '놓쳤다…', '#ff8a80'); sfx('bad'); d.cast[st.cur.id].play?.('idle'); st.cur = null; spark.visible = false; st.gap = GAP; }
      } else {
        st.gap -= dt;
        if (st.gap <= 0) {
          if (!st.queue.length) { st.over = true; S.end('done'); return; }
          st.cur = st.queue.shift(); st.life = LIFE; spark.visible = true; d.cast[st.cur.id].play?.(st.cur.anim || 'wave');
        }
      }
      S.cam(EYE, look(), 1);
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      // 뷰파인더
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.16, L = 22;
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(cx + sx * R, cy + sy * R - sy * L); g.lineTo(cx + sx * R, cy + sy * R); g.lineTo(cx + sx * R - sx * L, cy + sy * R); g.stroke(); }
      g.beginPath(); g.moveTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.moveTo(cx, cy - 8); g.lineTo(cx, cy + 8); g.stroke();
      if (st.flash > 0) { g.fillStyle = `rgba(255,255,255,${st.flash * 4})`; g.fillRect(0, 0, W, H); }
      S.hud(g, '공청회 기록 사진', `기록 ${st.got || 0} · 놓침 ${st.missed || 0} · 남은 장면 ${(st.queue?.length || 0) + (st.cur ? 1 : 0)}`);
      if (st.cur) {
        const q = S.screen(curPos()); const inView = q.z < 1 && q.x > 0 && q.x < W && q.y > 0 && q.y < H;
        g.font = '900 16px "Noto Sans KR",sans-serif'; g.textAlign = 'center';
        const label = `📷 ${st.cur.label}`; const tw = g.measureText(label).width + 24;
        g.fillStyle = 'rgba(20,20,24,.78)'; g.fillRect(W / 2 - tw / 2, 58, tw, 30); g.fillStyle = '#fff59d'; g.fillText(label, W / 2, 79);
        // 남은 시간 막대
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(W / 2 - 80, 92, 160, 5); g.fillStyle = st.life < 2 ? '#ff8a80' : '#fff59d'; g.fillRect(W / 2 - 80, 92, 160 * clamp(st.life / LIFE, 0, 1), 5);
        if (!inView) { // 화면 밖이면 가장자리 화살표
          let ax = q.x - cx, ay = q.y - cy; if (q.z >= 1) { ax = -ax; ay = -ay; }
          const m = Math.max(Math.abs(ax) / (W / 2 - 40), Math.abs(ay) / (H / 2 - 60)) || 1; const px = cx + ax / m, py = cy + ay / m, ang = Math.atan2(ay, ax);
          g.save(); g.translate(px, py); g.rotate(ang); g.fillStyle = '#ffeb3b'; g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -12); g.lineTo(-10, 12); g.closePath(); g.fill(); g.restore();
        }
        g.textAlign = 'left';
      }
      const b = btn();
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, 7); g.fill();
      g.strokeStyle = '#37474f'; g.lineWidth = 4; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2 - 8, 0, 7); g.stroke();
      g.fillStyle = '#263238'; g.font = '900 17px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('찰칵', b.x + b.s / 2, b.y + b.s / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset(); S.cam(EYE, look(), 1);
    window.__ARC = { win: () => { st.win = true; } };
    const n = list.length;
    await S.panel(introHtml({ tag: '8장 · 액션', title: '공청회 기록 사진', mobile: S.mobile,
      story: '하윤이 신문부 완장을 내밀었다. "오늘 로비의 「지금」을 찍어 줘. 공청회가 끝나면 아무도 기억 못 할 장면들." 올리비아는 엄마의 카메라를 들었다.',
      rules: [`로비 곳곳에서 장면이 <b style="color:#ffeb3b">노란 고리</b>로 잠깐 반짝여요 (모두 ${n}장면)`, '화면을 돌려 그 장면을 <b>뷰파인더 가운데</b>에 넣고 찰칵!', '화면 밖에 있으면 가장자리의 노란 화살표를 따라 돌아요', `★★★: ${Math.max(1, n - 1)}장 이상 · ★★: ${Math.max(1, n - 3)}장 이상`],
      kb: '방향키·WASD로 카메라 돌리기 · 스페이스(F)로 찰칵', touch: '화면을 끌어 카메라 돌리기 · 오른쪽 아래 찰칵 단추' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.got >= n - 1 ? 3 : st.got >= n - 3 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 3 ? '하윤: "이거 1면이다!"' : stars === 2 ? '로비의 「지금」이 카메라에 남았다' : '놓친 장면이 너무 많다… 다시!', lines: [`기록한 장면 <b>${st.got}</b> / ${n}`, `★★★: ${Math.max(1, n - 1)}장 이상 · ★★: ${Math.max(1, n - 3)}장 이상`] }));
      if (again === 1) { window.removeEventListener('keydown', onKey, true); E.scene.remove(root); if (O) O.root.visible = oVis; S.finish(); resolve({ stars, got: st.got, photos: st.photos }); return; }
    }
  });
}
