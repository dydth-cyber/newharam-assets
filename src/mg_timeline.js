// 올리비아 4장 주요 퀘스트 「동네 기억 연표」 (사회 6-1-1 민주주의의 발전 · 6-1-2 경제 성장)
//  ① 민주주의 사건 시간 순서  ② 이웃의 증언과 사건 짝짓기  ③ 동네 공장 사진으로 산업 변화 순서  ④ 연표 마지막 칸 — 시민이 참여하는 방법
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };


export function playTimeline() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">동네 기억 연표</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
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

    // 순서대로 누르기
    const orderStage = (title, intro, items, okMsg, res) => {
      hud(title);
      const cards = shuffle(items.map((it, i) => ({ ...it, i })));
      let next = 0;
      const A = area(`<p class="gq">${intro}</p><div class="tlrow" id="tlRow">${items.map((_, i) => `<div class="tlslot" data-s="${i}">${i + 1}</div>`).join('')}</div><div class="ppopts tlpick">${cards.map(c => `<button class="ppo tlc" data-i="${c.i}">${c.label}</button>`).join('')}</div><div id="bReply"></div>`);
      const put = (b) => {
        const i = +b.dataset.i; if (b.classList.contains('hit')) return;
        if (i === next) { sfx('good'); b.classList.add('hit'); const slot = A.querySelector(`.tlslot[data-s="${i}"]`); slot.innerHTML = `<b>${items[i].year}</b><span>${items[i].label}</span>`; slot.classList.add('on'); next++;
          if (next === items.length) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>${okMsg}</p></div>`; nextBtn(res); } }
        else { nope(b); miss('순서가 달라요', `지금 놓을 칸은 <b>${next + 1}번째</b>예요. ${items[next].tip || ''}`); }
      };
      A.querySelectorAll('.tlc').forEach(b => b.onclick = () => put(b));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); while (next < items.length) put(A.querySelector(`.tlc[data-i="${next}"]`)); } };
    };
    // ① 민주주의 사건 순서
    const stage1 = () => new Promise(res => orderStage('1단계 · 민주주의의 발자국', '동네 역사관 해설 로봇이 사건 카드를 섞어 버렸다. <b>일어난 순서대로</b> 연표에 놓아요.', [
      { year: '1960', label: '4·19 혁명', tip: '3·15 부정 선거에 맞선 일이 가장 먼저예요.' },
      { year: '1980', label: '5·18 민주화 운동', tip: '광주에서 계엄군에 맞선 일이에요.' },
      { year: '1987', label: '6월 민주 항쟁', tip: '대통령 직선제를 이끈 일이에요.' },
      { year: '1995', label: '지방 자치제 전면 시행', tip: '주민이 지역의 대표를 직접 뽑기 시작했어요.' },
    ], '시민들이 부정 선거와 독재에 맞서며, 대통령과 지역 대표를 직접 뽑는 민주주의를 조금씩 넓혀 왔어요.', res));
    // ② 증언과 사건
    const stage2 = () => new Promise(res => {
      hud('2단계 · 이웃의 증언');
      const EV = ['4·19 혁명', '5·18 민주화 운동', '6월 민주 항쟁'];
      const list = shuffle([
        { ask: '헌책방 할아버지: "<b>부정 선거</b>를 그냥 둘 수 없어서 학생들이랑 시민들이 거리로 나왔지. 결국 대통령이 물러났어."', ans: EV[0], opts: EV, tip: '부정 선거에 맞서 대통령이 물러난 일이에요.' },
        { ask: '빵집 아주머니: "광주에서 <b>계엄군</b>에 맞선 시민들 소식이 한참 뒤에야 알려졌어. 그때는 신문도 제대로 쓰지 못했지."', ans: EV[1], opts: EV, tip: '광주, 계엄군이 단서예요.' },
        { ask: '역사관 해설 로봇: "회사원들까지 넥타이를 매고 나왔습니다. 요구는 하나, <b>대통령을 국민이 직접 뽑는 것</b>이었습니다."', ans: EV[2], opts: EV, tip: '대통령 직선제를 요구한 일이에요.' },
      ]);
      const A = area(`<p class="gq">오늘 모은 동네 어른들의 증언이에요. 어떤 사건의 기억일까요?</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>기억은 사람마다 조금씩 달라도, 같은 사건을 가리켜요. 연표 칸마다 증언 사진을 붙였다.</p></div>`; nextBtn(res); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });
    // ③ 산업 변화
    const stage3 = () => new Promise(res => orderStage('3단계 · 옛 공장 사진첩', '사진첩에서 떨어진 공장 사진 넉 장. <b>산업이 바뀐 순서대로</b> 놓아요.', [
      { year: '1960년대', label: '가발·옷·신발 공장 (경공업)', tip: '손이 많이 가는 가벼운 물건을 만드는 공장이 먼저였어요.' },
      { year: '1970년대', label: '제철소·조선소·석유 화학 (중화학 공업)', tip: '무겁고 큰 것을 만드는 공업이 다음이에요.' },
      { year: '1980년대', label: '자동차·가전제품 수출', tip: '자동차와 전자 제품을 많이 수출하기 시작했어요.' },
      { year: '1990년대 이후', label: '반도체·휴대폰·로봇 (첨단 산업)', tip: '가장 최근이에요.' },
    ], '경공업 → 중화학 공업 → 자동차·전자 → 첨단 산업. 사진 마지막 장에 넥서스 공장이 있었다. 9년 전, 같은 동네의 하람 타워 아래에도 넥서스 배터리 저장소가 있었다.', res));
    // ④ 마지막 칸
    const stage4 = () => new Promise(res => {
      hud('4단계 · 연표의 마지막 칸');
      const list = [
        { ask: '연표 마지막 칸은 「9년 전, 하람 타워 화재 — 기록 봉인」. 이 일을 밝히려는 시민이 할 수 있는 방법으로 <b>알맞지 않은</b> 것은?', ans: '확인하지 않은 소문을 퍼뜨려 회사를 겁준다', opts: shuffle(['확인하지 않은 소문을 퍼뜨려 회사를 겁준다', '정보 공개를 청구하고 공청회에 참여한다', '서명 운동을 하고 언론에 사실을 알린다', '대표를 뽑는 선거에서 이 문제를 공약으로 묻는다']), tip: '민주 사회에서는 법과 사실에 기대어 참여해요.' },
        { ask: '역사관 로봇: "사건마다 시민들이 바랐던 것을 한 말로 하면?"', ans: '국민이 나라의 주인이 되는 것', opts: shuffle(['국민이 나라의 주인이 되는 것', '공장을 더 많이 짓는 것', '한 사람이 오래 다스리는 것']), tip: '민주주의의 뜻을 떠올려 봐요.' },
      ];
      const A = area(`<p class="gq">연표가 거의 다 찼다. 마지막 칸은 아직 비어 있다.</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); flash('good', '동네 기억 연표 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>올리비아의 연표 마지막 줄: 「기록은 봉인할 수 있어도, 기억은 봉인할 수 없다.」</p></div>`; nextBtn(res, '마치기'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 사회 6-1-1 민주주의의 발전 · 경제 성장과 산업 변화</small><h1>동네 기억 연표</h1><p>지도 과제 2부는 「동네 기억 지도」. 동네 어른들의 기억을 연표로 이어 붙이면, 아무도 말하지 않는 9년 전 일도 자리를 찾을 것 같았다.</p>
        <ul class="rules"><li>사건 카드와 공장 사진을 일어난 순서대로 놓아요</li><li>이웃의 증언이 어떤 사건인지 찾고, 마지막 칸을 채워요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>동네 기억 연표</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playTimeline()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
