// 토니 6장 액션 「고무보트 구조대」 — 물에 잠긴 옛 주거구역(3D, 위에서 내려다봄)
// 수리점 창고의 고무보트로 문 앞에서 손을 흔드는 이웃을 한 명씩 태워 구조대 임시 본부(초록 고리)로 데려다준다.
// 물은 동쪽으로 흐른다(가만히 있으면 떠밀림). 떠내려오는 통나무·통에 부딪히면 멈칫, 감전 구역(노란 원)에 들어가면 크게 밀려남.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 110, X0 = -35, X1 = 34, Z0 = -6.4, Z1 = 6.4, BASE = { x: -12.0, z: -3.6 }, WIRE = { x: 3, z: -2.6, r: 2.4 };
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function boatMesh() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 28), M(0xff6d00, { roughness: 0.45 })); tube.rotation.x = Math.PI / 2; tube.scale.set(1, 1.55, 1); tube.position.y = 0.5; g.add(tube);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 20), M(0x37474f)); floor.scale.set(1, 1, 1.55); floor.position.y = 0.4; g.add(floor);
  for (const s of [-1, 1]) { const oar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.12), M(0xbdbdbd)); oar.position.set(s * 0.7, 0.62, 0); oar.rotation.z = s * 0.4; g.add(oar); g.userData['oar' + (s > 0 ? 'R' : 'L')] = oar; }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.35), M(0x6d4c41)); seat.position.set(0, 0.52, -0.45); g.add(seat);
  return g;
}
function debris() {
  const g = new THREE.Group(); const k = pick(['log', 'barrel', 'box']);
  if (k === 'log') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.8, 10), M(0x6d4c41)); m.rotation.z = Math.PI / 2; m.rotation.y = rnd(-0.6, 0.6); g.add(m); }
  else if (k === 'barrel') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 14), M(0x1565c0, { metalness: 0.4 })); m.rotation.x = Math.PI / 2; g.add(m); }
  else { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.6), M(0xa1887f)); m.rotation.y = rnd(0, 3); g.add(m); }
  g.position.y = 0.45; g.userData.r = k === 'log' ? 0.85 : 0.5; return g;
}

