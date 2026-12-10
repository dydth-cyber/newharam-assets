import { setGate, applyGate } from './arcade.js';
// 토니 7장 주요 퀘스트 (사회 6-2 2-(3) 세계 속의 무역) — 갈래에 따라 무대만 다름
//  server : 「지워지기 직전의 송장 데이터」 — 서버실 단말에 뜬 삭제 대기 화물 송장
//  archive: 「수입 계약서와 세관 서류」 — 기록 보관소 서류철
//  ① 송장을 수출·수입으로 나누기  ② 계약서와 세관 신고서에서 다른 줄 찾기(2번)
//  ③ 관세 계산(백분율)  ④ 9년 전 일을 순서대로 이어 증거 완성
import { h, sfx } from './ui.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const SLIPS = [
  ['뉴하람항 → 베트남', '휴머노이드 200대', 0], ['뉴하람항 → 미국', '반도체 칩 5만 개', 0], ['뉴하람항 → 독일', '전기 자동차 300대', 0],
  ['뉴하람항 → 칠레', '배(선박) 엔진 12대', 0], ['뉴하람항 → 인도네시아', '화장품 2천 상자', 0],
  ['사우디아라비아 → 뉴하람항', '원유 3만 배럴', 1], ['오스트레일리아 → 뉴하람항', '철광석 8천 톤', 1], ['브라질 → 뉴하람항', '커피 원두 500자루', 1], ['칠레 → 뉴하람항', '구리 2천 톤', 1],
];
const KEY_SLIP = ['해외 △△ 공업사 → 뉴하람항', '저가 배터리 셀 1만 개 (안전 인증 없음)', 1];

