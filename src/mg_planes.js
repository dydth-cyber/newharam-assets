// 리암 8장 액션 미니게임 「응원 비행기 받기」 — 시민회관 로비(3D)에서 반 친구들이 날리는 응원 종이비행기를 받고, 위에서 흩날리는 넥서스 「리셋 안내」 전단은 피하기
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 45, X0 = -3.6, X1 = 3.6, Z0 = 10.0, Z1 = 13.4;
const MSGS = ['도겸: 넌 우리 반이야!', '하윤: 확인 못 해도, 믿어 볼게', '지호: 판정 — 리암 승!', '올리비아: 사라지지 마', '도겸: 피구 또 하자', '하윤: 토론 다시 하자', '지호: 탄원서 32명 서명!', '올리비아: 여름 하늘 같이 보기로 했잖아', '반 친구: 수학 숙제 알려 줘', '반 친구: 내일도 와!', '도겸: 우리 반 사진에 너도 있어', '하윤: 미안했어, 처음에'];
function planeMesh(color) {
  const g = new THREE.BufferGeometry();
  // 종이비행기: 뾰족한 코(+z), 두 날개, 아래 접힌 용골
  const v = new Float32Array([0, 0, 0.36, -0.2, 0.02, -0.18, 0, 0, -0.18, 0, 0, 0.36, 0, 0, -0.18, 0.2, 0.02, -0.18, 0, 0, 0.36, 0, 0, -0.18, 0, -0.08, -0.14]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 }));
  m.scale.setScalar(2.0); return m;
}
function flyerMesh() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 160); g.fillStyle = '#c62828'; g.fillRect(0, 0, 128, 34); g.fillStyle = '#fff'; g.font = '800 20px sans-serif'; g.fillText('NEXUS', 30, 24); g.fillStyle = '#b71c1c'; g.font = '800 22px sans-serif'; g.fillText('리셋 안내', 14, 72); g.fillStyle = '#555'; for (let i = 0; i < 4; i++) g.fillRect(14, 90 + i * 14, 100, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
}
export function playPlanes(d, { throwers }) {
  return new Promise(async resolve => {
    const S = arena(d, 'planes'); const P = pops();
    const E = d.E, R = d.cast.riam, root = new THREE.Group(); E.map.group.add(root);
    const T = throwers.map(id => d.cast[id]).filter(Boolean);
    // 경기장 안·카메라 앞을 가리는 다른 인물은 잠시 숨김
    const hidden = Object.entries(d.cast).filter(([id, a]) => a !== R && !throwers.includes(id) && a.root.visible && Math.abs(a.root.position.x) < 5.5 && a.root.position.z > 8.2).map(([, a]) => a);
    hidden.forEach(a => a.root.visible = false);
    const st = {};
    const reset = () => {
      (st.items || []).forEach(o => root.remove(o.m));
      Object.assign(st, { t: 0, got: 0, bad: 0, items: [], next: 0.6, nextF: 2.5, msgs: [] });
      R.root.position.set(0, 0, 12.0); R.root.rotation.y = Math.PI; R.turnGoal = Math.PI; R.play('idle');
      T.forEach((a, i) => { a.root.position.set(-3 + i * 2, 0, 7.4); a.faceTowards(R.root.position, true); a.play('idle'); });
    };
    const throwPlane = () => {
      const a = pick(T), from = a.root.position.clone().add(V3(0, 1.5, 0)), to = V3(rnd(X0 + 0.4, X1 - 0.4), 1.1, rnd(Z0 + 0.4, Z1 - 0.4));
      const m = planeMesh(pick([0x81d4fa, 0xfff59d, 0xa5d6a7, 0xf8bbd0])); m.position.copy(from); root.add(m);
      st.items.push({ kind: 'plane', m, from, to, t: 0, dur: rnd(1.6, 2.3), ph: Math.random() * 6 });
      a.faceTowards(to, true); a.play('point', 0.1); setTimeout(() => a.play('idle', 0.3), 600);
    };
    const dropFlyer = () => { const m = flyerMesh(); const x = rnd(X0, X1), z = rnd(Z0, Z1); m.position.set(x, 5.5, z); root.add(m); st.items.push({ kind: 'flyer', m, x, z, t: 0, ph: Math.random() * 6 }); };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const update = dt => {
      st.t += dt;
      const k = S.stick(), p = R.root.position;
      // 카메라가 -z 쪽(친구들)을 보고 있으므로 화면 오른쪽 = +x, 화면 위쪽 = -z
      if (Math.hypot(k.x, k.y) > 0.1) { p.x = clamp(p.x + k.x * 4.2 * dt, X0, X1); p.z = clamp(p.z - k.y * 4.2 * dt, Z0, Z1); R.turnGoal = Math.atan2(k.x, -k.y); R.play('run', 0.15, 1, 1.1); } else if (R.state === 'run') R.play('idle', 0.2);
      st.next -= dt; if (st.next <= 0) { throwPlane(); st.next = Math.max(0.7, 1.4 - st.t * 0.012) * rnd(0.8, 1.2); }
      st.nextF -= dt; if (st.nextF <= 0) { dropFlyer(); if (st.t > 20 && Math.random() < 0.4) dropFlyer(); st.nextF = rnd(1.6, 2.6); }
      const hand = p.clone().add(V3(0, 1.1, 0));
      for (const o of st.items) {
        if (o.done) continue; o.t += dt;
        if (o.kind === 'plane') {
          const u = Math.min(1, o.t / o.dur); const q = o.from.clone().lerp(o.to, u); q.y += Math.sin(u * Math.PI) * 1.2 - u * 0.2; q.x += Math.sin(o.t * 3 + o.ph) * 0.15;
          o.m.lookAt(q.clone().add(q.clone().sub(o.m.position))); o.m.position.copy(q);
          if (u >= 1) { o.m.position.y -= dt * 0.9; if (o.m.position.y < 0.05) { o.done = true; o.m.visible = false; } }
        } else { o.m.position.set(o.x + Math.sin(o.t * 1.4 + o.ph) * 0.6, 5.5 - o.t * 0.95, o.z + Math.cos(o.t * 1.1 + o.ph) * 0.3); o.m.rotation.set(Math.sin(o.t * 2 + o.ph) * 0.8, o.t, 0); if (o.m.position.y < 0.05) { o.done = true; o.m.visible = false; } }
        const dd = Math.hypot(o.m.position.x - hand.x, o.m.position.z - hand.z), dy = Math.abs(o.m.position.y - hand.y);
        if (!o.done && dd < 0.75 && dy < 0.9) {
          o.done = true; o.m.visible = false;
          if (o.kind === 'plane') { st.got++; sfx('good'); const msg = MSGS[(st.got - 1) % MSGS.length]; st.msgs.push(msg); P.add(hand.clone().add(V3(0, 1, 0)), msg, '#fff59d'); R.play('yes', 0.1); setTimeout(() => R.state === 'yes' && R.play('idle', 0.2), 500); }
          else { st.bad++; st.got = Math.max(0, st.got - 1); sfx('bad'); S.shake = 6; P.add(hand.clone().add(V3(0, 1, 0)), '리셋 안내문! -1', '#ff8a80'); }
        }
      }
      for (let i = st.items.length - 1; i >= 0; i--) if (st.items[i].done && !st.items[i].m.visible) { root.remove(st.items[i].m); st.items.splice(i, 1); }
      T.forEach(a => { if (a.state === 'idle') a.faceTowards(p); });
      S.cam(V3(p.x * 0.4, 4.4, 16.9), V3(p.x * 0.4, -0.4, 10.4), 1 - Math.pow(0.05, dt));
      if (st.t >= DUR) S.end('done');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '응원 비행기 받기', `받은 응원 ${st.got || 0} · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      // 떨어질 자리 그림자 표시
      for (const o of st.items || []) { if (o.done) continue; const gp = V3(o.kind === 'plane' ? o.to.x : o.m.position.x, 0.05, o.kind === 'plane' ? o.to.z : o.m.position.z); const q = S.screen(gp); if (q.z > 1) continue; const pl = o.kind === 'plane'; g.fillStyle = pl ? 'rgba(255,193,7,.28)' : 'rgba(229,57,53,.22)'; g.strokeStyle = pl ? '#e0a100' : '#d32f2f'; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y, 22, 9, 0, 0, 7); g.fill(); g.stroke(); }
      P.draw(g, S, dt); S.drawStick(g);
    };
    window.__PLD = () => (st.items || []).map(o => { const gp = V3(o.kind === 'plane' ? o.to.x : o.m.position.x, 0.05, o.kind === 'plane' ? o.to.z : o.m.position.z); const q = S.screen(gp); return [o.kind, o.done, q.x | 0, q.y | 0, q.z.toFixed(3), S.W, S.H]; });
    reset(); S.cam(V3(0, 4.4, 16.9), V3(0, -0.4, 10.4), 1);
    await S.panel(introHtml({ tag: '8장 · 액션', title: '응원 비행기 받기', mobile: S.mobile,
      story: '공청회 직전, 반 친구들이 로비에서 응원 쪽지를 접어 종이비행기로 날려 줘요! 그런데 위층에서 넥서스 「리셋 안내」 전단도 흩날려요. 응원만 받아요.',
      rules: ['노란 고리 = 종이비행기가 떨어질 곳 (가서 받기), 빨간 고리 = 리셋 안내 전단 (피하기)', '종이비행기를 받으면 응원 +1, 전단을 맞으면 -1', '45초 · ★★: 응원 6개 이상 · ★★★: 10개 이상'],
      kb: '방향키·WASD 이동', touch: '화면을 끌어서 이동' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { if (window.__PL_HOLD) return; st.got = 11; st.msgs = MSGS.slice(0, 11); st.t = DUR; } };
      await S.countdown(draw);
      await S.loop(update, draw);
      R.play('idle', 0.2);
      const stars = st.got >= 10 ? 3 : st.got >= 6 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '응원이 주머니 가득!' : '응원을 더 받아 볼까요?', lines: [`받은 응원 <b>${st.got}</b>개 · 맞은 전단 <b>${st.bad}</b>장`, '★★: 6개 이상 · ★★★: 10개 이상'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(a => a.root.visible = true); S.finish(); resolve({ stars, got: st.got, msgs: st.msgs.slice(0, 12) }); return; }
    }
  });
}
