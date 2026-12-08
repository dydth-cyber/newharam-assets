// 리암 5장 액션 미니게임 「광장 빠져나가기」 — 소집 명령이 떨어진 광장(3D)에서 넥서스 감시 드론의 탐조등을 피해 호소문 전단을 챙기고 골목으로 빠져나가기
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { makeDrone } from './mg_drone.js';
import { prop, loadProps } from './props.js';
import { sfx } from './ui.js';

const LIMIT = 120, SR = 2.3;
export function playStealth(d, { start, exit, packs }) {
  return new Promise(async resolve => {
    await loadProps();
    const S = arena(d, 'stealth'); const P = pops();
    const E = d.E, R = d.cast.riam, scene = E.scene;
    const root = new THREE.Group(); scene.add(root);
    // 전단 묶음
    const items = packs.map(p => { const g = new THREE.Group(); g.position.copy(p); root.add(g); prop(g, 'Box_A', 0, 0, { hgt: 0.36 });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ color: 0xfff8e1 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.37; g.add(sheet);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.8, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03; g.add(halo); return { g, halo, got: false }; });
    const exitRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 36), new THREE.MeshBasicMaterial({ color: 0x40c4ff, transparent: true, opacity: 0.0, depthWrite: false })); exitRing.rotation.x = -Math.PI / 2; exitRing.position.set(exit.x, 0.04, exit.z); root.add(exitRing);
    // 감시 드론: 경로 함수 + 탐조등 원
    const PATHS = [
      t => V3(Math.cos(t * 0.42) * 7.5, 0, 4 + Math.sin(t * 0.42) * 6),
      t => V3(Math.sin(t * 0.3) * 19, 0, -3.5),
      t => V3(-12 + Math.sin(t * 0.37 + 1) * 8, 0, 9 + Math.cos(t * 0.55) * 4),
      t => V3(12 + Math.cos(t * 0.33) * 7, 0, 2 + Math.sin(t * 0.66) * 7),
    ];
    const drones = PATHS.map(fn => { const D = makeDrone(); D.g.scale.setScalar(0.5); D.g.traverse(o => { if (o.isSpotLight || (o.isMesh && o.geometry.type === 'ConeGeometry')) o.visible = false; }); root.add(D.g);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(SR, 36), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.32, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; root.add(disc);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(SR, 5.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); root.add(beam);
      return { D, disc, beam, fn, off: Math.random() * 20 }; });
    const st = {};
    const reset = () => { Object.assign(st, { t: 0, meter: 0, peak: 0, got: 0, spotted: 0 }); items.forEach(i => { i.got = false; i.g.visible = true; }); R.root.position.copy(start); R.root.visible = true; R.play('idle'); };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const update = dt => {
      st.t += dt;
      const k = S.stick(), p = R.root.position, sp = 4.0;
      if (Math.hypot(k.x, k.y) > 0.1) { p.x += k.x * sp * dt; p.z -= k.y * sp * dt; E.collide(p); R.turnGoal = Math.atan2(k.x, -k.y); R.play('run', 0.15, 1, 1.15); } else if (R.state === 'run') R.play('idle', 0.2);
      // 드론
      let inLight = false;
      for (const dr of drones) { const q = dr.fn(st.t + dr.off); const prev = dr.D.g.position.clone(); dr.D.g.position.set(q.x, 5.4, q.z); dr.D.g.lookAt(q.x + (q.x - prev.x) * 10, 5.4, q.z + (q.z - prev.z) * 10); dr.D.props.forEach(b => b.rotation.y += dt * 40);
        dr.disc.position.set(q.x, 0.05, q.z); dr.beam.position.set(q.x, 2.7, q.z);
        if (Math.hypot(p.x - q.x, p.z - q.z) < SR) inLight = true; }
      if (inLight) { if (st.meter < 1) { sfx('bad'); st.spotted++; } st.meter = Math.min(100, st.meter + dt * 55); } else st.meter = Math.max(0, st.meter - dt * 22);
      st.peak = Math.max(st.peak, st.meter); drones.forEach(dr => dr.disc.material.color.setHex(inLight && Math.hypot(p.x - dr.disc.position.x, p.z - dr.disc.position.z) < SR ? 0xff5252 : 0xfff3b0));
      // 전단
      for (const it of items) { it.halo.rotation.z += dt; if (!it.got && Math.hypot(p.x - it.g.position.x, p.z - it.g.position.z) < 0.8) { it.got = true; it.g.visible = false; st.got++; sfx('ok'); P.add(it.g.position.clone().add(V3(0, 1.6, 0)), `전단 ${st.got}/${items.length}`, '#69f0ae'); } }
      exitRing.material.opacity = st.got >= items.length ? 0.6 + Math.sin(st.t * 5) * 0.3 : 0;
      if (st.got >= items.length && Math.hypot(p.x - exit.x, p.z - exit.z) < 1.4) { S.end('win'); return; }
      if (st.meter >= 100) { S.end('caught'); return; }
      if (st.t >= LIMIT) { S.end('time'); return; }
      S.cam(V3(p.x, 8.6, p.z + 6.6), V3(p.x, 0, p.z - 1.0), 1 - Math.pow(0.02, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '광장 빠져나가기', `전단 ${st.got || 0}/${items.length} · 남은 ${Math.max(0, Math.ceil(LIMIT - (st.t || 0)))}초`);
      const bw = Math.min(W - 40, 260); g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(20, 64, bw, 12); g.fillStyle = st.meter > 60 ? '#ff5252' : '#ffd54f'; g.fillRect(20, 64, bw * (st.meter || 0) / 100, 12);
      g.fillStyle = '#fff'; g.font = '800 12px "Noto Sans KR",sans-serif'; g.fillText('들킴 게이지 (탐조등 안에 있으면 올라가요)', 22, 92);
      // 다음 목표 화살표
      const tgt = items.find(i => !i.got)?.g.position || exit; const q = S.screen(tgt.clone().add(V3(0, 0.5, 0)));
      if (q.z < 1 && q.x > 0 && q.x < W && q.y > 0 && q.y < H) { g.fillStyle = st.got >= items.length ? '#40c4ff' : '#69f0ae'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(st.got >= items.length ? '▼ 골목 입구' : '▼ 전단', q.x, q.y - 26); g.textAlign = 'left'; }
      else { const c = S.screen(R.root.position); const a = Math.atan2(q.y - c.y, q.x - c.x) * (q.z > 1 ? -1 : 1); const ax = W / 2 + Math.cos(a) * Math.min(W, H) * 0.36, ay = H / 2 + Math.sin(a) * Math.min(W, H) * 0.36; g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = 'rgba(105,240,174,.9)'; g.beginPath(); g.moveTo(16, 0); g.lineTo(-8, -10); g.lineTo(-8, 10); g.fill(); g.restore(); }
      P.draw(g, S, dt); S.drawStick(g);
    };
    reset(); S.cam(V3(start.x, 8.6, start.z + 6.6), V3(start.x, 0, start.z - 1.0), 1);
    await S.panel(introHtml({ tag: '5장 · 액션', title: '광장 빠져나가기', mobile: S.mobile,
      story: '소집 명령이 떨어지자 넥서스 감시 드론이 광장 위를 돌며 탐조등으로 로봇을 찾기 시작했어요. 토니가 광장 곳곳에 내려놓은 호소문 전단 8묶음을 모두 챙겨, 들키지 않게 남서쪽 골목 입구로 빠져나가요!',
      rules: ['탐조등(밝은 원) 안에 있으면 들킴 게이지가 올라가요 — 가득 차면 실패', '초록 고리의 전단 8묶음을 모두 줍고 파란 고리(골목 입구)로', '120초 안에 · ★★★: 들킴 게이지를 60% 넘기지 않기'],
      kb: '방향키·WASD 이동', touch: '화면 아무 곳이나 끌어서 이동' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.got = items.length; items.forEach(i => { i.got = true; i.g.visible = false; }); R.root.position.set(exit.x, 0, exit.z); } };
      await S.countdown(draw);
      const res = await S.loop(update, draw);
      R.play('idle', 0.2);
      const stars = res !== 'win' ? 1 : st.peak < 60 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'win' ? '골목으로 빠져나왔다!' : res === 'caught' ? '드론에게 들켰어요' : '시간이 다 됐어요', lines: [`전단 <b>${st.got}</b>/${items.length} · 가장 높았던 들킴 게이지 <b>${Math.round(st.peak)}%</b>`, '★★★: 들킴 게이지 60% 미만으로 빠져나가기'] }));
      if (again === 1) { scene.remove(root); S.finish(); resolve({ stars, peak: Math.round(st.peak) }); return; }
    }
  });
}
