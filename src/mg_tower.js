import { setGate, applyGate } from './arcade.js';
// 토니 4장 주요 퀘스트 「하람 타워 모형 다시 쌓기」 (수학 6-2-2 공간과 입체)
//  동네 역사관 해설 로봇이 맡긴 무너진 「옛 하람 타워」 모형을 쌓기나무로 다시 쌓음
//  ① 받침 설계도(위에서 본 모양 + 수) → 필요한 쌓기나무 개수
//  ② 층별로 본 모양대로 쌓기 (칸을 눌러 높이 0~3)
//  ③ 위·앞·옆에서 본 모양대로 쌓기 → 가장 적게 쓰는 개수
//  가운데 3D 화면에 쌓은 모형이 바로 보이고, 끌어서 돌려 볼 수 있음
import { THREE } from './engine.js';
import { h, esc, sfx } from './ui.js';
import { topViewTable, layerViews } from './quiz.js';

const R = 3, C = 3;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const sum = H => H.flat().reduce((a, b) => a + b, 0);
const frontOf = H => Array.from({ length: C }, (_, c) => Math.max(...H.map(r => r[c])));
const sideOf = H => H.map(r => Math.max(...r)); // 오른쪽에서 본 모양 (앞줄이 왼쪽)
const topOf = H => H.map(r => r.map(v => v > 0 ? 1 : 0));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function randH(minSum, maxSum, needTall = 2) {
  let H; do { H = Array.from({ length: R }, () => Array.from({ length: C }, () => (Math.random() < 0.22 ? 0 : ri(1, 3)))); } while (sum(H) < minSum || sum(H) > maxSum || Math.max(...H.flat()) < needTall || H[R - 1].every(v => !v));
  return H;
}
function minCount(top, front, side) {
  let best = Infinity; const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (top[r][c]) cells.push([r, c]);
  const H = Array.from({ length: R }, () => Array(C).fill(0));
  const rec = i => {
    if (i === cells.length) { if (same(frontOf(H), front) && same(sideOf(H), side)) best = Math.min(best, sum(H)); return; }
    const [r, c] = cells[i]; for (let v = 1; v <= Math.min(front[c], side[r]); v++) { H[r][c] = v; rec(i + 1); } H[r][c] = 0;
  };
  rec(0); return best;
}
// 앞·옆 모양 그림 (칸 기둥)
function colsSvg(vals, label) {
  const s = 22, W = vals.length * s, Hh = 3 * s;
  let g = `<rect x="0" y="${Hh}" width="${W}" height="3" fill="#90a4ae"/>`;
  vals.forEach((v, i) => { for (let k = 0; k < v; k++) g += `<rect x="${i * s + 1}" y="${Hh - (k + 1) * s + 1}" width="${s - 2}" height="${s - 2}" rx="2" fill="#ffcc80" stroke="#6d4c41" stroke-width="1.5"/>`; });
  return `<figure class="twv"><svg viewBox="-2 -2 ${W + 4} ${Hh + 8}" width="${W * 2.2}">${g}</svg><figcaption>${label}</figcaption></figure>`;
}
function topSvg(T) {
  const s = 22; let g = '';
  T.forEach((row, r) => row.forEach((v, c) => { g += `<rect x="${c * s + 1}" y="${r * s + 1}" width="${s - 2}" height="${s - 2}" rx="2" fill="${v ? '#ffcc80' : 'none'}" stroke="${v ? '#6d4c41' : '#546e7a'}" stroke-dasharray="${v ? '' : '3 3'}" stroke-width="1.5"/>`; }));
  return `<figure class="twv"><svg viewBox="-2 -2 ${C * s + 4} ${R * s + 4}" width="${C * s * 2.2}">${g}</svg><figcaption>위</figcaption></figure>`;
}

