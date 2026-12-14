// 올리비아 3장 주요 퀘스트 「수직농장 관찰 도감」 (과학 6-1-3 식물의 구조와 기능)
//  ① 사진 속 식물의 부분과 하는 일 짝짓기  ② 실험 세 가지 결과 읽기(줄기 속 물길·증산 작용·광합성)
//  ③ 씨가 퍼지는 방법  ④ 수직농장 문제 해결
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 토마토 모종 (부분을 눌러 고름)
const PLANT_SVG = `<svg viewBox="0 0 420 300" class="shsvg plsvg">
  <rect x="0" y="0" width="420" height="190" fill="#f3fbff"/><rect x="0" y="190" width="420" height="110" fill="#8d6e63"/>
  <g class="pp" data-p="뿌리"><path d="M210 192 C200 220 180 240 160 270 M210 192 C214 225 222 250 236 282 M210 192 C226 214 252 230 276 252 M210 192 C196 210 170 218 140 232" stroke="#f5e6c8" stroke-width="5" fill="none"/><path d="M175 255 l-10 6 M228 262 l12 4 M258 238 l10 -6 M152 228 l-8 -8" stroke="#f5e6c8" stroke-width="2"/><rect x="130" y="192" width="160" height="100" fill="transparent"/></g>
  <g class="pp" data-p="줄기"><rect x="204" y="60" width="12" height="134" rx="5" fill="#558b2f"/><rect x="194" y="60" width="32" height="134" fill="transparent"/></g>
  <g class="pp" data-p="잎"><ellipse cx="160" cy="120" rx="44" ry="18" fill="#43a047" transform="rotate(-18 160 120)"/><ellipse cx="262" cy="100" rx="46" ry="18" fill="#43a047" transform="rotate(16 262 100)"/><path d="M122 132 L200 112 M300 110 L222 94" stroke="#2e7d32" stroke-width="2"/></g>
  <g class="pp" data-p="꽃"><g transform="translate(250 50)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-12" rx="6" ry="12" fill="#fdd835" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="#f57f17"/><rect x="-24" y="-28" width="48" height="50" fill="transparent"/></g></g>
  <g class="pp" data-p="열매"><circle cx="166" cy="62" r="20" fill="#e53935"/><path d="M156 44 l10 6 l10 -6" stroke="#2e7d32" stroke-width="4" fill="none"/></g>
  <text x="10" y="292" class="gax" fill="#fff">올리비아가 찍은 토마토 모종 사진 (물로 키우는 칸에서 꺼내 봄)</text></svg>`;
