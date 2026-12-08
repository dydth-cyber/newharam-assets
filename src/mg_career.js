import { setGate, applyGate } from './arcade.js';
// 리암 8장 주요 퀘스트 「나는 무엇이 될 수 있을까」 (과학 6-2-4 과학과 나의 진로)
//  1단계 미래 사회 문제 ↔ 과학으로 기여하는 직업 잇기 → 2단계 직업 속 과학 → 3단계 나의 길(정답 없음, 공청회 발언이 됨)
import { h, esc, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PAIRS = [
  ['폭염과 기후 변화', '신재생 에너지 연구원', '햇빛·바람으로 전기를 만드는 효율을 높여 온실가스를 줄여요.'],
  ['배터리 저장소 화재', '배터리 안전 소재 연구원', '과열돼도 불이 잘 붙지 않는 재료를 실험으로 찾아요.'],
  ['홍수와 태풍 피해', '재난 예측 데이터 과학자', '비·바람·강 수위 자료를 분석해 위험을 미리 알려요.'],
  ['사람과 로봇의 공존', '로봇 윤리 연구원', '로봇이 지켜야 할 원칙과 사람의 권리를 함께 연구해요.'],
];
const DECOY = ['우주 관광 안내원', '이 문제와 직접 관련이 적어요.'];
const MC = [
  { q: '재난 예측 데이터 과학자에게 가장 필요한 과학적 활동은?', opts: [['기상 자료와 강 수위를 모아 분석하고, 모형으로 앞으로를 예측한다', 1, '관찰·측정한 자료를 분석해 결론(예측)을 내는 것, 바로 과학 탐구 과정이야.'], ['느낌이 좋은 날을 골라 대피 날짜를 정한다', 0, '느낌은 근거가 아니야. 측정한 자료로 판단해야 해.'], ['유명한 사람의 말을 그대로 믿는다', 0, '과학은 누가 말했는지보다 증거가 무엇인지가 중요해.']] },
  { q: '배터리 안전 소재 연구원이 새 재료 두 가지를 비교 실험할 때 알맞은 방법은?', opts: [['재료만 다르게 하고, 온도·크기·시간 같은 다른 조건은 모두 같게 한다', 1, '다르게 할 조건 하나, 같게 할 조건 나머지 — 그래야 결과 차이가 재료 때문인지 알 수 있어.'], ['두 재료를 서로 다른 온도에서 실험한다', 0, '조건이 둘 이상 다르면 무엇 때문에 결과가 달라졌는지 알 수 없어.'], ['한 번만 실험하고 바로 결론을 낸다', 0, '여러 번 실험해야 믿을 만한 결과가 돼.']] },
];
const PROBLEMS = ['사람과 로봇의 공존', '재난에서 사람 지키기', '마음과 기억의 비밀'];
const ROLES = [['로봇과 사람이 함께 배우는 교실을 만드는 교육 연구자', 'A'], ['로봇의 마음을 연구하는 과학자', 'B'], ['재난 현장에서 사람을 지키는 구조 로봇 개발자', 'C']];

export function playCareer() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgk'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">나의 길</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };

    // 1단계: 문제 ↔ 직업 잇기 (왼쪽을 누르고 오른쪽을 누르면 이어짐)
    const link = () => new Promise(res => {
      hud('1단계 · 문제와 직업 잇기');
      const jobs = shuffle([...PAIRS.map(p => p[1]), DECOY[0]]); const left = PAIRS.map(p => p[0]);
      const pairs = {}; let pick = null;
      const A = area(`<div class="gcard bcard"><p class="gq">미래 사회의 문제를 왼쪽에서 누르고, 그 문제를 푸는 데 과학으로 기여하는 직업을 오른쪽에서 눌러 이어요.</p>
        <div class="klink"><div class="kcol" id="kL"></div><div class="kcol" id="kR"></div></div><div class="gbtns"><button class="btn" id="kOk" disabled>확인</button></div><p class="ghint" id="kHint">이은 것을 다시 누르면 풀려요.</p></div>`);
      const draw = () => {
        $('#kL').innerHTML = left.map((t, i) => `<button class="kbtn ${pick === i ? 'pick' : ''} ${pairs[i] !== undefined ? 'linked' : ''}" data-l="${i}"><b>${esc(t)}</b>${pairs[i] !== undefined ? `<small>→ ${esc(jobs[pairs[i]])}</small>` : ''}</button>`).join('');
        const used = new Set(Object.values(pairs));
        $('#kR').innerHTML = jobs.map((t, j) => `<button class="kbtn r ${used.has(j) ? 'linked' : ''}" data-r="${j}">${esc(t)}</button>`).join('');
        $('#kOk').disabled = Object.keys(pairs).length !== left.length;
        A.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const i = +b.dataset.l; if (pairs[i] !== undefined) delete pairs[i]; pick = i; sfx('tick'); draw(); });
        A.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (pick === null) { $('#kHint').textContent = '먼저 왼쪽의 문제를 눌러요.'; return; } const j = +b.dataset.r; for (const k in pairs) if (pairs[k] === j) delete pairs[k]; pairs[pick] = j; pick = null; sfx('tick'); draw(); });
      };
      draw();
      $('#kOk').onclick = () => {
        const wrong = left.map((t, i) => i).filter(i => jobs[pairs[i]] !== PAIRS[i][1]);
        if (!wrong.length) { sfx('good'); flash('good', '모두 맞았어요'); done++; hud(); $('#kHint').innerHTML = PAIRS.map(p => `<b>${esc(p[1])}</b> — ${esc(p[2])}`).join('<br>'); $('#kOk').textContent = '다음'; $('#kOk').onclick = () => res(); return; }
        mistakes++; sfx('bad'); flash('bad', `${wrong.length}개가 달라요`); hud();
        wrong.forEach(i => delete pairs[i]); draw();
        $('#kHint').innerHTML = `틀린 연결은 풀었어요. 힌트: <b>${esc(left[wrong[0]])}</b> 문제를 푸는 직업은 그 문제의 원인이나 피해를 과학으로 다루는 사람이에요.${wrong.some(i => jobs.indexOf(DECOY[0]) >= 0) ? ' (「' + DECOY[0] + '」은 ' + DECOY[1] + ')' : ''}`;
      };
      window.__MGB = { solve: () => { if ($('#kOk').textContent === '다음') return $('#kOk').click(); left.forEach((_, i) => pairs[i] = jobs.indexOf(PAIRS[i][1])); draw(); $('#kOk').click(); } };
    });
    const mc = (st, stage) => new Promise(res => {
      hud(stage); const order = shuffle(st.opts.map(([t, v, re]) => ({ t, v, re })));
      const A = area(`<div class="gcard bcard"><p class="gq2">${esc(st.q)}</p><div class="opts">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const o = order[+b.dataset.i]; if (o.v) { sfx('good'); flash('good', '좋아요'); } else { mistakes++; sfx('bad'); flash('bad', '다시 생각해요'); } hud(); A.querySelector('.opts').style.display = 'none';
        $('#bReply').innerHTML = `<div class="brep ${o.v ? 'ok' : 'meh'}"><p>${esc(o.re)}</p></div><div class="gbtns"><button class="btn" id="bNext">${o.v ? '다음' : '다시 골라 보기'}</button></div>`;
        $('#bNext').onclick = () => { sfx('tick'); if (o.v) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; b.disabled = true; b.classList.add('used'); } };
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v)}"]`).click(); } };
    });
    // 3단계: 나의 길 — 정답 없음. 고른 문장이 공청회 발언이 됨
    const myPath = () => new Promise(res => {
      hud('3단계 · 나의 길 고르기'); let p = null, r = null;
      const A = area(`<div class="gcard bcard"><p class="gq">정답은 없어요. 리암이 풀고 싶은 문제와 되고 싶은 모습을 하나씩 골라요. 고른 문장은 공청회에서 리암의 발언이 돼요.</p>
        <p class="ksub">풀고 싶은 문제</p><div class="cpool ev" id="pP"></div><p class="ksub">되고 싶은 모습</p><div class="cpool ev" id="pR"></div>
        <div class="kline" id="kLine">저는 <b>___</b> 문제를 풀기 위해 <b>___</b>(이)가 되고 싶습니다.</div><div class="gbtns"><button class="btn" id="pOk" disabled>이 문장으로 정하기</button></div></div>`);
      const draw = () => {
        $('#pP').innerHTML = PROBLEMS.map((t, i) => `<button class="cpick ${p === i ? 'sel' : ''}" data-p="${i}"><div class="ccard"><b>${esc(t)}</b></div></button>`).join('');
        $('#pR').innerHTML = ROLES.map(([t], i) => `<button class="cpick ${r === i ? 'sel' : ''}" data-r="${i}"><div class="ccard"><b>${esc(t)}</b></div></button>`).join('');
        $('#kLine').innerHTML = `저는 <b>${p === null ? '___' : esc(PROBLEMS[p])}</b> 문제를 풀기 위해 <b>${r === null ? '___' : esc(ROLES[r][0])}</b>(이)가 되고 싶습니다.`;
        $('#pOk').disabled = p === null || r === null;
        A.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { p = +b.dataset.p; sfx('tick'); draw(); });
        A.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { r = +b.dataset.r; sfx('tick'); draw(); });
      };
      draw();
      $('#pOk').onclick = () => { sfx('good'); done++; hud(); res({ problem: PROBLEMS[p], role: ROLES[r][0], tag: ROLES[r][1] }); };
      window.__MGB = { solve: () => { p = 0; r = 0; draw(); $('#pOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 과학 6-2-4 과학과 나의 진로</small><h1>나는 무엇이 될 수 있을까</h1><p>공청회 직전, 서 박사가 묻는다. "리셋되지 않는다면, 넌 무엇이 되고 싶어?" 미래의 문제와 그 문제를 푸는 과학, 그리고 리암의 길을 찾아봐요.</p>
        <ul class="rules"><li><b>1</b> 미래 사회 문제 ↔ 과학으로 기여하는 직업 잇기</li><li><b>2</b> 직업 속 과학 찾기</li><li><b>3</b> 나의 길 고르기 (정답 없음)</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await link();
      for (let k = 0; k < MC.length; k++) await mc(MC[k], `2단계 · 직업 속 과학 (${k + 1}/2)`);
      const path = await myPath();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>나의 길</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p class="gfound">"저는 ${esc(path.problem)} 문제를 풀기 위해 ${esc(path.role)}(이)가 되고 싶습니다."</p><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playCareer()); return; }
      resolve({ stars, mistakes, path });
    })();
  });
}
