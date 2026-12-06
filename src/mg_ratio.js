import { setGate, applyGate } from './arcade.js';
// 미니게임 「부품 추적」 — 수학 6-1-4 비와 비율 (비로 나타내기 · 비율과 백분율 · 비교하기)
// mode: 'qc' (품질 검사 라인, 낮) / 'archive' (기록 보관소, 밤)
import { h, esc, sfx } from './ui.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;

const TXT = {
  qc: {
    title: '부품 추적 · 품질 검사 라인', who: '감독관 버논이 지켜보는 가운데, 공식 기록 단말로',
    base: '검사한 부품', comp: '불량품', rateName: '불량률', rowName: '라인', rows: ['A 라인', 'B 라인', 'C 라인', 'D 라인'],
    judge: '불량률이 <b>5% 이하</b>면 정상 범위예요. 정상 범위인 라인을 모두 고르세요.', judgeFn: p => p <= 5,
    theme: 'qc',
  },
  archive: {
    title: '부품 추적 · 기록 보관소', who: '순찰 드론이 지나간 틈에, 보관소 단말로',
    base: '들어온 부품', comp: '재활용 부품', rateName: '재활용률', rowName: '기록 상자', rows: ['상자 07', '상자 12', '상자 19', '상자 24'],
    judge: '재활용률이 <b>50% 이상</b>인 기록 상자만 AD 시리즈 코어 기록이 들어 있어요. 모두 고르세요.', judgeFn: p => p >= 50,
    theme: 'arc',
  },
};