const fig = {
  stem: `<svg viewBox="0 0 420 150" class="shsvg"><rect x="20" y="40" width="70" height="90" fill="#ef9a9a" opacity=".5"/><rect x="20" y="40" width="70" height="90" fill="none" stroke="#999"/><rect x="48" y="14" width="12" height="116" fill="#7cb342"/><text x="55" y="146" class="gax" text-anchor="middle">붉은 색소 물</text>
    <path d="M110 80 h50" stroke="#555" stroke-width="2" marker-end="url(#ar)"/><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#555"/></marker></defs>
    <circle cx="240" cy="78" r="56" fill="#dcedc8" stroke="#689f38" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<circle cx="${240 + Math.cos(a) * 38}" cy="${78 + Math.sin(a) * 38}" r="5" fill="#d32f2f"/>`; }).join('')}<text x="240" y="146" class="gax" text-anchor="middle">반나절 뒤 줄기를 가로로 자른 면</text>
    <path d="M330 40 v60 M318 40 v60" stroke="#d32f2f" stroke-width="4"/><text x="372" y="146" class="gax" text-anchor="middle">세로로 자른 면</text></svg>`,
  bag: `<svg viewBox="0 0 420 160" class="shsvg">${[[110, true], [300, false]].map(([x, leaf]) => `<rect x="${x - 30}" y="120" width="60" height="30" fill="#8d6e63"/><rect x="${x - 4}" y="50" width="8" height="72" fill="#7cb342"/>${leaf ? `<ellipse cx="${x - 22}" cy="70" rx="20" ry="8" fill="#43a047"/><ellipse cx="${x + 22}" cy="60" rx="20" ry="8" fill="#43a047"/>` : ''}<path d="M${x - 46} 120 Q${x - 50} 14 ${x} 14 Q${x + 50} 14 ${x + 46} 120" fill="#e3f2fd" fill-opacity=".45" stroke="#90a4ae"/>${leaf ? Array.from({ length: 9 }, (_, i) => `<circle cx="${x - 36 + (i % 5) * 18}" cy="${30 + Math.floor(i / 5) * 22 + (i % 2) * 6}" r="3.5" fill="#64b5f6"/>`).join('') : ''}<text x="${x}" y="158" class="gax" text-anchor="middle">${leaf ? '잎이 있는 모종' : '잎을 모두 딴 모종'}</text>`).join('')}</svg>`,
  iodine: `<svg viewBox="0 0 420 150" class="shsvg">${[[110, true], [300, false]].map(([x, light]) => `<ellipse cx="${x}" cy="66" rx="64" ry="34" fill="${light ? '#283593' : '#c5e1a5'}"/><path d="M${x - 60} 66 H${x + 60}" stroke="${light ? '#1a237e' : '#9ccc65'}" stroke-width="2"/><text x="${x}" y="122" class="gax" text-anchor="middle">${light ? '하루 종일 생장등 빛을 받은 잎' : '알루미늄 포일로 가려 둔 잎'}</text>`).join('')}<text x="210" y="144" class="gax" text-anchor="middle">두 잎에 아이오딘-아이오딘화 칼륨 용액을 떨어뜨린 뒤</text></svg>`,
};

export function playPlant() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">수직농장 관찰 도감</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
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

    // ① 부분과 하는 일
    const stage1 = () => new Promise(res => {
      hud('1단계 · 부분과 하는 일');
      const JOBS = shuffle([
        ['뿌리', '물을 흡수하고, 식물이 쓰러지지 않게 붙잡아요.'],
        ['줄기', '뿌리에서 흡수한 물이 올라가는 길이에요. 식물을 받쳐 줘요.'],
        ['잎', '빛을 받아 양분(녹말)을 만들어요.'],
        ['꽃', '꽃가루받이를 해서 씨를 만들어요.'],
        ['열매', '씨를 감싸 보호하고, 씨가 퍼지게 도와요.'],
      ]);
      let i = 0;
      const A = area(`<p class="gq">관찰 도감 첫 장. 설명에 맞는 부분을 <b>이름 단추나 사진에서 눌러</b> 이름표를 붙여요.</p><div class="brep plask" id="pAsk"></div><div class="ppopts shpick">${['뿌리', '줄기', '잎', '꽃', '열매'].map(t => `<button class="ppo" data-v="${t}">${t}</button>`).join('')}</div>${PLANT_SVG}<div id="bReply"></div>`);
      const ask = () => { A.querySelector('#pAsk').innerHTML = `<p><b>${i + 1} / 5</b> 「${JOBS[i][1]}」</p>`; };
      const pickPart = (p, el) => {
        if (i >= JOBS.length) return;
        if (p === JOBS[i][0]) {
          sfx('good'); A.querySelectorAll(`.pp[data-p="${p}"]`).forEach(g => g.classList.add('got')); A.querySelector(`.shpick .ppo[data-v="${p}"]`)?.classList.add('hit');
          i++; if (i < JOBS.length) { ask(); $('#bReply').innerHTML = ''; }
          else { done++; hud(); A.querySelector('#pAsk').innerHTML = '<p>이름표 다섯 장 완성!</p>'; $('#bReply').innerHTML = '<div class="brep ok"><p>뿌리는 흡수·지지, 줄기는 물이 오르는 길, 잎은 양분 만들기, 꽃은 씨 만들기, 열매는 씨 보호와 퍼뜨리기.</p></div>'; nextBtn(res); }
        } else { if (el) nope(el); miss('다른 부분이에요', `「${JOBS[i][1]}」 — 어느 부분이 하는 일일까요?`); }
      };
      A.querySelectorAll('.pp').forEach(g => g.onclick = () => pickPart(g.dataset.p));
      A.querySelectorAll('.shpick .ppo').forEach(b => b.onclick = () => pickPart(b.dataset.v, b));
      ask();
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); while (i < JOBS.length) pickPart(JOBS[i][0]); } };
    });
    // ② 실험 세 가지
    const stage2 = () => new Promise(res => {
      hud('2단계 · 실험 결과 읽기');
      const list = [
        { fig: fig.stem, ask: '붉은 색소 물에 꽂아 둔 줄기를 잘랐더니 붉은 점·줄이 보였어요. 이것으로 알 수 있는 것은?', ans: '줄기 속 통로로 물이 이동했다', opts: shuffle(['줄기 속 통로로 물이 이동했다', '줄기가 양분을 만들었다', '줄기가 병에 걸렸다']), tip: '색소 물이 지나간 자리가 물든 거예요.' },
        { fig: fig.bag, ask: '비닐을 씌우고 햇빛 아래 두었더니 잎이 있는 쪽 비닐 안에만 물방울이 맺혔어요. 까닭은?', ans: '잎에서 물이 빠져나가는 증산 작용 때문', opts: shuffle(['잎에서 물이 빠져나가는 증산 작용 때문', '비닐이 물을 만들어서', '흙이 마르지 않아서']), tip: '두 모종의 차이는 "잎"뿐이에요.' },
        { fig: fig.iodine, ask: '빛을 받은 잎만 청람색으로 변했어요. 이것으로 알 수 있는 것은?', ans: '빛을 받은 잎에서 녹말이 만들어졌다', opts: shuffle(['빛을 받은 잎에서 녹말이 만들어졌다', '포일이 잎을 파랗게 물들였다', '가린 잎에 녹말이 더 많다']), tip: '아이오딘-아이오딘화 칼륨 용액은 녹말을 만나면 청람색이 돼요.' },
      ];
      const A = area(`<p class="gq">체험관 실험 코너. 올리비아가 찍은 결과 사진을 보고 알맞은 설명을 골라요.</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>줄기는 물의 통로, 잎은 <b>증산 작용</b>으로 물을 내보내고 <b>광합성</b>으로 양분을 만들어요. 그래서 뿌리에서 잎까지 물이 끌어 올려져요.</p></div>`; nextBtn(res); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });
    // ③ 씨가 퍼지는 방법
    const stage3 = () => new Promise(res => {
      hud('3단계 · 씨가 퍼지는 방법');
      const WAYS = ['바람에 날려서', '동물 털에 붙어서', '동물에게 먹혀서', '꼬투리가 터져서', '물에 떠서'];
      const SEEDS = shuffle([['민들레 (솜털 달린 씨)', 0], ['단풍나무 (날개 달린 씨)', 0], ['도꼬마리 (갈고리 가시)', 1], ['벚나무 (달콤한 열매)', 2], ['봉선화 (톡 터지는 꼬투리)', 3], ['연꽃 (가벼운 열매)', 4]]).slice(0, 4);
      const list = SEEDS.map(([n, k]) => ({ ask: `<b>${n}</b>의 씨는 어떻게 퍼질까요?`, ans: WAYS[k], opts: WAYS, tip: '씨나 열매의 생김새를 보면 퍼지는 방법이 보여요.' }));
      const A = area(`<p class="gq">꽃 가게 로봇의 씨앗 상자. 씨가 퍼지는 방법을 골라 도감에 적어요.</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>식물은 움직일 수 없지만, 씨와 열매의 생김새 덕분에 바람·동물·물을 타고 멀리 퍼져요.</p></div>`; nextBtn(res); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });
    // ④ 수직농장 문제 해결
    const stage4 = () => new Promise(res => {
      hud('4단계 · 수직농장 진단');
      const list = shuffle([
        { ask: '생장등이 고장 나 사흘째 꺼진 칸의 상추가 시들고 누렇게 됐어요. 가장 알맞은 까닭은?', ans: '빛이 없어 광합성으로 양분을 만들지 못해서', opts: shuffle(['빛이 없어 광합성으로 양분을 만들지 못해서', '빛이 없어 뿌리가 길어져서', '빛이 없어 꽃이 너무 많이 피어서']), tip: '잎이 양분을 만들려면 무엇이 필요했죠?' },
        { ask: '양액(물) 펌프가 멈춘 칸의 잎이 축 처졌어요. 까닭은?', ans: '뿌리가 물을 흡수하지 못하는데 잎에서는 계속 물이 빠져나가서', opts: shuffle(['뿌리가 물을 흡수하지 못하는데 잎에서는 계속 물이 빠져나가서', '잎이 녹말을 너무 많이 만들어서', '줄기가 물을 너무 많이 저장해서']), tip: '들어오는 물과 나가는 물을 생각해 봐요.' },
      ]);
      const A = area(`<p class="gq">직원: "학생, 저 칸 상추들 좀 봐 줄래요?" 도감에서 배운 것으로 진단해요.</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); flash('good', '관찰 도감 완성'); $('#bReply').innerHTML = `<div class="brep ok"><p>올리비아의 도감 마지막 줄: 「뿌리·줄기·잎은 따로 일하지 않는다. 하나가 멈추면 전부 시든다.」</p></div>`; nextBtn(res, '마치기'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 과학 6-1-3 식물의 구조와 기능</small><h1>수직농장 관찰 도감</h1><p>카드 뉴스에 넣을 사진 담당은 올리비아. 그냥 예쁜 사진 말고, 식물이 어떻게 사는지 보이는 사진으로 도감을 만들기로 했다. 리암이 옆에서 이름표를 들었다.</p>
        <ul class="rules"><li>사진에서 식물의 부분을 눌러 하는 일과 짝지어요</li><li>실험 결과를 읽고, 씨가 퍼지는 방법과 시든 까닭을 찾아요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>수직농장 관찰 도감</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playPlant()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
