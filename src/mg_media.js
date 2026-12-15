// 올리비아 6장 주요 퀘스트 「리암의 위치 찾기」 (국어 6-2-3 보거나 듣고 판단해요 · 매체)
//  ① 들리거나 보이는 정보 가려내기 ② 서로 다른 정보 비교(최신·공식) ③ 만든 사람의 의도 ④ 믿을 만한 단서로 위치와 길 찾기
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 두 갈래: car(토니의 차 — 라디오와 도로 전광판) / roof(혼자 — 휴대폰 영상과 옥상 전광판)
const PLACE = '큰길 서쪽 끝, 다리 앞';
const DATA = {
  car: {
    title: '라디오와 전광판으로 리암 찾기',
    story: '토니 삼촌의 낡은 차 안. 와이퍼가 빗물을 밀어낼 때마다 라디오가 지직거린다. 리암의 휴대폰은 꺼졌다. 들리는 말과 보이는 글자 가운데, 믿을 만한 것만 이어 붙여야 한다.',
    s1: { title: '1단계 · 차 라디오', intro: '라디오에서 흘러나온 말들이에요. <b>믿을 만한 정보</b>인지 골라요.', ok: '공식 기관이 밝힌 시각과 숫자는 확인할 수 있어요. "친구가 그러는데", "느낌상"은 근거가 될 수 없어요.', items: [
      ['「시 재난안전대책본부, 밤 9시 10분 발표: 옛 주거구역 큰길 동쪽 구간 차량 통제」', true, '발표한 기관과 시각이 분명해요.'],
      ['청취자 문자: 「친구가 그러는데 로봇들이 둑을 일부러 터뜨렸대요!」', false, '"친구가 그러는데"는 누가 확인했는지 알 수 없어요.'],
      ['「기상청 밤 9시 특보: 강 수위 4.1 m, 계속 오르는 중」', true, '관측한 기관과 숫자가 있어요.'],
      ['진행자: 「제 느낌상 다리는 괜찮을 거예요. 아마도요.」', false, '느낌은 근거가 아니에요.'],
    ] },
    s2: { title: '2단계 · 도로 전광판', intro: '전광판끼리 서로 다른 말을 해요. 어느 쪽을 따를까요?', ok: '시각이 더 최근이고, 이해관계가 없는 공식 기관의 정보를 먼저 따라요.', items: [
      ['교차로 전광판 두 개', '「밤 9:05 큰길 서쪽 침수 · 통행 금지」 (시 도로관리과)', '「저녁 8:30 큰길 통행 원활」 (시 도로관리과)', '같은 곳이 낸 정보라면 더 최근 것이 맞아요.'],
      ['넥서스 광고판과 구조대 안내판', '「밤 9:15 이송 차량 1대 큰길 서쪽에서 멈춤」 (구조대)', '「넥서스 이송 차량 정상 운행 중」 (넥서스 광고판)', '넥서스는 사고를 숨기고 싶을 수도 있어요. 현장의 구조대 정보가 더 믿을 만해요.'],
    ] },
    s3: { title: '3단계 · 만든 사람의 의도', intro: '라디오 광고가 끼어들었다. 「넥서스는 오늘 밤도 시민의 안전을 지킵니다.」', ok: '광고는 만든 사람의 이익을 위해 좋은 점만 강조해요. 정보를 볼 때는 "누가, 왜 만들었을까?"를 물어야 해요.', items: [
      ['이 광고를 지금 내보내는 넥서스의 의도로 가장 알맞은 것은?', '사고 소식이 퍼지기 전에 회사의 이미지를 지키려는 것', ['침수된 길을 정확히 알려 주려는 것', '시민들에게 대피 장소를 안내하려는 것'], '광고를 낸 회사가 무엇을 얻을지 생각해 봐요.'],
    ] },
    s4: { title: '4단계 · 리암은 어디에?', intro: '믿을 만한 단서만 이었다. <b>동쪽 구간은 통제</b>, <b>서쪽에서 이송차가 멈춤</b>.', ok: '토니 삼촌이 핸들을 꺾었다. "서쪽 끝. 다리 앞이다. 동쪽은 막혔으니 골목으로 돌아간다."', items: [
      ['리암이 탄 이송차가 있을 곳은?', PLACE, ['넥서스 회수 센터 안 (광고판에서 정상 운행이라고 했으니까)', '강둑 (청취자 문자에서 둑이 터졌다고 했으니까)'], '믿을 만한 정보(구조대·도로관리과)만 이어 봐요.'],
      ['어느 길로 가야 할까?', '통제된 큰길 동쪽을 피해 골목으로 돌아간다', ['통제 안내를 무시하고 큰길로 곧장 간다', '라디오 진행자 말대로 다리를 건너 돌아간다'], '통행 금지 구간은 피해야 해요.'],
    ] },
  },
  roof: {
    title: '휴대폰과 옥상 전광판으로 길 찾기',
    story: '빗물이 휴대폰 화면 위로 흘러내린다. 배터리 18%. 옥상 너머 대형 전광판들이 번쩍인다. 길은 혼자 골라야 한다. 믿을 만한 것만.',
    s1: { title: '1단계 · 휴대폰 영상', intro: '「이송차」로 찾은 영상들이에요. <b>믿을 만한 정보</b>인지 골라요.', ok: '공식 계정, 촬영 시각, 장소가 나오면 확인할 수 있어요. 자극적인 제목이나 출처 없는 편집 영상은 의심해야 해요.', items: [
      ['구조대 공식 계정 생중계 「밤 9:12 이송차 큰길 서쪽 정차 · 구조 중」', true, '공식 계정이고 시각과 장소가 분명해요.'],
      ['날짜도 올린 사람도 없는 「로봇 집단 탈출!!」 편집 영상', false, '출처를 확인할 수 없어요.'],
      ['시청 재난 방송의 침수 지도 (밤 9시 갱신)', true, '공식 기관이 갱신 시각을 밝혔어요.'],
      ['조회 수 100만 「리셋 차량 폭발?!」 — 영상엔 폭발 장면이 없음', false, '제목만 자극적이고 내용이 뒷받침하지 않아요.'],
    ] },
    s2: { title: '2단계 · 옥상 대형 전광판', intro: '옥상 너머 전광판과 안내 방송이 서로 다른 말을 해요. 어느 쪽을 따를까요?', ok: '시각이 더 최근이고, 이해관계가 없는 공식 안내를 먼저 따라요.', items: [
      ['대형 전광판 두 개', '「밤 9:10 큰길 서쪽 통행 금지 · 이송차 정차」 (시 재난 전광판)', '「넥서스 이송 차량 정상 운행 중」 (넥서스 광고판)', '넥서스는 사고를 숨기고 싶을 수도 있어요.'],
      ['지하철 선로 쪽 정보', '「밤 9시부터 선로 출입 금지 · 비상 통로만 개방」 (역 안내 방송)', '「지하철 선로 다 열렸다! 그냥 걸어가!」 (출처 없는 대화방 글)', '공식 안내 방송이 더 믿을 만해요. 출처 없는 글은 위험할 수 있어요.'],
    ] },
    s3: { title: '3단계 · 만든 사람의 의도', intro: '「리셋 차량 폭발?!」 영상 아래 광고가 줄줄이 붙어 있다.', ok: '자극적인 제목은 사람들이 누르게 만들려는 것일 수 있어요. 제목보다 내용과 출처를 봐야 해요.', items: [
      ['폭발 장면이 없는데도 「폭발?!」이라는 제목을 단 까닭으로 가장 알맞은 것은?', '사람들이 많이 눌러 보게 해서 조회 수를 늘리려고', ['사고 소식을 정확히 알리려고', '대피 방법을 가르쳐 주려고'], '제목과 내용이 다를 때는 만든 사람이 얻는 것을 생각해 봐요.'],
    ] },
    s4: { title: '4단계 · 리암은 어디에?', intro: '믿을 만한 단서만 이었다. <b>서쪽에서 이송차 정차</b>, <b>선로는 비상 통로만</b>.', ok: '올리비아는 휴대폰을 주머니에 넣었다. "서쪽 끝, 다리 앞. 옥상 연결다리를 건너 비상 통로로."', items: [
      ['리암이 탄 이송차가 있을 곳은?', PLACE, ['넥서스 회수 센터 안 (광고판에서 정상 운행이라고 했으니까)', '폭발 현장 (조회 수가 많은 영상이니까)'], '믿을 만한 정보(구조대·재난 전광판)만 이어 봐요.'],
      ['어느 길로 가야 할까?', '옥상 연결다리를 건너 역의 비상 통로로 간다', ['대화방 글대로 지하철 선로 위를 걸어간다', '물에 잠긴 큰길로 곧장 헤엄쳐 간다'], '공식 안내가 허락한 길만 골라요.'],
    ] },
  },
};

