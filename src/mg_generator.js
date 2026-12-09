import { setGate, applyGate } from './arcade.js';
// 토니 6장 주요 퀘스트 「대피소 발전기 살리기」 (수학 6-2-2 소수의 나눗셈)
//  ① 남은 연료로 몇 시간 버틸까 (소수 ÷ 소수)
//  ② 발전기 출력으로 산소 발생기 몇 대를 돌릴 수 있을까 (소수 ÷ 소수)
//  ③ 예비 휘발유를 병에 나눠 담기 — 몫(자연수)과 남는 양(소수)
//  ④ 시동 줄 당기기 — 바늘이 초록 칸에 왔을 때 3번 당기기
import { h, sfx } from './ui.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const f1 = x => (Math.round(x * 10) / 10).toString();

export function playGenerator() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mggn'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">발전기 수리</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard gnwrap">${html}</div>`; A.scrollTop = 0; return A; };
    const gen = `<svg viewBox="0 0 220 120" width="220" class="gnsvg"><rect x="20" y="30" width="170" height="70" rx="8" fill="#f9a825"/><rect x="34" y="44" width="70" height="40" rx="4" fill="#37474f"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${40 + i * 10}" y="50" width="5" height="28" fill="#263238"/>`).join('')}<circle cx="146" cy="64" r="18" fill="#424242"/><circle cx="146" cy="64" r="7" fill="#9e9e9e"/><rect x="30" y="100" width="20" height="10" fill="#333"/><rect x="160" y="100" width="20" height="10" fill="#333"/><rect x="60" y="16" width="40" height="14" rx="3" fill="#e53935"/><text x="80" y="27" font-size="9" font-weight="800" text-anchor="middle" fill="#fff">연료</text></svg>`;
    // 숫자 문항 공통 (fields: [[label, answer, unit]])
    const numStage = (title, intro, fields, explain, hint) => new Promise(res => {
      hud(title);
      const A = area(`${gen}<p class="gq">${intro}</p><div class="gnfields">${fields.map(([l, , u], i) => `<label><span>${l}</span><input id="gn${i}" type="number" inputmode="decimal" step="0.1" placeholder="?"><em>${u}</em></label>`).join('')}</div><div class="gbtns"><button class="btn" id="gnOk">확인</button></div><div id="bReply"></div>`);
      let tries = 0;
      const ok = () => {
        const vals = fields.map((_, i) => $('#gn' + i).value); if (vals.some(v => v === '')) return;
        if (fields.every(([, a], i) => Math.abs(+vals[i] - a) < 1e-6)) { sfx('good'); flash('good', '맞아요'); done++; hud(); $('#gnOk').disabled = true; $('#bReply').innerHTML = `<div class="brep ok"><p>${explain}</p></div><div class="gbtns"><button class="btn" id="bNext">다음</button></div>`; $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
        else { mistakes++; tries++; hud(); sfx('bad'); flash('bad', '다시 계산해 봐요'); $('#bReply').innerHTML = `<div class="brep meh"><p>${tries >= 2 ? hint + ' <b>정답: ' + fields.map(([l, a, u]) => `${l} ${a}${u}`).join(', ') + '</b> — 직접 써 넣어 봐요.' : hint}</p></div>`; }
      };
      $('#gnOk').onclick = ok; A.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') ok(); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); fields.forEach(([, a], i) => $('#gn' + i).value = a); ok(); } };
    });
    // ④ 시동 줄
    const pullStage = () => new Promise(res => {
      hud('4단계 · 시동 줄 당기기');
      const A = area(`${gen}<p class="gq">초크를 닫고, 바늘이 <b style="color:#69f0ae">초록 칸</b>에 왔을 때 「줄 당기기」를 눌러요. <b>세 번</b> 성공하면 시동이 걸려요.</p>
        <div class="gnbar"><i class="gz" id="gnZone"></i><i class="gn" id="gnNeedle"></i></div><div class="gnpips"><b></b><b></b><b></b></div>
        <div class="gbtns"><button class="btn" id="gnPull">줄 당기기</button></div><div id="bReply"></div>`);
      let hits = 0, t = 0, raf = 0, zone = [0.4, 0.58], speed = 0.55, last = performance.now();
      const setZone = () => { const w = [0.3, 0.27, 0.24][hits] || 0.24, s = 0.1 + Math.random() * (0.8 - w); zone = [s, s + w]; const z = $('#gnZone'); z.style.left = s * 100 + '%'; z.style.width = w * 100 + '%'; };
      setZone();
      const pos = () => (Math.sin(t * speed * Math.PI) + 1) / 2;
      const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; const n = $('#gnNeedle'); if (n) n.style.left = pos() * 100 + '%'; raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      $('#gnPull').onpointerdown = e => {
        e.preventDefault(); if ($('#gnPull').disabled) return;
        const p = pos();
        if (p >= zone[0] - 0.04 && p <= zone[1] + 0.04) { hits++; sfx('good'); flash('good', ['부르릉…', '부르르릉…!', '시동!'][hits - 1]); A.querySelectorAll('.gnpips b')[hits - 1].classList.add('on'); speed += 0.08; if (hits >= 3) { cancelAnimationFrame(raf); done++; hud(); $('#gnPull').disabled = true; $('#bReply').innerHTML = `<div class="brep ok"><p>발전기가 힘차게 돌기 시작했다. 대피소의 불이 하나둘 다시 켜진다.</p></div><div class="gbtns"><button class="btn" id="bNext">마치기</button></div>`; $('#bNext').onclick = () => res(); } else setZone(); }
        else { sfx('bad'); flash('bad', '털털… 다시 (괜찮아요)'); }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); cancelAnimationFrame(raf); hits = 3; done++; hud(); $('#gnPull').disabled = true; $('#bReply').innerHTML = `<div class="gbtns"><button class="btn" id="bNext">마치기</button></div>`; $('#bNext').onclick = () => res(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 수학 6-2-2 소수의 나눗셈</small><h1>대피소 발전기 살리기</h1><p>자정 무렵, 대피소 발전기가 멈췄다. 의료 구역의 산소 발생기가 꺼지기 직전이다. 연료를 계산하고, 다시 시동을 건다.</p>
        <ul class="rules"><li>소수의 나눗셈으로 연료와 전력을 계산해요(두 번 틀리면 정답을 보여 줘요)</li><li>마지막엔 바늘이 초록 칸에 올 때 시동 줄을 당겨요(빗나가도 감점 없어요)</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      { const c = pick([1.2, 1.4, 1.5, 1.6, 1.8, 2.4]), hr = ri(4, 9), F = Math.round(c * hr * 10) / 10;
        await numStage('1단계 · 연료는 몇 시간?', `연료 통에 휘발유가 <b>${f1(F)} L</b> 남았어요. 이 발전기는 1시간에 <b>${f1(c)} L</b>씩 써요. 몇 시간 동안 돌릴 수 있을까요?`, [['', hr, '시간']], `${f1(F)} ÷ ${f1(c)} = ${hr}. 나누는 수와 나뉘는 수의 소수점을 똑같이 옮겨 ${Math.round(F * 10)} ÷ ${Math.round(c * 10)}으로 계산해요.`, '두 수에 똑같이 10을 곱해 자연수의 나눗셈으로 바꿔 봐요.'); }
      { const u = pick([0.25, 0.45, 0.35, 0.6, 0.75]), n = ri(4, 9), P = Math.round(u * n * 100) / 100;
        await numStage('2단계 · 산소 발생기 몇 대?', `발전기가 의료 구역에 줄 수 있는 전력은 <b>${P} kW</b>예요. 산소 발생기 한 대는 <b>${u} kW</b>를 써요. 몇 대까지 돌릴 수 있을까요?`, [['', n, '대']], `${P} ÷ ${u} = ${n}. 소수 두 자리 수는 100을 곱해 ${Math.round(P * 100)} ÷ ${Math.round(u * 100)}으로 생각해요.`, '두 수에 똑같이 100을 곱해 봐요.'); }
      { const b = pick([1.5, 2, 2.5, 3]), q = ri(5, 9), r = pick([0.4, 0.5, 0.7, 0.8, 1.1, 1.2].filter(x => x < b)), T = Math.round((b * q + r) * 10) / 10;
        await numStage('3단계 · 예비 연료 나눠 담기', `구조대가 가져온 예비 휘발유 <b>${f1(T)} L</b>를 <b>${b} L</b>짜리 병에 가득 나눠 담아요. 몇 병이 되고, 몇 L가 남을까요?`, [['병 수', q, '병'], ['남는 양', r, 'L']], `${f1(T)} ÷ ${b} = ${q} … ${f1(r)}. 몫은 자연수까지 구하고, 남는 양은 소수점을 원래 자리에 맞춰 써요. (${b} × ${q} + ${f1(r)} = ${f1(T)})`, '몫은 자연수까지! 확인: 나누는 수 × 몫 + 나머지 = 나뉘는 수.'); }
      await pullStage();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>대피소 발전기 살리기</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playGenerator()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
