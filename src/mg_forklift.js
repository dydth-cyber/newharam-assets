// 토니 1장 액션 미니게임 「마지막 지게차 운행」 — 순환센터 앞마당(3D)
// 입고 구역의 팔레트를 지게차로 들어 올려, 꼬리표 색이 같은 구역(초록 = 재사용 창고 / 주황 = 수리 대기)에 내려놓기. 청소 로봇과 부딪히면 짐이 쏟아짐.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 70, X0 = -16.4, X1 = 16.4, Z0 = 11.6, Z1 = 19.6;
const BAYS = [
  { key: 'reuse', name: '재사용 창고', color: 0x43a047, css: '#43a047', x: 8.8, z: 12.5 },
  { key: 'repair', name: '수리 대기', color: 0xef6c00, css: '#ef6c00', x: -3.0, z: 12.1 },
];
const SPAWNS = [V3(-2.8, 0, 18.6), V3(0, 0, 18.8), V3(2.8, 0, 18.6)];
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });

function makeForklift() {
  const g = new THREE.Group(), y = M(0xf2b705, { metalness: 0.2 }), dark = M(0x2b2f33, { metalness: 0.4 }), steel = M(0x9aa3ab, { metalness: 0.7, roughness: 0.35 }), tire = M(0x151515, { roughness: 0.9 });
  const box = (w, h, d, m, x, yy, z, p = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, yy, z); b.castShadow = true; p.add(b); return b; };
  box(1.15, 0.55, 1.7, y, 0, 0.55, -0.1);            // 몸체
  box(1.12, 0.62, 0.42, dark, 0, 0.62, -0.92);        // 뒤 균형추
  box(0.5, 0.1, 0.5, dark, 0, 0.88, -0.2);            // 좌석
  box(0.5, 0.45, 0.08, dark, 0, 1.12, -0.44);         // 등받이
  box(0.08, 0.5, 0.08, dark, 0, 1.0, 0.25);           // 핸들 기둥
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 16), dark); wheel.position.set(0, 1.25, 0.25); wheel.rotation.x = -1.1; g.add(wheel);
  for (const [x, z] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.6], [0.5, -0.6]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), tire); t.rotation.z = Math.PI / 2; t.position.set(x * 1.08, 0.28, z); t.castShadow = true; g.add(t); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12), y); hub.rotation.z = Math.PI / 2; hub.position.copy(t.position); g.add(hub); }
  for (const x of [-0.5, 0.5]) for (const z of [-0.55, 0.32]) box(0.06, 1.25, 0.06, dark, x, 1.45, z);   // 지붕 기둥
  box(1.1, 0.05, 1.0, dark, 0, 2.08, -0.12);                                                           // 머리 보호대
  for (let i = -2; i <= 2; i++) box(0.04, 0.03, 0.98, steel, i * 0.2, 2.12, -0.12);
  for (const x of [-0.38, 0.38]) box(0.08, 2.2, 0.1, steel, x, 1.1, 0.86);                             // 마스트
  box(0.84, 0.06, 0.08, steel, 0, 2.15, 0.86);
  const carriage = new THREE.Group(); g.add(carriage); carriage.position.set(0, 0.12, 0.93);
  box(0.84, 0.5, 0.06, dark, 0, 0.28, 0, carriage);
  for (const x of [-0.26, 0.26]) box(0.12, 0.05, 1.1, steel, x, 0.03, 0.55, carriage);                  // 포크 두 개
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xff9800, emissive: 0xff6d00, emissiveIntensity: 1.4 })); beacon.position.set(0, 2.18, -0.5); g.add(beacon);
  g.userData = { carriage, beacon };
  return g;
}
function makePallet(tagColor) {
  const g = new THREE.Group(), wood = M(0xb08355, { roughness: 0.85 });
  for (const x of [-0.45, 0, 0.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), wood); b.position.set(x, 0.05, 0); g.add(b); }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.16), wood); b.position.set(0, 0.115, -0.4 + i * 0.2); b.castShadow = true; g.add(b); }
  const cols = [0xc9a26b, 0xb98f5a, 0xd7b47c];
  for (let i = 0; i < 4; i++) { const h = rnd(0.28, 0.42); const b = new THREE.Mesh(new THREE.BoxGeometry(0.44, h, 0.44), M(cols[i % 3], { roughness: 0.9 })); b.position.set(i % 2 ? 0.23 : -0.23, 0.13 + h / 2, i < 2 ? -0.23 : 0.23); b.castShadow = true; g.add(b); }
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.02), new THREE.MeshStandardMaterial({ color: tagColor, emissive: tagColor, emissiveIntensity: 0.35 })); tag.position.set(0, 0.42, 0.47); g.add(tag);
  const tag2 = tag.clone(); tag2.position.z = -0.47; g.add(tag2);
  return g;
}
function makeSweeper() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.45, 24), M(0xeceff1, { metalness: 0.2 })); body.position.y = 0.3; body.castShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 24), M(0x37474f)); top.position.y = 0.58; g.add(top);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0x40c4ff, emissive: 0x40c4ff, emissiveIntensity: 1.5 })); eye.position.set(0, 0.42, 0.56); g.add(eye);
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), M(0x1565c0)); brush.position.set(0.42, 0.05, 0.35); g.add(brush);
  const b2 = brush.clone(); b2.position.x = -0.42; g.add(b2);
  g.userData = { brush, b2 };
  return g;
}
function bayMesh(b) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 256, 256); x.strokeStyle = b.css; x.lineWidth = 16; x.setLineDash([28, 16]); x.strokeRect(10, 10, 236, 236);
  x.fillStyle = b.css; x.globalAlpha = 0.22; x.fillRect(10, 10, 236, 236); x.globalAlpha = 1; x.font = '900 34px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.fillText(b.name, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; g.add(m);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), M(0x455a64)); pole.position.set(b.x > 0 ? 1.6 : -1.6, 1.1, -1.0); g.add(pole);
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 96; const sx = sc.getContext('2d'); sx.fillStyle = b.css; sx.fillRect(0, 0, 256, 96); sx.fillStyle = '#fff'; sx.font = '900 40px "Noto Sans KR",sans-serif'; sx.textAlign = 'center'; sx.fillText(b.name, 128, 62);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide })); sign.position.set(pole.position.x, 2.3, -1.0); g.add(sign);
  g.position.set(b.x, 0, b.z); return g;
}

