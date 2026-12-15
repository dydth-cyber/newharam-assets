// 올리비아 8장 주요 퀘스트 「발언문 만들기」 (국어 6-2 독서 · 6-2-5 언어와 소통)
//  ① 두 글의 관점 비교 ② 주장의 근거가 될 사진 고르기 ③ 여러 입장을 살린 방안 ④ 처음·가운데·끝 + 마지막 문장(정답 없음 — 공청회 발언에 그대로 쓰임)
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function playSpeech() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">발언문 만들기</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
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
      const solve = choose(A, list, () => { done++; hud(); if (last) flash('good', '발언문 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>${okMsg}</p></div>`; nextBtn(res, last ? '마치기' : '다음'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    };


    const q = (ask, ans, others, tip, bad) => ({ ask, ans, opts: shuffle([ans, ...others]), tip, bad: bad || '다시 살펴봐요' });
    const A = '(가) 넥서스 보도 자료의 관점', B = '(나) 주민 신문의 관점';
    let ending = '';
    const stage1 = () => new Promise(res => cardStage('1단계 · 두 글의 관점', '자료집에 실린 두 글 — (가) 넥서스 보도 자료 「안전한 도시를 위한 리셋」, (나) 옛 주거구역 주민 신문 「불을 끄기 전에 들어 주세요」. 문장이 <b>어느 글의 관점</b>인지 골라요.', shuffle([
      q('「감정 패턴은 예측할 수 없는 오류이므로 미리 초기화해야 한다.」', A, [B], '로봇의 감정을 「오류」로 보는 쪽이에요.'),
      q('「전력은 도시 전체의 효율을 위해 타워에 먼저 나누는 것이 합리적이다.」', A, [B], '효율을 가장 앞세우는 쪽이에요.'),
      q('「정전 열두 번 동안 우리를 지켜 준 것은 이웃과 로봇이었다.」', B, [A], '주민이 겪은 일을 근거로 들어요.'),
      q('「결정하기 전에, 그 결정으로 삶이 바뀌는 사람들의 말을 먼저 들어야 한다.」', B, [A], '결정 과정에 참여하자는 쪽이에요.'),
    ]).map(c => ({ ...c, opts: [A, B] })), '같은 문제도 누가, 무엇을 중요하게 여기느냐에 따라 관점이 달라요. 두 관점을 견주어야 내 생각이 단단해져요.', res));
    const OK = '근거로 쓸 수 있다', NO = '주장과 관계없다';
    const stage2 = () => new Promise(res => cardStage('2단계 · 근거가 될 사진', '올리비아의 주장: <b>「로봇도 이웃이다. 함부로 지워서는 안 된다.」</b> 지난 몇 주 동안 찍은 사진 가운데 근거로 쓸 것을 골라요.', shuffle([
      q('대피소에서 담요를 나르는 리암 (월요일 밤, 돔 체육관)', OK, [NO], '로봇이 이웃을 도운 장면이에요.'),
      q('불이 꺼진 저장소의 점검서 「교체 보류 (비용)」', OK, [NO], '「오작동」이 아니라는 사실을 보여 줘요.'),
      q('수직농장 토마토가 예쁘게 익은 사진', NO, [OK], '보기 좋지만 주장과 직접 이어지지 않아요.'),
      q('광장에서 「로봇이 일자리를 뺏는다」 피켓을 든 사람', NO, [OK], '반대 의견을 보여 주는 사진이에요. 반론을 다룰 때는 쓸 수 있지만, 내 주장의 근거는 아니에요.'),
    ]).map(c => ({ ...c, opts: [OK, NO] })), '근거는 주장과 관련이 있고, 사실이며, 확인할 수 있어야 해요. 사진에는 날짜와 장소를 함께 밝혀요.', res));
    const stage3 = () => new Promise(res => cardStage('3단계 · 모두를 위한 방안', '반대하기만 하면 회의가 끝나지 않는다. <b>여러 입장을 살린 방안</b>을 골라요.', [
      q('리셋 문제에 대한 방안으로 가장 알맞은 것은?', '리셋을 멈추고, 사람·로봇·전문가가 함께 「휴머노이드 권리와 책임」 규칙을 만든다', ['모든 로봇을 지금 당장 리셋한다', '로봇에게는 어떤 규칙도 적용하지 않는다'], '한쪽만 이기는 방안이 아니라, 함께 책임을 나누는 방안이에요.'),
      q('옛 주거구역 전력 문제에 대한 방안으로 가장 알맞은 것은?', '옥상 태양광을 설치하고 주민과 로봇이 함께 관리하며, 넥서스가 설비 비용을 나눈다', ['주민을 모두 이주시킨다', '타워의 불을 모두 끈다'], '주민·회사·로봇 모두에게 맡을 몫이 있어요.'),
    ], '좋은 방안은 실천할 수 있고, 관련된 사람들이 모두 받아들일 수 있어야 해요.', res));
    const E1 = '어린이도 이 도시의 시민입니다. 우리 목소리도 들어 주세요.', E2 = '저는 오늘 들은 말을 모두 기록하겠습니다. 잊지 않도록.', E3 = '로봇과 사람이 서로를 지켜 준 장면을, 이제 함께 지켜 주세요.';
    const stage4 = () => new Promise(res => {
      cardStage('4단계 · 발언의 짜임', '발언은 <b>처음 — 가운데 — 끝</b>. 알맞은 문장을 골라 이어요.', [
        q('<b>처음</b>에 들어갈 문장은?', '안녕하세요. 저는 하람 타워 화재 때 살아남은 아이, 올리비아입니다.', ['그래서 결론적으로 리셋은 나쁩니다.', '(아무 말 없이 사진부터 넘긴다)'], '처음에는 인사하고, 내가 누구인지와 말할 문제를 밝혀요.'),
        q('<b>가운데</b>에 들어갈 문장은?', '이 사진은 월요일 밤 대피소입니다. 리암은 명령이 아니라 스스로 담요를 날랐습니다.', ['리암은 그냥 착해요. 다들 알잖아요.', '넥서스 대표는 나쁜 사람입니다.'], '가운데에는 확인할 수 있는 근거를 들어요.'),
      ], '이제 마지막 문장만 남았다. 정답은 없다. 올리비아가 하고 싶은 말을 고른다.', () => {
        hud('4단계 · 마지막 문장 (정답 없음)');
        $('#bReply').innerHTML = `<div class="brep ok"><p>마지막 문장은 올리비아가 고른다. <b>정답은 없어요.</b></p><div class="ppopts">${[E1, E2, E3].map((t, i) => `<button class="ppo" data-e="${i}">${t}</button>`).join('')}</div></div>`;
        $('#bReply').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { ending = [E1, E2, E3][+b.dataset.e]; sfx('good'); $('#bReply').querySelectorAll('[data-e]').forEach(x => x.classList.toggle('hit', x === b)); if (!$('#bNext')) nextBtn(res, '마치기'); });
        window.__MGB = { solve: () => { const n = $('#bNext'); if (n) return n.click(); $('#bReply').querySelector('[data-e="0"]').click(); } };
      });
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-2 독서 · 6-2-5 언어와 소통</small><h1>발언문 만들기</h1><p>10시 공청회의 「어린이 시민 발언」. 진행자가 올리비아의 이름을 명단에 넣었다. 자료집 두 글을 비교하고, 그동안 찍은 사진으로 근거를 세우고, 모두를 위한 방안을 담아 발언문을 만든다.</p>
        <ul class="rules"><li>두 글의 관점을 비교하고, 주장과 이어지는 사진만 근거로 골라요</li><li>여러 입장을 살린 방안을 고르고, 처음·가운데·끝을 이어요 (마지막 문장은 정답 없음)</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      done = TOTAL; hud();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>발언문 만들기</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p>마지막 문장: 「${ending || E1}」</p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playSpeech()); return; }
      resolve({ stars, mistakes, ending: ending || E1 });
    })();
  });
}
