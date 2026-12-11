// 토니 8장 주요 퀘스트 「모두의 제안서」 (국어 6-2 독서 — 관점 파악·여러 입장을 살린 해결 방안 / 사회 지속가능한 미래)
//  ① 다섯 사람의 말에서 중요하게 여기는 가치 찾기  ② 모두가 바라는 공통점 찾기
//  ③ 아무도 다치지 않으면서 모두의 바람을 채우는 방안 3개 고르기  ④ 제안하는 글을 순서대로 짜기
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PEOPLE = [
  { id: 'kang', name: '강 씨 (휴먼 퍼스트)', say: '로봇이 우리 일자리를 다 가져갔어. 사람 손으로 할 일은 사람이 해야지.', value: '일자리', wrong: ['에너지 절약', '이웃'] },
  { id: 'ma', name: '마 반장 (유족회)', say: '다시는 그런 불이 나지 않게, 점검 기록을 모두가 볼 수 있어야 해요.', value: '안전과 투명함', wrong: ['일자리', '편리함'] },
  { id: 'bakery', name: '빵집 아주머니', say: '사십 년 산 동네예요. 타워로 옮기라니, 이웃이 다 흩어져요.', value: '삶터와 이웃', wrong: ['돈', '안전과 투명함'] },
  { id: 'audrey', name: '오드리', say: '저희는 지워지지 않고, 맡은 일을 계속하고 싶습니다.', value: '지워지지 않을 권리', wrong: ['편리함', '돈'] },
  { id: 'park', name: '박 주임 (넥서스 협력 업체)', say: '전기는 한정돼 있어요. 아끼지 않으면 도시 전체가 꺼질 수도 있어요.', value: '에너지 절약', wrong: ['삶터와 이웃', '일자리'] },
];
const PLANS = [
  { t: '옥상 태양광 마을', d: '옛 주거구역 지붕에 태양광을 달아 주민이 함께 전기를 만들고 나눈다', ok: ['bakery', 'park'] },
  { t: '재사용 수리공방 「두 번째 삶」', d: '사람과 로봇이 함께 고장 난 물건을 고치고, 그 기술을 이웃에게 가르친다', ok: ['kang', 'audrey'] },
  { t: '시민 안전 감시단', d: '배터리 점검 기록을 누구나 볼 수 있게 공개하고, 주민이 함께 점검한다', ok: ['ma'] },
  { t: '감정 있는 로봇 모두 폐기', d: '사고가 무서우니 로봇을 모두 없앤다', hurt: 'audrey', why: '오드리가 고개를 숙인다. "지워지는 것이… 해결입니까?"' },
  { t: '옛 주거구역 비우기', d: '전기를 아끼려고 주민을 모두 타워로 옮긴다', hurt: 'bakery', why: '빵집 아주머니가 고개를 젓는다. "우리 동네를 없애자는 거네요."' },
  { t: '넥서스에 다시 맡기기', d: '전문가인 넥서스가 알아서 정하도록 기다린다', hurt: 'ma', why: '마 반장이 굳은 얼굴이 된다. "9년 전에도 그렇게 맡겼어요."' },
  { t: '전기를 타워 지역에만 보내기', d: '사람이 더 많은 타워 지역부터 전기를 몰아준다', hurt: 'bakery', why: '빵집 아주머니: "지난달 열두 번 꺼진 것도 모자라서요?"' },
];
const PARAS = [
  ['문제 상황', '9년 전 화재는 낡은 배터리와 미룬 교체 때문이었습니다. 지금도 옛 주거구역은 전기가 부족하고, 로봇들은 지워질 위기입니다.'],
  ['해결 방안', '옥상 태양광 마을, 재사용 수리공방 「두 번째 삶」, 시민 안전 감시단을 함께 만들자고 제안합니다.'],
  ['그렇게 하면 좋은 점', '전기를 스스로 만들어 아끼고, 사람과 로봇 모두 일할 자리가 생기며, 다시는 위험을 숨길 수 없습니다.'],
  ['함께하자는 말', '누구 한 사람의 도시가 아니라 모두의 도시입니다. 오늘 이 자리에서 함께 정해 주십시오.'],
];