export function playForklift(d, { driver }) {
  return new Promise(async resolve => {
    const S = arena(d, 'forklift'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    // 앞마당을 가리는 인물은 잠시 숨김
    const hidden = Object.values(d.cast).filter(a => a.root.visible && a.root.position.z > 10.5); hidden.forEach(a => a.root.visible = false);
    const fk = makeForklift(); root.add(fk);
    const drv = d.cast[driver]; if (drv) { drv.root.visible = true; drv.play('sit'); }
    BAYS.forEach(b => root.add(bayMesh(b)));
    // 입고 구역 표시
    { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,213,79,.25)'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#ffd54f'; x.lineWidth = 10; x.strokeRect(5, 5, 502, 118); x.fillStyle = '#ffd54f'; x.font = '900 46px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.fillText('입고 구역', 256, 82); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.03, 18.7); root.add(m); }
    const sweepers = [{ a: V3(-5.5, 0, 15.8), b: V3(4.5, 0, 15.8) }, { a: V3(0.8, 0, 13.4), b: V3(6.2, 0, 13.4) }].map((p, i) => { const m = makeSweeper(); root.add(m); return { ...p, m, t: i * 0.5, sp: 0.11 }; });
    const st = {};
    const reset = () => {
      (st.pallets || []).forEach(p => root.remove(p.m));
      Object.assign(st, { t: 0, done: 0, wrong: 0, spills: 0, pallets: [], carry: null, lift: 0, heading: Math.PI, pos: V3(-5.0, 0, 18.2), stun: 0 });
      for (let i = 0; i < 2; i++) spawnPallet();
    };
    const spawnPallet = () => {
      const free = SPAWNS.filter(s => !st.pallets.some(p => !p.carried && p.m.position.distanceTo(s) < 1.2));
      if (!free.length) return;
      const b = pick(BAYS), m = makePallet(b.color), at = pick(free); m.position.copy(at); m.rotation.y = pick([0, Math.PI / 2]); root.add(m);
      st.pallets.push({ m, bay: b, carried: false });
    };
    const forkTip = () => st.pos.clone().add(V3(Math.sin(st.heading), 0, Math.cos(st.heading)).multiplyScalar(1.45));
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let hint = '';
    const update = dt => {
      st.t += dt; st.stun = Math.max(0, st.stun - dt);
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.pos;
      if (mag > 0.12 && st.stun <= 0) {
        // 화면 오른쪽 = +x, 화면 위쪽 = -z (카메라가 -z 쪽을 봄)
        const goal = Math.atan2(k.x, -k.y); let dA = goal - st.heading; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
        st.heading += clamp(dA, -3.6 * dt, 3.6 * dt);
        const v = 6.2 * mag * Math.max(0.15, Math.cos(dA));
        p.x += Math.sin(st.heading) * v * dt; p.z += Math.cos(st.heading) * v * dt;
      }
      E.collide(p, 0.95); p.x = clamp(p.x, X0, X1); p.z = clamp(p.z, Z0, Z1);
      fk.position.copy(p); fk.rotation.y = st.heading;
      fk.userData.beacon.material.emissiveIntensity = 0.8 + Math.sin(st.t * 10) * 0.7;
      if (drv) { drv.root.position.copy(p).add(V3(Math.sin(st.heading) * -0.2, 0.55, Math.cos(st.heading) * -0.2)); drv.root.rotation.y = st.heading; }
      // 포크 높이
      st.lift += ((st.carry ? 0.55 : 0) - st.lift) * Math.min(1, dt * 6); fk.userData.carriage.position.y = 0.12 + st.lift;
      const tip = forkTip();
      if (!st.carry) {
        const near = st.pallets.find(q => !q.carried && Math.hypot(q.m.position.x - tip.x, q.m.position.z - tip.z) < 0.95);
        if (near) { near.carried = true; st.carry = near; sfx('ok'); hint = `${near.bay.name} 구역으로!`; }
      } else {
        const m = st.carry.m; m.position.copy(st.pos).add(V3(Math.sin(st.heading) * 1.5, 0.12 + st.lift, Math.cos(st.heading) * 1.5)); m.rotation.y = st.heading;
        for (const b of BAYS) if (Math.abs(tip.x - b.x) < 1.5 && Math.abs(tip.z - b.z) < 1.5) {
          if (b === st.carry.bay) {
            m.position.set(b.x + rnd(-0.3, 0.3), 0, b.z + rnd(-0.3, 0.3)); const done = st.carry; st.carry = null; st.done++; sfx('good');
            P.add(m.position.clone().add(V3(0, 1.4, 0)), `+1 ${b.name}`, '#b9f6ca'); hint = '';
            setTimeout(() => { root.remove(done.m); st.pallets.splice(st.pallets.indexOf(done), 1); }, 900);
            spawnPallet(); if (st.pallets.filter(q => !q.carried).length < 2) spawnPallet();
          } else if (!st.wrongShown || st.t - st.wrongShown > 1.5) { st.wrongShown = st.t; st.wrong++; sfx('bad'); P.add(tip.clone().add(V3(0, 1.4, 0)), `꼬리표 색을 봐요!`, '#ffab91'); }
        }
      }
      // 청소 로봇
      for (const w of sweepers) {
        w.t += dt * w.sp; const u = (Math.sin(w.t * Math.PI * 2) + 1) / 2; const prev = w.m.position.clone(); w.m.position.lerpVectors(w.a, w.b, u);
        const dv = w.m.position.clone().sub(prev); if (dv.lengthSq() > 1e-6) w.m.rotation.y = Math.atan2(dv.x, dv.z);
        w.m.userData.brush.rotation.y += dt * 12; w.m.userData.b2.rotation.y -= dt * 12;
        const dx = p.x - w.m.position.x, dz = p.z - w.m.position.z, dd = Math.hypot(dx, dz);
        if (dd < 1.45) {
          p.x += dx / (dd || 1) * (1.45 - dd); p.z += dz / (dd || 1) * (1.45 - dd);
          if (st.carry && st.stun <= 0) { const c = st.carry; st.carry = null; st.spills++; st.stun = 0.8; S.shake = 8; sfx('bad'); P.add(c.m.position.clone().add(V3(0, 1.2, 0)), '쾅! 짐이 쏟아졌다', '#ff8a80'); root.remove(c.m); st.pallets.splice(st.pallets.indexOf(c), 1); spawnPallet(); hint = ''; }
          else if (st.stun <= 0) { st.stun = 0.4; sfx('tick'); }
        }
      }
      S.cam(V3(p.x * 0.55, 10.8, 25.6), V3(p.x * 0.55, 0, 15.4), 1 - Math.pow(0.05, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '마지막 지게차 운행', `옮김 ${st.done || 0} · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      // 목표 화살표: 짐이 없으면 가장 가까운 팔레트, 있으면 그 구역
      if (st.pallets) {
        const tip = forkTip(); let target = null, col = '#ffd54f';
        if (st.carry) { target = V3(st.carry.bay.x, 0.2, st.carry.bay.z); col = st.carry.bay.css; }
        else { let best = 1e9; for (const q of st.pallets) if (!q.carried) { const dd = q.m.position.distanceTo(tip); if (dd < best) { best = dd; target = q.m.position.clone().add(V3(0, 0.6, 0)); } } }
        if (target) { const a = S.screen(fk.position.clone().add(V3(0, 2.6, 0))), b = S.screen(target); if (a.z < 1 && b.z < 1) { const ang = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, 0); g.lineTo(10, -13); g.lineTo(10, -5); g.lineTo(-14, -5); g.lineTo(-14, 5); g.lineTo(10, 5); g.lineTo(10, 13); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
        // 팔레트 꼬리표 위 작은 글자
        for (const q of st.pallets) { if (q.carried) continue; const s2 = S.screen(q.m.position.clone().add(V3(0, 0.9, 0))); if (s2.z > 1) continue; g.font = '800 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(q.bay.name, s2.x, s2.y); g.fillStyle = q.bay.css; g.fillText(q.bay.name, s2.x, s2.y); }
      }
      if (hint) { g.font = '900 18px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(hint, W / 2, 84); g.fillStyle = '#fff'; g.fillText(hint, W / 2, 84); }
      g.textAlign = 'left';
      P.draw(g, S, dt); S.drawStick(g);
    };
    reset(); fk.position.copy(st.pos); fk.rotation.y = st.heading; S.cam(V3(0, 10.8, 25.6), V3(0, 0, 15.4), 1);
    await S.panel(introHtml({ tag: '1장 · 액션', title: '마지막 지게차 운행', mobile: S.mobile,
      story: '12년 동안 몰던 지게차, 오늘이 마지막이에요. 입고 구역의 팔레트를 꼬리표 색과 같은 구역으로 옮겨요. 청소 로봇에 부딪히면 짐이 쏟아져요!',
      rules: ['팔레트에 포크를 대면 저절로 들어 올려요', '<b style="color:#66bb6a">초록 꼬리표</b> → 재사용 창고(오른쪽 위), <b style="color:#ffa726">주황 꼬리표</b> → 수리 대기(가운데 위)', '주차된 차와 수거 트럭도 피해서 가요', '70초 · ★★: 4개 이상 · ★★★: 7개 이상'],
      kb: '방향키·WASD로 가고 싶은 쪽 누르기', touch: '화면을 끌어서 가고 싶은 쪽으로' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.done = 8; st.t = DUR; } };
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.done >= 7 ? 3 : st.done >= 4 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '마지막 운행 끝!' : '한 번 더 몰아 볼까요?', lines: [`옮긴 팔레트 <b>${st.done}</b>개 · 쏟은 짐 <b>${st.spills}</b>번`, '★★: 4개 이상 · ★★★: 7개 이상'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(a => a.root.visible = true); S.finish(); resolve({ stars, done: st.done, spills: st.spills }); return; }
    }
  });
}
