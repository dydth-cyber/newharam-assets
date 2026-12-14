// 올리비아 2장 주요 퀘스트 「한낮의 그림자 기록」 (과학 6-2-1 계절의 변화)
//  ① 태양 고도 찾기·각도기 읽기  ② 하루 기록 그래프 읽기(태양 고도·그림자 길이·기온)
//  ③ 관계 정리하기  ④ 계절이 바뀌는 까닭 실험(전등과 지구본)
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const R = d => d * Math.PI / 180;

// 막대·그림자·실 그림 (태양 쪽이 오른쪽이면 그림자는 왼쪽)
function stickSvg(sunRight, labels) {
  const W = 420, Hh = 230, gy = 190, sx = 250, top = 70, sh = 150; // 막대 높이 120, 그림자 150
  const tipX = sunRight ? sx - sh : sx + sh, f = sunRight ? 1 : -1;
  const alt = Math.atan2(gy - top, sh); // 태양 고도
  const arc = (cx, cy, r, a0, a1) => { const p0 = [cx + r * Math.cos(a0), cy - r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy - r * Math.sin(a1)]; return `M${p0[0]},${p0[1]} A${r},${r} 0 0 ${a1 > a0 ? 0 : 1} ${p1[0]},${p1[1]}`; };
  // 각 ㄱ: 그림자 끝(땅과 실 사이)
  const aTip = sunRight ? [0, alt] : [Math.PI, Math.PI - alt];
  // 각 ㄴ: 막대 꼭대기(막대와 실 사이)
  const aTop = sunRight ? [-Math.PI / 2, -Math.PI / 2 - (Math.PI / 2 - alt)] : [-Math.PI / 2, -Math.PI / 2 + (Math.PI / 2 - alt)];
  // 각 ㄷ: 막대 밑(막대와 땅 사이, 직각)
  const aBase = sunRight ? [Math.PI / 2, Math.PI] : [0, Math.PI / 2];
  const mid = (a) => (a[0] + a[1]) / 2;
  const lab = (cx, cy, r, a, t) => `<text x="${cx + r * Math.cos(mid(a))}" y="${cy - r * Math.sin(mid(a)) + 6}" class="shl">${t}</text>`;
  return `<svg viewBox="0 0 ${W} ${Hh}" class="shsvg">
    <circle cx="${sunRight ? 392 : 28}" cy="28" r="18" fill="#ffca28"/>
    <line x1="${sunRight ? 380 : 40}" y1="36" x2="${tipX + f * 18}" y2="${gy - 18 * Math.tan(alt)}" stroke="#ffca28" stroke-width="2" stroke-dasharray="6 6"/>
    <rect x="0" y="${gy}" width="${W}" height="${Hh - gy}" fill="#d7c29a"/>
    <line x1="${Math.min(sx, tipX)}" y1="${gy + 1}" x2="${Math.max(sx, tipX)}" y2="${gy + 1}" stroke="#4e4a47" stroke-width="9"/>
    <line x1="${sx}" y1="${gy}" x2="${sx}" y2="${top}" stroke="#6d4c41" stroke-width="7"/>
    <line x1="${sx}" y1="${top}" x2="${tipX}" y2="${gy}" stroke="#e53935" stroke-width="2.5"/>
    <g fill="none" stroke-width="3">
      <path d="${arc(tipX, gy, 34, aTip[0], aTip[1])}" stroke="#1e88e5"/>
      <path d="${arc(sx, top, 30, aTop[0], aTop[1])}" stroke="#8e24aa"/>
      <path d="${arc(sx, gy, 22, aBase[0], aBase[1])}" stroke="#2e7d32"/>
    </g>
    ${lab(tipX, gy, 54, aTip, labels[0])}${lab(sx, top, 50, aTop, labels[1])}${lab(sx, gy, 40, aBase, labels[2])}
    <text x="${sx + (sunRight ? 10 : -10)}" y="${top + 60}" class="shs" text-anchor="${sunRight ? 'start' : 'end'}">막대</text>
    <text x="${(sx + tipX) / 2}" y="${gy + 28}" class="shs" text-anchor="middle">그림자</text>
    <text x="${(sx + tipX) / 2 + f * 22}" y="${(top + gy) / 2 - 8}" class="shs" text-anchor="middle" fill="#c62828">실</text>
  </svg>`;
}
// 각도기 (가운데 아래가 꼭짓점, 바늘 θ)
function protractorSvg(theta, fromRight) {
  const cx = 210, cy = 200, r = 170; let s = '';
  for (let a = 0; a <= 180; a += 10) {
    const t = R(a), x1 = cx + Math.cos(t) * r, y1 = cy - Math.sin(t) * r, x2 = cx + Math.cos(t) * (r - (a % 30 ? 10 : 18)), y2 = cy - Math.sin(t) * (r - (a % 30 ? 10 : 18));
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#37474f" stroke-width="${a % 30 ? 1.5 : 2.5}"/>`;
    if (a % 30 === 0) { s += `<text x="${cx + Math.cos(t) * (r - 34)}" y="${cy - Math.sin(t) * (r - 34) + 5}" class="pto">${a}</text><text x="${cx + Math.cos(t) * (r - 58)}" y="${cy - Math.sin(t) * (r - 58) + 5}" class="pti">${180 - a}</text>`; }
  }
  const t = R(fromRight ? theta : 180 - theta);
  return `<svg viewBox="0 0 420 230" class="shsvg"><path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy} Z" fill="#e3f2fd" stroke="#1565c0" stroke-width="2"/>${s}
    <line x1="${cx - r - 10}" y1="${cy}" x2="${cx + r + 10}" y2="${cy}" stroke="#4e4a47" stroke-width="4"/>
    <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(t) * (r + 6)}" y2="${cy - Math.sin(t) * (r + 6)}" stroke="#e53935" stroke-width="3"/>
    <circle cx="${cx}" cy="${cy}" r="5" fill="#1565c0"/><text x="${fromRight ? cx + r - 6 : cx - r + 6}" y="${cy + 22}" class="shs" text-anchor="middle">땅(그림자 쪽)</text></svg>`;
}
// 하루 기록 그래프
function dayGraph(T, ALT, TEMP) {
  const W = 440, H = 220, x0 = 46, x1 = 410, y0 = 186, y1 = 18;
  const X = i => x0 + (x1 - x0) * i / (T.length - 1);
  const YA = v => y0 - (v - 20) / (70 - 20) * (y0 - y1), YT = v => y0 - (v - 24) / (38 - 24) * (y0 - y1);
  const line = (vals, Y, c) => `<polyline points="${vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="3"/>` + vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="${c}"/>`).join('');
  let grid = ''; for (let k = 0; k <= 5; k++) { const y = y0 - (y0 - y1) * k / 5; grid += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#ddd"/><text x="${x0 - 6}" y="${y + 4}" class="gax" text-anchor="end" fill="#e65100">${20 + k * 10}°</text><text x="${x1 + 4}" y="${y + 4}" class="gax" fill="#c62828">${(24 + k * 14 / 5).toFixed(0)}℃</text>`; }
  return `<svg viewBox="0 0 ${W} ${H + 24}" class="shsvg">${grid}${T.map((t, i) => `<text x="${X(i)}" y="${H - 14}" class="gax" text-anchor="middle">${t}</text>`).join('')}
    ${line(ALT, YA, '#fb8c00')}${line(TEMP, YT, '#e53935')}
    <rect x="60" y="${H + 4}" width="14" height="6" fill="#fb8c00"/><text x="80" y="${H + 12}" class="gax">태양 고도(°)</text><rect x="200" y="${H + 4}" width="14" height="6" fill="#e53935"/><text x="220" y="${H + 12}" class="gax">기온(℃)</text></svg>`;
}
// 전등과 지구본 (위에서 본 모습, 자전축은 늘 같은 쪽으로 기울어 있음)
function orbitSvg(tiltRight, labels) {
  const cx = 210, cy = 125, rx = 150, ry = 78, pos = [[cx - rx, cy], [cx, cy - ry], [cx + rx, cy], [cx, cy + ry]];
  const dx = tiltRight ? 16 : -16;
  return `<svg viewBox="0 0 420 272" class="shsvg"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#90a4ae" stroke-dasharray="5 6" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="20" fill="#ffca28"/><text x="${cx}" y="${cy + 40}" class="shs" text-anchor="middle">전등(태양)</text>
    ${pos.map(([x, y], i) => `<g class="orb" data-i="${i}"><circle cx="${x}" cy="${y}" r="24" fill="#4fc3f7" stroke="#0277bd" stroke-width="2"/><line x1="${x - dx * 1.9}" y1="${y + 36}" x2="${x + dx * 1.9}" y2="${y - 36}" stroke="#c62828" stroke-width="3"/><circle cx="${x + dx * 1.9}" cy="${y - 36}" r="4" fill="#c62828"/><text x="${x + (i === 0 ? -34 : i === 2 ? 34 : 34)}" y="${y + 6}" class="shl" text-anchor="middle">${labels[i]}</text></g>`).join('')}
    <text x="10" y="264" class="gax">빨간 선: 자전축 (점이 북극 쪽) · 공전하는 동안 축이 늘 같은 쪽으로 기울어 있어요</text></svg>`;
}

