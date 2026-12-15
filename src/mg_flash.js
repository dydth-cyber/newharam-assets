// 올리비아 4장 액션 「번쩍! 드론의 눈을 가려라」 — 해 질 녘 옛 주거구역(3D)
// 순찰 드론이 "넥서스 AD-7"을 확인하려고 쫓는다. 달아나는 로봇이 서쪽 막다른 골목까지 가는 동안,
// 올리비아는 길을 달리며 카메라 플래시를 터뜨려 가까운 드론의 눈(카메라)을 잠깐 멀게 한다.
// 드론 불빛이 로봇을 오래 비추면 「확인」 1번. 3번이면 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const RUN_V = 4.4, ESC_V = 1.15, DRONE_V = 2.1, FLASH_R = 6.2, FLASH_CD = 0.9, STUN = 3.2, LOCK = 1.6, NDRONE = 4;
const ROUTE = [[-9, 3.6], [-13.5, -2.2], [-19.5, 2.4], [-25.5, -2.6], [-30.5, 1.4], [-35, 0.4]];
const PAUSE = { 2: 1.4, 4: 1.4 }; // 숨는 곳(웨이포인트 번호 → 멈추는 초)

export function playFlash(d, { runner = 'olivia', fugitive = 'audrey' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'flashmg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const O = d.cast[runner], A = d.cast[fugitive];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && k !== fugitive && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    // 막다른 골목 표시 (도착점)
    const goal = new THREE.Group(); goal.position.set(ROUTE.at(-1)[0], 0, ROUTE.at(-1)[1]); root.add(goal);
    { const r = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.05; goal.add(r);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); c.position.y = 3; goal.add(c); }
    // 드론
    const mkDrone = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.18, 12), M(0xeceff1, { metalness: 0.4 })); g.add(body);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff1744 })); eye.position.set(0, -0.1, 0.28); g.add(eye);
      const rotors = []; for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.05), M(0x37474f)); r.position.set(x, 0.12, z); g.add(r); rotors.push(r); }
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -2.2; g.add(beam);
      const spot = new THREE.Mesh(new THREE.CircleGeometry(1.45, 28), new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.4, depthWrite: false })); spot.rotation.x = -Math.PI / 2; root.add(spot);
      root.add(g); return { g, eye, rotors, beam, spot };
    };
    const drones = Array.from({ length: NDRONE }, mkDrone);
    const flashLight = new THREE.PointLight(0xffffff, 0, 9, 2); root.add(flashLight);
    const flashRing = new THREE.Mesh(new THREE.RingGeometry(FLASH_R - 0.15, FLASH_R, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); flashRing.rotation.x = -Math.PI / 2; root.add(flashRing);
    const mkMark = c => { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.6, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; root.add(m); return m; };
    const markO = mkMark(0x4fc3f7), markA = mkMark(0xff8a65);
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, pos: V3(-7.4, 0, 2.6), heading: -Math.PI / 2, ax: ROUTE[0][0], az: ROUTE[0][1], wp: 1, pause: 0, caught: 0, cd: 0, flashT: 0, flashes: 0, stuns: 0, over: false, whiteT: 0 });
      drones.forEach((dr, i) => Object.assign(dr, { x: 2 + i * 3.2, z: (i % 2 ? -3 : 3), y: 4.6, stun: 0, lock: 0, back: 0, offz: (i - 1.5) * 0.9, delay: i * 2.2 }));
      if (O) { O.root.position.copy(st.pos); O.root.rotation.y = st.heading; }
      if (A) { A.root.position.set(st.ax, 0, st.az); A.play?.('run'); }
      S.cam(V3(st.pos.x - 2, 17, st.pos.z * 0.5 + 4.6), V3(st.pos.x - 2.4, 0, st.pos.z * 0.5 - 0.6), 1);
    };
    const flashBtn = () => { const s = Math.max(84, Math.min(120, S.H * 0.24)); return { x: S.W - s - 16, y: S.H - s - 16, s }; };
    const doFlash = () => {
      if (st.over || st.cd > 0) return;
      st.cd = FLASH_CD; st.flashT = 0.18; st.flashes++; sfx('tick'); st.whiteT = 0.12;
      let hit = 0;
      for (const dr of drones) if (dr.stun <= 0 && Math.hypot(dr.x - st.pos.x, dr.z - st.pos.z) < FLASH_R) { dr.stun = STUN; dr.lock = 0; hit++; }
      if (hit) { st.stuns += hit; sfx('good'); P.add(st.pos.clone().add(V3(0, 2.6, 0)), hit > 1 ? `드론 ${hit}대 눈부심!` : '번쩍! 드론이 멈칫', '#fff59d'); }
    };
    S.onDown = p => { const b = flashBtn(); if (p.x >= b.x && p.x <= b.x + b.s && p.y >= b.y && p.y <= b.y + b.s) { doFlash(); return; } S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter' || e.key?.toLowerCase() === 'f') { e.preventDefault?.(); doFlash(); } };
    window.addEventListener('keydown', onKey, true);
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const update = dt => {
      st.t += dt; st.cd = Math.max(0, st.cd - dt); st.flashT = Math.max(0, st.flashT - dt); st.whiteT = Math.max(0, st.whiteT - dt);
      if (st.win) { st.over = true; st.caught = 0; S.end('done'); return; }
      // 올리비아 이동
      const p = st.pos, k = S.stick(), mag = Math.hypot(k.x, k.y);
      if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); p.x += (k.x / mag) * RUN_V * Math.min(1, mag) * dt; p.z += (-k.y / mag) * RUN_V * Math.min(1, mag) * dt; setAnim('run'); } else setAnim('idle');
      E.collide(p, 0.35); p.x = clamp(p.x, -36, 12); p.z = clamp(p.z, -6.6, 6.6);
      if (O) { O.root.position.copy(p); O.root.rotation.y = st.heading; }
      // 달아나는 로봇
      if (st.pause > 0) { st.pause -= dt; A?.play?.('idle'); }
      else if (st.wp < ROUTE.length) {
        const [tx, tz] = ROUTE[st.wp], dx = tx - st.ax, dz = tz - st.az, L = Math.hypot(dx, dz);
        if (L < 0.15) { if (PAUSE[st.wp]) st.pause = PAUSE[st.wp]; st.wp++; }
        else { const v = Math.min(L, ESC_V * dt); st.ax += dx / L * v; st.az += dz / L * v; if (A) A.root.rotation.y = Math.atan2(dx, dz); A?.play?.('run'); }
      }
      if (A) A.root.position.set(st.ax, 0, st.az);
      if (st.wp >= ROUTE.length && st.pause <= 0) { st.over = true; S.end('done'); return; }
      // 드론
      for (const dr of drones) {
        dr.rotors.forEach((r, i) => r.rotation.y += dt * (38 + i));
        if (dr.delay > 0) { dr.delay -= dt; }
        else if (dr.stun > 0) { dr.stun -= dt; dr.x += dt * 0.9; dr.y = 4.6 + Math.sin(st.t * 9) * 0.15; dr.g.rotation.z = Math.sin(st.t * 14) * 0.35; }
        else {
          dr.g.rotation.z = 0;
          const tx = st.ax + 0.6, tz = st.az + dr.offz * (dr.lock > 0 ? 0.2 : 1), dx = tx - dr.x, dz = tz - dr.z, L = Math.hypot(dx, dz);
          const v = DRONE_V * (L > 6 ? 1.6 : 1); if (L > 0.05) { const m = Math.min(L, v * dt); dr.x += dx / L * m; dr.z += dz / L * m; }
          dr.y = 4.6;
          const onA = Math.hypot(dr.x - st.ax, dr.z - st.az) < 1.35;
          if (onA) { dr.lock += dt; if (dr.lock >= LOCK) { st.caught++; dr.lock = 0; dr.stun = 1.4; dr.x += 7; sfx('bad'); S.shake = 6; P.add(V3(st.ax, 2.8, st.az), st.caught >= 3 ? '「신원 확인: 넥서스 AD-7」' : `「AD-7 확인 중…」 ${st.caught}/3`, '#ff8a80'); if (st.caught >= 3) { st.over = true; S.end('caught'); return; } } }
          else dr.lock = Math.max(0, dr.lock - dt * 1.5);
        }
        dr.g.position.set(dr.x, dr.y, dr.z);
        const on = dr.stun <= 0 && dr.delay <= 0;
        dr.beam.visible = on; dr.spot.visible = on; dr.spot.position.set(dr.x, 0.06, dr.z);
        dr.spot.material.color.setHex(dr.lock > 0 ? 0xff5252 : 0xfff59d); dr.spot.material.opacity = 0.35 + dr.lock / LOCK * 0.45;
        dr.eye.material.color.setHex(dr.stun > 0 ? 0x455a64 : 0xff1744);
      }
      // 플래시 연출
      flashLight.position.set(p.x, 1.8, p.z); flashLight.intensity = st.flashT > 0 ? 40 * st.flashT / 0.18 : 0;
      flashRing.position.set(p.x, 0.07, p.z); flashRing.material.opacity = st.cd > 0 ? 0.08 : 0.32;
      markO.position.set(p.x, 0.16, p.z); markA.position.set(st.ax, 0.16, st.az);
      goal.children[0].scale.setScalar(1 + Math.sin(st.t * 5) * 0.07);
      const cx = (p.x + st.ax) / 2, cz = (p.z + st.az) / 2;
      S.cam(V3(cx - 1.0, 17, cz * 0.5 + 4.6), V3(cx - 1.4, 0, cz * 0.5 - 0.6), 1 - Math.pow(0.05, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      if (st.whiteT > 0) { g.fillStyle = `rgba(255,255,255,${st.whiteT / 0.12 * 0.55})`; g.fillRect(0, 0, W, H); }
      const left = Math.max(0, ROUTE.length - 1 - (st.wp - 1));
      S.hud(g, '번쩍! 드론의 눈을 가려라', `확인 ${st.caught || 0}/3 · 골목까지 ${st.wp >= ROUTE.length ? '도착' : `${left}구간`}`);
      // 로봇 머리 위 표시
      const q = S.screen(V3(st.ax, 2.4, st.az)); if (q.z < 1) { g.fillStyle = '#ffccbc'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('달아나는 로봇', q.x, q.y - 6); g.textAlign = 'left'; }
      // 플래시 단추
      const b = flashBtn(), ready = st.cd <= 0;
      g.fillStyle = ready ? 'rgba(255,245,157,.88)' : 'rgba(40,50,60,.7)'; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      if (!ready) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(b.x + b.s / 2, b.y + b.s / 2); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - st.cd / FLASH_CD)); g.fill(); }
      g.fillStyle = ready ? '#2b2118' : '#fff'; g.font = '900 17px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('플래시', b.x + b.s / 2, b.y + b.s / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '4장 · 액션', title: '번쩍! 드론의 눈을 가려라', mobile: S.mobile,
      story: '순찰 드론 불빛 아래, 수리점 앞의 여자가 "넥서스 AD-7"로 불렸다. 그 로봇이 서쪽 골목으로 달아난다. 드론들이 쫓는다. …꼭 리암을 쫓는 것 같았다. 올리비아는 카메라를 들었다.',
      rules: ['드론에 가까이 가서 <b>플래시</b>를 터뜨리면 드론이 잠깐 눈이 멀어요 (발밑 흰 원 안의 드론)', '드론 불빛이 로봇을 오래 비추면 <b style="color:#ff8a80">「확인」</b> 1번 · 3번이면 실패', '로봇이 <b style="color:#69f0ae">초록 골목</b>까지 가면 성공', '★★: 확인 2번 이하 · ★★★: 한 번도 확인되지 않기'],
      kb: '방향키·WASD로 달리기 · 스페이스(F)로 플래시', touch: '화면을 끌어 달리기 · 오른쪽 아래 플래시 단추' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const ok = st.caught < 3, stars = !ok ? 1 : st.caught === 0 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 3 ? '드론은 끝내 아무것도 확인하지 못했다' : stars === 2 ? '로봇이 골목으로 사라졌다' : '「신원 확인: 넥서스 AD-7」… 다시!', lines: [`확인 <b>${st.caught}</b>번 · 플래시 <b>${st.flashes}</b>번 · 멈춘 드론 <b>${st.stuns}</b>대`, '★★: 확인 2번 이하 · ★★★: 0번'] }));
      if (again === 1) { window.removeEventListener('keydown', onKey, true); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); O?.play?.('idle'); A?.play?.('idle'); S.finish(); resolve({ stars, caught: st.caught }); return; }
    }
  });
}
