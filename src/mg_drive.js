// 올리비아 6장 액션 (🗺 토니를 기다림) 「빗길 우회로」 — 물에 잠긴 옛 주거구역 큰길(3D)
// 토니 삼촌의 낡은 차. 올리비아가 길을 읽고 삼촌이 핸들을 꺾는다 — 조작은 플레이어가 한다.
// 깊은 웅덩이(파란 고리)에 빨리 들어가면 물보라가 엔진을 덮쳐 멈칫한다 → 웅덩이 앞에서는 속력을 줄여요.
// 떠내려오는 통과 나무토막은 피한다. 부딪힘 6번이면 엔진이 꺼져 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const X0 = 20, X1 = -24, ZMIN = -3.4, ZMAX = 3.4, CRUISE = 2.4, FAST = 3.6, SLOW = 1.1, SAFE = 1.7, MAXHIT = 6;
const rnd = (a, b) => a + Math.random() * (b - a);

export function playDrive(d, { rider = 'olivia', driver = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'drivemg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const hidden = Object.entries(d.cast).filter(([, a]) => a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    // 토니 삼촌의 낡은 차 (길이 3.8 m · 폭 1.7 m)
    const car = new THREE.Group(); root.add(car);
    { const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.7, 1.7), M(0x8d6e63, { metalness: 0.3 })); body.position.y = 0.75; car.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 1.5), M(0x5d4037, { metalness: 0.2 })); cab.position.set(0.2, 1.38, 0); car.add(cab);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 1.4), M(0x90caf9, { metalness: 0.6, roughness: 0.1, transparent: true, opacity: 0.6 })); glass.position.set(-0.78, 1.38, 0); car.add(glass);
      for (const [x, z] of [[-1.2, -0.85], [1.2, -0.85], [-1.2, 0.85], [1.2, 0.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), M(0x212121)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); car.add(w); }
      for (const z of [-0.6, 0.6]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.32), new THREE.MeshBasicMaterial({ color: 0xfff9c4 })); hl.position.set(-1.92, 0.85, z); car.add(hl); }
      const spot = new THREE.SpotLight(0xfff3c4, 40, 22, 0.55, 0.5, 1.4); spot.position.set(-1.9, 1.0, 0); const tgt = new THREE.Object3D(); tgt.position.set(-8, 0, 0); car.add(spot, tgt); spot.target = tgt;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 1.4), new THREE.MeshBasicMaterial({ color: 0xff5252 })); tail.position.set(1.92, 0.85, 0); car.add(tail); }
    // 물보라
    const splash = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfeef7, transparent: true, opacity: 0, depthWrite: false })); root.add(splash);
    // 깊은 웅덩이
    const pools = [];
    const mkPool = (x, z, r) => {
      const g = new THREE.Group(); g.position.set(x, 0.56, z); root.add(g);
      const disk = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: 0x0b2233, transparent: true, opacity: 0.7, depthWrite: false })); disk.rotation.x = -Math.PI / 2; g.add(disk);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.3, r, 40), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.renderOrder = 12; disk.renderOrder = 11; g.add(ring);
      for (const a of [0.8, 3.9]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xff7043, emissive: 0xff7043, emissiveIntensity: 0.5 })); b.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r); g.add(b); }
      pools.push({ x, z, r, g, ring, hit: false });
    };
    // 떠내려오는 것들
    const junk = [];
    const mkJunk = (x, z, kind) => {
      const g = new THREE.Group(); root.add(g);
      if (kind === 0) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 14), M(0x1e88e5)); b.rotation.z = Math.PI / 2; b.position.y = 0.5; g.add(b); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), M(0xeceff1)); band.rotation.z = Math.PI / 2; band.position.y = 0.5; g.add(band); }
      else { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.8, 10), M(0x6d4c41)); l.rotation.x = Math.PI / 2; l.position.y = 0.48; g.add(l); }
      junk.push({ g, x, z0: z, z, ph: Math.random() * 6, amp: rnd(1.6, 2.8), sp: rnd(0.45, 0.8), r: kind === 0 ? 0.5 : 0.7, cool: 0 });
    };
    const layout = () => {
      pools.splice(0).forEach(p => root.remove(p.g)); junk.splice(0).forEach(j => root.remove(j.g));
      let x = X0 - 7;
      let k = 0;
      while (x > X1 + 3) {
        if (k % 2 === 0) { const r = rnd(1.5, 2.1); mkPool(x, clamp(rnd(-2.2, 2.2), ZMIN + 0.6, ZMAX - 0.6), r); }
        else mkJunk(x, rnd(-1.5, 1.5), k % 4 === 1 ? 0 : 1);
        x -= rnd(4.2, 5.6); k++;
      }
    };
    const goal = new THREE.Group(); goal.position.set(X1, 0.45, 0); root.add(goal);
    { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })); c.position.y = 3.5; goal.add(c); }
    const st = {};
    const reset = () => {
      layout();
      Object.assign(st, { win: st.win, t: 0, x: X0, z: -1.6, v: CRUISE, yaw: 0, hits: 0, stall: 0, splashT: 0, over: false });
      car.position.set(st.x, 0.12, st.z); car.rotation.y = 0;
      S.cam(V3(st.x + 6.2, 5.6, st.z * 0.4), V3(st.x - 6, 0.4, st.z * 0.6), 1);
    };
    const hit = (msg) => { st.hits++; sfx('bad'); S.shake = 6; st.stall = 1.1; st.v = 0.6; P.add(V3(st.x, 2.4, st.z), msg, '#ff8a80'); if (st.hits >= MAXHIT) { st.over = true; S.end('stall'); } };
    const update = dt => {
      st.t += dt;
      if (st.win) { st.over = true; st.hits = 0; S.end('done'); return; }
      const k = S.stick();
      // 속력: 위 = 빠르게, 아래 = 천천히, 놓으면 보통
      const want = st.stall > 0 ? 0.6 : k.y > 0.3 ? FAST : k.y < -0.3 ? SLOW : CRUISE;
      st.stall = Math.max(0, st.stall - dt);
      st.v += (want - st.v) * Math.min(1, dt * 2.2);
      // 핸들: 화면 오른쪽 = 차의 오른쪽(-z)
      const steer = Math.abs(k.x) > 0.12 ? -k.x : 0;
      st.z = clamp(st.z + steer * 3.0 * dt, ZMIN, ZMAX);
      st.yaw += ((steer * 0.35) - st.yaw) * Math.min(1, dt * 6);
      st.x -= st.v * dt;
      const p = V3(st.x, 0, st.z); E.collide(p, 0.95); st.z = clamp(p.z, ZMIN, ZMAX); if (p.x > st.x + 0.01) { st.x = p.x; if (st.stall <= 0) hit('쾅! 멈춰 선 차에 부딪힘'); }
      car.position.set(st.x, 0.12 + Math.sin(st.t * 9) * 0.02 * st.v, st.z); car.rotation.y = st.yaw;
      // 웅덩이
      for (const pl of pools) {
        const inside = Math.hypot(pl.x - st.x, pl.z - st.z) < pl.r + 0.4;
        pl.ring.material.color.setHex(inside ? (st.v > SAFE ? 0xff5252 : 0x69f0ae) : 0x4fc3f7);
        if (inside && !pl.hit && st.v > SAFE) { pl.hit = true; st.splashT = 0.6; hit('물보라! 엔진이 콜록'); }
        if (inside && st.v <= SAFE && !pl.hit && !pl.ok) { pl.ok = true; P.add(V3(st.x, 2.2, st.z), '천천히… 통과', '#b9f6ca'); sfx('good'); }
      }
      // 떠내려오는 것
      for (const j of junk) {
        j.z = j.z0 + Math.sin(st.t * j.sp + j.ph) * j.amp; j.g.position.set(j.x, Math.sin(st.t * 2 + j.ph) * 0.05, j.z); j.g.rotation.y = st.t * 0.4 + j.ph;
        j.cool = Math.max(0, j.cool - dt);
        if (j.cool <= 0 && Math.abs(j.x - st.x) < 1.9 + j.r && Math.abs(j.z - st.z) < 0.85 + j.r) { j.cool = 2; hit('떠내려온 것에 부딪힘'); }
      }
      // 물보라
      st.splashT = Math.max(0, st.splashT - dt); splash.position.set(st.x - 1.6, 0.45, st.z); splash.scale.setScalar(1 + (0.6 - st.splashT) * 2.2); splash.material.opacity = st.splashT > 0 ? st.splashT * 1.2 : 0;
      goal.children[0].material.opacity = 0.12 + Math.sin(st.t * 4) * 0.04;
      if (st.x <= X1) { st.over = true; S.end('done'); return; }
      S.cam(V3(st.x + 6.2, 5.6, st.z * 0.4), V3(st.x - 6, 0.4, st.z * 0.6), 1 - Math.pow(0.02, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      const left = Math.max(0, Math.round(st.x - X1));
      S.hud(g, '빗길 우회로', `부딪힘 ${st.hits || 0}/${MAXHIT} · 다리 앞까지 ${left} m`);
      // 속력계
      const bw = Math.min(220, W * 0.3), bx = S.mobile ? Math.round(W / 2 - bw / 2 - 8) : 16, by = H - 40; // 터치 기기는 왼쪽 아래 조이스틱과 겹치지 않게 가운데로
      g.fillStyle = 'rgba(10,16,22,.7)'; g.fillRect(bx, by - 26, bw + 16, 40);
      g.fillStyle = '#fff'; g.font = '800 13px "Noto Sans KR",sans-serif'; g.fillText('속력', bx + 8, by - 10);
      const f = clamp((st.v || 0) / FAST, 0, 1), sf = SAFE / FAST;
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(bx + 8, by - 4, bw, 10);
      g.fillStyle = 'rgba(105,240,174,.35)'; g.fillRect(bx + 8, by - 4, bw * sf, 10);
      g.fillStyle = (st.v || 0) > SAFE ? '#ffb74d' : '#69f0ae'; g.fillRect(bx + 8, by - 4, bw * f, 10);
      g.fillStyle = '#b9f6ca'; g.font = '700 11px "Noto Sans KR",sans-serif'; g.fillText('웅덩이 안전 속력', bx + 50, by - 10);
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '6장 · 액션', title: '빗길 우회로', mobile: S.mobile,
      story: '"꽉 잡아라." 토니 삼촌의 낡은 차가 흙탕물을 가른다. 앞이 잘 안 보인다. 올리비아가 소리친다. "웅덩이! 오른쪽!" 다리 앞까지, 엔진이 꺼지기 전에.',
      rules: ['<b style="color:#4fc3f7">파란 고리</b>는 깊은 웅덩이 — 들어가기 전에 <b>속력을 초록 칸까지</b> 줄여요', '떠내려오는 통·나무토막은 핸들을 꺾어 피해요', '부딪힘 6번이면 엔진이 꺼져요', '★★★: 부딪힘 1번 이하 · ★★: 3번 이하'],
      kb: '←→ 핸들 · ↑ 빠르게 · ↓ 천천히 (놓으면 보통 속력)', touch: '화면을 끌어 왼쪽·오른쪽 핸들, 위로 빠르게 · 아래로 천천히' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const ok = st.hits < MAXHIT, stars = !ok ? 1 : st.hits <= 1 ? 3 : st.hits <= 3 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: !ok ? '엔진이 꺼졌다… 다시!' : stars >= 3 ? '삼촌이 휘파람을 불었다' : stars === 2 ? '다리 앞에 닿았다' : '닿기는 했지만 차가 너무 많이 부딪혔다', lines: [`부딪힘 <b>${st.hits}</b>번`, '★★★: 1번 이하 · ★★: 3번 이하'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); S.finish(); resolve({ stars, hits: st.hits }); return; }
    }
  });
}
