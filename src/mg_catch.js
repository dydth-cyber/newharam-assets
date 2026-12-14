// 올리비아 3장 액션 「토마토를 받아라!」 — 미래 수직농장(3D)
// 신호가 꼬인 수분 드론들이 선반의 토마토를 쪼아 떨어뜨린다. 올리비아는 바구니를 들고 선반 앞 통로를 좌우로 달리며 받는다.
// 리암이 손을 뻗으면 드론이 툭 떨어진다 — 떨어지는 드론(빨간 표시)은 피해야 한다(바구니가 쏟아져 2개 잃음).
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 60, LANE_X = -6.1, Z0 = -9.0, Z1 = 1.2, SHELF_X = -7.5, CATCH = 0.72, SPEED = 6.2, FRUITS = 52;

export function playCatch(d, { runner = 'olivia', helper = 'riam' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'catchmg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const O = d.cast[runner], H = d.cast[helper];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && k !== helper && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
    // 바구니 (올리비아가 두 손으로 앞에 듦)
    const basket = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.26, 18, 1, true), M(0xa1887f, { side: THREE.DoubleSide })); basket.add(b);
      const bt = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), M(0x8d6e63)); bt.rotation.x = -Math.PI / 2; bt.position.y = -0.13; basket.add(bt);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 20), M(0x6d4c41)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.13; basket.add(rim); }
    basket.position.set(0, 0.92, 0.34); O?.root.add(basket);
    const pile = []; // 바구니 안 토마토 (보이는 것만 몇 개)
    for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), M(0xe53935, { roughness: 0.35 })); t.position.set(Math.cos(i * 2.4) * 0.15, -0.04 + Math.floor(i / 4) * 0.08, Math.sin(i * 2.4) * 0.15); t.visible = false; basket.add(t); pile.push(t); }
    // 통로 바닥 표시 (달리는 길)
    { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, Z1 - Z0 + 1.4), new THREE.MeshBasicMaterial({ color: 0x66bb6a, transparent: true, opacity: 0.16, depthWrite: false })); g.rotation.x = -Math.PI / 2; g.position.set(LANE_X, 0.02, (Z0 + Z1) / 2); root.add(g); }
    if (H) { H.root.position.set(-3.6, 0, 2.4); H.faceTowards(V3(-7.5, 2.6, -4), true); H.play?.('point'); }
    // 드론 (선반 위를 맴돎)
    const droneMat = M(0xfdd835, { metalness: 0.3, roughness: 0.4, emissive: 0x332200 });
    const mkDrone = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.34), droneMat); g.add(b);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5252 })); eye.position.set(0.14, 0, 0); g.add(eye);
      const rotors = []; for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.03), M(0x37474f)); r.position.set(x, 0.07, z); g.add(r); rotors.push(r); }
      g.userData.rotors = rotors; root.add(g); return g; };
    const drones = Array.from({ length: 4 }, (_, i) => ({ g: mkDrone(), z: Z0 + (i + 0.5) * (Z1 - Z0) / 4, ph: i * 1.7, sp: 0.6 + i * 0.15 }));
    const zap = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, 0)]), new THREE.LineBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.9 })); zap.visible = false; root.add(zap);
    const fruitGeo = new THREE.SphereGeometry(0.15, 12, 10), leafGeo = new THREE.ConeGeometry(0.06, 0.06, 5);
    const FR = { red: { c: 0xe53935, pts: 1 }, gold: { c: 0xffb300, pts: 2 } };
    const markMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
    const items = [];
    const st = {};
    const spawn = (kind, z, y) => {
      let g;
      if (kind === 'drone') { g = mkDrone(); g.rotation.z = 0.6; }
      else { g = new THREE.Group(); const f = new THREE.Mesh(fruitGeo, M(FR[kind].c, { roughness: 0.3 })); g.add(f); const l = new THREE.Mesh(leafGeo, M(0x2e7d32)); l.position.y = 0.1; g.add(l); root.add(g); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 24), markMat(kind === 'drone' ? 0xff1744 : kind === 'gold' ? 0xffd54f : 0xffffff)); ring.rotation.x = -Math.PI / 2; ring.position.set(LANE_X, 0.04, z); root.add(ring);
      const T = kind === 'drone' ? 1.35 : 1.25 + Math.random() * 0.35;
      items.push({ kind, g, ring, z, x0: SHELF_X, y0: y, t: 0, T });
    };
    const reset = () => {
      items.splice(0).forEach(it => { root.remove(it.g); root.remove(it.ring); });
      Object.assign(st, { t: 0, pz: (Z0 + Z1) / 2, vz: 0, score: 0, caught: 0, dropped: 0, hits: 0, stun: 0, next: 0.8, spawned: 0, zapT: 0, win: st.win, over: false });
      pile.forEach(p => p.visible = false);
      if (O) { O.root.position.set(LANE_X, 0, st.pz); O.root.rotation.y = Math.PI / 2; }
      S.cam(V3(0.6, 4.6, (Z0 + Z1) / 2 + 0.8), V3(-6.6, 0.9, (Z0 + Z1) / 2 + 0.3), 1);
    };
    // 화면 버튼: 왼쪽 끝·오른쪽 끝 (휴대폰에서 누르기 편하게)
    const pads = () => { const w = Math.max(70, S.W * 0.12), h = Math.min(S.H * 0.5, 220); return [{ k: 'L', x: 8, y: S.H - h - 10, w, h }, { k: 'R', x: S.W - w - 8, y: S.H - h - 10, w, h }]; };
    const held = new Map();
    S.onDown = (p, e) => { for (const b of pads()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { held.set(e?.pointerId ?? 0, b.k); return; } held.set(e?.pointerId ?? 0, p.x < S.W / 2 ? 'L' : 'R'); };
    S.onUp = (p, e) => { held.delete(e?.pointerId ?? 0); if (!e) held.clear(); };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const update = dt => {
      st.t += dt;
      if (st.win) { st.caught = Math.max(st.caught, 40); st.score = st.caught; st.over = true; S.end('done'); return; }
      // 입력: 화면 오른쪽 = -z (카메라가 선반을 바라봄)
      let dir = 0;
      if (S.down('arrowleft', 'a')) dir -= 1; if (S.down('arrowright', 'd')) dir += 1;
      for (const k of held.values()) dir += k === 'L' ? -1 : 1;
      dir = clamp(dir, -1, 1);
      if (st.stun > 0) { st.stun -= dt; dir = 0; }
      st.vz = -dir * SPEED; // 누른 쪽으로 바로
      st.pz = clamp(st.pz + st.vz * dt, Z0, Z1);
      if (O) { O.root.position.set(LANE_X, 0, st.pz); O.root.rotation.y = dir ? (dir > 0 ? Math.PI : 0) : Math.PI / 2; }
      setAnim(st.stun > 0 ? 'sad' : dir ? 'run' : 'idle');
      // 드론 맴돌기 + 토마토 떨어뜨리기
      drones.forEach(dr => { dr.ph += dt * dr.sp; const z = clamp(dr.z + Math.sin(dr.ph) * 2.2, Z0, Z1); dr.g.position.set(SHELF_X + 0.2, 2.7 + Math.sin(dr.ph * 3) * 0.12, z); dr.g.userData.rotors.forEach((r, i) => r.rotation.y += dt * (30 + i)); });
      st.next -= dt;
      const rate = 1.15 - 0.55 * Math.min(1, st.t / DUR);
      if (st.next <= 0 && st.t < DUR - 1.6) {
        st.next = rate * (0.7 + Math.random() * 0.6);
        const dr = drones[Math.floor(Math.random() * drones.length)];
        if (st.spawned >= 4 && Math.random() < 0.2) { // 리암이 드론을 멈춤 → 떨어지는 드론
          spawn('drone', dr.g.position.z, dr.g.position.y);
          if (H) { zap.geometry.setFromPoints([H.root.position.clone().add(V3(-0.3, 1.4, 0)), dr.g.position.clone()]); zap.visible = true; st.zapT = 0.25; H.faceTowards(dr.g.position, true); }
          sfx('zap');
        } else if (st.spawned < FRUITS) { spawn(Math.random() < 0.15 ? 'gold' : 'red', clamp(dr.g.position.z + (Math.random() - 0.5) * 1.2, Z0, Z1), 1.0 + Math.floor(Math.random() * 3) * 0.6); st.spawned++; }
      }
      if (st.zapT > 0) { st.zapT -= dt; if (st.zapT <= 0) zap.visible = false; }
      // 떨어지는 것들
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.t += dt; const k = Math.min(1, it.t / it.T);
        const x = it.x0 + (LANE_X - it.x0) * Math.min(1, k * 1.6), y = it.y0 + (0.95 - it.y0) * k + Math.sin(k * Math.PI) * 0.5 - (k >= 1 ? (it.t - it.T) * 4 : 0);
        it.g.position.set(x, y, it.z); it.g.rotation.x += dt * 4;
        it.ring.scale.setScalar(1.4 - 0.6 * k); it.ring.material.opacity = 0.35 + 0.5 * k;
        if (k >= 1 && !it.done) {
          it.done = true;
          const hit = Math.abs(st.pz - it.z) < CATCH;
          if (it.kind === 'drone') {
            if (hit) { st.hits++; st.stun = 0.8; const lose = Math.min(2, st.caught); st.caught -= lose; st.score -= lose; sfx('bad'); P.add(V3(LANE_X, 2.0, st.pz), lose ? `쏟아졌다! -${lose}` : '앗!', '#ff8a80'); S.shake = 8; }
          } else if (hit && st.stun <= 0) { const pts = FR[it.kind].pts; st.caught += pts; st.score += pts; sfx(it.kind === 'gold' ? 'coin' : 'good'); P.add(V3(LANE_X, 1.9, st.pz), it.kind === 'gold' ? '황금 토마토 +2' : '+1', it.kind === 'gold' ? '#ffd54f' : '#fff'); root.remove(it.g); root.remove(it.ring); items.splice(i, 1); continue; }
          else { st.dropped++; }
        }
        if (it.done && it.t > it.T + 0.35) { root.remove(it.g); root.remove(it.ring); items.splice(i, 1); }
      }
      pile.forEach((p, i) => p.visible = st.caught > i * 5);
      S.cam(V3(0.6, 4.6, st.pz * 0.35 + (Z0 + Z1) / 2 * 0.65 + 0.8), V3(-6.6, 0.9, st.pz * 0.35 + (Z0 + Z1) / 2 * 0.65 + 0.3), 1 - Math.pow(0.1, dt));
      if (st.t >= DUR) { st.over = true; S.end('time'); }
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '토마토를 받아라!', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 바구니 ${Math.max(0, st.caught || 0)}개`);
      for (const b of pads()) {
        const on = [...held.values()].includes(b.k);
        g.fillStyle = on ? 'rgba(255,213,79,.55)' : 'rgba(10,20,30,.32)'; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 16); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#fff'; g.font = '900 30px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.k === 'L' ? '◀' : '▶', b.x + b.w / 2, b.y + b.h / 2);
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '3장 · 액션', title: '토마토를 받아라!', mobile: S.mobile,
      story: '신호가 꼬인 수분 드론들이 선반의 토마토를 쪼아 떨어뜨린다. 체험관 직원: "바닥에 떨어지면 못 팔아요!" 올리비아는 바구니를 들었다. 저쪽에서 리암이 손을 뻗자, 드론 하나가 툭 떨어졌다.',
      rules: ['토마토가 떨어질 자리에 <b>흰 고리</b>가 생겨요. 그 아래로 달려가 바구니로 받아요', '<b style="color:#ffd54f">황금 토마토</b>는 2개로 쳐요', '<b style="color:#ff5252">빨간 고리</b>는 떨어지는 드론! 피해요 (맞으면 바구니에서 2개가 쏟아져요)', '60초 · ★★: 22개 · ★★★: 35개'],
      kb: '← → 또는 A·D로 달리기', touch: '화면 왼쪽 끝·오른쪽 끝 버튼을 누르고 있기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const n = Math.max(0, st.caught), stars = n >= 35 ? 3 : n >= 22 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 3 ? '바구니가 가득!' : stars === 2 ? '꽤 많이 지켰다' : '토마토가 너무 많이 떨어졌다… 다시!', lines: [`받은 토마토 <b>${n}</b>개 · 떨어진 드론에 부딪힘 <b>${st.hits}</b>번`, '★★: 22개 · ★★★: 35개'] }));
      if (again === 1) { O?.root.remove(basket); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); O?.play?.('idle'); H?.play?.('idle'); S.finish(); resolve({ stars, caught: n }); return; }
    }
  });
}
