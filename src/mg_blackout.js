// 토니 8장 액션 「어둠 속 배전반」 — 시민회관 대강당(3D), 공청회 20분 전
// 누군가 강당 퓨즈를 모두 빼 놓았다. 깜깜한 강당에서 손전등에 의지해 공구 상자(노란 빛)에서 퓨즈를 하나씩 꺼내
// 벽의 배전반(빨간 빛) 5곳에 끼운다. 끼울 때마다 강당 불이 조금씩 돌아온다. 통로의 끊어진 전선은 깜빡이다 불꽃이 튄다.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 85, NEED = 5, RUN_V = 5.6, SPARK_R = 1.15;
const BOXES = [[-15.1, -10.0], [-15.1, 0.6], [15.1, -6.0], [15.1, 2.0], [-11.6, -16.0]];
const TOOLS = [[0, 2.4], [0, -15.2]];
const SPARKS = [[-12, -12.5], [-12, -4.5], [12, -10], [12, -1.5], [0, -9.5], [0, -3.5], [-5.5, -15.4], [6, -15.4], [-6, 0.8], [7, 0.8]];

function beamMesh(color, r = 0.5, h = 5) {
  const g = new THREE.Group();
  const pil = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); pil.position.y = h / 2; g.add(pil);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  g.userData = { pil, ring }; return g;
}

