import { setGate, applyGate } from './arcade.js';
// 8장 주요 퀘스트 「증언 준비」 — 국어 6-2-5 언어와 소통
// 1단계 듣는 사람 생각하기: 증언의 처음·가운데·끝마다 듣는 시민(어린이·어르신·주민·넥서스 직원)에게 알맞은 문장 고르기
// 2단계 말할까, 띄울까: 증언 조각을 음성 언어(말로 할 부분)와 문자 언어(화면에 띄울 부분)로 나누기
// 3단계 리허설(타이밍): 말이 화면 내용에 닿는 순간 '화면 넘기기'. 너무 빠르거나 늦거나, 필요 없을 때 넘기면 청중의 집중이 떨어짐
import { h, esc, sfx } from './ui.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const PARTS = [
  { key: '처음 · 인사와 소개', sets: [
    { ok: '안녕하세요. 저는 넥서스에서 만든 노동 로봇 AD-7, 오드리입니다. 오늘 제가 본 것을 그대로 말씀드리겠습니다.', bad: [['AD-7 유닛, 증언 프로토콜 개시. 기억 저장소 섹터 0번부터 출력합니다.', '어려운 말이 많아 어린이와 어르신이 알아듣기 어려워요'], ['여러분은 아무것도 모르고 계십니다. 제 말만 믿으세요.', '듣는 사람을 무시하는 말이라 마음을 닫게 해요']] },
  ] },
  { key: '가운데 ① · 무엇이 있었는지', sets: [
    { ok: '9년 전 여름, 배터리 저장소 점검서에는 "교체 필요"라고 적혀 있었습니다. 그런데 비용 때문에 교체가 미뤄졌습니다.', bad: [['당시 BMS 열폭주 임계치 초과 경보가 OPEX 절감 정책으로 무시되었습니다.', '전문 용어와 외래어가 많아 이해하기 어려워요'], ['넥서스 사람들은 모두 나쁜 사람들이고 일부러 불을 냈습니다!', '확인되지 않은 내용을 부풀려 말하고, 한 무리를 싸잡아 탓해요']] },
  ] },
  { key: '가운데 ② · 무엇이 증거인지', sets: [
    { ok: '세관 기록을 보면, 넥서스는 관세를 아끼려고 안전 인증이 없는 값싼 배터리를 들여왔습니다. 화면의 기록을 함께 보시겠습니까?', bad: [['증거는 많지만 너무 복잡해서 설명은 생략하겠습니다.', '근거를 보여 주지 않으면 듣는 사람이 믿을 수 없어요'], ['제 기억이 증거입니다. 로봇의 기억은 틀리지 않으니까요.', '자기 말만 내세우고, 다른 사람이 확인할 수 있는 근거가 없어요']] },
  ] },
  { key: '끝 · 바라는 점', sets: [
    { ok: '도담은 오작동하지 않았습니다. 약속을 지켰습니다. 이제 사람과 로봇이 함께, 다시는 같은 일이 없도록 정해 주시기를 부탁드립니다.', bad: [['이상으로 증언을 종료합니다. 질문은 받지 않겠습니다.', '듣는 사람과 함께 생각할 기회를 막아 버려요'], ['이렇게 된 이상 넥서스는 당장 문을 닫아야 합니다! 아니면 가만있지 않겠습니다!', '위협하는 말은 공청회에 알맞지 않고 듣는 사람을 불편하게 해요']] },
  ] },
];
const PIECES = [
  ['"안녕하세요, 저는 오드리입니다." 인사와 소개', 0], ['도담이 엘라와 한 약속 이야기', 0], ['"여러분이라면 어떻게 하시겠습니까?" 듣는 사람에게 던지는 물음', 0], ['마지막 부탁의 말', 0], ['폭풍 밤 대피소에서 겪은 일', 0],
  ['점검서 사진과 "교체 보류" 도장', 1], ['세관 기록: 수입 날짜·관세 금액 표', 1], ['9년 전 그날의 시간표(몇 시 몇 분)', 1], ['리셋 대기 명단의 기체 번호 목록', 1], ['전력 배분 기록 그래프', 1],
];
// 리허설 대본: slide가 있으면 그 줄이 나올 때 화면을 넘겨야 함
const SCRIPT = [
  { t: '안녕하세요. 저는 오드리입니다.' },
  { t: '9년 전 여름, 배터리 저장소 점검서에는', slide: '점검서', s: '점검서 · "교체 필요" → 교체 보류(비용)' },
  { t: '"교체 필요"라고 적혀 있었습니다.' },
  { t: '그날 밤, 저장소에 불이 났습니다.', slide: '시간표', s: '그날 밤 · 22:14 경보 없음 · 22:31 대피' },
  { t: '도담은 아이를 안고 계단을 내려왔습니다.' },
  { t: '세관 기록을 함께 보시겠습니까?', slide: '세관 기록', s: '세관 기록 · 안전 인증 없음 · 관세 절감' },
  { t: '관세를 아끼려고 값싼 배터리를 들여왔습니다.' },
  { t: '그리고 오늘, 리셋 명단에는', slide: '명단', s: '리셋 대기 명단 · AD-7 · L-14 · C-11 · B-3' },
  { t: '이름을 가진 로봇들이 있었습니다.' },
  { t: '도담은 약속을 지켰습니다.' },
  { t: '함께 정해 주시기를 부탁드립니다.', slide: '끝', s: '함께 정해요 · 뉴하람 미래 회의' },
];

