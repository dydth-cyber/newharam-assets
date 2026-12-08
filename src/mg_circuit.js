import { setGate, applyGate } from './arcade.js';
// 토니 2장 주요 퀘스트 「회로 수리」 (과학 6-2-3 전기의 이용) — 정전된 밤, 토니 수리점
//  1단계 비상등 회로 잇기(전지·스위치·전구를 전선으로 한 바퀴) → 2단계 선풍기를 세게(전지 직렬) + 하나 꺼져도 켜지는 연결(병렬)
//  → 3단계 전자석으로 고물 상자 속 나사 찾기(감은 횟수·전지 수)
import { h, esc, sfx } from './ui.js';

const T = { 'B+': [90, 120], 'B-': [90, 230], 'S1': [260, 60], 'S2': [380, 60], 'L1': [520, 120], 'L2': [520, 230] };
const COMP = k => k[0];
function boardSvg(wires, sel, lit, closed) {
  const term = Object.entries(T).map(([k, [x, y]]) => `<g class="term ${sel === k ? 'sel' : ''}" data-t="${k}"><circle cx="${x}" cy="${y}" r="17"/><circle cx="${x}" cy="${y}" r="6" class="dot"/></g>`).join('');
  const w = wires.map(([a, b]) => { const [x1, y1] = T[a], [x2, y2] = T[b]; const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 46; return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="wire ${lit ? 'on' : ''}"/>`; }).join('');
  return `<svg viewBox="0 0 620 300" class="cbsvg">
    <rect x="10" y="10" width="600" height="280" rx="16" class="pcb"/>
    <g class="cmp"><rect x="50" y="135" width="80" height="80" rx="10" fill="#37474f"/><rect x="62" y="150" width="56" height="50" rx="6" fill="#ffca28"/><text x="90" y="182" text-anchor="middle" class="lb2">건전지</text><text x="90" y="112" text-anchor="middle" class="pm">+</text><text x="90" y="256" text-anchor="middle" class="pm">−</text></g>
    <g class="cmp"><rect x="250" y="30" width="140" height="60" rx="10" fill="#455a64"/><line x1="276" y1="60" x2="${closed ? 364 : 352}" y2="${closed ? 60 : 36}" stroke="#eceff1" stroke-width="7" stroke-linecap="round"/><text x="320" y="110" text-anchor="middle" class="lb">스위치</text></g>
    <g class="cmp"><circle cx="560" cy="175" r="34" fill="${lit ? '#fff59d' : '#cfd8dc'}" class="${lit ? 'glow' : ''}"/><rect x="545" y="205" width="30" height="26" fill="#78909c"/><text x="560" y="280" text-anchor="middle" class="lb">비상등 전구</text></g>
    ${w}${term}</svg>`;
}
function seriesSvg(kind) {
  const bat = (x, y) => `<rect x="${x}" y="${y}" width="56" height="26" rx="5" fill="#ffca28" stroke="#333"/><text x="${x + 8}" y="${y + 19}" class="pm2">+</text><text x="${x + 44}" y="${y + 19}" class="pm2">−</text>`;
  if (kind === 'series') return `<svg viewBox="0 0 260 120" class="mini"><path d="M40 40 H220 V100 H40 Z" fill="none" stroke="#90caf9" stroke-width="4"/>${bat(60, 27)}${bat(140, 27)}<circle cx="130" cy="100" r="14" fill="#fff59d" stroke="#333"/></svg>`;
  if (kind === 'parallel') return `<svg viewBox="0 0 260 120" class="mini"><path d="M40 20 H220 V105 H40 Z M40 62 H220" fill="none" stroke="#90caf9" stroke-width="4"/>${bat(100, 7)}${bat(100, 49)}<circle cx="130" cy="105" r="13" fill="#fff59d" stroke="#333"/></svg>`;
  if (kind === 'bulbS') return `<svg viewBox="0 0 260 120" class="mini"><path d="M40 30 H220 V100 H40 Z" fill="none" stroke="#90caf9" stroke-width="4"/>${bat(102, 87)}<circle cx="100" cy="30" r="13" fill="#fff59d" stroke="#333"/><circle cx="160" cy="30" r="13" fill="#fff59d" stroke="#333"/></svg>`;
  return `<svg viewBox="0 0 260 120" class="mini"><path d="M40 20 H220 V100 H40 Z M40 58 H220" fill="none" stroke="#90caf9" stroke-width="4"/>${bat(102, 87)}<circle cx="130" cy="20" r="13" fill="#fff59d" stroke="#333"/><circle cx="130" cy="58" r="13" fill="#fff59d" stroke="#333"/></svg>`;
}

export function playCircuit() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcb'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">회로 수리</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };

    // 1단계: 비상등 회로
    const stage1 = () => new Promise(res => {
      hud('1단계 · 비상등 회로 잇기');
      let wires = [], sel = null, closed = false;
      const A = area(`<div class="gcard bcard"><p class="gq">랜턴 건전지로 비상등을 켜요. 동그란 연결점 두 개를 차례로 눌러 전선을 이어요. <b>전지 → 스위치 → 전구 → 전지</b>로 끊김 없이 한 바퀴가 되게!</p><div id="cb"></div>
        <div class="gbtns"><button class="btn ghost" id="cbClr">전선 모두 떼기</button><button class="btn" id="cbOn" disabled>스위치 켜기</button></div><p class="ghint" id="cbHint">연결점을 다시 누르면 그 전선이 떨어져요.</p></div>`);
      const valid = () => {
        const deg = {}; for (const [a, b] of wires) { deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; }
        if (Object.keys(T).some(k => deg[k] !== 1)) return false;
        const adj = {}; for (const [a, b] of wires) { const x = COMP(a), y = COMP(b); if (x === y) return false; (adj[x] ||= []).push(y); (adj[y] ||= []).push(x); }
        return ['B', 'S', 'L'].every(c => adj[c]?.length === 2 && new Set(adj[c]).size === 2);
      };
      const draw = lit => {
        $('#cb').innerHTML = boardSvg(wires, sel, lit, closed);
        $('#cbOn').disabled = wires.length < 3;
        $('#cb').querySelectorAll('.term').forEach(g => g.onclick = () => {
          const k = g.dataset.t; const has = wires.findIndex(w => w.includes(k));
          if (has >= 0 && sel === null) { wires.splice(has, 1); sfx('tick'); draw(false); return; }
          if (sel === null) { sel = k; sfx('tick'); draw(false); return; }
          if (sel === k) { sel = null; draw(false); return; }
          if (COMP(sel) === COMP(k)) { $('#cbHint').textContent = '같은 부품의 두 연결점을 바로 이으면 안 돼요(합선!).'; sfx('bad'); sel = null; draw(false); return; }
          wires = wires.filter(w => !w.includes(sel) && !w.includes(k)); wires.push([sel, k]); sel = null; sfx('ok'); draw(false);
        });
      };
      draw(false);
      $('#cbClr').onclick = () => { wires = []; sel = null; closed = false; draw(false); };
      $('#cbOn').onclick = () => {
        closed = true;
        if (valid()) { draw(true); sfx('good'); flash('good', '불이 켜졌어요!'); done++; hud(); $('#cbHint').innerHTML = '전기가 지나가는 길이 끊김 없이 이어지면(전기 회로) 전구에 불이 켜져요.'; $('#cbOn').textContent = '다음'; $('#cbOn').onclick = () => res(); return; }
        mistakes++; hud(); draw(false); sfx('bad'); flash('bad', '불이 안 켜져요'); closed = false; setTimeout(() => draw(false), 500);
        $('#cbHint').textContent = '전지의 두 극에서 나온 전선이 스위치와 전구를 차례로 지나 다시 전지로 돌아와야 해요.';
      };
      window.__MGB = { solve: () => { if ($('#cbOn').textContent === '다음') return $('#cbOn').click(); wires = [['B+', 'S1'], ['S2', 'L1'], ['L2', 'B-']]; draw(false); $('#cbOn').click(); } };
    });
    // 2단계: 직렬·병렬 고르기 (두 문제)
    const pickStep = (stage, q, opts, right, why) => new Promise(res => {
      hud(stage); const order = opts.map((o, i) => ({ ...o, i })).sort(() => Math.random() - 0.5);
      const A = area(`<div class="gcard bcard"><p class="gq2">${q}</p><div class="cbpick">${order.map((o, k) => `<button class="opt cbo" data-k="${k}">${seriesSvg(o.svg)}<span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
      A.querySelectorAll('.cbo').forEach(b => b.onclick = () => {
        const o = order[+b.dataset.k]; const ok = o.i === right;
        if (ok) { sfx('good'); flash('good', '맞아요'); done++; } else { mistakes++; sfx('bad'); flash('bad', '다시 생각해요'); b.disabled = true; b.classList.add('used'); }
        hud();
        $('#bReply').innerHTML = `<div class="brep ${ok ? 'ok' : 'meh'}"><p>${ok ? why : esc(o.no)}</p></div>${ok ? '<div class="gbtns"><button class="btn" id="bNext">다음</button></div>' : ''}`;
        if (ok) $('#bNext').onclick = () => res();
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.cbo[data-k="${order.findIndex(o => o.i === right)}"]`).click(); } };
    });
    // 3단계: 전자석
    const stage3 = () => new Promise(res => {
      hud('3단계 · 전자석으로 나사 찾기');
      let turns = 50, bats = 1, pol = 0;
      const A = area(`<div class="gcard bcard"><p class="gq">선풍기 나사 세 개가 깜깜한 고물 상자에 떨어졌어요. 못에 에나멜선을 감아 전자석을 만들어 꺼내요. <b>나사 3개를 한 번에</b> 들어 올릴 만큼 세게!</p>
        <div class="emag"><svg viewBox="0 0 300 150" id="emSvg"></svg><div class="emctl">
          <p class="ksub">에나멜선 감은 횟수</p><div class="cpool" id="emT"></div>
          <p class="ksub">건전지 (직렬로 연결)</p><div class="cpool" id="emB"></div></div></div>
        <div class="gbtns"><button class="btn" id="emGo">상자에 넣어 보기</button></div><p class="ghint" id="emHint">감은 횟수와 전지 수를 정해 보세요.</p></div>`);
      const power = () => (turns / 50) * bats;
      const draw = picked => {
        const coils = Math.round(turns / 25), sc = Array.from({ length: coils }, (_, i) => `<ellipse cx="${100 + i * (100 / coils)}" cy="60" rx="5" ry="16" fill="none" stroke="#c77c2a" stroke-width="3"/>`).join('');
        const screws = [0, 1, 2].map(i => i < picked ? `<rect x="${196 + i * 12}" y="${66 + i * 8}" width="8" height="18" fill="#b0bec5" stroke="#455a64"/>` : `<rect x="${110 + i * 40}" y="128" width="8" height="18" fill="#b0bec5" stroke="#455a64" transform="rotate(${30 * i - 30} ${114 + i * 40} 137)"/>`).join('');
        $('#emSvg').innerHTML = `<rect x="80" y="54" width="130" height="12" rx="3" fill="#9e9e9e"/><polygon points="210,54 228,60 210,66" fill="#9e9e9e"/>${sc}${Array.from({ length: bats }, (_, i) => `<rect x="${12}" y="${20 + i * 34}" width="44" height="26" rx="5" fill="#ffca28" stroke="#333"/>`).join('')}<path d="M56 33 Q80 33 100 50 M56 ${33 + (bats - 1) * 34} Q80 90 190 70" fill="none" stroke="#c77c2a" stroke-width="2"/><rect x="90" y="120" width="160" height="28" rx="4" fill="#5d4037" opacity=".7"/>${screws}<text x="150" y="16" text-anchor="middle" class="lb">세기 ${'▮'.repeat(Math.min(8, power()))}${'▯'.repeat(Math.max(0, 8 - power()))}</text>`;
        $('#emT').innerHTML = [50, 100, 200].map(v => `<button class="cpick ${turns === v ? 'sel' : ''}" data-t="${v}"><div class="ccard"><b>${v}번</b></div></button>`).join('');
        $('#emB').innerHTML = [1, 2].map(v => `<button class="cpick ${bats === v ? 'sel' : ''}" data-b="${v}"><div class="ccard"><b>${v}개</b></div></button>`).join('');
        A.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { turns = +b.dataset.t; sfx('tick'); draw(0); });
        A.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { bats = +b.dataset.b; sfx('tick'); draw(0); });
      };
      draw(0);
      $('#emGo').onclick = () => {
        const p = power(), got = p >= 4 ? 3 : p >= 2 ? 1 : 0; draw(got);
        if (got === 3) { sfx('good'); flash('good', '나사 3개 성공!'); done++; hud(); $('#emHint').innerHTML = '코일을 많이 감을수록, 전지를 직렬로 더 연결할수록(전류가 셀수록) 전자석의 세기가 세져요. 전류가 흐를 때만 자석이 되고, 전류 방향을 바꾸면 극이 바뀌어요.'; $('#emGo').textContent = '수리 끝!'; $('#emGo').onclick = () => res(); return; }
        mistakes++; hud(); sfx('bad'); flash('bad', got ? '나사 1개만 붙었어요' : '하나도 안 붙어요');
        $('#emHint').textContent = '전자석을 더 세게 하는 방법 두 가지를 떠올려 보세요. 감은 횟수? 전지 수?';
      };
      window.__MGB = { solve: () => { if ($('#emGo').textContent === '수리 끝!') return $('#emGo').click(); turns = 200; bats = 1; draw(0); $('#emGo').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 과학 6-2-3 전기의 이용</small><h1>회로 수리</h1><p>정전 다섯 시간째. 손님까지 왔는데 가게는 깜깜하고 선풍기는 멈췄다. 토니의 손으로 고칠 차례.</p>
        <ul class="rules"><li><b>1</b> 비상등 회로 잇기</li><li><b>2</b> 선풍기를 세게 · 하나 꺼져도 켜지는 연결</li><li><b>3</b> 전자석으로 나사 찾기</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1();
      await pickStep('2단계 · 선풍기를 세게', '건전지 두 개로 선풍기 모터를 더 빠르게 돌리고 싶어요. 어떻게 연결할까요?', [
        { t: '전지 두 개를 직렬로 연결', svg: 'series' }, { t: '전지 두 개를 병렬로 연결', svg: 'parallel', no: '병렬 연결은 전지를 오래 쓸 수 있지만, 전지 하나일 때와 세기가 비슷해요.' }], 0,
        '전지를 직렬로 연결하면 전지 하나일 때보다 전류가 세져서 모터가 더 빨리 돌아요.');
      await pickStep('2단계 · 가게 전등 두 개', '가게 전등 두 개를 달아요. 하나가 끊어져도 다른 하나는 계속 켜지게 하려면?', [
        { t: '전구를 한 줄로(직렬로) 연결', svg: 'bulbS', no: '직렬로 연결하면 하나가 꺼질 때 길이 끊겨 나머지도 꺼져요.' }, { t: '전구를 여러 갈래로(병렬로) 연결', svg: 'bulbP' }], 1,
        '전구를 병렬로 연결하면 전기가 가는 길이 나뉘어 있어서, 하나가 꺼져도 다른 전구는 켜져 있어요. 집 안 전등이 이렇게 연결돼요.');
      await stage3();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>회로 수리</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>비상등이 켜지고, 선풍기가 다시 돈다.</p><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playCircuit()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