// people: [{ id, name, x, z }] — 지도에 서 있는 이웃(배우 id). 태우면 숨기고, 본부에 내리면 본부 옆에 다시 세움.
export function playBoat(d, { people = [] } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'boat'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const T = d.cast.tony;
    const keep = new Set(['tony', ...people.map(p => p.id)]);
    const hidden = Object.entries(d.cast).filter(([k, a]) => !keep.has(k) && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const boat = boatMesh(); root.add(boat);
    const beam = (col, h = 6) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, h, 12, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); c.position.y = h / 2; g.add(c); const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshBasicMaterial({ color: col })); top.position.y = h + 0.3; g.add(top); g.userData.top = top; return g; };
    const ringMat = col => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false });
    const base = new THREE.Group(); { const r = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 48), ringMat(0x00e676)); r.rotation.x = -Math.PI / 2; base.add(r); const f = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.25, depthWrite: false })); f.rotation.x = -Math.PI / 2; base.add(f); base.add(beam(0x00e676, 7)); base.userData.ring = r; }
    base.position.set(BASE.x, 0.47, BASE.z); root.add(base);
    const wire = new THREE.Mesh(new THREE.CircleGeometry(WIRE.r, 40), new THREE.MeshBasicMaterial({ color: 0xffee58, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); wire.rotation.x = -Math.PI / 2; wire.position.set(WIRE.x, 0.47, WIRE.z); root.add(wire);
    const marks = people.map(p => { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.4, 40), ringMat(0xffea00)); r.rotation.x = -Math.PI / 2; g.add(r); g.add(beam(0xffea00, 5)); g.userData.ring = r; g.position.set(p.x, 0.47, p.z + (p.z > 0 ? -1.4 : 1.4)); root.add(g); return g; });
    const st = {};
    const reset = () => {
      (st.deb || []).forEach(o => root.remove(o.m));
      people.forEach((p, i) => { const a = d.cast[p.id]; if (a) { a.root.visible = true; a.root.position.set(p.x, 0, p.z); a.root.rotation.y = p.z > 0 ? Math.PI : 0; a.play?.('wave'); } marks[i].visible = true; });
      Object.assign(st, { t: 0, pos: V3(-9, 0, 4.2), vel: V3(0, 0, 0), heading: Math.PI, carry: -1, saved: 0, hits: 0, stun: 0, deb: [], next: 1.0, done: new Set(), dock: 0 });
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const update = dt => {
      st.t += dt; st.stun = Math.max(0, st.stun - dt);
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.pos, v = st.vel;
      // 노 젓기: 누른 방향으로 바로 힘을 줌(관성은 조금), 물살은 동쪽(+x)
      const ax = mag > 0.12 && st.stun <= 0 ? (k.x / mag) * 7.5 * Math.min(1, mag) : 0, az = mag > 0.12 && st.stun <= 0 ? (-k.y / mag) * 7.5 * Math.min(1, mag) : 0;
      v.x += (ax + 0.9 - v.x * 2.2) * dt; v.z += (az - v.z * 2.2) * dt;
      p.x += v.x * dt; p.z += v.z * dt;
      E.collide(p, 0.7); p.x = clamp(p.x, X0, X1); p.z = clamp(p.z, Z0, Z1);
      if (mag > 0.12) st.heading = Math.atan2(k.x, -k.y);
      boat.position.set(p.x, Math.sin(st.t * 2.4) * 0.04 - 0.05, p.z); boat.rotation.y = st.heading; boat.rotation.z = Math.sin(st.t * 1.7) * 0.05;
      const row = Math.sin(st.t * 9) * (mag > 0.12 ? 0.5 : 0.05); boat.userData.oarL.rotation.y = row; boat.userData.oarR.rotation.y = -row;
      if (T) { T.root.position.set(p.x, 0.05, p.z); T.root.rotation.y = st.heading; }
      // 이웃 태우기 / 내리기
      people.forEach((pp, i) => {
        if (st.done.has(i) || st.carry >= 0) return;
        const mz = pp.z + (pp.z > 0 ? -1.4 : 1.4);
        if (Math.hypot(pp.x - p.x, mz - p.z) < 1.4) { st.carry = i; const a = d.cast[pp.id]; if (a) a.root.visible = false; marks[i].visible = false; sfx('good'); P.add(p.clone().add(V3(0, 2.4, 0)), `${pp.name} 탑승!`, '#ffe082'); }
      });
      if (st.carry >= 0 && Math.hypot(BASE.x - p.x, BASE.z - p.z) < 1.9) {
        const i = st.carry, pp = people[i], a = d.cast[pp.id]; st.done.add(i); st.carry = -1; st.saved++; sfx('good');
        if (a) { a.root.visible = true; a.root.position.set(BASE.x - 1.6 + st.dock * 0.9, 0, -6.6); a.root.rotation.y = 0; a.play?.('idle'); } st.dock++;
        P.add(p.clone().add(V3(0, 2.4, 0)), `${pp.name} 구조 완료!`, '#b9f6ca');
        if (st.saved >= people.length) S.end('all');
      }
      base.userData.ring.material.opacity = st.carry >= 0 ? 0.75 + Math.sin(st.t * 6) * 0.25 : 0.5; base.scale.setScalar(st.carry >= 0 ? 1 + Math.sin(st.t * 5) * 0.06 : 1);
      people.forEach((pp, i) => { if (marks[i].visible) { marks[i].userData.ring.material.opacity = st.carry >= 0 ? 0.35 : 0.8 + Math.sin(st.t * 5) * 0.2; marks[i].scale.setScalar(st.carry >= 0 ? 0.9 : 1 + Math.sin(st.t * 5) * 0.08); } });
      // 떠내려오는 것들 (서쪽에서 동쪽으로)
      st.next -= dt;
      if (st.next <= 0) { const m = debris(); m.position.x = X0 - 1; m.position.z = rnd(Z0 + 0.8, Z1 - 0.8); root.add(m); st.deb.push({ m, sp: rnd(1.6, 2.8) + st.t * 0.012 }); st.next = Math.max(0.9, 2.2 - st.t * 0.01) * rnd(0.7, 1.3); }
      for (const o of st.deb) {
        o.m.position.x += o.sp * dt; o.m.rotation.y += dt * 0.4; o.m.position.y = 0.45 + Math.sin(st.t * 2 + o.sp) * 0.04;
        if (!o.hit && Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z) < o.m.userData.r + 0.75) { o.hit = true; st.hits++; st.stun = 0.7; v.x += o.sp * 1.5; v.z += (p.z - o.m.position.z) * 3; S.shake = 8; sfx('bad'); P.add(p.clone().add(V3(0, 2.4, 0)), '쿵! 떠내려온 것에 부딪혔다', '#ff8a80'); }
      }
      for (let i = st.deb.length - 1; i >= 0; i--) if (st.deb[i].m.position.x > X1 + 2) { root.remove(st.deb[i].m); st.deb.splice(i, 1); }
      // 감전 구역
      if (Math.hypot(p.x - WIRE.x, p.z - WIRE.z) < WIRE.r && st.stun <= 0) { st.hits++; st.stun = 1.1; const dx = p.x - WIRE.x, dz = p.z - WIRE.z, L = Math.hypot(dx, dz) || 1; v.x = dx / L * 9; v.z = dz / L * 9; S.shake = 12; sfx('bad'); P.add(p.clone().add(V3(0, 2.4, 0)), '지직! 감전 위험 — 물러나!', '#ffee58'); }
      wire.material.opacity = 0.18 + Math.random() * 0.15;
      S.cam(V3(p.x, 15.5, p.z * 0.3 + 8.2), V3(p.x, 0, p.z * 0.3 - 0.4), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '고무보트 구조대', `구조 ${st.saved || 0}/${people.length} · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(10, 58, 290, 30); g.fillStyle = '#fff'; g.font = '800 14px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(st.carry >= 0 ? `태운 사람: ${people[st.carry].name} → 초록 빛기둥으로!` : '노란 빛기둥의 이웃에게 가요', 18, 73);
      // 다음 목적지 화살표
      if (st.pos) {
        let tg = null; if (st.carry >= 0) tg = V3(BASE.x, 0.5, BASE.z); else { let bd = 1e9; people.forEach((pp, i) => { if (st.done.has(i)) return; const dd = Math.hypot(pp.x - st.pos.x, pp.z - st.pos.z); if (dd < bd) { bd = dd; tg = V3(pp.x, 0.5, pp.z); } }); }
        if (tg) { const a = S.screen(st.pos.clone().add(V3(0, 2.0, 0))), b = S.screen(tg); if (a.z < 1) { const ang = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = st.carry >= 0 ? '#69f0ae' : '#ffd54f'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.saved = people.length; st.hits = 0; S.end?.('all'); } };
    await S.panel(introHtml({ tag: '6장 · 액션', title: '고무보트 구조대', mobile: S.mobile,
      story: '물이 무릎을 넘었다. 창고의 고무보트를 꺼냈다. 문 앞에서 손을 흔드는 이웃들을 한 명씩 구조대 본부로 데려가야 한다.',
      rules: ['<b style="color:#ffea00">노란 빛기둥</b>의 이웃을 태우고 <b style="color:#00e676">초록 빛기둥</b>(구조대 본부)에 내려 줘요 · 한 번에 한 명', '물살이 동쪽으로 흘러요 · 떠내려오는 통나무·통을 피해요', '<b style="color:#ffee58">감전 구역</b>엔 들어가지 마요 · 110초 · ★★: 모두 구조 · ★★★: 모두 구조 + 부딪힘 6번 이하'],
      kb: '방향키·WASD로 노 젓기', touch: '화면을 누른 채 끌어서 노 젓기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const all = st.saved >= people.length;
      const stars = !all ? 1 : st.hits <= 6 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: all ? '모두 본부로 데려왔다' : '아직 남은 이웃이 있다… 다시!', lines: [`구조 <b>${st.saved}</b>/${people.length}명 · 부딪힘 <b>${st.hits}</b>번`, '★★: 모두 구조 · ★★★: 모두 구조 + 부딪힘 6번 이하'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); T?.play?.('idle'); S.finish(); resolve({ stars, hits: st.hits }); return; }
    }
  });
}
