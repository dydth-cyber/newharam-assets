import { setGate, applyGate } from './arcade.js';
// 미니게임 「그래프 조립」 — 수학 6-1-6 여러 가지 그래프 (띠그래프·원그래프)
import { h, esc, sfx } from './ui.js';
import { IS_MOBILE, TOUCH } from './engine.js';

const COL = ['#ff8a65', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8'];
const ROUNDS = {
  strip: [
    { title: '이번 달 순환센터 처리량', unit: 't', items: [['금속', 160], ['플라스틱', 100], ['종이', 80], ['유리', 60]] },
    { title: '처리 품목별 작업 로봇 수', unit: '대', items: [['분류', 100], ['운반', 75], ['정비', 50], ['충전 대기', 25]] },
  ],
  pie: [
    { title: '로봇 하루 작업 시간 (20시간)', unit: '시간', items: [['분류', 10], ['운반', 5], ['정비', 3], ['충전', 2]] },
    { title: '6월 작업 사고 원인 (20건)', unit: '건', items: [['부품 고장', 8], ['충돌', 6], ['기타', 4], ['과열', 2]] },
  ],
};
const JULY = [['부품 고장', 12], ['충돌', 8], ['기타', 6], ['과열', 14]]; // 40건
const pct = (items) => { const t = items.reduce((a, [, v]) => a + v, 0); return items.map(([n, v]) => [n, v, Math.round(v / t * 100)]); };

export function playGraph() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg"></div>
      <div class="mghud"><div class="mgstage" id="gStage"></div><div class="mgscore"><span id="gTime"></span><b id="gScore">0</b></div><div class="mgprog"><i id="gProg"></i></div></div>
      <div class="ggarea" id="gArea"></div>
      <div class="mgflash" id="gFlash"></div>
      <div class="mgpanel show" id="gPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let score = 0, mistakes = 0, t0 = 0, timer = 0, stepsDone = 0; const TOTAL_STEPS = 5;
    const flash = (k, t) => { const f = $('#gFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const hud = (stage) => { $('#gStage').textContent = stage; $('#gScore').textContent = score; $('#gProg').style.width = (stepsDone / TOTAL_STEPS * 100) + '%'; };
    const tick = () => { if (!t0) return; const s = Math.floor((performance.now() - t0) / 1000); $('#gTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    timer = setInterval(tick, 500);
    function panel(html) { html = applyGate(html); return new Promise(res => { const p = $('#gPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); res(+b.dataset.o); }); }); }
    const table = (r, withPct = false) => `<table class="gtab"><tr><th>${esc(r.title)}</th>${r.items.map(([n], i) => `<td><i style="background:${COL[i]}"></i>${esc(n)}</td>`).join('')}<td>합계</td></tr><tr><th>${esc(r.unit)}</th>${r.items.map(([, v]) => `<td>${v}</td>`).join('')}<td>${r.items.reduce((a, [, v]) => a + v, 0)}</td></tr>${withPct ? `<tr><th>비율</th>${pct(r.items).map(([, , p]) => `<td>${p}%</td>`).join('')}<td>100%</td></tr>` : ''}</table>`;

    /* ---------- 1단계: 띠그래프 칠하기 ---------- */
    function stripRound(r, practice = false) {
      return new Promise(res => {
        const P = pct(r.items), CELLS = 20; const cells = Array(CELLS).fill(-1); let cur = 0, painting = false, tries = 0;
        const A = $('#gArea');
        A.innerHTML = `<div class="gcard">
          <p class="gq">표를 보고 비율(%)을 구해, 띠그래프의 칸(한 칸 = 5%)을 칠하세요. ${practice ? '<b>연습</b>' : ''}</p>
          ${table(r)}
          <div class="gchips">${P.map(([n], i) => `<button class="gchip ${i === 0 ? 'on' : ''}" data-i="${i}" style="--c:${COL[i]}"><i></i>${esc(n)} <em id="gc${i}">0%</em></button>`).join('')}</div>
          <svg class="gstrip" viewBox="0 0 620 90" id="gStrip">${cells.map((_, k) => `<rect class="cell" data-k="${k}" x="${10 + k * 30}" y="10" width="30" height="52"/>`).join('')}
            ${Array.from({ length: 11 }, (_, k) => `<line x1="${10 + k * 60}" y1="64" x2="${10 + k * 60}" y2="72" class="tk"/><text x="${10 + k * 60}" y="86" class="tkl">${k * 10}</text>`).join('')}</svg>
          <div class="gbtns"><button class="btn ghost" id="gClear">모두 지우기</button><button class="btn" id="gCheck">확인</button></div>
          <p class="ghint" id="gHint">${TOUCH.on ? '항목을 고른 뒤 칸을 손가락으로 쓸어서 칠해요. 칠한 칸을 다시 누르면 지워져요.' : '항목을 고른 뒤 칸을 끌어서 칠해요. 칠한 칸을 다시 누르면 지워져요. (숫자키 1~4로 항목 선택)'}</p></div>`;
        const svg = $('#gStrip');
        const draw = () => { svg.querySelectorAll('.cell').forEach((c, k) => { c.style.fill = cells[k] < 0 ? '' : COL[cells[k]]; c.classList.toggle('filled', cells[k] >= 0); }); P.forEach((_, i) => { $('#gc' + i).textContent = cells.filter(x => x === i).length * 5 + '%'; }); };
        const pick = i => { cur = i; A.querySelectorAll('.gchip').forEach((b, j) => b.classList.toggle('on', j === i)); };
        A.querySelectorAll('.gchip').forEach(b => b.onclick = () => pick(+b.dataset.i));
        const key = e => { const i = '1234'.indexOf(e.key); if (i >= 0 && i < P.length) pick(i); }; addEventListener('keydown', key);
        let mode = 1;
        const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.classList?.contains('cell') ? +el.dataset.k : -1; };
        svg.addEventListener('pointerdown', e => { const k = cellAt(e.clientX, e.clientY); if (k < 0) return; painting = true; mode = cells[k] === cur ? 0 : 1; cells[k] = mode ? cur : -1; sfx('tick'); draw(); svg.setPointerCapture(e.pointerId); });
        svg.addEventListener('pointermove', e => { if (!painting) return; const k = cellAt(e.clientX, e.clientY); if (k < 0) return; const v = mode ? cur : -1; if (cells[k] !== v) { cells[k] = v; sfx('tick'); draw(); } });
        svg.addEventListener('pointerup', () => painting = false); svg.addEventListener('pointercancel', () => painting = false);
        $('#gClear').onclick = () => { cells.fill(-1); draw(); };
        $('#gCheck').onclick = () => {
          tries++;
          const wrong = P.map(([n, , p], i) => cells.filter(x => x === i).length * 5 !== p ? n : null).filter(Boolean);
          const empty = cells.includes(-1);
          if (!wrong.length && !empty) { sfx('good'); flash('good', '완성!'); score += practice ? 0 : Math.max(100, 400 - (tries - 1) * 100); removeEventListener('keydown', key); setTimeout(() => res(tries), 700); return; }
          if (!practice) mistakes++;
          sfx('bad'); flash('bad', '다시 보세요');
          const P1 = P[0];
          $('#gHint').innerHTML = `<b>${esc(wrong[0] || '빈 칸')}</b>${wrong.length ? ` — ${esc(wrong[0])}은(는) ${r.items.find(x => x[0] === wrong[0])[1]} ÷ ${r.items.reduce((a, [, v]) => a + v, 0)} × 100 = ? % 예요. 한 칸이 5%니까 칸 수 = 비율 ÷ 5` : '이 남아 있어요. 띠그래프는 100%를 빈틈없이 채워야 해요.'}`;
        };
        draw();
        window.__MGG = { solve: () => { cells.fill(-1); let k = 0; P.forEach(([, , p], i) => { for (let j = 0; j < p / 5; j++) cells[k++] = i; }); draw(); $('#gCheck').click(); } };
      });
    }

    /* ---------- 2단계: 원그래프 조립 ---------- */
    function pieRound(r, practice = false) {
      return new Promise(res => {
        const P = pct(r.items); const ends = []; let cur = 0, dragging = false, tries = 0, angle = 0;
        const A = $('#gArea'); const R = 120, C = 150;
        A.innerHTML = `<div class="gcard gpie">
          <p class="gq">항목 순서대로 부채꼴을 만드세요. 원 둘레를 끌어 끝을 정하고 [이 항목 확정]을 누르세요. (눈금 한 칸 = 5%) ${practice ? '<b>연습</b>' : ''}</p>
          ${table(r)}
          <div class="gpiewrap"><svg viewBox="0 0 300 300" id="gPie" class="gpiesvg"></svg>
          <div class="gside"><div id="gNow" class="gnow"></div><div class="gbtns col"><button class="btn ghost" id="gUndo">한 칸 되돌리기</button><button class="btn" id="gLock">이 항목 확정</button></div><p class="ghint" id="gHint"></p></div></div></div>`;
        const svg = $('#gPie');
        const pt = (p, rr = R) => { const a = -Math.PI / 2 + p / 100 * Math.PI * 2; return [C + rr * Math.cos(a), C + rr * Math.sin(a)]; };
        const wedge = (a, b, col) => { if (b - a <= 0) return ''; if (b - a >= 99.9) return `<circle cx="${C}" cy="${C}" r="${R}" fill="${col}"/>`; const [x1, y1] = pt(a), [x2, y2] = pt(b); return `<path d="M${C} ${C} L${x1} ${y1} A${R} ${R} 0 ${b - a > 50 ? 1 : 0} 1 ${x2} ${y2} Z" fill="${col}" stroke="#0e1621" stroke-width="2"/>`; };
        const start = () => ends.length ? ends[ends.length - 1] : 0;
        const draw = () => {
          let s = `<circle cx="${C}" cy="${C}" r="${R}" class="pbg"/>`;
          let a = 0; ends.forEach((e, i) => { s += wedge(a, e, COL[i]); const m = (a + e) / 2, [lx, ly] = pt(m, R * 0.62); s += `<text x="${lx}" y="${ly + 5}" text-anchor="middle" class="fl">${e - a}%</text>`; a = e; });
          if (cur < P.length) s += `<g opacity=".85">${wedge(start(), angle, COL[cur])}</g>`;
          for (let k = 0; k < 20; k++) { const [x1, y1] = pt(k * 5, R + 2), [x2, y2] = pt(k * 5, R + (k % 2 ? 9 : 14)); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="tk"/>`; }
          if (cur < P.length) { const [hx, hy] = pt(angle, R); s += `<circle cx="${hx}" cy="${hy}" r="13" class="phandle"/>`; }
          svg.innerHTML = s;
          $('#gNow').innerHTML = cur < P.length ? `<i style="background:${COL[cur]}"></i><b>${esc(P[cur][0])}</b> ${angle - start()}%` : '<b>모두 확정!</b>';
        };
        const setFromPointer = e => {
          const rc = svg.getBoundingClientRect(); const x = (e.clientX - rc.left) / rc.width * 300 - C, y = (e.clientY - rc.top) / rc.height * 300 - C;
          let a = Math.atan2(y, x) + Math.PI / 2; if (a < 0) a += Math.PI * 2; let p = Math.round(a / (Math.PI * 2) * 20) * 5; if (p === 0 && angle > 50) p = 100;
          const minP = start() + 5, maxP = 100 - (P.length - cur - 1) * 5;
          p = Math.max(minP, Math.min(maxP, p)); if (p !== angle) { angle = p; sfx('tick'); draw(); }
        };
        svg.addEventListener('pointerdown', e => { if (cur >= P.length) return; dragging = true; svg.setPointerCapture(e.pointerId); setFromPointer(e); });
        svg.addEventListener('pointermove', e => dragging && setFromPointer(e));
        svg.addEventListener('pointerup', () => dragging = false);
        const key = e => { if (cur >= P.length) return; if (e.code === 'ArrowRight' || e.code === 'ArrowUp') { angle = Math.min(100 - (P.length - cur - 1) * 5, angle + 5); draw(); } if (e.code === 'ArrowLeft' || e.code === 'ArrowDown') { angle = Math.max(start() + 5, angle - 5); draw(); } if (e.code === 'Enter') $('#gLock').click(); };
        addEventListener('keydown', key);
        $('#gUndo').onclick = () => { if (ends.length) { ends.pop(); cur = ends.length; angle = Math.min(100, start() + 5); sfx('tick'); draw(); } };
        $('#gLock').onclick = () => {
          if (cur >= P.length) return;
          if (cur === P.length - 1) angle = 100;
          const got = angle - start(), want = P[cur][2];
          if (got !== want) { tries++; if (!practice) mistakes++; sfx('bad'); flash('bad', '다시 보세요'); $('#gHint').innerHTML = `<b>${esc(P[cur][0])}</b> ${P[cur][1]} ÷ ${r.items.reduce((a, [, v]) => a + v, 0)} × 100 = ? %. 눈금 한 칸은 5%예요.`; return; }
          ends.push(angle); cur++; sfx('ok'); $('#gHint').textContent = '';
          if (cur === P.length) { draw(); sfx('good'); flash('good', '완성!'); score += practice ? 0 : Math.max(100, 400 - tries * 100); removeEventListener('keydown', key); setTimeout(() => res(tries), 800); return; }
          angle = Math.min(100, start() + 5); draw();
        };
        angle = 5; draw();
        window.__MGG = { solve: async () => { while (cur < P.length) { angle = start() + P[cur][2]; $('#gLock').click(); await new Promise(r => setTimeout(r, 50)); } } };
      });
    }

    /* ---------- 3단계: 보고서 검토 (발견) ---------- */
    function reviewRound() {
      return new Promise(res => {
        const J = pct(JULY), Jn = pct(ROUNDS.pie[1].items);
        const strip = (P, id, clickable) => { let x = 10; return `<svg viewBox="0 0 620 70" class="gstrip2" id="${id}">${P.map(([n, , p], i) => { const w = p / 100 * 600; const s = `<g class="${clickable ? 'seg' : ''}" data-n="${esc(n)}"><rect x="${x}" y="8" width="${w}" height="46" fill="${COL[['부품 고장', '충돌', '기타', '과열'].indexOf(n)]}" stroke="#0e1621" stroke-width="2"/><text x="${x + w / 2}" y="37" text-anchor="middle" class="fl">${esc(n)} ${p}%</text></g>`; x += w; return s; }).join('')}</svg>`; };
        const A = $('#gArea');
        A.innerHTML = `<div class="gcard"><p class="gq">보고서를 검토하세요. 6월과 7월의 <b>사고 원인</b> 띠그래프예요.</p>
          <p class="glab">6월 (20건)</p>${strip(Jn, 'gJune', false)}<p class="glab">7월 (40건)</p>${strip(J, 'gJuly', true)}
          <p class="gq2" id="gQ">① 6월보다 7월에 <b>비율이 가장 많이 늘어난</b> 사고 원인을 7월 그래프에서 눌러 보세요.</p>
          <div id="gStep2"></div><p class="ghint" id="gHint"></p></div>`;
        let tries = 0;
        A.querySelectorAll('#gJuly .seg').forEach(g => g.onclick = () => {
          if (g.dataset.n !== '과열') { tries++; mistakes++; sfx('bad'); flash('bad', '다시 보세요'); $('#gHint').textContent = '항목마다 7월 비율 − 6월 비율을 비교해 봐요.'; return; }
          sfx('good'); g.classList.add('found'); flash('good', '찾았다!'); score += Math.max(100, 300 - tries * 100);
          $('#gQ').innerHTML = '① 과열: 10% → 35% (<b>3.5배</b>로 늘었어요)';
          $('#gStep2').innerHTML = `<p class="gq2">② 7월 사고는 모두 40건이에요. <b>과열 사고는 몇 건</b>일까요?</p><div class="fields"><label><input id="gN" inputmode="numeric" autocomplete="off"> 건</label><button class="btn" id="gN2">확인</button></div>`;
          const inp = $('#gN'); inp.focus();
          $('#gN2').onclick = () => { if (+inp.value === 14) { sfx('good'); flash('good', '정확해요!'); score += 300; setTimeout(() => res(), 900); } else { mistakes++; sfx('bad'); flash('bad', '다시'); $('#gHint').textContent = '40 × 35/100 = ?'; } };
          inp.addEventListener('keydown', e => e.key === 'Enter' && $('#gN2').click());
        });
        window.__MGG = { solve: async () => { A.querySelector('#gJuly .seg[data-n="과열"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); $('#gN').value = '14'; $('#gN2').click(); } };
      });
    }

    (async () => {
      let mode = await panel(`<small>미니게임 · 수학 여러 가지 그래프</small><h1>그래프 조립</h1><p>감독관 버논의 지시: <b>"작업량 20% 증가"의 근거 보고서</b>를 그래프로 완성하라.</p>
        <ul class="rules"><li><b>1단계 띠그래프</b> — 표를 보고 비율을 구해 칸을 칠해요. 한 칸은 5%.</li><li><b>2단계 원그래프</b> — 원 둘레를 끌어 부채꼴을 만들어요.</li><li><b>3단계 보고서 검토</b> — 두 그래프를 비교해 숨은 사실을 찾아요.</li><li>틀릴 때마다 별이 줄어요. 비율 = 항목 ÷ 합계 × 100</li></ul>
        <div class="mgbtns"><button class="btn ghost" data-o="0">연습해 보기</button><button class="btn" data-o="1">시작하기</button></div>`);
      while (mode === 0) {
        hud('연습 · 띠그래프'); await stripRound({ title: '연습: 반 친구들이 좋아하는 계절', unit: '명', items: [['여름', 10], ['겨울', 6], ['봄', 4]] }, true);
        mode = await panel(`<h2>연습 끝!</h2><p>비율 ÷ 5 = 칠할 칸 수. 감 잡았나요?</p><div class="mgbtns"><button class="btn ghost" data-o="0">한 번 더</button><button class="btn" data-o="1">시작하기</button></div>`);
      }
      t0 = performance.now(); score = 0; mistakes = 0; stepsDone = 0;
      for (const r of ROUNDS.strip) { hud('1단계 · 띠그래프 조립'); await stripRound(r); stepsDone++; hud('1단계 · 띠그래프 조립'); }
      await panel(`<h2>1단계 통과!</h2><p>이번엔 원그래프예요. 같은 원리로 부채꼴의 크기를 정해요.</p><button class="btn" data-o="1">2단계 시작</button>`);
      for (const r of ROUNDS.pie) { hud('2단계 · 원그래프 조립'); await pieRound(r); stepsDone++; hud('2단계 · 원그래프 조립'); }
      await panel(`<h2>2단계 통과!</h2><p>마지막으로 7월 사고 자료가 들어왔어요. 보고서에 붙이기 전에 검토해요.</p><button class="btn" data-o="1">3단계 시작</button>`);
      hud('3단계 · 보고서 검토'); await reviewRound(); stepsDone++; hud('3단계 · 보고서 검토');
      const secs = (performance.now() - t0) / 1000; t0 = 0;
      const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>결과</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b> · 걸린 시간 <b>${Math.floor(secs / 60)}분 ${Math.round(secs % 60)}초</b> · 점수 <b>${score}</b></p><p class="gfound">발견: <b>7월 과열 사고 14건 — 비율이 10%에서 35%로</b></p><div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      clearInterval(timer); wrap.remove();
      if (again === 0) resolve(playGraph()); else resolve({ stars, mistakes, score, accuracy: Math.max(0, 1 - mistakes / 10) });
    })();
  });
}