export function playShadow() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">한낮의 그림자 기록</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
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

    // 하나만 고르는 문제 묶음 (보기 버튼)
    const choose = (el, list, onAll) => {
      let left = list.length;
      el.querySelectorAll('.ppcard').forEach(card => card.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (card.classList.contains('done')) return; const q = list[+card.dataset.i];
        if (b.dataset.v === q.ans) { sfx('good'); card.classList.add('done'); b.classList.add('hit'); if (--left === 0) onAll(); }
        else { nope(b); miss(q.bad || '다시 살펴봐요', q.tip); }
      }));
      return () => el.querySelectorAll('.ppcard:not(.done)').forEach(card => [...card.querySelectorAll('.ppo')].find(b => b.dataset.v === list[+card.dataset.i].ans).click());
    };
    const cardsHtml = list => `<div class="ppcards">${list.map((q, i) => `<div class="ppcard" data-i="${i}"><p>${q.ask}</p><div class="ppopts">${q.opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div></div>`).join('')}</div>`;

    // ① 태양 고도 찾기 + 각도기 읽기
    const stage1 = () => new Promise(res => {
      hud('1단계 · 태양 고도 재기');
      const sunRight = Math.random() < 0.5, L = shuffle(['ㄱ', 'ㄴ', 'ㄷ']);
      const A = area(`<p class="gq">12시 30분, 큰길 인도. 리암이 화분에 막대를 똑바로 세우고, 막대 꼭대기와 그림자 끝을 <b style="color:#c62828">실</b>로 이었다. <b>태양 고도</b>는 어느 각일까요?</p>
        ${stickSvg(sunRight, L)}<div class="ppopts shpick">${['ㄱ', 'ㄴ', 'ㄷ'].map(t => `<button class="ppo" data-v="${t}">각 ${t}</button>`).join('')}</div><div id="bReply"></div>`);
      let ok = false;
      const stepB = () => {
        const theta = pick([35, 40, 50, 55, 65, 70]), fromRight = sunRight;
        const opts = shuffle([...new Set([theta, 180 - theta, 90 - theta, theta + 10])].map(v => v + '°'));
        A.querySelector('#bReply').innerHTML = `<div class="brep ok"><p>맞아요. 태양 고도는 <b>태양이 땅과 이루는 각</b>이라서, 그림자 끝에서 <b>땅과 실이 이루는 각</b>을 재요.</p></div>
          <p class="gq">이제 그림자 끝에 각도기를 대었어요. 바늘(실)이 가리키는 태양 고도는 몇 도일까요? <small>(땅에서부터 0°로 시작하는 눈금을 읽어요)</small></p>${protractorSvg(theta, fromRight)}
          <div class="ppopts shpick2">${opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div><div id="bReply2"></div>`;
        A.querySelectorAll('.shpick2 .ppo').forEach(b => b.onclick = () => {
          if (A.dataset.b) return;
          if (b.dataset.v === theta + '°') { A.dataset.b = 1; sfx('good'); b.classList.add('hit'); done++; hud(); A.querySelector('#bReply2').innerHTML = `<div class="brep ok"><p>태양 고도 <b>${theta}°</b>. 올리비아가 수첩에 적었다: 「12:30 · 태양 고도 ${theta}° · 그림자 가장 짧음」</p></div><div class="gbtns"><button class="btn" id="bNext">다음</button></div>`; A.querySelector('#bNext').onclick = () => res(); setTimeout(() => A.querySelector('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
          else { nope(b); mistakes++; hud(); sfx('bad'); flash('bad', '눈금을 다시 읽어 봐요'); A.querySelector('#bReply2').innerHTML = `<div class="brep meh"><p>각도기에는 눈금이 두 줄 있어요. <b>땅(그림자 쪽)에서 0°로 시작하는 줄</b>을 따라 바늘까지 세어요.</p></div>`; }
        });
        setTimeout(() => A.querySelector('.shpick2')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
        window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); [...A.querySelectorAll('.shpick2 .ppo')].find(b => b.dataset.v === theta + '°').click(); } };
      };
      A.querySelectorAll('.shpick .ppo').forEach(b => b.onclick = () => {
        if (ok) return;
        if (b.dataset.v === L[0]) { ok = true; sfx('good'); b.classList.add('hit'); stepB(); }
        else { nope(b); miss('태양 고도가 아니에요', b.dataset.v === L[2] ? '그건 막대와 땅이 이루는 직각(90°)이에요. 태양 빛(실)이 <b>땅</b>과 이루는 각을 찾아봐요.' : '그건 막대와 실이 이루는 각이에요. 태양 고도는 태양 빛(실)이 <b>땅</b>과 이루는 각이에요.'); }
      });
      window.__MGB = { solve: () => { if (!ok) [...A.querySelectorAll('.shpick .ppo')].find(b => b.dataset.v === L[0]).click(); } };
    });

    // ② 하루 기록 그래프
    const stage2 = () => new Promise(res => {
      hud('2단계 · 하루 기록 읽기');
      const T = ['9:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30'];
      const j = () => Math.round(Math.random() * 2 - 1);
      const ALT = [40, 52, 61, 65, 61, 52, 40].map((v, i) => i === 3 ? v : v + j());
      const peakT = pick([4, 5]);
      const TEMP = [27, 29, 31, 32.5, 34, 34.5, 33].map(v => v);
      if (peakT === 4) { TEMP[4] = 34.5; TEMP[5] = 34; }
      const SH = ALT.map(a => Math.round(20 / Math.tan(R(a)) * 10) / 10);
      const A = area(`<p class="gq">올리비아가 한 시간마다 같은 막대(20 cm)를 찍고 잰 기록이에요. 그래프와 표를 보고 답해요.</p>${dayGraph(T, ALT, TEMP)}
        <div class="shtable"><table><tr><th>시각</th>${T.map(t => `<td>${t}</td>`).join('')}</tr><tr><th>그림자(cm)</th>${SH.map(v => `<td>${v}</td>`).join('')}</tr></table></div>
        <div id="bQs"></div><div id="bReply"></div>`);
      const list = [
        { ask: '태양 고도가 가장 높은 시각은?', ans: T[3], opts: T.slice(1, 6), tip: '주황색 선(태양 고도)의 꼭대기를 찾아봐요.' },
        { ask: '그림자 길이가 가장 짧은 시각은?', ans: T[3], opts: T.slice(1, 6), tip: '표의 그림자 길이에서 가장 작은 수를 찾아봐요. 태양이 높을수록 그림자는 짧아요.' },
        { ask: '기온이 가장 높은 시각은?', ans: T[peakT], opts: T.slice(1, 6), tip: '빨간 선(기온)의 꼭대기를 찾아봐요. 태양 고도가 가장 높은 때와 같을까요?' },
      ];
      const Q = A.querySelector('#bQs'); Q.innerHTML = cardsHtml(list);
      const solve = choose(Q, list, () => { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>태양이 <b>정남쪽</b>에 와서 가장 높이 뜬 때(태양의 <b>남중</b>)에 그림자가 가장 짧아요. 그런데 기온은 그보다 <b>1~2시간쯤 뒤</b>에 가장 높아요. 햇빛이 땅을 데우고, 데워진 땅이 공기를 데우는 데 시간이 걸리거든요.</p></div>`; nextBtn(res); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });

    // ③ 관계 정리
    const stage3 = () => new Promise(res => {
      hud('3단계 · 관계 정리하기');
      const list = shuffle([
        { ask: '태양 고도가 높아지면 그림자 길이는…', ans: '짧아진다', opts: ['짧아진다', '길어진다'], tip: '한낮에 그림자가 발밑으로 모였던 것을 떠올려 봐요.' },
        { ask: '태양 고도가 높아지면 기온은 대체로…', ans: '높아진다', opts: ['높아진다', '낮아진다'], tip: '아침보다 한낮이 더 더웠죠.' },
        { ask: '하루 중 기온이 가장 높은 때는 태양 고도가 가장 높은 때보다…', ans: '1~2시간쯤 뒤', opts: ['1~2시간쯤 뒤', '1~2시간쯤 앞'], tip: '땅이 데워지고, 그다음 공기가 데워져요.' },
        { ask: '태양이 정남쪽에 와서 하루 중 가장 높이 뜬 것을 무엇이라고 할까요?', ans: '태양의 남중', opts: ['태양의 남중', '해돋이', '일식'], tip: '남쪽(남)에 가운데(중)로 온다는 말이에요.' },
      ]);
      const A = area(`<p class="gq">지도 뒷면에 오늘 알게 된 것을 정리해요. 알맞은 말을 골라요.</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>올리비아의 메모: 「태양이 높다 → 그림자는 짧다, 땅은 뜨겁다. <b>그늘이 가장 작아지는 시간에 가장 더워진다.</b> 우리 동네 그늘 지도도 만들어야겠다.」</p></div>`; nextBtn(res); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    });

    // ④ 계절이 바뀌는 까닭
    const stage4 = () => new Promise(res => {
      hud('4단계 · 계절이 바뀌는 까닭');
      const tiltRight = Math.random() < 0.5, L = ['가', '나', '다', '라'];
      const summer = tiltRight ? 0 : 2; // 북극이 전등 쪽으로 기울어진 자리
      const A = area(`<p class="gq">리암: "이 더위는 왜 여름에만 올까?" 과학 시간 실험을 떠올려요. 전등 둘레로 지구본을 돌렸어요. <b>북반구가 여름</b>인 자리는 어디일까요?</p>
        ${orbitSvg(tiltRight, L)}<div class="ppopts shpick">${L.map((t, i) => `<button class="ppo" data-v="${i}">${t}</button>`).join('')}</div><div id="bReply"></div>`);
      let ok = false;
      const part2 = () => {
        const q = [{ ask: '자전축을 기울이지 않고 똑바로 세운 채 지구본을 돌리면?', ans: '어느 자리에서나 남중 고도가 같아 계절 변화가 생기지 않는다', opts: shuffle(['어느 자리에서나 남중 고도가 같아 계절 변화가 생기지 않는다', '여름이 더 길어진다', '하루에도 계절이 네 번 바뀐다']), tip: '계절은 축이 기울어진 채 돌 때 남중 고도가 달라져서 생겨요.' }];
        $('#bReply').innerHTML = `<div class="brep ok"><p>맞아요. <b>북극 쪽이 전등을 향해 기운 자리</b>에서는 북반구의 태양 남중 고도가 높아져 여름이 돼요.</p></div>${cardsHtml(q)}<div id="bReply2"></div>`;
        const box = $('#bReply');
        const solve = choose(box, q, () => { done++; hud(); flash('good', '그림자 기록 완성'); box.querySelector('#bReply2').innerHTML = `<div class="brep ok"><p>지구의 <b>자전축이 기울어진 채</b> 태양 둘레를 공전하기 때문에 계절마다 태양의 남중 고도·낮의 길이·기온이 달라져요.</p></div><div class="gbtns"><button class="btn" id="bNext">마치기</button></div>`; box.querySelector('#bNext').onclick = () => res(); setTimeout(() => box.querySelector('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); });
        window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
      };
      const pickPos = i => {
        if (ok) return; const b = A.querySelector(`.shpick .ppo[data-v="${i}"]`);
        if (i === summer) { ok = true; sfx('good'); b.classList.add('hit'); part2(); }
        else { nope(b); miss('여름 자리가 아니에요', '빨간 축의 <b>점(북극)</b>이 전등 쪽으로 기울어진 자리를 찾아봐요. 반대쪽으로 기울면 북반구는 겨울이에요.'); }
      };
      A.querySelectorAll('.shpick .ppo').forEach(b => b.onclick = () => pickPos(+b.dataset.v));
      A.querySelectorAll('.orb').forEach(g => g.onclick = () => pickPos(+g.dataset.i));
      window.__MGB = { solve: () => { if (!ok) pickPos(summer); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 과학 6-2-1 계절의 변화</small><h1>한낮의 그림자 기록</h1><p>12시 30분. 그늘이 가장 작아지는 시간. 올리비아는 지도에 「그늘 지도」를 넣기로 했다. 리암이 막대와 실을 들고 왔다. "재 보자. 해가 얼마나 높은지."</p>
        <ul class="rules"><li>막대·그림자·실로 태양 고도를 찾고, 하루 기록 그래프를 읽어요</li><li>태양 고도·그림자 길이·기온의 관계와 계절이 바뀌는 까닭을 정리해요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>한낮의 그림자 기록</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playShadow()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
