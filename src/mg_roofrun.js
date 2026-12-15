// 올리비아 6장 액션 (🗺 혼자 쫓아감) 「옥상 건너기」 — 폭풍 속 옥상 연결다리(3D)
// 물에 잠긴 길 대신 옥상으로. 판자 다리, 오르내리는 청소 곤돌라, 에어컨 실외기 디딤돌을 건너 역의 비상 통로까지.
// 돌풍(노란 화살표가 먼저 뜸)이 불면 옆으로 밀린다. 떨어지면 마지막 옥상에서 다시 — 4번 떨어지면 실패.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const RUN = 4.0, JUMP = 6.4, G = 16, MAXFALL = 4, GUST = 1.0;
// [x, z, 반너비x, 반깊이z, 윗면 높이, 종류] 종류: roof 옥상, plank 판자, step 실외기, gondola 곤돌라(움직임), goal
const COURSE = [
  [0, 0, 4, 4, 10, 'roof'],
  [-6.5, 0, 2.6, 0.38, 10, 'plank'],
  [-12, 0, 3, 3, 10, 'roof'],
  [-18.6, 0.4, 2.6, 2.6, 10.5, 'roof'],
  [-24.5, 0.4, 0.9, 0.9, 10.5, 'gondola'],
  [-32.8, 0.4, 3, 3, 10.5, 'roof'],
  [-38.9, 0.4, 3.1, 0.34, 10.5, 'plank'],
  [-45.5, 0, 3.4, 3.4, 10, 'roof'],
  [-50.6, 1.0, 0.6, 0.6, 10.6, 'step'],
  [-53.0, -0.4, 0.6, 0.6, 11.0, 'step'],
  [-55.5, 0.6, 0.6, 0.6, 10.6, 'step'],
  [-60.5, 0, 3, 3, 10, 'goal'],
];
const GONDOLA = { x0: -22.2, x1: -28.9, period: 7.0 };

