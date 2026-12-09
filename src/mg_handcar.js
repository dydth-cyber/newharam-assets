// 토니 3장 액션 (갈림길 ② 휴먼 퍼스트 아지트) 「폐선 터널 탈출 — 핸드카」
// 경비 로봇의 손전등이 뒤쫓아 온다! 펌프를 번갈아 눌러 속도를 내고, 세 갈래 선로를 옮겨 타며 잔해를 피해 400m 밖 출구까지.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3 } from './arena3d.js';
import { sfx } from './ui.js';

const GOAL = 400, LANES = [-1.7, 0, 1.7], SEG = 4, NSEG = 18;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });

export function playHandcar(d) {
  return new Promise(async resolve => {
    const S = arena(d, 'handcar'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); root.position.set(0, -40, 0); E.map.group.add(root);
    const amb = new THREE.HemisphereLight(0x7a8aa0, 0x1a1410, 0.5); root.add(amb);
    // 터널 조각(반원 아치 + 바닥 + 세 줄 선로) — 앞으로 흘러가며 재활용
    const segs = [];
    const archG = new THREE.CylinderGeometry(3.6, 3.6, SEG, 18, 1, true, -Math.PI / 2, Math.PI);
    const archM = M(0x55595a, { side: THREE.BackSide }); const floorM = M(0x2b2826); const sleeperM = M(0x4e3b2a); const railM = M(0x9a9a9a, { metalness: 0.8, roughness: 0.35 });
    for (let i = 0; i < NSEG; i++) {
      const g = new THREE.Group();
      const a = new THREE.Mesh(archG, archM); a.rotation.x = -Math.PI / 2; a.position.y = 0.2; a.rotation.z = 0; g.add(a);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(7.2, SEG), floorM); f.rotation.x = -Math.PI / 2; g.add(f);
      for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 0.24), sleeperM); s.position.set(0, 0.04, -SEG / 2 + k * SEG / 3 + 0.6); g.add(s); }
      for (const x of LANES) for (const dx of [-0.5, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, SEG), railM); r.position.set(x + dx, 0.12, 0); g.add(r); }
      if (i % 3 === 0) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc46b })); lamp.position.set(i % 2 ? 3.1 : -3.1, 2.6, 0); g.add(lamp); const pl = new THREE.PointLight(0xffb85c, 3.5, 10, 1.6); pl.position.copy(lamp.position); pl.position.x *= 0.85; g.add(pl); }
      if (i % 4 === 2) { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, SEG, 8), M(0x6d4c41, { metalness: 0.5 })); pipe.rotation.x = Math.PI / 2; pipe.position.set(-3.2, 1.6, 0); g.add(pipe); }
      g.position.z = -i * SEG + SEG; root.add(g); segs.push(g);
    }
    // 핸드카 + 토니(뒷모습 실루엣 대신 간단한 레버 흔들림)
    const car = new THREE.Group(); root.add(car);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 2.0), M(0x6d4c2f)); deck.position.y = 0.42; car.add(deck);
    const wheels = []; for (const x of [-0.5, 0.5]) for (const z of [-0.7, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), M(0x333333, { metalness: 0.7 })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.3, z); car.add(w); wheels.push(w); }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), M(0x8d6e63)); post.position.y = 0.85; car.add(post);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.09), M(0xbdbdbd, { metalness: 0.7 })); lever.position.y = 1.28; car.add(lever);
    const head = new THREE.SpotLight(0xfff2cc, 22, 26, 0.5, 0.6, 1.2); head.position.set(0, 1.0, -1.0); head.target.position.set(0, 0, -12); car.add(head, head.target);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2cc })); bulb.position.set(0, 1.0, -1.02); car.add(bulb);
    // 뒤쫓는 경비 로봇 손전등
    const chaser = new THREE.Group(); root.add(chaser);
    for (const x of [-0.8, 0.8]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff5252 })); b.position.set(x, 1.3, 0); chaser.add(b); }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a80, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })); cone.rotation.x = Math.PI / 2; cone.position.set(0, 1.2, -4.5); chaser.add(cone);
    const red = new THREE.PointLight(0xff3d3d, 8, 14, 1.4); red.position.set(0, 1.6, 0); chaser.add(red);
    // 장애물
    const OBS = [
      () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.25, 0.45)), M(0x7a7470)); r.position.set(rnd(-0.5, 0.5), 0.3, rnd(-0.3, 0.3)); g.add(r); } return g; },
      () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.2), M(0xfdd835)); b.position.y = 0.6; g.add(b); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.22), M(0x111111)); s.position.set(-0.45 + i * 0.45, 0.6, 0.01); s.rotation.z = 0.5; g.add(s); } return g; },
      () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.4), M(0x5d4037)); c.position.y = 0.5; g.add(c); return g; },
    ];
    const st = {};
    const reset = () => { (st.obs || []).forEach(o => root.remove(o.m)); Object.assign(st, { t: 0, v: 0, dist: 0, gap: 26, lane: 1, lx: 0, hits: 0, obs: [], nextObs: 30, pumpSide: 0, lever: 0, caught: false, stun: 0 }); };
    const pump = side => {
      if (st.stun > 0) return;
      const alt = side !== st.pumpSide; st.pumpSide = side;
      st.v = Math.min(16, st.v + (alt ? 1.25 : 0.45)); st.lever = side ? 0.45 : -0.45; sfx('tick');
    };
    const lane = k => { const n = Math.max(0, Math.min(2, st.lane + k)); if (n !== st.lane) { st.lane = n; sfx('tick'); } };
    S.onDown = p => { if (p.x < S.W * 0.3) lane(-1); else if (p.x > S.W * 0.7) lane(1); else pump(p.y < S.H * 0.6 ? 0 : 1); };
    const chaseV = () => st.t < 2.5 ? 0 : 5.2 + st.t * 0.065;
    const update = dt => {
      st.t += dt;
      if (S.hit('arrowleft') || S.hit('a')) lane(-1); if (S.hit('arrowright') || S.hit('d')) lane(1);
      if (S.hit(' ')) pump(st.pumpSide ? 0 : 1);
      if (S.hit('arrowup') || S.hit('w')) pump(0);
      if (S.hit('arrowdown') || S.hit('s')) pump(1);
      st.stun = Math.max(0, st.stun - dt);
      st.v = Math.max(0, st.v - dt * (1.6 + st.v * 0.08));
      st.dist += st.v * dt; st.gap += (st.v - chaseV()) * dt;
      st.lx += (LANES[st.lane] - st.lx) * Math.min(1, dt * 10); car.position.x = st.lx;
      st.lever *= Math.pow(0.02, dt); lever.rotation.z = st.lever; wheels.forEach(w => w.rotation.x -= st.v * dt / 0.22);
      for (const g of segs) { g.position.z += st.v * dt; if (g.position.z > SEG * 2) g.position.z -= NSEG * SEG; }
      // 장애물 생성: 한 줄에 1~2개(항상 한 줄은 비움)
      st.nextObs -= st.v * dt;
      if (st.nextObs <= 0 && st.dist < GOAL - 30) {
        const free = Math.floor(Math.random() * 3); const two = st.t > 15 && Math.random() < 0.55;
        const lanes = [0, 1, 2].filter(l => l !== free).sort(() => Math.random() - 0.5).slice(0, two ? 2 : 1);
        for (const l of lanes) { const m = pick(OBS)(); m.position.set(LANES[l], 0, -60); root.add(m); st.obs.push({ m, l, hit: false }); }
        st.nextObs = Math.max(9, 18 - st.t * 0.12) * rnd(0.85, 1.2);
      }
      for (const o of st.obs) {
        o.m.position.z += st.v * dt;
        if (!o.hit && o.l === st.lane && o.m.position.z > -1.2 && o.m.position.z < 1.0) { o.hit = true; st.hits++; st.v = 0; st.stun = 0.6; st.gap -= 4; S.shake = 12; sfx('bad'); P.add(root.position.clone().add(V3(st.lx, 2.0, -1)), '쾅! 잔해에 걸렸다', '#ff8a80'); }
      }
      for (let i = st.obs.length - 1; i >= 0; i--) if (st.obs[i].m.position.z > 8) { root.remove(st.obs[i].m); st.obs.splice(i, 1); }
      chaser.position.set(0, 0, Math.min(30, 2 + st.gap)); red.intensity = 8 + Math.max(0, 14 - st.gap) * 1.2;
      if (st.gap <= 0) { st.caught = true; S.end('caught'); }
      if (st.dist >= GOAL) S.end('goal');
      S.cam(root.position.clone().add(V3(st.lx * 0.6, 3.0, 5.2)), root.position.clone().add(V3(st.lx * 0.5, 0.8, -7)), Math.min(1, dt * 6));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '폐선 터널 탈출', `${Math.min(GOAL, Math.floor(st.dist || 0))} / ${GOAL}m`);
      // 추격 거리 막대
      const bw = Math.min(260, W * 0.4), gp = Math.max(0, Math.min(1, (st.gap || 0) / 30));
      g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(16, 62, bw + 8, 26); g.fillStyle = gp < 0.3 ? '#ff5252' : gp < 0.6 ? '#ffb74d' : '#81c784'; g.fillRect(20, 66, bw * gp, 18);
      g.fillStyle = '#fff'; g.font = '800 13px "Noto Sans KR",sans-serif'; g.textBaseline = 'middle'; g.fillText(`경비 로봇과의 거리 ${Math.max(0, Math.round(st.gap || 0))}m`, 26, 75);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(`속도 ${'▮'.repeat(Math.round((st.v || 0) / 2))}`, 20, 100);
      if (S.mobile) { g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.fillText('◀', W * 0.12, H * 0.8); g.fillText('▶', W * 0.88, H * 0.8); g.font = '800 15px "Noto Sans KR",sans-serif'; g.fillText('가운데 위·아래 번갈아 눌러 펌프', W / 2, H - 22); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (st.stun > 0) { g.fillStyle = 'rgba(255,82,82,.18)'; g.fillRect(0, 0, W, H); }
      P.draw(g, S, dt);
    };
    reset();
    S.cam(root.position.clone().add(V3(0, 3.0, 5.2)), root.position.clone().add(V3(0, 0.8, -7)), 1);
    window.__ARC = { win: () => { st.dist = GOAL; st.hits = 0; } };
    await S.panel(introHtml({ tag: '3장 · 액션', title: '폐선 터널 탈출', mobile: S.mobile,
      story: '"경비 로봇이다! 도면을 들고 튀어!" 아지트 뒤편 폐선으로 핸드카가 미끄러진다. 뒤에서 빨간 불빛이 따라온다.',
      rules: ['펌프를 <b>위·아래 번갈아</b> 눌러야 빨라져요 (같은 쪽만 누르면 느려요)', '◀ ▶ 로 선로를 옮겨 타며 잔해를 피해요 · 부딪히면 멈추고 거리가 줄어요', '경비 로봇에게 따라잡히기 전에 400m · ★★: 도착 · ★★★: 도착 + 부딪힘 1번 이하'],
      kb: '↑·↓ 번갈아(또는 스페이스 연타): 펌프 · ←→: 선로 바꾸기', touch: '가운데 위·아래 번갈아 눌러 펌프 · 왼쪽/오른쪽 눌러 선로 바꾸기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.caught ? 1 : st.hits <= 1 ? 3 : 2;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: st.caught ? '붙잡힐 뻔했다! 다시!' : '터널을 빠져나왔다', lines: [`달린 거리 <b>${Math.floor(Math.min(GOAL, st.dist))}</b>m · 부딪힘 <b>${st.hits}</b>번`, '★★: 400m 도착 · ★★★: 도착 + 부딪힘 1번 이하'] }));
      if (again === 1) { root.parent?.remove(root); S.finish(); resolve({ stars }); return; }
    }
  });
}
