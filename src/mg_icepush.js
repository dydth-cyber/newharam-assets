// 올리비아 2장 액션 「녹기 전에!」 — 옛 주거구역 큰길(3D), 14시 순환 정전 직후
// 얼음 수레의 냉동고가 멈췄다. 커다란 얼음덩이를 밀어서 그늘에 내놓은 무더위 쉼터 아이스박스 4개에 넣는다.
// 한 칸씩 밀기(당기기는 못 함). 햇볕 칸에 있는 얼음은 점점 녹고, 그늘 칸(건물 그늘·가로수 그늘)에서는 녹지 않는다.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 140, MELT = 1.6, CELL = 1.2, X0 = 13.2, Z0 = -6.0, COLS = 8, ROWS = 7;
// 아래쪽 줄(r0)이 쉼터 쪽(화면 위). '#': 막힘, B: 얼음, T: 아이스박스, P: 시작
const LEVEL = [ // r6 → r0
  '...P....',
  '........',
  '.B..B...',
  '......B.',
  '.#.B.#..',
  '........',
  '..T.T.TT',
];
const cx = c => X0 + c * CELL, cz = r => Z0 + r * CELL;
const SHADE = new Set();
for (let c = 0; c < COLS; c++) { SHADE.add(`0,${c}`); SHADE.add(`1,${c}`); }
for (let r = 1; r <= 3; r++) for (let c = 3; c <= 6; c++) SHADE.add(`${r},${c}`); // 가로수 그늘

