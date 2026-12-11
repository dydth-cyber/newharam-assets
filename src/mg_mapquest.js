// 올리비아 1장 주요 퀘스트 「지속가능 지도 첫 장」 (사회 6-1 3-(1) 세계를 표현하는 자료)
//  ① 상황에 맞는 자료 고르기(지구본·세계 지도·디지털 영상 지도)  ② 위도·경도로 도시 찾기(세계 지도 2번)
//  ③ 동네 지도에 등굣길 사진 핀 꽂기(방위·거리, 1칸 = 100 m)  ④ 범례 기호 정하기
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';
import { worldMap } from './quiz.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const KIND = ['지구본', '세계 지도', '디지털 영상 지도'];
const SITU = [
  ['우리 동네에서 정전이 잦은 골목을 위성 사진으로 확인하고 싶다', 2], ['학교에서 수리점까지 걸어가는 가장 빠른 길과 시간을 알고 싶다', 2],
  ['노르웨이와 우리나라 사이의 실제 거리와 땅 모양을 가장 정확하게 보고 싶다', 0], ['둥근 지구에서 적도와 북극이 어떻게 놓여 있는지 보고 싶다', 0],
  ['세계 여러 나라의 위치를 한눈에 펼쳐 보고 싶다', 1], ['교실 벽에 붙여 두고 언제든 전 세계를 한 장으로 보고 싶다', 1],
];
const CITIES = [
  { id: 'osl', name: '오슬로 (노르웨이)', lat: 60, lon: 11 }, { id: 'syd', name: '시드니 (오스트레일리아)', lat: -34, lon: 151 }, { id: 'scl', name: '산티아고 (칠레)', lat: -33, lon: -71 },
  { id: 'cai', name: '카이로 (이집트)', lat: 30, lon: 31 }, { id: 'nyc', name: '뉴욕 (미국)', lat: 41, lon: -74 }, { id: 'nbo', name: '나이로비 (케냐)', lat: -1, lon: 37 }, { id: 'sel', name: '서울 (대한민국)', lat: 37, lon: 127 },
];
const fmt = c => `${c.lat >= 0 ? '북위' : '남위'} ${Math.abs(c.lat)}°, ${c.lon >= 0 ? '동경' : '서경'} ${Math.abs(c.lon)}°`;
const PHOTOS = { solar: '태양광 가로등', bins: '분리배출함', lamp: '꺼진 가로등', truck: '재활용 수거 트럭', drone: '넥서스 광고 드론', cat: '길고양이' };
const LEGEND = [
  { sym: '☀', col: '#ffb300', ans: '태양광으로 전기를 만드는 곳', wrong: ['비가 자주 오는 곳', '해수욕장'] },
  { sym: '♻', col: '#43a047', ans: '분리배출·재활용을 하는 곳', wrong: ['놀이터', '쓰레기를 태우는 곳'] },
  { sym: '⚡', col: '#e53935', ans: '정전이 자주 일어나는 곳', wrong: ['전기가 가장 많은 곳', '번개가 친 곳'] },
  { sym: '🔧', col: '#5d4037', ans: '고장 난 물건을 고쳐 쓰는 곳', wrong: ['공구를 파는 큰 상점', '공사 중이라 못 가는 곳'] },
];

