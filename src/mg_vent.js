// 올리비아 7장 액션 「환풍 통로」 — 넥서스 본사 화물 통로 위 환풍 덕트(3D, 위에서 내려다봄)
// 리셋 대기열이 있는 지하 2층까지 덕트를 따라 내려간다. 돌아가는 환풍기 날개는 틈이 올 때 지나가고,
// 증기 배출구는 노란 경고가 뜨면 피한다. 부딪히면 마지막 모퉁이로 돌아감 — 5번이면 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const RUN = 3.2, W = 2.2, MAXHIT = 5, PR = 0.3;
const PATH = [[0, 0], [0, -11], [9, -11], [9, -22], [-3, -22], [-3, -33], [6, -33]];
// 환풍기: [구간 번호, 구간 안 위치 0~1, 회전 속도]
const FANS = [[0, 0.55, 1.2], [1, 0.5, -1.3], [2, 0.35, 1.4], [3, 0.5, -1.4], [4, 0.6, 1.5], [5, 0.5, -1.6]];
const BLADE = 0.78; // 날개 반지름 (벽 쪽에 몸 하나 지나갈 틈)
// 증기: [구간 번호, 위치, 옆으로 치우침, 위상]
const STEAM = [[1, 0.2, -0.45, 0], [2, 0.75, 0.45, 1.2], [3, 0.2, 0.5, 0.6], [3, 0.8, -0.5, 2.0], [4, 0.25, -0.45, 1.5], [5, 0.85, 0.4, 0.3]];
const CYCLE = 3.2, WARN = 1.0, ON = 0.9;

