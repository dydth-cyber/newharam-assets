import { setGate, applyGate } from './arcade.js';
// 리암 3장 주요 퀘스트 「카드 뉴스 만들기」 — 국어 6-1 매체 (매체 자료의 특성과 의도)
//  · honest (서 박사 연구소): 체험학습 카드 뉴스를 정직하게 — 목적·독자 정하기 → 카드 고르고 순서 놓기 → 문구 다듬기 → 사진 고르기
//  · nexus  (넥서스 본사 정비실): 홍보팀 초안 "사고는 없었다"를 검토하며 매체 자료의 의도 알아채기
// 고르면 반응을 따로 보여 주고 [다음], 틀리면 다시 고르기 (휴대폰 가로 화면에서 스크롤 없이). 별 1개면 다시 하기.
import { h, esc, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const H = {
  who: '서지안 박사', title: '정직한 카드 뉴스', sub: '체험학습 결과를 학교 누리집에 올릴 카드 뉴스로 만들어요. 사고를 숨기지도, 부풀리지도 않게.',
  purpose: { q: '이 카드 뉴스는 누가, 왜 볼까?', good: '학교 친구와 보호자가 체험학습에서 배운 것과 사고 뒤 안전 수칙을 정확히 알도록', bad: [['조회 수가 많이 나오도록 가장 놀라운 장면을 알리려고', '"놀라운 장면"만 고르면 사실보다 자극이 앞서. 보는 사람에게 무엇이 필요할까?'], ['체험관을 홍보해서 사람을 더 오게 하려고', '그건 홍보물의 목적이야. 우리 카드 뉴스는 학교 친구와 보호자에게 알리는 글이지.']], ok: '"그래. 목적과 읽는 사람을 먼저 정하면, 넣을 것과 뺄 것이 저절로 보여."' },
  cards: [['표지', '수직농장 체험학습, 무엇을 배웠나'], ['배운 것', '뿌리 → 줄기 → 잎, 물이 가는 길'], ['일어난 일', '화분 틀이 떨어졌지만 크게 다친 학생은 없었어요'], ['안전 수칙', '매달린 구조물 아래에 오래 머물지 않기'], ['마무리', '자료: 체험관 안내 · 만든 이: 2학년 3반']],
  traps: [['특종', '충격! 전학생 팔에서 불꽃이', '한 사람의 사생활을 드러내고 자극만 키워. 이 사실이 친구와 보호자에게 꼭 필요할까?'], ['의견', '체험관 때문에 다칠 뻔? 다시는 가지 말자', '확인하지 않은 생각을 사실처럼 단정했어. 카드 뉴스에는 확인한 사실을 담아.']],
  order: '표지 → 배운 것 → 일어난 일 → 안전 수칙 → 마무리(출처) 순서로 놓아야 흐름이 자연스러워.',
  words: [
    { slot: '표지 제목', opts: [['체험학습 중 화분 틀 떨어져… 크게 다친 학생 없어', 1, '사실을 짧고 정확하게 담았어. 제목만 보고도 무슨 일인지 알 수 있지.'], ['충격! 수직농장 붕괴 대참사', 0, '"붕괴", "대참사"는 일어난 일보다 훨씬 부풀린 말이야.'], ['수직농장은 위험한 곳이다', 0, '한 번의 사고로 전체를 단정하는 의견이야.']] },
    { slot: '일어난 일', opts: [['오후 2시쯤 줄 두 개가 끊어져 화분 틀이 1 m쯤 내려왔다', 1, '언제, 무엇이, 얼마나 — 확인한 사실만 썼어.'], ['건물 전체가 무너질 뻔한 대형 사고였다', 0, '사실보다 부풀렸어. 실제로는 화분 틀 하나였지.'], ['누군가 일부러 줄을 끊은 것 같다', 0, '확인하지 않은 추측이야. 추측은 사실처럼 쓰면 안 돼.']] },
    { slot: '친구를 구한 학생', opts: [['한 학생이 친구를 밀어내 두 사람 모두 크게 다치지 않았다', 1, '일어난 일을 전하면서도 누구인지 드러내지 않았어. 사생활을 지킨 거야.'], ['전학생 리암의 정체가 드러났다!', 0, '이름과 비밀을 드러내는 건 사생활 침해야. 독자에게 꼭 필요한 정보도 아니고.'], ['영웅 등장! 체험학습을 지킨 소년', 0, '"영웅"은 감정을 부풀리는 표현이야. 사실을 담담하게 전해 봐.']] },
    { slot: '안전 수칙', opts: [['매달린 구조물 아래에는 오래 머물지 않아요 (체험관 안전 안내)', 1, '실천할 수 있는 수칙에 출처까지 밝혔어.'], ['무조건 체험관에 가지 마세요', 0, '"무조건"은 지나친 단정이야. 안전하게 이용하는 방법을 알려 줘야지.'], ['안전은 각자 알아서!', 0, '읽는 사람이 무엇을 해야 할지 알 수 없어.']] },
    { slot: '마무리 출처', opts: [['자료: 체험관 안내판, 인솔 선생님 설명', 1, '누가 확인한 내용인지 밝혀서 믿을 수 있게 했어.'], ['자료: 인터넷에 떠도는 이야기', 0, '출처가 불확실하면 독자가 믿을 수 없어.'], ['출처는 비밀', 0, '출처를 밝히지 않으면 사실인지 확인할 수 없어.']] },
  ],
  photo: { q: '「일어난 일」 카드에 넣을 사진은?', opts: [['떨어진 화분 틀과 끊어진 줄 (사람 얼굴 없음)', 1, '사고가 무엇이었는지 정확히 보여 주면서 누구의 사생활도 드러내지 않아.'], ['팔에서 불꽃이 튀는 리암', -1, '…리암, 그건 네 비밀이고, 사생활이야. 자극적인 사진은 사실보다 크게 기억돼.'], ['웃고 있는 친구들 단체 사진', 0, '사고 내용과 관계없는 사진은 독자가 "아무 일 없었구나" 하고 오해하게 해.']] },
  end: '"됐다. 숨긴 것도, 부풀린 것도 없는 카드 뉴스야. 이게 정직한 거야, 리암."',
};

const N = {
  who: '넥서스 홍보팀 직원', title: '홍보팀의 카드 뉴스', sub: '넥서스 홍보팀이 만든 체험학습 카드 뉴스 초안을 리암이 학교 누리집에 올려야 해요. 무엇을 노린 자료인지 알아채 보세요.',
  purpose: { q: '홍보팀이 이 카드 뉴스로 노리는 것은?', good: '사고를 감추고 체험관과 넥서스가 안전하다고 믿게 하려는 것', bad: [['학생들이 안전 수칙을 정확히 알게 하려는 것', '초안 어디에도 안전 수칙이 없어. 무엇이 빠져 있는지 봐.'], ['체험학습에서 배운 내용을 기록하려는 것', '배운 내용보다 "아무 일 없었다"는 말이 훨씬 커. 누구에게 이로운 자료일까?']], ok: '(리암의 분석: 만든 사람 = 넥서스. 목적 = 회사의 이미지 지키기. 매체 자료는 늘 만든 사람의 의도를 담는다.)' },
  missing: { q: '초안에서 빠진 가장 중요한 사실은?', opts: [['화분 틀이 실제로 떨어졌다는 사실', 1, '일어난 일을 빼면, 남은 말이 모두 사실이어도 전체는 거짓이 돼.'], ['체험관이 문을 여는 시간', 0, '그건 덜 중요해. 독자가 꼭 알아야 할 사실은 무엇일까?'], ['그날 점심 메뉴', 0, '사고와 관계없는 정보야.']] },
  words: [
    { card: '오늘 체험학습은 아무 일 없이 즐겁게 끝났습니다.', q: '이 문장의 문제는?', opts: [['일어난 사고를 빼서 숨겼다', 1, '빠뜨리기 — 거짓말을 쓰지 않고도 사실을 숨기는 방법이야.'], ['의견과 사실을 잘 구분했다', 0, '"아무 일 없이"는 사실이 아니야.'], ['출처를 정확히 밝혔다', 0, '출처는 어디에도 없어.']] },
    { card: '넥서스 체험관은 100% 안전합니다.', q: '이 문장의 문제는?', opts: [['근거 없이 단정했다', 1, '"100%"처럼 단정하는 말에는 근거가 있어야 해. 오늘 사고가 반대 증거야.'], ['어려운 낱말을 썼다', 0, '낱말이 문제가 아니라 근거가 문제야.'], ['문장이 너무 짧다', 0, '길이는 상관없어. 무엇을 근거로 했는지 봐.']] },
    { card: '[사진] 웃고 있는 학생들 단체 사진 한 장', q: '이 사진을 고른 의도는?', opts: [['일부 장면만 골라 전체 인상을 바꾸려고', 1, '사진은 사실이지만, 어떤 장면을 고르느냐에 따라 독자의 인상이 달라져.'], ['학생들의 얼굴을 기록하려고', 0, '기록보다 "즐거웠다"는 인상을 주려는 쪽에 가까워.'], ['사고 장면을 자세히 보여 주려고', 0, '사고 장면은 하나도 없어.']] },
    { card: '일부 학생이 퍼뜨린 "로봇 소문"은 사실이 아닙니다.', q: '이 문장의 문제는?', opts: [['직접 본 일을 확인 안 된 소문으로 몰아갔다', 1, '본 사람들의 증언을 "소문"으로 낮춰 부르면 독자는 그 말을 믿지 않게 돼.'], ['학생들의 의견을 골고루 전했다', 0, '한쪽 말만 전하고 있어.'], ['소문을 바로잡아 주었다', 0, '바로잡으려면 근거를 보여 줘야 해. 근거가 없지.']] },
    { card: '자료 출처: 넥서스 홍보팀', q: '이 출처의 문제는?', opts: [['이해관계가 있는 쪽의 자료만 출처로 썼다', 1, '사고와 관련된 회사의 말만 있으면 공정하지 않아. 선생님·목격자 같은 다른 자료와 견줘야 해.'], ['출처를 너무 자세히 밝혔다', 0, '자세한 게 문제가 아니야. 누구의 자료인지가 문제지.'], ['출처는 원래 쓰지 않아도 된다', 0, '출처는 꼭 밝혀야 해.']] },
  ],
  photo: { q: '이 카드 뉴스를 본 친구에게 리암이 해 줄 말로 알맞은 것은?', opts: [['만든 사람과 목적을 확인하고, 선생님 설명 같은 다른 자료와 견주어 봐', 1, '매체 자료는 만든 사람, 목적, 다른 자료와의 비교로 판단해.'], ['회사가 만든 거니까 무조건 믿어도 돼', -1, '…리암은 그 말을 하려다 멈췄다. 그건 거짓말이니까.'], ['카드 뉴스는 원래 다 거짓말이야', 0, '모든 자료를 의심하는 것도 판단이 아니야. 근거를 따져 봐야지.']] },
  end: '(리암은 초안을 끝까지 읽었다. 문장 하나하나가 사실처럼 보였지만, 합쳐 놓으면 거짓이었다.)',
};

export function playCardNews(mode = 'honest') {
  const T = mode === 'nexus' ? N : H;
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg ${mode === 'nexus' ? 'cbgN' : 'cbgH'}"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">완성도</span><span class="btrust"><i id="bMood"></i></span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, mood = 40, done = 0;
    const words = shuffle(T.words).slice(0, 3); const TOTAL = mode === 'nexus' ? 6 : 6;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; const m = $('#bMood'); m.style.width = mood + '%'; m.className = mood < 35 ? 'low' : mood > 70 ? 'high' : ''; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const card = (tag, text, cls = '') => `<div class="ccard ${cls}"><small>${esc(tag)}</small><b>${esc(text)}</b></div>`;

    // 고르기 한 판: 반응 따로 보여 주고 [다음] / [다시 골라 보기]
    const round = ({ stage, top, q, opts }) => new Promise(res => {
      hud(stage);
      const order = shuffle(opts.map(([t, v, re]) => ({ t, v, re })));
      const A = area(`<div class="gcard bcard">${top || ''}<p class="gq2">${q}</p><div class="opts">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
      let lock = false;
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const o = order[+b.dataset.i];
        if (o.v > 0) { sfx('good'); flash('good', '좋아요'); mood = clamp(mood + 10, 0, 100); } else { mistakes++; mood = clamp(mood - 8, 0, 100); sfx('bad'); flash('bad', o.v < 0 ? '잠깐!' : '다시 생각해요'); }
        hud(); A.querySelector('.opts').style.display = 'none'; A.querySelector('.gq2').style.display = 'none';
        $('#bReply').innerHTML = `<div class="brep ${o.v > 0 ? 'ok' : o.v < 0 ? 'slip' : 'meh'}"><div class="bmsg me"><b>리암</b><span>${esc(o.t)}</span></div><p>${esc(o.re)}</p></div><div class="gbtns"><button class="btn" id="bNext">${o.v > 0 ? '다음' : '다시 골라 보기'}</button></div>`;
        $('#bNext').onclick = () => { sfx('tick'); if (o.v > 0) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; A.querySelector('.gq2').style.display = ''; b.disabled = true; b.classList.add('used'); lock = false; } };
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v > 0)}"]`).click(); } };
    });

    // 카드 고르고 순서 놓기 (정직한 카드 뉴스): 누른 순서대로 1~5번 자리에 들어감, 자리를 누르면 빠짐
    const arrange = () => new Promise(res => {
      hud('2단계 · 카드 고르고 순서 놓기');
      const pool = shuffle([...T.cards.map((c, i) => ({ tag: c[0], t: c[1], k: i })), ...T.traps.map(c => ({ tag: c[0], t: c[1], k: -1, why: c[2] }))]);
      const slots = [];
      const A = area(`<div class="gcard bcard"><p class="gq">카드 <b>5장</b>을 골라 <b>보여 줄 순서대로</b> 누르세요. 놓은 카드를 다시 누르면 빠져요.</p>
        <div class="cslots" id="cSlots"></div><div class="cpool" id="cPool"></div><div class="gbtns"><button class="btn" id="cOk" disabled>이 순서로 만들기</button></div><p class="ghint" id="cHint">한 장에 한 가지 내용. 읽는 사람이 꼭 알아야 할 사실만 골라요.</p></div>`);
      const draw = () => {
        $('#cSlots').innerHTML = [0, 1, 2, 3, 4].map(i => { const c = slots[i]; return c ? `<button class="cslot on" data-s="${i}"><i>${i + 1}</i>${card(c.tag, c.t)}</button>` : `<div class="cslot"><i>${i + 1}</i></div>`; }).join('');
        $('#cPool').innerHTML = pool.map((c, i) => slots.includes(c) ? '' : `<button class="cpick" data-p="${i}">${card(c.tag, c.t)}</button>`).join('');
        $('#cOk').disabled = slots.length !== 5;
        A.querySelectorAll('.cpick').forEach(b => b.onclick = () => { if (slots.length >= 5) return; slots.push(pool[+b.dataset.p]); sfx('tick'); draw(); });
        A.querySelectorAll('.cslot.on').forEach(b => b.onclick = () => { slots.splice(+b.dataset.s, 1); sfx('tick'); draw(); });
      };
      draw();
      $('#cOk').onclick = () => {
        const trap = slots.find(c => c.k < 0);
        if (!trap && slots.every((c, i) => c.k === i)) { sfx('good'); flash('good', '흐름이 자연스러워요'); mood = clamp(mood + 12, 0, 100); done++; hud(); setTimeout(res, 900); return; }
        mistakes++; mood = clamp(mood - 8, 0, 100); hud(); sfx('bad'); flash('bad', '다시 보세요');
        $('#cHint').innerHTML = trap ? `<b>「${esc(trap.t)}」</b> — ${esc(trap.why)}` : esc(T.order);
      };
      window.__MGB = { solve: () => { slots.length = 0; T.cards.forEach((_, i) => slots.push(pool.find(c => c.k === i))); draw(); $('#cOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-1 매체</small><h1>${esc(T.title)}</h1><p>${esc(T.sub)}</p>
        <ul class="rules">${mode === 'nexus'
          ? '<li><b>1 의도</b> — 이 자료를 만든 사람과 목적 알아채기</li><li><b>2 빠진 사실</b> — 초안에서 숨긴 것 찾기</li><li><b>3 문구 읽기</b> — 문장·사진·출처에 담긴 의도 짚기</li><li><b>4 판단</b> — 친구에게 어떻게 읽으라고 말할까</li>'
          : '<li><b>1 목적·독자</b> — 누가, 왜 볼지 정하기</li><li><b>2 카드 순서</b> — 필요한 카드만 골라 흐름대로</li><li><b>3 문구 다듬기</b> — 사실을, 부풀리지 않고</li><li><b>4 사진</b> — 사실을 보여 주되 사생활은 지키기</li>'}</ul>
        <div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await round({ stage: '1단계 · ' + (mode === 'nexus' ? '자료의 의도' : '목적과 읽는 사람'), q: T.purpose.q, top: mode === 'nexus' ? `<div class="cdeck">${card('표지', '체험학습, 즐거운 하루', 'nx')}${card('본문', '아무 일 없이 즐겁게 끝났습니다', 'nx')}${card('출처', '넥서스 홍보팀', 'nx')}</div>` : '',
        opts: [[T.purpose.good, 1, T.purpose.ok], ...T.purpose.bad.map(([t, r]) => [t, 0, r])] });
      if (mode === 'nexus') await round({ stage: '2단계 · 빠진 사실', q: T.missing.q, opts: T.missing.opts }); else await arrange();
      for (let k = 0; k < words.length; k++) {
        const w = words[k];
        if (mode === 'nexus') await round({ stage: `3단계 · 문구 읽기 (${k + 1}/3)`, top: card('홍보팀 초안', w.card, 'nx big'), q: w.q, opts: w.opts });
        else await round({ stage: `3단계 · 문구 다듬기 (${k + 1}/3)`, top: `<p class="cslotname">「${esc(w.slot)}」 카드에 쓸 문구</p>`, q: '가장 알맞은 문구는?', opts: w.opts });
      }
      await round({ stage: '4단계 · ' + (mode === 'nexus' ? '판단' : '사진 고르기'), q: T.photo.q, opts: T.photo.opts });
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const preview = mode === 'nexus' ? '' : `<div class="cdeck fin">${T.cards.map(c => card(c[0], c[1])).join('')}</div>`;
      const again = await panel(`<small>카드 뉴스 ${mode === 'nexus' ? '검토' : '완성'}</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        ${preview}<p>틀린 횟수 <b>${mistakes}</b></p><p class="gfound">${esc(T.end)}</p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playCardNews(mode)); return; }
      resolve({ stars, mistakes });
    })();
  });
}
