import { setGate, applyGate } from './arcade.js';
// 토니 5장 주요 퀘스트 「엘라의 녹음기 살리기」 (과학 6-1-1 산과 염기)
//  ① 집에 있는 용액에 붉은 양배추 지시약을 떨어뜨린 결과를 보고 산성·중성·염기성으로 분류
//  ② 녹음기 배터리 칸의 하얀 가루(새어 나온 전해액)를 리트머스 종이로 시험 → 성질 판단
//  ③ 닦아 낼 용액 고르기(약한 산성)
//  ④ 단자에 BTB를 묻혀 두고, 식초를 한 방울씩 → 초록(중성)이 되면 멈추기. 너무 많이 넣으면 노랑(산성)이 되어 금속이 상함
//  ⑤ 재생 — 잡음 사이로 "도담… 올리비아 먼저—"
import { h, esc, sfx } from './ui.js';

const LIQ = [
  { n: '식초', k: 0 }, { n: '레몬즙', k: 0 }, { n: '탄산수', k: 0 }, { n: '사이다', k: 0 },
  { n: '설탕물', k: 1 }, { n: '소금물', k: 1 },
  { n: '비눗물', k: 2 }, { n: '유리 세정제', k: 2 }, { n: '석회수', k: 2 }, { n: '빨랫비누 물', k: 2 },
];
const KC = ['산성', '중성', '염기성'];
// 붉은 양배추 지시약: 산성 붉은색~분홍, 중성 보라, 염기성 푸른색~초록·노랑
const CAB = [['#e53958', '#f06292', '#d81b60'], ['#8e44ad', '#7e57c2'], ['#26a69a', '#66bb6a', '#3f8fd2']];
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const tube = (col, label, extra = '') => `<svg viewBox="0 0 60 130" width="54" class="rtube ${extra}"><rect x="18" y="6" width="24" height="96" rx="10" fill="rgba(255,255,255,.12)" stroke="#cfd8dc" stroke-width="2"/><rect x="20" y="${42}" width="20" height="58" rx="8" fill="${col}"/><ellipse cx="30" cy="42" rx="10" ry="3" fill="rgba(255,255,255,.35)"/><text x="30" y="124" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${esc(label)}</text></svg>`;

