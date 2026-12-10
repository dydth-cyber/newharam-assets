// 토니 7장 액션 (🗺 기록 보관소 갈래) 「파쇄 로봇보다 먼저」 — 본사 지하 4층 기록 보관소(3D)
// 경보와 함께 「기록 폐기 절차」가 시작됐다. 서가 사이 통로에 9년 전 수입 서류 상자가 하나씩 빛나면,
// 파쇄 로봇이 그 상자를 향해 움직인다. 로봇보다 먼저 달려가 상자를 챙긴다. 로봇에 부딪히면 잠깐 멈칫.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 90, TOTAL = 10, BOT_V = 2.5, RUN_V = 6.0;
const HZ = [-8.8, -5.0, -1.8, 2.2, 8.0], VX = [-13.5, 0.9, 13.0];
// 서류가 놓일 수 있는 구간 (가로 통로 위, 서가가 있는 x 범위)
const SPANS = [[-11.4, -2.4], [2.4, 10.4]];
const node = (r, c) => ({ x: VX[c], z: HZ[r], r, c });

function bfs(a, b) { // 격자 노드(r,c) 최단 경로
  const key = n => n.r * 3 + n.c, prev = new Map([[key(a), null]]), q = [a];
  while (q.length) { const n = q.shift(); if (n.r === b.r && n.c === b.c) break; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = n.r + dr, c = n.c + dc; if (r < 0 || r >= HZ.length || c < 0 || c >= VX.length) continue; const m = node(r, c); if (prev.has(key(m))) continue; prev.set(key(m), n); q.push(m); } }
  const path = []; let n = b; while (n) { path.unshift(V3(n.x, 0, n.z)); n = prev.get(key(n)); } return path;
}
function botMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0x546e7a, metalness: 0.6, roughness: 0.4 })); body.position.y = 0.5; g.add(body);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.05), new THREE.MeshBasicMaterial({ color: 0x111111 })); mouth.position.set(0, 0.7, 0.36); g.add(mouth);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.8 })); t.position.set(-0.24 + i * 0.12, 0.62, 0.37); g.add(t); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff1744 })); eye.position.set(0, 0.95, 0.2); g.add(eye);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x212121 })); w.rotation.z = Math.PI / 2; w.position.set(s * 0.42, 0.14, 0); g.add(w); }
  const warn = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 32), new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.03; g.add(warn);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function docMesh() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.42), new THREE.MeshStandardMaterial({ color: 0xc39b6b, roughness: 0.8 })); box.position.y = 0.19; g.add(box);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff })); tag.position.set(0, 0.22, 0.212); g.add(tag);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.2, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 2.1; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.92, 36), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const light = new THREE.PointLight(0xffd54f, 5, 5, 2); light.position.y = 1.2; g.add(light);
  g.userData = { beam, ring };
  return g;
}

