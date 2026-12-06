import { setGate, applyGate } from './arcade.js';
// 7장 주요 퀘스트 「기억 조각 전개도」 — 수학 6-2-6 원기둥, 원뿔, 구
// 회색 '기억 공간' 안에서 부서진 장면을 되살림
// 1단계 탱크 펼치기: 원기둥 옆면(직사각형) 조각을 골라 말면 3D로 접혀 탱크가 됨. 가로가 밑면의 둘레와 다르면 틈·겹침이 보임
// 2단계 원뿔 지붕과 구: 3D 도형에서 꼭짓점·모선·높이·밑면, 구의 중심·반지름을 눌러 찾기
// 3단계 장면 되살리기: 단서(앞·위에서 본 모양, 면·꼭짓점)에 맞는 입체를 빈자리에 끼우기 (각기둥·각뿔 섞임)
import { THREE } from './engine.js';
import { h, esc, sfx } from './ui.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const f2 = x => +x.toFixed(2);
const PI = 3.14;
const GLOW = 0x9fe7ff, GHOST = 0x8aa4b8;

function glowMat(c = GLOW, o = 0.95) { return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.1, transparent: o < 1, opacity: o, side: THREE.DoubleSide }); }

export function playMemNet(E) {
  return new Promise(resolve => {
    if (E) E.paused = true;
    const wrap = h('div', 'mg mgm'); document.body.appendChild(wrap);
    wrap.innerHTML = `<canvas class="mmgl"></canvas><div class="mmvig"></div>
      <div class="mghud"><div class="mgstage" id="mStage"></div><div class="mgscore">틀림 <b id="mMiss">0</b></div><div class="mgprog"><i id="mProg"></i></div></div>
      <div class="mmq" id="mQ"></div><div class="mmui" id="mUI"></div><div class="mgflash" id="mFlash"></div><div class="mgpanel show" id="mPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 900;
    let mistakes = 0, steps = 0; const TOTAL = 3;
    const hud = s => { if (s) $('#mStage').textContent = s; $('#mMiss').textContent = mistakes; $('#mProg').style.width = (steps / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#mFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#mPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const ask = html => { $('#mQ').innerHTML = html; };
    const ui = html => { $('#mUI').innerHTML = html; return $('#mUI'); };
    const wait = ms => new Promise(r => setTimeout(r, ms));

    /* ---------- 3D 기억 공간 ---------- */
    const glc = $('.mmgl');
    const R = new THREE.WebGLRenderer({ canvas: glc, antialias: !mobile, alpha: false });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6)); R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x10151b); scene.fog = new THREE.Fog(0x10151b, 14, 34);
    const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 100); cam.position.set(0, 3.2, 10); cam.lookAt(0, 1.2, 0);
    scene.add(new THREE.HemisphereLight(0xb8c8d8, 0x1a1f26, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 6); scene.add(key);
    const rim = new THREE.PointLight(GLOW, 30, 30, 1.6); rim.position.set(-4, 4, -3); scene.add(rim);
    // 바닥: 희미한 격자 원
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x1b232c, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const grid = new THREE.PolarGridHelper(9, 12, 6, 64, 0x2c3a47, 0x24303b); grid.position.y = 0.01; scene.add(grid);
    // 재·먼지 입자 (기억 속 연기)
    const PN = mobile ? 380 : 800, pp = new Float32Array(PN * 3), pv = new Float32Array(PN);
    for (let i = 0; i < PN; i++) { pp[i * 3] = (Math.random() - 0.5) * 24; pp[i * 3 + 1] = Math.random() * 10; pp[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2; pv[i] = 0.15 + Math.random() * 0.35; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
    const ash = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.12, map: dot, color: 0xc7d3de, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(ash);
    let objs = []; const add = o => { scene.add(o); objs.push(o); return o; };
    const clear = () => { objs.forEach(o => { scene.remove(o); o.traverse?.(m => { m.geometry?.dispose?.(); }); }); objs = []; };
    let tick = null, camTarget = { pos: cam.position.clone(), look: V(0, 1.2, 0) }, look = V(0, 1.2, 0);
    const resize = () => { const w = wrap.clientWidth, hh = wrap.clientHeight; R.setSize(w, hh, false); cam.aspect = w / hh; cam.fov = w / hh < 1.4 ? 50 : 42; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(wrap); resize();
    let alive = true, last = performance.now();
    const loop = now => {
      if (!alive) return; requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
      const a = pg.attributes.position.array; for (let i = 0; i < PN; i++) { a[i * 3 + 1] += pv[i] * dt; a[i * 3] += Math.sin(t * 0.5 + i) * 0.002; if (a[i * 3 + 1] > 10) a[i * 3 + 1] = 0; } pg.attributes.position.needsUpdate = true;
      cam.position.lerp(camTarget.pos, 1 - Math.pow(0.05, dt)); look.lerp(camTarget.look, 1 - Math.pow(0.05, dt)); cam.lookAt(look);
      rim.intensity = 26 + Math.sin(t * 1.3) * 6;
      tick?.(dt, t);
      R.render(scene, cam);
    };
    requestAnimationFrame(loop);
    const camTo = (pos, lk) => { camTarget = { pos, look: lk }; };
    // 문제 상자(위)와 아래 안내 사이 빈 공간에 [x0,x1]×[y0,y1]×[z0,z1] 내용이 다 들어오도록 카메라를 맞춘다
    let curFit = null; const ro2 = new ResizeObserver(() => curFit?.()); ro2.observe($('#mQ')); ro2.observe($('#mUI'));
    const fitView = (box, { tilt = 0.3, margin = 14 } = {}) => {
      const wr = wrap.getBoundingClientRect(), q = $('#mQ').getBoundingClientRect(), u = $('#mUI').getBoundingClientRect();
      const W = wr.width, H = wr.height;
      const top = (q.height ? q.bottom - wr.top : 50) + margin, bot = (u.height ? u.top - wr.top : H) - margin;
      const c = cam.clone(); c.aspect = W / H; c.fov = cam.fov; c.updateProjectionMatrix();
      const pts = []; for (const x of [box[0], box[1]]) for (const y of [box[2], box[3]]) for (const z of [box[4], box[5]]) pts.push(V(x, y, z));
      const proj = (pos, lk) => { c.position.copy(pos); c.lookAt(lk); c.updateMatrixWorld(); let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; for (const p of pts) { const v = p.clone().project(c); const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; mnx = Math.min(mnx, sx); mxx = Math.max(mxx, sx); mny = Math.min(mny, sy); mxy = Math.max(mxy, sy); } return { mnx, mxx, mny, mxy }; };
      const cx = (box[0] + box[1]) / 2, cz = (box[4] + box[5]) / 2; let best = null;
      const at = (d, ly) => ({ pos: V(cx, ly + d * tilt, cz + d), lk: V(cx, ly, cz) });
      for (let d = 5; d <= 30 && !best; d += 0.25) {
        let ly = (box[2] + box[3]) / 2;
        for (let k = 0; k < 8; k++) { // 내용 가운데를 빈 공간 가운데로: 내용이 아래에 있으면 바라보는 점을 낮춘다
          const r = proj(at(d, ly).pos, at(d, ly).lk); const dc = (r.mny + r.mxy) / 2 - (top + bot) / 2;
          const wpp = (2 * Math.hypot(d, d * tilt) * Math.tan(c.fov * Math.PI / 360)) / H; ly -= dc * wpp;
        }
        const r = proj(at(d, ly).pos, at(d, ly).lk);
        if (r.mny >= top - 1 && r.mxy <= bot + 1 && r.mnx >= margin && r.mxx <= W - margin) best = at(d, ly);
      }
      if (!best) best = at(14, (box[2] + box[3]) / 2);
      camTo(best.pos, best.lk);
    };
    // 화면 좌표 → 3D 고르기
    const ray = new THREE.Raycaster(); ray.params.Line = { threshold: 0.12 };
    const pickAt = (ev, list) => { const r = glc.getBoundingClientRect(); const m = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, cam); const hits = ray.intersectObjects(list, true); if (!hits.length) return null; const partOf = h => { let o = h.object; while (o && !o.userData.part) o = o.parent; return o; }; let o = partOf(hits[0]); if (o?.userData.part === 'height' && hits[0].point.y < 0.3) { const b = hits.find(h => partOf(h)?.userData.part === 'base'); if (b) o = partOf(b); } return o; };

    /* ---------- 1단계: 탱크 펼치기 (말리는 옆면) ---------- */
    // 넓이 W, 높이 H인 직사각형을 k(0~1)만큼 둥글게 만다. k=1이면 반지름 r의 원기둥 둘레를 감는다 (W가 둘레보다 짧으면 틈, 길면 겹침)
    function rollGeo(W, H, r) { const g = new THREE.PlaneGeometry(W, H, 64, 1); g.userData.base = Float32Array.from(g.attributes.position.array); g.userData.W = W; g.userData.r = r; return g; }
    function roll(g, k) {
      // 평평할 때는 원기둥 앞면(z = r)에 닿아 있고, k = 1이면 반지름 r 원기둥을 감싼다
      const p = g.attributes.position, b = g.userData.base, r = g.userData.r;
      const Rr = r / Math.max(k, 1e-4);
      for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; const th = x / Rr; p.array[i * 3] = k < 1e-3 ? x : Math.sin(th) * Rr; p.array[i * 3 + 1] = y; p.array[i * 3 + 2] = k < 1e-3 ? r : Math.cos(th) * Rr - Rr + r; }
      p.needsUpdate = true; g.computeVertexNormals();
    }
    function edgeTex(label) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#7fa6c0'; g.fillRect(0, 0, 512, 256); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 250); for (let x = 32; x < 512; x += 32) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.9)'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(label, 256, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

    async function stage1() {
      for (let round = 0; round < 2; round++) {
        clear(); hud(`1단계 · 탱크 펼치기 ${round + 1}/2`);
        const r = round === 0 ? ri(2, 4) : ri(3, 6), Hh = ri(4, 9), C = f2(2 * r * PI);
        // 화면 크기: 반지름 r m → 3D 단위 sc
        const sc = 1.25 / r, rr = r * sc, hh = Math.min(3.2, Hh * sc), base = 0.05;
        // 부서진 탱크 유령
        const ghost = add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, hh, 48, 1, true), new THREE.MeshBasicMaterial({ color: GHOST, wireframe: true, transparent: true, opacity: 0.25 }))); ghost.position.set(0, hh / 2 + base, 0);
        const disc = (y) => { const m = add(new THREE.Mesh(new THREE.CircleGeometry(rr, 48), glowMat(0xb6d7ea, 0.95))); m.rotation.x = -Math.PI / 2; m.position.set(0, y, 0); return m; };
        const bot = disc(base + 0.002); const top = disc(base + hh); top.rotation.x = Math.PI / 2; top.visible = false;
        curFit = () => fitView([-rr * 1.6, rr * 1.6, 0, Math.max(hh, 1.2) + 0.2, -rr, rr], { tilt: 0.42 }); setTimeout(() => curFit?.(), 0);
        ask(`<b>기억 조각 · 배터리 저장소 탱크</b><br>밑면의 반지름 <b>${r} m</b>, 높이 <b>${Hh} m</b>인 원기둥 탱크예요. 옆면이 될 직사각형 조각을 골라 말아 보세요. <small>(원주율 3.14)</small>`);
        const right = { w: C, h: Hh }, wrongs = shuffle([{ w: 2 * r, h: Hh }, { w: f2(r * PI), h: Hh }, { w: C, h: f2(Hh / 2) }, { w: f2(4 * r * PI), h: Hh }]).slice(0, 2);
        const cards = shuffle([right, ...wrongs]);
        let done = false, miss = 0;
        while (!done) {
          const box = ui(`<div class="mmcards">${cards.map((c, i) => `<button class="mmcard" data-i="${i}"><i style="--w:${Math.min(100, c.w / (4 * r * PI) * 100)}%;--h:${Math.min(100, c.h / Hh * 70)}%"></i><span>가로 <b>${c.w} m</b> · 세로 <b>${c.h} m</b></span></button>`).join('')}</div><p class="mmhint" id="mHint">옆면을 말면 밑면의 가장자리를 한 바퀴 감싸요.</p>`);
          const ci = await new Promise(res => { box.querySelectorAll('.mmcard').forEach(b => b.onclick = () => { sfx('tick'); res(+b.dataset.i); }); window.__MGM = { solve: () => res(cards.indexOf(right)) }; });
          box.querySelectorAll('.mmcard').forEach(b => b.disabled = true);
          const c = cards[ci];
          // 말기 애니메이션
          const W3 = c.w * sc, H3 = Math.min(3.2, c.h * sc);
          const g = rollGeo(W3, H3, rr); const sheet = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: edgeTex(`${c.w} m`), roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.96, emissive: 0x2a4a60, emissiveIntensity: 0.6 })));
          sheet.position.set(0, H3 / 2 + base, 0); roll(g, 0);
          const t0 = performance.now(); sfx('whoosh');
          await new Promise(res => { tick = () => { const k = Math.min(1, (performance.now() - t0) / 1600); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; roll(g, e); if (k >= 1) { tick = null; res(); } }; });
          // 결과 판정
          const fitsW = Math.abs(c.w - C) < 0.01, fitsH = Math.abs(c.h - Hh) < 0.01;
          if (fitsW && fitsH) {
            top.visible = true; ghost.material.opacity = 0.08; sheet.material.emissiveIntensity = 1.1; sfx('good'); flash('good', '딱 맞아요!');
            ask(`<b>옆면의 가로 = 밑면의 둘레</b> = 지름 × 원주율 = ${2 * r} × 3.14 = <b>${C} m</b><br>옆면의 세로 = 원기둥의 높이 = <b>${Hh} m</b>`);
            await wait(2200); done = true;
          } else {
            mistakes++; miss++; hud(); sfx('bad');
            const msg = !fitsW ? (c.w < C ? '가로가 밑면의 둘레보다 짧아서 틈이 생겼어요' : '가로가 밑면의 둘레보다 길어서 겹쳐요') : '세로가 원기둥의 높이와 달라요';
            flash('bad', msg);
            $('#mHint').innerHTML = miss === 1 ? `${msg}. 옆면의 가로는 밑면 원의 <b>둘레</b>와 같아야 해.` : `밑면의 둘레 = 지름 × 3.14 = ${2 * r} × 3.14 = <b>${C} m</b>. 세로는 높이 ${Hh} m.`;
            await wait(1800); scene.remove(sheet); objs = objs.filter(o => o !== sheet); g.dispose();
          }
        }
      }
      steps++; hud();
    }

    /* ---------- 2단계: 원뿔 지붕과 구 ---------- */
    async function stage2() {
      clear(); hud('2단계 · 원뿔 지붕과 구 물탱크');
      const coneG = add(new THREE.Group()); coneG.position.set(-1.9, 0, 0);
      const cr = 1.4, ch = 2.6;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(cr, ch, 48, 1, true), glowMat(0x8fb3c9, 0.55)); cone.position.y = ch / 2 + 0.05; coneG.add(cone);
      const part = (o, id) => { o.userData.part = id; return o; };
      const baseDisc = part(new THREE.Mesh(new THREE.CircleGeometry(cr, 48), glowMat(0x6d8fa6, 0.55)), 'base'); baseDisc.rotation.x = -Math.PI / 2; baseDisc.position.y = 0.06; coneG.add(baseDisc);
      const apex = part(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), glowMat(0xff8a65, 1)), 'apex'); apex.position.y = ch + 0.05; coneG.add(apex);
      const tube = (a, b, rad, col, id) => { const d = b.clone().sub(a); const m = part(new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 10), glowMat(col, 1)), id); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); const fat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, d.length ? 1 : 1, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); fat.scale.y = m.geometry.parameters.height; m.add(fat); return m; };
      coneG.add(tube(V(0, ch + 0.05, 0), V(cr * 0.7071, 0.06, cr * 0.7071), 0.05, 0x4fc3f7, 'slant'));
      coneG.add(tube(V(0, ch + 0.05, 0), V(0, 0.06, 0), 0.035, 0xffd54f, 'height'));
      // 구
      const sphG = add(new THREE.Group()); sphG.position.set(2.1, 0, 0); const sr = 1.15;
      const sph = new THREE.Mesh(new THREE.SphereGeometry(sr, 40, 28), glowMat(0x8fb3c9, 0.45)); sph.position.y = sr + 0.1; sphG.add(sph);
      const ctr = part(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), glowMat(0xff8a65, 1)), 'center'); ctr.position.y = sr + 0.1; sphG.add(ctr);
      const rad = tube(V(0, sr + 0.1, 0), V(sr * 0.94, sr + 0.1 + sr * 0.34, 0), 0.045, 0x4fc3f7, 'radius'); sphG.add(rad);
      const fit2 = () => fitView([-1.9 - cr - 0.2, 2.1 + sr + 0.3, -0.1, ch + 0.35, -cr, cr]); curFit = fit2;
      const pickables = [baseDisc, apex, ...coneG.children.filter(c => c.userData.part === 'slant' || c.userData.part === 'height'), ctr, rad];
      const NAME = { apex: '원뿔의 꼭짓점', slant: '모선', height: '원뿔의 높이', base: '원뿔의 밑면', center: '구의 중심', radius: '구의 반지름' };
      const EXPL = { apex: '원뿔에서 뾰족한 점이 원뿔의 꼭짓점이에요.', slant: '원뿔의 꼭짓점과 밑면 둘레의 한 점을 이은 선분이 모선이에요. 모선은 셀 수 없이 많고 길이가 모두 같아요.', height: '원뿔의 꼭짓점에서 밑면에 수직으로 내린 선분의 길이가 높이예요.', base: '원뿔에서 평평한 원 모양의 면이 밑면이에요. 밑면은 1개예요.', center: '구에서 가장 안쪽에 있는 점이 구의 중심이에요.', radius: '구의 중심에서 구의 겉면의 한 점을 이은 선분이 구의 반지름이에요.' };
      const order = [...shuffle(['apex', 'slant', 'height', 'base']).slice(0, 3), pick(['center', 'radius'])];
      let spinning = true; tick = (dt) => { if (spinning) { coneG.rotation.y += dt * 0.35; sphG.rotation.y += dt * 0.35; } };
      for (const id of order) {
        ask(`<b>기억 조각 · 저장소 지붕(원뿔)과 물탱크(구)</b><br><span class="mmbig">${esc(NAME[id])}</span>${(NAME[id].charCodeAt(NAME[id].length - 1) - 0xac00) % 28 ? '을' : '를'} 눌러 보세요.`);
        ui(`<p class="mmhint" id="mHint">도형을 직접 눌러요. 천천히 돌아가요.</p>`);
        fit2();
        let miss = 0;
        await new Promise(res => {
          const onTap = ev => { const o = pickAt(ev, pickables); if (!o) return; const got = o.userData.part;
            if (got === id) { glc.removeEventListener('pointerdown', onTap); sfx('good'); flash('good', '맞아요!'); o.traverse(m => { if (m.material) { m.material.emissiveIntensity = 1.4; } }); $('#mHint').innerHTML = EXPL[id]; setTimeout(res, 1700); }
            else { mistakes++; miss++; hud(); sfx('bad'); flash('bad', `그건 ${NAME[got]}이에요`); $('#mHint').innerHTML = miss === 1 ? `${NAME[got]}을(를) 눌렀어요. ` + EXPL[id] : EXPL[id] + ' 색이 있는 선과 점을 잘 봐요.'; } };
          glc.addEventListener('pointerdown', onTap);
          window.__MGM = { solve: () => { glc.removeEventListener('pointerdown', onTap); res(); }, target: id, probe: name => { const o = pickables.find(p => p.userData.part === name); if (!o) return null; const w = new THREE.Vector3(); o.getWorldPosition(w); const v = w.project(cam); const r = glc.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } };
        });
      }
      spinning = false; tick = null;
      // 원기둥·원뿔·구 비교 한 문제
      const cmp = pick([
        ['원기둥과 원뿔에 모두 있는 것은?', '굽은 옆면', ['꼭짓점', '모선', '밑면 2개']],
        ['원뿔에는 있지만 원기둥에는 없는 것은?', '원뿔의 꼭짓점', ['밑면', '굽은 면', '높이']],
        ['구에 대한 설명으로 알맞은 것은?', '어느 방향에서 보아도 원 모양이다', ['밑면이 2개 있다', '꼭짓점이 1개 있다', '모선이 있다']],
      ]);
      const opts = shuffle([cmp[1], ...cmp[2]]);
      ask(`<b>정리</b><br>${esc(cmp[0])}`);
      let miss = 0;
      for (;;) {
        const box = ui(`<div class="mmopts">${opts.map((o, i) => `<button class="btn ghost" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="mmhint" id="mHint"></p>`);
        const ci = await new Promise(res => { box.querySelectorAll('button').forEach(b => b.onclick = () => res(+b.dataset.i)); window.__MGM = { solve: () => res(opts.indexOf(cmp[1])) }; });
        if (opts[ci] === cmp[1]) { sfx('good'); flash('good', '맞아요!'); await wait(900); break; }
        mistakes++; miss++; hud(); sfx('bad'); $('#mHint').textContent = '원기둥은 밑면 2개·꼭짓점 없음, 원뿔은 밑면 1개·꼭짓점 1개·모선, 구는 어디서 보아도 원이에요.';
      }
      steps++; hud();
    }

    /* ---------- 3단계: 장면 되살리기 ---------- */
    function solidMesh(kind, s = 1) {
      const m = glowMat(0xc5dcec, 0.98);
      const geo = kind === 'cyl' ? new THREE.CylinderGeometry(0.55 * s, 0.55 * s, 1.2 * s, 40) : kind === 'cone' ? new THREE.ConeGeometry(0.65 * s, 1.2 * s, 40) : kind === 'sph' ? new THREE.SphereGeometry(0.6 * s, 32, 22) : kind === 'prism' ? new THREE.CylinderGeometry(0.58 * s, 0.58 * s, 1.2 * s, 6) : new THREE.ConeGeometry(0.66 * s, 1.2 * s, 4);
      const o = new THREE.Mesh(geo, m); return o;
    }
    const KNAME = { cyl: '원기둥', cone: '원뿔', sph: '구', prism: '육각기둥', pyr: '사각뿔' };
    const CLUE = {
      cyl: ['위에서 보면 원, 앞에서 보면 직사각형', '서로 평행하고 합동인 원 모양 밑면이 2개, 옆면은 굽은 면', '꼭짓점이 없고, 굴리면 한 방향으로 곧게 굴러가는 모양'],
      cone: ['위에서 보면 원, 앞에서 보면 삼각형', '밑면은 원 1개, 뾰족한 꼭짓점이 1개', '모선이 있고 옆면이 굽은 면'],
      sph: ['어느 방향에서 보아도 원', '평평한 면도 꼭짓점도 없이 굽은 면만 있음', '중심에서 겉면까지의 거리가 어디나 같음'],
    };
    async function stage3() {
      clear(); hud('3단계 · 그날의 장면 되살리기');
      // 흐릿한 건물 실루엣: 하람 타워 아래층 저장소
      const sil = add(new THREE.Group());
      const sm = new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.95, transparent: true, opacity: 0.85 });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 5.5, 0.4), sm); wall.position.set(0, 2.75, -2.6); sil.add(wall);
      for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ color: i === 3 ? 0xffb066 : 0x3d4b58, transparent: true, opacity: 0.8 })); w.position.set(-3.2 + (i % 3) * 3.2, 3.2 + Math.floor(i / 3) * 1.4, -2.38); sil.add(w); }
      const stair = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 2.2), sm); stair.position.set(3.6, 0.9, -1.4); stair.rotation.x = -0.5; sil.add(stair);
      // 빈자리 3곳
      const kinds = ['cyl', 'cone', 'sph'];
      const SLOT = { cyl: V(-2.6, 0.65, -0.6), cone: V(0, 0.65, -0.6), sph: V(2.6, 0.7, -0.6) };
      const slotObj = {};
      for (const k of kinds) {
        const g = new THREE.Group(); g.position.copy(SLOT[k]);
        const ghost = solidMesh(k, 1.15); ghost.visible = false; g.add(ghost);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.85, 48), new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.7 })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.63; g.add(ring);
        add(g); slotObj[k] = { g, ring, ghost };
      }
      curFit = () => fitView([-3.5, 3.5, -0.05, 1.55, -1.4, 0.2], { tilt: 0.32 }); setTimeout(() => curFit?.(), 0);
      const layout = shuffle(kinds); // 왼쪽부터 슬롯 순서(=단서 카드 순서)
      layout.forEach((k, i) => slotObj[k].g.position.x = -2.6 + i * 2.6);
      const clue = Object.fromEntries(kinds.map(k => [k, pick(CLUE[k])]));
      const pieces = shuffle(['cyl', 'cone', 'sph', pick(['prism', 'pyr'])]);
      let filled = 0, sel = null, t0 = 0;
      tick = (dt, t) => { for (const k of kinds) { const s = slotObj[k]; if (!s.done) s.ring.material.opacity = 0.45 + Math.sin(t * 3 + s.g.position.x) * 0.25; else s.g.children[2] && (s.g.children[2].rotation.y += dt * 0.6); } };
      const render = () => {
        ask(`<b>기억 조각 · 하람 타워 아래층 배터리 저장소</b><br>단서에 맞는 입체를 골라 빈자리에 끼워 그날의 장면을 되살려요.`);
        const box = ui(`<div class="mmslots">${layout.map(k => `<button class="mmslot${slotObj[k].done ? ' done' : ''}" data-k="${k}" ${slotObj[k].done ? 'disabled' : ''}><small>빈자리</small><span>${slotObj[k].done ? `<b>${KNAME[k]}</b>` : esc(clue[k])}</span></button>`).join('')}</div>
          <div class="mmtray">${pieces.map(p => `<button class="mmpiece${sel === p ? ' sel' : ''}${pieces.used?.includes(p) ? ' used' : ''}" data-p="${p}" ${pieces.used?.includes(p) ? 'disabled' : ''}><i class="sh sh-${p}"></i>${KNAME[p]}</button>`).join('')}</div>
          <p class="mmhint" id="mHint">${sel ? `<b>${KNAME[sel]}</b>을(를) 골랐어요. 이제 알맞은 빈자리 카드를 눌러요.` : '아래에서 입체 조각을 먼저 고르세요.'}</p>`);
        box.querySelectorAll('.mmpiece').forEach(b => b.onclick = () => { sel = b.dataset.p; sfx('tick'); render(); });
        box.querySelectorAll('.mmslot').forEach(b => b.onclick = () => tryPlace(b.dataset.k));
      };
      let resolveStage; const doneP = new Promise(r => resolveStage = r);
      let miss = 0;
      const tryPlace = async k => {
        if (!sel) { sfx('bad'); $('#mHint').textContent = '먼저 아래에서 입체 조각을 골라요.'; return; }
        if (sel === k) {
          const s = slotObj[k]; s.done = true; pieces.used = [...(pieces.used || []), sel]; filled++;
          const m = solidMesh(k, 1.1); m.position.set(0, 0, 3); m.scale.setScalar(0.2); s.g.add(m); s.ring.material.color.set(0x69f0ae);
          const st = performance.now(); sfx('good'); flash('good', `${KNAME[k]} 맞아요!`);
          const anim = () => { const q = Math.min(1, (performance.now() - st) / 700); m.position.z = 3 * (1 - q); m.scale.setScalar(0.2 + 0.8 * q); if (q < 1) requestAnimationFrame(anim); }; anim();
          sel = null; render();
          if (filled === 3) { await wait(900); resolveStage(); }
        } else {
          mistakes++; miss++; hud(); sfx('bad'); flash('bad', `${KNAME[sel]}의 모양이 아니에요`);
          const why = { cyl: '원기둥은 위에서 보면 원, 앞에서 보면 직사각형이에요.', cone: '원뿔은 위에서 보면 원, 앞에서 보면 삼각형이고 꼭짓점이 1개예요.', sph: '구는 어느 방향에서 보아도 원이에요.', prism: '육각기둥은 밑면이 육각형이라 위에서 보면 원이 아니에요.', pyr: '사각뿔은 밑면이 사각형이라 위에서 보면 원이 아니에요.' };
          $('#mHint').innerHTML = why[sel] + (miss > 1 ? ` 단서 「${esc(clue[k])}」에 맞는 것은 <b>${KNAME[k]}</b>이에요.` : '');
        }
      };
      window.__MGM = { solve: async () => { for (const k of kinds) if (!slotObj[k].done) { sel = k; await tryPlace(k); } } };
      render();
      await doneP;
      // 장면이 되살아남: 불빛이 번지고 실루엣이 선명해짐
      ask('<b>장면이 되살아났어요</b><br>하람 타워 아래층 저장소. 원기둥 모양 배터리 탱크가 붉게 달아오르고 있어요.');
      ui('');
      const glow = new THREE.PointLight(0xff7a3d, 0, 18, 1.4); glow.position.set(slotObj.cyl.g.position.x, 1.2, 0.2); add(glow);
      const st = performance.now();
      tick = (dt, t) => { const q = Math.min(1, (performance.now() - st) / 3000); glow.intensity = 60 * q + Math.sin(t * 9) * 6 * q; sm.opacity = 0.85 + 0.15 * q; scene.fog.far = 34 - 10 * q; };
      curFit = null; camTo(V(0, 2.2, 6.4), V(0, 1.4, -1));
      await wait(3200);
      steps++; hud();
    }

    /* ---------- 진행 ---------- */
    (async () => {
      await panel(`<small>주요 퀘스트 · 수학 원기둥, 원뿔, 구</small><h1>기억 조각 전개도</h1>
        <p>오드리의 코어 깊은 곳, 도담의 기억이 부서진 채 흩어져 있어요. 조각들을 입체 모양에 맞게 다시 맞추면 9년 전 그날의 장면이 되살아나요.</p>
        <ul class="rules"><li><b>1 탱크 펼치기</b> — 원기둥 옆면이 될 직사각형을 골라 말아요. 가로는 밑면의 둘레와 같아야 해요.</li><li><b>2 원뿔 지붕과 구</b> — 3D 도형에서 꼭짓점·모선·높이·밑면, 구의 중심·반지름을 눌러요.</li><li><b>3 장면 되살리기</b> — 단서에 맞는 입체를 빈자리에 끼워요.</li></ul>
        <p class="actl"><b>조작</b> ${mobile ? '조각과 도형을 손가락으로 눌러요' : '조각과 도형을 마우스로 눌러요'}</p>
        <div class="mgbtns"><button class="btn" data-o="1">기억 속으로</button></div>`);
      sfx('glitch');
      await stage1();
      await stage2();
      await stage3();
      const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>기억 복원</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p>
        <p class="gfound">되살린 것: <b>원기둥 배터리 탱크 · 원뿔 지붕 · 구 물탱크가 있던 하람 타워 아래층 저장소</b></p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">기억을 재생한다</button></div>`);
      alive = false; ro.disconnect(); ro2.disconnect(); clear(); R.dispose(); R.forceContextLoss(); wrap.remove(); delete window.__MGM; if (E) E.paused = false;
      if (again === 0) { resolve(await playMemNet(E)); return; }
      resolve({ stars, mistakes });
    })();
    window.__MGM = { solve: () => {} };
  });
}
