// 토니 2장 액션 미니게임 「폭염 출장 수리」 — 옛 주거구역 거리(3D)
// 스쿠터로 수리 부품을 가게마다 배달. 햇볕 아래에서는 더위 게이지가 오르고, 파라솔 그늘·생수로 식힘. 배달 로봇과 부딪히면 휘청.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 90, X0 = -33, X1 = 35, Z0 = -4.6, Z1 = 4.6;
const STOPS = [
  { name: '빵집 · 냉장고 부품', x: -18, z: 4.4 }, { name: '분식집 · 환풍기 모터', x: -4, z: -4.4 }, { name: '세탁소 · 다리미 전선', x: 7, z: -4.4 },
  { name: '약국 · 선풍기 날개', x: 18, z: 4.4 }, { name: '할머니 댁 · 라디오 건전지', x: 30, z: -4.4 },
  { name: '꽃집 · 분무기 펌프', x: -26, z: -4.4 }, { name: '문구점 · 복사기 롤러', x: -11, z: 4.4 }, { name: '철물점 · 전동 드릴', x: 2, z: 4.4 },
  { name: '미용실 · 드라이어 선', x: 12, z: -4.4 }, { name: '편의점 · 냉동고 팬', x: 24, z: 4.4 }, { name: '경로당 · 에어컨 리모컨', x: 34, z: 4.2 },
];
const SHADES = [[-24, 2.6], [-12, -2.8], [0, 2.8], [12, -2.6], [24, 2.6], [33, -1.5]];
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });

function makeScooter() {
  const g = new THREE.Group(), mint = M(0x7fd3c3, { metalness: 0.25, roughness: 0.4 }), dark = M(0x263238), chrome = M(0xcfd8dc, { metalness: 0.9, roughness: 0.2 }), tire = M(0x111111, { roughness: 0.9 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.42, 0.12, 1.0), dark, 0, 0.32, -0.05);                         // 발판
  add(new THREE.BoxGeometry(0.46, 0.42, 0.62), mint, 0, 0.55, -0.42);                        // 뒤 몸통
  add(new THREE.BoxGeometry(0.4, 0.12, 0.58), M(0x3e2723), 0, 0.82, -0.42);                  // 안장
  add(new THREE.BoxGeometry(0.4, 0.62, 0.18), mint, 0, 0.62, 0.45, -0.25);                   // 앞 덮개
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), chrome, 0, 0.95, 0.55, -0.3);         // 핸들 기둥
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), chrome, 0, 1.3, 0.62, 0, 0, Math.PI / 2); // 핸들
  add(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe082, emissiveIntensity: 0.8 }), 0, 1.12, 0.68);
  for (const z of [-0.55, 0.62]) { add(new THREE.TorusGeometry(0.2, 0.07, 8, 18), tire, 0, 0.22, z, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), chrome, 0, 0.22, z, 0, 0, Math.PI / 2); }
  const box = add(new THREE.BoxGeometry(0.5, 0.36, 0.42), M(0xd84315), 0, 0.98, -0.72);     // 뒤 짐칸(부품 상자)
  add(new THREE.BoxGeometry(0.52, 0.05, 0.44), M(0xbf360c), 0, 1.17, -0.72);
  g.userData = { box };
  return g;
}
function makeParasol() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1e0, side: THREE.DoubleSide, roughness: 0.8 }));
  top.position.y = 2.4; top.castShadow = true; g.add(top);
  for (let i = 0; i < 12; i += 2) { const s = new THREE.Mesh(new THREE.ConeGeometry(1.71, 0.6, 12, 1, true, i / 12 * Math.PI * 2, Math.PI / 6), new THREE.MeshStandardMaterial({ color: 0xe53935, side: THREE.DoubleSide, roughness: 0.8 })); s.position.y = 2.401; g.add(s); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8), M(0xeeeeee, { metalness: 0.6 })); pole.position.y = 1.25; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.12, 14), M(0x424242)); base.position.y = 0.06; g.add(base);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: 0x0d47a1, transparent: true, opacity: 0.18, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
  return g;
}
function makeBottle() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0x81d4fa, transparent: true, opacity: 0.75, roughness: 0.1 })); b.position.y = 0.5; g.add(b);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), M(0x1565c0)); cap.position.y = 0.73; g.add(cap);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.12, 12), M(0x0288d1)); lab.position.y = 0.48; g.add(lab);
  return g;
}
function makeCourier() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.9), M(0xfafafa, { metalness: 0.2 })); body.position.y = 0.45; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.92), M(0xff7043)); lid.position.y = 0.76; g.add(lid);
  for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), M(0x212121)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.12, z); g.add(w); }
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ color: 0xff7043, side: THREE.DoubleSide })); flag.position.set(0.25, 1.3, -0.35); g.add(flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 6), M(0x9e9e9e)); pole.position.set(0.25, 1.02, -0.38); g.add(pole);
  return g;
}
function stopMark(st) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 32), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 8), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.5 })); beam.position.y = 1.5; g.add(beam);
  g.position.set(st.x, 0, st.z); g.userData = { ring }; return g;
}