export function playTower() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgtw'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">모형 수리</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 3;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });

    // ---------- 3D 미리보기 ----------
    let R3 = null, raf = 0;
    const mk3d = cv => {
      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xfff3e0, 0x3e2f24, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 5); scene.add(sun);
      const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      const base = new THREE.Mesh(new THREE.BoxGeometry(C + 0.8, 0.2, R + 1.6), new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.8 })); base.position.set(0, -0.1, 0.4); scene.add(base);
      const grid = new THREE.GridHelper(3, 3, 0x9e8a6a, 0x9e8a6a); grid.position.y = 0.005; scene.add(grid);
      // 창문 무늬 콘크리트
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#cfc8bc'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#4e6a82'; x.fillRect(10, 12, 18, 16); x.fillRect(36, 12, 18, 16); x.fillRect(10, 38, 18, 16); x.fillRect(36, 38, 18, 16); x.strokeStyle = '#8d8478'; x.lineWidth = 3; x.strokeRect(1, 1, 62, 62);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), topM = new THREE.MeshStandardMaterial({ color: 0xbfb6a8, roughness: 0.9 });
      const geo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
      const blocks = new THREE.Group(); scene.add(blocks);
      // 방향 표지 (앞)
      const lbl = (() => { const q = document.createElement('canvas'); q.width = 128; q.height = 64; const y = q.getContext('2d'); y.fillStyle = '#ffd54f'; y.font = '900 44px "Noto Sans KR",sans-serif'; y.textAlign = 'center'; y.fillText('앞', 64, 48); const t = new THREE.CanvasTexture(q); return new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); })();
      lbl.rotation.x = -Math.PI / 2; lbl.position.set(0, 0.01, R / 2 + 0.9); scene.add(lbl);
      let yaw = 0.7, drag = null, auto = true, shown = null, anim = [];
      cv.addEventListener('pointerdown', e => { drag = e.clientX; auto = false; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (drag != null) { yaw -= (e.clientX - drag) * 0.012; drag = e.clientX; } });
      cv.addEventListener('pointerup', () => { drag = null; });
      const set = (H, grow = false) => {
        while (blocks.children.length) blocks.remove(blocks.children[0]); anim = [];
        if (!H) return; let n = 0;
        H.forEach((row, r) => row.forEach((v, cc) => { for (let k = 0; k < v; k++) { const m = new THREE.Mesh(geo, [mat, mat, k === v - 1 ? topM : mat, mat, mat, mat]); m.position.set(cc - (C - 1) / 2, k + 0.5, r - (R - 1) / 2); blocks.add(m); if (grow) { m.scale.setScalar(0.001); anim.push({ m, t: -n * 0.06 }); n++; } } }));
        shown = H;
      };
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const w = cv.clientWidth, hh = cv.clientHeight; if (!w || !hh) return;
        if (cv.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, hh, false);
        cam.aspect = w / hh; cam.updateProjectionMatrix();
        if (auto) yaw += 0.004;
        cam.position.set(Math.sin(yaw) * 7.2, 5.6, Math.cos(yaw) * 7.2); cam.lookAt(0, 1.0, 0);
        for (const a of anim) { a.t += 0.016 * 2.5; const k = Math.max(0, Math.min(1, a.t)); a.m.scale.setScalar(0.001 + k * (1 - 0.001)); }
        renderer.render(scene, cam);
      };
      loop();
      return { set, dispose: () => { cancelAnimationFrame(raf); geo.dispose(); mat.dispose(); topM.dispose(); tex.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); } };
    };
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard twwrap"><div class="tw3d"><canvas class="twcv"></canvas><small>끌어서 돌려 보기</small></div><div class="twside">${html}</div></div>`; A.scrollTop = 0; if (!R3) { R3 = mk3d(A.querySelector('.twcv')); } else { const old = R3; old.dispose(); R3 = mk3d(A.querySelector('.twcv')); } return A; };
    const gridHtml = H => `<div class="twgrid"><span class="twlab">뒤</span><div class="twcells">${H.map((row, r) => row.map((v, c) => `<button class="twc h${v}" data-r="${r}" data-c="${c}">${v || ''}</button>`).join('')).join('')}</div><span class="twlab">앞</span></div>`;
    const bindGrid = (A, H, onChange) => A.querySelectorAll('.twc').forEach(b => b.onclick = () => { const r = +b.dataset.r, c = +b.dataset.c; H[r][c] = (H[r][c] + 1) % 4; b.textContent = H[r][c] || ''; b.className = 'twc h' + H[r][c]; sfx('tick'); onChange(); });

    // ① 받침 설계도 → 개수
    const stage1 = () => new Promise(res => {
      hud('1단계 · 받침 설계도'); const H = randH(9, 15);
      const A = area(`<p class="gq">무너진 모형의 받침에 붙어 있던 설계도예요. 칸의 수만큼 쌓기나무를 쌓아요. <b>쌓기나무가 모두 몇 개</b> 필요할까요?</p>${topViewTable(H)}
        <div class="twans"><input id="twIn" type="number" inputmode="numeric" min="0" max="40" placeholder="?"><span>개</span><button class="btn" id="twOk">확인</button></div><div id="bReply"></div>`);
      R3.set(null);
      const ok = () => {
        const v = +$('#twIn').value; if (!$('#twIn').value) return;
        if (v === sum(H)) { sfx('good'); flash('good', '딱 맞아요'); R3.set(H, true); done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>${H.flat().filter(x => x).join(' + ')} = <b>${sum(H)}</b>개. 칸의 수가 그 자리 기둥의 높이예요.</p></div><div class="gbtns"><button class="btn" id="bNext">다음</button></div>`; $('#bNext').onclick = () => res(); $('#twOk').disabled = true; }
        else { mistakes++; hud(); sfx('bad'); flash('bad', '다시 세어 봐요'); $('#bReply').innerHTML = `<div class="brep meh"><p>칸에 적힌 수를 모두 더해 봐요. 빈칸은 0이에요.</p></div>`; }
      };
      $('#twOk').onclick = ok; $('#twIn').onkeydown = e => { if (e.key === 'Enter') ok(); };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); $('#twIn').value = sum(H); ok(); } };
    });
    // ② 층별 모양대로 쌓기
    const stage2 = () => new Promise(res => {
      hud('2단계 · 층별로 본 모양'); const T = randH(8, 16, 3); const H = Array.from({ length: R }, () => Array(C).fill(0));
      const A = area(`<p class="gq">역사관에 남아 있던 층별 사진이에요. 칸을 눌러 높이를 정하면(0→1→2→3) 왼쪽에 바로 쌓여요.</p>${layerViews(T)}${gridHtml(H)}<div class="gbtns"><button class="btn" id="twOk">다 쌓았어요</button></div><div id="bReply"></div>`);
      R3.set(H);
      bindGrid(A, H, () => R3.set(H));
      $('#twOk').onclick = () => {
        if (same(H, T)) { sfx('good'); flash('good', '층별 모양과 같아요'); done++; hud(); A.querySelectorAll('.twc').forEach(b => b.disabled = true); $('#twOk').disabled = true; $('#bReply').innerHTML = `<div class="brep ok"><p>1층 모양이 바닥 전체, 2층·3층에 칠해진 칸만 위로 더 쌓여요. 모두 <b>${sum(T)}</b>개.</p></div><div class="gbtns"><button class="btn" id="bNext">다음</button></div>`; $('#bNext').onclick = () => res(); }
        else { mistakes++; hud(); sfx('bad'); flash('bad', '어딘가 달라요'); let bad = 0; for (let k = 0; k < 3; k++) if (!same(H.map(r => r.map(v => v > k ? 1 : 0)), T.map(r => r.map(v => v > k ? 1 : 0)))) { bad = k + 1; break; } $('#bReply').innerHTML = `<div class="brep meh"><p><b>${bad}층</b> 모양부터 다시 비교해 봐요. 그 층 사진에 칠해진 칸은 높이가 ${bad} 이상이어야 해요.</p></div>`; }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); T.forEach((row, r) => row.forEach((v, c) => H[r][c] = v)); R3.set(H); $('#twOk').click(); } };
    });
    // ③ 위·앞·옆 모양 → 쌓기 → 가장 적은 개수
    const stage3 = () => new Promise(res => {
      hud('3단계 · 위·앞·옆에서 본 모양'); const T = randH(7, 14, 2); const top = topOf(T), front = frontOf(T), side = sideOf(T); const least = minCount(top, front, side);
      const H = Array.from({ length: R }, () => Array(C).fill(0));
      const views = `<div class="twviews">${topSvg(top)}${colsSvg(front, '앞')}${colsSvg(side.slice().reverse(), '오른쪽 옆')}</div>`;
      const A = area(`<p class="gq">마지막 사진은 위·앞·옆에서 찍은 것뿐이에요. 세 모양이 모두 같도록 쌓아 보세요.</p>${views}${gridHtml(H)}<div class="gbtns"><button class="btn" id="twOk">다 쌓았어요</button></div><div id="bReply"></div>`);
      R3.set(H); bindGrid(A, H, () => R3.set(H));
      let phase = 0;
      const askLeast = () => {
        phase = 1; $('#bReply').innerHTML = `<div class="brep ok"><p>세 방향 모양이 모두 같아요!</p></div><p class="gq2">이 세 모양이 되도록 쌓을 때, 쌓기나무를 <b>가장 적게</b> 쓰면 몇 개일까요?</p><div class="twans"><input id="twIn2" type="number" inputmode="numeric" min="0" max="40" placeholder="?"><span>개</span><button class="btn" id="twOk2">확인</button></div><div id="bReply2"></div>`;
        setTimeout(() => $('#bReply')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
        const ok2 = () => {
          if (!$('#twIn2').value) return; const v = +$('#twIn2').value;
          if (v === least) { sfx('good'); flash('good', '가장 적은 개수!'); done++; hud(); $('#twOk2').disabled = true; $('#bReply2').innerHTML = `<div class="brep ok"><p>위에서 본 칸마다 적어도 1개, 앞과 옆에서 보이는 높이를 맞추는 자리에만 더 쌓으면 <b>${least}</b>개면 돼요. 안 보이는 뒤쪽에 더 쌓아도 모양은 같아서, 개수는 한 가지로 정해지지 않아요.</p></div><div class="gbtns"><button class="btn" id="bNext">모형 완성</button></div>`; $('#bNext').onclick = () => res(); }
          else { mistakes++; hud(); sfx('bad'); flash('bad', v > least ? '더 줄일 수 있어요' : '그러면 모양이 달라져요'); $('#bReply2').innerHTML = `<div class="brep meh"><p>위에서 본 칸에는 모두 하나 이상. 앞·옆에서 가장 높은 기둥은 꼭 필요해요. 한 자리로 앞과 옆의 높이를 함께 맞출 수 있는지 찾아봐요.</p></div>`; }
        };
        $('#twOk2').onclick = ok2; $('#twIn2').onkeydown = e => { if (e.key === 'Enter') ok2(); };
      };
      $('#twOk').onclick = () => {
        const okT = same(topOf(H), top), okF = same(frontOf(H), front), okS = same(sideOf(H), side);
        if (okT && okF && okS) { sfx('good'); A.querySelectorAll('.twc').forEach(b => b.disabled = true); $('#twOk').disabled = true; askLeast(); }
        else { mistakes++; hud(); sfx('bad'); flash('bad', '모양이 달라요'); $('#bReply').innerHTML = `<div class="brep meh"><p>${[!okT && '위', !okF && '앞', !okS && '옆'].filter(Boolean).join('·')}에서 본 모양이 달라요. 그 방향에서 보이는 기둥 높이를 맞춰 봐요.</p></div>`; }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); if (phase === 0) { T.forEach((row, r) => row.forEach((v, c) => H[r][c] = v)); R3.set(H); $('#twOk').click(); } else { $('#twIn2').value = least; $('#twOk2').click(); } } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 수학 6-2-2 공간과 입체</small><h1>하람 타워 모형 다시 쌓기</h1><p>동네 역사관의 「옛 하람 타워」 모형이 무너졌다. 9년 전 그 타워. 남은 건 설계도와 사진 몇 장뿐이다.</p>
        <ul class="rules"><li>위에서 본 모양·층별 모양·앞과 옆 모양을 보고 쌓기나무로 다시 쌓기</li><li>칸을 누르면 높이가 0→1→2→3으로 바뀌고, 3D 모형에 바로 쌓여요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>하람 타워 모형 다시 쌓기</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      R3?.dispose(); wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playTower()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
