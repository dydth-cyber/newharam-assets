// 리암 1장 액션 미니게임 「체육 시간 피구」 — 학교 운동장(3D)에서 친구들이 던지는 공을 피하고, 타이밍 맞춰 받기
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 30, MAXH = 4, PASS_T = 18; // 30초 버티기 · 하트 4개 · 아웃돼도 18초 넘게 버티면 통과
function ballMesh() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#d84339'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#b8322b'; for (let i = 0; i < 128; i += 32) g.fillRect(i, 0, 4, 64); g.fillRect(0, 30, 128, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.castShadow = true; return m;
}
export function playDodgeball(d, { center, throwers }) {
  return new Promise(async resolve => {
    const S = arena(d, 'dodgeball'); const P = pops();
    const E = d.E, R = d.cast.riam, C = center.clone(), HX = 3.6, HZ = 2.6;
    const scene = E.scene, objs = [];
    const add = o => { scene.add(o); objs.push(o); return o; };
    // 경기장 선 (운동장 바닥 흰 선)
    const lineM = new THREE.MeshBasicMaterial({ color: 0xf5f5f0, transparent: true, opacity: 0.85 });
    const seg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = add(new THREE.Mesh(new THREE.PlaneGeometry(L, 0.07), lineM)); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z1 - z0, x1 - x0); m.position.set(C.x + (x0 + x1) / 2, 0.025, C.z + (z0 + z1) / 2); };
    seg(-HX, -HZ, HX, -HZ); seg(-HX, HZ, HX, HZ); seg(-HX, -HZ, -HX, HZ); seg(HX, -HZ, HX, HZ);
    const tgt = add(new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 28), new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0, depthWrite: false }))); tgt.rotation.x = -Math.PI / 2; tgt.position.y = 0.03;
    const st = {};
    const T = throwers.map(id => d.cast[id]).filter(Boolean);
    const reset = () => {
      window.__DGB = st; Object.assign(st, { t: 0, hearts: MAXH, catches: 0, inv: 0, catchT: 0, cool: 0, next: 1.4, balls: [], over: false });
      R.root.position.set(C.x, 0, C.z); R.root.rotation.y = Math.PI; R.play('idle');
      T.forEach((a, i) => { const side = [[0, -HZ - 1.6], [-HX - 1.6, -0.4], [HX + 1.6, 0.4]][i % 3]; a.root.position.set(C.x + side[0], 0, C.z + side[1]); a.play('idle'); });
    };
    const camPos = () => V3(C.x, 5.6, C.z + 6.9), camLook = () => V3(C.x, 0.5, C.z - 0.2);
    // 입력
    const btn = () => ({ x: S.W - 78, y: S.H - 82, r: 52 });
    const tryCatch = () => { if (st.cool > 0) return; st.catchT = 0.6; st.cool = 0.6; R.play('yes', 0.1); sfx('whoosh'); };
    S.onDown = (p) => { const b = btn(); if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 14) return tryCatch(); if (p.x < S.W * 0.62) S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const throwBall = (a) => {
      const from = a.root.position.clone().add(V3(0, 1.35, 0));
      const lead = st.vel ? st.vel.clone().multiplyScalar(rnd(0.0, 0.15)) : V3(0, 0, 0);
      const to = R.root.position.clone().add(lead); to.x = clamp(to.x, C.x - HX, C.x + HX); to.z = clamp(to.z, C.z - HZ, C.z + HZ); to.y = 0.9;
      const speed = 5.6 + st.t * 0.06; const dist = from.distanceTo(to);
      const dir = to.clone().sub(from).normalize();
      const m = add(ballMesh()); m.position.copy(from);
      st.balls.push({ m, p: from.clone(), v: dir.multiplyScalar(speed), wind: 0.55, a, live: true, life: 0, to, flight: dist / speed });
      a.faceTowards(R.root.position, true); a.play('point', 0.1); setTimeout(() => a.play('idle', 0.3), 600);
    };
    const update = dt => {
      if (st.over) return;
      st.t += dt; st.inv = Math.max(0, st.inv - dt); st.catchT = Math.max(0, st.catchT - dt); st.cool = Math.max(0, st.cool - dt);
      if (S.any(' ', 'enter', 'j')) tryCatch();
      // 리암 이동 (카메라 기준: 위 = 화면 안쪽)
      const k = S.stick(); const sp = 4.4;
      const p = R.root.position; const ox = p.x, oz = p.z;
      p.x = clamp(p.x + k.x * sp * dt, C.x - HX + 0.3, C.x + HX - 0.3); p.z = clamp(p.z - k.y * sp * dt, C.z - HZ + 0.3, C.z + HZ - 0.3);
      st.vel = V3((p.x - ox) / Math.max(dt, 1e-3), 0, (p.z - oz) / Math.max(dt, 1e-3));
      if (Math.hypot(k.x, k.y) > 0.1) { R.turnGoal = Math.atan2(k.x, -k.y); if (st.catchT <= 0) R.play('run', 0.15, 1, 1.25); } else if (st.catchT <= 0 && (R.state === 'run' || R.state === 'walk')) R.play('idle', 0.2);
      for (const a of T) a.faceTowards(p);
      // 던지기
      st.next -= dt;
      if (st.next <= 0) { const a = pick(T); throwBall(a); if (st.t > 20 && Math.random() < 0.2) setTimeout(() => !st.over && throwBall(pick(T.filter(x => x !== a))), 380); st.next = Math.max(1.25, 2.0 - st.t * 0.02) * rnd(0.9, 1.15); tgt.material.opacity = 0.9; }
      tgt.position.x = p.x; tgt.position.z = p.z; tgt.material.opacity = Math.max(0, tgt.material.opacity - dt * 0.9);
      // 공
      const body = p.clone().add(V3(0, 0.95, 0));
      for (const b of st.balls) {
        b.life += dt;
        if (b.live) {
          b.p.addScaledVector(b.v, dt); b.p.y += Math.sin(Math.min(1, b.life / b.flight) * Math.PI) * dt * b.wind;
          const dist = b.p.distanceTo(body);
          if (st.catchT > 0 && dist < 1.45) { b.live = false; b.caught = true; st.catches++; sfx('good'); P.add(body.clone().add(V3(0, 0.8, 0)), '받았다!', '#69f0ae'); b.v = b.a.root.position.clone().add(V3(0, 1.3, 0)).sub(b.p).normalize().multiplyScalar(9); }
          else if (dist < 0.42) { b.live = false; if (st.inv <= 0) { st.hearts--; st.inv = 1.6; sfx('bad'); S.shake = 8; R.play('sad', 0.1); setTimeout(() => R.state === 'sad' && R.play('idle', 0.3), 500); P.add(body.clone().add(V3(0, 0.8, 0)), '아웃 -1', '#ff8a80'); } b.v.multiplyScalar(-0.35); b.v.y = 2.5; }
          else if (b.life > b.flight + 1.2) b.live = false;
        } else { if (!b.caught) { b.v.y -= 9.8 * dt; if (b.p.y < 0.11) { b.p.y = 0.11; b.v.y *= -0.5; b.v.x *= 0.8; b.v.z *= 0.8; } } b.p.addScaledVector(b.v, dt); }
        b.m.position.copy(b.p); b.m.rotation.x += dt * 9;
      }
      for (let i = st.balls.length - 1; i >= 0; i--) if (st.balls[i].life > 4) { scene.remove(st.balls[i].m); st.balls.splice(i, 1); }
      // 무적 시간 깜빡임
      R.root.visible = st.inv <= 0 || Math.floor(st.inv * 10) % 2 === 0;
      S.cam(camPos(), camLook(), 1 - Math.pow(0.02, dt));
      if (st.hearts <= 0) { st.over = true; S.end('over'); }
      if (st.t >= DUR) { st.over = true; S.end('win'); }
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '체육 시간 피구', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 받기 ${st.catches || 0}`);
      g.font = '22px sans-serif'; for (let i = 0; i < MAXH; i++) { g.fillStyle = i < st.hearts ? '#ff5252' : 'rgba(255,255,255,.25)'; g.fillText('♥', 22 + i * 26, 78); }
      // 날아오는 공 표시 (화면 밖 공 방향 화살표 대신 공 위 작은 점)
      for (const b of st.balls || []) if (b.live) { const q = S.screen(b.p); g.strokeStyle = 'rgba(255,82,82,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, 14, 0, 7); g.stroke(); }
      P.draw(g, S, dt);
      const b = btn(); g.fillStyle = st.catchT > 0 ? 'rgba(105,240,174,.75)' : st.cool > 0 ? 'rgba(255,255,255,.18)' : 'rgba(8,14,22,.55)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
      g.strokeStyle = '#69f0ae'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff'; g.font = '900 17px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('잡기', b.x, b.y + 1); g.font = '600 11px "Noto Sans KR",sans-serif'; g.fillText(S.mobile ? '' : 'Space', b.x, b.y + 20); g.textAlign = 'left';
      S.drawStick(g);
    };
    reset(); S.cam(camPos(), camLook(), 1);
    await S.panel(introHtml({ tag: '1장 · 액션', title: '체육 시간 피구', mobile: S.mobile,
      story: '6교시 체육은 피구. 리암은 처음 해 보는 놀이예요. 날아오는 공을 피하고, 가까이 왔을 때 딱 맞춰 받아 보세요!',
      rules: ['30초 동안 버티면 성공 (하트 4개) · 아웃돼도 18초 넘게 버티면 통과', '공이 몸 가까이 왔을 때 <b>잡기</b>를 누르면 받아요', '★★★: 끝까지 버티고 하트 2개 이상 남기거나, 공을 2번 이상 받기'],
      kb: '방향키·WASD 이동 · Space 잡기', touch: '화면 왼쪽을 끌어 이동 · 오른쪽 아래 [잡기]' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.catches = Math.max(st.catches, 3); st.t = DUR; } };
      await S.countdown(draw);
      const res = await S.loop(update, draw);
      st.balls.forEach(b => scene.remove(b.m)); st.balls = []; R.root.visible = true;
      const stars = res === 'over' ? (st.t >= PASS_T ? 2 : 1) : (st.hearts >= 2 || st.catches >= 2) ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'over' ? (stars >= 2 ? `아웃! 그래도 ${Math.floor(st.t)}초나 버텼어요` : '아웃! 다시 해 볼까요?') : '끝까지 살아남았다!', lines: [`남은 하트 <b>${Math.max(0, st.hearts)}</b> · 받은 공 <b>${st.catches}</b>번`, '★★★: 끝까지 버티고 하트 2개 이상 남기거나, 공을 2번 이상 받기'] }));
      if (again === 1) { objs.forEach(o => scene.remove(o)); S.finish(); resolve({ stars, hearts: st.hearts, catches: st.catches }); return; }
    }
  });
}
