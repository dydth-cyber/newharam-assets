// 올리비아 5장 액션 「종이비행기 작전」 — 시청 앞 광장(3D)
// 「L-14 회수 대상 확정」 직후. 리암이 토니의 전단 묶음을 챙기며 광장 서쪽 골목으로 빠져나가는 동안,
// 올리비아는 호소문 전단을 접어 만든 종이비행기를 던져 리암을 찾는 드론의 카메라를 가린다.
// 비행기는 앞쪽(바라보는 방향)의 가장 가까운 드론으로 살짝 휘어 날아간다. 맞은 드론은 전단이 렌즈에 붙어 잠깐 내려앉는다.
// 드론 불빛이 리암을 오래 비추면 「확인」 1번. 3번이면 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const RUN_V = 4.6, LIAM_V = 1.35, DRONE_V = 2.2, PLANE_V = 12, TURN = 3.2, CD = 0.55, STUN = 4.2, LOCK = 1.7, NDRONE = 4, DY = 3.4, CONE = 1.0, RANGE = 13;
// 리암이 들르는 곳: 토니가 내려 둔 전단 묶음(잠깐 멈춤) → 서쪽 골목
const ROUTE = [[8.3, -13.6], [9.6, -4.5], [9.2, 7.4], [-2.5, 9], [-4, 5.6], [-12.5, 5.4], [-13, 13.6], [-17, 16.5], [-25.5, 16.5]];
const PAUSE = { 1: 1.2, 2: 1.2, 3: 1.2, 5: 1.2 };

