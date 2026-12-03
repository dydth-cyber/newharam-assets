// 복습 문항: 객관식 · 단답 · 순서 바꾸기 · 전개도 · 세계 지도 · 문장 완성
import { feature } from 'topojson-client';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import world from 'world-atlas/countries-110m.json';
import { openModal, closeModal, esc, sfx, $ } from './ui.js';
import { foldViewer, makePrism, makePyramid } from './net3d.js';

/* ---------- 전개도 그림 (SVG) ---------- */
export function svgPrismNet(n, { rects = n, top = 0, bottom = 2, both = false } = {}) {
  const e = 34, hgt = 52, r = e / (2 * Math.sin(Math.PI / n)), ap = r * Math.cos(Math.PI / n);
  const W = rects * e + 20, H = hgt + ap * 4 + 20, oy = 10 + ap * 2;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="net">`;
  for (let i = 0; i < rects; i++) s += `<rect x="${10 + i * e}" y="${oy}" width="${e}" height="${hgt}" class="side"/>`;
  const poly = (cx, cy, up) => {
    const pts = []; for (let i = 0; i < n; i++) { const a = (up ? -Math.PI / 2 : Math.PI / 2) + Math.PI / n + i * 2 * Math.PI / n + Math.PI; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" class="base"/>`;
  };
  s += poly(10 + top * e + e / 2, oy - ap, true);
  const b2 = both ? (top + 1) % rects : bottom;
  s += both ? poly(10 + b2 * e + e / 2, oy - ap, true) : poly(10 + b2 * e + e / 2, oy + hgt + ap, false);
  return s + '</svg>';
}

/* ---------- 세계 지도 ---------- */
const countries = feature(world, world.objects.countries);
function worldMap(el, { markers = [], meridian = false, onPick }) {
  const W = 960, H = 500;
  const proj = geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' });
  const path = geoPath(proj);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="wmap"><path class="sea" d="${path({ type: 'Sphere' })}"/><path class="grat" d="${path(geoGraticule10())}"/>`;
  for (const f of countries.features) s += `<path class="ctry" data-id="${f.id}" d="${path(f)}"/>`;
  if (meridian) s += `<path class="meridian" d="${path({ type: 'LineString', coordinates: [[0, -85], [0, 0], [0, 85]] })}"/><text class="mlabel" x="${proj([0, 72])[0] + 6}" y="${proj([0, 72])[1]}">경도 0°</text>`;
  for (const m of markers) { const [x, y] = proj([m.lon, m.lat]); s += `<g class="mk" data-id="${m.id}"><circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y - 22}" text-anchor="middle">${esc(m.label)}</text></g>`; }
  el.innerHTML = s + '</svg>';
  el.querySelectorAll('.ctry,.mk').forEach(p => p.addEventListener('click', ev => { ev.stopPropagation(); el.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); p.classList.add('sel'); onPick(p.dataset.id); }));
}

