// 리암 6장 액션 미니게임 「흙탕물 건너기」 — 물에 잠긴 옛 주거구역(3D)에서 떠내려오는 잔해를 피해 길을 건너며 비상 신호등 3개를 켜기
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { prop, loadProps } from './props.js';
import { sfx } from './ui.js';

const LIMIT = 75, XC = -23.5, HW = 4.2, ZN = -6.0, ZS = 6.0;
const LANES = [[-4.3, 1, 1.7], [-2.7, -1, 2.4], [-1.1, 1, 2.0], [0.5, -1, 2.9], [2.1, 1, 2.2], [3.7, -1, 1.6]];
let _gt; function glowTex() { if (_gt) return _gt; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,120,60,.6)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return _gt = new THREE.CanvasTexture(c); }
function flare() {
  const g = new THREE.Group();
  const legM = new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), legM); const a = i / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.16, 0.42, Math.sin(a) * 0.16); l.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(l); }
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x5d4037, emissive: 0xff3d00, emissiveIntensity: 0, roughness: 0.4 })); head.position.y = 0.92; g.add(head);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: 0x8d6e63, emissive: 0xff6d00, emissiveIntensity: 0 })); lens.position.y = 1.06; g.add(lens);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(2.6, 2.6, 1); glow.position.y = 1.06; g.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 28), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.46; g.add(ring);
  return { g, head, lens, glow, ring, lit: false };
}
// 위에서 내려다본 실제 모양(실루엣)을 5 cm 칸으로 기록 — 비스듬히 놓여도, 오목해도 보이는 테두리 그대로 판정
const CELL = 0.05, MASKS = {};
function silhouette(kind, g) {
  if (MASKS[kind]) return MASKS[kind];
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
  const x0 = b.min.x - g.position.x, z0 = b.min.z - g.position.z, nx = Math.ceil((b.max.x - b.min.x) / CELL) + 1, nz = Math.ceil((b.max.z - b.min.z) / CELL) + 1;
  const cells = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { o.set(g.position.x + x0 + (i + 0.5) * CELL, b.max.y + 2, g.position.z + z0 + (j + 0.5) * CELL); rc.set(o, down); if (rc.intersectObject(g, true).some(h => h.object.isMesh)) cells[i * nz + j] = 1; }
  return MASKS[kind] = { x0, z0, nx, nz, cells };
}
function solidAt(m, lx, lz) { const i = Math.floor((lx - m.x0) / CELL), j = Math.floor((lz - m.z0) / CELL); return i >= 0 && j >= 0 && i < m.nx && j < m.nz && m.cells[i * m.nz + j] === 1; }
// 리암 발 둘레(반지름 r)의 9점 중 하나라도 잔해 실루엣 안이면 부딪힘
const RING = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)])];
function touches(o, px, pz, r = 0.2) {
  const c = Math.cos(o.ry), sn = Math.sin(o.ry);
  for (const [ux, uz] of RING) { const dx = px + ux * r - o.g.position.x, dz = pz + uz * r - o.g.position.z; const lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (solidAt(o.mask, lx, lz)) return true; }
  return false;
}
export function playFloodCross(d) {
  return new Promise(async resolve => {
    await loadProps();
    const S = arena(d, 'floodcross'); const P = pops();
    const E = d.E, R = d.cast.riam, scene = E.scene;
    const root = new THREE.Group(); E.map.group.add(root);
    const beacons = [[XC - 2.2, ZS + 0.3], [XC + 1.6, ZN - 0.2], [XC + 3.0, ZS + 0.3]].map(([x, z]) => { const f = flare(); f.g.position.set(x, 0, z); root.add(f.g); return f; });
    // 길 전체가 한눈에 보이는 고정 카메라 + 리암 발밑 표시 + 다음 신호등을 가리키는 바닥 화살표
    const CAMP = V3(XC, 14, -8), CAML = V3(XC, 0, 0);
    const me = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 28), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, depthTest: false, transparent: true, opacity: 0.9, depthWrite: false })); me.rotation.x = -Math.PI / 2; root.add(me);
    const arrowShape = new THREE.Shape(); arrowShape.moveTo(-0.22, 0.9); arrowShape.lineTo(0.22, 0.9); arrowShape.lineTo(0.22, 2.2); arrowShape.lineTo(0.6, 2.2); arrowShape.lineTo(0, 3.1); arrowShape.lineTo(-0.6, 2.2); arrowShape.lineTo(-0.22, 2.2);
    const arrowM = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); arrowM.rotation.x = Math.PI / 2;
    const arrow = new THREE.Group(); arrow.add(arrowM); root.add(arrow);
    const st = {};
    const reset = () => {
      (st.deb || []).forEach(o => root.remove(o.g));
      beacons.forEach(b => { b.lit = false; b.head.material.emissiveIntensity = 0; b.lens.material.emissiveIntensity = 0; b.glow.material.opacity = 0; });
      Object.assign(st, { t: 0, hearts: 3, inv: 0, deb: [], next: LANES.map(() => rnd(0, 1.5)), lit: 0, safeZ: ZN });
      R.root.position.set(XC - 1, 0, ZN); R.root.visible = true; R.play('idle');
      // 처음부터 물 위에 잔해가 떠 있게
      LANES.forEach((L, i) => { spawn(i, XC - HW + rnd(0, HW)); if (Math.random() < 0.6) spawn(i, XC + rnd(0, HW)); });
    };
    const spawn = (i, x0) => {
      const [z, dir, sp] = LANES[i]; const k = pick(['log', 'barrel', 'Box_B', 'log', 'Box_A']);
      // 모양은 돌리지 않은 채로 만들고, 보이는 모양의 한가운데를 그룹 기준점에 맞춘 뒤 그룹째 돌림 (판정도 같은 각도로 계산)
      const g = new THREE.Group(); const o = prop(g, k, 0, 0, { hgt: k === 'log' ? 0.5 : 0.75 }); if (!o) return;
      const x = x0 ?? (dir > 0 ? XC - HW - 3 : XC + HW + 3); g.position.set(x, 0.22, z); root.add(g); g.updateMatrixWorld(true);
      const ctr = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
      o.position.x -= ctr.x - g.position.x; o.position.z -= ctr.z - g.position.z; g.updateMatrixWorld(true);
      const mask = silhouette(k, g);
      const ry = k === 'log' ? Math.PI / 2 + rnd(-0.5, 0.5) : rnd(0, Math.PI * 2); g.rotation.y = ry;
      if (window.__FC_DEBUG) { const pts = []; for (let a = 0; a < mask.nx; a++) for (let b = 0; b < mask.nz; b++) if (mask.cells[a * mask.nz + b]) pts.push(new THREE.Vector3(mask.x0 + (a + 0.5) * CELL, 0.4, mask.z0 + (b + 0.5) * CELL)); const pm = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xff00ff, size: 3, sizeAttenuation: false, depthTest: false })); pm.renderOrder = 9; g.add(pm); }
      st.deb.push({ g, z, dir, sp: sp * rnd(0.85, 1.15), mask, ry, ph: Math.random() * 6 });
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const tgt = () => beacons.find(b => !b.lit);
    window.__FC_ST = st; window.__FC_TOUCH = touches; window.__FC_T = THREE; // 점검용
    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt);
      const k = S.stick(), p = R.root.position;
      const inWater = p.z > ZN + 0.6 && p.z < ZS - 0.6; const sp = inWater ? 3.0 : 4.2;
      if (Math.hypot(k.x, k.y) > 0.1) { p.x = clamp(p.x - k.x * sp * dt, XC - HW, XC + HW); p.z = clamp(p.z + k.y * sp * dt, ZN - 0.6, ZS + 0.6); R.turnGoal = Math.atan2(-k.x, k.y); R.play('run', 0.15, 1, inWater ? 0.8 : 1.1); } else if (R.state === 'run') R.play('idle', 0.2);
      if (!inWater) st.safeZ = p.z < 0 ? ZN : ZS;
      // 잔해
      LANES.forEach((L, i) => { st.next[i] -= dt; if (st.next[i] <= 0) { spawn(i); st.next[i] = rnd(2.75, 4.5) / (1 + st.t * 0.01); } });
      for (const o of st.deb) {
        o.g.position.x += o.dir * o.sp * dt; o.g.position.y = 0.22 + Math.sin(st.t * 2 + o.ph) * 0.05; o.g.rotation.y = o.ry + Math.sin(st.t * 1.3 + o.ph) * 0.0;
        if (st.inv <= 0 && touches(o, p.x, p.z)) {
          st.hearts--; st.inv = 1.6; sfx('bad'); S.shake = 8; P.add(p.clone().add(V3(0, 2, 0)), '휩쓸렸다!', '#ff8a80');
          p.z = st.safeZ; p.x = clamp(p.x, XC - HW, XC + HW);
        }
      }
      for (let i = st.deb.length - 1; i >= 0; i--) { const o = st.deb[i]; if (Math.abs(o.g.position.x - XC) > HW + 4) { root.remove(o.g); st.deb.splice(i, 1); } }
      // 신호등
      const b = tgt(); beacons.forEach(x => { x.ring.visible = x === b; x.ring.rotation.z += dt; });
      if (b && Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z) < 0.95) { b.lit = true; st.lit++; sfx('good'); P.add(b.g.position.clone().add(V3(0, 1.8, 0)), `신호등 ${st.lit}/3`, '#ffab40'); }
      beacons.forEach(x => { if (x.lit) { const on = Math.sin(st.t * 9) > -0.2; x.head.material.emissiveIntensity = 1.2; x.lens.material.emissiveIntensity = on ? 3 : 0.6; x.glow.material.opacity = on ? 0.9 : 0.35; } });
      R.root.visible = st.inv <= 0 || Math.floor(st.inv * 10) % 2 === 0;
      me.position.set(p.x, 0.6, p.z); me.renderOrder = 5; arrow.renderOrder = 5; arrowM.renderOrder = 5;
      if (b) { const dx = b.g.position.x - p.x, dz = b.g.position.z - p.z; arrow.visible = Math.hypot(dx, dz) > 1.6; arrow.position.set(p.x, 0.6, p.z); arrow.rotation.y = Math.atan2(dx, dz); } else arrow.visible = false;
      S.cam(CAMP, CAML, 1);
      if (st.lit >= beacons.length) S.end('win'); else if (st.hearts <= 0) S.end('over'); else if (st.t >= LIMIT) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '흙탕물 건너기', `신호등 ${st.lit || 0}/3 · 남은 ${Math.max(0, Math.ceil(LIMIT - (st.t || 0)))}초`);
      g.font = '22px sans-serif'; for (let i = 0; i < 3; i++) { g.fillStyle = i < st.hearts ? '#ff5252' : 'rgba(255,255,255,.25)'; g.fillText('♥', 22 + i * 26, 80); }
      const b = tgt(); if (b) { const q = S.screen(b.g.position.clone().add(V3(0, 1.5, 0))); if (q.z < 1) { g.fillStyle = '#69f0ae'; g.font = '900 16px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; const ly = Math.max(q.y - 8, 74); g.strokeText(`▼ ${st.lit + 1}번 신호등`, q.x, ly); g.fillText(`▼ ${st.lit + 1}번 신호등`, q.x, ly); g.textAlign = 'left'; }
        g.fillStyle = 'rgba(8,14,22,.62)'; g.fillRect(16, 92, 250, 26); g.fillStyle = '#69f0ae'; g.font = '800 13px "Noto Sans KR",sans-serif'; g.fillText(`다음: ${b.g.position.z > 0 ? '건너편(화면 위쪽)' : '처음 인도(화면 아래쪽)'} 초록 화살표 쪽`, 24, 110); }
      P.draw(g, S, dt); S.drawStick(g);
    };
    reset(); S.cam(CAMP, CAML, 1);
    await S.panel(introHtml({ tag: '6장 · 액션', title: '흙탕물 건너기', mobile: S.mobile,
      story: '이송차가 물에 잠겼어요. 뒤따라오는 차들이 사고 지점을 모르고 들어오면 위험해요! 리암이 떠내려오는 통나무와 상자를 피해 길을 건너며, 양쪽 인도의 비상 신호등 3개를 켜요.',
      rules: ['초록 고리의 신호등에 다가가면 불이 켜져요 (건너편 → 이쪽 → 건너편)', '물살에 떠내려오는 잔해에 부딪히면 하트가 줄고 인도로 밀려나요', '75초 안에 · ★★★: 하트 2개 이상 남기기'],
      kb: '방향키·WASD 이동 (↑ = 건너편 쪽)', touch: '화면을 끌어서 이동' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { beacons.forEach(b => b.lit = true); st.lit = 3; } };
      await S.countdown(draw);
      const res = await S.loop(update, draw);
      R.root.visible = true; R.play('idle', 0.2);
      const stars = res !== 'win' ? 1 : st.hearts >= 2 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'win' ? '신호등이 모두 켜졌다!' : res === 'over' ? '물살에 너무 많이 휩쓸렸어요' : '시간이 다 됐어요', lines: [`켠 신호등 <b>${st.lit}</b>/3 · 남은 하트 <b>${Math.max(0, st.hearts)}</b>`, '★★★: 하트 2개 이상 남기고 3개 모두 켜기'] }));
      if (again === 1) { st.deb.forEach(o => root.remove(o.g)); S.finish(); resolve({ stars, hearts: st.hearts, root }); return; }
    }
  });
}