export function playCustoms(mode = 'server') {
  return new Promise(resolve => {
    const srv = mode === 'server';
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs ' + (srv ? 'cssrv' : 'csarc')); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">${srv ? '송장 데이터' : '기록 보관소'}</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 5;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard cswrap">${html}</div>`; A.scrollTop = 0; return A; };
    const nextBtn = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };
    const miss = (t, tip) => { mistakes++; hud(); sfx('bad'); flash('bad', t); if (tip) $('#bReply').innerHTML = `<div class="brep meh"><p>${tip}</p></div>`; };

    // ① 수출·수입
    const stage1 = () => new Promise(res => {
      hud('1단계 · 수출일까, 수입일까');
      const cards = shuffle([...shuffle(SLIPS.filter(s => !s[2])).slice(0, 3), ...shuffle(SLIPS.filter(s => s[2])).slice(0, 2), KEY_SLIP]);
      const A = area(`<p class="gq">${srv ? '삭제 대기 중인 화물 송장이 화면에 줄줄이 떠 있다.' : '서류철에서 9년 전 화물 송장 묶음이 나왔다.'} 뉴하람(우리나라)에서 <b>다른 나라로 파는 것</b>은 <b class="ex">수출</b>, <b>다른 나라에서 사 오는 것</b>은 <b class="im">수입</b>이에요.</p>
        <div class="csslips">${cards.map((c, i) => `<div class="csslip ${c === KEY_SLIP ? 'key' : ''}" data-i="${i}"><div class="cstxt"><small>${c[0]}</small><b>${c[1]}</b></div><div class="csbtn"><button class="csb ex" data-v="0">수출</button><button class="csb im" data-v="1">수입</button></div></div>`).join('')}</div><div id="bReply"></div>`);
      let left = cards.length;
      A.querySelectorAll('.csslip').forEach(el => el.querySelectorAll('button').forEach(b => b.onclick = () => {
        const c = cards[+el.dataset.i], v = +b.dataset.v;
        if (v === c[2]) { sfx('good'); el.classList.add('done'); el.querySelector('.csbtn').innerHTML = `<span class="cstag ${v ? 'im' : 'ex'}">${v ? '수입' : '수출'}</span>`; if (--left === 0) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>우리나라는 반도체·자동차·배 같은 <b>공업 제품을 수출</b>하고, 원유·철광석 같은 <b>자원을 수입</b>해요. 그런데 수입 송장 하나가 눈에 걸린다. <b>「저가 배터리 셀 · 안전 인증 없음」</b>.</p></div>`; nextBtn(res); } }
        else miss('다시 봐요', `화살표 방향을 봐요. <b>뉴하람항 →</b> 다른 나라면 수출, <b>다른 나라 → 뉴하람항</b>이면 수입이에요.`);
      }));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.csslip:not(.done)').forEach(el => el.querySelectorAll('button')[cards[+el.dataset.i][2]].click()); } };
    });

    // ② 계약서 ↔ 세관 신고서 (다른 줄 찾기)
    const docStage = (title, intro, rowsA, rowsB, diff, explain) => new Promise(res => {
      hud(title);
      const A = area(`<p class="gq">${intro}</p>
        <div class="csdocs"><div class="csdoc a"><h4>수입 계약서</h4><small>넥서스 ↔ 해외 △△ 공업사</small>${rowsA.map(([k, v]) => `<div class="csrow"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
        <div class="csdoc b"><h4>세관 수입 신고서</h4><small>넥서스가 세관에 낸 서류 · 다른 줄을 눌러요</small>${rowsB.map(([k, v], i) => `<button class="csrow tap" data-i="${i}"><span>${k}</span><b>${v}</b></button>`).join('')}</div></div><div id="bReply"></div>`);
      let solved = false;
      A.querySelectorAll('.csrow.tap').forEach(b => b.onclick = () => {
        if (solved) return; const i = +b.dataset.i;
        if (i === diff) { solved = true; b.classList.add('hit'); A.querySelectorAll('.csdoc.a .csrow')[diff].classList.add('hit'); sfx('good'); flash('good', '찾았다!'); done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>${explain}</p></div>`; nextBtn(res); }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 500); miss('같은 내용이에요', '두 서류의 같은 줄끼리 한 칸씩 견주어 봐요.'); }
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.csrow.tap')[diff].click(); } };
    });

    // ③ 관세 계산
    const numStage = (title, intro, fields, explain, hint) => new Promise(res => {
      hud(title);
      const A = area(`<p class="gq">${intro}</p><div class="csfields">${fields.map(([l, , u], i) => `<label><span>${l}</span><input id="cs${i}" type="number" inputmode="decimal" step="0.1" placeholder="?"><em>${u}</em></label>`).join('')}</div><div class="gbtns"><button class="btn" id="csOk">확인</button></div><div id="bReply"></div>`);
      let tries = 0;
      const ok = () => {
        const vals = fields.map((_, i) => $('#cs' + i).value); if (vals.some(v => v === '')) return;
        if (fields.every(([, a], i) => Math.abs(+vals[i] - a) < 1e-6)) { sfx('good'); flash('good', '맞아요'); done++; hud(); $('#csOk').disabled = true; $('#bReply').innerHTML = `<div class="brep ok"><p>${explain}</p></div>`; nextBtn(res); }
        else { tries++; miss('다시 계산해 봐요'); $('#bReply').innerHTML = `<div class="brep meh"><p>${tries >= 2 ? hint + ' <b>정답: ' + fields.map(([l, a, u]) => `${l} ${a}${u}`).join(', ') + '</b> — 직접 써 넣어 봐요.' : hint}</p></div>`; }
      };
      $('#csOk').onclick = ok; A.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') ok(); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); fields.forEach(([, a], i) => $('#cs' + i).value = a); ok(); } };
    });

    // ④ 증거 잇기
    const EVENTS = [
      ['넥서스가 안전 인증 없는 값싼 배터리를 수입하고, 값을 낮춰 신고했다', '관세를 덜 내려고'],
      ['저장소 점검서: 「배터리 과열 위험, 교체 필요」', '경고가 있었다'],
      ['붉은 도장: 「교체 보류 (비용)」', '돈 때문에 미뤘다'],
      ['폭염이 이어진 밤, 하람 타워 아래 저장소에서 불이 났다', '9년 전 그날'],
      ['넥서스 발표: 「화재 원인은 돌봄 로봇 A-0의 오작동」', '로봇 탓으로 덮었다'],
    ];
    const orderStage = () => new Promise(res => {
      hud('4단계 · 9년 전 일을 순서대로');
      const cards = shuffle(EVENTS.map((e, i) => ({ e, i })));
      const A = area(`<p class="gq">찾은 서류로 9년 전 일을 <b>일어난 순서대로</b> 눌러 이어요. 이어진 줄이 곧 증거예요.</p>
        <ol class="cschain" id="csChain"></ol><div class="cspool">${cards.map((c, k) => `<button class="cscard" data-k="${k}"><b>${c.e[0]}</b><small>${c.e[1]}</small></button>`).join('')}</div><div id="bReply"></div>`);
      let n = 0;
      A.querySelectorAll('.cscard').forEach(b => b.onclick = () => {
        const c = cards[+b.dataset.k];
        if (c.i === n) { sfx('good'); b.disabled = true; b.classList.add('used'); $('#csChain').insertAdjacentHTML('beforeend', `<li>${c.e[0]}</li>`); n++; if (n === EVENTS.length) { done++; hud(); flash('good', '증거 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>값싼 수입 배터리 → 무시한 경고 → 미룬 교체 → 화재 → 로봇 탓. <b>비용을 아끼려고 안전 기준에 못 미치는 배터리를 들였다</b>는 증거가 한 줄로 이어졌다.</p></div>`; nextBtn(res, '마치기'); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 500); miss('순서가 달라요', n === 0 ? '모든 일의 시작은 무엇이었을까? 배터리가 어디서 왔는지부터.' : '바로 앞 일 다음에 무엇이 이어졌을지 생각해 봐요.'); }
      });
      window.__MGB = { solve: () => { const nb = A.querySelector('#bNext'); if (nb) return nb.click(); for (let i = n; i < EVENTS.length; i++) A.querySelector(`.cscard[data-k="${cards.findIndex(c => c.i === i)}"]`).click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 사회 6-2 세계 속의 무역</small><h1>${srv ? '지워지기 직전의 송장 데이터' : '수입 계약서와 세관 서류'}</h1><p>${srv ? '서버가 멈춘 틈에, 삭제 대기 중이던 9년 전 화물 송장 데이터가 단말에 떠올랐다. 지워지기 전에 붙잡아야 한다.' : '먼지 쌓인 「9년 전 · 수입」 서류철. 계약서와 세관 서류를 맞춰 보면, 숨긴 것이 드러난다.'}</p>
        <ul class="rules"><li>수출과 수입을 나누고, 두 서류에서 다른 곳을 찾아요</li><li>관세를 계산하고(두 번 틀리면 정답을 보여 줘요), 9년 전 일을 순서대로 이어요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1();
      await docStage('2단계 · 다른 줄 찾기 ①', '수입 계약서와 세관에 낸 신고서는 내용이 같아야 해요. <b>다른 줄</b>을 찾아 눌러요.',
        [['품목', '배터리 셀'], ['수량', '10,000개'], ['원산지', '해외 △△ 공업사'], ['안전 인증', '없음']],
        [['품목', '배터리 셀'], ['수량', '10,000개'], ['원산지', '해외 △△ 공업사'], ['안전 인증', '있음 (적합)']], 3,
        '계약서엔 <b>안전 인증 없음</b>, 신고서엔 <b>있음</b>. 안전 기준에 못 미치는 배터리를 인증받은 것처럼 꾸며 들여온 거예요.');
      { const real = pick([2, 3, 4]), fake = real / 2; const priceDiff = Math.random() < 0.5;
        await docStage('2단계 · 다른 줄 찾기 ②', '두 번째 서류 묶음. 이번에도 <b>다른 줄</b>을 찾아 눌러요.',
          [['품목', '배터리 셀'], ['수량', '10,000개'], ['한 개 값', `${real}만 원`], ['보낸 날', '9년 전 6월 2일']],
          [['품목', '배터리 셀'], ['수량', priceDiff ? '10,000개' : '5,000개'], ['한 개 값', priceDiff ? `${fake}만 원` : `${real}만 원`], ['보낸 날', '9년 전 6월 2일']], priceDiff ? 2 : 1,
          priceDiff ? `계약서엔 한 개 <b>${real}만 원</b>, 신고서엔 <b>${fake}만 원</b>. 값을 낮춰 신고하면 <b>관세</b>를 덜 내요. 관세는 수입 금액에 매기는 세금이니까요.` : `계약서엔 <b>10,000개</b>, 신고서엔 <b>5,000개</b>. 수량을 줄여 신고하면 수입 금액이 작아져 <b>관세</b>를 덜 내요.`); }
      { const X = pick([200, 300, 400, 600]), Y = pick([5, 8, 10]), tax = X * Y / 100, half = tax / 2;
        await numStage('3단계 · 관세 계산', `실제 수입 금액은 <b>${X}억 원</b>, 배터리의 관세율은 <b>${Y}%</b>예요. 그런데 넥서스는 금액을 <b>절반</b>으로 낮춰 신고했어요.`,
          [['원래 내야 할 관세', tax, '억 원'], ['낮춰 신고해 낸 관세', half, '억 원']],
          `관세 = 수입 금액 × 관세율. ${X}억 × ${Y}/100 = <b>${tax}억 원</b>. 절반으로 신고하면 ${X / 2}억 × ${Y}/100 = <b>${half}억 원</b>. 넥서스는 관세 <b>${half}억 원</b>을 덜 냈어요. 그 돈을 아끼려다 안전을 버린 거예요.`,
          `관세율 ${Y}%는 수입 금액의 ${Y}/100이에요. ${X}억 × ${Y} ÷ 100을 계산해 봐요.`); }
      await orderStage();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>${srv ? '지워지기 직전의 송장 데이터' : '수입 계약서와 세관 서류'}</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playCustoms(mode)); return; }
      resolve({ stars, mistakes });
    })();
  });
}
