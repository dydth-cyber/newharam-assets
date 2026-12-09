// 토니 4장 액션 「드론보다 먼저」 — 해 진 옛 주거구역 거리(3D)
// AD-7이 사람들 사이로 달아났다. 헬리오스 순찰 드론들이 거리를 비추며 뒤쫓는다.
// 이웃들이 알려 주는 단서(초록 고리)를 차례로 따라가 드론보다 먼저 오드리를 찾아야 한다.
// 드론 불빛 안에 오래 있으면 「신원 확인」 → 드론이 토니를 따라붙음(들킴). 3번 들키면 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 55, X0 = -35, X1 = -6, Z0 = -4.8, Z1 = 4.8;
const CLUES = [
  { name: '빵집 아주머니: "저쪽으로 뛰어갔어요!"', x: -12.5, z: -4.1 },
  { name: '골목 화가: "건너편으로 갔어요"', x: -16.5, z: 4.1 },
  { name: '젖은 바닥의 발자국', x: -20.5, z: -4.1 },
  { name: '헌책방 주인: "가림막 쪽이에요"', x: -24.5, z: 4.1 },
  { name: '떨어진 넥서스 작업 장갑', x: -28.5, z: -4.1 },
  { name: '공사 가림막 틈', x: -31.5, z: 3.6 },
];
const GOAL = { x: -33.8, z: -1.4 };
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });

export function makeDrone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), M(0xeceff1, { metalness: 0.5 })); body.scale.y = 0.6; g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 24), M(0x0288d1, { emissive: 0x0288d1, emissiveIntensity: 1.2 })); ring.rotation.x = Math.PI / 2; g.add(ring);
  const rotors = [];
  for (const [x, z] of [[0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.8), M(0x546e7a)); arm.position.set(x / 2, 0, z / 2); arm.rotation.y = Math.atan2(x, z); g.add(arm);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.06), M(0x263238)); r.position.set(x, 0.06, z); g.add(r); rotors.push(r);
  }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff59d })); eye.position.y = -0.18; g.add(eye);
  g.userData = { rotors, eye };
  return g;
}
function lightDisc() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.04; g.add(disc);
  const rim = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 40), new THREE.MeshBasicMaterial({ color: 0xffee58, transparent: true, opacity: 0.8, depthWrite: false })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.05; g.add(rim);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.9, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff9c4, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 3; g.add(beam);
  g.userData = { disc, rim };
  return g;
}
function clueMark(c) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.1, 32), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.55 })); beam.position.y = 1.5; g.add(beam);
  g.position.set(c.x, 0, c.z); g.userData = { ring }; return g;
}