function parse() {
  const out = { walls: new Set(), blocks: [], targets: [], start: null };
  LEVEL.forEach((row, i) => { const r = ROWS - 1 - i; [...row].forEach((ch, c) => {
    if (ch === '#') out.walls.add(`${r},${c}`); if (ch === 'B') out.blocks.push([r, c]); if (ch === 'T') out.targets.push([r, c]); if (ch === 'P') out.start = [r, c];
  }); });
  return out;
}
function label(text, bg = '#0277bd', fg = '#fff', w = 256, h = 96) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `900 ${Math.round(h * 0.52)}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function playIcePush(d, { runner = 'olivia', helper = 'riam' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'icepush'); const P = pops(); const E = d.E;
    const L = parse();
    const root = new THREE.Group(); E.map.group.add(root);
    const O = d.cast[runner], H = d.cast[helper];
    const hidden = Object.entries(d.cast).filter(([k, a]) => k !== runner && k !== helper && a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    if (H) { H.root.position.set(cx(1.2), 0, cz(6) + 1.6); H.root.rotation.y = Math.PI; H.play?.('idle'); }
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
    // 칸 표시 (그늘 칸은 어둡게, 햇볕 칸은 따뜻하게)
    const cellGeo = new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96);
    const shadeMat = new THREE.MeshBasicMaterial({ color: 0x0d1b2a, transparent: true, opacity: 0.45, depthWrite: false });
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffb74d, transparent: true, opacity: 0.24, depthWrite: false });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const m = new THREE.Mesh(cellGeo, SHADE.has(`${r},${c}`) ? shadeMat : sunMat); m.rotation.x = -Math.PI / 2; m.position.set(cx(c), 0.16, cz(r)); m.renderOrder = 2; root.add(m);
    }
    { const pts = []; const y = 0.17; for (let r = 0; r <= ROWS; r++) { const z = cz(r) - CELL / 2; pts.push(cx(0) - CELL / 2, y, z, cx(COLS - 1) + CELL / 2, y, z); } for (let c = 0; c <= COLS; c++) { const x = cx(c) - CELL / 2; pts.push(x, y, cz(0) - CELL / 2, x, y, cz(ROWS - 1) + CELL / 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 }))); }
    // 막힌 칸: 상자 더미 / 가로수
    for (const k of L.walls) {
      const [r, c] = k.split(',').map(Number);
      if (c === 5) { // 가로수 (그늘을 만드는 나무)
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.5, 8), M(0x6d4c41)); tr.position.set(cx(c), 0.75, cz(r)); root.add(tr);
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.45, 12), M(0x8d6e63)); pot.position.set(cx(c), 0.22, cz(r)); root.add(pot);
        const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), M(0x2e7d32, { flatShading: true })); cn.position.set(cx(c), 1.75, cz(r)); cn.scale.set(1.1, 0.7, 1.1); root.add(cn);
      } else {
        for (const [dx, dy, s] of [[-0.18, 0, 0.62], [0.2, 0, 0.55], [0, 0.6, 0.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), M(0xa1887f)); b.position.set(cx(c) + dx, dy + s / 2 + 0.1, cz(r) + (dy ? 0 : 0.05)); b.rotation.y = dx; root.add(b); }
      }
    }
    // 아이스박스 (목표 칸)
    const coolers = L.targets.map(([r, c]) => {
      const g = new THREE.Group(); g.position.set(cx(c), 0.12, cz(r)); root.add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.42, 1.08), M(0x1e88e5, { roughness: 0.5 })); body.position.y = 0.21; g.add(body);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.12), M(0xffffff)); rim.position.y = 0.44; g.add(rim);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.5), M(0xffffff)); lid.position.set(0, 0.72, -0.6); lid.rotation.x = -1.1; g.add(lid);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 32), new THREE.MeshBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.2, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); col.position.y = 1.6; g.add(col);
      return { r, c, g, ring, col };
    });
    // 멈춘 얼음 수레 (장식)
    { const g = new THREE.Group(); g.position.set(cx(5.6), 0, cz(6) + 1.7); root.add(g);
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.1), M(0xeceff1)); box.position.y = 0.85; g.add(box);
      for (const sx of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), M(0x37474f)); w.rotation.x = Math.PI / 2; w.position.set(sx, 0.3, 0.58); g.add(w); }
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ map: label('얼음 · 냉동고 멈춤', '#e53935', '#fff', 512, 160) })); sign.position.set(0, 0.95, 0.56); g.add(sign); }
    // 얼음덩이
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xd9f5ff, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.9, emissive: 0x16323f, emissiveIntensity: 0.35 });
    const puddleMat = new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.35, depthWrite: false });
    const blocks = L.blocks.map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), iceMat); root.add(m);
      const pd = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), puddleMat); pd.rotation.x = -Math.PI / 2; root.add(pd);
      return { m, pd, r: 0, c: 0, hp: 100, x: 0, z: 0, tx: 0, tz: 0 };
    });
    const st = {};
    const blockAt = (r, c) => blocks.find(b => b.hp > 0 && b.r === r && b.c === c);
    const free = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && !L.walls.has(`${r},${c}`);
    const onTarget = b => L.targets.some(([r, c]) => r === b.r && c === b.c);
    const place = (fresh) => {
      if (fresh) blocks.forEach((b, i) => { [b.r, b.c] = L.blocks[i]; b.hp = 100; });
      blocks.forEach(b => { b.x = b.tx = cx(b.c); b.z = b.tz = cz(b.r); });
      [st.r, st.c] = fresh ? L.start : [st.r, st.c]; st.px = st.tx = cx(st.c); st.pz = st.tz = cz(st.r);
    };
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, moves: 0, hist: [], heading: Math.PI, hold: null, holdT: 0, prev: {}, delivered: 0, melted: 0, bump: 0 });
      place(true);
      S.cam(V3(cx(3.5), 9.6, cz(6) + 5.4), V3(cx(3.5), 0, cz(2.6)), 1);
      blocks.forEach(b => { b.m.visible = true; b.m.scale.setScalar(1); b.m.position.set(b.x, 0.62, b.z); b.pd.scale.setScalar(0.4); b.pd.position.set(b.x, 0.18, b.z); });
      if (O) { O.root.position.set(st.px, 0.12, st.pz); O.root.rotation.y = Math.PI; }
    };
    const snapshot = () => ({ r: st.r, c: st.c, b: blocks.map(b => [b.r, b.c]) });
    const tryMove = (dr, dc) => {
      st.heading = Math.atan2(dc, dr); // +c → +x, +r → +z
      const nr = st.r + dr, nc = st.c + dc;
      if (!free(nr, nc)) { st.bump = 0.15; return; }
      const b = blockAt(nr, nc);
      if (b) {
        const br = nr + dr, bc = nc + dc;
        if (!free(br, bc) || blockAt(br, bc)) { st.bump = 0.15; sfx('tick'); return; }
        st.hist.push(snapshot()); if (st.hist.length > 60) st.hist.shift();
        const was = onTarget(b);
        b.r = br; b.c = bc; b.tx = cx(bc); b.tz = cz(br); sfx('whoosh');
        if (onTarget(b) && !was) { sfx('good'); P.add(V3(b.tx, 1.6, b.tz), '아이스박스에 쏙!', '#b3e5fc'); }
      } else { st.hist.push(snapshot()); if (st.hist.length > 60) st.hist.shift(); }
      st.r = nr; st.c = nc; st.tx = cx(nc); st.tz = cz(nr); st.moves++;
    };
    const undo = () => { const h = st.hist.pop(); if (!h) return; st.r = h.r; st.c = h.c; st.tx = cx(h.c); st.tz = cz(h.r); blocks.forEach((b, i) => { if (b.hp > 0) { [b.r, b.c] = h.b[i]; b.tx = cx(b.c); b.tz = cz(b.r); } }); sfx('tick'); };
    const restart = () => { const hp = blocks.map(b => b.hp); place(true); blocks.forEach((b, i) => b.hp = hp[i]); st.hist = []; sfx('tick'); P.add(V3(cx(3), 2, cz(4)), '처음 자리로!', '#fff'); };
    // 화면 버튼 (십자 방향 + 되돌리기·처음부터)
    const pads = () => {
      const s = Math.min(64, Math.max(48, S.H * 0.12)), x0 = 18 + s * 1.5, y0 = S.H - 18 - s * 1.5;
      return [
        { k: 'U', x: x0, y: y0 - s, s, t: '▲' }, { k: 'D', x: x0, y: y0 + s, s, t: '▼' }, { k: 'L', x: x0 - s, y: y0, s, t: '◀' }, { k: 'R', x: x0 + s, y: y0, s, t: '▶' },
        { k: 'Z', x: S.W - 66 - s * 1.25, y: S.H - 18 - s * 1.55, s, w: s * 2.5, t: '↶ 되돌리기' }, { k: 'X', x: S.W - 66 - s * 1.25, y: S.H - 18 - s * 0.5, s, w: s * 2.5, t: '⟲ 처음 자리로' },
      ];
    };
    const DIR = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
    const act = k => { if (st.over) return; if (DIR[k]) tryMove(...DIR[k]); else if (k === 'Z') undo(); else if (k === 'X') restart(); };
    S.onDown = (p, e) => {
      for (const b of pads()) { const w = b.w || b.s; if (Math.abs(p.x - b.x) < w / 2 && Math.abs(p.y - b.y) < b.s / 2) { act(b.k); st.pressed = b.k; st.pressT = 0.12; if (DIR[b.k]) { st.hold = b.k; st.holdT = -0.25; } return; } }
      st.swipe = { x: p.x, y: p.y };
    };
    S.onUp = (t) => { st.hold = null; if (st.swipe) { const dx = t.x - st.swipe.x, dy = t.y - st.swipe.y; if (Math.hypot(dx, dy) > 28) act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U')); } st.swipe = null; };
    // 키보드: 누를 때마다 한 칸 (꾹 누르면 브라우저 반복 입력으로 연속, 너무 빠르지 않게)
    let lastRep = 0;
    const onKey = e => {
      if (st.over || S.dead) return; const key = (e.key || '').toLowerCase();
      const k = Object.keys(KEYS).find(n => KEYS[n].includes(key)); if (!k) return;
      if (e.repeat) { const now = performance.now(); if (!DIR[k] || now - lastRep < 140) return; lastRep = now; }
      act(k);
    };
    window.addEventListener('keydown', onKey, true);
    let anim = '';
    const setAnim = a => { if (anim !== a) { anim = a; O?.play?.(a); } };
    const KEYS = { U: ['arrowup', 'w'], D: ['arrowdown', 's'], L: ['arrowleft', 'a'], R: ['arrowright', 'd'], Z: ['z', 'backspace'], X: ['r'] };
    const update = dt => {
      st.t += dt; st.pressT = Math.max(0, (st.pressT || 0) - dt); st.bump = Math.max(0, st.bump - dt);
      if (st.win) { blocks.forEach((b, i) => { const [r, c] = L.targets[i]; b.r = r; b.c = c; b.tx = cx(c); b.tz = cz(r); b.hp = Math.max(b.hp, 50); }); st.delivered = blocks.length; st.melted = 0; st.over = true; S.end('done'); return; }
      if (st.hold && DIR[st.hold]) { st.holdT += dt; if (st.holdT > 0.16) { st.holdT = 0; act(st.hold); } }
      // 움직임 보간
      const k = 1 - Math.pow(0.0004, dt);
      st.px += (st.tx - st.px) * k; st.pz += (st.tz - st.pz) * k;
      const moving = Math.hypot(st.tx - st.px, st.tz - st.pz) > 0.04;
      if (O) { const bx = st.bump > 0 ? Math.sin(st.heading) * 0.08 : 0, bz = st.bump > 0 ? Math.cos(st.heading) * 0.08 : 0; O.root.position.set(st.px + bx, 0.12, st.pz + bz); O.root.rotation.y = st.heading; }
      setAnim(moving ? 'walk' : 'idle');
      // 얼음: 햇볕이면 녹음
      let delivered = 0, melted = 0;
      for (const b of blocks) {
        b.x += (b.tx - b.x) * k; b.z += (b.tz - b.z) * k;
        const inT = onTarget(b);
        if (b.hp > 0 && !inT && !SHADE.has(`${b.r},${b.c}`)) { b.hp -= MELT * dt; if (b.hp <= 0) { b.hp = 0; sfx('bad'); P.add(V3(b.x, 1.4, b.z), '다 녹아 버렸다…', '#ffab91'); } }
        if (b.hp <= 0) { melted++; b.m.visible = false; b.pd.scale.setScalar(1.25); b.pd.position.set(b.x, 0.18, b.z); continue; }
        if (inT) delivered++;
        const s = 0.42 + 0.58 * (b.hp / 100), h = 0.92 * s;
        b.m.scale.set(s, s, s); b.m.position.set(b.x, (inT ? 0.3 : 0.16) + h / 2, b.z);
        b.pd.visible = !inT; b.pd.scale.setScalar(0.4 + (1 - b.hp / 100) * 0.9); b.pd.position.set(b.x, 0.18, b.z);
      }
      st.delivered = delivered; st.melted = melted;
      coolers.forEach(co => { const full = blocks.some(b => b.hp > 0 && b.r === co.r && b.c === co.c); co.ring.material.color.setHex(full ? 0x69f0ae : 0x80d8ff); co.col.visible = !full; co.ring.scale.setScalar(full ? 1 : 1 + Math.sin(st.t * 6) * 0.07); });
      if (delivered + melted >= blocks.length) { st.over = true; S.end('done'); return; }
      S.cam(V3(cx(3.5) + (st.px - cx(3.5)) * 0.25, 9.6, cz(6) + 5.4), V3(cx(3.5) + (st.px - cx(3.5)) * 0.25, 0, cz(2.6)), 1 - Math.pow(0.05, dt));
      if (st.t >= DUR) { st.over = true; S.end('time'); }
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '녹기 전에!', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 아이스박스 ${st.delivered || 0}/${blocks.length}${st.melted ? ` · 녹음 ${st.melted}` : ''}`);
      // 얼음 남은 양 막대
      for (const b of blocks) {
        if (b.hp <= 0 || onTarget(b)) continue; const q = S.screen(V3(b.x, 1.35, b.z)); if (q.z > 1) continue;
        const w = 46; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(q.x - w / 2 - 2, q.y - 6, w + 4, 11);
        g.fillStyle = b.hp > 50 ? '#81d4fa' : b.hp > 25 ? '#ffcc80' : '#ff8a65'; g.fillRect(q.x - w / 2, q.y - 4, w * b.hp / 100, 7);
        if (!SHADE.has(`${b.r},${b.c}`)) { g.fillStyle = '#ffd54f'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('☀ 녹는 중', q.x, q.y - 12); g.textAlign = 'left'; }
      }
      // 버튼
      for (const b of pads()) {
        const w = b.w || b.s, on = st.pressed === b.k && st.pressT > 0;
        g.fillStyle = on ? 'rgba(255,213,79,.9)' : DIR[b.k] ? 'rgba(10,20,30,.55)' : 'rgba(10,20,30,.62)'; g.beginPath(); g.roundRect(b.x - w / 2, b.y - b.s / 2 + 3, w, b.s - 6, 12); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.stroke();
        g.fillStyle = on ? '#2b2118' : '#fff'; g.font = `900 ${DIR[b.k] ? 22 : 16}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.t, b.x, b.y + 1);
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      P.draw(g, S, dt);
    };
    reset();
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '2장 · 액션', title: '녹기 전에!', mobile: S.mobile,
      story: '14시 순환 정전. 얼음 수레의 냉동고가 멈췄다. 쉼터 아저씨가 그늘에 아이스박스를 내놓았다. 얼음이 다 녹기 전에 밀어 넣어야 한다. 리암은 "너가 방향을 정해. 나는 길을 볼게."',
      rules: ['얼음덩이 쪽으로 걸어가면 <b>한 칸씩 밀어요</b> (당길 수는 없어요)', '<b style="color:#ffb74d">햇볕 칸</b>에서는 얼음이 녹고, <b style="color:#90caf9">그늘 칸</b>(건물·가로수 그늘)에서는 안 녹아요', '막히면 <b>되돌리기</b>나 <b>처음 자리로</b> · 140초', '★★: 아이스박스 3개 · ★★★: 4개 모두'],
      kb: '방향키·WASD로 한 칸씩 · Z 되돌리기 · R 처음 자리로', touch: '화면의 십자 버튼이나 밀고 싶은 쪽으로 쓸기' }));
    for (;;) {
      reset(); st.over = false;
      await S.countdown(draw);
      await S.loop(update, draw);
      const stars = st.delivered >= 4 ? 3 : st.delivered >= 3 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 3 ? '얼음 네 덩이 모두 쉼터로!' : stars === 2 ? '세 덩이는 지켰다' : '얼음이 너무 녹았다… 다시!', lines: [`아이스박스 <b>${st.delivered}</b> / ${blocks.length} · 녹아 버린 얼음 <b>${st.melted}</b>`, '★★: 3개 · ★★★: 4개 모두'] }));
      if (again === 1) { window.removeEventListener('keydown', onKey, true); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); O?.play?.('idle'); S.finish(); resolve({ stars, delivered: st.delivered }); return; }
    }
  });
}