export function playPlane(d, { runner = 'olivia', liam = 'riam' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'planemg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const O = d.cast[runner], L = d.cast[liam];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && k !== liam && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    const goal = new THREE.Group(); goal.position.set(ROUTE.at(-1)[0], 0, ROUTE.at(-1)[1]); root.add(goal);
    { const r = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.05; goal.add(r);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); c.position.y = 3.5; goal.add(c); }
    // 전단 묶음 (리암이 들르는 곳)
    const packs = Object.keys(PAUSE).map(k => { const [x, z] = ROUTE[+k]; const g = new THREE.Group(); g.position.set(x, 0, z);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), M(i % 2 ? 0xfff8e1 : 0xffe082)); b.position.y = 0.03 + i * 0.06; b.rotation.y = i * 0.3; g.add(b); }
      root.add(g); return { g, wp: +k }; });
    // 드론 — 넥서스 현장 확인 드론
    const mkDrone = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), M(0xeceff1, { metalness: 0.5 })); body.scale.y = 0.6; g.add(body);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 24), M(0x0288d1, { emissive: 0x0288d1, emissiveIntensity: 1.2 })); ring.rotation.x = Math.PI / 2; g.add(ring);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff1744 })); eye.position.set(0, -0.12, 0.26); g.add(eye);
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ color: 0xfff8e1, side: THREE.DoubleSide })); paper.position.set(0, -0.08, 0.36); paper.visible = false; g.add(paper);
      const rotors = []; for (const [x, z] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.05), M(0x37474f)); r.position.set(x, 0.12, z); g.add(r); rotors.push(r); }
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, DY - 0.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -(DY - 0.2) / 2; g.add(beam);
      const spot = new THREE.Mesh(new THREE.CircleGeometry(1.4, 28), new THREE.MeshBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.4, depthWrite: false })); spot.rotation.x = -Math.PI / 2; root.add(spot);
      root.add(g); return { g, eye, paper, rotors, beam, spot };
    };
    const drones = Array.from({ length: NDRONE }, mkDrone);
    // 종이비행기
    const planeGeo = new THREE.BufferGeometry(); planeGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, -0.2, 0, -0.18, 0, 0.04, -0.12, 0, 0, 0.32, 0, 0.04, -0.12, 0.2, 0, -0.18, 0, 0, 0.32, 0, -0.08, -0.14, 0, 0.04, -0.12], 3)); planeGeo.computeVertexNormals();
    const planeMat = new THREE.MeshStandardMaterial({ color: 0xfffde7, side: THREE.DoubleSide, roughness: 0.9 });
    const planes = [];
    const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 28), new THREE.MeshBasicMaterial({ color: 0xffeb3b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); root.add(aimRing);
    const mkMark = c => { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.6, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; root.add(m); return m; };
    const markO = mkMark(0x4fc3f7), markL = mkMark(0xff8a65);
    const st = {};
    const reset = () => {
      planes.splice(0).forEach(p => root.remove(p.m));
      Object.assign(st, { win: st.win, t: 0, pos: V3(5.4, 0, -10.6), heading: Math.PI, lx: ROUTE[0][0], lz: ROUTE[0][1], wp: 1, pause: 0, caught: 0, cd: 0, throws: 0, hits: 0, over: false, target: null });
      drones.forEach((dr, i) => Object.assign(dr, { x: -8 + i * 6, z: -16, y: DY, stun: 0, lock: 0, offx: (i - 1.5) * 1.1, delay: 1.2 + i * 2.4, wob: Math.random() * 6 }));
      packs.forEach(p => p.g.visible = true);
      if (O) { O.root.position.copy(st.pos); O.root.rotation.y = st.heading; }
      if (L) { L.root.position.set(st.lx, 0, st.lz); L.play?.('idle'); }
      S.cam(V3(6.8, 11.5, -4.5), V3(6.8, 0, -12.5), 1);
    };
    const btn = () => { const s = Math.max(84, Math.min(120, S.H * 0.24)); return { x: S.W - s - 70, y: S.H - s - 16, s }; };
    // 앞쪽 가장 가까운 드론 (조준 도움)
    const pick = () => {
      let best = null, bd = 1e9;
      const fx = Math.sin(st.heading), fz = Math.cos(st.heading);
      for (const dr of drones) {
        if (dr.stun > 0 || dr.delay > 0) continue;
        const dx = dr.x - st.pos.x, dz = dr.z - st.pos.z, D = Math.hypot(dx, dz); if (D > RANGE) continue;
        const ang = Math.acos(clamp((dx * fx + dz * fz) / (D || 1), -1, 1)); if (ang > CONE && D > 2.2) continue;
        const score = D + ang * 3; if (score < bd) { bd = score; best = dr; }
      }
      return best;
    };
    const doThrow = () => {
      if (st.over || st.cd > 0) return;
      st.cd = CD; st.throws++; sfx('tick');
      const m = new THREE.Mesh(planeGeo, planeMat); m.scale.setScalar(1.3); root.add(m);
      const p = st.pos.clone().add(V3(Math.sin(st.heading) * 0.4, 1.45, Math.cos(st.heading) * 0.4));
      const tgt = pick();
      const v = V3(Math.sin(st.heading), tgt ? 0.32 : 0.12, Math.cos(st.heading)).normalize().multiplyScalar(PLANE_V);
      planes.push({ m, p, v, tgt, life: 1.6 });
      O?.play?.('point'); setTimeout(() => { if (!st.over) O?.play?.('idle'); anim = ''; }, 260);
    };
    S.onDown = p => { const b = btn(); if (p.x >= b.x && p.x <= b.x + b.s && p.y >= b.y && p.y <= b.y + b.s) { doThrow(); return; } S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter' || e.key?.toLowerCase() === 'f') { e.preventDefault?.(); doThrow(); } };
    window.addEventListener('keydown', onKey, true);
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const tmp = V3(0, 0, 0);
    const update = dt => {
      st.t += dt; st.cd = Math.max(0, st.cd - dt);
      if (st.win) { st.over = true; st.caught = 0; S.end('done'); return; }
      // 올리비아
      const p = st.pos, k = S.stick(), mag = Math.hypot(k.x, k.y);
      if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); p.x += (k.x / mag) * RUN_V * Math.min(1, mag) * dt; p.z += (-k.y / mag) * RUN_V * Math.min(1, mag) * dt; setAnim('run'); } else if (anim === 'run') setAnim('idle');
      E.collide(p, 0.35); p.x = clamp(p.x, -28, 24); p.z = clamp(p.z, -14.6, 17.6);
      if (O) { O.root.position.copy(p); O.root.rotation.y = st.heading; }
      // 리암
      if (st.pause > 0) { st.pause -= dt; L?.play?.('pickup'); if (st.pause <= 0) packs.forEach(pk => { if (pk.wp === st.wp - 1) pk.g.visible = false; }); }
      else if (st.wp < ROUTE.length) {
        const [tx, tz] = ROUTE[st.wp], dx = tx - st.lx, dz = tz - st.lz, D = Math.hypot(dx, dz);
        if (D < 0.15) { if (PAUSE[st.wp]) st.pause = PAUSE[st.wp]; st.wp++; }
        else { const v = Math.min(D, LIAM_V * dt); st.lx += dx / D * v; st.lz += dz / D * v; if (L) L.root.rotation.y = Math.atan2(dx, dz); L?.play?.('walk'); }
      }
      if (L) L.root.position.set(st.lx, 0, st.lz);
      if (st.wp >= ROUTE.length && st.pause <= 0) { st.over = true; S.end('done'); return; }
      // 드론
      for (const dr of drones) {
        dr.rotors.forEach((r, i) => r.rotation.y += dt * (38 + i));
        if (dr.delay > 0) { dr.delay -= dt; }
        else if (dr.stun > 0) {
          dr.stun -= dt; const s = dr.stun / STUN;
          dr.y = s > 0.35 ? Math.max(0.9, dr.y - dt * 4) : Math.min(DY, dr.y + dt * 2.4);
          dr.g.rotation.z = Math.sin(st.t * 12) * 0.3 * s; dr.lock = 0;
          if (dr.stun <= 0) dr.paper.visible = false;
        } else {
          dr.g.rotation.z = 0; dr.y = DY + Math.sin(st.t * 2 + dr.wob) * 0.12;
          const tx = st.lx + dr.offx * (dr.lock > 0 ? 0.15 : 1), tz = st.lz - 0.4, dx = tx - dr.x, dz = tz - dr.z, D = Math.hypot(dx, dz);
          const v = DRONE_V * (D > 7 ? 1.7 : 1); if (D > 0.05) { const m = Math.min(D, v * dt); dr.x += dx / D * m; dr.z += dz / D * m; }
          const onL = Math.hypot(dr.x - st.lx, dr.z - st.lz) < 1.3;
          if (onL) { dr.lock += dt; if (dr.lock >= LOCK) { st.caught++; dr.lock = 0; dr.stun = 1.6; dr.z -= 6; sfx('bad'); S.shake = 6; P.add(V3(st.lx, 2.8, st.lz), st.caught >= 3 ? '「신원 확인: L-14」' : `「L-14 확인 중…」 ${st.caught}/3`, '#ff8a80'); if (st.caught >= 3) { st.over = true; S.end('caught'); return; } } }
          else dr.lock = Math.max(0, dr.lock - dt * 1.5);
        }
        dr.g.position.set(dr.x, dr.y, dr.z);
        const on = dr.stun <= 0 && dr.delay <= 0;
        dr.beam.visible = on; dr.spot.visible = on; dr.spot.position.set(dr.x, 0.06, dr.z);
        dr.spot.material.color.setHex(dr.lock > 0 ? 0xff5252 : 0x80d8ff); dr.spot.material.opacity = 0.35 + dr.lock / LOCK * 0.45;
        dr.eye.material.color.setHex(dr.stun > 0 ? 0x455a64 : 0xff1744);
      }
      // 종이비행기
      for (let i = planes.length - 1; i >= 0; i--) {
        const pl = planes[i]; pl.life -= dt;
        if (pl.tgt && pl.tgt.stun <= 0) {
          tmp.set(pl.tgt.x - pl.p.x, pl.tgt.y - pl.p.y, pl.tgt.z - pl.p.z);
          const want = tmp.normalize().multiplyScalar(PLANE_V); pl.v.lerp(want, Math.min(1, TURN * dt)).setLength(PLANE_V);
        } else pl.v.y -= 3.2 * dt;
        pl.p.addScaledVector(pl.v, dt);
        pl.m.position.copy(pl.p); pl.m.lookAt(tmp.copy(pl.p).add(pl.v)); pl.m.rotateZ(Math.sin(st.t * 10 + i) * 0.25);
        let hit = null;
        for (const dr of drones) if (dr.stun <= 0 && dr.delay <= 0 && Math.hypot(dr.x - pl.p.x, dr.y - pl.p.y, dr.z - pl.p.z) < 0.75) { hit = dr; break; }
        if (hit) { hit.stun = STUN; hit.lock = 0; hit.paper.visible = true; st.hits++; sfx('good'); P.add(V3(hit.x, hit.y + 0.8, hit.z), '찰싹! 렌즈에 전단', '#fff59d'); }
        if (hit || pl.life <= 0 || pl.p.y < 0.05) { root.remove(pl.m); planes.splice(i, 1); }
      }
      // 조준 표시
      st.target = pick();
      aimRing.visible = !!st.target && st.cd <= 0;
      if (st.target) { aimRing.position.set(st.target.x, st.target.y, st.target.z); aimRing.lookAt(E.camera.position); }
      markO.position.set(p.x, 0.16, p.z); markL.position.set(st.lx, 0.16, st.lz);
      goal.children[0].scale.setScalar(1 + Math.sin(st.t * 5) * 0.07);
      const cx = (p.x + st.lx) / 2, cz = (p.z + st.lz) / 2;
      S.cam(V3(cx, 11.5, cz + 7.6), V3(cx, 0, cz - 0.4), 1 - Math.pow(0.05, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      const left = Math.max(0, ROUTE.length - 1 - (st.wp - 1));
      S.hud(g, '종이비행기 작전', `확인 ${st.caught || 0}/3 · 골목까지 ${st.wp >= ROUTE.length ? '도착' : `${left}구간`} · 맞힌 드론 ${st.hits || 0}`);
      const q = S.screen(V3(st.lx, 2.3, st.lz)); if (q.z < 1) { g.fillStyle = '#ffccbc'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('리암', q.x, q.y - 6); g.textAlign = 'left'; }
      const b = btn(), ready = st.cd <= 0, aim = ready && st.target;
      g.fillStyle = aim ? 'rgba(255,235,59,.92)' : ready ? 'rgba(255,253,231,.85)' : 'rgba(40,50,60,.7)'; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      g.fillStyle = ready ? '#2b2118' : '#fff'; g.font = '900 17px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('던지기', b.x + b.s / 2, b.y + b.s / 2 - (aim ? 8 : 0)); if (aim) { g.font = '800 12px "Noto Sans KR",sans-serif'; g.fillText('조준됨', b.x + b.s / 2, b.y + b.s / 2 + 12); }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '5장 · 액션', title: '종이비행기 작전', mobile: S.mobile,
      story: '「L-14 회수 대상 확정 · 현장 확인 드론 출동」. 리암이 삼촌의 전단 묶음을 챙겨 서쪽 골목으로 빠져나간다. 올리비아는 호소문 전단을 접었다. 종이비행기라면 자신 있다.',
      rules: ['바라보는 쪽의 드론에 <b style="color:#ffeb3b">노란 조준 원</b>이 뜨면 <b>던지기</b>! 비행기가 드론 쪽으로 휘어 날아가요', '맞은 드론은 렌즈에 전단이 붙어 잠깐 내려앉아요', '드론 불빛이 리암을 오래 비추면 <b style="color:#ff8a80">「확인」</b> 1번 · 3번이면 실패', '리암이 <b style="color:#69f0ae">초록 골목</b>까지 가면 성공 · ★★: 확인 2번 이하 · ★★★: 0번'],
      kb: '방향키·WASD로 달리기 · 스페이스(F)로 던지기', touch: '화면을 끌어 달리기 · 오른쪽 아래 던지기 단추' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const ok = st.caught < 3, stars = !ok ? 1 : st.caught === 0 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 3 ? '드론은 리암을 한 번도 찾지 못했다' : stars === 2 ? '리암이 골목으로 사라졌다' : '「신원 확인: L-14」… 다시!', lines: [`확인 <b>${st.caught}</b>번 · 던진 비행기 <b>${st.throws}</b>개 · 맞힌 드론 <b>${st.hits}</b>대`, '★★: 확인 2번 이하 · ★★★: 0번'] }));
      if (again === 1) { window.removeEventListener('keydown', onKey, true); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); O?.play?.('idle'); L?.play?.('idle'); S.finish(); resolve({ stars, caught: st.caught }); return; }
    }
  });
}
