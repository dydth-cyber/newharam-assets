// 리암 4장 액션 미니게임 「불빛 하나 켜 두기」 — 정전된 밤 옥상(3D)에서 빛 구슬을 던져 건너편 전깃줄의 꺼진 등을 켜는 맞히기 (바람 고려)
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const SHOTS = 10, G = 9.8;
function lantern() {
  const g = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8d9b8, roughness: 0.9, emissive: 0xffa040, emissiveIntensity: 0.0 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12), paper); body.scale.set(1, 1.25, 1); g.add(body);
  const rimM = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.7 });
  for (const y of [0.3, -0.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), rimM); r.position.y = y; g.add(r); }
  for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.006, 4, 24), rimM); rib.rotation.y = i / 6 * Math.PI; rib.scale.y = 1.25; g.add(rib); }
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xc62828 })); tassel.position.y = -0.45; g.add(tassel);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb74d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(2.2, 2.2, 1); g.add(glow);
  return { g, paper, glow, lit: false };
}
let _gt; function glowTex() { if (_gt) return _gt; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,220,150,.6)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return _gt = new THREE.CanvasTexture(c); }
export function playLanterns(d, { stand }) {
  return new Promise(async resolve => {
    const S = arena(d, 'lanterns'); const P = pops();
    const E = d.E, R = d.cast.riam, scene = E.scene;
    const root = new THREE.Group(); E.map.group.add(root);
    const woodM = new THREE.MeshStandardMaterial({ color: 0x4e3b2c, roughness: 0.85 }), wireM = new THREE.LineBasicMaterial({ color: 0x222222 });
    // 건너편 골목 전봇대 세 줄 + 등 7개
    const LINES = [{ z: stand.z - 7, y: 1.0, xs: [-2.2, 1.6] }, { z: stand.z - 12.5, y: 2.2, xs: [-4.0, -0.4, 3.0] }, { z: stand.z - 19, y: 3.6, xs: [-2.6, 2.4] }];
    const lans = [];
    for (const L of LINES) {
      for (const sx of [-6.5, 6.5]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 30, 10), woodM); pole.position.set(stand.x + sx, L.y + 1.2 - 15, L.z); root.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), woodM); arm.position.set(stand.x + sx, L.y + 1.0, L.z); root.add(arm); }
      const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(V3(stand.x - 6.5 + 13 * t, L.y + 1.0 - Math.sin(t * Math.PI) * 0.35, L.z)); }
      root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM));
      for (const x of L.xs) { const t = (x + 6.5) / 13; const wy = L.y + 1.0 - Math.sin(t * Math.PI) * 0.35; const ln = lantern(); ln.g.position.set(stand.x + x, wy - 0.55, L.z); root.add(ln.g);
        const cord = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(stand.x + x, wy, L.z), V3(stand.x + x, wy - 0.25, L.z)]), wireM); root.add(cord); lans.push(ln); }
    }
    const ballM = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const dots = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 - i * 0.05 })); root.add(m); dots.push(m); }
    const st = {};
    const hand = () => R.root.position.clone().add(V3(0.25, 1.45, -0.1));
    const reset = () => {
      lans.forEach(l => { l.lit = false; l.paper.emissiveIntensity = 0; l.glow.material.opacity = 0; });
      (st.balls || []).forEach(b => root.remove(b.m));
      Object.assign(st, { t: 0, left: SHOTS, lit: 0, balls: [], yaw: 0, pow: 0.5, wind: rnd(-1.4, 1.4), aiming: false, drag: null });
      R.root.position.copy(stand); R.root.rotation.y = Math.PI; R.play('idle');
    };
    const vel = () => { const v = 8.5 + st.pow * 9, pitch = 0.62, c = Math.cos(pitch) * v; return V3(-Math.sin(st.yaw) * c, Math.sin(pitch) * v, -Math.cos(st.yaw) * c); };
    const fire = () => { if (st.left <= 0 || st.balls.some(b => b.live)) return; st.left--; const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), ballM); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff3c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(0.9, 0.9, 1); m.add(gl);
      const p = hand(); m.position.copy(p); root.add(m); st.balls.push({ m, p, v: vel(), live: true, t: 0 }); R.play('point', 0.08); sfx('whoosh'); };
    S.onDown = p => { st.drag = { x0: p.x, y0: p.y, yaw0: st.yaw, pow0: st.pow }; };
    S.onMove = t => { if (!st.drag) return; st.yaw = clamp(st.drag.yaw0 - (t.x - st.drag.x0) * 0.004, -0.55, 0.55); st.pow = clamp(st.drag.pow0 + (t.y - st.drag.y0) * 0.004, 0, 1); };
    S.onUp = t => { const moved = Math.hypot(t.x - t.x0, t.y - t.y0) > 8; st.drag = null; if (moved || (performance.now() - t.t0) < 300) fire(); };
    const update = dt => {
      st.t += dt;
      if (S.down('arrowleft', 'a')) st.yaw = clamp(st.yaw + dt * 0.5, -0.55, 0.55); if (S.down('arrowright', 'd')) st.yaw = clamp(st.yaw - dt * 0.5, -0.55, 0.55);
      if (S.down('arrowup', 'w')) st.pow = clamp(st.pow + dt * 0.45, 0, 1); if (S.down('arrowdown', 's')) st.pow = clamp(st.pow - dt * 0.45, 0, 1);
      if (S.any(' ', 'enter')) fire();
      // 예상 궤적 (처음 일부만, 바람 미포함)
      const v0 = vel(), p0 = hand(); dots.forEach((m, i) => { const tt = (i + 1) * 0.045; m.position.set(p0.x + v0.x * tt, p0.y + v0.y * tt - 0.5 * G * tt * tt, p0.z + v0.z * tt); m.visible = !st.balls.some(b => b.live); });
      R.turnGoal = Math.atan2(v0.x, v0.z);
      for (const b of st.balls) {
        if (!b.live) continue; b.t += dt; b.v.y -= G * dt; b.v.x += st.wind * dt; b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p);
        for (const l of lans) if (!l.lit && b.p.distanceTo(l.g.position) < 0.48) { l.lit = true; st.lit++; b.live = false; root.remove(b.m); sfx('good'); P.add(l.g.position.clone().add(V3(0, 0.6, 0)), '불빛 하나!', '#ffd54f'); break; }
        if (b.live && (b.p.y < -6 || b.t > 4)) { b.live = false; root.remove(b.m); sfx('down'); st.wind = rnd(-1.4, 1.4); }
        if (!b.live) { st.wind = rnd(-1.4, 1.4); if (R.state === 'point') R.play('idle', 0.3); }
      }
      lans.forEach(l => { if (l.lit) { l.paper.emissiveIntensity = Math.min(1.6, l.paper.emissiveIntensity + dt * 3); l.glow.material.opacity = Math.min(0.85, l.glow.material.opacity + dt * 2); } l.g.rotation.z = Math.sin(st.t * 1.3 + l.g.position.x) * 0.06; });
      S.cam(R.root.position.clone().add(V3(0.9, 1.9, 2.6)), V3(stand.x, 1.8, stand.z - 14), 1);
      const busy = st.balls.some(b => b.live);
      if (st.lit >= lans.length || (st.left <= 0 && !busy)) S.end('done');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '불빛 하나 켜 두기', `켠 등 ${st.lit || 0}/${lans.length} · 빛 구슬 ${st.left ?? SHOTS}`);
      // 바람 표시
      const wx = W - 120, wy = 92; g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(wx - 70, wy - 24, 160, 44); g.fillStyle = '#b3e5fc'; g.font = '800 13px "Noto Sans KR",sans-serif'; g.fillText('바람', wx - 60, wy + 4);
      const w = st.wind || 0; g.strokeStyle = '#b3e5fc'; g.lineWidth = 4; g.beginPath(); g.moveTo(wx + 10, wy); g.lineTo(wx + 10 + w * 40, wy); g.stroke(); g.beginPath(); g.moveTo(wx + 10 + w * 40, wy); g.lineTo(wx + 10 + w * 40 - Math.sign(w) * 9, wy - 7); g.lineTo(wx + 10 + w * 40 - Math.sign(w) * 9, wy + 7); g.fill();
      // 힘 막대
      const bx = 22, by = H - 150; g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(bx, by, 18, 120); g.fillStyle = '#ffd54f'; g.fillRect(bx, by + 120 * (1 - (st.pow ?? 0.5)), 18, 120 * (st.pow ?? 0.5)); g.fillStyle = '#fff'; g.font = '700 12px "Noto Sans KR",sans-serif'; g.fillText('힘', bx + 2, by - 8);
      P.draw(g, S, dt);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(S.mobile ? '끌어서 방향(좌우)·힘(아래로 당기기) 맞추고 손을 떼면 던져요' : '←→ 방향 · ↑↓ 힘 · Space 던지기 (끌어서 놓아도 돼요)', W / 2, H - 16); g.textAlign = 'left';
    };
    reset(); S.cam(R.root.position.clone().add(V3(0.9, 1.9, 2.6)), V3(stand.x, 1.8, stand.z - 14), 1);
    await S.panel(introHtml({ tag: '4장 · 액션', title: '불빛 하나 켜 두기', mobile: S.mobile,
      story: '정전된 동네. 건너편 골목 전깃줄에 걸린 등들이 모두 꺼져 있어요. 엘라의 시처럼 "불빛 하나 켜 둔다". 리암이 빛 구슬을 던져 등을 하나씩 켜요. 바람을 잘 보세요!',
      rules: ['빛 구슬 10개로 꺼진 등 7개를 맞혀 켜기', '하얀 점선은 처음 날아가는 길 — 바람은 들어 있지 않아요', '바람 화살표 반대쪽으로 조금 겨누기', '★★: 4개 이상 · ★★★: 6개 이상'],
      kb: '←→ 방향 · ↑↓ 힘 · Space 던지기', touch: '화면을 끌어 방향·힘 맞추기 → 손을 떼면 던지기' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { lans.forEach(l => l.lit = true); st.lit = lans.length; } };
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.lit >= 6 ? 3 : st.lit >= 4 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '골목에 불빛이 켜졌다' : '아직 너무 어두워요', lines: [`켠 등 <b>${st.lit}</b> / ${lans.length}`, '★★: 4개 이상 · ★★★: 6개 이상'] }));
      if (again === 1) { R.play('idle'); S.finish(); resolve({ stars, lit: st.lit, root }); return; }
    }
  });
}