export function playShred(d, { runner = 'tony' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'shred'); const P = pops(); const E = d.E;
    const root = new THREE.Group(); E.map.group.add(root);
    // 위에서 내려다보도록 천장을 잠시 숨김
    const tops = []; { const bb = new THREE.Box3(); E.map.group.traverse(o => { if (o.isMesh && o.visible) { bb.setFromObject(o); if (bb.min.y > 4.3 || o.material?.color?.getHex?.() === 0xffd36b) { o.visible = false; tops.push(o); } } }); }
    const T = d.cast[runner];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const bots = [botMesh(), botMesh()].map(m => { root.add(m); return { m, path: [], doc: null, wait: 0 }; });
    const docs = Array.from({ length: 3 }, () => { const m = docMesh(); m.visible = false; root.add(m); return { m, on: false }; });
    const red = new THREE.PointLight(0xff1744, 0, 30, 1.2); red.position.set(0, 4.2, 0); root.add(red); root.add(new THREE.HemisphereLight(0xd6e2ff, 0x2a2a2a, 0.9));
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, pos: V3(-13.4, 0, 8.0), heading: Math.PI / 2, saved: 0, lost: 0, spawned: 0, hits: 0, stun: 0, inv: 0, next: 1.2 });
      bots.forEach((b, i) => { const n = node(i ? 0 : 4, 2); b.m.position.set(n.x, 0, n.z); b.path = []; b.doc = null; b.wait = 0; });
      docs.forEach(x => { x.on = false; x.m.visible = false; });
      S.cam(V3(st.pos.x * 0.75, 17, st.pos.z * 0.7 + 4.4), V3(st.pos.x * 0.75, 0, st.pos.z * 0.7 - 0.4), 1); if (T) { T.root.position.copy(st.pos); T.root.rotation.y = st.heading; }
    };
    const nearestNode = p => { const ri = HZ.findIndex(z => Math.abs(p.z - z) < 0.3); if (ri >= 0) { let c = 0; VX.forEach((x, i) => { if (Math.abs(x - p.x) < Math.abs(VX[c] - p.x)) c = i; }); return node(ri, c); } const ci = VX.findIndex(x => Math.abs(p.x - x) < 0.3); if (ci >= 0) { let r = 0; HZ.forEach((z, i) => { if (Math.abs(z - p.z) < Math.abs(HZ[r] - p.z)) r = i; }); return node(r, ci); } let best = null, bd = 1e9; for (let r = 0; r < HZ.length; r++) for (let c = 0; c < VX.length; c++) { const dd = Math.hypot(VX[c] - p.x, HZ[r] - p.z); if (dd < bd) { bd = dd; best = node(r, c); } } return best; };
    const routeTo = (b, doc) => {
      if (Math.abs(b.m.position.z - doc.z) < 0.3) { b.path = [b.m.position.clone(), V3(doc.x, 0, doc.z)]; b.doc = doc; return; }
      const from = nearestNode(b.m.position), r = doc.r;
      const cands = [0, 1, 2].map(c => node(r, c)).sort((a, c) => Math.abs(a.x - doc.x) - Math.abs(c.x - doc.x)).slice(0, 2);
      let best = null, bl = 1e9;
      for (const end of cands) { const path = bfs(from, end); path.unshift(b.m.position.clone()); path.push(V3(doc.x, 0, doc.z)); let L = 0; for (let i = 1; i < path.length; i++) L += path[i].distanceTo(path[i - 1]); if (L < bl) { bl = L; best = path; } }
      b.path = best; b.doc = doc;
    };
    const spawnDoc = () => {
      const slot = docs.find(x => !x.on); if (!slot || st.spawned >= TOTAL) return false;
      // 토니와 너무 가깝지 않은 자리
      let x, z, r, tries = 0;
      do { r = Math.floor(Math.random() * 4); const sp = SPANS[Math.floor(Math.random() * 2)]; x = rnd(sp[0], sp[1]); z = HZ[r]; tries++; } while (tries < 20 && Math.hypot(x - st.pos.x, z - st.pos.z) < 7);
      Object.assign(slot, { on: true, x, z, r }); slot.m.position.set(x, 0, z); slot.m.visible = true; st.spawned++;
      // 가장 한가한 로봇이 그 상자로
      const b = bots.find(b => !b.doc) || null; if (b) { b.wait = 0.8; routeTo(b, slot); }
      sfx('warn'); P.add(V3(x, 2.4, z), '서류 상자!', '#ffea00');
      return true;
    };
    S.onDown = p => { S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; T?.play?.(a); } };
    const update = dt => {
      st.t += dt; st.inv = Math.max(0, st.inv - dt);
      if (st.win) { st.saved = 9; st.lost = 1; S.end('done'); return; }
      red.intensity = 6 + Math.sin(st.t * 6) * 5;
      const p = st.pos;
      if (st.stun > 0) { st.stun -= dt; setAnim('sad'); }
      else {
        const k = S.stick(), mag = Math.hypot(k.x, k.y);
        if (mag > 0.12) { st.heading = Math.atan2(k.x, -k.y); const v = RUN_V * Math.min(1, mag); p.x += (k.x / mag) * v * dt; p.z += (-k.y / mag) * v * dt; setAnim('run'); }
        else setAnim('idle');
      }
      E.collide(p, 0.35); p.x = clamp(p.x, -14.4, 14.4); p.z = clamp(p.z, -10.4, 10.4);
      if (T) { T.root.position.copy(p); T.root.rotation.y = st.heading; T.root.visible = st.inv <= 0 || Math.sin(st.t * 30) > -0.3; }
      // 상자 나오기
      st.next -= dt;
      if (st.next <= 0 && docs.filter(x => x.on).length < 2) { if (spawnDoc()) st.next = rnd(2.2, 3.4); }
      // 상자 줍기
      for (const x of docs) if (x.on && Math.hypot(x.x - p.x, x.z - p.z) < 0.95 && st.stun <= 0) {
        x.on = false; x.m.visible = false; st.saved++; sfx('coin'); P.add(V3(x.x, 2.2, x.z), `챙겼다! ${st.saved}`, '#b9f6ca');
        bots.forEach(b => { if (b.doc === x) { b.doc = null; b.path = []; } });
      }
      // 로봇 움직임
      for (const b of bots) {
        const m = b.m;
        if (b.wait > 0) { b.wait -= dt; }
        else if (b.path.length > 1) {
          const tgt = b.path[1], dx = tgt.x - m.position.x, dz = tgt.z - m.position.z, dl = Math.hypot(dx, dz), step = BOT_V * (1 + st.t / DUR * 0.35) * dt;
          if (dl <= step) { m.position.set(tgt.x, 0, tgt.z); b.path.shift(); }
          else { m.position.x += dx / dl * step; m.position.z += dz / dl * step; m.rotation.y = Math.atan2(dx, dz); }
        } else if (b.doc && b.doc.on) {
          const x = b.doc; x.on = false; x.m.visible = false; st.lost++; sfx('bad'); P.add(V3(x.x, 2.2, x.z), '파쇄됐다…', '#ff8a80'); b.doc = null; b.path = []; b.wait = 0.6;
        }
        if (!b.doc) { const free = docs.find(x => x.on && !bots.some(o => o.doc === x)); if (free) { routeTo(b, free); b.wait = 0.5; } }
        m.position.y = Math.abs(Math.sin(st.t * 10 + m.position.x)) * 0.03;
        if (st.inv <= 0 && Math.hypot(m.position.x - p.x, m.position.z - p.z) < 0.85) { st.hits++; st.stun = 0.8; st.inv = 1.6; sfx('bad'); P.add(p.clone().add(V3(0, 2.2, 0)), '앗, 파쇄 로봇!', '#ff8a80'); const dx = p.x - m.position.x, dz = p.z - m.position.z, dl = Math.hypot(dx, dz) || 1; p.x += dx / dl * 0.8; p.z += dz / dl * 0.8; }
      }
      docs.forEach(x => { if (x.on) { x.m.userData.ring.scale.setScalar(1 + Math.sin(st.t * 7) * 0.08); x.m.userData.beam.material.opacity = 0.18 + Math.sin(st.t * 5) * 0.08; } });
      S.cam(V3(p.x * 0.75, 17, p.z * 0.7 + 4.4), V3(p.x * 0.75, 0, p.z * 0.7 - 0.4), 1 - Math.pow(0.03, dt));
      if (st.saved + st.lost >= TOTAL || st.t >= DUR) S.end('done');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '파쇄 로봇보다 먼저', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 챙긴 상자 ${st.saved || 0} · 파쇄 ${st.lost || 0} / ${TOTAL}`);
      if (st.pos) {
        const a = S.screen(st.pos.clone().add(V3(0, 2.2, 0)));
        docs.filter(x => x.on).forEach(x => { const q = S.screen(V3(x.x, 0.5, x.z)); const off = q.x < 0 || q.x > W || q.y < 0 || q.y > H; if (!off || a.z >= 1) return; const ang = Math.atan2(q.y - a.y, q.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(ang); g.fillStyle = '#ffea00'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); });
      }
      S.drawStick?.(g);
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '7장 · 액션', title: '파쇄 로봇보다 먼저', mobile: S.mobile,
      story: '경보가 울리고 「기록 폐기 절차」가 시작됐다. 9년 전 수입 서류가 든 상자가 하나씩 빛나면, 파쇄 로봇이 그쪽으로 움직인다. 로봇보다 먼저!',
      rules: ['<b style="color:#ffea00">노란 빛기둥</b>이 선 서류 상자로 달려가면 저절로 챙겨요', '파쇄 로봇(빨간 고리)에 부딪히면 잠깐 멈칫해요', `상자 ${TOTAL}개 · ★★: ${6}개 이상 챙기기 · ★★★: ${8}개 이상`],
      kb: '방향키·WASD로 달리기', touch: '화면을 누른 채 끌어서 달리기' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.saved >= 8 ? 3 : st.saved >= 6 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '서류를 지켜 냈다' : '너무 많이 파쇄됐다… 다시!', lines: [`챙긴 상자 <b>${st.saved}</b> / ${TOTAL} · 부딪힘 <b>${st.hits}</b>번`, '★★: 6개 이상 · ★★★: 8개 이상'] }));
      if (again === 1) { tops.forEach(o => o.visible = true); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); if (T) T.root.visible = true; T?.play?.('idle'); S.finish(); resolve({ stars, saved: st.saved }); return; }
    }
  });
}