export function playProposal() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">모두의 제안서</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard cswrap">${html}</div>`; A.scrollTop = 0; return A; };
    const nextBtn = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };
    const miss = (t, tip) => { mistakes++; hud(); sfx('bad'); flash('bad', t); if (tip) $('#bReply').innerHTML = `<div class="brep meh"><p>${tip}</p></div>`; };

    // ① 가치 찾기
    const stage1 = () => new Promise(res => {
      hud('1단계 · 무엇을 중요하게 여길까');
      const cards = PEOPLE.map(p => ({ ...p, opts: shuffle([p.value, ...p.wrong]) }));
      const A = area(`<p class="gq">공청회 전, 토니가 다섯 사람의 말을 적어 왔다. 각자 <b>가장 중요하게 여기는 것</b>을 골라요. 같은 문제도 사람마다 보는 눈(관점)이 달라요.</p>
        <div class="ppcards">${cards.map((c, i) => `<div class="ppcard" data-i="${i}"><small>${c.name}</small><p>"${c.say}"</p><div class="ppopts">${c.opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div></div>`).join('')}</div><div id="bReply"></div>`);
      let left = cards.length;
      A.querySelectorAll('.ppcard').forEach(el => el.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (el.classList.contains('done')) return; const c = cards[+el.dataset.i];
        if (b.dataset.v === c.value) { sfx('good'); el.classList.add('done'); b.classList.add('hit'); if (--left === 0) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>일자리, 안전과 투명함, 삶터와 이웃, 지워지지 않을 권리, 에너지 절약. <b>서로 달라 보이는 관점</b>들이에요. 한쪽 편만 들면 나머지가 다쳐요.</p></div>`; nextBtn(res); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('다시 읽어 봐요', '그 사람이 <b>걱정하는 것</b>이 무엇인지 말 속에서 찾아요.'); }
      }));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.ppcard:not(.done)').forEach(el => [...el.querySelectorAll('.ppo')].find(b => b.dataset.v === cards[+el.dataset.i].value).click()); } };
    });

    // ② 공통점
    const stage2 = () => new Promise(res => {
      hud('2단계 · 모두가 바라는 것');
      const opts = shuffle(['다시는 누구도 잃지 않는, 안전하고 함께 사는 동네', '로봇이 하나도 없는 도시', '모두 타워로 이사한 도시', '넥서스가 모든 것을 정하는 도시']);
      const ans = '다시는 누구도 잃지 않는, 안전하고 함께 사는 동네';
      const A = area(`<p class="gq">관점은 달라도 <b>다섯 사람 모두가 바라는 것</b>은 무엇일까요?</p><div class="ppone">${opts.map(o => `<button class="ppo big" data-v="${o}">${o}</button>`).join('')}</div><div id="bReply"></div>`);
      let ok = false;
      A.querySelectorAll('.ppo').forEach(b => b.onclick = () => { if (ok) return; if (b.dataset.v === ans) { ok = true; sfx('good'); b.classList.add('hit'); done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>공통점을 찾으면 <b>싸울 상대가 아니라 함께 풀 문제</b>가 보여요.</p></div>`; nextBtn(res); } else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('한 사람만 좋아해요', '그 도시를 다섯 사람이 모두 좋아할지 하나씩 떠올려 봐요.'); } });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); [...A.querySelectorAll('.ppo')].find(b => b.dataset.v === ans).click(); } };
    });

    // ③ 방안 고르기
    const stage3 = () => new Promise(res => {
      hud('3단계 · 모두를 살리는 방안 3개');
      const plans = shuffle(PLANS.map((p, i) => ({ ...p, i })));
      const A = area(`<p class="gq">제안서에 넣을 방안 <b>3개</b>를 골라요. <b>아무도 다치지 않으면서</b> 다섯 사람의 바람이 모두 채워져야 해요.</p>
        <div class="ppfaces">${PEOPLE.map(p => `<span class="ppface" data-id="${p.id}">${p.name.split(' (')[0]}<i>${p.value}</i></span>`).join('')}</div>
        <div class="ppplans">${plans.map(p => `<button class="ppplan" data-i="${p.i}"><b>${p.t}</b><small>${p.d}</small></button>`).join('')}</div><div id="bReply"></div>`);
      const got = new Set(); let picked = 0;
      A.querySelectorAll('.ppplan').forEach(b => b.onclick = () => {
        if (b.disabled) return; const p = PLANS[+b.dataset.i];
        if (p.hurt) { b.classList.add('nope', 'bad'); b.disabled = true; A.querySelector(`.ppface[data-id="${p.hurt}"]`).classList.add('sad'); setTimeout(() => A.querySelector(`.ppface[data-id="${p.hurt}"]`)?.classList.remove('sad'), 1200); miss('누군가 다쳐요', p.why); return; }
        sfx('good'); b.disabled = true; b.classList.add('hit'); picked++; p.ok.forEach(id => { got.add(id); A.querySelector(`.ppface[data-id="${id}"]`).classList.add('lit'); });
        if (picked === 3) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>다섯 사람 모두에게 불이 켜졌다. 한쪽을 이기는 방안이 아니라, <b>여러 입장을 함께 살리는 방안</b>이에요. 지금 세대와 다음 세대 모두를 생각한 <b>지속가능한</b> 방안이기도 해요.</p></div>`; nextBtn(res); }
        else $('#bReply').innerHTML = `<div class="brep ok"><p>${p.t} — ${p.ok.map(id => PEOPLE.find(x => x.id === id).name.split(' (')[0]).join(', ')}의 바람이 채워졌어요. 남은 사람은?</p></div>`;
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.ppplan').forEach(b => { if (!b.disabled && !PLANS[+b.dataset.i].hurt) b.click(); }); } };
    });

    // ④ 글 순서
    const stage4 = () => new Promise(res => {
      hud('4단계 · 제안하는 글 짜기');
      const cards = shuffle(PARAS.map((p, i) => ({ p, i })));
      const A = area(`<p class="gq">공청회에서 읽을 제안하는 글이에요. 문단을 <b>알맞은 순서</b>대로 눌러요.</p><ol class="cschain" id="ppChain"></ol>
        <div class="cspool">${cards.map((c, k) => `<button class="cscard" data-k="${k}"><small>${c.p[0]}</small><b>${c.p[1]}</b></button>`).join('')}</div><div id="bReply"></div>`);
      let n = 0;
      A.querySelectorAll('.cscard').forEach(b => b.onclick = () => {
        const c = cards[+b.dataset.k];
        if (c.i === n) { sfx('good'); b.disabled = true; b.classList.add('used'); $('#ppChain').insertAdjacentHTML('beforeend', `<li><small>${c.p[0]}</small> ${c.p[1]}</li>`); n++; if (n === PARAS.length) { done++; hud(); flash('good', '제안서 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>제안하는 글은 <b>문제 상황 → 해결 방안 → 좋은 점(까닭) → 함께하자는 말</b> 순서로 쓰면 듣는 사람이 따라오기 쉬워요.</p></div>`; nextBtn(res, '마치기'); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('순서가 달라요', n === 0 ? '무엇이 문제인지부터 말해야 듣는 사람이 고개를 끄덕여요.' : '바로 앞 문단 다음에 무엇이 와야 자연스러울까요?'); }
      });
      window.__MGB = { solve: () => { const nb = A.querySelector('#bNext'); if (nb) return nb.click(); for (let i = n; i < PARAS.length; i++) A.querySelector(`.cscard[data-k="${cards.findIndex(c => c.i === i)}"]`).click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 독서 · 사회 지속가능한 미래</small><h1>모두의 제안서</h1><p>오늘 토니는 옛 주거구역 주민 대표로 연단에 선다. 화만 내서는 아무것도 바뀌지 않는다. 다섯 사람의 목소리를 모아 하나의 제안서를 만든다.</p>
        <ul class="rules"><li>각자 중요하게 여기는 것을 찾고, 모두가 바라는 공통점을 찾아요</li><li>아무도 다치지 않는 방안 3개를 골라 제안하는 글을 짜요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>모두의 제안서</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playProposal()); return; }
      resolve({ stars, mistakes, paras: PARAS.map(p => p[1]) });
    })();
  });
}
