// 토니 7장 액션 (🗺 서버 갈래) 「레이저 경비망」 — 본사 지하 3층 B-7 리셋 서버실(3D)
// 가운데 리셋 코어에서 붉은 레이저 팔이 빙글빙글 돈다. 표시된 서버 랙 5대 앞 고리에 잠깐 서 있으면 전원이 내려간다.
// 레이저에 닿으면 잠깐 멈칫(부딪힘). 랙을 끌 때마다 레이저가 조금씩 빨라진다.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';
import { SERVER } from './maps10.js';

const DUR = 80, HOLD = 0.8, NEED = 5, R_IN = 3.5, R_OUT = 7.7, BODY = 0.34;
const ARMS = [{ w: 0.5, a0: 0, r0: R_IN, r1: R_OUT }, { w: -0.38, a0: 2.2, r0: R_IN, r1: R_OUT }, { w: 0.7, a0: 4.1, r0: 5.2, r1: R_OUT }];

function beam(color) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(core);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.22), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(glow);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.88; g.add(floor);
  g.userData = { core, glow, floor };
  return g;
}

export function playLaser(d, { runner = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'laser'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const T = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const racks = E.map.racks || [];
    // 끌 랙 5대 (고르게 퍼지게)
    const pickIdx = [0, 2, 5, 8, 10].map(i => Math.min(i, racks.length - 1));
    const targets = pickIdx.map(i => {
      const r = racks[i], rr = SERVER.rackR - 1.2, x = Math.cos(r.a) * rr, z = Math.sin(r.a) * rr;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.04, z); root.add(ring);
      const prog = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.7, 40, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })); prog.rotation.x = -Math.PI / 2; prog.position.set(x, 0.05, z); root.add(prog);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); pillar.position.set(r.x, 2.2, r.z); root.add(pillar);
      return { x, z, r, ring, prog, pillar, hold: 0, off: false };
    });
    const arms = ARMS.map(a => { const b = beam(0xff1744); b.position.y = 0.95; root.add(b); return { ...a, b }; });
    const st = {};
    const reset = () => {
      targets.forEach(t => { t.off = false; t.hold = 0; t.ring.visible = t.prog.visible = t.pillar.visible = true; t.r.lamp.material.color.setHex(0x4fc3f7); });
      Object.assign(st, { win: st.win, t: 0, pos: V3(0, 0, 8.0), heading: Math.PI, hits: 0, stun: 0, inv: 0, done: 0, ang: ARMS.map(a => a.a0) });
      E.map.setCore?.(1);
      S.cam(V3(0, 13.5, 8 * 0.55 + 7.4), V3(0, 0, 8 * 0.55 - 0.8), 1); if (T) { T.root.position.copy(st.pos); T.root.rotation.y = st.heading; }
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; T?.play?.(a); } };
    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt);
      if (st.win) { targets.forEach(t => { if (!t.off) { t.off = true; st.done++; t.ring.visible = t.prog.visible = t.pillar.visible = false; } }); S.end('done'); return; }
      const speedUp = 1 + st.done * 0.1;
      arms.forEach((a, i) => { st.ang[i] += a.w * speedUp * dt; const th = st.ang[i], mid = (a.r0 + a.r1) / 2, len = a.r1 - a.r0; a.b.position.set(Math.cos(th) * mid, 0.95, Math.sin(th) * mid); a.b.rotation.y = -th; a.b.scale.x = len; a.b.userData.glow.material.opacity = 0.45 + Math.sin(st.t * 18 + i) * 0.12; });
      const p = st.pos;
      if (st.stun > 0) { st.stun -= dt; setAnim('sad'); }
      else {
        const k = S.stick(), mag = Math.hypot(k.x, k.y);
        if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); const v = 5.6 * Math.min(1, mag); p.x += (k.x / mag) * v * dt; p.z += (-k.y / mag) * v * dt; setAnim('run'); }
        else setAnim('idle');
      }
      E.collide(p, 0.35);
      const rr = Math.hypot(p.x, p.z), lim = SERVER.R - 0.7; if (rr > lim) { p.x *= lim / rr; p.z *= lim / rr; }
      // 레이저에 닿았나 (팔 선분과의 거리)
      if (st.inv <= 0) {
        const r = Math.hypot(p.x, p.z), pa = Math.atan2(p.z, p.x);
        for (let i = 0; i < arms.length; i++) {
          const a = arms[i]; if (r < a.r0 - BODY || r > a.r1 + BODY) continue;
          let da = Math.atan2(Math.sin(pa - st.ang[i]), Math.cos(pa - st.ang[i]));
          if (Math.abs(da) > Math.PI / 2) continue;
          const perp = Math.abs(Math.sin(da)) * r;
          if (perp < BODY + 0.05) {
            st.hits++; st.stun = 0.7; st.inv = 1.6; sfx('bad'); S.shake = 8; P.add(p.clone().add(V3(0, 2.2, 0)), '앗, 레이저!', '#ff8a80');
            const push = Math.sign(da || 1) * 0.9; const n = V3(-Math.sin(st.ang[i]), 0, Math.cos(st.ang[i])); p.x += n.x * push; p.z += n.z * push;
            break;
          }
        }
      }
      if (T) { T.root.position.copy(p); T.root.rotation.y = st.heading; T.root.visible = st.inv <= 0 || Math.sin(st.t * 30) > -0.3; }
      // 랙 끄기
      for (const t of targets) {
        if (t.off) continue;
        const inRing = Math.hypot(t.x - p.x, t.z - p.z) < 1.0 && st.stun <= 0;
        if (inRing) { t.hold += dt; if (t.hold >= HOLD) { t.off = true; st.done++; sfx('good'); P.add(V3(t.x, 2.4, t.z), `서버 ${st.done} / ${NEED} 정지!`, '#b9f6ca'); t.ring.visible = t.prog.visible = t.pillar.visible = false; t.r.lamp.material.color.setHex(0x37474f); if (st.done >= NEED) { E.map.setCore?.(0.2); S.end('done'); } } }
        else t.hold = Math.max(0, t.hold - dt * 0.6);
        t.ring.scale.setScalar(1 + Math.sin(st.t * 7) * 0.07); t.pillar.material.opacity = 0.16 + Math.sin(st.t * 5) * 0.08;
        t.prog.geometry.dispose(); t.prog.geometry = new THREE.RingGeometry(0.42, 0.7, 40, 1, 0, Math.max(0.001, t.hold / HOLD * Math.PI * 2));
      }
      S.cam(V3(p.x * 0.55, 13.5, p.z * 0.55 + 7.4), V3(p.x * 0.55, 0, p.z * 0.55 - 0.8), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '레이저 경비망', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 끈 서버 ${st.done || 0}/${NEED} · 부딪힘 ${st.hits || 0}`);
      if (st.pos) {
        const a = S.screen(st.pos.clone().add(V3(0, 2.2, 0)));
        targets.filter(t => !t.off).forEach(t => { const q = S.screen(V3(t.x, 0.5, t.z)); const off = q.x < 0 || q.x > W || q.y < 0 || q.y > H; if (!off || a.z >= 1) return; const ang = Math.atan2(q.y - a.y, q.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = '#ffea00'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); });
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '7장 · 액션', title: '레이저 경비망', mobile: S.mobile,
      story: '리셋 코어를 지키는 붉은 레이저가 방 안을 빙글빙글 돈다. 신호를 내보내는 서버 다섯 대만 끄면, 정오 리셋이 늦춰진다.',
      rules: ['<b style="color:#ffea00">노란 빛기둥</b>이 선 서버 앞 고리에 잠깐 서 있으면 전원이 내려가요', '<b style="color:#ff5252">빨간 레이저</b>에 닿으면 잠깐 멈칫해요 · 서버를 끌수록 레이저가 조금씩 빨라져요', '80초 · ★★: 서버 5대 모두 · ★★★: 5대 모두 + 부딪힘 4번 이하'],
      kb: '방향키·WASD로 달리기', touch: '화면을 누른 채 끌어서 달리기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const all = st.done >= NEED;
      const stars = !all ? 1 : st.hits <= 4 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: all ? '서버 다섯 대를 껐다' : '시간이 다 됐다… 다시!', lines: [`끈 서버 <b>${st.done}</b> / ${NEED} · 부딪힘 <b>${st.hits}</b>번`, '★★: 5대 모두 · ★★★: 5대 모두 + 부딪힘 4번 이하'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); if (T) T.root.visible = true; T?.play?.('idle'); E.map.setCore?.(0.3); S.finish(); resolve({ stars, hits: st.hits }); return; }
    }
  });
}
