// 올리비아 5장 주요 퀘스트 「반론 카드 준비」 (국어 6-1-3 절차를 지키며 토론해요)
//  월요일 점심시간. 5교시 학급 토론 「휴머노이드에게도 권리가 있을까?」를 앞두고 찬성 편 도겸이 올리비아에게 자료 정리를 부탁한다.
//  ① 토론 절차 순서  ② 근거 카드 검사(타당한 근거인가)  ③ 반대 편 주장에 맞는 반론 카드  ④ 주장 다지기 · 토론하는 태도
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function playDebate() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">반론 카드 준비</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard cswrap">${html}</div>`; A.scrollTop = 0; return A; };
    const nextBtn = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };
    const miss = (t, tip) => { mistakes++; hud(); sfx('bad'); flash('bad', t); if (tip) $('#bReply').innerHTML = `<div class="brep meh"><p>${tip}</p></div>`; };
    const nope = b => { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); };
    const choose = (el, list, onAll) => {
      let left = list.length;
      el.querySelectorAll('.ppcard').forEach(card => card.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (card.classList.contains('done')) return; const q = list[+card.dataset.i];
        if (b.dataset.v === q.ans) { sfx('good'); card.classList.add('done'); b.classList.add('hit'); if (--left === 0) onAll(); }
        else { nope(b); miss(q.bad || '다시 살펴봐요', q.tip); }
      }));
      return () => el.querySelectorAll('.ppcard:not(.done)').forEach(card => [...card.querySelectorAll('.ppo')].find(b => b.dataset.v === list[+card.dataset.i].ans).click());
    };
    const cardsHtml = list => `<div class="ppcards">${list.map((q, i) => `<div class="ppcard" data-i="${i}">${q.fig || ''}<p>${q.ask}</p><div class="ppopts">${q.opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div></div>`).join('')}</div>`;
    const cardStage = (title, intro, list, okMsg, res, last) => {
      hud(title);
      const A = area(`<p class="gq">${intro}</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); if (last) flash('good', '반론 카드 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>${okMsg}</p></div>`; nextBtn(res, last ? '마치기' : '다음'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    };

    // ① 토론 절차
    const stage1 = () => new Promise(res => {
      const items = [
        { year: '1', label: '찬성 편 주장 펼치기', tip: '찬성 편이 먼저 주장과 근거를 말해요.' },
        { year: '2', label: '반대 편 주장 펼치기', tip: '그다음 반대 편이 주장과 근거를 말해요.' },
        { year: '3', label: '반론하기', tip: '상대 편 주장과 근거의 문제점을 짚어요.' },
        { year: '4', label: '주장 다지기', tip: '반론을 생각하며 자기 편 주장을 다시 강조해요.' },
        { year: '5', label: '판정하기', tip: '판정단이 주장과 근거가 타당했는지 판단해요.' },
      ];
      hud('1단계 · 토론의 순서');
      const cards = shuffle(items.map((it, i) => ({ ...it, i })));
      let next = 0;
      const A = area(`<p class="gq">도겸의 공책이 엉망이다. 5교시 토론을 <b>진행하는 순서대로</b> 놓아요.</p><div class="tlrow">${items.map((_, i) => `<div class="tlslot" data-s="${i}">${i + 1}</div>`).join('')}</div><div class="ppopts tlpick">${cards.map(c => `<button class="ppo tlc" data-i="${c.i}">${c.label}</button>`).join('')}</div><div id="bReply"></div>`);
      const put = b => {
        const i = +b.dataset.i; if (b.classList.contains('hit')) return;
        if (i === next) { sfx('good'); b.classList.add('hit'); const slot = A.querySelector(`.tlslot[data-s="${i}"]`); slot.innerHTML = `<b>${items[i].year}</b><span>${items[i].label}</span>`; slot.classList.add('on'); next++;
          if (next === items.length) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>주장 펼치기 → 반론하기 → 주장 다지기 → 판정. 순서를 지켜야 말싸움이 아니라 토론이 된다.</p></div>`; nextBtn(res); } }
        else { nope(b); miss('순서가 달라요', `지금 놓을 칸은 <b>${next + 1}번째</b>예요. ${items[next].tip}`); }
      };
      A.querySelectorAll('.tlc').forEach(b => b.onclick = () => put(b));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); while (next < items.length) put(A.querySelector(`.tlc[data-i="${next}"]`)); } };
    });
    // ② 근거 카드 검사
    const OK = '쓸 수 있는 근거', NO = '고쳐야 할 근거';
    const stage2 = () => new Promise(res => cardStage('2단계 · 근거 카드 검사', '찬성 편이 모은 근거 카드예요. 토론에서 <b>그대로 쓸 수 있는지</b> 골라요.', shuffle([
      { ask: '「지난달 미래체험관 사고 때, 교육용 휴머노이드가 떨어지는 선반을 막아 아이를 구했다」 — 체험관 안전 보고서, 목격자 여러 명', ans: OK, opts: [OK, NO], tip: '실제로 있었던 일이고, 확인할 수 있는 자료가 있어요.' },
      { ask: '「누가 그러는데, 로봇이 사람보다 착하대」', ans: NO, opts: [OK, NO], tip: '"누가 그러는데"는 출처를 알 수 없어요. 확인할 수 없는 근거예요.', bad: '출처가 없어요' },
      { ask: '「로봇은 귀엽게 생겼으니까 지우면 안 된다」', ans: NO, opts: [OK, NO], tip: '생김새나 느낌만으로는 주장을 뒷받침하기 어려워요.', bad: '느낌일 뿐이에요' },
      { ask: '「뉴하람 시 시민 설문(2026, 1,200명): 휴머노이드를 "이웃"으로 느낀다는 응답 42%」', ans: OK, opts: [OK, NO], tip: '조사한 곳, 때, 사람 수가 분명한 자료예요.' },
    ]), '근거는 주장과 관련 있고, 사실이며, 출처를 확인할 수 있어야 해요. 도겸이 카드 두 장을 구겨 버렸다.', res));
    // ③ 반론 카드
    const stage3 = () => new Promise(res => {
      const R = [
        { ask: '반대 편 예상 주장: <b>"감정처럼 보이는 게 진짜 감정인지 확인할 수 없어요."</b>', ans: '사람의 마음도 꺼내 볼 수 없지만, 우리는 행동을 보고 판단합니다.' },
        { ask: '반대 편 예상 주장: <b>"권리를 주면 사고가 났을 때 책임질 사람이 없어요."</b>', ans: '권리와 함께 지켜야 할 책임과 규칙을 법으로 정하면 됩니다.' },
        { ask: '반대 편 예상 주장: <b>"로봇은 회사의 물건이니 회사가 마음대로 해도 돼요."</b>', ans: '물건이라도 함부로 다루면 함께 지낸 사람들의 기억과 관계까지 지워집니다.' },
      ];
      const all = R.map(r => r.ans).concat(['반대 편은 로봇을 싫어해서 그런 말을 하는 거예요.']);
      const list = R.map(r => ({ ...r, opts: shuffle(all), tip: '상대 주장의 어느 부분이 약한지 짚는 카드가 반론이에요. 상대를 탓하는 말은 반론이 아니에요.', bad: '이 주장에 맞는 반론이 아니에요' }));
      cardStage('3단계 · 반론 카드', '하윤이 맡은 반대 편은 이렇게 말할 거야. 각 주장에 <b>알맞은 반론 카드</b>를 붙여요.', list, '반론은 상대의 사람됨이 아니라 <b>주장과 근거</b>를 향해야 해요. 남은 한 장, "싫어해서 그런 말을 한다"는 버렸다.', res);
    });
    // ④ 주장 다지기 · 태도
    const stage4 = () => new Promise(res => {
      const C = '확인할 수 없다고 없다고 할 수는 없습니다. 지워지지 않을 권리부터 지켜 주어야 합니다.';
      const list = [
        { ask: '토론의 마지막, <b>주장 다지기</b>에 쓸 문장으로 가장 알맞은 것은?', ans: C, opts: shuffle([C, '그런데 새로운 주장이 하나 더 있는데요, 로봇에게 월급도 줘야 합니다.', '반대 편 말은 다 틀렸으니 들을 필요가 없습니다.']), tip: '주장 다지기에서는 새 주장을 꺼내지 않고, 반론을 생각하며 우리 주장을 다시 강조해요.' },
        { ask: '토론하는 태도로 <b>알맞지 않은</b> 것은?', ans: '상대가 말하는 도중에 끼어들어 바로 반박한다', opts: shuffle(['상대가 말하는 도중에 끼어들어 바로 반박한다', '사회자의 진행에 따라 정해진 시간 안에 말한다', '상대 의견을 끝까지 듣고 메모한다', '근거를 들어 예의 바르게 말한다']), tip: '토론에도 차례와 예절이 있어요.' },
      ];
      cardStage('4단계 · 주장 다지기', '마지막 카드. 도겸이 올리비아를 본다. "마지막 말은… 네가 골라 줘."', list, '도겸: "이거 내가 말해도 돼? …아니다. 네가 하고 싶으면 네가 해."', res, true);
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-1-3 절차를 지키며 토론해요</small><h1>반론 카드 준비</h1><p>5교시 학급 토론 「휴머노이드에게도 권리가 있을까?」. 찬성 편 도겸이 자료를 잔뜩 들고 왔다. 리암은 아까부터 창밖만 본다.</p>
        <ul class="rules"><li>토론 순서를 정리하고, 근거 카드를 검사해요</li><li>반대 편 주장에 맞는 반론 카드를 붙이고, 마지막 말을 골라요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>반론 카드 준비</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playDebate()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
