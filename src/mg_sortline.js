import { setGate, applyGate } from './arcade.js';
// 미니게임 「분류 라인」 — 수학 6-1-2 각기둥과 각뿔
import { THREE, IS_MOBILE, TOUCH, QUALITY } from './engine.js';
import { h, esc, sfx } from './ui.js';
import { svgPrismNet } from './quiz.js';
import { foldViewer, makePrism, makePyramid } from './net3d.js';

const NAMES = { 3: '삼각', 4: '사각', 5: '오각', 6: '육각' };
const COL = { prism: 0x5fb3e8, pyramid: 0xf2845c };

// 겨냥도처럼: 보이는 모서리는 실선, 가려진 모서리는 점선 / 밑면 모서리는 노란색으로 강조
const EDGE_SOLID = new THREE.LineBasicMaterial({ color: 0x0f1a24 });
const EDGE_BASE = new THREE.LineBasicMaterial({ color: 0xffd54f });
const EDGE_HIDDEN = new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.85, depthFunc: THREE.GreaterDepth, depthWrite: false });
const EDGE_HIDDEN_BASE = new THREE.LineDashedMaterial({ color: 0xffd54f, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.95, depthFunc: THREE.GreaterDepth, depthWrite: false });
function solidMesh(kind, n) {
  const g = kind === 'prism' ? new THREE.CylinderGeometry(0.5, 0.5, 0.75, n) : new THREE.ConeGeometry(0.58, 0.95, n);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL[kind] ^ (n * 0x050505), flatShading: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  // 모서리를 밑면 / 옆 모서리로 나누기
  const eg = new THREE.EdgesGeometry(g, 1), P = eg.attributes.position.array, hh = kind === 'prism' ? 0.375 : 0.475;
  const base = [], side = [];
  for (let i = 0; i < P.length; i += 6) {
    const y1 = P[i + 1], y2 = P[i + 4];
    const isBase = Math.abs(y1 - y2) < 1e-4 && (kind === 'prism' || y1 < 0) && Math.abs(Math.abs(y1) - hh) < 1e-3;
    (isBase ? base : side).push(...P.slice(i, i + 6));
  }
  const geo = arr => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return b; };
  const add = (arr, solid, dashed) => {
    const gg = geo(arr);
    const l = new THREE.LineSegments(gg, solid); l.renderOrder = 1; m.add(l);
    const d = new THREE.LineSegments(gg, dashed); d.computeLineDistances(); d.renderOrder = 2; m.add(d);
  };
  add(side, EDGE_SOLID, EDGE_HIDDEN); add(base, EDGE_BASE, EDGE_HIDDEN_BASE);
  // 꼭짓점 표시 (밑면)
  const dotG = new THREE.SphereGeometry(0.035, 8, 6), dotM = new THREE.MeshBasicMaterial({ color: 0xffd54f });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = kind === 'prism' ? 0.5 : 0.58; for (const y of kind === 'prism' ? [-hh, hh] : [-hh]) { const d = new THREE.Mesh(dotG, dotM); d.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.add(d); } }
  m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m); m.position.y = hh; grp.scale.setScalar(1.18); grp.userData = { kind, n, mesh: m };
  return grp;
}
function pyramidNetSvg(n, ok = true) {
  const e = 40, r = e / (2 * Math.sin(Math.PI / n)), ap = r * Math.cos(Math.PI / n), sl = 46, cx = 110, cy = 100;
  let s = `<svg viewBox="0 0 220 200" class="net">`;
  const pts = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  s += `<polygon class="base" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
  const tris = ok ? n : n - 1;
  for (let i = 0; i < tris; i++) { const a = pts[i], b = pts[(i + 1) % n]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy); s += `<polygon class="side" points="${a.join(',')} ${b.join(',')} ${mx + dx / d * sl},${my + dy / d * sl}"/>`; }
  return s + '</svg>';
}

export function playSortLine({ onExit } = {}) {
  return new Promise(resolve => {
    const wrap = h('div', 'mg'); document.body.appendChild(wrap);
    wrap.innerHTML = `
      <canvas class="mgc"></canvas>
      <div class="mghud"><div class="mgstage" id="mgStage"></div><div class="mgscore"><span id="mgCombo"></span><b id="mgScore">0</b></div><div class="mgprog"><i id="mgProg"></i></div></div>
      <div class="mgbins" id="mgBins"></div>
      <div class="mgflash" id="mgFlash"></div>
      <div class="mgpanel show" id="mgPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    // 3D 장면
    const cv = $('.mgc'); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !IS_MOBILE }); R.setPixelRatio(QUALITY.pixelRatio); R.shadowMap.enabled = QUALITY.shadows;
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
    const S = new THREE.Scene(); S.background = new THREE.Color(0x1d2731); S.fog = new THREE.Fog(0x1d2731, 12, 26);
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 60); cam.position.set(0, 4.9, 8.6); cam.lookAt(0, 0.1, -1.4);
    S.add(new THREE.HemisphereLight(0xdfefff, 0x334455, 1.2)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(3, 8, 4); sun.castShadow = QUALITY.shadows; S.add(sun);
    const beltTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2a3038'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3c444e'; g.fillRect(0, 0, 64, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 14); return t; })();
    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 18), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.7 })); belt.position.set(0, -0.1, -5); belt.receiveShadow = true; S.add(belt);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 18), new THREE.MeshStandardMaterial({ color: 0x55606c, metalness: 0.5, roughness: 0.4 })); frame.position.set(0, -0.6, -5); S.add(frame);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x313a44 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1; floor.receiveShadow = true; S.add(floor);
    const zone = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.02, 1.4), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.35 })); zone.position.set(0, 0.01, 1.2); S.add(zone);
    const bins3d = []; const binGroup = new THREE.Group(); S.add(binGroup);
    function makeBins(list) {
      binGroup.clear(); bins3d.length = 0;
      list.forEach((b, i) => {
        const x = (i - (list.length - 1) / 2) * (list.length > 2 ? 1.9 : 3.6);
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.2), new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.6 }));
        m.position.set(x, -0.45, 3.4); binGroup.add(m); bins3d.push(m);
      });
      $('#mgBins').innerHTML = list.map((b, i) => `<button class="mgbin" data-i="${i}" style="--c:#${b.color.toString(16).padStart(6, '0')}"><span class="k">${TOUCH.on ? '' : b.key}</span>${esc(b.label)}</button>`).join('');
      wrap.querySelectorAll('.mgbin').forEach(btn => btn.addEventListener('pointerdown', e => { e.preventDefault(); send(+btn.dataset.i); }));
    }
    const resize = () => { const w = innerWidth, hh = innerHeight; R.setSize(w, hh, false); cam.aspect = w / hh; cam.fov = w / hh < 1.3 ? 58 : 45; cam.updateProjectionMatrix(); };
    resize(); addEventListener('resize', resize);

    // 게임 상태
    let stage = null, items = [], fly = [], score = 0, combo = 0, right = 0, total = 0, shake = 0, alive = true, practice = false;
    const results = { s1: [0, 0], s2: [0, 0], s3: [0, 0] };
    const STAGES = {
      1: { title: '1단계 · 각기둥일까, 각뿔일까?', bins: [{ label: '각기둥', color: 0x3d8fd1, key: '←' }, { label: '각뿔', color: 0xe06a40, key: '→' }], count: 14, speed0: 1.4, speedUp: 0.07, gap: 2.4, kinds: ['prism', 'pyramid'], ns: [3, 4, 5, 6], judge: (it, i) => (it.kind === 'prism') === (i === 0) },
      2: { title: '2단계 · 밑면 모양으로 나눠라!', bins: [3, 4, 5, 6].map((n, i) => ({ label: NAMES[n] + '형 밑면', color: [0x7cb342, 0x29b6f6, 0xab47bc, 0xffa726][i], key: 'ZXCV'[i] + ' · ' + (n) })), count: 16, speed0: 1.5, speedUp: 0.06, gap: 2.2, kinds: ['prism', 'pyramid'], ns: [3, 4, 5, 6], judge: (it, i) => it.n === [3, 4, 5, 6][i] },
    };
    const key = e => {
      if (!stage) return;
      const st = STAGES[stage]; if (!st) return;
      if (stage === 1) { if (['ArrowLeft', 'KeyA'].includes(e.code)) send(0); if (['ArrowRight', 'KeyD'].includes(e.code)) send(1); }
      else { let i = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'].indexOf(e.code); if (i < 0) i = ['Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code); if (i < 0) i = ['Numpad3', 'Numpad4', 'Numpad5', 'Numpad6'].indexOf(e.code); if (i >= 0) send(i); }
    };
    addEventListener('keydown', key);
    // 밀어서 분류 (휴대폰: 좌우로 쓸기)
    let sx = null; cv.addEventListener('pointerdown', e => sx = e.clientX); cv.addEventListener('pointerup', e => { if (sx === null || stage !== 1) return; const dx = e.clientX - sx; if (Math.abs(dx) > 40) send(dx < 0 ? 0 : 1); sx = null; });

    let spawned = 0, spawnT = 0, speed = 1, st = null;
    function startStage(n, isPractice = false) {
      stage = n; practice = isPractice; st = STAGES[n];
      const cfg = isPractice ? { ...st, count: 5, speed0: 0.9, speedUp: 0 } : st; st = cfg;
      items.forEach(i => S.remove(i)); items = []; spawned = 0; spawnT = 0.5; speed = st.speed0; combo = 0;
      makeBins(st.bins); $('#mgStage').textContent = (isPractice ? '연습 · ' : '') + st.title; $('#mgBins').classList.add('show');
      updHud();
    }
    function spawn() {
      const kind = st.kinds[Math.random() * st.kinds.length | 0], n = st.ns[Math.random() * st.ns.length | 0];
      const it = solidMesh(kind, n); it.position.set(0, 0, -13); it.rotation.y = Math.PI / n * 0.5 + (Math.random() - 0.5) * 0.3; S.add(it); items.push(it); spawned++;
    }
    function active() { return items.find(i => !i.userData.done); }
    function send(i) {
      const it = active(); if (!it || it.position.z < -6) return;
      const good = st.judge(it.userData, i); it.userData.done = true;
      const target = bins3d[i].position.clone().add(new THREE.Vector3(0, 0.4, 0));
      fly.push({ it, from: it.position.clone(), to: target, t: 0 });
      grade(good, i);
    }
    function grade(good, binIndex) {
      if (!practice) { total++; results['s' + stage][1]++; if (good) { right++; results['s' + stage][0]++; } }
      if (good) { combo++; score += 100 + Math.min(combo, 10) * 20; sfx('ok'); flash('good', combo >= 3 ? `${combo} 연속!` : '좋아요!'); }
      else { combo = 0; sfx('bad'); shake = 0.35; flash('bad', binIndex === -1 ? '놓쳤어요!' : '다시 보세요!'); }
      if (binIndex >= 0) { const b = bins3d[binIndex]; b.material.emissive = new THREE.Color(good ? 0x2e7d32 : 0xc62828); setTimeout(() => b.material.emissive.set(0), 250); }
      updHud();
    }
    function flash(kind, text) { const f = $('#mgFlash'); f.className = 'mgflash ' + kind; f.textContent = text; void f.offsetWidth; f.classList.add('show'); }
    function updHud() {
      $('#mgScore').textContent = score; $('#mgCombo').textContent = combo >= 2 ? `콤보 ×${combo}` : '';
      $('#mgProg').style.width = st ? (spawned / st.count * 100) + '%' : '0';
    }

    // 3단계: 전개도로 포장하기
    async function stage3() {
      stage = 3; $('#mgBins').classList.remove('show'); $('#mgStage').textContent = '3단계 · 보너스 판: 전개도로 포장하기';
      const rounds = [['prism', 6], ['pyramid', 5], ['prism', 3]];
      for (let r = 0; r < rounds.length; r++) {
        const [kind, n] = rounds[r];
        const opts = kind === 'prism'
          ? [svgPrismNet(n, { rects: n, top: 0, bottom: Math.min(2, n - 1) }), svgPrismNet(n, { rects: n - 1, top: 0, bottom: 1 }), svgPrismNet(n, { rects: n, top: 0, both: true })]
          : [pyramidNetSvg(n, true), pyramidNetSvg(n, false), svgPrismNet(n, { rects: n, top: 0, bottom: 1 })];
        const order = [0, 1, 2].sort(() => Math.random() - 0.5);
        const pick = await panel(`
          <small>보너스 판 ${r + 1} / ${rounds.length}</small>
          <h2>이 상자를 포장할 전개도는?</h2>
          <div class="mgtarget" id="mgTarget"></div>
          <p class="mgtname">${NAMES[n]}${kind === 'prism' ? '기둥' : '뿔'}</p>
          <div class="nets">${order.map((o, i) => `<button class="netopt" data-o="${o}"><span class="k">${'①②③'[i]}</span>${opts[o]}</button>`).join('')}</div>
          <div class="mgtime"><i id="mgT"></i></div>`, { onMount: el => {
            const v = foldViewer(el.querySelector('#mgTarget'), kind === 'prism' ? makePrism(n) : makePyramid(n), { auto: false }); v.set(1); el._v = v;
            const bar = el.querySelector('#mgT'); const t0 = performance.now(); const tick = () => { if (!el.isConnected || el._done) return; const left = 1 - (performance.now() - t0) / 15000; bar.style.transform = `scaleX(${Math.max(0, left)})`; if (left <= 0) el._resolve(-1); else requestAnimationFrame(tick); }; tick();
          }, buttons: '.netopt' });
        const good = pick === 0; results.s3[1]++; total++; if (good) { results.s3[0]++; right++; score += 300; sfx('good'); } else sfx('bad');
        await panel(`<h2>${good ? '딱 맞게 포장했어요!' : pick === -1 ? '시간이 다 됐어요' : '그 전개도로는 상자가 안 닫혀요'}</h2><div class="mgtarget" id="mgFold"></div><p>${kind === 'prism' ? `${NAMES[n]}기둥 전개도: 옆면 직사각형 ${n}개 + 밑면 ${NAMES[n]}형 2개(서로 반대쪽)` : `${NAMES[n]}뿔 전개도: 밑면 ${NAMES[n]}형 1개 + 옆면 삼각형 ${n}개`}</p><button class="btn" data-o="1">다음</button>`, { onMount: el => { const v = foldViewer(el.querySelector('#mgFold'), kind === 'prism' ? makePrism(n) : makePyramid(n)); el._v = v; } });
        updHud();
      }
    }
    // 패널 (시작·규칙·결과·보너스)
    function panel(html, { onMount, buttons = 'button' } = {}) {
      html = applyGate(html);
      return new Promise(res => {
        const p = $('#mgPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show');
        const card = p.firstChild; card._resolve = v => { if (card._done) return; card._done = true; card._v?.dispose(); p.classList.remove('show'); res(v); };
        card.querySelectorAll(buttons).forEach(b => b.addEventListener('click', () => card._resolve(+b.dataset.o)));
        onMount?.(card);
      });
    }
    function runConveyor(n, isPractice) {
      return new Promise(res => { startStage(n, isPractice); stageDone = res; });
    }
    let stageDone = null;

    window.__MG = { active: () => active()?.userData, stage: () => stage, send, z: () => active()?.position.z, start: n => { $('#mgPanel').classList.remove('show'); startStage(n); } };
    // 반복
    const clock = new THREE.Clock();
    function loop() {
      if (!alive) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      beltTex.offset.y += dt * speed * 0.8;
      if (st && (stage === 1 || stage === 2)) {
        spawnT -= dt;
        if (spawned < st.count && spawnT <= 0) { spawn(); spawnT = st.gap / speed * 1.2; speed += st.speedUp; }
        for (const it of items) {
          if (it.userData.done) continue;
          it.position.z += speed * dt;
          if (it.position.z > 2.2) { it.userData.done = true; grade(false, -1); fly.push({ it, from: it.position.clone(), to: new THREE.Vector3(0, -2, 5), t: 0 }); }
        }
        const a = active(); zone.material.opacity = a && a.position.z > -1 ? 0.6 : 0.3;
        items.forEach(i => i.children[0].material.emissive?.set(i === a && i.position.z > -6 ? 0x223344 : 0x000000));
        if (spawned >= st.count && items.every(i => i.userData.done) && fly.length === 0 && stageDone) { const d = stageDone; stageDone = null; stage = 0; setTimeout(d, 500); }
      }
      for (let k = fly.length - 1; k >= 0; k--) {
        const f = fly[k]; f.t += dt * 2.6; const t = Math.min(1, f.t);
        f.it.position.lerpVectors(f.from, f.to, t); f.it.position.y += Math.sin(t * Math.PI) * 1.4; f.it.rotation.x += dt * 6;
        if (t >= 1) { S.remove(f.it); items = items.filter(i => i !== f.it); fly.splice(k, 1); }
      }
      cam.position.x = shake > 0 ? (Math.random() - 0.5) * shake * 0.5 : 0; cam.lookAt(0, 0.1, -1.4); shake = Math.max(0, shake - dt);
      R.render(S, cam); requestAnimationFrame(loop);
    }
    loop();

    const RULES = `<ul class="rules"><li><b>1단계</b> 컨베이어로 오는 입체를 <b>각기둥</b> / <b>각뿔</b> 상자로 보내요. ${TOUCH.on ? '아래 버튼을 누르거나 화면을 좌우로 쓸어요.' : '← → 키나 아래 버튼을 써요.'}</li><li><b>2단계</b> 이번엔 <b>밑면 모양</b>(삼각·사각·오각·육각)으로 나눠요. ${IS_MOBILE ? '' : '<b>Z X C V</b> 키나 숫자 <b>3 4 5 6</b> 키(밑면의 변 수)도 돼요.'}</li><li>노란 선이 <b>밑면</b>이에요. 뒤에 숨은 모서리는 <b>점선</b>으로 보여요.</li><li><b>3단계</b> 보너스 판! 상자를 포장할 수 있는 <b>전개도</b>를 골라요.</li><li>점점 빨라져요. 파란 줄에 들어온 입체부터 보내세요.</li></ul>`;

    (async () => {
      let mode = await panel(`<small>미니게임 · 수학 각기둥과 각뿔</small><h1>분류 라인</h1><p>순환센터 컨베이어 1번 라인. 오늘의 할당량을 처리하세요!</p>${RULES}<div class="mgbtns"><button class="btn ghost" data-o="0">연습해 보기</button><button class="btn" data-o="1">시작하기</button></div>`);
      while (mode === 0) {
        await runConveyor(1, true);
        mode = await panel(`<h2>연습 끝!</h2><p>감 잡았나요? 이제 진짜로 해 봐요.</p><div class="mgbtns"><button class="btn ghost" data-o="0">한 번 더 연습</button><button class="btn" data-o="1">시작하기</button></div>`);
      }
      score = 0; right = 0; total = 0; for (const k in results) results[k] = [0, 0];
      await runConveyor(1, false);
      await panel(`<h2>1단계 통과!</h2><p>${results.s1[0]} / ${results.s1[1]} 정확하게 분류했어요.</p><p>다음은 밑면 모양으로 나눠요. 각기둥과 각뿔이 섞여서 와요!</p><button class="btn" data-o="1">2단계 시작</button>`);
      await runConveyor(2, false);
      await panel(`<h2>2단계 통과!</h2><p>${results.s2[0]} / ${results.s2[1]} 정확하게 분류했어요.</p><p>마지막 보너스 판: 상자를 전개도로 포장해요.</p><button class="btn" data-o="1">보너스 판</button>`);
      await stage3();
      const acc = total ? right / total : 0, stars = acc >= 0.95 ? 3 : acc >= 0.8 ? 2 : acc >= 0.6 ? 1 : 0;
      sfx('good');
      setGate(stars);
      const again = await panel(`<small>결과</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>정확도 <b>${Math.round(acc * 100)}%</b> · 점수 <b>${score}</b></p><table class="mgres"><tr><td>1단계 각기둥·각뿔</td><td>${results.s1.join(' / ')}</td></tr><tr><td>2단계 밑면 모양</td><td>${results.s2.join(' / ')}</td></tr><tr><td>3단계 전개도</td><td>${results.s3.join(' / ')}</td></tr></table><div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      if (again === 0) { cleanup(); resolve(playSortLine({ onExit })); return; }
      cleanup(); resolve({ stars, accuracy: acc, score });
    })();
    function cleanup() { alive = false; removeEventListener('keydown', key); removeEventListener('resize', resize); S.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); }); R.dispose(); R.forceContextLoss(); wrap.remove(); }
  });
}