export function playChase(d, { runner = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'chase'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    const T = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    // 드론 4대: 거리를 가로지르며 비춤 (갈수록 빨라짐)
    const drones = [{ x: -14.5, sp: 0.55, ph: 0, dx: 1.6 }, { x: -18.5, sp: 0.62, ph: 1.9, dx: 1.6 }, { x: -22.5, sp: 0.58, ph: 3.3, dx: 1.6 }, { x: -26.5, sp: 0.66, ph: 0.9, dx: 1.6 }, { x: -30.5, sp: 0.6, ph: 2.5, dx: 1.4 }]
      .map(o => { const m = makeDrone(); const L = lightDisc(); root.add(m, L); return { ...o, m, L, px: o.x, pz: 0 }; });
    const st = {};
    const reset = () => {
      (st.marks || []).forEach(m => root.remove(m));
      Object.assign(st, { t: 0, idx: 0, spotted: 0, expo: 0, stun: 0, pos: V3(-9.5, 0, 3.4), heading: -Math.PI / 2, marks: [], follow: 0 });
      st.marks = [...CLUES, { name: '막다른 골목', ...GOAL }].map(c => { const m = clueMark(c); m.visible = false; root.add(m); return m; }); st.marks[0].visible = true;
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; T?.play?.(a); } };
    const update = dt => {
      st.t += dt; st.stun = Math.max(0, st.stun - dt);
      const k = S.stick(), mag = Math.hypot(k.x, k.y), p = st.pos;
      if (mag > 0.12 && st.stun <= 0) {
        const goal = Math.atan2(k.x, -k.y); let dA = goal - st.heading; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
        st.heading += clamp(dA, -7 * dt, 7 * dt);
        const v = 5.4 * mag; p.x += Math.sin(st.heading) * v * dt; p.z += Math.cos(st.heading) * v * dt; setAnim('run');
      } else setAnim(st.stun > 0 ? 'look' : 'idle');
      E.collide(p, 0.35); p.x = clamp(p.x, X0, X1); p.z = clamp(p.z, Z0, Z1);
      if (T) { T.root.position.copy(p); T.root.rotation.y = st.heading; }
      // 드론
      const speedUp = 1 + st.t / DUR * 0.7;
      let inLight = false;
      for (const o of drones) {
        o.ph += dt * o.sp * speedUp;
        let tx = o.x + Math.sin(o.ph * 0.6) * o.dx, tz = Math.sin(o.ph) * 4.2;
        if (st.follow > 0 && o === st.chaser) { tx = p.x - 0.4; tz = p.z; }
        o.px += (tx - o.px) * Math.min(1, dt * 3); o.pz += (tz - o.pz) * Math.min(1, dt * 3);
        o.m.position.set(o.px, 5.6 + Math.sin(st.t * 3 + o.x) * 0.1, o.pz); o.L.position.set(o.px, 0, o.pz);
        o.m.userData.rotors.forEach((r, i) => r.rotation.y += dt * 40 * (i % 2 ? 1 : -1));
        if (Math.hypot(p.x - o.px, p.z - o.pz) < 1.85) inLight = true;
        o.L.userData.disc.material.color.setHex(inLight && Math.hypot(p.x - o.px, p.z - o.pz) < 1.85 ? 0xff8a65 : 0xfff6c8);
      }
      st.follow = Math.max(0, st.follow - dt);
      if (st.stun <= 0) st.expo = clamp(st.expo + (inLight ? 1.9 : -0.9) * dt, 0, 1);
      if (st.expo >= 1) {
        st.spotted++; st.expo = 0; st.stun = 1.2; st.follow = 2.2; st.chaser = drones.reduce((a, b) => Math.hypot(p.x - a.px, p.z - a.pz) < Math.hypot(p.x - b.px, p.z - b.pz) ? a : b);
        S.shake = 10; sfx('bad'); P.add(p.clone().add(V3(0, 2.4, 0)), '"신원 확인 중…" 드론이 따라온다!', '#ff8a65');
        p.x = Math.min(X1, p.x + 2.5);
        if (st.spotted >= 3) S.end('caught');
      }
      // 단서
      const all = [...CLUES, GOAL], tgt = all[st.idx];
      if (st.idx >= all.length) { S.end('found'); return; }
      if (tgt) {
        st.marks[st.idx].userData.ring.scale.setScalar(1 + Math.sin(st.t * 5) * 0.08);
        if (Math.hypot(tgt.x - p.x, tgt.z - p.z) < 1.3) {
          st.marks[st.idx].visible = false; st.idx++; sfx('good');
          if (st.idx >= all.length) S.end('found');
          else { st.marks[st.idx].visible = true; P.add(p.clone().add(V3(0, 2.4, 0)), tgt.name.split(':')[0].split('"')[0].trim() + ' ✔', '#b9f6ca'); }
        }
      }
      S.cam(V3(p.x, 14.5, p.z * 0.3 + 7.2), V3(p.x, 0, p.z * 0.3 - 0.4), 1 - Math.pow(0.03, dt));
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '드론보다 먼저', `단서 ${Math.min(st.idx || 0, 6)}/6 · 남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초`);
      const gw = Math.min(240, W * 0.38), gx = 14, gy = 62;
      g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(gx - 4, gy - 4, gw + 8, 30); g.fillStyle = '#263238'; g.fillRect(gx, gy, gw, 22);
      g.fillStyle = (st.expo || 0) > 0.6 ? '#ff5252' : '#ffb74d'; g.fillRect(gx, gy, gw * (st.expo || 0), 22);
      g.fillStyle = '#fff'; g.font = '800 14px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`신원 확인 ${Math.round((st.expo || 0) * 100)}% · 들킴 ${st.spotted || 0}/3`, gx + 6, gy + 11);
      const all = [...CLUES, { name: '막다른 골목 — 오드리가 있는 곳', ...GOAL }], tgt = all[st.idx || 0];
      if (tgt && st.pos) {
        const a = S.screen(st.pos.clone().add(V3(0, 2.2, 0))), b = S.screen(V3(tgt.x, 0.5, tgt.z));
        if (a.z < 1) { const ang = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = '#69f0ae'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, 0); g.lineTo(18, -9); g.lineTo(18, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); }
        const lbl = `다음: ${tgt.name}`; g.font = '900 16px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(lbl, W / 2, H - 22); g.fillStyle = '#b9f6ca'; g.fillText(lbl, W / 2, H - 22);
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.idx = 7; st.spotted = 0; S.end?.('found'); } };
    await S.panel(introHtml({ tag: '4장 · 액션', title: '드론보다 먼저', mobile: S.mobile,
      story: 'AD-7이 사람들 사이로 달아났다. 헬리오스 드론이 거리를 비추며 쫓는다. 저 녀석을 먼저 찾아야 한다. 이 동네는 내가 제일 잘 안다.',
      rules: ['이웃들이 알려 준 <b style="color:#69f0ae">초록 고리</b>(단서)를 차례로 따라가요', '노란 <b style="color:#ffee58">드론 불빛</b> 안에 오래 있으면 들켜요 · 3번 들키면 실패', '55초 · ★★: 오드리를 찾음 · ★★★: 한 번도 안 들키고 찾음'],
      kb: '방향키·WASD로 달리기', touch: '화면을 누른 채 끌어서 달리기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      const why = await S.loop(update, draw);
      const found = why === 'found';
      const stars = !found ? 1 : st.spotted === 0 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: found ? '막다른 골목, 가림막 뒤' : st.spotted >= 3 ? '드론이 따라붙었다… 다시!' : '시간이 모자랐다… 다시!', lines: [`찾은 단서 <b>${Math.min(st.idx, 6)}</b>/6 · 들킴 <b>${st.spotted}</b>번`, '★★: 찾음 · ★★★: 한 번도 안 들키고 찾음'] }));
      if (again === 1) { root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); T?.play?.('idle'); S.finish(); resolve({ stars, spotted: st.spotted }); return; }
    }
  });
}