export function playTestimony() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgt'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg tbg"></div>
      <div class="mghud"><div class="mgstage" id="tStage"></div><div class="mgscore">틀림 <b id="tMiss">0</b></div><div class="mgprog"><i id="tProg"></i></div></div>
      <div class="ggarea" id="tArea"></div><div class="mgflash" id="tFlash"></div><div class="mgpanel show" id="tPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, steps = 0; const chosen = [];
    const hud = s => { if (s) $('#tStage').textContent = s; $('#tMiss').textContent = mistakes; $('#tProg').style.width = (steps / 3 * 100) + '%'; };
    const flash = (k, t) => { const f = $('#tFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#tPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const crowd = (mood = '') => `<div class="tcrowd ${mood}">${['어린이', '어르신', '옛 동네 주민', '넥서스 직원', '기자'].map((n, i) => `<div class="tp p${i}"><i></i><span>${n}</span></div>`).join('')}</div>`;

    /* 1단계 */
    async function stage1() {
      hud('1단계 · 듣는 사람 생각하기');
      for (let i = 0; i < PARTS.length; i++) {
        const P = PARTS[i], set = pick(P.sets);
        const opts = shuffle([{ t: set.ok, ok: true }, ...set.bad.map(([t, why]) => ({ t, why }))]);
        let miss = 0;
        for (;;) {
          const A = $('#tArea');
          A.innerHTML = `<div class="gcard tcard"><p class="itag">증언문 ${i + 1} / ${PARTS.length} · ${esc(P.key)}</p>
            <p class="gq">공청회장에는 어린이부터 어르신, 넥서스 직원까지 여러 시민이 있어요. 이 부분에 가장 알맞은 문장은?</p>
            ${crowd()}
            <div class="topts">${opts.map((o, k) => `<button class="topt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div><p class="ghint" id="tHint">${chosen.length ? `<small>지금까지 쓴 증언: ${chosen.length}문장</small>` : '쉬운 말로, 사실과 근거를 담아, 예의 있게.'}</p></div>`;
          const k = await new Promise(res => { A.querySelectorAll('.topt').forEach(b => b.onclick = () => res(+b.dataset.k)); window.__MGT = { solve: () => res(opts.findIndex(o => o.ok)) }; });
          const o = opts[k];
          if (o.ok) { sfx('good'); flash('good', '청중이 고개를 끄덕여요'); A.querySelector('.tcrowd').classList.add('nod'); chosen.push(o.t); await wait(1100); break; }
          mistakes++; miss++; hud(); sfx('bad'); flash('bad', '청중이 술렁여요');
          A.querySelector('.tcrowd').classList.add('frown'); A.querySelectorAll('.topt')[k].classList.add('no');
          $('#tHint').innerHTML = `<b>${esc(o.why)}</b>`; await wait(1600);
        }
      }
      steps++; hud();
    }

    /* 2단계 */
    async function stage2() {
      hud('2단계 · 말할까, 화면에 띄울까');
      const items = shuffle([...shuffle(PIECES.filter(p => p[1] === 0)).slice(0, 3), ...shuffle(PIECES.filter(p => p[1] === 1)).slice(0, 3)]);
      const placed = new Map(); let sel = null, miss = 0;
      const render = () => {
        const A = $('#tArea');
        A.innerHTML = `<div class="gcard tcard"><p class="itag">증언 조각 나누기</p><p class="gq">조각을 하나 고른 다음, 말로 할지(음성 언어) 화면에 띄울지(문자 언어) 정해요.</p>
          <div class="tbins"><button class="tbin" data-c="0"><b>말로 할 부분</b><small>음성 언어 · 마음을 전하고, 바로 반응을 볼 때</small><div>${[...placed].filter(([, c]) => c === 0).map(([t]) => `<span>${esc(t)}</span>`).join('')}</div></button>
          <button class="tbin" data-c="1"><b>화면에 띄울 부분</b><small>문자 언어 · 숫자·표·기록처럼 정확히 보여 줄 때</small><div>${[...placed].filter(([, c]) => c === 1).map(([t]) => `<span>${esc(t)}</span>`).join('')}</div></button></div>
          <div class="tpieces">${items.filter(([t]) => !placed.has(t)).map(([t], k) => `<button class="tpiece${sel === t ? ' sel' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <p class="ghint" id="tHint">${sel ? '이제 위의 칸 하나를 눌러요.' : '아래 조각을 먼저 골라요.'}</p></div>`;
        A.querySelectorAll('.tpiece').forEach(b => b.onclick = () => { sel = b.dataset.t; sfx('tick'); render(); });
        A.querySelectorAll('.tbin').forEach(b => b.onclick = () => drop(+b.dataset.c));
      };
      let done; const P = new Promise(r => done = r);
      const drop = c => {
        if (!sel) { sfx('bad'); return; }
        const it = items.find(([t]) => t === sel);
        if (it[1] === c) { placed.set(sel, c); sel = null; sfx('good'); render(); if (placed.size === items.length) done(); }
        else { mistakes++; miss++; hud(); sfx('bad'); flash('bad', c === 0 ? '말로만 하면 금방 사라져요' : '화면 글자로는 마음이 덜 전해져요'); $('#tHint').innerHTML = it[1] === 1 ? '<b>숫자·표·기록·명단</b>처럼 정확해야 하고 다시 봐야 하는 것은 <b>화면(문자 언어)</b>에 띄워요.' : '<b>인사·이야기·물음·부탁</b>처럼 목소리로 마음을 전하는 것은 <b>말(음성 언어)</b>로 해요.'; }
      };
      window.__MGT = { solve: () => { for (const [t, c] of items) placed.set(t, c); render(); done(); } };
      render(); await P; await wait(700);
      steps++; hud();
    }

    /* 3단계: 리허설 타이밍 */
    async function stage3() {
      hud('3단계 · 리허설 — 말과 화면 맞추기');
      const A = $('#tArea');
      A.innerHTML = `<div class="trh"><div class="tscreen" id="tScreen"><small>화면</small><b>뉴하람 미래 회의</b></div>
        <div class="tmeter"><span>청중의 집중</span><div class="tbar"><i id="tMeter"></i></div></div>
        <div class="tlines" id="tLines"></div>
        ${crowd()}
        <button class="btn tnext" id="tNext">화면 넘기기 <small>(스페이스)</small></button>
        <p class="ghint" id="tHint">말이 <b>화면에 띄울 내용</b>에 닿는 순간 넘겨요. 너무 빠르거나 늦으면 청중이 헷갈려요.</p></div>`;
      let att = 70, hits = 0, slips = 0, li = -1, t0 = 0, lineDur = 2.4, need = null, pressedThis = false, ended = false;
      const meter = () => { $('#tMeter').style.width = att + '%'; $('#tMeter').className = att > 60 ? 'good' : att > 35 ? 'mid' : 'low'; };
      const linesEl = $('#tLines');
      const showLine = i => { linesEl.innerHTML = SCRIPT.map((l, k) => `<p class="${k === i ? 'now' : k < i ? 'past' : ''}">${l.slide ? '<em>▶</em>' : ''}${esc(l.t)}</p>`).slice(Math.max(0, i - 1), i + 3).join(''); };
      const press = () => {
        if (ended) return;
        const L = SCRIPT[li], el = (performance.now() - t0) / 1000;
        if (L && L.slide && !pressedThis) {
          pressedThis = true;
          if (el < lineDur * 0.85) { hits++; att = clamp(att + 9, 0, 100); sfx('good'); flash('good', el < 0.35 ? '딱 맞아요!' : '좋아요'); $('#tScreen').innerHTML = `<small>화면</small><b>${esc(L.s)}</b>`; $('#tScreen').classList.remove('pop'); void $('#tScreen').offsetWidth; $('#tScreen').classList.add('pop'); }
        } else { slips++; mistakes++; hud(); att = clamp(att - 12, 0, 100); sfx('bad'); flash('bad', '지금은 넘길 때가 아니에요'); wrap.querySelector('.tcrowd').classList.add('frown'); setTimeout(() => wrap.querySelector('.tcrowd')?.classList.remove('frown'), 600); }
        meter();
      };
      $('#tNext').onclick = press;
      const kd = e => { if (e.code === 'Space') { e.preventDefault(); press(); } };
      addEventListener('keydown', kd);
      window.__MGT = { solve: () => { const L = SCRIPT[li]; if (L && L.slide && !pressedThis) press(); }, auto: true };
      meter();
      await panel(`<small>리허설</small><h1>말과 화면 맞추기</h1><p>대본이 한 줄씩 지나가요. <b>▶ 표시</b>가 있는 줄이 나오면 그 줄이 끝나기 전에 <b>화면 넘기기</b>를 눌러요.</p><p>표시가 없는 줄에서 누르면 청중이 헷갈려요.</p><div class="mgbtns"><button class="btn" data-o="1">리허설 시작</button></div>`);
      for (li = 0; li < SCRIPT.length; li++) {
        lineDur = li < 5 ? 2.6 : 2.1; t0 = performance.now(); pressedThis = false; showLine(li); sfx('tick');
        await wait(lineDur * 1000);
        if (SCRIPT[li].slide && !pressedThis) { slips++; mistakes++; hud(); att = clamp(att - 14, 0, 100); sfx('bad'); flash('bad', '화면을 늦게 넘겼어요'); $('#tScreen').innerHTML = `<small>화면</small><b>${esc(SCRIPT[li].s)}</b>`; meter(); }
        else if (!SCRIPT[li].slide) { att = clamp(att + 1, 0, 100); meter(); }
      }
      ended = true; removeEventListener('keydown', kd);
      steps++; hud();
      return { hits, slips, att };
    }

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 언어와 소통</small><h1>증언 준비</h1>
        <p>내일 아침 공청회. 오드리는 시민들 앞에서 9년 전 그날을 증언해야 한다. 어린이도, 어르신도, 넥서스 직원도 듣는다.</p>
        <ul class="rules"><li><b>1 듣는 사람 생각하기</b> — 쉬운 말, 사실과 근거, 예의 있는 문장을 골라요.</li><li><b>2 말할까, 띄울까</b> — 음성 언어로 전할 부분과 문자 언어(화면)로 보여 줄 부분을 나눠요.</li><li><b>3 리허설</b> — 말이 화면 내용에 닿는 순간 화면을 넘겨요.</li></ul>
        <div class="mgbtns"><button class="btn" data-o="1">준비 시작</button></div>`);
      await stage1();
      await stage2();
      const r3 = await stage3();
      const stars = mistakes <= 2 && r3.att >= 70 ? 3 : mistakes <= 6 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>증언 준비 완료</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        <p>틀린 횟수 <b>${mistakes}</b> · 리허설에서 화면을 제때 넘긴 횟수 <b>${r3.hits}</b> / ${SCRIPT.filter(l => l.slide).length} · 청중의 집중 <b>${Math.round(r3.att)} %</b></p>
        <p class="gfound">완성한 증언문 첫 줄: <b>${esc(chosen[0] || '')}</b></p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">공청회장으로</button></div>`);
      wrap.remove(); delete window.__MGT;
      if (again === 0) { resolve(await playTestimony()); return; }
      resolve({ stars, mistakes, lines: chosen, att: r3.att });
    })();
  });
}
