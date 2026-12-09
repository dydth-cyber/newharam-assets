// 토니 3장 액션 (갈림길 ① 밤의 순환센터) 「야간 분류 라인 — 배터리를 찾아라」
// 컨베이어에 폐가전이 흘러옴. 그 속의 배터리(주황 번개 표시)를 눌러 꺼내 빨간 통으로! 배터리가 파쇄기에 들어가면 불꽃(목숨 -1).
// 멀쩡한 고철을 잘못 꺼내면 점수 -1. 갈수록 빨라짐.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3 } from './arena3d.js';
import { prop } from './props.js';
import { sfx } from './ui.js';

const DUR = 60, Z0 = -5.2, Z1 = 1.4, LX = [-1.45, 0, 1.45];
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
function battery(kind) {
  const g = new THREE.Group();
  const label = (w, h) => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ff6f00'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = '900 90px sans-serif'; x.textAlign = 'center'; x.fillText('⚡', 64, 100); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, emissive: 0xff6f00, emissiveIntensity: 0.35 }); };
  if (kind === 0) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), [M(0x37474f, { metalness: 0.5 }), M(0xcfd8dc, { metalness: 0.9 }), M(0x37474f)]); b.rotation.z = Math.PI / 2; b.position.y = 0.17; g.add(b); const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.22, 16, 1, true), label()); lb.rotation.z = Math.PI / 2; lb.position.y = 0.17; g.add(lb); }
  else { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.3), [M(0x263238), M(0x263238), label(), M(0x263238), M(0x263238), M(0x263238)]); b.position.y = 0.07; g.add(b); }
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 24), new THREE.MeshBasicMaterial({ color: 0xff9100, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow); g.userData.glow = glow;
  return g;
}
function junk(root) {
  const g = new THREE.Group(); const n = pick(['Can_A', 'Can_B', 'Box_A', 'crate', 'radio', 'Barrel_B', 'trash_A']);
  if (n === 'radio') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.2), M(0x8d6e63)); b.position.y = 0.15; g.add(b); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), M(0x333333)); sp.position.set(-0.12, 0.15, 0.101); g.add(sp); }
  else prop(g, n, 0, 0, { hgt: n === 'Barrel_B' || n === 'trash_A' ? 0.5 : 0.32, cast: false });
  return g;
}

