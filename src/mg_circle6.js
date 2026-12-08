import { setGate, applyGate } from './arcade.js';
// 리암 6장 주요 퀘스트 (수학 6-2-5 원의 둘레와 넓이) — 갈림길마다 다른 모습
//  area  : 이송차 사고 현장 · 원형 위험 구역의 넓이로 대피 범위 정하기
//  gate  : 넥서스 회수 센터 입구 · 원형 순찰 경로 길이(원주)로 친구 로봇에게 신호 보낼 때 찾기
//  wheel : 침수된 골목 · 부서진 자전거 바퀴를 굴려 거리 재며 올리비아에게 가기
import { h, esc, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => String(Math.round(n * 1000) / 1000);

// 그림: label이 '지름 …'이면 지름 전체(원을 가로지르는 선), '반지름 …'이면 중심에서 원까지 선을 그림. note는 그림 아래 기억할 정보.
function circleSvg({ r = 70, label = '', dots = [], wheel = false, ring = false, note = [] }) {
  const cx = 110, cy = 88, isD = label.startsWith('지름'), isR = label.startsWith('반지름');
  const spokes = wheel ? Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="#90a4ae" stroke-width="2"/>`; }).join('') : '';
  const x1 = isD ? cx - r : cx, x2 = cx + r;
  const dim = (isD || isR) ? `<line x1="${x1}" y1="${cy}" x2="${x2}" y2="${cy}" stroke="#ffd54f" stroke-width="3.5"/><circle cx="${x1}" cy="${cy}" r="3.5" fill="#ffd54f"/><circle cx="${x2}" cy="${cy}" r="3.5" fill="#ffd54f"/>
    <text x="${(x1 + x2) / 2}" y="${cy - 8}" fill="#ffd54f" font-size="17" text-anchor="middle" font-weight="900" stroke="#10202c" stroke-width="3" paint-order="stroke">${esc(label)}</text>` : (label ? `<text x="${cx}" y="${cy + 5}" fill="#ffd54f" font-size="14" text-anchor="middle" font-weight="900">${esc(label)}</text>` : '');
  const notes = note.length ? `<ul class="c6note">${note.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  const H = cy + r + 12;
  return `<div class="c6fig"><svg class="c6svg" viewBox="0 0 220 ${H}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${ring || wheel ? 'none' : 'rgba(255,82,82,.18)'}" stroke="${wheel ? '#263238' : '#ff8a80'}" stroke-width="${wheel ? 9 : 3}" ${ring ? 'stroke-dasharray="6 5"' : ''}/>${spokes}
    <circle cx="${cx}" cy="${cy}" r="3.5" fill="#fff"/>${dim}
    ${dots.map(dt => `<g><circle cx="${cx + dt.x}" cy="${cy + dt.y}" r="7" fill="${dt.c || '#4fc3f7'}" stroke="#fff" stroke-width="2"/><text x="${cx + dt.x + (dt.x >= 0 ? 12 : -12)}" y="${cy + dt.y + 4}" fill="#fff" font-size="11" text-anchor="${dt.x >= 0 ? 'start' : 'end'}" font-weight="800">${esc(dt.t)}</text></g>`).join('')}</svg>${notes}</div>`;
}

function build(variant) {
  if (variant === 'area') {
    const r = pickOne([2, 3, 4]); const A = r * r * 3.14; const k = pickOne([2, 3]);
    const vils = shuffle([['풀잎 마을', r * 0.5, 1], ['둑방 마을', r - 0.2, 1], ['느티 마을', r, 1], ['언덕 마을', r + 0.4, 0], ['강 건너 마을', r + 2, 0]]);
    return { title: '원형 위험 구역', sub: '이송차 사고 현장 · 대피 범위 정하기', intro: `뒤집힌 이송차의 배터리에서 연기가 난다. 운전사가 말한다. "본부 규칙은 <b>사고 지점에서 반지름 ${r} km</b> 안은 모두 대피예요. 넓이를 알아야 구조대를 몇 팀 보낼지 정해요."`,
      steps: [
        { kind: 'mc', stage: '1단계 · 원의 넓이 구하는 식', svg: circleSvg({ label: `반지름 ${r} km` }), q: '원의 넓이를 구하는 식은?', opts: [['(반지름) × (반지름) × (원주율)', 1, '원을 잘게 잘라 붙이면 가로가 원주의 반, 세로가 반지름인 직사각형이 돼. 그래서 반지름 × 반지름 × 원주율이야.'], ['(지름) × (원주율)', 0, '그건 원의 둘레(원주)를 구하는 식이야.'], ['(반지름) × 2 × (원주율)', 0, '반지름 × 2는 지름이니까, 이것도 원주를 구하는 식이야.']] },
        { kind: 'num', stage: '2단계 · 위험 구역의 넓이', svg: circleSvg({ label: `반지름 ${r} km` }), q: `반지름 ${r} km인 원형 위험 구역의 넓이는 몇 km²일까요? (원주율 3.14)`, ans: A, unit: 'km²', hint: `${r} × ${r} × 3.14`, ok: `${r} × ${r} × 3.14 = ${fmt(A)} (km²). 구조대 배치표에 적었어.` },
        { kind: 'num', stage: '3단계 · 바람이 세지면', svg: circleSvg({ r: 70, label: `반지름 ${r * k} km`, note: [`처음 반지름 ${r} km → ${r * k} km (${k}배)`] }), q: `바람 때문에 연기가 퍼져 위험 구역의 반지름이 ${k}배(${r * k} km)가 되었어요. 넓이는 처음의 몇 배가 될까요?`, ans: k * k, unit: '배', hint: `넓이 = 반지름 × 반지름 × 3.14 → 반지름이 ${k}배면 ${k} × ${k}배`, ok: `반지름이 ${k}배면 넓이는 ${k} × ${k} = ${k * k}배. 둘레는 ${k}배지만, 넓이는 훨씬 빨리 커져.` },
        { kind: 'pick', stage: '4단계 · 대피할 마을 고르기', svg: circleSvg({ label: `반지름 ${r} km`, note: ['원 안이나 원 위는 대피'] }), q: `처음 위험 구역(반지름 ${r} km) <b>안에 있는</b> 마을을 모두 고르세요. 경계선 위도 대피해요.`, items: vils.map(([n, dkm, ok]) => ({ t: `${n} · 사고 지점에서 ${fmt(dkm)} km`, ok })), why: '사고 지점에서의 거리가 반지름보다 짧거나 같으면 원 안(또는 원 위)이에요.' },
      ] };
  }
  if (variant === 'gate') {
    const dm = 8; const C = dm * 3.14; const v = 3.14; const T = C / v;
    return { title: '원형 순찰 경로', sub: '넥서스 회수 센터 입구 · 친구 로봇에게 신호 보내기', intro: `스캐너 게이트 둘레를 경비 드론이 빙글빙글 돈다. 바닥의 원형 순찰선은 <b>지름 ${dm} m</b>. 줄 맞은편에는 옛 동료 로봇 B-3이 서 있다. 드론이 등을 보일 때만 신호를 보낼 수 있다.`,
      steps: [
        { kind: 'mc', stage: '1단계 · 원주 구하는 식', svg: circleSvg({ ring: true, label: `지름 ${dm} m`, r: 70 }), q: '원의 둘레(원주)를 구하는 식은?', opts: [['(지름) × (원주율)', 1, '원주는 지름의 약 3.14배야. 원의 크기가 달라도 이 비율은 늘 같아.'], ['(반지름) × (원주율)', 0, '반지름이면 × 2를 더 해야 해. 지름 × 원주율 = 반지름 × 2 × 원주율.'], ['(반지름) × (반지름) × (원주율)', 0, '그건 원의 넓이를 구하는 식이야.']] },
        { kind: 'num', stage: '2단계 · 순찰 경로 한 바퀴', svg: circleSvg({ ring: true, label: `지름 ${dm} m`, r: 70 }), q: `지름 ${dm} m인 순찰 경로를 한 바퀴 돌면 몇 m일까요? (원주율 3.14)`, ans: C, unit: 'm', hint: `${dm} × 3.14`, ok: `${dm} × 3.14 = ${fmt(C)} (m).` },
        { kind: 'num', stage: '3단계 · 한 바퀴에 걸리는 시간', svg: circleSvg({ ring: true, label: `지름 ${dm} m`, r: 70, dots: [{ x: 0, y: -70, t: '드론', c: '#ff5252' }], note: [`한 바퀴(원주) ${fmt(C)} m`, '1초에 3.14 m'] }), q: `경비 드론은 1초에 3.14 m씩 일정하게 움직여요. 한 바퀴 도는 데 몇 초 걸릴까요?`, ans: T, unit: '초', hint: `${fmt(C)} ÷ 3.14`, ok: `${fmt(C)} ÷ 3.14 = ${fmt(T)} (초). 드론은 ${fmt(T)}초마다 같은 자리로 돌아와.` },
        { kind: 'num', stage: '4단계 · 신호 보낼 시간', svg: circleSvg({ ring: true, label: `지름 ${dm} m`, r: 70, dots: [{ x: 0, y: -70, t: '리암', c: '#4fc3f7' }, { x: 0, y: 70, t: 'B-3', c: '#ffd54f' }], note: [`한 바퀴 ${fmt(C)} m · 한 바퀴 ${fmt(T)}초`, '1초에 3.14 m'] }), q: `B-3은 순찰 경로의 정반대편(반 바퀴)에 있어요. 드론이 리암 앞을 지난 뒤 B-3 앞에 닿을 때까지 몇 초일까요? 그동안만 신호를 보낼 수 있어요.`, ans: T / 2, unit: '초', hint: `반 바퀴 = ${fmt(C)} ÷ 2 m → 1초에 3.14 m`, ok: `반 바퀴는 ${fmt(C / 2)} m, ÷ 3.14 = ${fmt(T / 2)}초. 그 ${fmt(T / 2)}초 동안 "기억해. 나는 리암이야." 신호를 보냈다.` },
      ] };
  }
  const dcm = pickOne([50, 60, 70]); const C = dcm * 3.14; const n = pickOne([30, 40, 50]); const D = C * n / 100; const m = pickOne([20, 25]); const R = C * m / 100;
  return { title: '자전거 바퀴로 길 재기', sub: '침수된 옛 주거구역 골목 · 올리비아에게 가는 길', intro: `물에 잠긴 골목에 바퀴 하나가 휜 자전거가 쓰러져 있다. 휴대폰 지도는 꺼졌다. 올리비아의 마지막 메시지: <b>"토니 수리점 쪽 골목, 전봇대 앞"</b>. 리암은 멀쩡한 바퀴(지름 ${dcm} cm)를 굴려 거리를 재기로 한다.`,
    steps: [
      { kind: 'mc', stage: '1단계 · 바퀴 한 바퀴', svg: circleSvg({ wheel: true, label: `지름 ${dcm} cm`, r: 62 }), q: '바퀴가 미끄러지지 않고 한 바퀴 굴러가면, 앞으로 간 거리는 무엇과 같을까요?', opts: [['바퀴의 원주(둘레)', 1, '바퀴 둘레가 땅에 한 번 다 닿으면서 굴러가니까, 한 바퀴 = 원주만큼 가.'], ['바퀴의 지름', 0, '지름보다 훨씬 더 가. 바퀴 둘레가 전부 땅에 닿거든.'], ['바퀴의 넓이', 0, '넓이는 거리가 아니야. 땅에 닿는 건 둘레야.']] },
      { kind: 'num', stage: '2단계 · 한 바퀴에 가는 거리', svg: circleSvg({ wheel: true, label: `지름 ${dcm} cm`, r: 62 }), q: `지름 ${dcm} cm인 바퀴가 한 바퀴 구르면 몇 cm 갈까요? (원주율 3.14)`, ans: C, unit: 'cm', hint: `${dcm} × 3.14`, ok: `${dcm} × 3.14 = ${fmt(C)} (cm).` },
      { kind: 'num', stage: '3단계 · 굴린 거리', svg: circleSvg({ wheel: true, label: `지름 ${dcm} cm`, r: 62, note: [`한 바퀴 = 원주 ${fmt(C)} cm`, `${n}바퀴 굴림 · 100 cm = 1 m`] }), q: `전봇대 하나를 지날 때까지 바퀴가 ${n}바퀴 굴렀어요. 몇 m를 왔을까요?`, ans: D, unit: 'm', hint: `${fmt(C)} cm × ${n} = ? cm → 100 cm = 1 m`, ok: `${fmt(C)} × ${n} = ${fmt(C * n)} cm = ${fmt(D)} m.` },
      { kind: 'num', stage: '4단계 · 남은 거리', svg: circleSvg({ wheel: true, label: `지름 ${dcm} cm`, r: 62, note: [`한 바퀴 = 원주 ${fmt(C)} cm`, `남은 거리 ${fmt(R)} m`] }), q: `지도 기억으로는 올리비아가 있는 전봇대까지 ${fmt(R)} m 남았어요. 바퀴를 몇 바퀴 더 굴리면 될까요?`, ans: m, unit: '바퀴', hint: `${fmt(R)} m = ${fmt(R * 100)} cm → ÷ ${fmt(C)}`, ok: `${fmt(R * 100)} ÷ ${fmt(C)} = ${m}바퀴. …${m}바퀴째, 손전등 불빛이 보였다.` },
    ] };
}

export function playCircle6(variant = 'area') {
  return new Promise(resolve => {
    const Q = build(variant);
    const wrap = h('div', 'mg mgg mgb mgc mga mg6'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">${esc(Q.title)}</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = Q.steps.length;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const good = () => { sfx('good'); flash('good', '좋아요'); };
    const bad = t => { mistakes++; sfx('bad'); flash('bad', t || '다시 생각해요'); };
    const reply = (ok, text, onNext) => { $('#bReply').innerHTML = `<div class="brep ${ok ? 'ok' : 'meh'}"><p>${text}</p></div><div class="gbtns"><button class="btn" id="bNext">${ok ? '다음' : '다시 해 보기'}</button></div>`; $('#bNext').onclick = () => { sfx('tick'); onNext(); }; };

    const mc = st => new Promise(res => {
      hud(st.stage); const order = shuffle(st.opts.map(([t, v, re]) => ({ t, v, re })));
      const A = area(`<div class="gcard bcard c6row">${st.svg || ''}<div class="c6main"><p class="gq2">${st.q}</p><div class="opts">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div></div>`);
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const o = order[+b.dataset.i]; if (o.v) good(); else bad(); hud(); A.querySelector('.opts').style.display = 'none';
        reply(!!o.v, esc(o.re), () => { if (o.v) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; b.disabled = true; b.classList.add('used'); } });
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v)}"]`).click(); } };
    });
    const num = st => new Promise(res => {
      hud(st.stage);
      const A = area(`<div class="gcard bcard c6row">${st.svg || ''}<div class="c6main"><p class="gq2">${st.q}</p><div class="c6in"><input id="nIn" inputmode="decimal" autocomplete="off" placeholder="답"><span>${esc(st.unit)}</span><button class="btn" id="nOk" disabled>확인</button></div><p class="ghint" id="nHint"></p><div id="bReply"></div></div></div>`);
      const inp = $('#nIn'), okB = $('#nOk'); let tries = 0;
      inp.oninput = () => { okB.disabled = !inp.value.trim(); };
      inp.onkeydown = e => { if (e.key === 'Enter' && !okB.disabled) okB.click(); };
      okB.onclick = () => {
        const v = parseFloat(inp.value.replace(/,/g, '').trim());
        if (Number.isNaN(v)) { $('#nHint').textContent = '숫자로 써 주세요.'; return; }
        if (Math.abs(v - st.ans) < 0.011) { good(); hud(); inp.disabled = okB.disabled = true; reply(true, esc(st.ok), () => { done++; hud(); res(); }); }
        else { bad(); hud(); tries++; $('#nHint').innerHTML = `힌트: ${esc(st.hint)}${tries >= 2 ? ` · 답은 <b>${fmt(st.ans)}</b>이에요. 직접 써 보세요.` : ''}`; inp.select(); }
      };
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); inp.value = fmt(st.ans); okB.disabled = false; okB.click(); } };
      setTimeout(() => inp.focus(), 50);
    });
    const pickStep = st => new Promise(res => {
      hud(st.stage); const sel = new Set();
      const A = area(`<div class="gcard bcard c6row">${st.svg || ''}<div class="c6main"><p class="gq">${st.q}</p><div class="cpool ev" id="pPool"></div><div class="gbtns"><button class="btn" id="pOk" disabled>대피 명단 보내기</button></div><p class="ghint" id="pHint">다시 누르면 빠져요.</p></div></div>`);
      const draw = () => { $('#pPool').innerHTML = st.items.map((c, i) => `<button class="cpick ${sel.has(i) ? 'sel' : ''}" data-p="${i}"><div class="ccard"><b>${esc(c.t)}</b></div></button>`).join(''); $('#pOk').disabled = !sel.size;
        A.querySelectorAll('.cpick').forEach(b => b.onclick = () => { const i = +b.dataset.p; sel.has(i) ? sel.delete(i) : sel.add(i); sfx('tick'); draw(); }); };
      draw();
      $('#pOk').onclick = () => { const right = st.items.every((c, i) => !!c.ok === sel.has(i)); if (right) { good(); done++; hud(); setTimeout(res, 900); } else { bad(); hud(); $('#pHint').innerHTML = esc(st.why); } };
      window.__MGB = { solve: () => { sel.clear(); st.items.forEach((c, i) => c.ok && sel.add(i)); draw(); $('#pOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 수학 6-2-5 원의 둘레와 넓이</small><h1>${esc(Q.title)}</h1><p class="tnote2">${esc(Q.sub)}</p><p>${Q.intro}</p>
        <ul class="rules"><li>계산은 원주율 <b>3.14</b>로 해요</li><li>빈칸을 채워야 [확인]을 누를 수 있어요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      for (const st of Q.steps) { if (st.kind === 'mc') await mc(st); else if (st.kind === 'num') await num(st); else await pickStep(st); }
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>${esc(Q.title)} 완료</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playCircle6(variant)); return; }
      resolve({ stars, mistakes });
    })();
  });
}
