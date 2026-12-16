// 리암 2장 액션 미니게임 「골목 달리기 시합」 — 옛 주거구역 큰길(3D)을 올리비아와 왕복 경주: 차선 바꾸기·점프로 장애물 피하고 배터리 줍기
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp, lerp } from './arena3d.js';
import { prop, loadProps } from './props.js';
import { sfx } from './ui.js';

const X0 = -33, X1 = 33, LANE = 1.6, ZC = -0.6;
function battery() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.35, metalness: 0.3, emissive: 0x1b5e20, emissiveIntensity: 0.6 })); g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: 0.9, roughness: 0.25 })); cap.position.y = 0.2; g.add(cap);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), cap.material); tip.position.y = 0.27; g.add(tip);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.06, 16), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); band.position.y = -0.05; g.add(band);
  g.rotation.z = 0.35; return g;
}
export function playAlleyRun(d) {
  return new Promise(async resolve => {
    await loadProps();
    const S = arena(d, 'alleyrun'); const P = pops();
    const E = d.E, R = d.cast.riam, O = d.cast.olivia, scene = E.scene;
    // 큰길에 선 차는 경주 동안 잠시 숨김
    const hidden = []; const bx = new THREE.Box3();
    const scan = grp => { for (const c of grp.children) { if (!c.visible) continue; bx.setFromObject(c); if (bx.isEmpty()) continue; const sx = bx.max.x - bx.min.x, sy = bx.max.y - bx.min.y;
      if (sx > 14) { if (c.children.length && !c.isMesh) scan(c); continue; }
      if (sy > 0.3 && bx.min.z > -3.7 && bx.max.z < 3.7 && bx.max.x > X0 - 8 && bx.min.x < X1 + 8) { c.visible = false; hidden.push(c); } } };
    scan(E.map.group);
    const root = new THREE.Group(); scene.add(root);
    const st = {};
    const lz = (i, dir) => ZC * dir + i * LANE * dir; // 화면 기준 차선 → 실제 z
    const build = () => {
      root.clear(); st.obs = []; st.bats = [];
      for (const leg of [0, 1]) {
        const dir = leg ? -1 : 1;
        for (let k = 0; k < 9; k++) {
          const along = 8 + k * 6.2 + rnd(-1, 1), x = dir > 0 ? X0 + along : X1 - along;
          const lane = pick([-1, 0, 1]), low = Math.random() < 0.4;
          const name = low ? pick(['Pallet_Small', 'crate']) : pick(['trash_A', 'trash_B']);
          const o = prop(root, name, x, lz(lane, dir), { hgt: low ? 0.42 : 1.0, ry: rnd(0, 3) }); if (!o) continue;
          st.obs.push({ o, leg, lane, x, low });
          const fl = pick([-1, 0, 1].filter(l => l !== lane));
          if (k % 2 === 0) for (let j = 0; j < 3; j++) { const b = battery(); const bx = x + dir * (2.2 + j * 0.9); b.position.set(bx, 0.55, lz(fl, dir)); root.add(b); st.bats.push({ b, leg, lane: fl, x: bx, got: false }); }
        }
      }
    };
    const reset = () => {
      build();
      Object.assign(st, { t: 0, leg: 0, dir: 1, lane: 0, lzCur: lz(0, 1), x: X0, jy: 0, vy: 0, stun: 0, bats: st.bats, got: 0, hits: 0, ox: X0, oz: 2.6, oleg: 0, done: false, odone: false, otime: 0, ltime: 0 });
      R.root.position.set(X0, 0, st.lzCur); R.root.rotation.y = Math.PI / 2; O.root.position.set(X0, 0, 2.6); O.root.rotation.y = Math.PI / 2; R.play('run'); O.play('run');
    };
    const camFor = () => { const p = R.root.position; return [V3(p.x - st.dir * 5.4, 2.7, ZC * st.dir + 0.4 * st.dir), V3(p.x + st.dir * 6, 1.0, ZC * st.dir)]; };
    const move = k => { const n = clamp(st.lane + k, -1, 1); if (n !== st.lane) { st.lane = n; sfx('tick'); } };
    const jump = () => { if (st.jy <= 0.001 && st.stun <= 0) { st.vy = 6.4; sfx('whoosh'); } };
    S.onUp = t => { const dx = t.x - t.x0, dy = t.y - t.y0; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) return move(dx > 0 ? 1 : -1); if (dy < -36) return jump();
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) { if (t.x < S.W * 0.3) move(-1); else if (t.x > S.W * 0.7) move(1); else jump(); } };
    const update = dt => {
      st.t += dt;
      if (S.any('arrowleft', 'a')) move(-1); if (S.any('arrowright', 'd')) move(1); if (S.any('arrowup', 'w', ' ')) jump();
      // 올리비아: 일정한 빠르기로 왕복
      if (!st.odone) { const ov = 5.9 + Math.sin(st.t * 0.7) * 0.25; st.ox += (st.oleg ? -1 : 1) * ov * dt; if (!st.oleg && st.ox >= X1) { st.oleg = 1; st.ox = X1; } if (st.oleg && st.ox <= X0) { st.odone = true; st.otime = st.t; O.play('wave', 0.2); } }
      st.oz = lerp(st.oz, 2.6 * (st.oleg ? -1 : 1), 1 - Math.pow(0.05, dt)); O.root.position.set(st.ox, 0, st.oz); if (!st.odone) O.turnGoal = st.oleg ? -Math.PI / 2 : Math.PI / 2;
      // 리암
      st.stun = Math.max(0, st.stun - dt);
      const v = st.stun > 0 ? 2.2 : 7.7;
      st.x += st.dir * v * dt; st.lzCur = lerp(st.lzCur, lz(st.lane, st.dir), 1 - Math.pow(0.0004, dt));
      st.vy -= 18 * dt; st.jy = Math.max(0, st.jy + st.vy * dt); if (st.jy === 0) st.vy = Math.max(st.vy, 0);
      R.root.position.set(st.x, st.jy, st.lzCur); R.turnGoal = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (st.leg === 0 && st.x >= X1) { st.leg = 1; st.dir = -1; st.x = X1; sfx('up'); P.add(R.root.position.clone().add(V3(0, 2.2, 0)), '반환점!', '#ffd54f'); }
      if (st.leg === 1 && st.x <= X0) { st.ltime = st.t; S.end(st.odone ? 'lose' : 'win'); return; }
      // 충돌
      for (const ob of st.obs) { if (ob.leg !== st.leg || ob.hit) continue; if (Math.abs(ob.x - st.x) < 0.5 && ob.lane === st.lane && !(ob.low && st.jy > 0.35)) { ob.hit = true; st.hits++; st.stun = 0.9; sfx('bad'); S.shake = 7; P.add(R.root.position.clone().add(V3(0, 2, 0)), '쿵!', '#ff8a80'); } }
      for (const b of st.bats) { b.b.rotation.y += dt * 3; if (b.got || b.leg !== st.leg) continue; if (Math.abs(b.x - st.x) < 0.55 && b.lane === st.lane && st.jy < 1.0) { b.got = true; b.b.visible = false; st.got++; sfx('ok'); P.add(b.b.position.clone().add(V3(0, 1, 0)), '+1', '#69f0ae'); } }
      const [cp, cl] = camFor(); S.cam(cp, cl, 1 - Math.pow(st.t < 0.1 ? 0 : 0.01, dt));
      // 카메라와 리암 사이에 낀 장애물(이미 지나친 것)은 잠깐 숨겨 화면을 가리지 않게
      const camX = E.camera.position.x;
      for (const ob of st.obs) { const behind = (ob.x - st.x) * st.dir < -0.6 && (ob.x - camX) * st.dir > -1.5; ob.o.visible = !behind; }
    };
    let lastT = performance.now();
    const total = (X1 - X0) * 2;
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '골목 달리기 시합', `배터리 ${st.got || 0}개`);
      // 진행 막대: 리암·올리비아
      const prog = (leg, x) => (leg ? (X1 - X0) + (X1 - x) : (x - X0)) / total;
      const bx = 20, by = 66, bw = Math.min(W - 40, 520); g.fillStyle = 'rgba(8,14,22,.55)'; g.fillRect(bx, by, bw, 10);
      g.fillStyle = '#ff8a65'; g.fillRect(bx + bw * clamp(prog(st.oleg, st.ox), 0, 1) - 3, by - 4, 6, 18); g.fillStyle = '#4fc3f7'; g.fillRect(bx + bw * clamp(prog(st.leg, st.x), 0, 1) - 3, by - 4, 6, 18);
      g.font = '700 12px "Noto Sans KR",sans-serif'; g.fillStyle = '#4fc3f7'; g.fillText('리암', bx, by + 28); g.fillStyle = '#ff8a65'; g.fillText('올리비아', bx + 40, by + 28);
      P.draw(g, S, dt);
      if (S.mobile) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, H * 0.55, W * 0.3, H * 0.45); g.fillRect(W * 0.7, H * 0.55, W * 0.3, H * 0.45); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.fillText('◀', W * 0.15, H * 0.82); g.fillText('▶', W * 0.85, H * 0.82); g.font = '700 13px "Noto Sans KR",sans-serif'; g.fillText('가운데 톡: 점프', W / 2, H - 18); g.textAlign = 'left'; }
    };
    reset(); { const [cp, cl] = camFor(); S.cam(cp, cl, 1); }
    await S.panel(introHtml({ tag: '2장 · 액션', title: '골목 달리기 시합', mobile: S.mobile,
      story: '"수리점까지 누가 먼저 갔다 오나 내기!" 올리비아가 먼저 뛰어나갔어요. 큰길 끝까지 갔다가 돌아오는 왕복 경주예요. 정전에 대비해 길에 떨어진 배터리도 주워요.',
      rules: ['큰길 끝 반환점을 돌아 출발점으로 먼저 돌아오면 승리', '쓰레기통은 차선을 바꿔 피하고, 낮은 나무 상자·팔레트는 점프!', '★★★: 이기고 배터리 12개 이상'],
      kb: '←→ 차선 바꾸기 · ↑ 또는 Space 점프', touch: '화면 왼쪽·오른쪽 톡(또는 밀기): 차선 · 가운데 톡(위로 밀기): 점프' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.got = 14; st.leg = 1; st.x = X0 + 0.01; st.dir = -1; st.ox = X1; st.oleg = 1; } };
      await S.countdown(draw);
      const res = await S.loop(update, draw);
      R.play('idle', 0.3); O.play('idle', 0.3);
      const stars = res === 'lose' ? 1 : st.got >= 12 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'lose' ? '올리비아가 먼저 도착했어요' : '리암 승리!', lines: [`부딪힌 횟수 <b>${st.hits}</b> · 주운 배터리 <b>${st.got}</b>개`, '★★★: 이기고 배터리 12개 이상'] }));
      if (again === 1) { scene.remove(root); hidden.forEach(o => o.visible = true); S.finish(); resolve({ stars, batteries: st.got, hits: st.hits }); return; }
    }
  });
}