export function playRecorder() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgrc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">녹음기 수리</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard rcwrap">${html}</div>`; A.scrollTop = 0; return A; };
    const next = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };

    // ① 지시약 결과로 분류
    const stage1 = () => new Promise(res => {
      hud('1단계 · 붉은 양배추 지시약');
      const set = shuf([...shuf(LIQ.filter(l => l.k === 0)).slice(0, 2), ...shuf(LIQ.filter(l => l.k === 1)).slice(0, 1), ...shuf(LIQ.filter(l => l.k === 2)).slice(0, 3)]).map(l => ({ ...l, col: pick(CAB[l.k]), pick: -1 }));
      const A = area(`<p class="gq">녹음기를 닦을 용액을 찾기 전에, 집에 있는 용액에 <b>붉은 양배추 지시약</b>을 떨어뜨려 봤어요. 색을 보고 성질을 골라요. (누를 때마다 산성 → 중성 → 염기성)</p>
        <div class="rkey"><span style="background:#e53958">붉은색·분홍</span><span style="background:#8e44ad">보라</span><span style="background:#3f8fd2">푸른색·초록</span></div>
        <div class="rtubes">${set.map((l, i) => `<div class="rcell">${tube(l.col, l.n)}<button class="rbtn" data-i="${i}">?</button></div>`).join('')}</div>
        <div class="gbtns"><button class="btn" id="rOk">확인</button></div><div id="bReply"></div>`);
      A.querySelectorAll('.rbtn').forEach(b => b.onclick = () => { const l = set[+b.dataset.i]; l.pick = (l.pick + 1) % 3; b.textContent = KC[l.pick]; b.className = 'rbtn k' + l.pick; sfx('tick'); });
      $('#rOk').onclick = () => {
        if (set.some(l => l.pick < 0)) { flash('bad', '모두 골라요'); return; }
        const wrong = set.filter(l => l.pick !== l.k);
        if (!wrong.length) { sfx('good'); flash('good', '모두 맞아요'); done++; hud(); $('#rOk').disabled = true; A.querySelectorAll('.rbtn').forEach(b => b.disabled = true); $('#bReply').innerHTML = `<div class="brep ok"><p>붉은 양배추 지시약은 산성에서 <b>붉은색 계열</b>, 중성에서 <b>보라색</b>, 염기성에서 <b>푸른색·초록색 계열</b>로 변해요.</p></div>`; next(res); }
        else { mistakes++; hud(); sfx('bad'); flash('bad', `${wrong.length}개가 달라요`); $('#bReply').innerHTML = `<div class="brep meh"><p>붉은색 계열은 산성, 보라는 중성, 푸른·초록 계열은 염기성이에요. 「${esc(wrong[0].n)}」을 다시 봐요.</p></div>`; }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); set.forEach((l, i) => { l.pick = l.k; A.querySelector(`.rbtn[data-i="${i}"]`).textContent = KC[l.k]; }); $('#rOk').click(); } };
    });
    // ② 배터리 칸 하얀 가루 → 리트머스
    const stage2 = () => new Promise(res => {
      hud('2단계 · 배터리 칸의 하얀 가루');
      const A = area(`<div class="rbat"><svg viewBox="0 0 320 150" width="320"><rect x="10" y="10" width="300" height="130" rx="12" fill="#3e2723"/><rect x="30" y="30" width="200" height="90" rx="6" fill="#263238"/><rect x="44" y="46" width="78" height="58" rx="6" fill="#9e9e9e"/><rect x="132" y="46" width="78" height="58" rx="6" fill="#9e9e9e"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${50 + (i * 37) % 160}" cy="${50 + (i * 23) % 52}" r="${3 + (i % 4)}" fill="#f5f5f5" opacity=".9"/>`).join('')}<rect x="248" y="52" width="10" height="46" fill="#ffb300"/><text x="160" y="146" text-anchor="middle" font-size="12" fill="#bcaaa4">배터리 칸 · 단자 둘레에 하얀 가루</text></svg>
        <div class="rlit"><div class="rpaper" id="rRed"><i></i><span>붉은 리트머스</span></div><div class="rpaper blue" id="rBlue"><i></i><span>푸른 리트머스</span></div></div></div>
        <p class="gq">가루를 물에 조금 녹여 <b>리트머스 종이</b>에 묻혀 봐요. 두 종이를 눌러 결과를 확인한 뒤, 이 가루의 성질을 골라요.</p>
        <div class="opts" id="rOpts" style="display:none">${shuf([0, 1, 2]).map(k => `<button class="opt" data-k="${k}"><span>${KC[k]}</span></button>`).join('')}</div><div id="bReply"></div>`);
      let seen = 0;
      const dip = (id, toCol) => { const p = $(id); if (p.classList.contains('dip')) return; p.classList.add('dip'); p.querySelector('i').style.background = toCol; seen++; sfx('tick'); if (seen === 2) $('#rOpts').style.display = ''; };
      $('#rRed').onclick = () => dip('#rRed', '#3f6fd2'); $('#rBlue').onclick = () => dip('#rBlue', '#3f6fd2');
      A.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        if (+b.dataset.k === 2) { sfx('good'); flash('good', '염기성!'); done++; hud(); A.querySelectorAll('[data-k]').forEach(x => x.disabled = true); $('#bReply').innerHTML = `<div class="brep ok"><p>붉은 리트머스 종이가 <b>푸른색</b>으로 변했어요(푸른 종이는 그대로). 오래된 건전지에서 새어 나온 이 가루는 <b>염기성</b>이에요. 금속 단자를 갉아 먹고 있었어요.</p></div>`; next(res); }
        else { mistakes++; hud(); sfx('bad'); b.disabled = true; flash('bad', '리트머스 색을 다시 봐요'); $('#bReply').innerHTML = `<div class="brep meh"><p>붉은 리트머스 종이가 푸르게 변하면 어떤 성질일까요?</p></div>`; }
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); $('#rRed').click(); $('#rBlue').click(); A.querySelector('[data-k="2"]').click(); } };
    });
    // ③ 닦아 낼 용액 고르기
    const stage3 = () => new Promise(res => {
      hud('3단계 · 무엇으로 닦을까');
      const C = shuf([{ n: '식초를 묻힌 면봉', ok: true, why: '약한 산성이라 염기성 가루를 중화해요.' }, { n: '유리 세정제', ok: false, why: '염기성이라 염기성 가루를 더 늘려요.' }, { n: '비눗물', ok: false, why: '염기성이에요.' }, { n: '수돗물만 잔뜩', ok: false, why: '물이 회로에 들어가 더 망가질 수 있어요.' }]);
      const A = area(`<p class="gq">염기성 가루를 없애려면 어떤 용액으로 닦는 게 좋을까요?</p><div class="opts">${C.map((c, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③④'[i]}</span><span>${esc(c.n)}</span></button>`).join('')}</div><div id="bReply"></div>`);
      A.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        const c = C[+b.dataset.i];
        if (c.ok) { sfx('good'); flash('good', '중화!'); done++; hud(); A.querySelectorAll('[data-i]').forEach(x => x.disabled = true); $('#bReply').innerHTML = `<div class="brep ok"><p>${esc(c.why)} 산성 용액과 염기성 용액이 만나면 서로의 성질이 약해져요. 이것을 <b>중화</b>라고 해요.</p></div>`; next(res); }
        else { mistakes++; hud(); sfx('bad'); b.disabled = true; flash('bad', '그건 안 돼요'); $('#bReply').innerHTML = `<div class="brep meh"><p>${esc(c.why)}</p></div>`; }
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`[data-i="${C.findIndex(c => c.ok)}"]`).click(); } };
    });
    // ④ BTB 보며 식초 한 방울씩
    const stage4 = () => new Promise(res => {
      hud('4단계 · 한 방울씩 중화하기');
      const need = 4 + Math.floor(Math.random() * 4); // 초록이 되는 방울 수
      let drops = 0, okDone = false;
      const colorAt = n => n < need - 1 ? '#1e5fd0' : n === need - 1 ? '#2c8fa0' : n === need ? '#43a047' : n === need + 1 ? '#c0ca33' : '#fdd835';
      const A = area(`<p class="gq">단자에 <b>BTB 용액</b>을 묻혀 두었어요. 지금은 푸른색(염기성). 식초를 <b>한 방울씩</b> 떨어뜨리다가 <b>초록색(중성)</b>이 되면 멈추고 「다 됐어요」를 눌러요. 너무 많이 넣으면 노랗게(산성) 되어 단자가 상해요.</p>
        <div class="rdrop"><svg viewBox="0 0 220 150" width="260"><rect x="20" y="60" width="180" height="70" rx="10" fill="#37474f"/><rect x="50" y="76" width="120" height="38" rx="6" fill="#b0bec5"/><ellipse id="rBlob" cx="110" cy="95" rx="54" ry="14" fill="${colorAt(0)}" opacity=".9"/><path d="M110 8 C104 22 100 30 110 38 C120 30 116 22 110 8Z" fill="#fff59d" id="rDropIcon" opacity="0"/></svg>
          <div class="rbtk"><span style="background:#1e5fd0">염기성</span><span style="background:#43a047">중성</span><span style="background:#fdd835;color:#333">산성</span></div></div>
        <div class="gbtns"><button class="btn" id="rDrop">💧 식초 한 방울</button><button class="btn ghost" id="rStop">다 됐어요</button><button class="btn ghost" id="rReset" style="display:none">다시 닦고 처음부터</button></div><p class="tnote2" id="rCnt">떨어뜨린 방울 0</p><div id="bReply"></div>`);
      const paint = () => { $('#rBlob').setAttribute('fill', colorAt(drops)); $('#rCnt').textContent = `떨어뜨린 방울 ${drops}`; };
      $('#rDrop').onclick = () => { if (okDone) return; drops++; sfx('tick'); const d = $('#rDropIcon'); d.setAttribute('opacity', '1'); setTimeout(() => d.setAttribute('opacity', '0'), 220); paint(); if (drops > need + 1) { mistakes++; hud(); sfx('bad'); flash('bad', '너무 많이 넣었어요'); $('#bReply').innerHTML = `<div class="brep meh"><p>노랗게 변했어요 — 이제 산성이에요. 단자를 다시 닦고 처음부터 해요.</p></div>`; $('#rDrop').disabled = true; $('#rReset').style.display = ''; } };
      $('#rReset').onclick = () => { drops = 0; paint(); $('#rDrop').disabled = false; $('#rReset').style.display = 'none'; $('#bReply').innerHTML = ''; };
      $('#rStop').onclick = () => {
        if (okDone) return;
        if (drops === need) { okDone = true; sfx('good'); flash('good', '중성!'); done++; hud(); $('#rDrop').disabled = true; $('#rStop').disabled = true; $('#bReply').innerHTML = `<div class="brep ok"><p>BTB 용액이 <b>초록색</b> — 중성이 되었어요. 염기성 가루가 식초와 중화되어 단자가 깨끗해졌어요.</p></div>`; next(res, '녹음기 켜기'); }
        else { mistakes++; hud(); sfx('bad'); flash('bad', drops < need ? '아직 푸른빛이에요' : '이미 지나쳤어요'); $('#bReply').innerHTML = `<div class="brep meh"><p>${drops < need ? '아직 염기성이 남아 있어요. 한 방울씩 더 넣어 봐요.' : '초록을 지나쳤어요. 다시 닦고 처음부터 해요.'}</p></div>`; if (drops > need) { $('#rDrop').disabled = true; $('#rReset').style.display = ''; } }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); drops = need; paint(); $('#rStop').click(); } };
    });
    // ⑤ 재생
    const play = () => new Promise(res => {
      hud('녹음기 재생');
      const A = area(`<div class="rplay"><svg viewBox="0 0 300 70" width="100%" preserveAspectRatio="none" class="rwave">${Array.from({ length: 60 }, (_, i) => `<rect x="${i * 5}" y="${35 - 4}" width="3" height="8" rx="1.5" fill="#80cbc4"><animate attributeName="height" values="6;${8 + (i * 13) % 40};6" dur="${0.5 + (i % 5) * 0.13}s" repeatCount="indefinite"/><animate attributeName="y" values="32;${31 - ((i * 13) % 40) / 2};32" dur="${0.5 + (i % 5) * 0.13}s" repeatCount="indefinite"/></rect>`).join('')}</svg>
        <p class="rline" id="rLine">…지지직……</p></div><div id="bReply"></div>`);
      const lines = ['…지지직……', '……여기… 9층… 연기가……', '…「도담」…!', '「도담, <b>올리비아 먼저</b>—」', '「먼저 데려가 줘. 약속해. …금방 따라갈게.」', '……지지지직……'];
      let k = 0; const step = () => { $('#rLine').innerHTML = lines[k]; k++; if (k < lines.length) setTimeout(step, 1500); else { $('#bReply').innerHTML = `<div class="brep ok"><p>녹음은 거기서 끊겼다. 하지만 목소리는 분명했다. <b>엘라</b>였다.</p></div>`; next(res, '마치기'); } };
      sfx('ok'); step();
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) n.click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 과학 6-1-1 산과 염기</small><h1>엘라의 녹음기 살리기</h1><p>밤새 붙잡고 있던 엘라의 녹음기. 배터리 칸이 하얀 가루로 뒤덮여 있다. 오래된 건전지가 새어 나와 단자를 갉아 먹은 것이다.</p>
        <ul class="rules"><li>지시약 색으로 용액의 성질을 알아보고</li><li>하얀 가루의 성질에 맞는 용액으로 <b>중화</b>해 단자를 살려요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4(); await play();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>엘라의 녹음기 살리기</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playRecorder()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