export function playRoofRun(d, { runner = 'olivia' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'roofmg'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.scene.add(root);
    const O = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const mapVis = E.map.group.visible; E.map.group.visible = false;
    const ng = O?.noGround; if (O) O.noGround = true;
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
    root.add(new THREE.HemisphereLight(0x6f8faf, 0x1a1410, 0.9));
    const sun = new THREE.DirectionalLight(0xbfd6ff, 1.1); sun.position.set(10, 30, 14); root.add(sun);
    const flashL = new THREE.PointLight(0xdfe9ff, 0, 200, 1); flashL.position.set(-30, 40, -30); root.add(flashL);
    const lamp = new THREE.PointLight(0xfff0d0, 30, 14, 1.6); root.add(lamp);
    // 먼 도시 (창문 불빛)
    const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#10161d'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) if (Math.random() < 0.45) { x.fillStyle = Math.random() < 0.5 ? '#ffd27a' : '#9fd3ff'; x.fillRect(6 + i * 14, 6 + j * 12, 8, 6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const farM = new THREE.MeshStandardMaterial({ map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.6, roughness: 0.9 });
    for (let i = 0; i < 46; i++) { const h = 8 + Math.random() * 26, w = 4 + Math.random() * 6; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), farM); const side = i % 2 ? 1 : -1; b.position.set(16 - Math.random() * 100, h / 2 - 6, side * (22 + Math.random() * 30)); root.add(b); }
    // 코스
    const wallM = M(0x37474f), roofM = M(0x8a9aa6), plankM = M(0xc8a27a), stepM = M(0xb0bec5, { metalness: 0.4 }), goalM = M(0x6d8a78);
    const plats = COURSE.map(([x, z, hx, hz, top, kind], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      if (kind === 'roof' || kind === 'goal') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 14, hz * 2), wallM); b.position.y = top - 7; g.add(b);
        const t = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.1, 0.12, hz * 2 + 0.1), kind === 'goal' ? goalM : roofM); t.position.y = top - 0.06; g.add(t);
        // 난간 (앞뒤 가장자리만 — 건너는 쪽은 비움)
        for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.6, 0.06), M(0x90a4ae, { metalness: 0.5 })); r.position.set(0, top + 0.3, s * (hz - 0.05)); g.add(r); }
      } else if (kind === 'plank') {
        const p = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.1, hz * 2), plankM); p.position.y = top - 0.05; g.add(p);
      } else if (kind === 'step') {
        const u = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.7, hz * 2), stepM); u.position.y = top - 0.35; g.add(u);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, top - 0.7 + 4, 0.2), M(0x263238)); leg.position.y = (top - 0.7 - 4) / 2; g.add(leg);
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(hx * 0.7, hx * 0.7, 0.02, 18), M(0x263238)); fan.position.y = top + 0.01; g.add(fan);
      } else if (kind === 'gondola') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.16, hz * 2), M(0xffb300, { metalness: 0.4 })); b.position.y = top - 0.08; g.add(b);
        for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.5, 0.05), M(0xffca28)); rail.position.set(0, top + 0.25, s * hz); g.add(rail); }
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 6, 6), M(0x212121)); cable.position.y = top + 3; g.add(cable);
      }
      if (kind === 'goal') {
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 1.2), M(0x2e7d32)); door.position.set(-hx + 0.1, top + 1.1, 0); g.add(door);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ color: 0x00e676 })); sign.position.set(-hx + 0.2, top + 2.6, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(-hx + 1.4, top + 4.5, 0); g.add(beam);
      }
      return { x, z, hx, hz, top, kind, g, i };
    });
    const gond = plats.find(p => p.kind === 'gondola');
    // 돌풍 화살표
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); arrow.rotation.x = Math.PI / 2; root.add(arrow);
    // 비
    const rainN = 500, rainPos = new Float32Array(rainN * 6);
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb8cc, transparent: true, opacity: 0.45 })); root.add(rain);
    const drops = Array.from({ length: rainN }, () => [Math.random() * 30 - 15, Math.random() * 16, Math.random() * 20 - 10]);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; root.add(ring);
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, p: V3(2.2, 10, 0), vy: 0, ground: plats[0], cp: plats[0], best: 0, falls: 0, gust: 0, gustDir: 1, gustWarn: 0, nextGust: 9, over: false, heading: -Math.PI / 2, flash: 0 });
      if (O) { O.root.position.copy(st.p); O.root.rotation.y = st.heading; O.play?.('idle'); }
    };
    const respawn = () => { const c = st.cp; st.p.set(c.x + (c.kind === 'roof' || c.kind === 'goal' ? Math.min(1.2, c.hx - 0.6) : 0), c.top, c.z); st.vy = 0; st.ground = c; };
    const jumpBtn = () => { const s = Math.max(84, Math.min(120, S.H * 0.24)); return { x: S.W - s - 70, y: S.H - s - 16, s }; };
    let wantJump = false;
    const doJump = () => { if (!st.over) wantJump = true; };
    S.onDown = p => { const b = jumpBtn(); if (p.x >= b.x && p.x <= b.x + b.s && p.y >= b.y && p.y <= b.y + b.s) { doJump(); return; } S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter' || e.key?.toLowerCase() === 'j') { e.preventDefault?.(); doJump(); } };
    window.addEventListener('keydown', onKey, true);
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const findGround = (p, prevY) => {
      let best = null;
      for (const pl of plats) {
        if (Math.abs(p.x - pl.x) <= pl.hx + 0.12 && Math.abs(p.z - pl.z) <= pl.hz + 0.12 && pl.top <= prevY + 0.05 && pl.top >= p.y - 0.05) { if (!best || pl.top > best.top) best = pl; }
      }
      return best;
    };
    const update = dt => {
      st.t += dt;
      if (st.win) { st.over = true; st.falls = 0; S.end('done'); return; }
      // 곤돌라 이동
      const ph = (Math.sin(st.t / GONDOLA.period * Math.PI * 2) + 1) / 2, gx = GONDOLA.x0 + (GONDOLA.x1 - GONDOLA.x0) * ph, gdx = gx - gond.x;
      gond.x = gx; gond.g.position.x = gx;
      if (st.ground === gond) st.p.x += gdx;
      // 돌풍
      st.nextGust -= dt;
      if (st.nextGust <= 0 && st.gustWarn <= 0 && st.gust <= 0) { st.gustWarn = 1.1; st.gustDir = Math.random() < 0.5 ? 1 : -1; }
      if (st.gustWarn > 0) { st.gustWarn -= dt; if (st.gustWarn <= 0) { st.gust = 1.2; sfx('tick'); } }
      if (st.gust > 0) { st.gust -= dt; if (st.gust <= 0) st.nextGust = 4 + Math.random() * 3; }
      // 이동 (화면 기준: 위 = 앞(-x), 오른쪽 = -z)
      const k = S.stick(), mag = Math.hypot(k.x, k.y);
      const p = st.p, prevY = p.y;
      if (mag > 0.12) { const mx = -k.y / mag, mz = -k.x / mag, sp = RUN * Math.min(1, mag); p.x += mx * sp * dt; p.z += mz * sp * dt; st.heading = Math.atan2(mx, mz); }
      if (st.gust > 0) p.z += st.gustDir * GUST * dt;
      // 점프·중력
      if (wantJump && st.ground) { st.vy = JUMP; st.ground = null; sfx('ok'); }
      wantJump = false;
      if (!st.ground) { st.vy -= G * dt; p.y += st.vy * dt; }
      else { if (Math.abs(p.x - st.ground.x) > st.ground.hx + 0.12 || Math.abs(p.z - st.ground.z) > st.ground.hz + 0.12) { st.ground = null; st.vy = 0; } else p.y = st.ground.top; }
      if (!st.ground && st.vy <= 0) { const g = findGround(p, prevY); if (g) { st.ground = g; p.y = g.top; st.vy = 0; if ((g.kind === 'roof' || g.kind === 'goal') && g !== st.cp && g.i > st.cp.i) { st.cp = g; if (g.kind !== 'goal') P.add(V3(p.x, p.y + 2.2, p.z), '여기서 다시 시작', '#b9f6ca'); } } }
      if (p.y < 4) { st.falls++; sfx('bad'); S.shake = 6; P.add(V3(st.cp.x, st.cp.top + 2.4, st.cp.z), st.falls >= MAXFALL ? '더는 못 가겠어…' : `미끄러졌다! ${st.falls}/${MAXFALL}`, '#ff8a80'); if (st.falls >= MAXFALL) { st.over = true; S.end('fail'); return; } respawn(); }
      if (st.ground?.kind === 'goal' && p.x < st.ground.x - 0.4) { st.over = true; S.end('done'); return; }
      setAnim(!st.ground ? 'run' : mag > 0.12 ? 'run' : 'idle');
      if (O) { O.root.position.copy(p); O.root.rotation.y = st.heading; }
      lamp.position.set(p.x + 1.5, p.y + 3, p.z + 1.5);
      ring.position.set(p.x, (st.ground ? st.ground.top : p.y) + 0.03, p.z); ring.visible = !!st.ground;
      // 화살표
      arrow.visible = st.gustWarn > 0 || st.gust > 0; arrow.position.set(p.x, p.y + 2.3, p.z + st.gustDir * 0.2); arrow.rotation.set(Math.PI / 2 * st.gustDir, 0, 0); arrow.material.color.setHex(st.gust > 0 ? 0xff7043 : 0xffeb3b);
      // 비·번개
      for (let i = 0; i < rainN; i++) { const r = drops[i]; r[1] -= dt * 18; if (r[1] < 0) r[1] += 16; const x = p.x + r[0], y = p.y - 4 + r[1], z = p.z + r[2]; rainPos.set([x, y, z, x + 0.1 * st.gustDir * (st.gust > 0 ? 3 : 0.3), y + 0.5, z], i * 6); }
      rainGeo.attributes.position.needsUpdate = true;
      if (Math.random() < dt * 0.15) { st.flash = 0.25; setTimeout(() => sfx('thunder'), 400); }
      st.flash = Math.max(0, st.flash - dt); flashL.intensity = st.flash > 0 ? 900 * st.flash : 0;
      S.cam(V3(p.x + 6.2, p.y + 4.2, p.z * 0.5 + 3.6), V3(p.x - 3, p.y - 0.4, p.z * 0.6), 1 - Math.pow(0.02, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      if (st.flash > 0) { g.fillStyle = `rgba(220,230,255,${st.flash})`; g.fillRect(0, 0, W, H); }
      const left = Math.max(0, Math.round((st.p?.x ?? 0) - (COURSE.at(-1)[0] - COURSE.at(-1)[2] + 0.4)));
      S.hud(g, '옥상 건너기', `미끄러짐 ${st.falls || 0}/${MAXFALL} · 비상 통로까지 ${left} m`);
      if (st.gustWarn > 0) { g.fillStyle = '#ffeb3b'; g.font = '900 18px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('돌풍이 온다! 판자 위라면 버텨요', W / 2, H * 0.3); g.textAlign = 'left'; }
      const b = jumpBtn(), ok = !!st.ground;
      g.fillStyle = ok ? 'rgba(129,212,250,.9)' : 'rgba(40,50,60,.7)'; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      g.fillStyle = ok ? '#0d2236' : '#fff'; g.font = '900 18px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('점프', b.x + b.s / 2, b.y + b.s / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      S.drawStick(g); P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '6장 · 액션', title: '옥상 건너기', mobile: S.mobile,
      story: '물에 잠긴 길로는 못 간다. 옥상과 옥상 사이에 공사용 판자와 청소 곤돌라가 걸려 있다. 바람이 분다. 올리비아는 카메라 끈을 꽉 묶었다. 역의 비상 통로까지.',
      rules: ['판자를 건너고 틈은 <b>점프</b>로 넘어요 · 노란 <b>곤돌라</b>는 다가올 때 올라타요', '<b style="color:#ffeb3b">노란 화살표</b>가 뜨면 곧 돌풍 — 화살표 반대쪽으로 버텨요', '떨어지면 마지막에 밟은 옥상에서 다시 · 4번 떨어지면 실패', '★★★: 미끄러짐 1번 이하 · ★★: 3번 이하'],
      kb: '방향키·WASD로 달리기 · 스페이스로 점프', touch: '화면을 끌어 달리기 · 오른쪽 아래 점프 단추' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const ok = st.falls < MAXFALL, stars = !ok ? 1 : st.falls <= 1 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: !ok ? '빗물에 미끄러졌다… 다시!' : stars >= 3 ? '바람도 올리비아를 막지 못했다' : '비상 통로 문을 열었다', lines: [`미끄러짐 <b>${st.falls}</b>번`, '★★★: 1번 이하 · ★★: 3번 이하'] }));
      if (again === 1) {
        window.removeEventListener('keydown', onKey, true);
        if (O) { O.noGround = ng; O.play?.('idle'); }
        E.scene.remove(root); E.map.group.visible = mapVis; hidden.forEach(([, a]) => a.root.visible = true); S.finish(); resolve({ stars, falls: st.falls }); return;
      }
    }
  });
}
