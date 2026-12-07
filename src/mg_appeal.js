import { setGate, applyGate } from './arcade.js';
// 리암 5장 주요 퀘스트 「토니의 호소문」 — 국어 6-1-5 자신의 글쓰기 과정을 살펴봐요
//  주장 정하기 → 근거 카드 3장 고르기(타당·관련·출처) → 출처 밝혀 쓰기 → 글 짜임 맞추기(처음·가운데·끝) → 고쳐쓰기
// 고르면 반응을 따로 보여 주고 [다음], 틀리면 다시 고르기. 별 1개면 다시 하기.
import { h, esc, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const CLAIM = { q: '호소문의 주장으로 가장 알맞은 것은?', opts: [
  ['옛 주거구역의 전력 축소와 이주 계획을 멈추고, 주민과 다시 의논해야 한다', 1, '무엇을 바라는지 분명하고, 읽는 사람이 받아들일 수 있게 썼어.'],
  ['넥서스는 나쁜 회사다', 0, '감정은 전해지지만, 무엇을 해 달라는 건지 알 수 없어. 주장은 바라는 것을 분명히 담아야 해.'],
  ['우리 동네는 옛날부터 좋은 동네였다', 0, '좋은 이야기지만 주장이 아니야. 이 글로 무엇을 바꾸고 싶은지 써야 해.']] };
const EVID = [
  { t: '지난달 정전 기록: 옛 주거구역 12번, 타워 지역 0번', src: '뉴하람 시 전력 공개 자료', ok: 1 },
  { t: '이주를 원하지 않는 가구가 78%', src: '주민 대표단 설문(12월, 412가구)', ok: 1 },
  { t: '주민 생활에 큰 영향을 주는 결정은 공청회를 거쳐야 한다', src: '뉴하람 시 조례 제14조', ok: 1 },
  { t: '넥서스 대표는 표정이 차가워 보인다', src: '토니의 생각', ok: 0, why: '주장과 관계없고, 사람의 인상을 깎아내리는 말이야. 근거가 될 수 없어.' },
  { t: '누가 그러는데 타워 사람들은 전기를 펑펑 쓴대', src: '출처 모름', ok: 0, why: '출처를 확인할 수 없는 소문이야. 사실인지 아무도 증명할 수 없어.' },
  { t: '우리 동네 빵집 빵이 도시에서 제일 맛있다', src: '빵집 단골들', ok: 0, why: '주장(이주 계획 중단)과 관계없는 내용이야.' },
];
const CITE = [
  { q: '정전 기록을 글에 넣을 때, 출처를 바르게 밝힌 문장은?', opts: [
    ['뉴하람 시 전력 공개 자료에 따르면, 지난달 옛 주거구역은 12번 정전되었고 타워 지역은 한 번도 정전되지 않았다.', 1, '누가 낸 자료인지 먼저 밝히고, 숫자를 바꾸지 않고 그대로 옮겼어.'],
    ['어디서 봤는데, 우리 동네는 맨날 정전된다고 한다.', 0, '"어디서 봤는데"는 출처가 아니야. 읽는 사람이 확인할 수 있어야 해.'],
    ['우리 동네는 지난달 100번쯤 정전되었다.', 0, '자료의 숫자를 부풀려 바꿨어. 인용할 때는 원래 숫자 그대로 써야 해.']] },
  { q: '설문 결과를 인용한 문장으로 알맞은 것은?', opts: [
    ['주민 대표단이 12월에 412가구를 조사한 결과, 78%가 이주를 원하지 않는다고 답했다.', 1, '조사한 사람, 때, 대상을 밝혀서 믿을 수 있는 근거가 됐어.'],
    ['거의 모든 주민이 이주를 싫어한다.', 0, '"거의 모든"은 78%를 부풀린 말이야. 자료의 숫자를 정확히 옮겨야 해.'],
    ['78%가 반대한다. (출처는 비밀)', 0, '출처를 밝히지 않으면 읽는 사람이 믿기 어려워.']] },
];
const PARTS = [['처음', '밤마다 꺼지는 우리 동네 — 이주 계획을 멈추고 다시 의논해 주세요'], ['가운데 1', '정전 기록이 보여 주는 불공정한 전력 배분'], ['가운데 2', '주민 78%의 목소리와 공청회 약속'], ['끝', '불을 끄기 전에, 먼저 주민의 말을 들어 주세요']];
const TRAP = ['딴 이야기', '참고로 넥서스 대표의 취미는 골프라고 한다', '글의 주장과 관계없는 문장이야. 글 전체가 한 가지 주장을 향하게 해.'];
const REV = { q: '토니가 쓴 문장 「넥서스는 거짓말쟁이다! 다 물러나라!」를 고쳐 쓴다면?', opts: [
  ['넥서스가 발표한 「3 : 7 배분」이 실제 정전 기록과 다른 까닭을 시민에게 설명해 주기 바란다.', 1, '화난 마음을 근거 있는 요구로 바꿨어. 읽는 사람도 무엇을 해야 하는지 알 수 있어.'],
  ['넥서스는 정말 정말 거짓말쟁이다!!!', 0, '느낌표를 늘려도 근거가 생기지는 않아. 표현을 다듬는 게 고쳐쓰기야.'],
  ['넥서스 사람들은 모두 나쁘다.', 0, '근거 없이 모두를 깎아내리는 말이야. 오히려 글을 믿지 못하게 만들어.']] };

export function playAppeal() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">설득력</span><span class="btrust"><i id="bMood"></i></span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, mood = 35, done = 0; const TOTAL = 6;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; const m = $('#bMood'); m.style.width = mood + '%'; m.className = mood < 35 ? 'low' : mood > 70 ? 'high' : ''; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const card = (tag, text, cls = '') => `<div class="ccard ${cls}"><small>${esc(tag)}</small><b>${esc(text)}</b></div>`;
    const good = () => { sfx('good'); flash('good', '좋아요'); mood = clamp(mood + 11, 0, 100); };
    const bad = t => { mistakes++; mood = clamp(mood - 8, 0, 100); sfx('bad'); flash('bad', t || '다시 생각해요'); };

    const round = ({ stage, top, q, opts }) => new Promise(res => {
      hud(stage);
      const order = shuffle(opts.map(([t, v, re]) => ({ t, v, re })));
      const A = area(`<div class="gcard bcard">${top || ''}<p class="gq2">${q}</p><div class="opts">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
      let lock = false;
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const o = order[+b.dataset.i];
        if (o.v > 0) good(); else bad();
        hud(); A.querySelector('.opts').style.display = 'none'; A.querySelector('.gq2').style.display = 'none';
        $('#bReply').innerHTML = `<div class="brep ${o.v > 0 ? 'ok' : 'meh'}"><div class="bmsg me"><b>리암</b><span>${esc(o.t)}</span></div><p>${esc(o.re)}</p></div><div class="gbtns"><button class="btn" id="bNext">${o.v > 0 ? '다음' : '다시 골라 보기'}</button></div>`;
        $('#bNext').onclick = () => { sfx('tick'); if (o.v > 0) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; A.querySelector('.gq2').style.display = ''; b.disabled = true; b.classList.add('used'); lock = false; } };
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v > 0)}"]`).click(); } };
    });

    // 근거 카드 3장 고르기
    const evidence = () => new Promise(res => {
      hud('2단계 · 근거 카드 고르기');
      const pool = shuffle(EVID); const sel = new Set();
      const A = area(`<div class="gcard bcard"><p class="gq">주장을 뒷받침할 <b>근거 카드 3장</b>을 골라요. 주장과 관련 있고, 사실로 확인할 수 있고, 출처가 믿을 만해야 해요.</p>
        <div class="cpool ev" id="ePool"></div><div class="gbtns"><button class="btn" id="eOk" disabled>이 근거로 쓰기</button></div><p class="ghint" id="eHint">카드를 다시 누르면 빠져요.</p></div>`);
      const draw = () => {
        $('#ePool').innerHTML = pool.map((c, i) => `<button class="cpick ${sel.has(i) ? 'sel' : ''}" data-p="${i}">${card('출처: ' + c.src, c.t)}</button>`).join('');
        $('#eOk').disabled = sel.size !== 3;
        A.querySelectorAll('.cpick').forEach(b => b.onclick = () => { const i = +b.dataset.p; if (sel.has(i)) sel.delete(i); else if (sel.size < 3) sel.add(i); sfx('tick'); draw(); });
      };
      draw();
      $('#eOk').onclick = () => {
        const wrong = [...sel].map(i => pool[i]).find(c => !c.ok);
        if (!wrong) { good(); done++; hud(); setTimeout(res, 900); return; }
        bad('그 카드는 근거가 약해요'); hud(); $('#eHint').innerHTML = `<b>「${esc(wrong.t)}」</b> — ${esc(wrong.why)}`;
      };
      window.__MGB = { solve: () => { sel.clear(); pool.forEach((c, i) => c.ok && sel.add(i)); draw(); $('#eOk').click(); } };
    });

    // 글의 짜임 맞추기 (처음 · 가운데 1 · 가운데 2 · 끝)
    const arrange = () => new Promise(res => {
      hud('4단계 · 글의 짜임 맞추기');
      const pool = shuffle([...PARTS.map((c, i) => ({ tag: '', t: c[1], k: i })), { tag: '', t: TRAP[1], k: -1, why: TRAP[2] }]);
      const slots = []; const names = PARTS.map(p => p[0]);
      const A = area(`<div class="gcard bcard"><p class="gq">문단 카드 <b>4장</b>을 골라 <b>처음 → 가운데 → 끝</b> 순서로 누르세요. 놓은 카드를 다시 누르면 빠져요.</p>
        <div class="cslots four" id="cSlots"></div><div class="cpool" id="cPool"></div><div class="gbtns"><button class="btn" id="cOk" disabled>이 짜임으로 쓰기</button></div><p class="ghint" id="cHint">처음에는 문제 상황과 주장, 가운데에는 근거, 끝에는 주장을 다시 강조해요.</p></div>`);
      const draw = () => {
        $('#cSlots').innerHTML = [0, 1, 2, 3].map(i => { const c = slots[i]; return c ? `<button class="cslot on" data-s="${i}"><i>${names[i]}</i>${card(c.tag, c.t)}</button>` : `<div class="cslot"><i>${names[i]}</i></div>`; }).join('');
        $('#cPool').innerHTML = pool.map((c, i) => slots.includes(c) ? '' : `<button class="cpick" data-p="${i}">${card(c.tag, c.t)}</button>`).join('');
        $('#cOk').disabled = slots.length !== 4;
        A.querySelectorAll('.cpick').forEach(b => b.onclick = () => { if (slots.length >= 4) return; slots.push(pool[+b.dataset.p]); sfx('tick'); draw(); });
        A.querySelectorAll('.cslot.on').forEach(b => b.onclick = () => { slots.splice(+b.dataset.s, 1); sfx('tick'); draw(); });
      };
      draw();
      $('#cOk').onclick = () => {
        const trap = slots.find(c => c.k < 0);
        if (!trap && slots.every((c, i) => c.k === i)) { good(); done++; hud(); setTimeout(res, 900); return; }
        bad('다시 보세요'); hud();
        $('#cHint').innerHTML = trap ? `<b>「${esc(trap.t)}」</b> — ${esc(trap.why)}` : '처음(문제 상황 + 주장) → 가운데(근거 1, 근거 2) → 끝(주장 다시 강조) 순서예요.';
      };
      window.__MGB = { solve: () => { slots.length = 0; PARTS.forEach((_, i) => slots.push(pool.find(c => c.k === i))); draw(); $('#cOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-1-5 자신의 글쓰기 과정을 살펴봐요</small><h1>토니의 호소문</h1><p>토니가 시청에 낼 호소문을 쓰고 있어요. 화난 마음은 가득한데, 글이 자꾸 엉켜요. 리암이 글쓰기 과정을 따라 함께 고쳐 봐요.</p>
        <ul class="rules"><li><b>1 주장</b> — 무엇을 바라는지 분명하게</li><li><b>2 근거</b> — 관련 있고, 확인할 수 있고, 출처가 믿을 만한 것</li><li><b>3 출처 밝히기</b> — 누구의 자료인지, 숫자는 그대로</li><li><b>4 짜임</b> — 처음 · 가운데 · 끝</li><li><b>5 고쳐쓰기</b> — 화난 말을 근거 있는 요구로</li></ul>
        <div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await round({ stage: '1단계 · 주장 정하기', top: card('토니의 메모', '우리 동네 불 끄지 마! 넥서스 물러가라!', 'nx big'), q: CLAIM.q, opts: CLAIM.opts });
      await evidence();
      for (let k = 0; k < CITE.length; k++) await round({ stage: `3단계 · 출처 밝혀 쓰기 (${k + 1}/2)`, q: CITE[k].q, opts: CITE[k].opts });
      await arrange();
      await round({ stage: '5단계 · 고쳐쓰기', q: REV.q, opts: REV.opts });
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>호소문 완성</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        <div class="cdeck fin">${PARTS.map(c => card(c[0], c[1])).join('')}</div><p>틀린 횟수 <b>${mistakes}</b></p>
        <p class="gfound">"…이게 내가 하고 싶었던 말이야. 소리 지르는 대신." — 토니</p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playAppeal()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
