import { setGate, applyGate } from './arcade.js';
// 5장 주요 퀘스트 「전력 분배기」 — 수학 비례식과 비례배분
// 1단계 두 곳으로 비례배분 → 2단계 소수의 비를 간단한 자연수의 비로 바꾼 뒤 두 곳으로 비례배분 → 3단계 발표한 비(3:7)와 실제 배분을 비교해 조작된 날 찾기
// mode: recall(회수 센터 에너지 팩) / drain(배수로 수문·헬리오스 단말) / center(밤 순환센터 전력)
import { h, esc, sfx } from './ui.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const COLS = ['#ff8a65', '#4fc3f7', '#aed581', '#ffd54f'];

const SKIN = {
  recall: { title: '에너지 팩 배분', who: '회수 센터 배분 단말', unit: '개', s1: (T, n) => `충전 팩 ${T}${'개'}를 ${n[0]}조와 ${n[1]}조에 정해진 비로 나눠요.`, names2: ['대기 1조', '대기 2조'], names3: ['정비 로봇', '운반 로봇'], s2: '정비 로봇과 운반 로봇에게 에너지 팩을 나눠요. 배분표의 비가 소수로 적혀 있어요.', table: '헬리오스 전력 배분 기록 (회수 센터 단말에서 열람)' },
  drain: { title: '수문 열기와 단말 해킹', who: '배수로 수문 조절기', unit: 'L', s1: (T, n) => `빗물 ${T} L가 두 수문으로 흘러요. 수문 ${n[0]}과 ${n[1]}로 정해진 비만큼 보내야 길이 열려요.`, names2: ['A', 'B'], names3: ['수문 A', '비상 배수관'], s2: '물이 더 차올라요! 수문 A와 비상 배수관으로 나눠 흘려보내요. 조절기의 비가 소수로 적혀 있어요.', table: '헬리오스 전력 배분 기록 (배수로 단말 해킹)' },
  center: { title: '센터 전력 나누기', who: '순환센터 전력 분배기', unit: 'kW', s1: (T, n) => `센터 전력 ${T} kW를 ${n[0]}과 ${n[1]}에 정해진 비로 나누면 경비 시스템이 잠깐 꺼져요.`, names2: ['분류장', '창고'], names3: ['분류장', '휴게실'], s2: '경비 시스템 재가동까지 시간이 없어요. 분류장과 휴게실로 나눠요. 분배기의 비가 소수로 적혀 있어요.', table: '헬리오스 전력 배분 기록 (센터 분배기에 남은 기록)' },
};

function stage1() { let a, b, k; do { a = ri(1, 7); b = ri(2, 9); } while (a === b || gcd(a, b) !== 1); k = ri(4, 12); return { r: [a, b], T: (a + b) * k, k }; }
// 소수의 비 (예: 0.4 : 0.6) → 간단한 자연수의 비 (2 : 3) → 비례배분. 6-2-4 교육과정 범위(두 양)
function stage2() { let a, b, m; do { a = ri(1, 6); b = ri(1, 7); m = ri(2, 5); } while (a === b || gcd(a, b) !== 1 || a * m > 30 || b * m > 30); const k = ri(5, 14); const dec = x => String(x / 10); return { r: [a, b], show: [dec(a * m), dec(b * m)], m, T: (a + b) * k, k }; }
function stage3() {
  const days = ['월', '화', '수', '목', '금'];
  const bad = shuffle([0, 1, 2, 3, 4]).slice(0, 2);
  const rows = days.map((d, i) => { const k = ri(8, 24) * 2, T = 10 * k / 2 * 2; const res = 3 * T / 10; let r = res; if (bad.includes(i)) r = res - pick([T / 10, T / 5]); return { d, T, res: r, tow: T - r, bad: bad.includes(i) }; });
  return { rows };
}