export function playBlackout(d, { runner = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'blackout'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const T = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    // 천장 숨기기 + 강당 불 끄기
    const tops = []; { const bb = new THREE.Box3(); E.map.group.traverse(o => { if (o.isMesh && o.visible) { bb.setFromObject(o); if (bb.min.y > 4.9) { o.visible = false; tops.push(o); } } }); }
    { const cover = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ color: 0x050405 })); cover.rotation.x = -Math.PI / 2; cover.position.set(0, 5.35, 12.2); root.add(cover); } // 로비 쪽은 검게 가림
    const lights = []; E.scene.traverse(o => { if (o.isLight && !root.getObjectById(o.id)) lights.push([o, o.intensity]); });
    const setLevel = k => lights.forEach(([o, v]) => o.intensity = v * k);
    const envI = E.scene.environmentIntensity ?? null;
    // 손전등 + 몸 주위 약한 빛
    const torch = new THREE.SpotLight(0xfff1d0, 70, 18, 0.55, 0.55, 1.2); torch.castShadow = false; root.add(torch, torch.target);
    const fill = new THREE.PointLight(0xffe6c0, 4, 4, 2); root.add(fill);
    // 배전반 (벽에 붙은 상자 + 빨간 불빛기둥)
    const boxes = BOXES.map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const face = x < -14 ? Math.PI / 2 : x > 14 ? -Math.PI / 2 : 0;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.35), new THREE.MeshStandardMaterial({ color: 0x9e9e9e, metalness: 0.6, roughness: 0.4 })); cab.position.y = 1.4; cab.rotation.y = face; g.add(cab);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff1744 })); led.position.set(Math.sin(face) * 0.2, 1.85, Math.cos(face) * 0.2); g.add(led);
      const b = beamMesh(0xff5252, 0.5, 4.5); g.add(b);
      return { x, z, g, led, b, on: false };
    });
    const tools = TOOLS.map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xd32f2f, metalness: 0.4 })); box.position.y = 0.2; g.add(box);
      const b = beamMesh(0xffea00, 0.45, 4.5); g.add(b);
      return { x, z, g, b };
    });
    const sparks = SPARKS.map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const wire = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 18, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: 0x212121 })); wire.rotation.x = -Math.PI / 2; wire.position.y = 0.04; g.add(wire);
      const warn = new THREE.Mesh(new THREE.RingGeometry(SPARK_R - 0.15, SPARK_R, 32), new THREE.MeshBasicMaterial({ color: 0xff9100, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.05; g.add(warn);
      const burst = new THREE.Mesh(new THREE.CircleGeometry(SPARK_R, 32), new THREE.MeshBasicMaterial({ color: 0xbbdefb, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); burst.rotation.x = -Math.PI / 2; burst.position.y = 0.06; g.add(burst);
      const bolts = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.9), new THREE.MeshBasicMaterial({ color: 0xe3f2fd })); m.visible = false; g.add(m); bolts.push(m); }
      return { x, z, g, warn, burst, bolts, period: rnd(3.4, 4.8), phase: rnd(0, 4) };
    });
    const carryIcon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.22), new THREE.MeshBasicMaterial({ color: 0xffea00 })); root.add(carryIcon);
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, pos: V3(0, 0, 1.2), heading: Math.PI, done: 0, shocks: 0, stun: 0, inv: 0, carry: false });
      boxes.forEach(b => { b.on = false; b.led.material.color.setHex(0xff1744); b.b.visible = true; });
      setLevel(0.06); if (envI != null) E.scene.environmentIntensity = envI * 0.1;
      S.cam(V3(0, 15, 1.2 * 0.8 + 6.5), V3(0, 0, 1.2 * 0.8 - 0.8), 1); if (T) { T.root.position.copy(st.pos); T.root.rotation.y = st.heading; }
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; T?.play?.(a); } };
    const sparkOn = s => { const c = (st.t + s.phase) % s.period; return c > s.period - 0.7 ? 2 : c > s.period - 1.6 ? 1 : 0; };
    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt);
      if (st.win) { st.done = NEED; S.end('done'); return; }
      const p = st.pos;
      if (st.stun > 0) { st.stun -= dt; setAnim('sad'); }
      else {
        const k = S.stick(), mag = Math.hypot(k.x, k.y);
        if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); const v = RUN_V * Math.min(1, mag); p.x += (k.x / mag) * v * dt; p.z += (-k.y / mag) * v * dt; setAnim('run'); }
        else setAnim('idle');
      }
      E.collide(p, 0.35); p.x = clamp(p.x, -15.2, 15.2); p.z = clamp(p.z, -16.4, 3.6);
      if (T) { T.root.position.copy(p); T.root.rotation.y = st.heading; T.root.visible = st.inv <= 0 || Math.sin(st.t * 30) > -0.3; }
      torch.position.set(p.x, 2.4, p.z); torch.target.position.set(p.x + Math.sin(st.heading) * 6, 0, p.z + Math.cos(st.heading) * 6); fill.position.set(p.x, 1.8, p.z);
      carryIcon.visible = st.carry; carryIcon.position.set(p.x, 2.35 + Math.sin(st.t * 6) * 0.06, p.z); carryIcon.rotation.y += dt * 3;
      // 불꽃
      for (const s of sparks) {
        const m = sparkOn(s);
        s.warn.material.opacity = m === 1 ? 0.35 + Math.sin(st.t * 30) * 0.3 : m === 2 ? 0.9 : 0.12;
        s.burst.material.opacity = m === 2 ? 0.55 + Math.random() * 0.35 : 0;
        s.bolts.forEach(b => { b.visible = m === 2 || (m === 1 && Math.random() < 0.15); if (b.visible) { b.position.set(rnd(-0.6, 0.6), rnd(0.1, 0.9), rnd(-0.6, 0.6)); b.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); } });
        if (m === 2 && st.inv <= 0 && Math.hypot(p.x - s.x, p.z - s.z) < SPARK_R + 0.2) {
          st.shocks++; st.stun = 0.8; st.inv = 1.6; sfx('bad'); S.shake = 8; P.add(p.clone().add(V3(0, 2.4, 0)), '찌릿! 전선 조심', '#90caf9');
          const dx = p.x - s.x, dz = p.z - s.z, dl = Math.hypot(dx, dz) || 1; p.x += dx / dl * 0.9; p.z += dz / dl * 0.9;
        }
      }
      // 퓨즈 줍기 / 끼우기
      if (!st.carry && st.stun <= 0) for (const t of tools) if (Math.hypot(t.x - p.x, t.z - p.z) < 1.0) { st.carry = true; sfx('coin'); P.add(V3(t.x, 2.2, t.z), '퓨즈 챙김!', '#fff59d'); break; }
      if (st.carry && st.stun <= 0) for (const b of boxes) if (!b.on && Math.hypot(b.x - p.x, b.z - p.z) < 1.25) {
        b.on = true; st.carry = false; st.done++; sfx('good'); b.led.material.color.setHex(0x69f0ae); b.b.visible = false;
        setLevel(0.06 + 0.94 * st.done / NEED); if (envI != null) E.scene.environmentIntensity = envI * (0.1 + 0.9 * st.done / NEED);
        P.add(V3(b.x, 2.6, b.z), `배전반 ${st.done} / ${NEED} · 불이 돌아온다`, '#b9f6ca');
        if (st.done >= NEED) S.end('done');
        break;
      }
      tools.forEach(t => { t.b.userData.ring.scale.setScalar(1 + Math.sin(st.t * 7) * 0.08); t.b.visible = !st.carry; });
      boxes.forEach(b => { if (!b.on) { b.b.userData.ring.scale.setScalar(1 + Math.sin(st.t * 7) * 0.08); b.b.userData.pil.material.opacity = st.carry ? 0.36 : 0.14; b.led.visible = Math.sin(st.t * 8) > -0.4; } });
      S.cam(V3(p.x * 0.8, 15, p.z * 0.8 + 6.5), V3(p.x * 0.8, 0, p.z * 0.8 - 0.8), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '어둠 속 배전반', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 배전반 ${st.done || 0}/${NEED} · ${st.carry ? '퓨즈 들고 있음 → 빨간 빛' : '퓨즈 없음 → 노란 빛'} · 찌릿 ${st.shocks || 0}`);
      if (st.pos) {
        const a = S.screen(st.pos.clone().add(V3(0, 2.4, 0)));
        const tg = st.carry ? boxes.filter(b => !b.on) : tools;
        let best = null, bd = 1e9; tg.forEach(o => { const dd = Math.hypot(o.x - st.pos.x, o.z - st.pos.z); if (dd < bd) { bd = dd; best = o; } });
        if (best && bd > 3) { const q = S.screen(V3(best.x, 0.5, best.z)); const ang = Math.atan2(q.y - a.y, q.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = st.carry ? '#ff5252' : '#ffea00'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, 0); g.lineTo(26, -10); g.lineTo(26, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '8장 · 액션', title: '어둠 속 배전반', mobile: S.mobile,
      story: '공청회 20분 전, 대강당이 깜깜해졌다. 누군가 퓨즈를 모두 빼 놓았다. 불이 안 들어오면 공청회는 미뤄진다. 고치는 건 토니의 일이다.',
      rules: ['<b style="color:#ffea00">노란 빛</b> 공구 상자에서 퓨즈를 챙겨 <b style="color:#ff5252">빨간 빛</b> 배전반에 끼워요 (한 번에 하나씩)', '통로의 끊어진 전선이 <b style="color:#ff9100">주황색으로 깜빡이면</b> 곧 불꽃이 튀어요 · 닿으면 잠깐 멈칫', '85초 · ★★: 배전반 5곳 모두 · ★★★: 5곳 모두 + 찌릿 3번 이하'],
      kb: '방향키·WASD로 달리기', touch: '화면을 누른 채 끌어서 달리기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const all = st.done >= NEED;
      const stars = !all ? 1 : st.shocks <= 3 ? 3 : 2;
      setGate(stars);
      if (all) { setLevel(1); if (envI != null) E.scene.environmentIntensity = envI; }
      const again = await S.panel(resultHtml({ stars, title: all ? '강당에 불이 들어왔다' : '시간이 다 됐다… 다시!', lines: [`고친 배전반 <b>${st.done}</b> / ${NEED} · 찌릿 <b>${st.shocks}</b>번`, '★★: 5곳 모두 · ★★★: 5곳 모두 + 찌릿 3번 이하'] }));
      if (again === 1) { setLevel(1); if (envI != null) E.scene.environmentIntensity = envI; tops.forEach(o => o.visible = true); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); if (T) T.root.visible = true; T?.play?.('idle'); S.finish(); resolve({ stars, shocks: st.shocks }); return; }
    }
  });
}
