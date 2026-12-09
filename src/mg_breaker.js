// 토니 5장 액션 「꺼지지 마」 — 저녁, 비 오기 시작하는 옛 주거구역 거리(3D)
// 헬리오스가 「전력 축소」를 시작했다. 골목 배전함이 하나씩 내려간다(빨간 불·불꽃).
// 달려가서 고리 안에 잠깐 서 있으면 차단기를 다시 올린다. 동네 불빛을 지켜라.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 70, X0 = -34, X1 = 30, Z0 = -4.8, Z1 = 4.8, FIX = 0.7;
const BOXES = [
  { x: -27, z: -4.4, who: '할머니 댁 (산소 발생기)' }, { x: -17, z: 4.4, who: '하람 빵집 (냉장고)' }, { x: -7, z: -4.4, who: '약국 (약 냉장고)' },
  { x: 3, z: 4.4, who: '어린이집' }, { x: 13, z: -4.4, who: '토니 수리점 이웃집' }, { x: 23, z: 4.4, who: '헌책방' },
];
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
function boxMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.45), M(0x607d8b, { metalness: 0.5 })); body.position.y = 0.6; g.add(body);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.02), M(0x78909c, { metalness: 0.5 })); door.position.set(0, 0.62, 0.235); g.add(door);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd600 })); sign.position.set(0, 0.95, 0.247); g.add(sign);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshBasicMaterial({ color: 0x69f0ae })); lamp.position.set(0, 1.3, 0); g.add(lamp);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 36), new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, 0.9); g.add(ring);
  const prog = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 36, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); prog.rotation.x = -Math.PI / 2; prog.position.set(0, 0.06, 0.9); g.add(prog);
  const home = new THREE.PointLight(0xffc46b, 9, 9, 1.4); home.position.set(0, 3.2, 0); g.add(home);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xffb74d, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
  g.userData = { lamp, ring, prog, home, glow };
  return g;
}