export function playPower(mode = 'recall') {
  const S = SKIN[mode] || SKIN.recall;
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgp'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg"></div>
      <div class="mghud"><div class="mgstage" id="pStage"></div><div class="mgscore">틀림 <b id="pMiss">0</b></div><div class="mgprog"><i id="pProg"></i></div></div>
      <div class="ggarea" id="pArea"></div><div class="mgflash" id="pFlash"></div><div class="mgpanel show" id="pPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, steps = 0;
    const flash = (k, t) => { const f = $('#pFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const hud = s => { if (s) $('#pStage').textContent = s; $('#pMiss').textContent = mistakes; $('#pProg').style.width = (steps / 3 * 100) + '%'; };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#pPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });

    // 비례배분 화면 (1·2단계 공통)
    const split = (data, names, text) => new Promise(res => {
      const n = data.r.length, sum = data.r.reduce((a, b) => a + b, 0); const val = data.r.map(() => 0); let miss = 0;
      const A = $('#pArea');
      A.innerHTML = `<div class="gcard pcard"><p class="gq">${esc(text)}</p>
        <div class="pratio">${data.r.map((x, i) => `<span style="--c:${COLS[i]}">${esc(names[i])}</span>`).join('<em>:</em>')}<b>=</b>${(data.show || data.r).map((x, i) => `<span class="pr" style="--c:${COLS[i]}">${x}</span>`).join('<em>:</em>')}</div>
        <div class="pbar" id="pBar"></div><p class="ptotal">전체 <b>${data.T}</b> ${S.unit} · 나눈 합 <b id="pSum">0</b> ${S.unit}</p>
        <div class="psteps">${names.map((nm, i) => `<div class="pst" style="--c:${COLS[i]}"><label>${esc(nm)}</label><div class="pctl"><button data-i="${i}" data-d="-10">−10</button><button data-i="${i}" data-d="-1">−1</button><input data-i="${i}" inputmode="numeric" value="0"><button data-i="${i}" data-d="1">+1</button><button data-i="${i}" data-d="10">+10</button></div></div>`).join('')}</div>
        <div class="gbtns"><button class="btn" id="pOk">이대로 보내기</button></div><p class="ghint" id="pHint">${data.show ? '먼저 소수의 비를 간단한 자연수의 비로 바꿔 봐요.' : '비의 각 항이 전체에서 차지하는 몫을 생각해 봐요.'}</p></div>`;
      const draw = () => { const tot = val.reduce((a, b) => a + b, 0); $('#pSum').textContent = tot; $('#pBar').innerHTML = val.map((v, i) => `<i style="width:${Math.min(100, v / data.T * 100)}%;background:${COLS[i]}">${v ? v : ''}</i>`).join('') + (tot < data.T ? `<i class="rest" style="width:${(data.T - tot) / data.T * 100}%"></i>` : ''); $('#pBar').classList.toggle('over', tot > data.T); A.querySelectorAll('input[data-i]').forEach((inp, i) => { if (document.activeElement !== inp) inp.value = val[i]; }); };
      A.querySelectorAll('button[data-d]').forEach(b => { let iv = 0; const step = () => { const i = +b.dataset.i; val[i] = Math.max(0, Math.min(data.T, val[i] + +b.dataset.d)); sfx('tick'); draw(); };
        b.onpointerdown = e => { e.preventDefault(); step(); iv = setTimeout(function rep() { step(); iv = setTimeout(rep, 70); }, 380); }; const stop = () => clearTimeout(iv); b.onpointerup = stop; b.onpointerleave = stop; b.onpointercancel = stop; });
      A.querySelectorAll('input[data-i]').forEach(inp => inp.oninput = () => { val[+inp.dataset.i] = Math.max(0, Math.min(data.T, parseInt(inp.value) || 0)); draw(); });
      $('#pOk').onclick = () => {
        const good = val.every((v, i) => v === data.r[i] * data.k);
        if (good) { sfx('good'); flash('good', '배분 성공'); setTimeout(res, 900); return; }
        mistakes++; miss++; hud(); sfx('bad'); flash('bad', '비가 맞지 않아요');
        const conv = data.show ? `${data.show.join(' : ')}의 각 항에 10을 곱하면 ${data.r[0] * data.m} : ${data.r[1] * data.m}, 다시 ${data.m}${data.m === 3 ? "으로" : "로"} 나누면 <b>${data.r.join(' : ')}</b>. ` : '';
        const hint = miss === 1 && data.show ? `${conv}이제 이 비로 나눠 봐.` : miss === 1 ? `비의 합은 ${data.r.join(' + ')} = <b>${sum}</b>. 전체 ${data.T}을 ${sum}칸으로 나누면 한 칸은 몇일까?`
          : miss === 2 ? `${conv}한 칸 = ${data.T} ÷ ${sum} = <b>${data.k}</b>. 이제 ${names[0]}는 ${data.r[0]}칸이니까 ${data.r[0]} × ${data.k}.`
          : `${names.map((nm, i) => `${esc(nm)} ${data.T} × ${data.r[i]}/${sum} = <b>${data.r[i] * data.k}</b>`).join(', ')}`;
        $('#pHint').innerHTML = hint;
      };
      window.__MGP = { solve: () => { data.r.forEach((x, i) => val[i] = x * data.k); draw(); $('#pOk').click(); } };
      draw();
    });

    // 조작 찾기
    const audit = () => new Promise(res => {
      const D = stage3(); const sel = new Set(); let miss = 0;
      const A = $('#pArea');
      A.innerHTML = `<div class="gcard pcard"><p class="itag">${esc(S.table)}</p>
        <p class="gq">넥서스는 <b>주거구역 : 타워 지역 = 3 : 7</b>로 전력을 나눈다고 발표했어요. 발표한 비와 <b>맞지 않는 날</b>을 모두 찾아 누르세요. (2곳)</p>
        <div class="tscroll"><table class="gtab paud"><tr><th>요일</th><th>전체 전력</th><th>주거구역</th><th>타워 지역</th><th>발표대로라면 주거구역은?</th></tr>
        ${D.rows.map((r, i) => `<tr data-i="${i}"><td>${r.d}</td><td>${r.T}</td><td>${r.res}</td><td>${r.tow}</td><td><input data-i="${i}" inputmode="numeric" placeholder="? ${S.unit}"></td></tr>`).join('')}</table></div>
        <p class="tnote2">① 오른쪽 칸에 <b>발표대로라면 주거구역이 받아야 할 전력</b>을 모두 계산해 적어요. ② 표의 주거구역 값과 다른 날의 줄을 눌러 '조작'으로 표시해요.</p>
        <div class="gbtns"><button class="btn" id="pOk" disabled>조작된 날 보고하기</button></div><p class="ghint" id="pHint">주거구역 몫 = 전체 × 3/10 이에요.</p></div>`;
      A.querySelectorAll('tr[data-i]').forEach(tr => tr.onclick = e => { if (e.target.tagName === 'INPUT') return; const i = +tr.dataset.i; if (sel.has(i)) sel.delete(i); else sel.add(i); tr.classList.toggle('sel', sel.has(i)); tr.classList.remove('wrong'); sfx('tick'); $('#pOk').disabled = sel.size !== 2; });
      A.querySelectorAll('input[data-i]').forEach(inp => inp.oninput = () => { inp.classList.remove('bad', 'ok'); const want = D.rows[+inp.dataset.i].T * 3 / 10; if (inp.value.trim() !== '' && parseFloat(inp.value) === want) inp.classList.add('ok'); });
      $('#pOk').onclick = () => {
        // ① 빈칸(발표대로라면 주거구역은?)을 모두 바르게 채워야 보고할 수 있음
        const ins = [...A.querySelectorAll('input[data-i]')];
        const empty = ins.filter(inp => inp.value.trim() === '');
        if (empty.length) { sfx('bad'); flash('bad', '빈칸을 채워요'); empty.forEach(inp => inp.classList.add('bad')); empty[0].focus(); $('#pHint').innerHTML = `<b>빈칸 ${empty.length}개</b>가 남았어요. 날마다 <b>전체 × 3/10</b>을 계산해 적어야 보고할 수 있어요.`; return; }
        const wrongIn = ins.filter(inp => parseFloat(inp.value) !== D.rows[+inp.dataset.i].T * 3 / 10);
        if (wrongIn.length) { mistakes++; miss++; hud(); sfx('bad'); flash('bad', '계산을 다시 봐요'); wrongIn.forEach(inp => inp.classList.add('bad')); const r0 = D.rows[+wrongIn[0].dataset.i]; $('#pHint').innerHTML = `${r0.d}요일: 전체 ${r0.T} × 3/10 = ${r0.T} ÷ 10 × 3. 다시 계산해 봐요.`; return; }
        const badIdx = D.rows.map((r, i) => r.bad ? i : -1).filter(i => i >= 0);
        if (badIdx.every(i => sel.has(i)) && sel.size === 2) { sfx('good'); flash('good', '조작 발견!'); D.rows.forEach((r, i) => { if (r.bad) A.querySelector(`tr[data-i="${i}"]`).classList.add('found'); }); setTimeout(() => res(D), 1200); return; }
        mistakes++; miss++; hud(); sfx('bad'); flash('bad', '다시 계산해요');
        [...sel].forEach(i => { if (!D.rows[i].bad) A.querySelector(`tr[data-i="${i}"]`).classList.add('wrong'); });
        const ex = D.rows.find(r => !r.bad);
        $('#pHint').innerHTML = miss === 1 ? `예: ${ex.d}요일 전체 ${ex.T} × 3/10 = ${ex.T * 3 / 10}. 표의 주거구역 값과 같으면 정상이에요.` : `주거구역 : 전체 = 3 : 10 이 되는지 비례식으로 확인해요. □ : ${D.rows[0].T} = 3 : 10 → □ = ${D.rows[0].T * 3 / 10}`;
      };
      window.__MGP = { solve: () => { A.querySelectorAll('input[data-i]').forEach(inp => { inp.value = D.rows[+inp.dataset.i].T * 3 / 10; }); D.rows.forEach((r, i) => { if (r.bad && !sel.has(i)) A.querySelector(`tr[data-i="${i}"]`).click(); }); $('#pOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 수학 비례식과 비례배분</small><h1>전력 분배기 · ${esc(S.title)}</h1>
        <p>정해진 비대로 나눠야 문이 열리고, 기록 속 숨은 조작도 찾을 수 있다.</p>
        <ul class="rules"><li><b>1 두 곳으로 나누기</b> — 비의 합으로 전체를 나눠 한 칸의 양을 구해요.</li><li><b>2 소수의 비로 나누기</b> — 간단한 자연수의 비로 바꾼 다음 나눠요.</li><li><b>3 조작 찾기</b> — 발표한 비(3:7)와 실제 배분이 다른 날을 찾아요.</li></ul>
        <p class="actl"><b>조작</b> −/+ 버튼(누르고 있으면 빨라져요) 또는 숫자 칸에 직접 입력</p>
        <div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      const d1 = stage1(); hud('1단계 · 두 곳으로 비례배분'); await split(d1, S.names2, S.s1(d1.T, S.names2)); steps++;
      const d2 = stage2(); hud('2단계 · 소수의 비로 비례배분'); await split(d2, S.names3, S.s2); steps++;
      hud('3단계 · 조작된 날 찾기'); const D = await audit(); steps++; hud();
      const realRes = D.rows.filter(r => r.bad).map(r => `${r.d}요일 ${r.res}/${r.T}`).join(', ');
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>결과</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="gfound">찾아낸 것: <b>발표는 3 : 7, 실제로는 주거구역 몫을 몰래 줄인 날이 있다</b><br><small>${esc(realRes)}</small></p><div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove();
      if (again === 0) resolve(playPower(mode)); else resolve({ stars, mistakes });
    })();
  });
}