export function playMapQuest({ photos = null } = {}) {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">지속가능 지도</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard cswrap">${html}</div>`; A.scrollTop = 0; return A; };
    const nextBtn = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };
    const miss = (t, tip) => { mistakes++; hud(); sfx('bad'); flash('bad', t); if (tip) $('#bReply').innerHTML = `<div class="brep meh"><p>${tip}</p></div>`; };

    // ① 자료 고르기
    const stage1 = () => new Promise(res => {
      hud('1단계 · 어떤 자료가 알맞을까');
      const cards = shuffle([...shuffle(SITU.filter(x => x[1] === 2)).slice(0, 2), pick(SITU.filter(x => x[1] === 0)), pick(SITU.filter(x => x[1] === 1))]);
      const A = area(`<p class="gq">지도 과제 첫 시간. 리암이 물었다. "어떤 지도를 쓸 거야?" — 상황마다 가장 알맞은 자료를 골라요.</p>
        <div class="ppcards">${cards.map((c, i) => `<div class="ppcard" data-i="${i}"><p>${c[0]}</p><div class="ppopts">${KIND.map((k, j) => `<button class="ppo" data-v="${j}">${k}</button>`).join('')}</div></div>`).join('')}</div><div id="bReply"></div>`);
      let left = cards.length;
      A.querySelectorAll('.ppcard').forEach(el => el.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (el.classList.contains('done')) return; const c = cards[+el.dataset.i];
        if (+b.dataset.v === c[1]) { sfx('good'); el.classList.add('done'); b.classList.add('hit'); if (--left === 0) { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p><b>지구본</b>은 땅의 모양·거리·방향이 실제와 가장 비슷하고, <b>세계 지도</b>는 세계를 한눈에 펼쳐 보기 좋고, <b>디지털 영상 지도</b>는 확대·길 찾기·위성 사진처럼 바뀌는 정보에 강해요.</p></div>`; nextBtn(res); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('다시 생각해 봐요', '정확한 모양과 거리 → 지구본, 한눈에 펼쳐 보기 → 세계 지도, 길 찾기·위성 사진 → 디지털 영상 지도.'); }
      }));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.ppcard:not(.done)').forEach(el => el.querySelectorAll('.ppo')[cards[+el.dataset.i][1]].click()); } };
    });

    // ② 위도·경도
    const latlon = (round, target, others, after) => new Promise(res => {
      hud(`2단계 · 위도와 경도로 찾기 (${round}/2)`);
      const opts = shuffle([target, ...others]); const L = 'ABCD';
      const A = area(`<p class="gq">${round === 1 ? '엄마 엽서 뒷면에 적힌 좌표.' : '리암이 화면에 좌표 하나를 더 띄웠다.'} <b class="big">${fmt(target)}</b> — 어느 도시일까요? 지도에서 골라요.</p>
        <p class="mqtip">위도: 적도(0°)에서 북쪽은 북위, 남쪽은 남위 · 경도: 본초 자오선(0°)에서 동쪽은 동경, 서쪽은 서경</p>
        <div class="mapwrap" id="mqmap"></div><div class="ppopts mqlist">${opts.map((c, i) => `<button class="ppo" data-id="${c.id}">${L[i]}</button>`).join('')}</div><div id="bReply"></div>`);
      let ok = false;
      const choose = id => {
        if (ok) return;
        if (id === target.id) { ok = true; sfx('good'); A.querySelector(`.ppo[data-id="${id}"]`)?.classList.add('hit'); done += round === 2 ? 1 : 0; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p><b>${target.name}</b>. ${after}</p></div>`; nextBtn(res); }
        else { A.querySelector(`.ppo[data-id="${id}"]`)?.classList.add('nope'); setTimeout(() => A.querySelector(`.ppo[data-id="${id}"]`)?.classList.remove('nope'), 450); const c = CITIES.find(x => x.id === id); miss('다른 곳이에요', `그곳은 ${fmt(c)}예요. ${target.lat >= 0 ? '적도 위쪽(북쪽)' : '적도 아래쪽(남쪽)'}, ${target.lon >= 0 ? '본초 자오선 오른쪽(동쪽)' : '본초 자오선 왼쪽(서쪽)'}을 찾아봐요.`); }
      };
      worldMap($('#mqmap'), { meridian: true, markers: opts.map((c, i) => ({ id: c.id, label: L[i], lon: c.lon, lat: c.lat })), onPick: id => { if (CITIES.some(c => c.id === id)) choose(id); } });
      A.querySelectorAll('.mqlist .ppo').forEach(b => b.onclick = () => choose(b.dataset.id));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); choose(target.id); } };
    });

    // ③ 동네 지도 핀 꽂기
    const pins = () => new Promise(res => {
      hud('3단계 · 동네 지도에 사진 꽂기');
      const N = 7, C = 3, list = shuffle((photos && photos.length >= 3 ? photos : Object.keys(PHOTOS))).slice(0, 3);
      const used = new Set(['3,3']);
      const tasks = list.map(id => { let dx, dy, key; do { dx = Math.floor(Math.random() * 7) - 3; dy = Math.floor(Math.random() * 7) - 3; key = `${C + dy},${C + dx}`; } while (used.has(key) || (dx === 0 && dy === 0) || (dx !== 0 && dy !== 0 && Math.random() < 0.3)); used.add(key); return { id, dx, dy, key }; });
      const desc = t => { const p = []; if (t.dy) p.push(`${t.dy < 0 ? '북쪽' : '남쪽'}으로 ${Math.abs(t.dy) * 100} m`); if (t.dx) p.push(`${t.dx > 0 ? '동쪽' : '서쪽'}으로 ${Math.abs(t.dx) * 100} m`); return '학교에서 ' + p.join(', '); };
      let ti = 0;
      const A = area(`<p class="gq">아침에 찍은 사진을 동네 지도에 꽂아요. <b>지도의 위쪽이 북쪽</b>이고, <b>한 칸은 100 m</b>예요.</p>
        <div class="mqgridwrap"><div class="mqgrid" id="mqg">${Array.from({ length: N * N }, (_, k) => { const r = Math.floor(k / N), c = k % N; return `<button class="mqc ${r === C && c === C ? 'school' : ''}" data-k="${r},${c}">${r === C && c === C ? '학교' : ''}</button>`; }).join('')}</div>
        <div class="mqside"><div class="mqn">▲<br>북</div><div class="mqscale"><i></i><span>100 m</span></div><div class="mqtask" id="mqtask"></div></div></div><div id="bReply"></div>`);
      const showTask = () => { const t = tasks[ti]; $('#mqtask').innerHTML = `<small>${ti + 1} / ${tasks.length}</small><b>${PHOTOS[t.id]}</b><p>${desc(t)}</p>`; };
      showTask();
      A.querySelectorAll('.mqc').forEach(b => b.onclick = () => {
        if (ti >= tasks.length || b.classList.contains('school') || b.classList.contains('pin')) return; const t = tasks[ti];
        if (b.dataset.k === t.key) { sfx('good'); b.classList.add('pin'); b.textContent = PHOTOS[t.id].slice(0, 4); ti++; if (ti < tasks.length) showTask(); else { done++; hud(); $('#mqtask').innerHTML = '<b>사진 3장 모두 꽂았다!</b>'; $('#bReply').innerHTML = `<div class="brep ok"><p>지도에서는 <b>방위표</b>로 방향을, <b>축척</b>(한 칸 = 100 m)으로 실제 거리를 알 수 있어요.</p></div>`; nextBtn(res); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('그 자리가 아니에요', '학교에서 출발해 위(북)·아래(남)·오른쪽(동)·왼쪽(서)으로 한 칸에 100 m씩 세어 봐요.'); }
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); while (ti < tasks.length) A.querySelector(`.mqc[data-k="${tasks[ti].key}"]`).click(); } };
    });

    // ④ 범례
    const legend = () => new Promise(res => {
      hud('4단계 · 범례 정하기');
      const cards = LEGEND.map(l => ({ ...l, opts: shuffle([l.ans, ...l.wrong]) }));
      const A = area(`<p class="gq">지도에 쓸 기호의 뜻을 <b>범례</b>로 정해요. 기호마다 알맞은 뜻을 골라요.</p>
        <div class="ppcards">${cards.map((c, i) => `<div class="ppcard" data-i="${i}"><div class="mqsym" style="color:${c.col}">${c.sym}</div><div class="ppopts">${c.opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div></div>`).join('')}</div><div id="bReply"></div>`);
      let left = cards.length;
      A.querySelectorAll('.ppcard').forEach(el => el.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (el.classList.contains('done')) return; const c = cards[+el.dataset.i];
        if (b.dataset.v === c.ans) { sfx('good'); el.classList.add('done'); b.classList.add('hit'); if (--left === 0) { done++; hud(); flash('good', '지도 첫 장 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>범례가 있으면 처음 보는 사람도 기호의 뜻을 알 수 있어요. 이제 이 지도는 <b>누구의 동네에 불이 켜지고, 누구의 동네가 꺼지는지</b>도 보여 줄 거예요.</p></div>`; nextBtn(res, '마치기'); } }
        else { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); miss('지속가능 지도에 맞는 뜻이 아니에요', '이 지도는 "지속가능한 동네"를 보여 주는 지도예요.'); }
      }));
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelectorAll('.ppcard:not(.done)').forEach(el => [...el.querySelectorAll('.ppo')].find(b => b.dataset.v === cards[+el.dataset.i].ans).click()); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 사회 6-1 세계를 표현하는 자료</small><h1>지속가능 지도 첫 장</h1><p>5교시 사회. 짝꿍 리암과 「우리 동네 지속가능 지도」 첫 장을 만든다. 리암은 이상할 만큼 지도를 잘 안다.</p>
        <ul class="rules"><li>알맞은 지도 자료를 고르고, 위도·경도로 도시를 찾아요</li><li>아침 사진을 방위와 거리에 맞춰 동네 지도에 꽂고, 범례를 정해요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1();
      const t1 = CITIES.find(c => c.id === 'osl');
      await latlon(1, t1, shuffle(CITIES.filter(c => c.id !== 'osl')).slice(0, 3), '엄마가 가 보고 싶어 했던 오로라의 나라. 리암: "북위 59.91도, 동경 10.75도." …올리비아: "너 그걸 외워?"');
      const t2 = pick(CITIES.filter(c => !['osl', 'sel'].includes(c.id)));
      await latlon(2, t2, shuffle(CITIES.filter(c => c.id !== t2.id)).slice(0, 3), '위도와 경도를 함께 쓰면 지구 위 어디든 한 점으로 가리킬 수 있어요.');
      await pins();
      await legend();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>지속가능 지도 첫 장</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playMapQuest({ photos })); return; }
      resolve({ stars, mistakes });
    })();
  });
}