export function playBattery(d, { at = V3(0, 0, 2.2) } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'battery'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); root.position.copy(at); E.map.group.add(root);
    const hidden = Object.values(d.cast).filter(a => a.root.visible && Math.abs(a.root.position.x - at.x) < 4.5 && a.root.position.z > at.z - 6.5 && a.root.position.z < at.z + 7); hidden.forEach(a => a.root.visible = false);
    // 컨베이어 세 줄 (멀리서 앞으로 흘러옴) · 다리 · 앞쪽 파쇄기 · 오른쪽 빨간 배터리 통
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 256; { const x = bc.getContext('2d'); x.fillStyle = '#2b2f33'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#3d4348'; for (let i = 0; i < 256; i += 32) x.fillRect(0, i, 64, 14); }
    const bt = new THREE.CanvasTexture(bc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1, 6);
    const beltTop = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 });
    for (const lx of LX) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, Z1 - Z0 + 0.6), [M(0x455a64), M(0x455a64), beltTop, M(0x455a64), M(0x455a64), M(0x455a64)]);
      belt.position.set(lx, 0.84, (Z0 + Z1) / 2); root.add(belt);
      for (const dx of [-0.55, 0.55]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, Z1 - Z0 + 0.6), M(0xf9a825, { metalness: 0.4 })); rail.position.set(lx + dx, 0.94, (Z0 + Z1) / 2); root.add(rail); }
      for (let z = Z0; z <= Z1; z += 1.6) for (const dx of [-0.45, 0.45]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), M(0x546e7a)); leg.position.set(lx + dx, 0.4, z); root.add(leg); }
    }
    const crusher = new THREE.Mesh(new THREE.BoxGeometry(LX[2] - LX[0] + 1.6, 1.1, 1.0), M(0x6d4c41, { metalness: 0.5 })); crusher.position.set(0, 0.55, Z1 + 0.75); root.add(crusher);
    for (const lx of LX) { const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshBasicMaterial({ color: 0x0a0a0a })); mouth.position.set(lx, 0.98, Z1 + 0.24); root.add(mouth); }
    const warn = new THREE.Mesh(new THREE.PlaneGeometry(LX[2] - LX[0] + 1.4, 0.28), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); for (let i = -2; i < 24; i++) { x.fillStyle = i % 2 ? '#111' : '#fdd835'; x.beginPath(); x.moveTo(i * 24, 64); x.lineTo(i * 24 + 24, 64); x.lineTo(i * 24 + 48, 0); x.lineTo(i * 24 + 24, 0); x.fill(); } x.fillStyle = '#c62828'; x.fillRect(200, 0, 112, 64); x.fillStyle = '#fff'; x.font = '900 40px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.fillText('파쇄기', 256, 48); return new THREE.CanvasTexture(c); })() }));
    warn.rotation.x = -Math.PI / 2; warn.position.set(0, 1.111, Z1 + 0.75); root.add(warn);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.8, 18, 1, true), M(0xc62828, { side: THREE.DoubleSide })); bin.position.set(LX[2] + 1.3, 0.4, Z1 - 0.6); root.add(bin);
    const binLab = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.22), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#c62828'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#fff'; x.font = '900 46px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.fillText('배터리', 128, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() })); binLab.position.set(LX[2] + 1.3, 0.95, Z1 - 0.14); root.add(binLab);
    const BIN = V3(LX[2] + 1.3, 0.9, Z1 - 0.6);
    const lamp = new THREE.PointLight(0xfff1d0, 6, 9, 1.5); lamp.position.set(0, 3.4, -1.6); root.add(lamp);
    const st = {};
    const reset = () => { (st.items || []).forEach(o => root.remove(o.m)); Object.assign(st, { t: 0, saved: 0, wrong: 0, lives: 3, items: [], next: 0.4, fly: [] }); };
    const spawn = () => {
      const isB = Math.random() < (st.t < 10 ? 0.4 : 0.48);
      const m = isB ? battery(Math.random() < 0.55 ? 0 : 1) : junk(); m.position.set(LX[Math.floor(Math.random() * 3)] + rnd(-0.18, 0.18), 0.9, Z0); m.rotation.y = rnd(-0.6, 0.6); root.add(m);
      st.items.push({ m, isB, done: false });
    };
    const speed = () => 0.95 + st.t * 0.03;
    const hit = new THREE.Vector3();
    S.onDown = q => {
      const r = S.ray(q.x, q.y); let best = null, bd = 1e9;
      for (const o of st.items) { if (o.done) continue; o.m.getWorldPosition(hit); hit.y += 0.15; const dist = r.ray.distanceToPoint(hit); if (dist < 0.42 && dist < bd) { bd = dist; best = o; } }
      if (!best) return;
      best.done = true;
      if (best.isB) { st.saved++; sfx('good'); best.m.getWorldPosition(hit); P.add(hit.clone().add(V3(0, 0.6, 0)), '+1 배터리', '#ffcc80'); st.fly.push({ m: best.m, t: 0, from: best.m.position.clone() }); }
      else { st.wrong++; st.saved = Math.max(0, st.saved - 1); sfx('bad'); best.m.getWorldPosition(hit); P.add(hit.clone().add(V3(0, 0.6, 0)), '멀쩡한 고철! -1', '#ff8a80'); best.m.visible = false; }
    };
    const update = dt => {
      st.t += dt; const v = speed();
      bt.offset.y += v * dt * 0.16;
      st.next -= dt; if (st.next <= 0) { spawn(); st.next = Math.max(0.3, 0.72 - st.t * 0.007) * rnd(0.7, 1.25); }
      for (const o of st.items) {
        if (o.done) continue;
        o.m.position.z += v * dt; if (o.m.userData.glow) o.m.userData.glow.material.opacity = 0.35 + Math.sin(st.t * 10) * 0.25;
        if (o.m.position.z > Z1 + 0.15) { o.done = true; o.m.visible = false; if (o.isB) { st.lives--; sfx('bad'); S.shake = 10; P.add(at.clone().add(V3(o.m.position.x, 1.8, Z1 + 0.6)), '퍽! 파쇄기에서 불꽃!', '#ff5252'); if (st.lives <= 0) S.end('fire'); } }
      }
      for (const f of st.fly) { f.t = Math.min(1, f.t + dt * 2.6); const tgt = BIN; f.m.position.lerpVectors(f.from, tgt, f.t); f.m.position.y += Math.sin(f.t * Math.PI) * 0.9; if (f.t >= 1) f.m.visible = false; }
      st.fly = st.fly.filter(f => f.t < 1);
      for (let i = st.items.length - 1; i >= 0; i--) if (st.items[i].done && !st.items[i].m.visible) { root.remove(st.items[i].m); st.items.splice(i, 1); }
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, 9999);
      S.hud(g, '야간 분류 라인', `배터리 ${st.saved || 0} · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      { const L = Math.max(0, st.lives ?? 3); g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(14, 62, 150, 30); g.font = '800 15px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('안전', 22, 77); for (let i = 0; i < 3; i++) { g.fillStyle = i < L ? '#66bb6a' : '#ff5252'; g.fillRect(62 + i * 32, 68, 26, 18); } }
      P.draw(g, S, dt);
    };
    reset();
    S.cam(at.clone().add(V3(0.3, 5.6, 5.0)), at.clone().add(V3(0.3, 0.2, -1.9)), 1);
    window.__ARC = { win: () => { st.saved = 30; st.t = DUR; } };
    await S.panel(introHtml({ tag: '3장 · 액션', title: '야간 분류 라인', mobile: S.mobile,
      story: '쫓겨난 자리에서 다시 일하는 첫날 밤. 컨베이어 속 배터리가 파쇄기에 들어가면 불이 난다. 9년 전 그날처럼.',
      rules: ['<b style="color:#ffb74d">주황 번개 표시</b>가 있는 배터리를 눌러 빼내요', '멀쩡한 고철을 빼면 -1 · 배터리를 놓치면 파쇄기에서 불꽃(3번이면 끝)', '컨베이어 세 줄을 함께 봐요 · 갈수록 빨라져요 · 60초 · ★★: 18개 · ★★★: 28개 (불꽃 3번 전에)'],
      kb: '마우스로 눌러 빼내기', touch: '화면을 눌러 빼내기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const alive = st.lives > 0;
      const stars = !alive ? 1 : st.saved >= 28 ? 3 : st.saved >= 18 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: !alive ? '불꽃이 세 번… 다시!' : stars >= 2 ? '라인을 지켜 냈다' : '조금 더 빠르게!', lines: [`빼낸 배터리 <b>${st.saved}</b>개 · 잘못 뺀 고철 <b>${st.wrong}</b>개`, '★★: 18개 · ★★★: 28개 (불꽃 3번이면 다시)'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(a => a.root.visible = true); S.finish(); resolve({ stars, saved: st.saved }); return; }
    }
  });
}