/* ---------- 1장 문항 ---------- */
export const QUESTIONS = {
  q1: { unit: '국어 6-1 독서', type: 'mc', npc: '도서 분류 로봇', ask: '기후를 주제로 한 책 세 권으로 독서 토의를 해요. 토의 주제로 가장 알맞은 것은?', options: ['기후 위기를 줄이기 위해 우리가 할 수 있는 일은 무엇일까?', '세 권 가운데 가장 두꺼운 책은 무엇일까?', '세 작가의 고향은 어디일까?', '책 표지의 색깔은 왜 서로 다를까?'], answer: 0, hint: '세 권이 모두 다루는 "같은 주제"를 생각해 봐. 함께 생각을 나눌 수 있는 질문이어야 해.', explain: '같은 주제의 책을 읽고 토의할 때는 책들이 공통으로 다루는 문제에 대해 생각을 나눌 수 있는 질문이 좋아요.' },
  q2: { unit: '국어 6-1 독서', type: 'mc', npc: '박 주임', ask: '로봇 도입을 두고 의견이 갈렸어요. 서로의 의견을 비교하고 조정하는 말로 알맞은 것은?', options: ['네 생각은 틀렸어. 내 말이 맞아.', '두 의견 모두 일자리를 걱정한다는 점은 같네. 함께할 방법을 찾아볼까?', '토의는 그만하고 그냥 투표로 정하자.', '나는 아무 생각이 없어.'], answer: 1, hint: '상대 의견에서 나와 같은 점을 먼저 찾아 주는 말이 뭘까?', explain: '의견을 조정할 때는 서로 같은 점과 다른 점을 비교하고, 함께할 수 있는 방법을 찾아요.' },
  q3: { unit: '국어 6-1-1 자신의 삶과 관련지어 읽어요', type: 'mc', npc: '비티', passage: '장기려는 돈이 없어 퇴원하지 못하는 환자에게 병원 뒷문을 몰래 열어 주며 "어서 가시오"라고 말했다. 그는 평생 자기 집 한 채 없이 살며 가난한 이웃을 돌보았다.', ask: '이 인물이 소중하게 여긴 가치는 무엇일까?', options: ['나눔과 이웃 사랑', '부와 명예', '경쟁에서 이기는 것', '편안하고 여유로운 생활'], answer: 0, hint: '자기 집도 없이 살면서 누구를 먼저 생각했는지 봐.', explain: '인물의 말과 행동을 보면 그 인물이 추구한 가치를 알 수 있어요.' },
  q4: { unit: '국어 6-1-1 자신의 삶과 관련지어 읽어요', type: 'sentence', npc: '비티', ask: '이 인물의 가치를 "나의 삶"과 관련지어 문장을 완성해 보세요.', template: ['장기려가 가난한 이웃을 먼저 생각했듯이, 나도 ', ' 때 ', ' 먼저 생각하고 싶다.'], example: ['친구와 간식을 나눌', '힘든 친구의 마음을'], explain: '인물의 가치를 내 경험이나 다짐과 연결하면 글을 더 깊이 이해할 수 있어요.' },
  q5: { unit: '수학 6-1-2 각기둥과 각뿔', type: 'short', npc: '토니', ask: '이 육각기둥 부품의 꼭짓점, 모서리, 면은 각각 몇 개일까?', fields: [['꼭짓점', 12], ['모서리', 18], ['면', 8]], unitLabel: '개', hint: '위아래 육각형 두 장, 옆면은 몇 장이야? 꼭짓점은 육각형 한 장에 6개씩이고.', explain: 'n각기둥: 꼭짓점 2n, 모서리 3n, 면 n+2 → 육각기둥은 12, 18, 8이에요.', solid: ['prism', 6] },
  q6: { unit: '수학 6-1-2 각기둥과 각뿔', type: 'net', npc: '토니', ask: '펼쳐진 상자를 접어 오각기둥을 만들려고 해요. 오각기둥의 전개도를 골라 보세요.', nets: [svgPrismNet(5, { rects: 4, top: 0, bottom: 2 }), svgPrismNet(5, { rects: 5, top: 1, bottom: 3 }), svgPrismNet(5, { rects: 5, top: 1, both: true })], answer: 1, fold: ['prism', 5], hint: '옆면이 몇 장 필요한지부터 세 봐. 밑면은 오각형 두 장이 위아래에 하나씩이고.', explain: '오각기둥의 전개도는 옆면(직사각형) 5개와 서로 마주 보는 밑면 2개로 이루어져요.' },
  q7: { unit: '수학 6-1-5 직육면체의 겉넓이와 부피', type: 'short', npc: '택배 로봇', ask: '가로 10 cm, 세로 6 cm, 높이 4 cm인 상자를 빈틈없이 포장하려면 포장지가 적어도 몇 cm² 필요할까?', fields: [['겉넓이', 248]], unitLabel: 'cm²', hint: '서로 마주 보는 면이 세 쌍 있어. (10×6 + 6×4 + 10×4) × 2 를 해 봐.', explain: '(60 + 24 + 40) × 2 = 248 cm²' },
  q8: { unit: '수학 6-1-5 직육면체의 겉넓이와 부피', type: 'mc', npc: '창고 직원', ask: '재고표의 단위를 맞춰야 해요. 1 m³는 몇 cm³일까?', options: ['1,000 cm³', '10,000 cm³', '100,000 cm³', '1,000,000 cm³'], answer: 3, hint: '1 m = 100 cm야. 가로·세로·높이가 모두 100 cm인 정육면체를 생각해 봐.', explain: '100 × 100 × 100 = 1,000,000 cm³' },
  q9: { unit: '사회 6-1 3-(1) 세계를 표현하는 자료', type: 'mc', npc: '교통 안내 AI', ask: '디지털 영상 지도의 특징이 아닌 것은?', options: ['확대하거나 축소해서 볼 수 있다.', '위성 사진처럼 실제 모습을 볼 수 있다.', '길 찾기나 거리 재기를 할 수 있다.', '한 번 만들면 정보가 바뀌지 않아 늘 같은 모습이다.'], answer: 3, hint: '디지털 영상 지도는 인터넷으로 정보가 계속 새로 바뀌어.', explain: '디지털 영상 지도는 확대·축소, 실제 모습 보기, 길 찾기가 되고, 정보가 빠르게 바뀌어요.' },
  q10: { unit: '사회 6-1 3-(1) 세계를 표현하는 자료', type: 'mc2', npc: '세계 소식', parts: [
    { ask: '북반구가 여름일 때 남반구의 계절은?', options: ['봄', '여름', '가을', '겨울'], answer: 3 },
    { ask: '경도에 따라 나라마다 달라지는 것은?', options: ['계절', '시간(시차)', '언어', '기온'], answer: 1 }],
    hint: '위도는 계절·기후와, 경도는 시간과 관계가 깊어. 그리고 북반구와 남반구는 계절이 반대야.', explain: '북반구와 남반구는 계절이 반대이고, 경도가 다르면 시각이 달라져 시차가 생겨요.' },
  q11: { unit: '사회 6-1 3-(2) 세계의 다양한 나라', type: 'map', npc: '상자 라벨', ask: '이 구리선이 온 나라, "남북으로 아주 긴 나라" 칠레를 세계 지도에서 찾아 눌러 보세요.', answer: ['152'], hint: '남아메리카 대륙의 서쪽 해안을 따라 가늘고 길게 뻗은 나라야.', explain: '칠레는 남아메리카 서쪽에 남북으로 길게 뻗어 있어요.' },
  q12: { unit: '사회 6-1 3-(2) 세계의 다양한 나라', type: 'map2', npc: '여행 광고판', parts: [
    { ask: '아시아와 유럽을 나누는 산맥을 눌러 보세요.', markers: [{ id: 'ural', label: '?', lon: 60, lat: 58 }, { id: 'alps', label: '?', lon: 10, lat: 46.5 }, { id: 'him', label: '?', lon: 84, lat: 28.5 }, { id: 'andes', label: '?', lon: -69, lat: -24 }, { id: 'rocky', label: '?', lon: -112, lat: 46 }], answer: ['ural'], hint: '유럽 대륙의 동쪽 끝, 러시아 안에서 남북으로 뻗은 산맥이야.' },
    { ask: '본초 자오선(경도 0°)이 지나는 나라를 하나 눌러 보세요.', meridian: true, answer: ['826', '250', '724', '012', '466', '854', '768', '288'], hint: '빨간 경도 0° 선이 지나가는 나라라면 어디든 정답이야. 영국에서 시작해 봐.' }],
    explain: '우랄산맥이 아시아와 유럽을 나누고, 본초 자오선은 영국 그리니치 천문대를 지나요.' },
  q13: { unit: '과학 6-1 과학 탐구', type: 'order', npc: '교육 AI', ask: '문제를 해결하는 탐구 과정을 순서대로 놓으세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)', items: ['문제 인식', '탐구 설계', '탐구 실행', '결과 정리와 해석', '결론 도출', '발표와 새로운 탐구'], start: [2, 0, 4, 1, 5, 3], hint: '결론은 결과를 정리한 다음에 내립니다. 실행 전에는 계획이 필요합니다.', explain: '문제 인식 → 탐구 설계 → 탐구 실행 → 결과 정리·해석 → 결론 도출 → 발표·새로운 탐구' },
  q14: { unit: '과학 6-1 과학 탐구', type: 'mc', npc: '비티', ask: '크기가 다른 낙하산 두 개가 떨어지는 시간을 비교하려고 해요. 같게 해야 할 조건은?', options: ['낙하산의 크기', '떨어뜨리는 높이', '낙하산의 색깔', '실험하는 사람의 키'], answer: 1, hint: '크기는 우리가 바꿔 보려는 거잖아. 그거 말고 다르게 했던 게 뭐였지?', explain: '알아보려는 조건(크기)만 다르게 하고, 나머지 조건(높이 등)은 같게 해야 공정한 실험이에요.' },
};