export function playRatio(mode = 'qc') {
  const T = TXT[mode];
  return new Promise(resolve => {
    const wrap = h('div', `mg mgg mgr ${T.theme}`); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg"></div>
      <div class="mghud"><div class="mgstage" id="rStage"></div><div class="mgscore"><span id="rTime"></span><b id="rScore">0</b></div><div class="mgprog"><i id="rProg"></i></div></div>
      <div class="ggarea" id="rArea"></div><div class="mgflash" id="rFlash"></div><div class="mgpanel show" id="rPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let score = 0, mistakes = 0, t0 = 0, steps = 0; const TOTAL = 4;
    const flash = (k, t) => { const f = $('#rFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const hud = s => { $('#rStage').textContent = s; $('#rScore').textContent = score; $('#rProg').style.width = (steps / TOTAL * 100) + '%'; };
    const timer = setInterval(() => { if (!t0) return; const s = Math.floor((performance.now() - t0) / 1000); $('#rTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#rPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); res(+b.dataset.o); }); });
    const bad = (hint) => { mistakes++; sfx('bad'); flash('bad', '다시 보세요'); if (hint) $('#rHint').textContent = hint; };
    const good = (pts, t = '좋아요!') => { score += pts; sfx('good'); flash('good', t); hud($('#rStage').textContent); };

    /* ---------- 1단계: 비로 나타내기 (숫자 칩을 칸에 넣기) ---------- */
    function ratioRound(practice = false) {
      return new Promise(res => {
        const total = pick([20, 25, 40, 50]), part = ri(2, Math.floor(total / 3)), other = total - part;
        const phrase = pick(['for', 'vs']);
        const label = phrase === 'for' ? `${T.base} 수에 대한 ${T.comp} 수의 비` : `${T.comp} 수 대 ${T.base} 수`;
        const chips = shuffle([part, total, other, total + part]);
        const A = $('#rArea'); const slots = [null, null];
        A.innerHTML = `<div class="gcard"><p class="gq">${practice ? '<b>연습</b> · ' : ''}${esc(T.rows[0])} 기록: ${esc(T.base)} <b>${total}</b>개 가운데 ${esc(T.comp)} <b>${part}</b>개.</p>
          <p class="gq2">숫자 칩을 눌러 <b>「${esc(label)}」</b>를 만드세요.</p>
          <div class="rbuild"><button class="rslot" data-s="0"><small>비교하는 양</small><b>?</b></button><span class="rcolon">:</span><button class="rslot" data-s="1"><small>기준량</small><b>?</b></button></div>
          <div class="rchips">${chips.map((c, i) => `<button class="rchip" data-i="${i}">${c}</button>`).join('')}</div>
          <div class="gbtns"><button class="btn" id="rOk">확인</button></div><p class="ghint" id="rHint">기준량은 "~에 대한"의 앞쪽, 또는 "대" 뒤쪽에 오는 수예요.</p></div>`;
        const draw = () => A.querySelectorAll('.rslot').forEach((b, k) => { b.querySelector('b').textContent = slots[k] === null ? '?' : chips[slots[k]]; b.classList.toggle('full', slots[k] !== null); });
        A.querySelectorAll('.rchip').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (slots.includes(i)) return; const k = slots.indexOf(null); if (k < 0) return; slots[k] = i; b.classList.add('used'); sfx('tick'); draw(); });
        A.querySelectorAll('.rslot').forEach(b => b.onclick = () => { const k = +b.dataset.s; if (slots[k] === null) return; A.querySelector(`.rchip[data-i="${slots[k]}"]`).classList.remove('used'); slots[k] = null; draw(); });
        $('#rOk').onclick = () => {
          if (slots.includes(null)) { $('#rHint').textContent = '두 칸을 모두 채워 주세요.'; return; }
          if (chips[slots[0]] === part && chips[slots[1]] === total) { if (!practice) good(200, `${part} : ${total}`); else { sfx('good'); flash('good', `${part} : ${total}`); } setTimeout(res, 900); }
          else if (!practice) bad(chips[slots[0]] === total && chips[slots[1]] === part ? '순서가 바뀌었어요. 기준량은 뒤에 써요.' : `기준량은 ${T.base} 수, 비교하는 양은 ${T.comp} 수예요.`);
          else { sfx('bad'); $('#rHint').textContent = '기준량(뒤)은 전체 수, 비교하는 양(앞)은 그중 일부예요.'; }
        };
        window.__MGR = { solve: () => { slots[0] = chips.indexOf(part); slots[1] = chips.indexOf(total); draw(); $('#rOk').click(); } };
      });
    }

    /* ---------- 2단계: 비율을 백분율로 (표 채우기) ---------- */
    let ROWS = [];
    function makeRows() {
      const judge = T.judgeFn;
      for (;;) {
        ROWS = T.rows.map(n => { const base = pick([20, 25, 40, 50, 80, 100, 200]); const pcts = mode === 'qc' ? [2, 4, 5, 6, 8, 10, 12, 15] : [25, 30, 40, 45, 50, 55, 60, 75, 80]; let p; do p = pick(pcts); while ((base * p) % 100); return { n, base, comp: base * p / 100, p }; });
        const k = ROWS.filter(r => judge(r.p)).length; if (k >= 1 && k <= 3 && new Set(ROWS.map(r => r.p)).size === 4) return;
      }
    }
    function pctRound() {
      return new Promise(res => {
        makeRows();
        const A = $('#rArea');
        A.innerHTML = `<div class="gcard"><p class="gq">${esc(T.rowName)}별 <b>${esc(T.rateName)}</b>을 백분율로 구하세요. (${esc(T.rateName)} = ${esc(T.comp)} ÷ ${esc(T.base)} × 100)</p>
          <table class="gtab rtab"><tr><th>${esc(T.rowName)}</th><th>${esc(T.base)}</th><th>${esc(T.comp)}</th><th>${esc(T.rateName)}</th></tr>
          ${ROWS.map((r, i) => `<tr><td>${esc(r.n)}</td><td>${r.base}</td><td>${r.comp}</td><td><input class="rin" data-i="${i}" inputmode="numeric" autocomplete="off"> %</td></tr>`).join('')}</table>
          <div class="gbtns"><button class="btn" id="rOk">확인</button></div><p class="ghint" id="rHint">예) 40개 중 6개 → 6/40 = 0.15 → 15%</p></div>`;
        const ins = [...A.querySelectorAll('.rin')];
        $('#rOk').onclick = () => {
          let allOk = true;
          ins.forEach((inp, i) => { const ok = +inp.value === ROWS[i].p; inp.classList.toggle('ok', ok); inp.classList.toggle('no', !ok); if (!ok) allOk = false; });
          if (allOk) { good(300, '표 완성!'); setTimeout(res, 900); }
          else { const i = ins.findIndex((x, k) => +x.value !== ROWS[k].p); bad(`${ROWS[i].n}: ${ROWS[i].comp} ÷ ${ROWS[i].base} = ?  그 값에 100을 곱해 봐요.`); }
        };
        ins.forEach(x => x.addEventListener('keydown', e => e.key === 'Enter' && $('#rOk').click()));
        window.__MGR = { solve: () => { ins.forEach((x, i) => x.value = ROWS[i].p); $('#rOk').click(); } };
      });
    }

    /* ---------- 3단계: 기준에 맞는 것 고르기 ---------- */
    function judgeRound() {
      return new Promise(res => {
        // 2단계와 다른 새 숫자로, 백분율은 보여 주지 않음 → 직접 계산해서 기준과 비교해야 함
        makeRows();
        const A = $('#rArea'); const sel = new Set();
        A.innerHTML = `<div class="gcard"><p class="gq">새 기록이 들어왔어요. ${T.judge}</p>
          <div class="rpick">${ROWS.map((r, i) => `<button class="rrow" data-i="${i}"><b>${esc(r.n)}</b><span>${esc(T.base)} <b>${r.base}</b> · ${esc(T.comp)} <b>${r.comp}</b></span><em>? %</em></button>`).join('')}</div>
          <div class="gbtns"><button class="btn" id="rOk">확인</button></div><p class="ghint" id="rHint">${esc(T.rateName)} = ${esc(T.comp)} ÷ ${esc(T.base)} × 100. 하나씩 계산해서 기준과 비교해요.</p></div>`;
        A.querySelectorAll('.rrow').forEach(b => b.onclick = () => { const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('sel'); sfx('tick'); });
        $('#rOk').onclick = () => { const ok = ROWS.every((r, i) => T.judgeFn(r.p) === sel.has(i)); if (ok) { good(200, '맞아요!'); setTimeout(res, 900); } else { const i = ROWS.findIndex((r, k) => T.judgeFn(r.p) !== sel.has(k)); bad(`${ROWS[i].n}: ${ROWS[i].comp} ÷ ${ROWS[i].base} × 100 = ? 기준과 비교해 봐요. "이하"·"이상"은 그 수도 포함해요.`); } };
        window.__MGR = { solve: () => { ROWS.forEach((r, i) => { if (T.judgeFn(r.p) !== sel.has(i)) A.querySelector(`.rrow[data-i="${i}"]`).click(); }); $('#rOk').click(); } };
      });
    }

    /* ---------- 4단계: 코어 부품 추적 ---------- */
    function traceRound() {
      return new Promise(res => {
        const target = pick([[3, 5], [2, 5], [3, 4], [7, 10], [9, 20]]); const tp = target[0] / target[1] * 100;
        const asDec = Math.random() < 0.5; const tStr = asDec ? String(target[0] / target[1]) : `${target[0]}/${target[1]}`;
        const lots = []; const used = new Set([tp]);
        lots.push({ id: 'A-0', tot: target[1] * pick([4, 5, 8]), p: tp });
        while (lots.length < 6) { const tot = pick([20, 25, 40, 50, 80]); const p = pick([20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85]); if (used.has(p) || (tot * p) % 100) continue; used.add(p); lots.push({ id: null, tot, p }); }
        lots.forEach(l => l.rec = l.tot * l.p / 100);
        const codes = shuffle(['B-1', 'C-4', 'D-7', 'E-2', 'F-9']); let ci = 0; lots.forEach(l => { if (!l.id) l.id = codes[ci++]; });
        const show = shuffle(lots);
        const A = $('#rArea');
        A.innerHTML = `<div class="gcard"><p class="gq">AD-7(오드리) 코어 기록: <b>재활용 부품의 비율 ${tStr}</b> (전체 부품 수에 대한 재활용 부품 수)</p>
          <p class="gq2">같은 비율인 부품 묶음을 찾아 누르세요. 출처가 숨겨진 묶음이 있어요.</p>
          <div class="rlots">${show.map((l, i) => `<button class="rlot" data-i="${i}"><small>묶음 ${l.id === 'A-0' ? '■-■' : esc(l.id)}</small><span>전체 <b>${l.tot}</b>개</span><span>재활용 <b>${l.rec}</b>개</span></button>`).join('')}</div>
          <p class="ghint" id="rHint">${asDec ? '소수를 분수나 백분율로 바꿔 비교해 봐요.' : '분수를 백분율로 바꾸거나, 묶음의 비율을 약분해 비교해 봐요.'}</p></div>`;
        let tries = 0;
        A.querySelectorAll('.rlot').forEach(b => b.onclick = () => {
          const l = show[+b.dataset.i];
          if (l.id !== 'A-0') { tries++; b.classList.add('no'); bad(`${l.rec} ÷ ${l.tot} = ${l.p / 100} → ${l.p}%. 기록의 비율 ${tStr}은(는) ${tp}%예요.`); return; }
          b.classList.add('found'); b.querySelector('small').textContent = '묶음 A-0'; good(Math.max(100, 400 - tries * 100), '찾았다');
          setTimeout(() => {
            A.innerHTML = `<div class="gcard rreveal"><p class="glab">부품 묶음 A-0 · 상세 기록</p>
              <table class="gtab"><tr><th>원래 기체</th><td>A-0 「도담」 · 돌봄 로봇</td></tr><tr><th>회수</th><td>9년 전 여름 · 옛 주거구역 3구역</td></tr><tr><th>회수 사유</th><td><s>배터리 저장소 화재</s> → 「오작동」</td></tr><tr><th>재사용</th><td>AD-7 코어 · 기억 모듈 일부</td></tr><tr><th>열람 등급</th><td class="rseal">봉인</td></tr></table>
              <div class="gbtns"><button class="btn" id="rOk">기록 닫기</button></div></div>`;
            $('#rOk').onclick = res;
            window.__MGR = { solve: () => $('#rOk').click() };
          }, 1000);
        });
        window.__MGR = { solve: () => A.querySelector(`.rlot[data-i="${show.findIndex(l => l.id === 'A-0')}"]`).click() };
      });
    }

    (async () => {
      let m = await panel(`<small>주요 퀘스트 · 수학 비와 비율</small><h1>부품 추적</h1><p>${T.who} 내 코어 부품이 어디서 왔는지 찾아라.</p>
        <ul class="rules"><li><b>1단계 비로 나타내기</b> — 숫자 칩으로 「비교하는 양 : 기준량」을 만들어요.</li><li><b>2단계 백분율</b> — ${esc(T.rowName)}별 ${esc(T.rateName)}을 %로 구해요.</li><li><b>3단계 판단</b> — 기준에 맞는 것을 골라요.</li><li><b>4단계 추적</b> — 같은 비율의 부품 묶음을 찾아요.</li><li>틀릴 때마다 별이 줄어요. 비율 = 비교하는 양 ÷ 기준량</li></ul>
        <div class="mgbtns"><button class="btn ghost" data-o="0">연습해 보기</button><button class="btn" data-o="1">시작하기</button></div>`);
      while (m === 0) { hud('연습 · 비로 나타내기'); await ratioRound(true); m = await panel(`<h2>연습 끝!</h2><p>"~에 대한"의 앞이 <b>기준량</b>, 비는 「비교하는 양 : 기준량」 순서로 써요.</p><div class="mgbtns"><button class="btn ghost" data-o="0">한 번 더</button><button class="btn" data-o="1">시작하기</button></div>`); }
      t0 = performance.now();
      hud('1단계 · 비로 나타내기'); await ratioRound(); await ratioRound(); steps++;
      hud('2단계 · 백분율 구하기'); await pctRound(); steps++;
      hud('3단계 · 기준으로 판단하기'); await judgeRound(); steps++;
      hud('4단계 · 코어 부품 추적'); await traceRound(); steps++; hud('4단계 · 코어 부품 추적');
      const secs = (performance.now() - t0) / 1000; t0 = 0;
      const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>결과</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b> · 걸린 시간 <b>${Math.floor(secs / 60)}분 ${Math.round(secs % 60)}초</b> · 점수 <b>${score}</b></p><p class="gfound">발견: <b>AD-7 코어 = A-0 「도담」의 부품</b></p><div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      clearInterval(timer); wrap.remove();
      if (again === 0) resolve(playRatio(mode)); else resolve({ stars, mistakes, score });
    })();
  });
}