export function playMedia(variant = 'car') {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">리암의 위치 찾기</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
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
      const solve = choose(A, list, () => { done++; hud(); if (last) flash('good', '위치를 찾았다'); $('#bReply').innerHTML = `<div class="brep ok"><p>${okMsg}</p></div>`; nextBtn(res, last ? '마치기' : '다음'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    };


    const D = DATA[variant] || DATA.car;
    const OK = '믿을 만한 정보', NO = '확인이 더 필요한 정보';
    const stage1 = () => new Promise(res => cardStage(D.s1.title, D.s1.intro, shuffle(D.s1.items.map(([ask, good, tip]) => ({ ask, ans: good ? OK : NO, opts: [OK, NO], tip, bad: good ? '출처와 시각을 다시 봐요' : '누가 말했는지 확인할 수 있나요?' }))), D.s1.ok, res));
    const stage2 = () => new Promise(res => cardStage(D.s2.title, D.s2.intro, D.s2.items.map(([ask, a, b, tip]) => ({ ask, ans: a, opts: shuffle([a, b]), tip, bad: '더 믿을 만한 쪽을 골라요' })), D.s2.ok, res));
    const stage3 = () => new Promise(res => cardStage(D.s3.title, D.s3.intro, D.s3.items.map(([ask, a, others, tip]) => ({ ask, ans: a, opts: shuffle([a, ...others]), tip, bad: '만든 사람이 얻는 것을 생각해 봐요' })), D.s3.ok, res));
    const stage4 = () => new Promise(res => cardStage(D.s4.title, D.s4.intro, D.s4.items.map(([ask, a, others, tip]) => ({ ask, ans: a, opts: shuffle([a, ...others]), tip, bad: '믿을 만한 단서만 이어 봐요' })), D.s4.ok, res, true));

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-2-3 보거나 듣고 판단해요 · 매체</small><h1>${D.title}</h1><p>${D.story}</p>
        <ul class="rules"><li>정보마다 누가, 언제 만들었는지 따져 믿을 만한 것만 골라요</li><li>서로 다른 말을 하면 더 최근의 공식 정보를 따르고, 만든 사람의 의도도 생각해요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>${D.title}</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playMedia(variant)); return; }
      resolve({ stars, mistakes });
    })();
  });
}