export function playVent(d, { runner = 'olivia' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'ventmg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.scene.add(root);
    const O = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const mapVis = E.map.group.visible; E.map.group.visible = false;
    const ng = O?.noGround; if (O) O.noGround = true;
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.5, ...o });
    root.add(new THREE.HemisphereLight(0x9fb4c8, 0x202428, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(6, 20, 8); root.add(key);
    const lamp = new THREE.PointLight(0xfff0d0, 18, 10, 1.6); root.add(lamp);
    // 덕트 구간 (축에 맞춘 직사각형)
    const rects = [];
    const floorM = M(0x78838c, { roughness: 0.4 }), wallM = M(0x9aa6ae), rivetM = M(0x5f6a72);
    for (let i = 0; i < PATH.length - 1; i++) {
      const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
      const x0 = Math.min(ax, bx) - W / 2, x1 = Math.max(ax, bx) + W / 2, z0 = Math.min(az, bz) - W / 2, z1 = Math.max(az, bz) + W / 2;
      rects.push({ x0, x1, z0, z1, i });
      const f = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.1, z1 - z0), floorM); f.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2); root.add(f);
      // 바닥 이음매
      const horiz = az === bz, len = horiz ? Math.abs(bx - ax) : Math.abs(bz - az);
      for (let k = 1; k < len; k += 1.5) { const s = new THREE.Mesh(new THREE.BoxGeometry(horiz ? 0.04 : W, 0.02, horiz ? W : 0.04), rivetM); s.position.set(horiz ? Math.min(ax, bx) + k : ax, 0.01, horiz ? az : Math.min(az, bz) + k); root.add(s); }
    }
    // 벽: 덕트 바깥 둘레를 칸 단위로 찍어 막음
    const inside = (x, z, m = 0) => rects.some(r => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m);
    { const xs = rects.flatMap(r => [r.x0, r.x1]), zs = rects.flatMap(r => [r.z0, r.z1]);
      const X0 = Math.min(...xs) - 1, X1 = Math.max(...xs) + 1, Z0 = Math.min(...zs) - 1, Z1 = Math.max(...zs) + 1, C = 0.5;
      const wallGeo = new THREE.BoxGeometry(C, 1.1, C); const cells = [];
      for (let x = X0; x <= X1; x += C) for (let z = Z0; z <= Z1; z += C) { if (inside(x, z)) continue; if (inside(x, z, C * 1.01)) cells.push([x, z]); }
      const im = new THREE.InstancedMesh(wallGeo, wallM, cells.length); const m4 = new THREE.Matrix4();
      cells.forEach(([x, z], i) => { m4.makeTranslation(x, 0.55, z); im.setMatrixAt(i, m4); }); root.add(im); }
    // 출구 철망
    const [ex, ez] = PATH.at(-1);
    const goal = new THREE.Group(); goal.position.set(ex, 0, ez); root.add(goal);
    { const g = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, W - 0.2), M(0x69f0ae, { emissive: 0x2e7d32, emissiveIntensity: 0.8 })); g.position.set(0.9, 0.5, 0); goal.add(g);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 4, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 2; goal.add(beam); }
    const segPoint = (i, t, off = 0) => { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1]; const x = ax + (bx - ax) * t, z = az + (bz - az) * t; const L = Math.hypot(bx - ax, bz - az); const nx = -(bz - az) / L, nz = (bx - ax) / L; return [x + nx * off * W, z + nz * off * W]; };
    // 환풍기
    const fans = FANS.map(([i, t, w]) => {
      const [x, z] = segPoint(i, t); const g = new THREE.Group(); g.position.set(x, 0.45, z); root.add(g);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 14), M(0x37474f)); g.add(hub);
      const blades = new THREE.Group(); g.add(blades);
      for (const a of [0]) { const b = new THREE.Mesh(new THREE.BoxGeometry(BLADE * 2, 0.12, 0.2), M(0xff7043, { metalness: 0.3 })); b.rotation.y = a; blades.add(b); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(BLADE - 0.06, BLADE + 0.02, 40), new THREE.MeshBasicMaterial({ color: 0xffab91, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.42; g.add(ring);
      return { x, z, w, a: Math.random() * Math.PI, blades, seg: i };
    });
    // 증기 배출구
    const steams = STEAM.map(([i, t, off, ph]) => {
      const [x, z] = segPoint(i, t, off); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const grate = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ color: 0x263238 })); grate.rotation.x = -Math.PI / 2; grate.position.y = 0.012; g.add(grate);
      const warn = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: 0xffeb3b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.02; g.add(warn);
      const puff = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 1.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xeceff1, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); puff.position.y = 0.8; g.add(puff);
      return { x, z, ph, warn, puff, seg: i };
    });
    const ringP = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 24), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ringP.rotation.x = -Math.PI / 2; root.add(ringP);
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, p: V3(0, 0, 0.4), heading: Math.PI, cp: V3(0, 0, 0.4), cpSeg: 0, hits: 0, inv: 0, over: false });
      if (O) { O.root.position.copy(st.p); O.root.rotation.y = st.heading; O.play?.('idle'); }
    };
    const hit = msg => { if (st.inv > 0) return; st.hits++; st.inv = 1.4; sfx('bad'); S.shake = 6; P.add(st.p.clone().add(V3(0, 2, 0)), st.hits >= MAXHIT ? '더는 못 버티겠어…' : `${msg} ${st.hits}/${MAXHIT}`, '#ff8a80'); if (st.hits >= MAXHIT) { st.over = true; S.end('fail'); return; } st.p.copy(st.cp); };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; const t = clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1); return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); };
    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt);
      if (st.win) { st.over = true; st.hits = 0; S.end('done'); return; }
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.p;
      if (mag > 0.12) {
        const mx = k.x / mag, mz = -k.y / mag, sp = RUN * Math.min(1, mag) * dt;
        const nx = p.x + mx * sp, nz = p.z + mz * sp;
        const ok = (x, z) => inside(x, z, -PR);
        if (ok(nx, nz)) { p.x = nx; p.z = nz; } else if (ok(nx, p.z)) p.x = nx; else if (ok(p.x, nz)) p.z = nz;
        st.heading = Math.atan2(mx, mz); setAnim('walk');
      } else setAnim('idle');
      // 체크포인트: 모퉁이에 닿으면
      for (let i = st.cpSeg + 1; i < PATH.length - 1; i++) { const [cx, cz] = PATH[i]; if (Math.hypot(p.x - cx, p.z - cz) < 1.0) { st.cp.set(cx, 0, cz); st.cpSeg = i; P.add(V3(cx, 2, cz), '모퉁이 통과', '#b9f6ca'); sfx('good'); } }
      // 환풍기
      for (const f of fans) {
        f.a += f.w * dt; f.blades.rotation.y = f.a;
        if (st.inv > 0 || st.over) continue;
        const r = BLADE;
        for (const off of [0]) { const a = f.a + off, ax = f.x - Math.cos(a) * r, az = f.z + Math.sin(a) * r, bx = f.x + Math.cos(a) * r, bz = f.z - Math.sin(a) * r; if (segDist(p.x, p.z, ax, az, bx, bz) < PR + 0.04) { hit('환풍기 날개에 부딪힘!'); break; } }
        if (st.over) return;
      }
      // 증기
      for (const s of steams) {
        const c = ((st.t + s.ph) % CYCLE), warnOn = c < WARN, on = c >= WARN && c < WARN + ON;
        s.warn.material.opacity = warnOn ? 0.5 + Math.sin(st.t * 20) * 0.4 : on ? 0.9 : 0; s.warn.material.color.setHex(on ? 0xff5252 : 0xffeb3b);
        s.puff.material.opacity = on ? 0.55 : 0; s.puff.scale.y = on ? 1 + Math.sin(st.t * 18) * 0.1 : 1;
        if (on && !st.over && Math.hypot(p.x - s.x, p.z - s.z) < 0.75 + PR * 0.5) hit('앗, 뜨거운 증기!');
        if (st.over) return;
      }
      if (Math.hypot(p.x - ex, p.z - ez) < 1.1) { st.over = true; S.end('done'); return; }
      if (O) { O.root.position.copy(p); O.root.rotation.y = st.heading; O.root.visible = !(st.inv > 0 && Math.floor(st.t * 12) % 2); }
      ringP.position.set(p.x, 0.03, p.z); lamp.position.set(p.x, 3.2, p.z + 1);
      S.cam(V3(p.x, 9.5, p.z + 5.2), V3(p.x, 0, p.z - 0.6), 1 - Math.pow(0.02, dt));
    };
    let lastT = performance.now();
    const draw = (g, W2, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W2, H);
      const left = Math.max(0, PATH.length - 2 - st.cpSeg);
      S.hud(g, '환풍 통로', `부딪힘 ${st.hits || 0}/${MAXHIT} · 남은 모퉁이 ${left}`);
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset(); S.cam(V3(0, 9.5, 5.6), V3(0, 0, -0.2), 1);
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '7장 · 액션', title: '환풍 통로', mobile: S.mobile,
      story: '화물 통로 위 철망을 열자 좁은 환풍 덕트가 아래로 이어졌다. 서 박사는 들어갈 수 없다. "지하 2층 리셋 대기열까지. 올리비아, 네 몸집이면 돼." 리셋까지 세 시간.',
      rules: ['<b style="color:#ff8a65">돌아가는 환풍기 날개</b>는 날개가 비켜 갈 때 지나가요 · 벽 쪽으로 붙으면 틈이 넓어요', '바닥 배출구에 <b style="color:#ffeb3b">노란 고리</b>가 깜빡이면 곧 뜨거운 증기 — 비켜요', '부딪히면 마지막 모퉁이로 돌아가요 · 5번이면 실패', '★★★: 부딪힘 1번 이하 · ★★: 3번 이하'],
      kb: '방향키·WASD로 움직이기', touch: '화면을 끌어 움직이기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const ok = st.hits < MAXHIT, stars = !ok ? 1 : st.hits <= 1 ? 3 : st.hits <= 3 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: !ok ? '덕트 속에서 길을 잃었다… 다시!' : stars >= 3 ? '날개도 증기도 올리비아를 막지 못했다' : stars === 2 ? '지하 2층 철망이 보인다' : '도착했지만 너무 많이 부딪혔다', lines: [`부딪힘 <b>${st.hits}</b>번`, '★★★: 1번 이하 · ★★: 3번 이하'] }));
      if (again === 1) {
        if (O) { O.noGround = ng; O.root.visible = true; O.play?.('idle'); }
        E.scene.remove(root); E.map.group.visible = mapVis; hidden.forEach(([, a]) => a.root.visible = true); S.finish(); resolve({ stars, hits: st.hits }); return;
      }
    }
  });
}
