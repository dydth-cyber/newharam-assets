// 토니 1장 주요 퀘스트 「적재 퍼즐」 (수학 6-1-5 직육면체의 겉넓이와 부피)
// 12년 쓴 공구를 운반 상자에 싣는다: ① 운반 상자의 부피 ② 3D 적재 퍼즐(빈틈 0) ③ 겉넓이 식 ④ 공구 상자 포장지(겉넓이)
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, pick } from './arcade.js';
import { arena, V3 } from './arena3d.js';
import { sfx, esc } from './ui.js';

const GX = 6, GY = 4, GZ = 3;            // 운반 상자 안쪽 칸 수 (가로·세로·높이)
const PIECES = [
  { n: '공구 서랍장', d: [3, 4, 2], c: '#c0392b' },
  { n: '부품 상자', d: [3, 4, 1], c: '#2e86c1' },
  { n: '용접기 상자', d: [3, 2, 3], c: '#239b56' },
  { n: '전선 묶음', d: [3, 2, 3], c: '#d4ac0d' },
];
function boxTex(name, color, dims) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(28, 92, 200, 72); g.fillStyle = '#222'; g.font = '800 30px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(name, 128, 128); g.font = '600 20px "Noto Sans KR",sans-serif'; g.fillText(dims, 128, 154);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function playLoading(d, { at }) {
  return new Promise(async resolve => {
    const S = arena(d, 'ldq'); const E = d.E;
    const U = pick([10, 15, 20]);         // 한 칸 = U cm
    const CELL = 0.24;                     // 3D에서 한 칸 크기(m)
    const root = new THREE.Group(); root.position.copy(at); E.map.group.add(root);
    const hidden = Object.values(d.cast).filter(a => a.root.visible && a.root.position.distanceTo(at) < 3.2); hidden.forEach(a => a.root.visible = false);
    const W = GX * CELL, D = GY * CELL, Hh = GZ * CELL;
    // 운반 상자 (뚜껑 없는 나무 상자) + 바닥 칸 무늬
    const wood = new THREE.MeshStandardMaterial({ color: 0x9c6b3c, roughness: 0.8 });
    const wallM = new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.8, transparent: true, opacity: 0.38, depthWrite: false });
    const fc = document.createElement('canvas'); fc.width = 384; fc.height = 256; { const g = fc.getContext('2d'); g.fillStyle = '#d9b98c'; g.fillRect(0, 0, 384, 256); g.strokeStyle = 'rgba(70,40,10,.55)'; g.lineWidth = 3; for (let i = 0; i <= GX; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); } for (let j = 0; j <= GY; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(384, j * 64); g.stroke(); } }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.04, D + 0.06), [wood, wood, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.9 }), wood, wood, wood]); floor.position.y = -0.02; root.add(floor);
    const wall = (w, h, dd, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), wallM); m.position.set(x, h / 2, z); root.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x5d3a1a })); e.position.copy(m.position); root.add(e); };
    wall(W + 0.06, Hh, 0.03, 0, -D / 2 - 0.015); wall(W + 0.06, Hh, 0.03, 0, D / 2 + 0.015); wall(0.03, Hh, D, -W / 2 - 0.015, 0); wall(0.03, Hh, D, W / 2 + 0.015, 0);
    const cellPos = (x, y, z, w, dp, h) => V3(-W / 2 + (x + w / 2) * CELL, (z + h / 2) * CELL, -D / 2 + (y + dp / 2) * CELL);
    const occ = new Uint8Array(GX * GY * GZ); const idx = (x, y, z) => (z * GY + y) * GX + x;
    const placed = []; let sel = 0, ghost = null, hover = null, mistakes = 0;
    const pieces = PIECES.map((p, i) => { const o = [p.d, [p.d[1], p.d[0], p.d[2]], [p.d[2], p.d[1], p.d[0]], [p.d[0], p.d[2], p.d[1]]]; const dd = i === 0 ? [p.d[1], p.d[0], p.d[2]] : i === 1 ? [p.d[0], p.d[2], p.d[1]] : pick(o); return { ...p, cur: dd.slice(), used: false, mesh: null }; });
    const cm = dd => dd.map(v => v * U);
    const meshFor = (p, dd) => { const t = boxTex(p.n, p.c, `${p.d.map(v => v * U).join('×')} cm`); const m = new THREE.Mesh(new THREE.BoxGeometry(dd[0] * CELL - 0.008, dd[2] * CELL - 0.008, dd[1] * CELL - 0.008), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })); m.castShadow = true; return m; };
    const baseOf = (x0, y0, dd) => { let b = 0; for (let x = x0; x < x0 + dd[0]; x++) for (let y = y0; y < y0 + dd[1]; y++) for (let z = GZ - 1; z >= 0; z--) if (occ[idx(x, y, z)]) { b = Math.max(b, z + 1); break; } return b; };
    const fitAt = (x0, y0, dd) => { x0 = Math.max(0, Math.min(GX - dd[0], x0)); y0 = Math.max(0, Math.min(GY - dd[1], y0)); if (dd[0] > GX || dd[1] > GY) return { ok: false, x0: 0, y0: 0, z0: 0 }; const z0 = baseOf(x0, y0, dd); return { ok: z0 + dd[2] <= GZ, x0, y0, z0 }; };
    const ghostM = ok => new THREE.MeshBasicMaterial({ color: ok ? 0x69f0ae : 0xff5252, transparent: true, opacity: 0.45, depthWrite: false });
    const updGhost = () => {
      if (ghost) { root.remove(ghost); ghost = null; }
      const p = pieces[sel]; if (!p || p.used || !hover) return;
      const f = fitAt(hover.x, hover.y, p.cur); hover.f = f;
      ghost = new THREE.Mesh(new THREE.BoxGeometry(p.cur[0] * CELL, Math.min(p.cur[2], GZ) * CELL, p.cur[1] * CELL), ghostM(f.ok));
      ghost.position.copy(cellPos(f.x0, f.y0, Math.min(f.z0, GZ - 0.01), p.cur[0], p.cur[1], Math.min(p.cur[2], GZ))); if (!f.ok) ghost.position.y = Hh + p.cur[2] * CELL / 2 + 0.02; root.add(ghost);
    };
    const place = () => {
      const p = pieces[sel]; if (!p || p.used || !hover?.f) return;
      const f = hover.f; if (!f.ok) { sfx('bad'); S.toast('높이가 넘쳐요. 돌리거나 세워 보세요.'); return; }
      for (let x = f.x0; x < f.x0 + p.cur[0]; x++) for (let y = f.y0; y < f.y0 + p.cur[1]; y++) for (let z = f.z0; z < f.z0 + p.cur[2]; z++) occ[idx(x, y, z)] = 1;
      const m = meshFor(p, p.cur); m.position.copy(cellPos(f.x0, f.y0, f.z0, p.cur[0], p.cur[1], p.cur[2])); m.position.y += 0.35; root.add(m);
      const ty = m.position.y - 0.35; let k = 0; const drop = () => { k = Math.min(1, k + 0.12); m.position.y = ty + 0.35 * (1 - k * k); if (k < 1) requestAnimationFrame(drop); }; drop();
      p.used = true; p.mesh = m; placed.push({ p, f: { ...f }, dd: p.cur.slice() }); sfx('ok');
      const nx = pieces.findIndex(q => !q.used); sel = nx < 0 ? sel : nx; updGhost(); drawUI();
      if (pieces.every(q => q.used)) setTimeout(() => S.end('full'), 700);
    };
    const undo = () => { const last = placed.pop(); if (!last) return; const { p, f, dd } = last; for (let x = f.x0; x < f.x0 + dd[0]; x++) for (let y = f.y0; y < f.y0 + dd[1]; y++) for (let z = f.z0; z < f.z0 + dd[2]; z++) occ[idx(x, y, z)] = 0; root.remove(p.mesh); p.used = false; p.mesh = null; sel = pieces.indexOf(p); sfx('tick'); updGhost(); drawUI(); };
    const rot = k => { const p = pieces[sel]; if (!p || p.used) return; const c = p.cur; p.cur = k === 'turn' ? [c[1], c[0], c[2]] : [c[0], c[2], c[1]]; sfx('tick'); updGhost(); drawUI(); };
    // 화면 아래 조작 띠
    S.ui.innerHTML = `<div class="ldbar"><div class="ldpcs" id="ldPcs"></div><div class="ldbtn"><button class="btn ghost" id="ldTurn">⟲ 돌리기</button><button class="btn ghost" id="ldStand">↕ 세우기</button><button class="btn ghost" id="ldUndo">↶ 빼기</button></div></div><div class="ldtoast" id="ldToast"></div>`;
    const $ = s => S.ui.querySelector(s);
    S.toast = t => { const e = $('#ldToast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); };
    const drawUI = () => {
      $('#ldPcs').innerHTML = pieces.map((p, i) => `<button class="ldp ${i === sel ? 'sel' : ''} ${p.used ? 'used' : ''}" data-i="${i}"><i style="background:${p.c}"></i><b>${esc(p.n)}</b><small>가로 ${p.cur[0] * U} · 세로 ${p.cur[1] * U} · 높이 ${p.cur[2] * U}</small></button>`).join('');
      S.ui.querySelectorAll('.ldp').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (pieces[i].used) return; sel = i; sfx('tick'); updGhost(); drawUI(); });
    };
    $('#ldTurn').onclick = () => rot('turn'); $('#ldStand').onclick = () => rot('stand'); $('#ldUndo').onclick = undo;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3();
    const cellAt = (x, y) => { plane.constant = -(at.y + Hh); const r = S.ray(x, y); if (!r.ray.intersectPlane(plane, hit)) return null; const lx = hit.x - at.x + W / 2, lz = hit.z - at.z + D / 2; const p = pieces[sel]; if (lx < -CELL || lz < -CELL || lx > W + CELL || lz > D + CELL) return null; return { x: Math.round(lx / CELL - (p ? p.cur[0] : 1) / 2), y: Math.round(lz / CELL - (p ? p.cur[1] : 1) / 2) }; };
    S.onDown = q => { const c = cellAt(q.x, q.y); if (!c) return; const same = hover && hover.x === c.x && hover.y === c.y; hover = c; updGhost(); if (same || !S.mobile) place(); };
    S.onMove = t => { if (S.mobile) return; const c = cellAt(t.x, t.y); if (c && (!hover || c.x !== hover.x || c.y !== hover.y)) { hover = c; updGhost(); } };
    S.cv.addEventListener('pointermove', e => { if (S.mobile) return; const r = S.cv.getBoundingClientRect(); const c = cellAt(e.clientX - r.left, e.clientY - r.top); if (c && (!hover || c.x !== hover.x || c.y !== hover.y)) { hover = c; updGhost(); } });
    const camP = at.clone().add(V3(0, 2.35, 2.05)), camL = at.clone().add(V3(0, -0.12, 0.12));
    S.cam(camP, camL, 1);
    const draw = (g, w, h) => { g.clearRect(0, 0, w, h); S.hud(g, '적재 퍼즐', `실은 상자 ${placed.length} / ${pieces.length}`); };
    const ask = async (html, ans, unit) => {
      window.__LDA = ans;
      for (;;) {
        await S.panel(`${html}<div class="ldin"><input id="ldIn" inputmode="numeric" autocomplete="off" placeholder="숫자만"> <span>${unit}</span></div><div class="mgbtns"><button class="btn" data-o="1">확인</button></div>`);
        const v = +(document.querySelector('#ldIn')?.value || '').replace(/[^0-9.]/g, '');
        if (v === ans) { sfx('good'); window.__LDA = null; return; }
        mistakes++; sfx('bad');
        await S.panel(`<small>다시 생각해요</small><h1>${v ? v.toLocaleString() : '빈칸'} ${unit}은(는) 아니에요</h1><p class="ghint">${html.includes('겉넓이') ? '겉넓이 = (한 꼭짓점에 모인 세 면의 넓이의 합) × 2' : '직육면체의 부피 = 가로 × 세로 × 높이'}</p><div class="mgbtns"><button class="btn" data-o="1">다시 풀기</button></div>`);
      }
    };
    window.__ARC = { win: () => { window.__LD_SOLVE = true; } };
    await S.panel(introHtml({ tag: '1장 · 주요 퀘스트 · 수학 6-1-5', title: '적재 퍼즐', mobile: S.mobile,
      story: '12년 동안 쓴 공구를 운반 상자 하나에 실어야 해요. 마 반장이 말했어요. "빈틈이 있으면 가는 길에 다 쏟아진다. 남는 공간 0으로 실어."',
      rules: ['① 운반 상자에 들어갈 수 있는 부피 구하기', '② 상자 4개를 돌리고 세워서 <b>빈틈없이</b> 싣기', '③ 겉넓이 구하는 방법 · ④ 포장지 넓이 구하기', '★★★: 틀림 1번 이하 · ★★: 3번 이하'],
      kb: '마우스로 칸을 가리키고 눌러 놓기', touch: '칸을 한 번 눌러 위치 보기, 한 번 더 눌러 놓기' }));
    // ① 부피
    await ask(`<small>① 운반 상자의 부피</small><h1>운반 상자 안쪽: 가로 ${GX * U} cm, 세로 ${GY * U} cm, 높이 ${GZ * U} cm</h1><p>이 상자에 들어갈 수 있는 부피는 몇 cm³일까요?</p>`, GX * GY * GZ * U ** 3, 'cm³');
    // ② 적재 퍼즐
    drawUI(); hover = { x: 0, y: 0 }; updGhost();
    S.toast('상자를 고르고, 운반 상자 안의 칸을 눌러 놓아요');
    const solver = () => { if (!window.__LD_SOLVE) return; window.__LD_SOLVE = false; const plan = [[0, [3, 4, 2], 0, 0], [1, [3, 4, 1], 0, 0], [2, [3, 2, 3], 3, 0], [3, [3, 2, 3], 3, 2]]; for (const [i, dd, x, y] of plan) { if (pieces[i].used) continue; sel = i; pieces[i].cur = dd; hover = { x, y }; updGhost(); place(); } };
    await S.loop(() => solver(), draw);
    S.ui.innerHTML = ''; if (ghost) root.remove(ghost);
    await S.panel(`<small>② 빈틈없이 실었어요</small><h1>남는 공간 0 cm³</h1><p>상자 4개의 부피를 모두 더하면 운반 상자의 부피 <b>${(GX * GY * GZ * U ** 3).toLocaleString()} cm³</b>와 같아요.</p><div class="mgbtns"><button class="btn" data-o="1">다음</button></div>`);
    // ③ 겉넓이 식
    for (;;) {
      const opts = [['(가로×세로 + 세로×높이 + 가로×높이) × 2', 1], ['가로 × 세로 × 높이', 0], ['(가로 + 세로 + 높이) × 2', 0], ['가로×세로 × 6', 0]].sort(() => Math.random() - 0.5);
      window.__LDC = 10 + opts.findIndex(x => x[1]);
      const o = await S.panel(`<small>③ 포장지는 겉넓이만큼</small><h1>직육면체의 겉넓이를 구하는 식은?</h1><div class="mgbtns col">${opts.map(([t], i) => `<button class="btn ghost" data-o="${i + 10}">${t}</button>`).join('')}</div>`);
      if (opts[o - 10][1]) { sfx('good'); window.__LDC = null; break; }
      mistakes++; sfx('bad');
      await S.panel(`<small>다시 생각해요</small><h1>${opts[o - 10][0]}</h1><p class="ghint">${opts[o - 10][0].startsWith('가로 × 세로 × 높이') ? '그건 부피를 구하는 식이에요.' : '직육면체는 모양과 크기가 같은 면이 2개씩 3쌍 있어요. 정육면체가 아니면 여섯 면이 모두 같지 않아요.'}</p><div class="mgbtns"><button class="btn" data-o="1">다시 고르기</button></div>`);
    }
    // ④ 포장지
    const [a, b, c] = pick([[30, 20, 10], [40, 20, 15], [25, 20, 12], [30, 25, 10], [50, 30, 20]]);
    await ask(`<small>④ 공구 상자 포장</small><h1>가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm 공구 상자</h1><p>빈틈없이 포장하려면 포장지는 적어도 몇 cm²가 필요할까요? (겉넓이)</p>`, 2 * (a * b + b * c + a * c), 'cm²');
    const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    setGate(stars);
    const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '빈틈없이 실었다!' : '다시 해 볼까요?', lines: [`틀린 횟수 <b>${mistakes}</b>`, '★★★: 틀림 1번 이하 · ★★: 3번 이하'] }));
    root.parent?.remove(root); hidden.forEach(a => a.root.visible = true);
    S.finish();
    if (again !== 1) { resolve(await playLoading(d, { at })); return; }
    resolve({ stars, mistakes });
  });
}