export function playBreaker(d, { runner = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'breaker'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const T = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const boxes = BOXES.map(b => { const m = boxMesh(); m.position.set(b.x, 0, b.z); m.rotation.y = b.z < 0 ? 0 : Math.PI; root.add(m); return { ...b, m, on: true, fix: 0, offT: 0 }; });
    const st = {};
    const reset = () => { boxes.forEach(b => { b.on = true; b.fix = 0; b.offT = 0; b.safe = 0; }); Object.assign(st, { t: 0, next: 3.0, pos: V3(-2, 0, 0), heading: Math.PI / 2, lightSum: 0, fixed: 0, rain: Array.from({ length: 140 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 0.6]) }); };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; T?.play?.(a); } };
    const light = () => boxes.filter(b => b.on).length / boxes.length;
    const update = dt => {
      st.t += dt;
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.pos;
      let fixing = null;
      for (const b of boxes) if (!b.on && Math.hypot(b.x - p.x, b.z + (b.z < 0 ? 0.9 : -0.9) - p.z) < 1.15) fixing = b;
      if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); const v = 6.6 * Math.min(1, mag); p.x += (k.x / mag) * v * dt; p.z += (-k.y / mag) * v * dt; setAnim('run'); }
      else setAnim(fixing ? 'pickup' : 'idle');
      E.collide(p, 0.35); p.x = clamp(p.x, X0, X1); p.z = clamp(p.z, Z0, Z1);
      if (T) { T.root.position.copy(p); T.root.rotation.y = fixing && mag <= 0.12 ? Math.atan2(fixing.x - p.x, fixing.z - p.z) : st.heading; }
      // 차단: 갈수록 자주, 가끔 두 곳 동시에
      st.next -= dt;
      if (st.next <= 0) {
        const ons = boxes.filter(b => b.on && !(b.safe > 0));
        const n = st.t > 40 && Math.random() < 0.2 ? 2 : 1;
        for (let i = 0; i < n && ons.length; i++) { const b = ons.splice(Math.floor(Math.random() * ons.length), 1)[0]; b.on = false; b.fix = 0; b.offT = 0; sfx('bad'); P.add(V3(b.x, 2.2, b.z), `${b.who} 정전!`, '#ff8a80'); }
        st.next = Math.max(3.0, 5.6 - st.t * 0.03) * rnd(0.85, 1.15);
      }
      for (const b of boxes) {
        const u = b.m.userData; b.safe = Math.max(0, (b.safe || 0) - dt);
        if (!b.on) {
          b.offT += dt;
          if (b === fixing) { b.fix += dt; if (b.fix >= FIX) { b.on = true; b.fix = 0; b.safe = 12; st.fixed++; sfx('good'); P.add(V3(b.x, 2.2, b.z), '불이 들어왔다!', '#b9f6ca'); } }
          else b.fix = Math.max(0, b.fix - dt * 0.5);
          u.ring.visible = true; u.ring.scale.setScalar(1 + Math.sin(st.t * 8) * 0.06);
          u.prog.geometry.dispose(); u.prog.geometry = new THREE.RingGeometry(0.55, 0.85, 36, 1, 0, Math.max(0.001, b.fix / FIX * Math.PI * 2));
          u.lamp.material.color.setHex(Math.sin(st.t * 12) > 0 ? 0xff1744 : 0x5d0000); u.home.intensity = 0; u.glow.visible = false;
        } else { u.ring.visible = false; u.prog.geometry.dispose(); u.prog.geometry = new THREE.RingGeometry(0.55, 0.85, 36, 1, 0, 0.001); u.lamp.material.color.setHex(0x69f0ae); u.home.intensity = 9; u.glow.visible = true; }
      }
      st.lightSum += light() * dt;
      S.cam(V3(p.x, 13.5, p.z * 0.3 + 7.6), V3(p.x, 0, p.z * 0.3 - 0.4), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      // 비
      g.strokeStyle = 'rgba(180,210,255,.35)'; g.lineWidth = 1.4;
      for (const r of st.rain || []) { r[1] = (r[1] + dt * r[2] * 1.6) % 1; const x = r[0] * W, y = r[1] * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke(); }
      const L = boxes.length ? light() : 1, avg = st.t > 0 ? st.lightSum / st.t : 1;
      S.hud(g, '꺼지지 마', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 다시 올린 차단기 ${st.fixed || 0}`);
      const gw = Math.min(260, W * 0.4), gx = 14, gy = 62;
      g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(gx - 4, gy - 4, gw + 8, 30); g.fillStyle = '#263238'; g.fillRect(gx, gy, gw, 22);
      g.fillStyle = L > 0.66 ? '#ffd54f' : L > 0.34 ? '#ffb74d' : '#ff5252'; g.fillRect(gx, gy, gw * L, 22);
      g.fillStyle = '#fff'; g.font = '800 14px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`동네 불빛 ${Math.round(L * 100)}% · 평균 ${Math.round(avg * 100)}%`, gx + 6, gy + 11);
      // 꺼진 곳 화살표
      if (st.pos) {
        const a = S.screen(st.pos.clone().add(V3(0, 2.2, 0)));
        boxes.filter(b => !b.on).forEach(b => { const q = S.screen(V3(b.x, 0.5, b.z)); const off = q.x < 0 || q.x > W || q.y < 0 || q.y > H; if (!off || a.z >= 1) return; const ang = Math.atan2(q.y - a.y, q.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = '#ff5252'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); });
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.lightSum = DUR; st.t = DUR; } };
    await S.panel(introHtml({ tag: '5장 · 액션', title: '꺼지지 마', mobile: S.mobile,
      story: '「전력 축소」가 오늘 저녁부터라더니, 골목 배전함이 하나씩 내려간다. 산소 발생기를 쓰는 할머니, 약 냉장고가 있는 약국…. 비까지 오기 시작했다.',
      rules: ['<b style="color:#ff5252">빨간 고리</b>가 깜빡이는 배전함으로 달려가요', '고리 안에 잠깐 서 있으면 차단기를 다시 올려요', '70초 · 평균 동네 불빛 ★★: 60% 이상 · ★★★: 75% 이상'],
      kb: '방향키·WASD로 달리기', touch: '화면을 누른 채 끌어서 달리기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const avg = st.lightSum / Math.max(1, st.t);
      const stars = avg >= 0.75 ? 3 : avg >= 0.6 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '동네 불빛을 지켰다' : '너무 많이 꺼졌다… 다시!', lines: [`평균 동네 불빛 <b>${Math.round(avg * 100)}%</b> · 다시 올린 차단기 <b>${st.fixed}</b>번`, '★★: 60% 이상 · ★★★: 75% 이상'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); T?.play?.('idle'); S.finish(); resolve({ stars, avg }); return; }
    }
  });
}