export function playScooter(d, { rider = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'scooter'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const sc = makeScooter(); root.add(sc);
    const R = d.cast[rider];
    SHADES.forEach(([x, z]) => { const p = makeParasol(); p.position.set(x, 0, z); root.add(p); });
    const couriers = [{ x: -8, a: -4.2, b: 4.2, sp: 0.26 }, { x: 8.5, a: 4.2, b: -4.2, sp: 0.3 }, { x: 22, a: 4.2, b: -4.2, sp: 0.22 }].map(c => { const m = makeCourier(); root.add(m); return { ...c, m, t: Math.random() }; });
    const st = {};
    const reset = () => {
      (st.marks || []).forEach(m => root.remove(m)); (st.bottles || []).forEach(b => root.remove(b.m));
      const order = STOPS.slice().sort(() => Math.random() - 0.5).slice(0, 8);
      Object.assign(st, { t: 0, heat: 20, done: 0, faints: 0, stun: 0, pos: V3(-28, 0, 1.0), heading: Math.PI / 2, order, idx: 0, marks: [], bottles: [], msg: '' });
      st.marks = order.map(o => { const m = stopMark(o); m.visible = false; root.add(m); return m; }); st.marks[0].visible = true;
      for (const x of [-22, -14, -6, 5, 15, 28]) { const m = makeBottle(); const z = rnd(-3.5, 3.5); m.position.set(x + rnd(-2, 2), 0, z); root.add(m); st.bottles.push({ m, got: false }); }
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const inShade = p => SHADES.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.8);
    const update = dt => {
      st.t += dt; st.stun = Math.max(0, st.stun - dt);
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.pos;
      let moving = false;
      if (mag > 0.12 && st.stun <= 0) {
        const goal = Math.atan2(k.x, -k.y); let dA = goal - st.heading; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
        st.heading += clamp(dA, -4.2 * dt, 4.2 * dt);
        const v = 8.5 * mag * Math.max(0.2, Math.cos(dA));
        p.x += Math.sin(st.heading) * v * dt; p.z += Math.cos(st.heading) * v * dt; moving = true;
      }
      E.collide(p, 0.45); p.x = clamp(p.x, X0, X1); p.z = clamp(p.z, Z0, Z1);
      sc.position.copy(p); sc.rotation.y = st.heading; sc.rotation.z = st.stun > 0 ? Math.sin(st.t * 30) * 0.15 : 0;
      if (R) { R.root.position.copy(p).add(V3(Math.sin(st.heading) * -0.3, 0.42, Math.cos(st.heading) * -0.3)); R.root.rotation.y = st.heading; }
      // 더위: 햇볕이면 오르고 그늘이면 내려감
      const shade = inShade(p);
      st.heat = clamp(st.heat + (shade ? -24 : (moving ? 6.8 : 10.4)) * dt, 0, 100);
      if (st.heat >= 100 && st.stun <= 0) { st.faints++; st.stun = 1.8; st.heat = 55; sfx('bad'); S.shake = 8; P.add(p.clone().add(V3(0, 2, 0)), '어지러워… 그늘로!', '#ff8a80'); }
      for (const b of st.bottles) if (!b.got && Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z) < 0.9) { b.got = true; b.m.visible = false; st.heat = Math.max(0, st.heat - 35); sfx('good'); P.add(p.clone().add(V3(0, 2, 0)), '시원한 물! -35', '#b3e5fc'); }
      // 배달 로봇
      for (const c of couriers) {
        c.t += dt * c.sp; const u = (Math.sin(c.t * Math.PI * 2) + 1) / 2; const z = c.a + (c.b - c.a) * u; const pz = c.m.position.z; c.m.position.set(c.x, 0, z); c.m.rotation.y = z > pz ? 0 : Math.PI;
        const dx = p.x - c.x, dz = p.z - z, dd = Math.hypot(dx, dz);
        if (dd < 1.0) { p.x += dx / (dd || 1) * (1.0 - dd); p.z += dz / (dd || 1) * (1.0 - dd); if (st.stun <= 0) { st.stun = 0.7; sfx('bad'); P.add(p.clone().add(V3(0, 2, 0)), '앗, 배달 로봇!', '#ffcc80'); } }
      }
      // 배달
      const tgt = st.order[st.idx];
      if (tgt) {
        st.marks[st.idx].userData.ring.scale.setScalar(1 + Math.sin(st.t * 5) * 0.08);
        if (Math.hypot(tgt.x - p.x, tgt.z - p.z) < 1.3) {
          st.marks[st.idx].visible = false; st.done++; st.idx++; sfx('good'); P.add(p.clone().add(V3(0, 2.2, 0)), `수리 완료 · ${tgt.name.split(' · ')[0]}`, '#b9f6ca');
          if (st.marks[st.idx]) st.marks[st.idx].visible = true; else S.end('all');
        }
      }
      S.cam(V3(p.x, 15.5, 6.2), V3(p.x, 0, -0.6), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '폭염 출장 수리', `수리 ${st.done || 0}/8 · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      // 더위 게이지
      const gw = Math.min(260, W * 0.4), gx = 14, gy = 62;
      g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(gx - 4, gy - 4, gw + 8, 30); g.fillStyle = '#263238'; g.fillRect(gx, gy, gw, 22);
      const hcol = st.heat > 75 ? '#ff5252' : st.heat > 45 ? '#ffb74d' : '#4fc3f7'; g.fillStyle = hcol; g.fillRect(gx, gy, gw * (st.heat || 0) / 100, 22);
      g.fillStyle = '#fff'; g.font = '800 14px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.fillText(`더위 ${Math.round(st.heat || 0)}% ${st.pos && inShade(st.pos) ? '· 그늘에서 식는 중' : ''}`, gx + 6, gy + 16);
      // 다음 배달지 화살표 + 이름
      const tgt = st.order?.[st.idx];
      if (tgt) {
        const a = S.screen(sc.position.clone().add(V3(0, 2.2, 0))), b = S.screen(V3(tgt.x, 0.5, tgt.z));
        if (a.z < 1) { const ang = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = '#69f0ae'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, 0); g.lineTo(10, -13); g.lineTo(10, -5); g.lineTo(-14, -5); g.lineTo(-14, 5); g.lineTo(10, 5); g.lineTo(10, 13); g.closePath(); g.stroke(); g.fill(); g.restore(); }
        const lbl = `다음: ${tgt.name}`; g.font = '900 17px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(lbl, W / 2, H - 22); g.fillStyle = '#b9f6ca'; g.fillText(lbl, W / 2, H - 22);
        if (b.z < 1 && b.x > 0 && b.x < W) { g.font = '800 13px "Noto Sans KR",sans-serif'; g.strokeText(tgt.name, b.x, b.y - 40); g.fillStyle = '#fff'; g.fillText(tgt.name, b.x, b.y - 40); }
      }
      g.textAlign = 'left';
      P.draw(g, S, dt); S.drawStick(g);
    };
    reset(); sc.position.copy(st.pos); sc.rotation.y = st.heading; S.cam(V3(st.pos.x, 15.5, 6.2), V3(st.pos.x, 0, -0.6), 1);
    if (R) R.play('sit');
    await S.panel(introHtml({ tag: '2장 · 액션', title: '폭염 출장 수리', mobile: S.mobile,
      story: '일자리 센터에서 돌아오는 길, 동네 가게 여덟 곳이 하나같이 "고장"이래요. 낡은 스쿠터에 부품을 싣고 출장 수리! 그런데 오늘 기온은 38도예요.',
      rules: ['초록 고리 = 다음 수리할 가게 (화살표를 따라가요)', '햇볕 아래에서는 <b>더위 게이지</b>가 올라요. <b>파라솔 그늘</b>에 서 있거나 <b>생수</b>를 주우면 식어요', '더위가 100%면 어지러워 잠깐 멈춰요 · 배달 로봇도 조심', '90초 · ★★: 6곳 이상 · ★★★: 8곳 모두 + 어지러움 1번 이하'],
      kb: '방향키·WASD로 가고 싶은 쪽', touch: '화면을 끌어서 가고 싶은 쪽으로' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.done = 8; st.faints = 0; st.t = DUR; } };
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.done >= 8 && st.faints <= 1 ? 3 : st.done >= 6 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '출장 수리 끝!' : '한 번 더 달려 볼까요?', lines: [`수리한 가게 <b>${st.done}</b>곳 · 어지러움 <b>${st.faints}</b>번`, '★★: 6곳 이상 · ★★★: 8곳 + 어지러움 1번 이하'] }));
      if (again === 1) { root.parent?.remove(root); if (R) R.play('idle'); S.finish(); resolve({ stars, done: st.done, faints: st.faints }); return; }
    }
  });
}