window.__NH = Object.assign(window.__NH || {}, { QUESTIONS });
/* ---------- 실행기 ---------- */
// 결과: { correct: 처음에 맞혔는지, attempts, answerText? }
export function runQuiz(id, { npcName } = {}) {
  const q = QUESTIONS[id];
  return new Promise(resolve => {
    let attempts = 0, state = {}, viewer = null;
    const npc = npcName || q.npc;
    const sheet = openModal(`
      <div class="qhead"><span class="qunit">${esc(q.unit)}</span></div>
      ${q.passage ? `<blockquote class="passage">${esc(q.passage)}</blockquote>` : ''}
      <p class="qask"><b>${esc(npc)}</b> ${esc(q.ask || '')}</p>
      <div class="qbody" id="qbody"></div>
      <div class="qhint" id="qhint"></div>
      <div class="qfoot"><button class="btn" id="qOk" disabled>확인</button></div>`, 'quiz');
    sheet.dataset.q = id;
    const body = $('#qbody', sheet), ok = $('#qOk', sheet), hint = $('#qhint', sheet);
    const ready = v => { ok.disabled = !v; };
    const finish = (correct) => {
      viewer?.dispose?.();
      closeModal(); resolve({ correct, attempts, answerText: state.answerText });
    };
    const showExplain = (good) => {
      sfx(good ? 'good' : 'bad');
      hint.className = 'qhint show ' + (good ? 'good' : 'reveal');
      hint.innerHTML = `${good ? '<b>정답!</b> ' : '<b>정답을 확인해요.</b> '}${esc(q.explain || '')}`;
      ok.textContent = '계속'; ok.disabled = false; ok.onclick = () => finish(attempts === 1 && good);
      sheet.querySelectorAll('button.opt,input,.ctry,.mk').forEach(x => x.disabled = true);
      if (q.fold && good) { const box = $('#fold', sheet); if (box && !viewer) { box.classList.add('show'); viewer = foldViewer(box, q.fold[0] === 'prism' ? makePrism(q.fold[1]) : makePyramid(q.fold[1])); } }
    };
    const wrong = () => {
      sfx('bad'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake');
      if (attempts >= 3) return showExplain(false);
      hint.className = 'qhint show'; hint.innerHTML = `<b>${esc(npc)}</b> ${esc(q.hint || '다시 생각해 볼까?')}`;
    };
    const check = (good) => { attempts++; good ? showExplain(true) : wrong(); };

    // 형식별 화면
    const mcBlock = (opts, onPick) => { const wrap = document.createElement('div'); wrap.className = 'opts'; opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'opt'; b.innerHTML = `<span class="k">${'①②③④⑤'[i]}</span><span>${esc(o)}</span>`; b.onclick = () => { wrap.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); onPick(i); }; wrap.appendChild(b); }); return wrap; };
    if (q.type === 'mc') { body.appendChild(mcBlock(q.options, i => { state.pick = i; ready(true); })); ok.onclick = () => check(state.pick === q.answer); }
    else if (q.type === 'mc2') {
      state.picks = [];
      q.parts.forEach((p, k) => { const t = document.createElement('p'); t.className = 'subask'; t.textContent = `${k + 1}) ${p.ask}`; body.appendChild(t); body.appendChild(mcBlock(p.options, i => { state.picks[k] = i; ready(q.parts.every((_, j) => state.picks[j] !== undefined)); })); });
      ok.onclick = () => check(q.parts.every((p, k) => state.picks[k] === p.answer));
    }
    else if (q.type === 'short') {
      body.innerHTML = `${q.solid ? '<div class="fold show" id="fold"></div>' : ''}<div class="fields">${q.fields.map(([l], i) => `<label>${esc(l)} <input inputmode="numeric" pattern="[0-9]*" data-i="${i}" autocomplete="off"> ${esc(q.unitLabel || '')}</label>`).join('')}</div>`;
      if (q.solid) { viewer = foldViewer($('#fold', body), makePrism(q.solid[1])); }
      const ins = [...body.querySelectorAll('input')]; ins.forEach(x => x.oninput = () => ready(ins.every(i => i.value.trim() !== '')));
      ok.onclick = () => check(q.fields.every(([, a], i) => Number(ins[i].value.replace(/[^\d.]/g, '')) === a));
      ins[0].addEventListener('keydown', e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); });
    }
    else if (q.type === 'sentence') {
      body.innerHTML = `<div class="sent">${esc(q.template[0])}<input data-i="0" placeholder="${esc(q.example[0])}">${esc(q.template[1])}<input data-i="1" placeholder="${esc(q.example[1])}">${esc(q.template[2])}</div><p class="ex">예시 답: ${esc(q.template[0] + q.example[0] + q.template[1] + q.example[1] + q.template[2])}</p><button class="btn ghost" id="useEx">예시처럼 채우기</button>`;
      const ins = [...body.querySelectorAll('input')]; const upd = () => ready(ins.every(i => i.value.trim().length >= 2)); ins.forEach(x => x.oninput = upd);
      $('#useEx', body).onclick = () => { ins.forEach((x, i) => x.value = q.example[i]); upd(); };
      ok.onclick = () => { state.answerText = q.template[0] + ins[0].value.trim() + q.template[1] + ins[1].value.trim() + q.template[2]; attempts = 1; showExplain(true); };
    }
    else if (q.type === 'order') {
      state.order = q.start.slice(); let sel = -1;
      const draw = () => { body.innerHTML = `<ol class="order">${state.order.map((it, i) => `<li data-i="${i}" class="${sel === i ? 'sel' : ''}"><span class="n">${i + 1}</span>${esc(q.items[it])}</li>`).join('')}</ol>`; body.querySelectorAll('li').forEach(li => li.onclick = () => { const i = +li.dataset.i; if (sel < 0) sel = i; else { [state.order[sel], state.order[i]] = [state.order[i], state.order[sel]]; sel = -1; sfx('tick'); } draw(); }); };
      draw(); ready(true); ok.onclick = () => check(state.order.every((v, i) => v === i));
    }
    else if (q.type === 'net') {
      body.innerHTML = `<div class="nets">${q.nets.map((n, i) => `<button class="netopt" data-i="${i}"><span class="k">${'①②③'[i]}</span>${n}</button>`).join('')}</div><div class="fold" id="fold"></div>`;
      body.querySelectorAll('.netopt').forEach(b => b.onclick = () => { body.querySelectorAll('.netopt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); state.pick = +b.dataset.i; ready(true); });
      ok.onclick = () => check(state.pick === q.answer);
    }
    else if (q.type === 'map' || q.type === 'map2') {
      const parts = q.type === 'map' ? [{ answer: q.answer, hint: q.hint }] : q.parts; let k = 0;
      const drawPart = () => {
        const p = parts[k];
        body.innerHTML = `${q.type === 'map2' ? `<p class="subask">${k + 1}) ${esc(p.ask)}</p>` : ''}<div class="mapwrap" id="mapw"></div><p class="mpick" id="mpick">지도를 눌러 고르세요.</p>`;
        worldMap($('#mapw', body), { markers: p.markers || [], meridian: !!p.meridian, onPick: id => { state.pick = id; ready(true); $('#mpick', body).textContent = '골랐어요. 확인을 눌러 보세요.'; } });
        ready(false);
      };
      drawPart();
      ok.onclick = () => {
        const p = parts[k]; const good = p.answer.includes(state.pick);
        if (!good) { attempts++; if (attempts >= 3 && k === parts.length - 1) return showExplain(false); sfx('bad'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake'); hint.className = 'qhint show'; hint.innerHTML = `<b>${esc(npc)}</b> ${esc(p.hint)}`; return; }
        if (k < parts.length - 1) { k++; sfx('ok'); hint.className = 'qhint'; drawPart(); return; }
        attempts++; showExplain(true);
      };
    }
  });
}
