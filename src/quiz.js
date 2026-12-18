import { altFor } from './quiz_alt.js';
// 복습 문항: 객관식 · 단답 · 순서 바꾸기 · 전개도 · 세계 지도 · 문장 완성
import { feature } from 'topojson-client';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import world from 'world-atlas/countries-110m.json';
import { openModal, closeModal, esc, sfx, $ } from './ui.js';
// 분수를 교과서처럼 세로로: "2과 1/4" → 2 와 세로 분수, "3/4" → 세로 분수
const vf = (n, d) => `<span class="vf"><span>${n}</span><span>${d}</span></span>`;
export function fx(text) {
  return esc(String(text ?? ''))
    .replace(/(\d+)\s*과\s*(\d+)\/(\d+)/g, (_, w, n, d) => `<span class="mixed">${w}${vf(n, d)}</span>`)
    .replace(/(^|[^\d\/.])(\d+)\/(\d+)(?![\d\/])/g, (_, p, n, d) => `${p}${vf(n, d)}`);
}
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
export function worldMap(el, { markers = [], meridian = false, onPick }) {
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

/* ---------- 식물 세포 그림 ---------- */
function svgCone() {
  return `<svg viewBox="0 0 320 300" class="fig cone"><defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#4b6377"/><stop offset=".55" stop-color="#9fb6c8"/><stop offset="1" stop-color="#5b7286"/></linearGradient></defs>
  <path d="M160 40 L60 230 A100 30 0 0 0 260 230 Z" fill="url(#cg)" stroke="#e3edf5" stroke-width="2"/>
  <path d="M60 230 A100 30 0 0 1 260 230" fill="none" stroke="#e3edf5" stroke-width="2" stroke-dasharray="6 5" opacity=".7"/>
  <g data-part="base" class="fp"><ellipse cx="160" cy="230" rx="100" ry="30" fill="rgba(255,213,79,.06)" stroke="transparent" stroke-width="18"/><text x="282" y="262" class="fl">ㄷ</text></g>
  <g data-part="height" class="fp"><line x1="160" y1="44" x2="160" y2="230" stroke="#ffd54f" stroke-width="3" stroke-dasharray="7 5"/><line x1="160" y1="44" x2="160" y2="230" stroke="transparent" stroke-width="20"/><rect x="160" y="216" width="12" height="12" fill="none" stroke="#ffd54f" stroke-width="2"/><text x="168" y="150" class="fl">ㄹ</text></g>
  <g data-part="slant" class="fp"><line x1="160" y1="40" x2="260" y2="230" stroke="#4fc3f7" stroke-width="4"/><line x1="160" y1="40" x2="260" y2="230" stroke="transparent" stroke-width="22"/><text x="222" y="128" class="fl">ㄴ</text></g>
  <g data-part="apex" class="fp"><circle cx="160" cy="40" r="9" fill="#ff8a65"/><circle cx="160" cy="40" r="22" fill="transparent"/><text x="128" y="34" class="fl">ㄱ</text></g>
  <circle cx="160" cy="230" r="4" fill="#fff"/></svg>`;
}
function svgCell() {
  let ch = ''; const cps = [[95, 70], [250, 60], [300, 150], [120, 190], [215, 205], [70, 130]];
  cps.forEach(([x, y], i) => ch += `<ellipse cx="${x}" cy="${y}" rx="16" ry="9" transform="rotate(${i * 37} ${x} ${y})" class="cp" data-part="chloro"/>`);
  return `<svg viewBox="0 0 380 260" class="cell">
    <rect x="6" y="6" width="368" height="248" rx="26" class="cw" data-part="wall"/>
    <rect x="22" y="22" width="336" height="216" rx="18" class="cm" data-part="membrane"/>
    <rect x="34" y="34" width="312" height="192" rx="14" class="cy" data-part="cyto"/>
    <ellipse cx="200" cy="128" rx="70" ry="46" class="vac" data-part="vacuole"/>
    ${ch}
    <circle cx="290" cy="96" r="30" class="nu" data-part="nucleus"/><circle cx="296" cy="90" r="9" class="nl" data-part="nucleus"/>
  </svg>`;
}

/* ---------- 그래프 그림 ---------- */
const PIE_COL = ['#ff8a65', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#90a4ae'];
export function svgPie(data, { r = 90, labels = true } = {}) {
  let a0 = -Math.PI / 2, s = `<svg viewBox="0 0 ${r * 2 + 180} ${r * 2 + 20}" class="fig">`; const cx = r + 10, cy = r + 10;
  data.forEach((d, i) => { const a1 = a0 + d.v / 100 * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
    s += `<path d="M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${big} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z" fill="${d.c || PIE_COL[i]}" stroke="#0e1621" stroke-width="2"/>`;
    const am = (a0 + a1) / 2; if (labels && d.show !== false) s += `<text x="${cx + r * 0.62 * Math.cos(am)}" y="${cy + r * 0.62 * Math.sin(am) + 5}" text-anchor="middle" class="fl">${esc(d.show === 'name' ? d.n : d.n + ' ' + d.v + '%')}</text>`;
    a0 = a1; });
  data.forEach((d, i) => { s += `<rect x="${r * 2 + 30}" y="${20 + i * 26}" width="16" height="16" fill="${d.c || PIE_COL[i]}"/><text x="${r * 2 + 54}" y="${33 + i * 26}" class="fk">${esc(d.n)}</text>`; });
  return s + '</svg>';
}
export function svgStrip(data, { w = 400, h = 46, ticks = 10 } = {}) {
  let x = 10, s = `<svg viewBox="0 0 ${w + 20} ${h + 40}" class="fig">`;
  data.forEach((d, i) => { const ww = d.v / 100 * w; s += `<rect x="${x}" y="10" width="${ww}" height="${h}" fill="${d.c || PIE_COL[i]}" stroke="#0e1621" stroke-width="2"/>`; if (d.show !== false) s += `<text x="${x + ww / 2}" y="${10 + h / 2 + 5}" text-anchor="middle" class="fl">${esc(d.show === 'name' ? d.n : d.n + (d.v >= 12 ? ' ' + d.v + '%' : ''))}</text>`; x += ww; });
  for (let i = 0; i <= ticks; i++) s += `<line x1="${10 + i * w / ticks}" y1="${h + 12}" x2="${10 + i * w / ticks}" y2="${h + 18}" stroke="#9fb3c8"/>`;
  return s + `<text x="10" y="${h + 34}" class="fk">0</text><text x="${w + 10}" y="${h + 34}" text-anchor="end" class="fk">100(%)</text></svg>`;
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

Object.assign(QUESTIONS, {
  c2q1: { unit: '국어 6-1-2 이야기를 간추려요', type: 'mc', npc: '학교 신문부 학생', ask: '"기사에 틀린 문장이 있대!" 문장 성분의 호응이 바르지 않은 문장은?', options: ['나는 결코 포기할 것이다.', '왜냐하면 날씨가 너무 더웠기 때문이다.', '비록 힘들지만 끝까지 해 보겠다.', '만약 비가 온다면 행사를 미룰 것이다.'], answer: 0, hint: '"결코"는 "~지 않다"처럼 부정하는 말과 짝을 이뤄.', explain: '"결코"는 부정어와 호응해요. → "나는 결코 포기하지 않을 것이다."' },
  c2q2: { unit: '국어 6-1-2 이야기를 간추려요', type: 'spacing', npc: '정전 안내문을 붙이는 관리인', ask: '안내문의 띄어쓰기를 바르게 고쳐 주세요. 글자 사이를 누르면 띄어 쓰거나 붙일 수 있어요.', text: '정전이 될수도 있으니 냉장고문을 자주 열지마세요.', target: '정전이 될 수도 있으니 냉장고 문을 자주 열지 마세요.', hint: '"수"와 "마세요"의 "말다"는 앞말과 띄어 써. "냉장고 문"은 두 낱말이야.', explain: '의존 명사 "수", 보조 용언 "말다", 낱말과 낱말 사이는 띄어 써요.' },
  c2q3: { unit: '국어 6-1-4 주장과 근거를 판단해요', type: 'mc', npc: '부채질하는 이웃', passage: '"에어컨이 고장 나서 힘들었는데, 옆집 사람이 선풍기를 빌려줬지 뭐야. 멀리 사는 조카는 연락도 없고…"', ask: '이 상황에 어울리는 속담은?', options: ['먼 친척보다 가까운 이웃이 낫다', '가는 날이 장날', '소 잃고 외양간 고친다', '원숭이도 나무에서 떨어진다'], answer: 0, hint: '멀리 있는 가족보다 가까이 있는 사람이 더 도움이 된 상황이야.', explain: '어려울 때는 멀리 사는 친척보다 가까이 사는 이웃이 더 도움이 된다는 뜻이에요.' },
  c2q4: { unit: '국어 6-1-4 주장과 근거를 판단해요', type: 'classify', npc: '견학 기록문을 쓰는 학생', ask: '견학 기록문의 문장을 여정·견문·감상으로 나눠 주세요.', cats: ['여정', '견문', '감상'], items: [['아침 9시에 순환센터에 도착했다.', 0], ['컨베이어에서 하루 2톤의 폐가전이 분류된다고 한다.', 1], ['버려진 물건이 다시 쓰인다니 놀라웠다.', 2], ['분류장을 지나 수리 대기 선반으로 갔다.', 0], ['고장 난 라디오도 부품을 바꾸면 다시 쓸 수 있다고 들었다.', 1], ['나도 물건을 쉽게 버리지 말아야겠다.', 2]], hint: '여정은 간 곳, 견문은 보고 들은 것, 감상은 생각이나 느낌이야.', explain: '여정(간 곳·순서) · 견문(보거나 들은 것) · 감상(생각과 느낌)' },
  c2q5: { unit: '수학 6-1-6 여러 가지 그래프', type: 'mc', npc: '전력 회사 홍보판', figure: () => svgPie([{ n: '냉방', v: 35 }, { n: '가전', v: 30 }, { n: '기타', v: 20 }, { n: '조명', v: 15 }]), ask: '여름철 가정 전력 사용 원그래프예요. 냉방에 쓰는 전력은 전체의 몇 %일까?', options: ['15%', '20%', '30%', '35%'], answer: 3, hint: '"냉방" 조각에 적힌 비율을 찾아봐.', explain: '원그래프는 전체를 100%로 보고 각 항목의 비율을 부채꼴 크기로 나타내요.' },
  c2q6: { unit: '수학 6-1-6 여러 가지 그래프', type: 'short', npc: '에너지 절약 캠페인 띠그래프', ask: '길이가 20 cm인 띠그래프에서 25%를 차지하는 부분은 몇 cm일까?', fields: [['길이', 5]], unitLabel: 'cm', hint: '25%는 전체의 4분의 1이야. 20 × 0.25 = ?', explain: '20 cm × 25/100 = 5 cm' },
  c2q7: { unit: '사회 6-2 1-(2) 세계의 다양한 삶의 모습', type: 'mc', npc: '폭염을 피해 온 이주민', ask: '"우리 고향에서는 땅에서 띄워 짓는 고상 가옥에 살았어요." 고상 가옥을 짓는 곳의 기후는?', options: ['건조 기후', '열대 기후', '한대 기후', '온대 기후'], answer: 1, hint: '덥고 비가 많아서 땅의 습기와 벌레를 피하려고 바닥을 띄워.', explain: '열대 기후 지역은 덥고 습해서 바닥을 땅에서 띄운 고상 가옥을 지어요.' },
  c2q8: { unit: '사회 6-2 1-(2) 세계의 다양한 삶의 모습', type: 'classify', npc: '세계 기후 여행 포스터', ask: '생활 모습과 알맞은 기후를 짝지어 주세요.', cats: ['열대', '건조', '한대', '고산'], items: [['흙벽돌로 벽을 두껍게 쌓은 집', 1], ['알파카를 기르고 판초를 입는 생활', 3], ['순록을 따라 이동하며 사는 생활', 2], ['바닥을 높이 띄운 고상 가옥', 0]], hint: '흙벽돌은 비가 적은 곳, 알파카는 높은 산지, 순록은 추운 곳이야.', explain: '기후에 따라 집과 옷, 일하는 모습이 달라져요.' },
  c2q9: { unit: '사회 6-2 2-(2) 경제성장과 사회 변화', type: 'mc', npc: '경제 뉴스 화면', ask: '빠른 경제성장 과정에서 나타난 문제점이 아닌 것은?', options: ['환경 오염', '빈부 격차', '노사 갈등', '국민 소득 증가'], answer: 3, hint: '셋은 해결해야 할 문제이고, 하나는 성장의 결과로 좋아진 점이야.', explain: '국민 소득 증가는 경제성장의 좋은 결과이고, 나머지는 함께 생긴 문제예요.' },
  c2q10: { unit: '사회 6-2 2-(2) 경제성장과 사회 변화', type: 'classify', npc: '시민 단체 자원봉사자', ask: '문제를 해결하려는 노력을 하는 주체와 짝지어 주세요.', cats: ['정부', '기업', '근로자', '시민'], items: [['법과 제도를 만들어 환경 기준을 정한다', 0], ['일하는 환경을 개선하고 친환경 기술을 개발한다', 1], ['자신의 권리를 알고 책임감 있게 일한다', 2], ['에너지를 아끼고 환경 보호를 실천한다', 3]], hint: '법을 만드는 곳, 회사, 일하는 사람, 우리 모두 — 순서대로 생각해 봐.', explain: '정부·기업·근로자·시민이 각자의 자리에서 함께 노력해요.' },
  c2q11: { unit: '과학 6-2-1 계절의 변화', type: 'mc', npc: '기상 캐스터 로봇', ask: '"오늘 낮 기온 38도!" 여름에 기온이 높은 까닭으로 알맞은 것은?', options: ['태양의 남중 고도가 높고 낮의 길이가 길기 때문', '지구가 태양에 가장 가까워지기 때문', '구름이 많아 열이 빠져나가지 못하기 때문', '바람이 불지 않기 때문'], answer: 0, hint: '태양이 얼마나 높이 뜨는지, 낮이 얼마나 긴지를 생각해 봐.', explain: '남중 고도가 높으면 같은 면적이 받는 에너지가 많고, 낮이 길면 데워지는 시간이 길어요.' },
  c2q12: { unit: '과학 6-2-1 계절의 변화', type: 'mc', npc: '그늘에서 쉬는 배달원', ask: '"해는 12시 반에 제일 높은데, 왜 2시 반이 제일 더울까?" 알맞은 까닭은?', options: ['태양이 지면을 데우고, 데워진 지면이 공기를 데우는 데 시간이 걸리기 때문', '오후에는 태양이 지구에 더 가까워지기 때문', '오후에는 그림자가 길어지기 때문', '사람들이 오후에 전기를 많이 쓰기 때문'], answer: 0, hint: '태양 → 땅 → 공기 순서로 데워져.', explain: '기온은 태양 고도가 가장 높은 때보다 약 2시간 뒤에 가장 높아요.' },
  c2q13: { unit: '과학 6-2-3 전기의 이용', type: 'ox', npc: '정전 복구 작업자', ask: '전기 안전 수칙이 맞으면 O, 틀리면 X를 골라 주세요.', items: [['젖은 손으로 플러그를 만지지 않는다.', true], ['콘센트 하나에 플러그를 여러 개 꽂아 쓴다.', false], ['전선을 잡아당겨서 플러그를 뽑는다.', false], ['쓰지 않는 전기 기구의 플러그는 뽑아 둔다.', true]], hint: '감전과 불이 날 위험을 줄이는 쪽이 맞는 수칙이야.', explain: '물기·과부하·전선 손상은 감전과 화재의 원인이에요.' },
  c2q14: { unit: '과학 6-2-3 전기의 이용', type: 'mc2', npc: '전자석 크레인', parts: [
    { ask: '전자석을 더 세게 만드는 방법은?', options: ['전지 두 개를 직렬로 연결한다', '전지 두 개를 병렬로 연결한다', '못을 더 짧은 것으로 바꾼다', '에나멜선을 적게 감는다'], answer: 0 },
    { ask: '전자석이 영구 자석과 다른 점은?', options: ['전류가 흐를 때만 자석이 되고 극을 바꿀 수 있다', '언제나 자석의 성질을 띤다', 'N극과 S극이 없다', '철을 끌어당기지 못한다'], answer: 0 }], hint: '전류가 세질수록 전자석이 세져. 그리고 전기를 끄면 어떻게 될까?', explain: '전지를 직렬로 연결하거나 코일을 많이 감으면 세지고, 전류가 흐를 때만 자석이 되며 전류 방향을 바꾸면 극이 바뀌어요.' },
  /* ----- 3장 ----- */
  c3q1: { unit: '국어 6-1-6 내용을 추론해요(타당성 판단)', type: 'mc', npc: '정류장 광고판', ask: '이 광고의 내용이 타당하지 않은 까닭으로 알맞은 것은?', passage: '"이 영양제만 먹으면 100% 키가 큰다!"', options: ['근거 없이 모든 사람에게 효과가 있다고 단정했다', '영양제 이름이 너무 어렵다', '광고 글씨가 너무 크다', '가격을 알려 주지 않았다'], answer: 0, hint: '"100%", "누구나", "절대"처럼 단정하는 말에 근거가 있는지 살펴봐.', explain: '광고나 주장은 근거가 믿을 만한지, 지나치게 단정하지 않는지 따져 보아야 해요.' },
  c3q2: { unit: '국어 6-1-6 내용을 추론해요(표현의 적절성)', type: 'tapword', npc: '휴먼 퍼스트 홍보 문구', ask: '편견이나 과장이 담겨 적절하지 않은 문장을 모두 눌러 고르세요.', segs: [], hint: '"모두", "다", "절대"로 한 무리를 싸잡아 말하거나 부풀린 문장을 찾아봐.', explain: '한 무리 전체를 나쁘게 단정하거나 사실보다 부풀린 표현은 편견과 과장이에요. 사실과 제안은 그대로 둬도 돼요.' },
  c3q3: { unit: '국어 6-1 매체', type: 'mc', npc: '방송반 친구', ask: '카드 뉴스의 특성으로 알맞은 것은?', options: ['짧은 글과 그림·사진을 여러 장의 카드에 나누어 핵심을 전한다', '긴 글로만 내용을 자세히 설명한다', '소리와 움직임으로만 내용을 전한다', '한 장에 모든 내용을 빽빽하게 담는다'], answer: 0, hint: '휴대 전화로 넘겨 보는 여러 장의 카드를 떠올려 봐.', explain: '카드 뉴스는 짧은 글과 그림·사진으로 핵심 내용을 여러 장에 나누어 전해서 빠르고 쉽게 읽혀요.' },
  c3q4: { unit: '국어 6-1 매체', type: 'order', npc: '영상 동아리 선배', ask: '동영상을 만드는 과정을 순서대로 놓으세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)', items: ['주제와 목적 정하기', '이야기판(장면 계획) 만들기', '촬영하기', '편집하기', '발표하고 함께 보기'], start: [0, 1, 2, 3, 4], hint: '찍기 전에 무엇을 어떤 장면으로 찍을지 먼저 계획해야 해.', explain: '주제 정하기 → 이야기판 만들기 → 촬영 → 편집 → 발표·공유' },
  c3q5: { unit: '수학 6-1-1 분수의 나눗셈', type: 'short', npc: '양액 관리 로봇', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c3q6: { unit: '수학 6-1-1 분수의 나눗셈', type: 'short', npc: '간식 나누는 사람', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c3q7: { unit: '수학 6-1-4 비와 비율', type: 'short', npc: '골대 앞 직원', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c3q8: { unit: '수학 6-1-4 비와 비율', type: 'mc', npc: '선거 기사', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c3q9: { unit: '사회 6-1 2-(3) 민주주의와 미디어', type: 'mc', npc: '추천 영상만 보는 사람', ask: '나에게 맞춘 추천 정보만 계속 보면 생길 수 있는 문제는?', options: ['비슷한 정보만 보게 되어 생각이 한쪽으로 치우칠 수 있다', '모든 정보가 사실이 된다', '정보를 찾는 데 시간이 더 오래 걸린다', '다른 사람의 의견을 더 많이 알게 된다'], answer: 0, hint: '추천은 내가 좋아할 만한 것, 비슷한 것만 골라 보여 줘.', explain: '이용자 맞춤형 정보만 보면 다양한 관점을 접하기 어려워 생각이 한쪽으로 치우칠 수 있어요.' },
  c3q10: { unit: '사회 6-1 2-(3) 민주주의와 미디어', type: 'mc', npc: '신문 기자', ask: '', options: [], answer: 0, hint: '미디어는 시민이 올바르게 판단하도록 돕는 일을 해.', explain: '미디어는 사회 문제를 알리고, 다양한 의견을 전하며, 권력을 감시해 민주주의를 돕습니다.' },
  c3q11: { unit: '사회 6-2 1-(1) 세계의 지형 경관', type: 'mc', npc: '지형관 안내 로봇', ask: '하천 주변에서 볼 수 있는 생활 모습으로 알맞은 것은?', options: [], answer: 0, hint: '물을 얻기 쉽고 땅이 기름진 곳에서는 무엇을 할까?', explain: '하천 주변은 물을 얻기 쉽고 땅이 기름져 농사를 짓고 마을과 도시가 발달했어요.' },
  c3q12: { unit: '사회 6-2 1-(1) 세계의 지형 경관', type: 'classify', npc: '해안 전시', ask: '해안 지형과 그곳의 생활 모습을 짝지어 주세요.', cats: ['갯벌', '모래 해안'], items: [], hint: '진흙이 넓게 드러나는 곳과 모래가 깔린 곳을 떠올려 봐.', explain: '갯벌에서는 양식업과 갯벌 체험을, 모래 해안에서는 해수욕장 같은 관광을 해요.' },
  c3q13: { unit: '과학 6-1-3 식물의 구조와 기능', type: 'figtap', npc: '현미경 체험 부스', ask: '현미경으로 본 식물 세포예요.', parts: [], hint: '세포벽은 가장 바깥의 두꺼운 테두리, 핵은 둥글고 진하게 보이는 부분이야.', explain: '식물 세포는 핵, 세포막, 세포벽 등으로 이루어져 있고, 세포벽은 세포막 바깥에서 세포의 모양을 유지해요.' },
  c3q14: { unit: '과학 6-1-3 식물의 구조와 기능', type: 'classify', npc: '꽃 가게 로봇', ask: '꽃의 각 부분이 하는 일을 짝지어 주세요.', cats: ['암술', '수술', '꽃잎', '꽃받침'], items: [['꽃가루받이가 일어나 씨를 만든다', 0], ['꽃가루를 만든다', 1], ['곤충을 끌어들이고 암술과 수술을 보호한다', 2], ['꽃잎을 받치고 보호한다', 3]], hint: '씨는 암술 아래쪽에서, 꽃가루는 수술 끝에서 만들어져.', explain: '암술(씨 만들기) · 수술(꽃가루 만들기) · 꽃잎(보호·곤충 끌기) · 꽃받침(꽃잎 받치기)' },

  // ---------- 4장 · 같은 꿈 ----------
  c4q1: { unit: '국어 6-2-1 작품 속 인물과 나', type: 'mc', npc: '골목 벽에 시를 쓰는 화가', ask: '이 시에서 같은 말을 되풀이한 까닭으로 가장 알맞은 것은?', passage: '', options: [], answer: 0, hint: '같은 말이 거듭 나오면 읽는 사람 마음에 무엇이 남을까?', explain: '같은 말을 되풀이하면 말하고 싶은 마음을 강조하고, 노래처럼 리듬(운율)이 생겨요.' },
  c4q2: { unit: '국어 6-2-1 작품 속 인물과 나', type: 'order', npc: '헌책방 주인', ask: '', items: [], hint: '이야기는 인물과 배경 소개 → 사건이 커짐 → 갈등이 가장 높아짐 → 문제가 풀림 순서야.', explain: '발단(소개) → 전개(사건이 커짐) → 절정(갈등이 가장 높음) → 결말(문제가 해결됨)' },
  c4q3: { unit: '국어 6-2-2 궁금한 점을 해결해요(면담)', type: 'mc', npc: '동네 신문 기자', ask: '', options: [], answer: 0, hint: '면담 목적과 관계있는지, 상대가 불편하지 않은지 따져 봐.', explain: '면담 질문은 목적과 관계있고, 상대를 존중하며, 자세한 대답을 들을 수 있게 만들어요.' },
  c4q4: { unit: '국어 6-2-2 궁금한 점을 해결해요(면담)', type: 'mc', npc: '면담 숙제를 하는 아이', ask: '', options: [], answer: 0, hint: '면담 보고서에는 목적·대상·날짜·내용·알게 된 점·느낀 점이 들어가.', explain: '면담 보고서: 면담 목적, 대상, 날짜와 장소, 면담 내용, 알게 된 점과 느낀 점' },
  c4q5: { unit: '수학 6-2-1 분수의 나눗셈', type: 'short', npc: '수리 맡기러 온 손님', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c4q6: { unit: '수학 6-2-1 분수의 나눗셈', type: 'short', npc: '빵집 아주머니', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c4q7: { unit: '수학 6-2-2 공간과 입체', type: 'short', npc: '블록 장난감 가게', ask: '', fields: [], unitLabel: '개', hint: '', explain: '' },
  c4q8: { unit: '수학 6-2-2 공간과 입체', type: 'net', npc: '건축 모형 전시', ask: '', nets: [], answer: 0, hint: '1층 모양이 바닥 전체야. 2층·3층에 칠해진 칸에만 위로 더 쌓여 있어.', explain: '층별로 본 모양을 겹쳐 각 자리에 몇 층까지 쌓였는지 세면 입체를 알 수 있어요.' },
  c4q9: { unit: '사회 6-2 2-(1) 한반도의 미래와 통일', type: 'mc', npc: '실향민 할아버지', ask: '', options: [], answer: 0, hint: '전쟁과 분단의 흔적이 남은 곳이 사람들이 찾아오는 곳으로 바뀐 예를 찾아봐.', explain: '분단의 아픔이 담긴 곳을 평화와 화해를 생각하는 장소로 바꾸려는 노력이 이어지고 있어요.' },
  c4q10: { unit: '사회 6-2 2-(1) 한반도의 미래와 통일', type: 'classify', npc: '통일 박물관 안내판', ask: '남북한이 함께한 노력을 분야별로 나눠 주세요.', cats: ['정치', '사회·문화', '경제'], items: [], hint: '정상끼리 만나 약속하면 정치, 사람과 문화가 오가면 사회·문화, 함께 물건을 만들고 길을 이으면 경제야.', explain: '정치(정상 회담·합의) · 사회·문화(이산가족 상봉·체육 교류) · 경제(공단·철도와 도로 연결)' },
  c4q11: { unit: '사회 6-1 1-(1) 민주주의의 발전', type: 'mc', npc: '동네 역사관 해설사', ask: '', options: [], answer: 0, hint: '1987년 시민들은 "호헌 철폐, 독재 타도"를 외쳤어. 대통령을 누가 뽑게 해 달라고 했을까?', explain: '1987년 6월 민주 항쟁의 결과, 국민이 대통령을 직접 뽑는 대통령 직선제로 헌법이 바뀌었어요.' },
  c4q12: { unit: '사회 6-1 1-(3) 경제 성장과 산업 변화', type: 'order', npc: '옛 공장 사진첩', ask: '', items: [], hint: '처음엔 손이 많이 가는 가벼운 물건, 다음엔 무거운 쇠와 배, 그다음엔 자동차와 전자 제품이야.', explain: '1960년대 경공업(섬유·가발·신발) → 1970년대 중화학 공업(철강·조선·석유 화학) → 1980년대 자동차·전자 산업' },
  c4q13: { unit: '과학 6-2-2 지구와 달의 운동', type: 'mc', npc: '천체 관측소 관리인', ask: '', options: [], answer: 0, hint: '지구는 하루에 한 바퀴 스스로 돌아. 태양 빛을 받는 쪽과 못 받는 쪽이 생기지.', explain: '지구가 하루에 한 바퀴씩 서쪽에서 동쪽으로 자전하기 때문에 낮과 밤이 생겨요.' },
  c4q14: { unit: '과학 6-2-2 지구와 달의 운동', type: 'mc', npc: '별을 보는 아이', ask: '', options: [], answer: 0, hint: '지구는 일 년에 한 바퀴 태양 둘레를 돌아. 밤에 바라보는 쪽 하늘이 달라지겠지?', explain: '지구가 태양 둘레를 일 년에 한 바퀴 공전해서, 계절마다 밤하늘에 보이는 별자리가 달라져요.' },

  // ---------- 5장 · 리셋 선언 ----------
  c5q1: { unit: '국어 6-1-3 절차를 지키며 토론해요', type: 'order', npc: '토론 동아리 부장', ask: '', items: [], hint: '먼저 내 주장을 펼치고, 상대 주장의 문제를 짚은 뒤, 내 주장을 다시 다지고, 마지막에 판정해.', explain: '토론 절차: 주장 펼치기 → 반론하기 → 주장 다지기 → 판정하기' },
  c5q2: { unit: '국어 6-1-3 절차를 지키며 토론해요', type: 'mc', npc: '토론 판정단 학생', ask: '', options: [], answer: 0, hint: '주장과 관련 있고, 사실로 확인할 수 있으며, 믿을 만한 출처가 있는 근거를 찾아봐.', explain: '타당한 근거는 주장과 관련 있고, 사실이며, 믿을 만한 자료에서 나와요. 느낌이나 소문은 근거가 될 수 없어요.' },
  c5q3: { unit: '국어 6-1-5 자신의 글쓰기 과정을 살펴봐요', type: 'mc', npc: '글쓰기 대회 준비하는 친구', ask: '인용한 자료의 출처를 바르게 밝힌 문장은?', options: [], answer: 0, hint: '누가, 언제, 어디에 쓴 자료인지가 드러나야 해.', explain: '출처를 밝힐 때는 자료를 만든 사람(기관), 날짜, 자료 이름을 분명히 써요.' },
  c5q4: { unit: '국어 6-1-5 자신의 글쓰기 과정을 살펴봐요', type: 'tapword', npc: '시위 피켓을 만드는 주민', ask: '', segs: [], hint: '글 전체가 말하려는 주장과 관계없는 문장을 찾아봐.', explain: '주장하는 글의 모든 문장은 하나의 주장을 향해야 해요(통일성). 관계없는 문장은 빼요.' },
  c5q5: { unit: '수학 6-2-4 비례식과 비례배분', type: 'short', npc: '현수막 인쇄소', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c5q6: { unit: '수학 6-2-4 비례식과 비례배분', type: 'short', npc: '시위 간식을 나누는 이웃', ask: '', fields: [], unitLabel: '개', hint: '', explain: '' },
  c5q7: { unit: '사회 6-1 2-(1) 민주주의와 선거', type: 'classify', npc: '구청장 선거 홍보관', ask: '선거의 기본 원칙과 알맞은 뜻을 짝지어 주세요.', cats: ['보통 선거', '평등 선거', '직접 선거', '비밀 선거'], items: [], hint: '누구나(나이만 되면) / 한 사람 한 표 / 내가 직접 / 아무도 모르게', explain: '보통: 일정 나이가 되면 누구나 · 평등: 한 사람이 한 표씩, 같은 가치 · 직접: 본인이 직접 · 비밀: 누구를 뽑았는지 알 수 없게' },
  c5q8: { unit: '사회 6-1 2-(1) 민주주의와 선거', type: 'mc', npc: '선거 공보를 보는 주민', ask: '', options: [], answer: 0, hint: '공약이 실제로 지켜질 수 있는지, 무엇을 어떻게 하겠다는 건지 드러나는지 봐.', explain: '공약은 구체적이고 실현 가능한지, 필요한 돈과 방법을 밝혔는지, 우리 지역에 필요한지 따져 봐요.' },
  c5q9: { unit: '사회 6-1 2-(2) 국가기관과 권력 분립', type: 'classify', npc: '시청 앞 시민 상담소', ask: '나라의 일을 맡은 기관을 알맞게 나눠 주세요.', cats: ['국회', '정부(행정부)', '법원'], items: [], hint: '법을 만들면 국회, 법에 따라 나라 살림을 하면 정부, 법에 따라 판단하면 법원이야.', explain: '국회: 법을 만들고 예산을 심의 · 정부: 법에 따라 나라 살림 · 법원: 법에 따라 재판. 권력을 나누어 서로 견제해요.' },
  c5q10: { unit: '사회 6-1 2-(2) 국가기관과 권력 분립', type: 'mc', npc: '이주에 반대하는 주민 대표', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c5q11: { unit: '사회 6-2 2-(1) 시장경제의 특징', type: 'classify', npc: '재래시장 상인', ask: '시장경제에서 가계와 기업이 하는 일을 나눠 주세요.', cats: ['가계', '기업'], items: [], hint: '물건을 사서 쓰고 일해서 소득을 얻으면 가계, 물건을 만들어 팔아 이윤을 얻으면 기업이야.', explain: '가계는 일하여 소득을 얻고 그 돈으로 물건을 사 쓰며, 기업은 물건과 서비스를 생산해 팔아 이윤을 얻어요.' },
  c5q12: { unit: '사회 6-2 2-(1) 시장경제의 특징', type: 'classify', npc: '노동 상담소 직원', ask: '노동자의 권리와 알맞은 상황을 짝지어 주세요.', cats: ['단결권', '단체교섭권', '단체행동권'], items: [], hint: '모이면 단결권, 회사와 협상하면 단체교섭권, 함께 행동(파업 등)하면 단체행동권.', explain: '단결권: 노동조합을 만들거나 가입 · 단체교섭권: 회사와 근로 조건을 협상 · 단체행동권: 요구를 위해 함께 행동' },
  c5q13: { unit: '과학 6-1-1 산과 염기', type: 'mc', npc: '녹슨 배터리 단자를 닦는 정비사', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c5q14: { unit: '과학 6-1-1 산과 염기', type: 'mc', npc: '산성비에 깎인 벽 앞', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c6q1: { unit: '국어 6-2-3 보거나 듣고 판단해요', type: 'mc', npc: '대피소 확성기 연설', ask: '', options: [], answer: 0, hint: '주장과 관련 있고, 사실로 확인할 수 있는 근거인지 봐.', explain: '타당한 근거는 주장과 관련 있고, 확인할 수 있는 사실이며, 믿을 만한 출처에서 나와요.' },
  c6q2: { unit: '국어 6-2-3 보거나 듣고 판단해요', type: 'classify', npc: '휴대폰으로 카드 뉴스를 보는 주민', ask: '카드 뉴스를 믿기 전에 확인할 점과, 믿을지 판단하는 데 관계없는 점을 나눠 주세요.', cats: ['꼭 확인할 점', '판단과 관계없는 점'], items: [], hint: '누가 만들었는지, 근거가 있는지, 사실과 의견을 구분했는지 따져 봐.', explain: '카드 뉴스는 만든 사람(출처), 날짜, 근거 자료, 사실과 의견의 구분, 과장된 표현이 없는지를 확인해요.' },
  c6q3: { unit: '국어 6-2 매체', type: 'mc', npc: '밤새 휴대폰을 보는 중학생', ask: '', options: [], answer: 0, hint: '시간을 정해 두고, 필요한 정보를 골라 보는 습관을 찾아봐.', explain: '바람직한 매체 이용: 이용 시간을 정하고, 목적에 맞게 골라 보며, 정보가 믿을 만한지 확인해요.' },
  c6q4: { unit: '국어 6-2 매체', type: 'mc', npc: '소문을 퍼뜨리는 주민', ask: '', options: [], answer: 0, hint: '사실이 아닌 정보가 빠르게 퍼지면 누가 피해를 볼까?', explain: '확인하지 않은 정보를 공유하면 거짓 정보가 퍼져 사람들이 잘못 판단하고, 누군가 억울한 피해를 볼 수 있어요.' },
  c6q5: { unit: '수학 6-1-3 소수의 나눗셈', type: 'short', npc: '모래주머니를 쌓는 자원봉사자', ask: '', fields: [], unitLabel: 'km', hint: '', explain: '' },
  c6q6: { unit: '수학 6-1-3 소수의 나눗셈', type: 'short', npc: '담요를 나누는 대피소 직원', ask: '', fields: [], unitLabel: 'm', hint: '', explain: '' },
  c6q7: { unit: '수학 6-2-5 원의 둘레와 넓이', type: 'mc', npc: '원형 대피소 관리인', ask: '', options: [], answer: 0, hint: '원주율은 원의 크기와 상관없이 늘 같은 값이야. 무엇을 무엇으로 나눈 값일까?', explain: '원주율 = (원주) ÷ (지름). 원의 크기와 관계없이 약 3.14로 일정해요.' },
  c6q8: { unit: '수학 6-2-5 원의 둘레와 넓이', type: 'short', npc: '안전 띠를 두르는 관리인', ask: '', fields: [], unitLabel: 'm', hint: '', explain: '' },
  c6q9: { unit: '사회 6-2 3-(1) 세계의 인구 분포', type: 'mc', npc: '대피소 배치 담당자', ask: '', options: [], answer: 0, hint: '인구 밀도 = 인구 ÷ 넓이. 사람이 늘거나 땅이 좁아지면?', explain: '인구 밀도는 일정한 넓이에 사는 사람 수예요. 사람이 많아지거나 같은 사람이 더 좁은 곳에 모이면 높아져요.' },
  c6q10: { unit: '사회 6-2 3-(1) 세계의 인구 분포', type: 'mc', npc: '구호 단체 지도', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c6q11: { unit: '과학 6-1-2 물체의 운동', type: 'short', npc: '구급차 운전사', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c6q12: { unit: '과학 6-1-2 물체의 운동', type: 'classify', npc: '교통정리 로봇', ask: '속력과 관련된 안전장치를 알맞게 나눠 주세요.', cats: ['속력을 줄이게 하는 장치', '부딪힐 때 몸을 지키는 장치'], items: [], hint: '속력을 줄이거나, 사고가 났을 때 몸을 지켜 주는 장치를 찾아봐.', explain: '과속 방지 턱·속도 제한 표지판·과속 단속 카메라는 속력을 줄이게 하고, 안전띠·에어백은 충돌 때 사람을 보호해요.' },
  c7q1: { unit: '국어 6-2-4 소중한 우리말', type: 'classify', npc: '도담의 제작 기록을 읽는 연구원', ask: '고유어와 그 뜻을 알맞게 이어 주세요.', cats: [], items: [], hint: '하나씩 소리 내어 읽고, 어떤 모습이 떠오르는지 떠올려 봐.', explain: '' },
  c7q2: { unit: '국어 6-2-4 소중한 우리말', type: 'mc', npc: '외래어가 가득한 넥서스 안내문', ask: '', options: [], answer: 0, hint: '뜻이 같은 우리말이 있는지 떠올려 봐.', explain: '' },
  c7q3: { unit: '국어 6-2-6 시와 이야기로 표현해요', type: 'tapword', npc: '엘라의 일기장 속 시', ask: '', segs: [], hint: '', explain: '' },
  c7q4: { unit: '국어 6-2-6 시와 이야기로 표현해요', type: 'mc', npc: '이야기 바꿔 쓰기 공책', ask: '', options: [], answer: 0, hint: '이야기의 인물·사건·배경·시점 가운데 무엇을 바꾸었는지 살펴봐.', explain: '' },
  c7q5: { unit: '수학 6-2-6 원기둥, 원뿔, 구', type: 'figtap', npc: '배터리 저장소 도면', ask: '저장소 지붕의 원뿔 부분 도면이에요.', parts: [], hint: '꼭짓점은 뾰족한 점, 모선은 꼭짓점과 밑면 둘레의 한 점을 이은 선분, 높이는 꼭짓점에서 밑면에 수직인 선분이야.', explain: '원뿔에서 뾰족한 점이 원뿔의 꼭짓점, 꼭짓점과 밑면 둘레의 한 점을 이은 선분이 모선, 꼭짓점에서 밑면에 수직으로 내린 선분의 길이가 높이예요.' },
  c7q6: { unit: '수학 6-2-6 원기둥, 원뿔, 구', type: 'mc', npc: '탱크 덮개를 만드는 기술자', ask: '', options: [], answer: 0, hint: '옆면을 말아서 밑면을 한 바퀴 감싼다고 생각해 봐.', explain: '' },
  c7q7: { unit: '사회 6-2 2-(3) 세계 속의 무역', type: 'mc', npc: '수입 배터리를 나르는 물류 로봇', ask: '', options: [], answer: 0, hint: '우리나라는 천연자원이 부족하고, 기술력으로 만든 제품을 많이 팔아.', explain: '' },
  c7q8: { unit: '사회 6-2 2-(3) 세계 속의 무역', type: 'mc', npc: '넥서스 수입 기록을 조사하는 세관 직원', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c7q9: { unit: '과학 6-2-2 물질의 연소', type: 'mc', npc: '화재 조사관', ask: '', options: [], answer: 0, hint: '', explain: '' },
  c7q10: { unit: '과학 6-2-2 물질의 연소', type: 'classify', npc: '현장의 소방대원', ask: '불을 끄는 방법을, 그 방법으로 없어지는 연소 조건과 이어 주세요.', cats: ['탈 물질 없애기', '산소 막기', '온도 낮추기'], items: [], hint: '연소에는 탈 물질, 산소, 발화점 이상의 온도가 모두 필요해. 어느 것을 없애는지 생각해 봐.', explain: '연소의 세 조건 가운데 하나라도 없으면 불이 꺼져요. 가스 밸브 잠그기·나무 치우기는 탈 물질을, 모래·소화 덮개·뚜껑은 산소를, 물 뿌리기는 온도를 없애요.' },
  c8q1: { unit: '국어 6-2 독서', type: 'mc', npc: '공청회 자료집을 나누어 주는 사서', ask: '', options: [], answer: 0, hint: '두 글쓴이가 같은 문제를 어떤 입장에서 바라보는지 찾아봐.', explain: '' },
  c8q2: { unit: '국어 6-2 독서', type: 'mc', npc: '시민 아이디어 게시판', ask: '', options: [], answer: 0, hint: '여러 사람의 입장을 함께 살린 방안이 무엇인지 생각해 봐.', explain: '' },
  c8q3: { unit: '국어 6-2-5 언어와 소통', type: 'classify', npc: '공청회 생중계 기자', ask: '음성 언어와 문자 언어의 특성을 알맞게 나눠 주세요.', cats: ['음성 언어(말)', '문자 언어(글)'], items: [], hint: '말은 소리로 바로 전해지고 사라져. 글은 남아서 다시 읽을 수 있어.', explain: '음성 언어는 말하는 즉시 전달되고 목소리·억양으로 마음을 전할 수 있지만 금방 사라져요. 문자 언어는 기록으로 남아 다시 읽을 수 있고 정확하게 전하기 좋아요.' },
  c8q4: { unit: '국어 6-2-5 언어와 소통', type: 'mc', npc: '학교 신문부 기자', ask: '', options: [], answer: 0, hint: '읽는 사람이 누구인지, 그 사람이 무엇을 알고 싶어 할지 생각해 봐.', explain: '' },
  c8q5: { unit: '수학 6-2-3 소수의 나눗셈', type: 'short', npc: '매점 주인', ask: '', fields: [], unitLabel: '병', hint: '', explain: '' },
  c8q6: { unit: '수학 6-2-3 소수의 나눗셈', type: 'short', npc: '퇴비를 나누는 도시 농부', ask: '', fields: [], unitLabel: '', hint: '', explain: '' },
  c8q7: { unit: '사회 6-2 3-(2) 지구촌의 문제와 지속가능한 미래', type: 'mc', npc: '환경 단체 부스', ask: '', options: [], answer: 0, hint: '지금 세대뿐 아니라 미래 세대까지 생각해 봐.', explain: '' },
  c8q8: { unit: '사회 6-2 3-(2) 지구촌의 문제와 지속가능한 미래', type: 'classify', npc: '국제 구호 단체 홍보원', ask: '지구촌 문제를 해결하는 단체를 알맞게 나눠 주세요.', cats: ['국제기구(나라들이 함께 만듦)', '비정부 기구(시민들이 만듦)'], items: [], hint: '나라들이 모여 만든 곳인지, 시민들이 스스로 만든 곳인지 따져 봐.', explain: '국제기구는 여러 나라가 함께 만든 조직(국제 연합, 유니세프, 세계 보건 기구 등)이고, 비정부 기구는 시민들이 스스로 만든 단체(그린피스, 국경 없는 의사회, 세이브 더 칠드런 등)예요.' },
  c8q9: { unit: '과학 6-2-4 과학과 나의 진로', type: 'classify', npc: '미래 직업 전시 로봇', ask: '미래 사회 문제와, 그 문제를 푸는 데 도움이 되는 과학 기술을 이어 주세요.', cats: [], items: [], hint: '문제의 원인을 줄이거나 해결해 주는 기술을 찾아봐.', explain: '' },
  c8q10: { unit: '과학 6-2-4 과학과 나의 진로', type: 'mc', npc: '견학 온 학생', ask: '', options: [], answer: 0, hint: '그 일을 할 때 어떤 과학 지식이나 기술이 쓰이는지 떠올려 봐.', explain: '' },
});
window.__NH = Object.assign(window.__NH || {}, { QUESTIONS, prep: (id) => prepareQuestion(QUESTIONS[id], id) });
/* ---------- 정답을 글자로 (선생님 오답 기록용) ---------- */
function rightText(q) {
  try {
    if (q.type === 'mc') return q.options[q.answer];
    if (q.type === 'net') return `${q.answer + 1}번 그림`;
    if (q.type === 'short') return (q.fields.length === 1 ? String(q.fields[0][1]) : q.fields.map(f => `${f[0]} ${f[1]}`).join(', ')) + (q.unitLabel ? ' ' + q.unitLabel : '');
    if (q.type === 'order') return q.items.join(' → ');
    if (q.type === 'classify') return q.items.map(([t, c]) => `${t}: ${q.cats[c]}`).join(' / ');
  } catch {}
  return String(q.explain || '').slice(0, 300);
}
/* ---------- 실행기 ---------- */
// 결과: { correct: 처음에 맞혔는지, attempts, answerText? }
export function runQuiz(id, { npcName, ctx } = {}) {
  const alt = altFor(id);
  const q = prepareQuestion(alt || QUESTIONS[id], id, ctx, !!alt); window.__NH.curQ = q;
  return new Promise(resolve => {
    let attempts = 0, state = {}, viewer = null;
    const npc = npcName || q.npc;
    const sheet = openModal(`
      <div class="qhead"><span class="qunit">${esc(q.unit)}</span></div>
      ${q.passage ? `<blockquote class="passage">${esc(q.passage)}</blockquote>` : ''}
      <p class="qask"><b>${esc(npc)}</b> ${fx(q.ask || '')}</p>
      <div class="qbody" id="qbody"></div>
      <div class="qhint" id="qhint"></div>
      <div class="qfoot"><button class="btn" id="qOk" disabled>확인</button></div>`, 'quiz');
    sheet.dataset.q = id;
    const body = $('#qbody', sheet), ok = $('#qOk', sheet), hint = $('#qhint', sheet);
    const ready = v => { ok.disabled = !v; };
    const finish = (correct) => {
      viewer?.dispose?.();
      closeModal(); resolve({ correct, attempts, answerText: state.answerText, wrongs: state.wrongs || [], info: { ask: q.ask || '', unit: q.unit || '', right: rightText(q), explain: q.explain || '' } });
    };
    const showExplain = (good) => {
      sfx(good ? 'good' : 'bad');
      hint.className = 'qhint show ' + (good ? 'good' : 'reveal');
      hint.innerHTML = `${good ? '<b>정답!</b> ' : '<b>정답을 확인해요.</b> '}${fx(q.explain || '')}`;
      ok.textContent = '계속'; ok.disabled = false; ok.onclick = () => finish(attempts === 1 && good);
      sheet.querySelectorAll('button.opt,input,.ctry,.mk').forEach(x => x.disabled = true);
      if (q.fold && good) { const box = $('#fold', sheet); if (box && !viewer) { box.classList.add('show'); viewer = foldViewer(box, q.fold[0] === 'prism' ? makePrism(q.fold[1]) : makePyramid(q.fold[1])); } }
    };
    const wrong = () => {
      sfx('bad'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake');
      if (attempts >= 3) return showExplain(false);
      hint.className = 'qhint show'; hint.innerHTML = `<b>${esc(npc)}</b> ${fx(q.hint || '다시 생각해 볼까?')}`;
    };
    // 오답 기록용: 학생이 고른 답을 글자로
    const txt = el => { const c = el.cloneNode(true); c.querySelectorAll('.vf').forEach(v => { v.textContent = ` ${v.children[0]?.textContent}/${v.children[1]?.textContent} `; }); c.querySelectorAll('.k,.n').forEach(k => k.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
    const snap = () => {
      try {
        const sel = [...body.querySelectorAll('.opt.sel, .netopt.sel')];
        if (sel.length) return sel.map(b => b.classList.contains('netopt') ? `${[...b.parentNode.children].indexOf(b) + 1}번 그림` : txt(b)).join(' / ');
        const ins = [...body.querySelectorAll('input')]; if (ins.length) return ins.map(i => i.value.trim() || '(빈칸)').join(', ');
        const ord = [...body.querySelectorAll('ol.order li')]; if (ord.length) return ord.map(txt).join(' → ');
        const rows = [...body.querySelectorAll('.crow')]; if (rows.length) return rows.map(r => { const b = r.querySelector('.cbtn.sel'); return `${txt(r.querySelector('.ct'))}: ${b ? txt(b) : '-'}`; }).join(' / ');
        const segs = [...body.querySelectorAll('.tseg.sel, .mk.sel')]; if (segs.length) return segs.map(txt).join(' / ');
        return txt(body).slice(0, 200);
      } catch { return ''; }
    };
    state.wrongs = [];
    const check = (good) => { attempts++; if (!good) state.wrongs.push({ ans: snap(), n: attempts }); good ? showExplain(true) : wrong(); };

    // 형식별 화면
    const mcBlock = (opts, onPick) => { const wrap = document.createElement('div'); wrap.className = 'opts'; opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'opt'; b.innerHTML = `<span class="k">${'①②③④⑤'[i]}</span><span>${fx(o)}</span>`; b.onclick = () => { wrap.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); onPick(i); }; wrap.appendChild(b); }); return wrap; };
    if (q.figure) { const f = document.createElement('div'); f.className = 'figwrap'; f.innerHTML = q.figure(); queueMicrotask(() => body.prepend(f)); }
    if (q.type === 'mc') { body.appendChild(mcBlock(q.options, i => { state.pick = i; ready(true); })); ok.onclick = () => check(state.pick === q.answer); }
    else if (q.type === 'mc2') {
      state.picks = [];
      q.parts.forEach((p, k) => { const t = document.createElement('p'); t.className = 'subask'; t.textContent = `${k + 1}) ${p.ask}`; body.appendChild(t); body.appendChild(mcBlock(p.options, i => { state.picks[k] = i; ready(q.parts.every((_, j) => state.picks[j] !== undefined)); })); });
      ok.onclick = () => check(q.parts.every((p, k) => state.picks[k] === p.answer));
    }
    else if (q.type === 'short') {
      const dec = q.fields.some(([, a]) => !Number.isInteger(a));
      const fi = (i) => dec ? `<input inputmode="decimal" data-i="${i}" autocomplete="off">` : `<input inputmode="numeric" pattern="[0-9]*" data-i="${i}" autocomplete="off">`;
      const fracIdx = q.fields.findIndex(([l]) => l === '분자');
      body.innerHTML = `${q.solid ? '<div class="fold show" id="fold"></div>' : ''}<div class="fields">${q.fields.map(([l], i) => {
        if (fracIdx >= 0 && i === fracIdx) return `<span class="frac"><span class="fnum">${fi(i)}</span><span class="fbar"></span><span class="fden">${fi(i + 1)}</span></span>${q.fracUnit ? `<span class="funit">${esc(q.fracUnit)}</span>` : ''}`;
        if (fracIdx >= 0 && i === fracIdx + 1) return '';
        return `<label>${esc(l)} ${fi(i)} ${esc(q.unitLabel || '')}</label>`; }).join('')}</div>`;
      if (q.solid) { viewer = foldViewer($('#fold', body), q.solid[0] === 'pyramid' ? makePyramid(q.solid[1]) : makePrism(q.solid[1])); }
      const ins = [...body.querySelectorAll('input')]; ins.forEach(x => x.oninput = () => ready(ins.every(i => i.value.trim() !== '')));
      ok.onclick = () => check(q.fields.every(([, a], i) => Number(ins[i].value.replace(/[^\d.]/g, '')) === a));
      ins[0].addEventListener('keydown', e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); });
    }
    else if (q.type === 'sentence') {
      body.innerHTML = `<div class="sent">${esc(q.template[0])}<input data-i="0" placeholder="${esc(q.hint?.[0] || '예: 친구와 간식을 나눌')}">${esc(q.template[1])}<input data-i="1" placeholder="${esc(q.hint?.[1] || '예: 힘든 친구의 마음을')}">${esc(q.template[2])}</div><p class="ex">예시 답: ${esc(q.template[0] + q.example[0] + q.template[1] + q.example[1] + q.template[2])}</p><p class="sentwarn" id="sentWarn"></p>`;
      const ins = [...body.querySelectorAll('input')]; const warn = $('#sentWarn', body);
      const upd = () => { warn.textContent = ''; ready(ins.every(i => i.value.trim().length >= 2)); }; ins.forEach(x => x.oninput = upd);
      ok.onclick = () => {
        ins[0].value = ins[0].value.trim().replace(/\s*때$/, ''); ins[1].value = ins[1].value.trim();
        const why = checkSentence(ins.map(i => i.value), q);
        if (why) { warn.textContent = why.msg; ins[why.i]?.focus(); ins[why.i]?.classList.add('bad'); setTimeout(() => ins[why.i]?.classList.remove('bad'), 600); sfx('bad'); return; }
        state.answerText = q.template[0] + ins[0].value + q.template[1] + ins[1].value + q.template[2]; attempts = 1; showExplain(true);
      };
    }
    else if (q.type === 'order') {
      state.order = q.start.slice(); let sel = -1;
      const draw = () => { body.innerHTML = `<ol class="order">${state.order.map((it, i) => `<li data-i="${i}" class="${sel === i ? 'sel' : ''}"><span class="n">${i + 1}</span>${fx(q.items[it])}</li>`).join('')}</ol>`; body.querySelectorAll('li').forEach(li => li.onclick = () => { const i = +li.dataset.i; if (sel < 0) sel = i; else { [state.order[sel], state.order[i]] = [state.order[i], state.order[sel]]; sel = -1; sfx('tick'); } draw(); }); };
      draw(); ready(true); ok.onclick = () => check(state.order.every((v, i) => v === i));
    }
    else if (q.type === 'net') {
      body.innerHTML = `<div class="nets">${q.nets.map((n, i) => `<button class="netopt" data-i="${i}"><span class="k">${'①②③'[i]}</span>${n}</button>`).join('')}</div><div class="fold" id="fold"></div>`;
      body.querySelectorAll('.netopt').forEach(b => b.onclick = () => { body.querySelectorAll('.netopt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); state.pick = +b.dataset.i; ready(true); });
      ok.onclick = () => check(state.pick === q.answer);
    }
    else if (q.type === 'spacing') {
      const chars = [...q.text.replace(/ /g, '')]; const tChars = [...q.target]; let sp = new Set();
      { let k = 0; for (const ch of q.text) { if (ch === ' ') sp.add(k - 1); else k++; } }
      const draw = () => { body.innerHTML = `<div class="spacing">${chars.map((c, i) => `<span class="ch">${esc(c)}</span>${i < chars.length - 1 ? `<button class="gap ${sp.has(i) ? 'on' : ''}" data-i="${i}" aria-label="띄어쓰기"></button>` : ''}`).join('')}</div><p class="ex">지금 문장: <b>${esc(chars.map((c, i) => c + (sp.has(i) ? ' ' : '')).join(''))}</b></p>`;
        body.querySelectorAll('.gap').forEach(b => b.onclick = () => { const i = +b.dataset.i; sp.has(i) ? sp.delete(i) : sp.add(i); sfx('tick'); draw(); }); };
      draw(); ready(true);
      ok.onclick = () => check(chars.map((c, i) => c + (sp.has(i) ? ' ' : '')).join('') === q.target);
    }
    else if (q.type === 'classify') {
      state.pick = {};
      body.innerHTML = `<div class="cls">${q.items.map(([t], i) => `<div class="crow"><span class="ct">${esc(t)}</span><span class="cb">${q.cats.map((c, k) => `<button class="cbtn" data-i="${i}" data-k="${k}">${esc(c)}</button>`).join('')}</span></div>`).join('')}</div>`;
      body.querySelectorAll('.cbtn').forEach(b => b.onclick = () => { const i = +b.dataset.i; state.pick[i] = +b.dataset.k; body.querySelectorAll(`.cbtn[data-i="${i}"]`).forEach(x => x.classList.toggle('sel', x === b)); sfx('tick'); ready(Object.keys(state.pick).length === q.items.length); });
      ok.onclick = () => { const good = q.items.every(([, c], i) => state.pick[i] === c); if (!good) body.querySelectorAll('.crow').forEach((r, i) => r.classList.toggle('wrong', state.pick[i] !== q.items[i][1])); check(good); };
    }
    else if (q.type === 'tapword') {
      state.sel = new Set();
      body.innerHTML = `<div class="tapw">${q.segs.map(([t], i) => `<button class="tseg" data-i="${i}">${esc(t)}</button>`).join(' ')}</div><p class="tnote2">고른 문장: <b id="tcnt">0</b>개</p>`;
      body.querySelectorAll('.tseg').forEach(b => b.onclick = () => { const i = +b.dataset.i; state.sel.has(i) ? state.sel.delete(i) : state.sel.add(i); b.classList.toggle('sel'); sfx('tick'); $('#tcnt', body).textContent = state.sel.size; ready(state.sel.size > 0); });
      ok.onclick = () => { const good = q.segs.every(([, bad], i) => bad === state.sel.has(i)); if (!good) body.querySelectorAll('.tseg').forEach((b, i) => b.classList.toggle('wrong', q.segs[i][1] !== state.sel.has(i))); check(good); };
    }
    else if (q.type === 'figtap') {
      let k = 0; state.picks = [];
      const draw = () => {
        const p = q.parts[k];
        body.innerHTML = `<p class="subask">${k + 1}) <b>${esc(p.name)}</b>${(p.name.charCodeAt(p.name.length - 1) - 0xac00) % 28 ? '을' : '를'} 눌러 보세요.</p><div class="figwrap figtap">${q.svg ? q.svg() : svgCell()}</div><p class="mpick" id="fpick">그림을 눌러 고르세요.</p>`;
        body.querySelectorAll('[data-part]').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); body.querySelectorAll('.psel').forEach(x => x.classList.remove('psel')); el.classList.add('psel'); state.picks[k] = el.dataset.part; $('#fpick', body).textContent = '골랐어요.'; sfx('tick'); ready(true); }));
        ready(false);
      };
      draw();
      ok.onclick = () => {
        if (state.picks[k] !== q.parts[k].id) { check(false); return; }
        if (k < q.parts.length - 1) { k++; sfx('ok'); draw(); return; }
        check(true);
      };
    }
    else if (q.type === 'ox') {
      state.pick = {};
      body.innerHTML = `<div class="cls">${q.items.map(([t], i) => `<div class="crow"><span class="ct">${esc(t)}</span><span class="cb"><button class="cbtn ox" data-i="${i}" data-v="1">O</button><button class="cbtn ox" data-i="${i}" data-v="0">X</button></span></div>`).join('')}</div>`;
      body.querySelectorAll('.cbtn').forEach(b => b.onclick = () => { const i = +b.dataset.i; state.pick[i] = b.dataset.v === '1'; body.querySelectorAll(`.cbtn[data-i="${i}"]`).forEach(x => x.classList.toggle('sel', x === b)); sfx('tick'); ready(Object.keys(state.pick).length === q.items.length); });
      ok.onclick = () => { const good = q.items.every(([, a], i) => state.pick[i] === a); if (!good) body.querySelectorAll('.crow').forEach((r, i) => r.classList.toggle('wrong', state.pick[i] !== q.items[i][1])); check(good); };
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
        if (!good) { attempts++; state.wrongs.push({ ans: snap(), n: attempts }); if (attempts >= 3 && k === parts.length - 1) return showExplain(false); sfx('bad'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake'); hint.className = 'qhint show'; hint.innerHTML = `<b>${esc(npc)}</b> ${esc(p.hint)}`; return; }
        if (k < parts.length - 1) { k++; sfx('ok'); hint.className = 'qhint'; drawPart(); return; }
        attempts++; showExplain(true);
      };
    }
  });
}

/* ---------- 문장 쓰기 검사: 아무 글자나 넣으면 통과하지 않도록 ---------- */
const OTHERS = ['친구', '동생', '형', '누나', '언니', '오빠', '이웃', '가족', '부모', '엄마', '어머니', '아빠', '아버지', '할머니', '할아버지', '사람', '마음', '기분', '입장', '상대', '처지', '어려운', '힘든', '아픈', '약한', '다른', '선생님', '짝', '모둠', '동물', '손님', '아이', '어른', '노인', '반 ', '친척', '사촌', '팀', '학생', '주변', '남', '외로운', '슬픈', '배고픈', '불편한', '도움'];
const LAZY = ['아무거나', '모름', '몰라', '모르', '글쎄', '없음', '대충', '테스트', 'ㅋ', 'ㅎ'];
function hangulRatio(t) { const c = [...t.replace(/\s/g, '')]; return c.length ? c.filter(ch => /[가-힣]/.test(ch)).length / c.length : 0; }
function lastSyllable(t) { const m = t.replace(/[\s.,!?~]+$/, '').match(/[가-힣]$/); return m ? m[0] : ''; }
function jong(ch) { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : -1; }
export function checkSentence([a, b], q) {
  for (const [i, t] of [[0, a], [1, b]]) {
    const syl = (t.match(/[가-힣]/g) || []).length;
    if (syl < 2 || hangulRatio(t) < 0.8) return { i, msg: '한글 낱말로 또박또박 써 주세요. (자음·모음만 쓰거나 영어·숫자만 쓰면 안 돼요)' };
    if (/([가-힣])\1\1/.test(t)) return { i, msg: '같은 글자를 여러 번 반복하지 말고, 뜻이 있는 말로 써 주세요.' };
    if (LAZY.some(w => t.includes(w))) return { i, msg: '‘모름’, ‘아무거나’ 대신 나의 경험을 떠올려 진짜 문장으로 써 주세요.' };
  }
  if (q.example && a.replace(/\s/g, '') === q.example[0].replace(/\s/g, '') && b.replace(/\s/g, '') === q.example[1].replace(/\s/g, '')) return { i: 0, msg: '예시를 그대로 쓰지 말고, 나만의 경험으로 바꿔 써 보세요.' };
  // 첫 칸: "○○할 때" 꼴 (끝 글자 받침이 ㄹ)
  const la = lastSyllable(a); if (!la || jong(la) !== 8) return { i: 0, msg: '첫째 칸은 ‘친구와 놀’, ‘동생을 도울’처럼 “~ㄹ 때”에 이어지게 써 보세요.' };
  if ((a.match(/[가-힣]/g) || []).length < 3) return { i: 0, msg: '첫째 칸에 언제인지 조금 더 자세히 써 보세요. (예: 모둠 활동을 할)' };
  // 둘째 칸: "○○을/를" 꼴, 다른 사람(의 마음)이 들어가야 함
  const lb = lastSyllable(b); if (lb !== '을' && lb !== '를') return { i: 1, msg: '둘째 칸은 ‘친구의 마음을’처럼 “~을/를”로 끝나게 써 보세요.' };
  if (!OTHERS.some(w => b.includes(w))) return { i: 1, msg: (q.person || '장기려') + '처럼 ‘누구를(누구의 마음을)’ 먼저 생각할지 써 보세요. (예: 짝의 기분을)' };
  return null;
}


/* ---------- 쌓기나무 그림 ---------- */
export function svgCubes(Hm, { s = 26 } = {}) {
  const R = Hm.length, C = Hm[0].length, a = s * 0.866, b = s * 0.5;
  const P = (c, r, k) => [(c - r) * a, (c + r) * b - k * s];
  const polys = [];
  const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) cells.push([r, c]);
  cells.sort((x, y) => (x[0] + x[1]) - (y[0] + y[1]) || x[1] - y[1]);
  for (const [r, c] of cells) for (let k = 0; k < Hm[r][c]; k++) {
    const f = (pts, cl) => polys.push(`<polygon class="${cl}" points="${pts.map(([x, y, z]) => P(x, y, z).map(v => v.toFixed(1)).join(',')).join(' ')}"/>`);
    f([[c, r + 1, k], [c + 1, r + 1, k], [c + 1, r + 1, k + 1], [c, r + 1, k + 1]], 'lf');
    f([[c + 1, r, k], [c + 1, r + 1, k], [c + 1, r + 1, k + 1], [c + 1, r, k + 1]], 'rt');
    f([[c, r, k + 1], [c + 1, r, k + 1], [c + 1, r + 1, k + 1], [c, r + 1, k + 1]], 'top');
  }
  const maxH = Math.max(...Hm.flat());
  const x0 = -R * a - 4, x1 = C * a + 4, y0 = -maxH * s - 4, y1 = (R + C) * b + 4;
  return `<svg class="cubes" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}" width="${Math.round((x1 - x0) * 1.15)}">${polys.join('')}</svg>`;
}
export function topViewTable(Hm) { return `<div style="display:flex;flex-direction:column;align-items:center;width:100%"><table class="tgrid">${Hm.map(row => `<tr>${row.map(v => v ? `<td>${v}</td>` : '<td class="e"></td>').join('')}</tr>`).join('')}</table><p style="text-align:center;font-size:13px;opacity:.75;margin:6px 0 0">위에서 본 모양 · 칸의 수 = 그 자리에 쌓은 쌓기나무 개수</p></div>`; }
export function layerViews(Hm) {
  const maxH = Math.max(...Hm.flat());
  return `<div class="layers">${Array.from({ length: maxH }, (_, k) => `<figure><table class="lgrid">${Hm.map(row => `<tr>${row.map(v => `<td class="${v > k ? 'on' : ''}"></td>`).join('')}</tr>`).join('')}</table><figcaption>${k + 1}층</figcaption></figure>`).join('')}</div>`;
}

/* ---------- 문항 변형: 풀 때마다 숫자·도형·보기 순서가 바뀜 ---------- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function sample(a, n) { return shuffle(a).slice(0, n); }
const NUM = ['', '', '', '삼각', '사각', '오각', '육각', '칠각', '팔각'];
const won = n => n.toLocaleString('ko-KR');
const gcd = (a, b) => b ? gcd(b, a % b) : a;
// 보기 섞기 (정답 번호도 함께 옮김)
function mixOptions(p) { const idx = shuffle(p.options.map((_, i) => i)); p.options = idx.map(i => p.options[i]); p.answer = idx.indexOf(p.answer); }
// 정답 하나 + 오답 여럿으로 보기 만들기
function makeOptions(right, wrongs) { const o = shuffle([right, ...wrongs]); return { options: o, answer: o.indexOf(right) }; }

function pyramidSvg(old) {
  const ages = ['0~9', '10~19', '20~29', '30~39', '40~49', '50~59', '60~69', '70~79', '80+'];
  const young = [14, 13, 12, 10, 8, 6, 4, 2.5, 1], aged = [3.5, 4.5, 5.5, 6.5, 7.5, 9, 9.5, 8, 6];
  const base = old ? aged : young, j = () => 1 + (Math.random() - 0.5) * 0.18;
  const W = 340, H = 230, cx = 170, rowH = 22, k = 9;
  let g = '';
  base.forEach((v, i) => { const y = H - 24 - (i + 1) * rowH; const m = v * j() * k, f = v * j() * k; g += `<rect x="${cx - 18 - m}" y="${y}" width="${m}" height="${rowH - 4}" fill="#64b5f6" rx="2"/><rect x="${cx + 18}" y="${y}" width="${f}" height="${rowH - 4}" fill="#f48fb1" rx="2"/><text x="${cx}" y="${y + 13}" font-size="10" text-anchor="middle" fill="#cfd8dc">${ages[i]}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="340" style="max-width:100%;background:#1c2730;border-radius:10px">${g}<text x="${cx - 60}" y="${H - 6}" font-size="12" fill="#90caf9" text-anchor="middle">남자</text><text x="${cx + 60}" y="${H - 6}" font-size="12" fill="#f8bbd0" text-anchor="middle">여자</text><text x="${cx}" y="${H - 6}" font-size="10" fill="#90a4ae" text-anchor="middle">(세)</text></svg>`;
}

const GEN = {

  c5q1(q) {
    const T = pick(['휴머노이드에게도 권리가 있을까?', '옛 주거구역 주민을 이주시켜야 할까?', '학교에 휴머노이드 친구가 함께 다녀도 될까?']);
    q.ask = `토론 주제 「${T}」 — 토론 절차가 섞였어요. 순서대로 놓으세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)`;
    q.items = ['주장 펼치기: 각 편이 주장과 근거를 말한다', '반론하기: 상대편 주장의 문제점을 짚는다', '주장 다지기: 반론을 듣고 내 주장을 다시 정리한다', '판정하기: 판정단이 어느 편이 더 설득력 있는지 정한다'];
  },
  c5q2(q) {
    const T = pick([
      ['"옛 주거구역 전력을 줄이면 안 된다"', '시청 자료에 따르면 지난여름 옛 주거구역 정전 뒤 온열 질환 신고가 두 배로 늘었다', ['옛 주거구역 사람들이 불쌍하니까', '내 친구가 그렇다고 했으니까', '타워 지역 사람들은 원래 욕심이 많으니까']],
      ['"휴머노이드도 고장 나면 고쳐 쓸 권리가 있다"', '뉴하람 환경 연구소는 로봇 한 대를 폐기할 때 나오는 쓰레기가 수리할 때보다 10배 많다고 발표했다', ['로봇이 귀엽게 생겼으니까', '인터넷에 누가 그렇게 썼으니까', '그냥 그게 맞는 것 같아서']],
      ['"학교 앞 횡단보도에 신호등을 더 놓아야 한다"', '구청 교통 조사에서 지난 1년 학교 앞 사고가 5건 있었다고 밝혔다', ['신호등은 예쁘니까', '옆 반 친구가 무섭다고 해서', '다른 동네에도 있을 것 같아서']],
    ]);
    q.ask = `주장 ${T[0]}을 뒷받침하는 근거로 가장 타당한 것은?`;
    Object.assign(q, makeOptions(T[1], T[2]));
  },
  c5q3(q) {
    const R = pick(['「뉴하람 일보」 2070년 5월 3일 기사에 따르면, 옛 주거구역 인구는 1만 2천 명이다.', '뉴하람 시청 누리집의 「2069 에너지 통계」(2070. 1. 15.)에 따르면, 타워 지역이 전력의 70%를 쓴다.', '국립 기후 연구소 보고서 「도시 열섬」(2069)에서 "그늘이 1도를 낮춘다"고 했다.']);
    Object.assign(q, makeOptions(R, sample(['어떤 신문에서 봤는데 옛 주거구역 인구가 아주 많다고 한다.', '인터넷에 나와 있듯이 타워 지역이 전기를 많이 쓴다.', '누가 그러는데 그늘이 시원하다고 한다.', '내가 알기로는 통계가 그렇다.'], 3)));
  },
  c5q4(q) {
    const T = pick([
      ['"옛 주거구역 이주 명령을 철회해 주세요"', ['우리 동네에는 40년 넘게 산 이웃이 많습니다.', '이주하면 아이들이 다니던 학교를 옮겨야 합니다.', '시장 골목 가게들은 단골손님을 모두 잃게 됩니다.', '이주보다 전력을 아껴 쓰는 방법을 함께 찾아야 합니다.'], ['어제 저녁에 먹은 비빔밥이 정말 맛있었습니다.', '저는 고양이보다 강아지를 더 좋아합니다.']],
      ['"학교 운동장에 그늘막을 설치해 주세요"', ['여름에는 운동장 온도가 40도까지 올라갑니다.', '그늘이 없어서 체육 시간에 어지럽다는 친구가 많습니다.', '그늘막이 있으면 쉬는 시간에도 안전하게 놀 수 있습니다.', '그늘막 설치 비용은 학교 예산으로 충분합니다.'], ['우리 반 반장은 달리기를 정말 잘합니다.', '지난 방학에 바다에 다녀왔습니다.']],
    ]);
    const nb = ri(1, 2);
    q.ask = `주장 ${T[0]} 피켓 문구예요. 글 전체의 통일성을 해치는 문장을 모두 눌러 고르세요.`;
    q.segs = shuffle([...T[1].map(t => [t, false]), ...sample(T[2], nb).map(t => [t, true])]);
  },
  c5q5(q, ctx) {
    let a, b, k; do { a = ri(2, 7); b = ri(3, 9); } while (a === b || gcd(a, b) !== 1); k = ri(3, 8);
    const pos = Math.random() < 0.5 ? 'first' : 'second';
    if (ctx === 'gauge') { a = 3; b = 5; }
    if (ctx === 'gauge') { q.ask = `수위 표시판에 '경고 수위 : 위험 수위 = ${a} : ${b}'라고 적혀 있어요. 위험 수위가 ${b * k} cm라면 경고 수위는 몇 cm일까? (${a} : ${b} = □ : ${b * k})`; q.fields = [['□', a * k]]; q.unitLabel = 'cm'; q.hint = `${b}에 몇을 곱하면 ${b * k}이 될까? 앞의 항에도 똑같이 곱해.`; q.explain = `${a} : ${b} = □ : ${b * k} → □ = ${a} × ${k} = ${a * k}`; return; }
    if (ctx === 'sign') { q.ask = `안내 표지판의 가로와 세로의 비는 ${a} : ${b}로 정해져 있어요. 가로를 ${a * k} cm로 찍으면 세로는 몇 cm일까? (${a} : ${b} = ${a * k} : □)`; q.fields = [['□', b * k]]; q.unitLabel = 'cm'; q.hint = `${a}에 몇을 곱하면 ${a * k}이 될까? 뒤의 항에도 똑같이 곱해.`; q.explain = `${a} : ${b} = ${a * k} : □ → □ = ${b} × ${k} = ${b * k}`; return; }
    if (pos === 'first') { q.ask = `현수막의 가로와 세로의 비가 ${a} : ${b} 예요. 세로를 ${b * k} cm로 하면 가로는 몇 cm일까? (${a} : ${b} = □ : ${b * k})`; q.fields = [['□', a * k]]; q.unitLabel = 'cm'; q.hint = `${b}에 몇을 곱하면 ${b * k}이 될까? 앞의 항에도 똑같이 곱해.`; q.explain = `${a} : ${b} = □ : ${b * k} → ${b} × ${k} = ${b * k} 이므로 □ = ${a} × ${k} = ${a * k} (외항의 곱 = 내항의 곱으로도 확인: ${a} × ${b * k} = ${b} × ${a * k})`; }
    else { q.ask = `현수막의 가로와 세로의 비가 ${a} : ${b} 예요. 가로를 ${a * k} cm로 하면 세로는 몇 cm일까? (${a} : ${b} = ${a * k} : □)`; q.fields = [['□', b * k]]; q.unitLabel = 'cm'; q.hint = `${a}에 몇을 곱하면 ${a * k}이 될까? 뒤의 항에도 똑같이 곱해.`; q.explain = `${a} : ${b} = ${a * k} : □ → □ = ${b} × ${k} = ${b * k}`; }
  },
  c5q6(q, ctx) {
    let a, b, k; do { a = ri(1, 6); b = ri(2, 7); } while (a === b || gcd(a, b) !== 1); k = ri(3, 9);
    const T = (a + b) * k, item = ctx === 'pack' ? pick(['충전 팩', '배터리 팩']) : ctx === 'water' ? pick(['비상 식수 병', '비상 배터리']) : ctx === 'parts' ? pick(['나사 상자', '부품 꾸러미']) : pick(['떡', '주먹밥', '귤', '빵']);
    const [g1, g2] = ctx === 'pack' ? ['앞쪽 줄', '뒤쪽 줄'] : ctx === 'water' ? ['주거구역 대피소', '강변 대피소'] : ctx === 'parts' ? ['1번 수리대', '2번 수리대'] : ['첫째 모둠', '둘째 모둠'];
    const wa = w => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '과' : '와');
    q.ask = `${item} ${T}개를 ${g1}${wa(g1)} ${g2}에 ${a} : ${b}로 나누려고 해요. 각각 몇 개씩일까?`;
    q.fields = [[g1, a * k], [g2, b * k]];
    q.hint = `전체를 ${a} + ${b} = ${a + b}칸으로 나눠. 한 칸은 ${T} ÷ ${a + b}.`;
    q.explain = `${T} × ${a}/${a + b} = ${a * k}, ${T} × ${b}/${a + b} = ${b * k}`;
  },
  c5q7(q) {
    const P = [['일정한 나이가 되면 재산·성별과 관계없이 누구나 투표할 수 있다', 0], ['18세가 된 시민은 누구나 투표권을 가진다', 0], ['한 사람이 한 표씩, 모든 표의 가치가 같다', 1], ['부자든 아니든 투표 한 장의 무게는 똑같다', 1], ['다른 사람이 대신하지 않고 자신이 직접 투표한다', 2], ['투표소에 본인이 가서 직접 표를 넣는다', 2], ['누구에게 투표했는지 다른 사람이 알 수 없다', 3], ['기표소 안에서 아무도 보지 않게 표시한다', 3]];
    q.items = [0, 1, 2, 3].map(c => pick(P.filter(x => x[1] === c)));
  },
  c5q8(q) {
    const R = pick(['구체적이고 실현할 수 있는 공약인가', '공약을 지키는 데 필요한 돈과 방법을 밝혔는가', '우리 지역에 정말 필요한 일인가']);
    const W = ['후보의 얼굴이 잘생겼는가', '공약 글씨가 크고 화려한가', '내 친구가 좋아하는 후보인가', '공약의 개수가 가장 많은가'];
    if (Math.random() < 0.5) { q.ask = '후보의 공약을 평가하는 기준으로 알맞은 것은?'; Object.assign(q, makeOptions(R, sample(W, 3))); }
    else { q.ask = '후보의 공약을 평가하는 기준으로 알맞지 않은 것은?'; Object.assign(q, makeOptions(pick(W), sample(['구체적이고 실현할 수 있는 공약인가', '공약을 지키는 데 필요한 돈과 방법을 밝혔는가', '우리 지역에 정말 필요한 일인가', '다른 사람의 권리를 해치지 않는가'], 3))); }
  },
  c5q9(q) {
    const P = [['법을 만들고 고친다', 0], ['나라의 예산을 심의하고 확정한다', 0], ['국정 감사로 정부가 일을 잘하는지 살핀다', 0], ['법에 따라 나라의 살림을 맡는다', 1], ['교육·국방·외교 같은 나랏일을 한다', 1], ['대통령이 국무 회의를 이끈다', 1], ['법에 따라 재판을 한다', 2], ['다툼이 생겼을 때 법에 따라 판단한다', 2], ['죄를 지었는지 판단하고 벌을 정한다', 2]];
    q.items = [0, 1, 2].flatMap(c => sample(P.filter(x => x[1] === c), 2));
  },
  c5q10(q) {
    if (Math.random() < 0.5) {
      q.ask = '주민이 뽑은 지역 대표가 일을 잘못할 때, 임기가 끝나기 전에 주민 투표로 물러나게 할 수 있는 제도는?';
      Object.assign(q, makeOptions('주민 소환제', ['주민 참여 예산제', '3심 제도', '국정 감사']));
      q.hint = '주민이 대표를 다시 "불러들이는(소환)" 제도야.'; q.explain = '주민 소환제: 잘못하는 지역 대표를 주민 투표로 임기 전에 물러나게 할 수 있어요.';
    } else {
      q.ask = '재판 결과에 동의하지 않으면 모두 세 번까지 재판을 받을 수 있게 한 제도는?';
      Object.assign(q, makeOptions('3심 제도', ['주민 소환제', '국민 참여 재판', '권력 분립']));
      q.hint = '재판을 몇 번까지 받을 수 있는지 떠올려 봐.'; q.explain = '3심 제도: 공정한 재판을 위해 한 사건에 대해 급이 다른 법원에서 세 번까지 재판받을 수 있어요.';
    }
  },
  c5q11(q) {
    const P = [['회사나 가게에서 일하고 월급을 받는다', 0], ['시장에서 필요한 물건을 산다', 0], ['번 돈으로 생활에 필요한 곳에 쓴다', 0], ['물건을 만들어 시장에 판다', 1], ['사람을 고용하고 임금을 준다', 1], ['더 많은 이윤을 얻으려고 새 상품을 개발한다', 1]];
    q.items = [0, 1].flatMap(c => sample(P.filter(x => x[1] === c), 2));
  },
  c5q12(q) {
    const P = [['노동자들이 모여 노동조합을 만들었다', 0], ['새로 들어온 직원이 노동조합에 가입했다', 0], ['노동조합 대표가 회사와 임금을 협상했다', 1], ['노동조합이 회사와 근무 시간을 줄이는 약속을 정했다', 1], ['요구가 받아들여지지 않자 함께 일을 멈추었다(파업)', 2], ['노동조합이 함께 모여 평화적으로 시위했다', 2]];
    q.items = [0, 1, 2].map(c => pick(P.filter(x => x[1] === c)));
  },
  c5q13(q) {
    const r = Math.random();
    if (r < 0.4) { q.ask = '녹을 닦는 세제에 페놀프탈레인 용액을 떨어뜨리니 붉게 변했어요. 이 세제는?'; Object.assign(q, makeOptions('염기성 용액', ['산성 용액', '중성 용액', '알 수 없다'])); q.hint = '페놀프탈레인 용액은 어떤 용액에서만 붉게 변할까?'; q.explain = '페놀프탈레인 용액은 염기성 용액에서 붉게 변하고, 산성 용액에서는 색이 변하지 않아요.'; }
    else if (r < 0.7) { q.ask = '배터리 단자에 묻은 액체에 푸른색 리트머스 종이를 대니 붉게 변했어요. 이 액체는?'; Object.assign(q, makeOptions('산성 용액', ['염기성 용액', '중성 용액', '물'])); q.hint = '푸른색 리트머스 종이를 붉게 바꾸는 것은?'; q.explain = '산성 용액은 푸른색 리트머스 종이를 붉게, 염기성 용액은 붉은색 리트머스 종이를 푸르게 바꿔요.'; }
    else { q.ask = '어떤 용액에 BTB 용액을 넣었더니 노란색이 되었어요. 이 용액의 성질은?'; Object.assign(q, makeOptions('산성', ['염기성', '중성', '알 수 없다'])); q.hint = 'BTB 용액은 산성에서 노란색, 염기성에서 파란색이야.'; q.explain = 'BTB 용액: 산성에서 노란색, 중성에서 초록색, 염기성에서 파란색으로 변해요.'; }
  },
  c5q14(q) {
    if (Math.random() < 0.5) {
      q.ask = '산성비 때문에 생길 수 있는 피해로 알맞은 것은?';
      Object.assign(q, makeOptions(pick(['대리석 조각상이나 건물이 녹아 깎인다', '호수의 물고기가 살기 어려워진다', '숲의 나무가 말라 죽는다']), ['하늘이 맑아지고 공기가 깨끗해진다', '흙이 염기성으로 바뀌어 식물이 잘 자란다', '바닷물의 소금기가 사라진다']));
      q.hint = '산성 용액은 대리석이나 금속을 녹이기도 해.'; q.explain = '산성비는 대리석 건물·조각상을 녹이고, 호수와 흙을 산성으로 만들어 생물이 살기 어렵게 해요.';
    } else {
      q.ask = '산성 용액에 염기성 용액을 조금씩 넣으면 어떻게 될까?';
      Object.assign(q, makeOptions('산성이 점점 약해진다', ['산성이 점점 강해진다', '아무 변화가 없다', '용액이 모두 사라진다']));
      q.hint = '산성과 염기성은 서로 성질을 약하게 만들어.'; q.explain = '산성 용액에 염기성 용액을 넣으면 산성이 점점 약해지고, 계속 넣으면 염기성으로 바뀌어요.';
    }
  },

  c4q1(q) {
    const P = [
      '골목에 불이 꺼져도\n괜찮아, 괜찮아\n옆집 창문이 나를 비추니까\n괜찮아, 괜찮아',
      '빵집 냄새가 골목을 깨운다\n아침이다, 아침이다\n수리점 셔터가 덜컹 올라간다\n아침이다, 아침이다',
      '네가 떠난 자리에도\n봄이 온다, 봄이 온다\n작은 화분에 새싹이 돋는다\n봄이 온다, 봄이 온다',
    ];
    q.passage = pick(P);
    Object.assign(q, makeOptions('말하고 싶은 마음을 강조하고 노래처럼 리듬을 만들려고', sample(['시의 줄 수를 늘려 길게 보이려고', '읽는 사람이 내용을 헷갈리게 하려고', '어려운 낱말을 쉽게 바꾸려고', '시의 제목을 숨기려고'], 3)));
  },
  c4q2(q) {
    const S = [
      ['「두 번째 책장」', ['산골 마을에 책을 좋아하는 소녀 하린이 살았다.', '마을 도서관이 문을 닫는다는 소식에 하린은 책을 모으기 시작했다.', '태풍이 몰아친 밤, 모아 둔 책이 모두 젖을 위기에 처했다.', '마을 사람들이 함께 책을 말려 작은 도서관을 다시 열었다.']],
      ['「멈춘 시계탑」', ['바닷가 도시에 낡은 시계탑을 지키는 시계공 노인이 있었다.', '시청이 시계탑을 허물고 주차장을 만들겠다고 발표했다.', '철거 날, 노인은 시계탑 꼭대기에 올라가 내려오지 않았다.', '시민들이 시계탑을 지키자는 서명을 모아 시계탑은 다시 움직였다.']],
      ['「여름의 라디오」', ['할머니 댁에 내려간 준우는 다락에서 고장 난 라디오를 발견했다.', '라디오를 고치려고 동네 수리점을 오가며 수리공 아저씨와 친해졌다.', '태풍으로 마을 전기가 끊기자, 고친 라디오만이 대피 방송을 들을 수 있었다.', '준우의 라디오 덕분에 마을 사람들이 무사히 대피했다.']],
    ];
    const [t, ev] = pick(S);
    q.ask = `${t}의 줄거리 카드가 섞였어요. 발단 → 전개 → 절정 → 결말 순서로 놓으세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)`;
    q.items = ev;
  },
  c4q3(q) {
    const BAD = ['선생님은 월급을 얼마나 받으세요?', '집 주소가 어디세요?', '그 일은 왜 그렇게 못하셨어요?', '이 동네가 싫지 않으세요? 싫으시죠?'];
    const OK = ['그 일을 시작하게 된 까닭은 무엇인가요?', '일하면서 가장 보람 있었던 때는 언제인가요?', '이 일을 하려면 어떤 준비가 필요한가요?', '동네가 예전과 어떻게 달라졌나요?'];
    if (Math.random() < 0.5) { q.ask = '동네 가게 주인을 면담하려고 해요. 면담 질문으로 알맞지 않은 것은?'; Object.assign(q, makeOptions(pick(BAD), sample(OK, 3))); }
    else { q.ask = '동네 가게 주인을 면담하려고 해요. 면담 질문으로 가장 알맞은 것은?'; Object.assign(q, makeOptions(pick(OK), sample(BAD, 3))); }
  },
  c4q4(q) {
    const IN = ['면담한 목적', '면담한 날짜와 장소', '면담한 사람(대상)', '면담하며 알게 된 점', '면담하고 느낀 점'];
    const OUT = ['면담 대상의 휴대 전화 번호', '면담 대상이 원하지 않은 개인적인 이야기', '확인하지 않은 친구의 소문', '면담과 관계없는 내 하루 일과'];
    if (Math.random() < 0.5) { q.ask = '면담 보고서에 들어갈 내용으로 알맞은 것은?'; Object.assign(q, makeOptions(pick(IN), sample(OUT, 3))); }
    else { q.ask = '면담 보고서에 들어갈 내용으로 알맞지 않은 것은?'; Object.assign(q, makeOptions(pick(OUT), sample(IN, 3))); }
  },
  c4q5(q) {
    const [a, b, c] = pick([[3, 4, 8], [1, 2, 6], [2, 3, 9], [3, 5, 10], [5, 6, 12], [3, 4, 12], [2, 5, 10], [7, 8, 16], [4, 5, 10]]);
    const ans = a * c / b;
    q.ask = `전선 ${a}/${b} m를 ${1}/${c} m씩 자르면 몇 도막이 될까?`;
    q.fields = [['도막', ans]]; q.unitLabel = '도막';
    q.hint = `${a}/${b} ÷ 1/${c} → 분모를 ${c}로 같게 만들어 봐. ${a * c / b}/${c} ÷ 1/${c} = ?`;
    q.explain = `${a}/${b} ÷ 1/${c} = ${a * c / b}/${c} ÷ 1/${c} = ${ans} → ${ans}도막`;
  },
  c4q6(q) {
    let p, d, n, num; do { d = pick([3, 4, 5, 6]); p = ri(2, d - 1); n = ri(2, 5); num = n * p; } while (gcd(p, d) > 1 || num % d === 0 || num < d);
    const w = Math.floor(num / d), r = num % d, g = gcd(r, d);
    q.ask = `밀가루 ${w}과 ${r / g}/${d / g} kg을 한 번에 ${p}/${d} kg씩 쓰면 빵을 몇 번 구울 수 있을까?`;
    q.fields = [['횟수', n]]; q.unitLabel = '번';
    q.hint = `대분수를 가분수로 바꿔 봐. ${w}과 ${r / g}/${d / g} = ${num}/${d}. 그다음 ${num}/${d} ÷ ${p}/${d} 은 분자끼리 나누면 돼.`;
    q.explain = `${w}과 ${r / g}/${d / g} ÷ ${p}/${d} = ${num}/${d} ÷ ${p}/${d} = ${num} ÷ ${p} = ${n}번`;
  },
  c4q7(q) {
    let Hm, sum; do { Hm = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (Math.random() < 0.2 ? 0 : ri(1, 3)))); sum = Hm.flat().reduce((a, b) => a + b, 0); } while (sum < 9 || sum > 16 || Hm[2].every(v => !v));
    q.ask = '진열대 모형을 위에서 본 모양에, 각 자리에 쌓인 쌓기나무 수를 적었어요. 똑같이 쌓으려면 쌓기나무가 모두 몇 개 필요할까?';
    q.fields = [['쌓기나무', sum]];
    q.figure = () => topViewTable(Hm);
    q.hint = '칸에 적힌 수가 그 자리 기둥의 높이야. 모든 수를 더해 봐.';
    q.explain = `${Hm.flat().filter(v => v).join(' + ')} = ${sum}개`;
  },
  c4q8(q) {
    const R = 2, C = 3; let Hm;
    do { Hm = Array.from({ length: R }, () => Array.from({ length: C }, () => ri(0, 3))); Hm[R - 1] = Hm[R - 1].map(v => Math.max(1, v)); } while (Math.max(...Hm.flat()) < 2 || Hm.flat().filter(v => v).length < 4);
    const key = M => M.map(r => r.join('')).join('|');
    const cands = [];
    const mut = f => { const M = Hm.map(r => r.slice()); f(M); if (M.flat().every(v => v >= 0 && v <= 3) && M[R - 1].every(v => v >= 1)) cands.push(M); };
    for (let c = 0; c < C; c++) { mut(M => M[R - 1][c]++); mut(M => M[R - 1][c]--); mut(M => { M[0][c] = M[0][c] ? 0 : 2; }); }
    mut(M => M.forEach(r => r.reverse()));
    const seen = new Set([key(Hm)]); const wrong = [];
    for (const M of shuffle(cands)) { if (seen.has(key(M))) continue; seen.add(key(M)); wrong.push(M); if (wrong.length === 2) break; }
    const opts = shuffle([Hm, ...wrong]);
    q.ask = '건축 모형을 층별로 위에서 본 모양이에요. 이 모양대로 쌓은 입체를 골라 보세요.';
    q.figure = () => layerViews(Hm);
    q.nets = opts.map(M => svgCubes(M)); q.answer = opts.indexOf(Hm);
    q.explain = `각 자리 높이: 뒷줄 ${Hm[0].join(', ')} / 앞줄 ${Hm[1].join(', ')} (0은 빈자리). 쌓기나무는 모두 ${Hm.flat().reduce((a, b) => a + b, 0)}개예요.`;
  },
  c4q9(q) {
    const R = ['비무장 지대(DMZ) 둘레에 누구나 걸을 수 있는 평화의 길을 만들었다', '임진각에 평화누리 공원을 만들어 평화를 바라는 행사를 연다', '전쟁 때 끊긴 철길의 역(도라산역)을 남북을 잇는 꿈의 장소로 가꾸었다'];
    const W = ['옛 궁궐을 복원해 관광객에게 개방했다', '바닷가에 새 공항을 지어 외국과 오가게 했다', '도시 한가운데 높은 전망 타워를 세웠다', '오래된 시장을 허물고 대형 마트를 지었다'];
    q.ask = '분단의 아픔이 담긴 곳을 평화의 장소로 바꾼 예로 알맞은 것은?';
    Object.assign(q, makeOptions(pick(R), sample(W, 3)));
  },
  c4q10(q) {
    const P = [['남북 정상이 만나 정상 회담을 열었다', 0], ['남북한이 서로 존중하기로 한 합의서를 발표했다', 0], ['헤어진 이산가족이 만나는 상봉 행사를 열었다', 1], ['국제 경기 대회에서 남북 선수단이 함께 입장했다', 1], ['남북 예술단이 서로 오가며 공연을 했다', 1], ['개성 공단에서 남북이 함께 물건을 만들었다', 2], ['끊어진 남북 철도와 도로를 다시 잇는 공사를 했다', 2]];
    q.items = [...sample(P.filter(x => x[1] === 0), 2), ...sample(P.filter(x => x[1] === 1), 2), ...sample(P.filter(x => x[1] === 2), 2)];
  },
  c4q11(q) {
    if (Math.random() < 0.5) {
      q.ask = '1987년 6월 민주 항쟁의 결과로 알맞은 것은?';
      Object.assign(q, makeOptions('국민이 대통령을 직접 뽑는 대통령 직선제로 헌법이 바뀌었다', ['대통령을 체육관에서 대표들이 뽑게 되었다', '지방 자치 제도가 처음 없어졌다', '국회가 문을 닫았다']));
    } else {
      q.ask = '시민들이 "호헌 철폐, 독재 타도"를 외치며 대통령 직선제를 요구한 사건은?';
      Object.assign(q, makeOptions('6월 민주 항쟁 (1987년)', sample(['4·19 혁명 (1960년)', '5·18 민주화 운동 (1980년)', '3·1 운동 (1919년)'], 3)));
      q.explain = '1987년 6월 민주 항쟁으로 국민이 대통령을 직접 뽑는 대통령 직선제로 헌법이 바뀌었어요.';
    }
  },
  c4q12(q) {
    const L = pick(['섬유·가발·신발 공장에서 많은 사람이 손으로 물건을 만드는 사진', '옷감을 짜는 방직 공장과 가발 공장 사진']);
    const Hv = pick(['큰 제철소와 배를 만드는 조선소 사진', '석유 화학 공장과 제철소의 높은 굴뚝 사진']);
    const A = pick(['자동차 조립 공장과 텔레비전·전자 제품 공장 사진', '수출용 자동차가 배에 실리고 컬러텔레비전이 만들어지는 사진']);
    q.ask = '옛 공장 사진첩의 사진이 섞였어요. 우리나라 산업이 발달한 순서대로 놓으세요. (두 칸을 차례로 누르면 자리가 바뀌어요.)';
    q.items = [L, Hv, A];
  },
  c4q13(q) {
    if (Math.random() < 0.5) {
      q.ask = '낮과 밤이 생기는 까닭으로 알맞은 것은?';
      Object.assign(q, makeOptions('지구가 하루에 한 바퀴씩 자전하기 때문에', ['지구가 일 년에 한 바퀴씩 공전하기 때문에', '태양이 지구 둘레를 하루에 한 바퀴 돌기 때문에', '달이 태양 빛을 가리기 때문에']));
    } else {
      q.ask = '하루 동안 태양이 동쪽에서 떠서 서쪽으로 지는 것처럼 보이는 까닭은?';
      Object.assign(q, makeOptions('지구가 서쪽에서 동쪽으로 자전하기 때문에', ['지구가 동쪽에서 서쪽으로 자전하기 때문에', '태양이 실제로 하늘을 가로질러 움직이기 때문에', '지구가 태양 둘레를 공전하기 때문에']));
      q.explain = '지구가 서쪽에서 동쪽으로 자전하므로, 태양은 동쪽에서 떠서 서쪽으로 지는 것처럼 보여요.';
    }
  },
  c4q14(q) {
    q.ask = q.ask || '계절에 따라 밤하늘에 보이는 별자리가 달라지는 까닭으로 알맞은 것은?';
    Object.assign(q, makeOptions('지구가 태양 둘레를 일 년에 한 바퀴씩 공전하기 때문에', ['지구가 하루에 한 바퀴씩 자전하기 때문에', '별자리가 계절마다 스스로 자리를 옮기기 때문에', '여름에는 별빛이 더 약해지기 때문에']));
  },

  c3q1(q) {
    const ADS = ['"이 영양제만 먹으면 100% 키가 큰다!"', '"이 운동화만 신으면 누구나 달리기 1등!"', '"이 학습 앱 하나면 성적이 무조건 오른다!"', '"이 물만 마시면 감기에 절대 걸리지 않는다!"'];
    q.passage = pick(ADS);
    Object.assign(q, makeOptions('근거 없이 모든 사람에게 효과가 있다고 단정했다', sample(['광고하는 물건 이름이 너무 어렵다', '광고 글씨가 너무 크다', '가격을 알려 주지 않았다', '광고에 사진이 들어 있다', '광고 문장이 짧다'], 3)));
  },
  c3q2(q) {
    const BAD = ['로봇은 모두 위험한 기계입니다.', '로봇과 일하는 사람은 다 바보입니다!', '로봇 때문에 우리 도시는 곧 망할 것입니다!', '휴머노이드는 절대 믿으면 안 되는 거짓말쟁이입니다.'];
    const OK = ['지난달 시내 공장에서 로봇 오작동 사고가 2건 있었습니다.', '우리 모임은 매주 토요일 시민회관에서 열립니다.', '일자리 문제에 대한 시민 의견을 듣고 싶습니다.', '로봇 안전 기준을 더 꼼꼼히 정하자고 제안합니다.'];
    const nb = ri(1, 2); q.segs = shuffle([...sample(BAD, nb).map(t => [t, true]), ...sample(OK, 4 - nb).map(t => [t, false])]);
  },
  c3q3(q) {
    if (Math.random() < 0.5) return mixOptions(q);
    q.ask = '카드 뉴스를 만들 때 지켜야 할 점으로 알맞은 것은?';
    Object.assign(q, makeOptions('사실을 확인하고 자료의 출처를 밝힌다', ['눈길을 끌도록 내용을 부풀려 쓴다', '한 장에 글을 최대한 많이 넣는다', '다른 사람의 사진을 허락 없이 쓴다']));
    q.hint = '보는 사람이 믿고 볼 수 있으려면 무엇이 필요할까?'; q.explain = '카드 뉴스는 짧은 만큼 사실을 확인하고 출처를 밝히며, 저작권을 지켜야 해요.';
  },
  c3q5(q) {
    const n = pick([2, 3, 4]), b = pick([4, 5, 6, 7, 8, 9]); let a; do a = ri(1, b - 1); while (gcd(a, b) > 1);
    const num = a, den = b * n, g = gcd(num, den);
    q.ask = `양액 ${a}/${b} L를 화분 ${n}개에 똑같이 나누어 주려고 해요. 화분 하나에 몇 L씩 줄까? (기약분수로)`;
    q.fields = [['분자', num / g], ['분모', den / g]]; q.unitLabel = ''; q.fracUnit = 'L';
    q.hint = `${a}/${b} ÷ ${n} = ${a}/${b} × 1/${n} 이야.`;
    q.explain = `${a}/${b} ÷ ${n} = ${a}/${b * n}${g > 1 ? ` = ${num / g}/${den / g}` : ''} L`;
  },
  c3q6(q) {
    let a, n; do { n = pick([2, 3, 4, 5]); a = ri(n + 1, n * 3); } while (a % n === 0);
    const g = gcd(a, n);
    q.ask = `빵 ${a}개를 ${n}명이 똑같이 나누어 먹으려고 해요. 한 명의 몫을 가분수로 나타내면 몇 개일까? (기약분수로)`;
    q.fields = [['분자', a / g], ['분모', n / g]]; q.unitLabel = ''; q.fracUnit = '개';
    q.hint = `(자연수) ÷ (자연수)의 몫은 나누어지는 수를 분자, 나누는 수를 분모로 쓰면 돼. ${a} ÷ ${n} = ?/?`;
    q.explain = `${a} ÷ ${n} = ${a}/${n}${g > 1 ? ` = ${a / g}/${n / g}` : ''}개`;
  },
  c3q7(q) {
    const opts = [[20, 15], [20, 12], [25, 20], [40, 30], [50, 35], [10, 7], [25, 15], [40, 26], [20, 9]];
    const [T, M] = pick(opts), g = gcd(M, T);
    q.ask = `공을 ${T}번 던져 ${M}번 넣었어요. 던진 횟수에 대한 넣은 횟수의 비율(성공률)을 기약분수와 백분율로 나타내 보세요.`;
    q.fields = [['분자', M / g], ['분모', T / g], ['백분율(%)', M * 100 / T]]; q.unitLabel = '';
    q.hint = `비율 = (넣은 횟수) ÷ (던진 횟수) = ${M}/${T}. 백분율은 비율에 100을 곱해.`;
    q.explain = `${M}/${T} = ${M / g}/${T / g}, ${M / g}/${T / g} × 100 = ${M * 100 / T}%`;
  },
  c3q8(q) {
    let A, B; do { A = [pick([20, 25, 30]), 0]; A[1] = ri(Math.ceil(A[0] * 0.4), A[0] - 2); B = [pick([24, 25, 28, 32]), 0]; B[1] = ri(Math.ceil(B[0] * 0.4), B[0] - 2); } while (Math.abs(A[1] / A[0] - B[1] / B[0]) < 0.04 || A[0] === B[0] || A[1] === B[1] || (A[1] - B[1]) * (A[1] / A[0] - B[1] / B[0]) > 0); // 찬성한 사람이 더 많은 반은 늘 찬성률이 더 낮게 → '사람 수가 많은 반' 보기가 정답과 겹치지 않음
    if (Math.random() < 0.5) [A, B] = [B, A]; // 정답이 1반·2반 고르게
    const ra = A[1] / A[0], rb = B[1] / B[0], pct = r => Math.round(r * 1000) / 10;
    q.ask = `학급 대표 선거에서 "학급 규칙 바꾸기"에 1반은 ${A[0]}명 중 ${A[1]}명, 2반은 ${B[0]}명 중 ${B[1]}명이 찬성했어요. 찬성률이 더 높은 반은?`;
    const right = ra > rb ? '1반' : '2반';
    const more = A[1] > B[1] ? '1반' : '2반';
    Object.assign(q, makeOptions(right, [right === '1반' ? '2반' : '1반', `찬성한 사람 수가 더 많은 ${more}`, '두 반의 찬성률이 같다']));
    q.hint = '반마다 사람 수가 다르니까, 찬성한 사람 수만 보면 안 돼. (찬성한 사람) ÷ (반 전체) 를 비교해.';
    q.explain = `1반 ${A[1]}/${A[0]} ≈ ${pct(ra)}%, 2반 ${B[1]}/${B[0]} ≈ ${pct(rb)}% → ${right}의 찬성률이 더 높아요.`;
  },
  c3q10(q) {
    const ROLE = ['사회 문제를 알려 사람들이 관심을 갖게 한다', '권력을 가진 사람이나 기관을 감시하고 비판한다', '여러 사람의 다양한 의견을 전한다', '정책이나 사건에 대한 정보를 제공한다'];
    const NOT = ['특정 집단의 의견만 골라 사실처럼 전한다', '확인하지 않은 소문을 먼저 퍼뜨린다', '광고주에게 불리한 사실을 숨긴다'];
    q.ask = '민주주의 사회에서 미디어가 하는 역할이 아닌 것은?';
    Object.assign(q, makeOptions(pick(NOT), sample(ROLE, 3)));
  },
  c3q11(q) {
    const R = ['강물을 끌어 와 농사를 짓고, 강가에 마을과 도시가 발달했다', '강을 따라 배로 물건을 실어 나른다'];
    const W = ['눈 덮인 높은 산에서 스키장을 운영한다', '갯벌에서 조개를 캐고 굴을 기른다', '모래 언덕 사이 오아시스에서 대추야자를 기른다', '바닷가 절벽 위에 등대를 세운다'];
    Object.assign(q, makeOptions(pick(R), sample(W, 3)));
  },
  c3q12(q) {
    const G = ['조개와 굴을 기르는 양식장', '갯벌 체험 학습장', '갯벌에서 낙지와 조개를 잡는 일'], S = ['해수욕장과 바닷가 관광지', '모래 해변의 축제와 캠핑장', '해변 산책로와 숙박 시설'];
    q.items = [...sample(G, 2).map(t => [t, 0]), ...sample(S, 2).map(t => [t, 1])];
  },
  c3q13(q) {
    const P = [{ id: 'nucleus', name: '핵' }, { id: 'wall', name: '세포벽' }];
    q.parts = shuffle(P);
  },
  q5(q) {
    const kind = pick(['prism', 'pyramid']), n = ri(3, 8), nm = NUM[n] + (kind === 'prism' ? '기둥' : '뿔');
    q.ask = `이 ${nm} 부품의 꼭짓점, 모서리, 면은 각각 몇 개일까?`;
    q.solid = [kind, n];
    if (kind === 'prism') {
      q.fields = [['꼭짓점', 2 * n], ['모서리', 3 * n], ['면', n + 2]];
      q.hint = `위아래 ${NUM[n]}형 두 장, 옆면은 몇 장이야? 꼭짓점은 ${NUM[n]}형 한 장에 ${n}개씩이고.`;
      q.explain = `n각기둥: 꼭짓점 2n, 모서리 3n, 면 n+2 → ${nm}은 ${2 * n}, ${3 * n}, ${n + 2}이에요.`;
    } else {
      q.fields = [['꼭짓점', n + 1], ['모서리', 2 * n], ['면', n + 1]];
      q.hint = `밑면 ${NUM[n]}형의 꼭짓점 ${n}개에 꼭대기 꼭짓점 1개를 더해 봐. 옆면 삼각형은 몇 장일까?`;
      q.explain = `n각뿔: 꼭짓점 n+1, 모서리 2n, 면 n+1 → ${nm}은 ${n + 1}, ${2 * n}, ${n + 1}이에요.`;
    }
  },
  q6(q) {
    const n = pick([4, 5, 6]), nm = NUM[n] + '기둥';
    q.ask = `펼쳐진 상자를 접어 ${nm}을 만들려고 해요. ${nm}의 전개도를 골라 보세요.`;
    const nets = [svgPrismNet(n, { rects: n - 1, top: 0, bottom: 2 }), svgPrismNet(n, { rects: n, top: 1, bottom: 3 % n }), svgPrismNet(n, { rects: n, top: 1, both: true })];
    const idx = shuffle([0, 1, 2]); q.nets = idx.map(i => nets[i]); q.answer = idx.indexOf(1); q.fold = ['prism', n];
    q.hint = `옆면이 몇 장 필요한지부터 세 봐. 밑면은 ${NUM[n]}형 두 장이 위아래에 하나씩이고.`;
    q.explain = `${nm}의 전개도는 옆면(직사각형) ${n}개와 서로 마주 보는 밑면 2개로 이루어져요.`;
  },
  q7(q) {
    const a = ri(6, 15), b = ri(3, a - 1), c = ri(2, 9), S = (a * b + b * c + a * c) * 2;
    q.ask = `가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 상자를 빈틈없이 포장하려면 포장지가 적어도 몇 cm² 필요할까?`;
    q.fields = [['겉넓이', S]];
    q.hint = `서로 마주 보는 면이 세 쌍 있어. (${a}×${b} + ${b}×${c} + ${a}×${c}) × 2 를 해 봐.`;
    q.explain = `(${a * b} + ${b * c} + ${a * c}) × 2 = ${S} cm²`;
  },
  q8(q) {
    const k = ri(1, 9), v = ri(0, 1);
    if (v === 0) {
      q.ask = `재고표의 단위를 맞춰야 해요. ${k} m³는 몇 cm³일까?`;
      Object.assign(q, makeOptions(`${won(k * 1e6)} cm³`, [`${won(k * 1e3)} cm³`, `${won(k * 1e4)} cm³`, `${won(k * 1e5)} cm³`]));
      q.explain = `1 m³ = 100 × 100 × 100 = 1,000,000 cm³ → ${k} m³ = ${won(k * 1e6)} cm³`;
    } else {
      q.ask = `재고표에 ${won(k * 1e6)} cm³라고 적혀 있어요. 몇 m³일까?`;
      Object.assign(q, makeOptions(`${k} m³`, [`${k * 10} m³`, `${k * 100} m³`, `${won(k * 1000)} m³`]));
      q.explain = `1,000,000 cm³ = 1 m³ → ${won(k * 1e6)} cm³ = ${k} m³`;
    }
  },
  c2q1(q) {
    const W = [
      ['결코', '나는 결코 포기할 것이다.', '나는 결코 포기하지 않을 것이다.', '"결코"는 "~지 않다"처럼 부정하는 말과 짝을 이뤄.'],
      ['절대로', '그는 절대로 약속을 지킬 것이다.', '그는 절대로 약속을 어기지 않을 것이다.', '"절대로"는 "~지 않다"처럼 부정하는 말과 짝을 이뤄.'],
      ['꿈은', '내 꿈은 과학자가 되고 싶다.', '내 꿈은 과학자가 되는 것이다.', '"내 꿈은"으로 시작하면 "~이다"로 끝나야 해.'],
      ['왜냐하면', '왜냐하면 날씨가 너무 더웠다.', '왜냐하면 날씨가 너무 더웠기 때문이다.', '"왜냐하면"은 "~때문이다"와 짝을 이뤄.'],
      ['만약', '만약 비가 오니까 행사를 미룰 것이다.', '만약 비가 온다면 행사를 미룰 것이다.', '"만약"은 "~면, ~다면"과 짝을 이뤄.'],
      ['비록', '비록 힘들어서 끝까지 해 보겠다.', '비록 힘들지만 끝까지 해 보겠다.', '"비록"은 "~지만, ~더라도"와 짝을 이뤄.'],
    ];
    const R = [['왜냐하면', '왜냐하면 날씨가 너무 더웠기 때문이다.'], ['비록', '비록 힘들지만 끝까지 해 보겠다.'], ['만약', '만약 비가 온다면 행사를 미룰 것이다.'], ['결코', '나는 결코 포기하지 않을 것이다.'], ['꿈은', '내 꿈은 과학자가 되는 것이다.'], ['절대로', '그는 절대로 거짓말을 하지 않는다.'], ['아마', '아마 내일은 비가 올 것이다.'], ['마치', '마치 꿈을 꾸는 것 같았다.']];
    const w = pick(W); const rights = sample(R.filter(r => r[0] !== w[0]), 3).map(r => r[1]);
    Object.assign(q, makeOptions(w[1], rights)); q.hint = w[3]; q.explain = `→ "${w[2]}"처럼 고쳐야 호응이 맞아요.`;
  },
  c2q2(q) {
    const P = [
      ['정전이 될수도 있으니 냉장고문을 자주 열지마세요.', '정전이 될 수도 있으니 냉장고 문을 자주 열지 마세요.', '"수"와 "마세요"의 "말다"는 앞말과 띄어 써. "냉장고 문"은 두 낱말이야.', '의존 명사 "수", 보조 용언 "말다", 낱말과 낱말 사이는 띄어 써요.'],
      ['더위를 피할곳이 없으면 무더위쉼터로 오세요.', '더위를 피할 곳이 없으면 무더위 쉼터로 오세요.', '"곳"은 앞말과 띄어 써. "무더위 쉼터"는 두 낱말이야.', '의존 명사 "곳"과 낱말과 낱말 사이는 띄어 써요.'],
      ['물을 자주마시고 낮에는 밖에 나가지마세요.', '물을 자주 마시고 낮에는 밖에 나가지 마세요.', '"자주"와 "마시고"는 서로 다른 낱말이야. "말다"도 앞말과 띄어 써.', '낱말과 낱말 사이, 보조 용언 "말다"는 띄어 써요.'],
      ['정전중에는 승강기를 탈수 없으니 계단을 이용해주세요.', '정전 중에는 승강기를 탈 수 없으니 계단을 이용해 주세요.', '"중"과 "수"는 앞말과 띄어 써. "이용해 주세요"도 띄어 써.', '의존 명사 "중", "수"와 "-어 주다"는 띄어 써요.'],
    ];
    const p = pick(P); q.text = p[0]; q.target = p[1]; q.hint = p[2]; q.explain = p[3];
  },
  c2q3(q) {
    const PV = ['먼 친척보다 가까운 이웃이 낫다', '소 잃고 외양간 고친다', '백지장도 맞들면 낫다', '원숭이도 나무에서 떨어진다', '가는 날이 장날'];
    const S = [
      ['"에어컨이 고장 나서 힘들었는데, 옆집 사람이 선풍기를 빌려줬지 뭐야. 멀리 사는 조카는 연락도 없고…"', 0, '멀리 있는 가족보다 가까이 있는 사람이 더 도움이 된 상황이야.', '어려울 때는 멀리 사는 친척보다 가까이 사는 이웃이 더 도움이 된다는 뜻이에요.'],
      ['"손전등을 미리 사 둘걸… 정전이 되고 나서야 사러 뛰어다니네."', 1, '일이 벌어진 뒤에야 준비하는 상황이야.', '일을 그르친 뒤에 뉘우치거나 대비해도 소용없다는 뜻이에요.'],
      ['"선풍기 하나로는 어림도 없었는데, 이웃들이 하나씩 모아 오니 쉼터가 시원해졌어!"', 2, '여럿이 힘을 합친 상황이야.', '쉬운 일도 함께 하면 더 쉽다는 뜻이에요.'],
      ['"수리 박사라던 토니 아저씨도 오늘은 퓨즈를 거꾸로 끼우셨대."', 3, '아주 잘하는 사람도 실수할 때가 있다는 상황이야.', '아무리 익숙하고 잘하는 사람도 실수할 수 있다는 뜻이에요.'],
      ['"모처럼 시원한 도서관에 갔더니 하필 오늘 정전으로 문을 닫았대."', 4, '하려던 일이 공교롭게 어긋난 상황이야.', '일을 보러 갔는데 뜻하지 않은 일이 생겼다는 뜻이에요.'],
    ];
    const s = pick(S); q.passage = s[0];
    Object.assign(q, makeOptions(PV[s[1]], sample(PV.filter((_, i) => i !== s[1]), 3))); q.hint = s[2]; q.explain = s[3];
  },
  c2q4(q) {
    const P = [
      ['아침 9시에 순환센터에 도착했다.', '분류장을 지나 수리 대기 선반으로 갔다.', '점심을 먹고 2층 관찰실로 이동했다.', '마지막으로 전시관에 들렀다.'],
      ['컨베이어에서 하루 2톤의 폐가전이 분류된다고 한다.', '고장 난 라디오도 부품을 바꾸면 다시 쓸 수 있다고 들었다.', '안내 로봇이 플라스틱은 일곱 종류로 나뉜다고 설명했다.', '선반에는 수리를 기다리는 선풍기가 줄지어 있었다.'],
      ['버려진 물건이 다시 쓰인다니 놀라웠다.', '나도 물건을 쉽게 버리지 말아야겠다.', '쓰레기가 이렇게 많다니 마음이 무거웠다.', '로봇들이 고마운 일을 한다는 생각이 들었다.'],
    ];
    q.items = P.flatMap((list, k) => sample(list, 2).map(t => [t, k]));
  },
  c2q5(q) {
    let v;
    do { const c = pick([35, 40, 45]); const a = ri(3, 6) * 5, b = ri(2, 5) * 5; v = [c, a, b, 100 - c - a - b]; } while (v[3] < 5 || new Set(v).size < 4 || Math.max(...v.slice(1)) >= v[0]);
    const names = ['냉방', '가전', '기타', '조명'], data = names.map((n, i) => ({ n, v: v[i] })).sort((x, y) => y.v - x.v);
    data.push(data.splice(data.findIndex(d => d.n === '기타'), 1)[0]);
    q.figure = () => svgPie(data);
    const t = pick(data.filter(d => d.n !== '기타'));
    q.ask = `여름철 가정 전력 사용 원그래프예요. ${t.n}에 쓰는 전력은 전체의 몇 %일까?`;
    Object.assign(q, makeOptions(`${t.v}%`, data.filter(d => d !== t).map(d => `${d.v}%`)));
    q.hint = `"${t.n}" 조각에 적힌 비율을 찾아봐.`;
  },
  c2q6(q) {
    let L, p; do { L = pick([10, 20, 30, 40]); p = pick([10, 20, 25, 30, 40, 50, 60, 75]); } while ((L * p) % 100);
    const x = L * p / 100;
    if (Math.random() < 0.5) {
      q.ask = `길이가 ${L} cm인 띠그래프에서 ${p}%를 차지하는 부분은 몇 cm일까?`; q.fields = [['길이', x]]; q.unitLabel = 'cm';
      q.hint = `${L} × ${p}/100 = ?`; q.explain = `${L} cm × ${p}/100 = ${x} cm`;
    } else {
      q.ask = `길이가 ${L} cm인 띠그래프에서 ${x} cm인 부분은 전체의 몇 %일까?`; q.fields = [['비율', p]]; q.unitLabel = '%';
      q.hint = `${x} ÷ ${L} × 100 = ?`; q.explain = `${x} ÷ ${L} × 100 = ${p}%`;
    }
  },
  c2q7(q) {
    const C = ['열대', '건조', '온대', '냉대', '한대', '고산'];
    const S = [
      ['땅에서 띄워 짓는 고상 가옥에 살았어요', 0, '덥고 비가 많아서 땅의 습기와 벌레를 피하려고 바닥을 띄워.'],
      ['흙벽돌로 벽을 두껍게 쌓고 창을 작게 낸 집에 살았어요', 1, '비가 적고 낮에 뜨거워서 흙벽을 두껍게 쌓아.'],
      ['사계절이 뚜렷해서 계절마다 옷을 바꿔 입었어요', 2, '사계절이 뚜렷한 곳, 우리나라와 비슷한 기후야.'],
      ['넓은 침엽수림의 나무로 통나무집을 지었어요', 3, '겨울이 길고 추우며 침엽수림이 넓은 기후야.'],
      ['순록을 따라 이동하며 살았어요', 4, '일 년 내내 아주 추운 곳이야.'],
      ['일 년 내내 봄 같은 높은 산지에서 감자를 길렀어요', 5, '적도 근처라도 높은 산지는 서늘해.'],
    ];
    const s = pick(S); q.ask = `"우리 고향에서는 ${s[0]}." 이 생활 모습이 나타나는 기후는?`;
    Object.assign(q, makeOptions(C[s[1]] + ' 기후', sample(C.filter((_, i) => i !== s[1]), 3).map(c => c + ' 기후'))); q.hint = s[2];
    q.explain = '기후에 따라 사람들의 집, 옷, 하는 일이 달라져요.';
  },
  c2q8(q) {
    const P = [['바닥을 높이 띄운 고상 가옥', '얇고 헐렁한 옷을 입는 생활'], ['흙벽돌로 벽을 두껍게 쌓은 집', '오아시스 근처에서 대추야자를 기르는 생활'], ['순록을 따라 이동하며 사는 생활', '두꺼운 털옷과 가죽 장화를 입는 생활'], ['알파카를 기르고 판초를 입는 생활', '높은 산지에서 감자를 기르는 생활']];
    q.items = P.map((l, k) => [pick(l), k]);
  },
  c2q9(q) { Object.assign(q, makeOptions(pick(['국민 소득 증가', '수출 증가', '생활 수준 향상']), sample(['환경 오염', '빈부 격차', '노사 갈등', '도시 주택 부족', '교통 혼잡'], 3))); },
  c2q10(q) {
    const P = [['법과 제도를 만들어 환경 기준을 정한다', '복지 제도로 어려운 사람을 돕는다'], ['일하는 환경을 개선하고 친환경 기술을 개발한다', '이익의 일부를 사회에 돌려준다'], ['자신의 권리를 알고 책임감 있게 일한다', '안전 수칙을 지키며 맡은 일을 성실히 한다'], ['에너지를 아끼고 환경 보호를 실천한다', '쓰레기를 분리배출하고 일회용품을 줄인다']];
    q.items = P.map((l, k) => [pick(l), k]);
  },
  c2q13(q) {
    const T = ['젖은 손으로 플러그를 만지지 않는다.', '쓰지 않는 전기 기구의 플러그는 뽑아 둔다.', '플러그를 뽑을 때는 몸체를 잡고 뽑는다.', '전선 껍질이 벗겨진 기구는 쓰지 않는다.'];
    const F = ['콘센트 하나에 플러그를 여러 개 꽂아 쓴다.', '전선을 잡아당겨서 플러그를 뽑는다.', '물 묻은 손으로 스위치를 켠다.', '전선을 무거운 가구 밑에 깔아 둔다.'];
    const nt = ri(1, 3); q.items = [...sample(T, nt).map(t => [t, true]), ...sample(F, 4 - nt).map(t => [t, false])];
  },
  c6q1(q) {
    const T = pick([
      ['"모두 지금 바로 2층 대피소로 올라가야 합니다"', '시청 재난 문자에 따르면 30분 안에 1층까지 물이 찰 수 있다', ['제가 그렇게 느끼니까요', '옆 동네 사람들도 다 올라갔다고 들었으니까요', '2층이 더 따뜻해 보이니까요']],
      ['"비상 전력은 의료 장비에 먼저 써야 합니다"', '대피소에 산소 발생기를 쓰는 주민이 3명 있고, 전기가 끊기면 1시간도 버티기 어렵다', ['원래 그렇게 하는 거니까요', '제가 대피소 관리인이니까요', '의료 장비가 비싸 보이니까요']],
      ['"지하 차도로는 절대 가면 안 됩니다"', '기상청 자료에 따르면 지하 차도는 비가 오면 10분 만에 1 m 넘게 물이 찰 수 있다', ['지하 차도는 어둡고 무서우니까요', '어떤 사람이 그렇게 말하던데요', '지하 차도는 오래돼서요']],
    ]);
    q.ask = `확성기 연설: ${T[0]} — 이 주장의 근거로 가장 타당한 것은?`;
    Object.assign(q, makeOptions(T[1], T[2]));
  },
  c6q2(q) {
    q.items = shuffle([...sample(['누가 만든 카드 뉴스인지', '언제 만든 정보인지', '근거 자료가 함께 있는지', '사실과 의견을 구분했는지', '지나치게 부풀린 표현이 있는지'], 3).map(t => [t, 0]), ...sample(['글씨체가 예쁜지', '좋아요 수가 많은지', '그림이 귀여운지', '친구가 먼저 보냈는지', '카드 장 수가 많은지'], 3).map(t => [t, 1])]);
  },
  c6q3(q) {
    const r = Math.random();
    if (r < 0.5) { q.ask = '밤새 휴대폰으로 폭풍 영상을 보는 중학생에게 알려 줄 바람직한 매체 이용 습관은?'; Object.assign(q, makeOptions(pick(['이용할 시간을 미리 정하고 지킨다', '필요한 정보만 믿을 만한 곳에서 골라 본다']), ['자극적인 영상일수록 끝까지 본다', '잠을 줄여서라도 새 소식을 계속 확인한다', '여러 사람이 공유한 영상은 무조건 믿는다'])); }
    else { q.ask = '재난 상황에서 매체를 바르게 이용하는 모습은?'; Object.assign(q, makeOptions(pick(['재난 문자와 공공 기관 발표를 먼저 확인한다', '정보를 공유하기 전에 출처와 날짜를 확인한다']), ['처음 본 소식을 바로 단체 대화방에 올린다', '조회 수가 높은 영상만 믿는다', '배터리가 닳을 때까지 영상을 본다'])); }
  },
  c6q4(q) {
    const R = pick(['"넥서스 로봇이 일부러 둑을 무너뜨렸대!"', '"3구역 대피소는 벌써 꽉 찼대!"', '"내일 아침까지 수돗물을 마시면 안 된대!"']);
    q.ask = `확인되지 않은 소문 ${R}를 그대로 퍼뜨리면 생길 수 있는 문제는?`;
    Object.assign(q, makeOptions(pick(['사람들이 잘못된 정보로 판단해 위험해질 수 있다', '억울한 사람이 피해를 보고 서로 불신이 생긴다']), ['정보가 더 정확해진다', '아무 문제도 생기지 않는다', '공식 발표가 더 빨리 나온다']));
  },
  c6q5(q) {
    let n, per; do { n = ri(3, 9); per = ri(4, 19) / 10; } while (Number.isInteger(per));
    const tot = Math.round(n * per * 10) / 10;
    q.ask = `둑 ${tot} km에 모래주머니를 쌓으려고 ${n}구간으로 똑같이 나눴어요. 한 구간은 몇 km일까?`;
    q.fields = [['한 구간', per]]; q.hint = `${tot} ÷ ${n}. 자연수의 나눗셈처럼 계산하고 소수점을 위로 올려 찍어.`; q.explain = `${tot} ÷ ${n} = ${per} (km)`;
  },
  c6q6(q) {
    const n = pick([4, 5, 8]); let pc; do { pc = ri(105, 295); } while (pc % 100 === 0 || (n === 8 && pc % 25 !== 0) || (n === 4 && pc % 25 !== 0));
    const tot = n * pc / 100, per = pc / 100;
    q.ask = `담요를 만들 천 ${tot} m를 ${n}명이 똑같이 나눠 가지려고 해요. 한 명은 몇 m를 가질까?`;
    q.fields = [['한 명', per]]; q.hint = `${tot} ÷ ${n}. 나누어떨어지지 않으면 0을 내려 계속 나눠 봐.`; q.explain = `${tot} ÷ ${n} = ${per} (m)`;
  },
  c6q7(q) {
    if (Math.random() < 0.5) { q.ask = '원주율을 바르게 설명한 것은?'; Object.assign(q, makeOptions('원주를 지름으로 나눈 값으로, 원의 크기와 관계없이 일정하다', ['지름을 원주로 나눈 값이다', '큰 원일수록 원주율도 커진다', '원주를 반지름으로 나눈 값이다'])); }
    else { const d = pick([10, 20, 30, 40]); q.ask = `지름이 ${d} m인 원형 대피소의 원주는 약 ${(d * 3.14).toFixed(1)} m예요. (원주) ÷ (지름)은 약 얼마일까?`; Object.assign(q, makeOptions('3.14', ['2', '6.28', String(d / 2)])); }
  },
  c6q8(q) {
    const byR = Math.random() < 0.4; const d = pick([12, 16, 20, 24, 30, 36]);
    const ans = Math.round(d * 314) / 100;
    q.ask = byR ? `반지름이 ${d / 2} m인 원형 대피소 둘레에 안전 띠를 한 바퀴 두르려면 띠는 몇 m 필요할까? (원주율 3.14)` : `지름이 ${d} m인 원형 대피소 둘레에 안전 띠를 한 바퀴 두르려면 띠는 몇 m 필요할까? (원주율 3.14)`;
    q.fields = [['안전 띠', ans]]; q.hint = byR ? '원주 = 지름 × 원주율. 지름은 반지름의 2배야.' : '원주 = 지름 × 원주율';
    q.explain = `${d} × 3.14 = ${ans} (m)`;
  },
  c6q9(q) {
    q.ask = pick(['대피소의 인구 밀도가 높아지는 경우는?', '어떤 지역의 인구 밀도가 높아지는 경우는?']);
    Object.assign(q, makeOptions(pick(['같은 넓이에 사는 사람 수가 늘어날 때', '사람 수는 그대로인데 지낼 공간이 좁아질 때']), ['사람들이 다른 지역으로 떠날 때', '같은 사람 수가 더 넓은 곳으로 옮길 때', '날씨가 맑아질 때']));
  },
  c6q10(q) {
    const old = Math.random() < 0.6;
    q.figure = () => pyramidSvg(old);
    if (old) { q.ask = '구호 단체 지도에 붙은 어느 나라의 인구 피라미드예요. 이 나라의 특징으로 알맞은 것은?'; Object.assign(q, makeOptions(pick(['노년층 비율이 높아 고령화가 나타난다', '아이는 적고 노인이 많은 편이다']), ['어린이 비율이 가장 높다', '인구가 빠르게 늘고 있다', '노인 인구가 거의 없다'])); q.hint = '위쪽(나이 많은 층) 막대가 아래쪽(어린 층)보다 어때?'; q.explain = '아래가 좁고 위가 넓은 항아리·역삼각형 모양이면 출생은 적고 노년층이 많아요(고령화).'; }
    else { q.ask = '구호 단체 지도에 붙은 어느 나라의 인구 피라미드예요. 이 나라의 특징으로 알맞은 것은?'; Object.assign(q, makeOptions('어린 인구 비율이 높아 인구가 늘어나는 편이다', ['노년층 비율이 가장 높다', '고령화가 심하다', '아이가 거의 태어나지 않는다'])); q.hint = '아래쪽(어린 층) 막대가 가장 길지?'; q.explain = '아래가 넓은 삼각형 모양은 어린 인구가 많고 출생률이 높은 나라예요.'; }
  },
  c6q11(q) {
    const r = Math.random();
    if (r < 0.6) { const v = pick([40, 50, 60, 70, 80]), t = pick([2, 3]); q.ask = `구급차가 ${v * t} km를 ${t}시간 동안 달렸어요. 구급차의 속력은?`; q.fields = [['속력', v]]; q.unitLabel = 'km/h'; q.hint = '속력 = 이동 거리 ÷ 걸린 시간'; q.explain = `${v * t} ÷ ${t} = ${v} (km/h)`; }
    else { const v = pick([5, 6, 8, 12, 15]), t = pick([20, 30, 40, 50]); q.ask = `구조 보트가 ${v * t} m를 ${t}초 동안 갔어요. 보트의 속력은?`; q.fields = [['속력', v]]; q.unitLabel = 'm/s'; q.hint = '속력 = 이동 거리 ÷ 걸린 시간'; q.explain = `${v * t} ÷ ${t} = ${v} (m/s)`; }
  },
  c6q12(q) {
    q.items = shuffle([...sample(['과속 방지 턱', '속도 제한 표지판', '과속 단속 카메라', '어린이 보호 구역 표시'], 3).map(t => [t, 0]), ...sample(['안전띠', '에어백', '자전거 헬멧', '어린이 카시트'], 3).map(t => [t, 1])]);
  },  c7q1(q) {
    const W = [['도담도담', '어린아이가 탈 없이 잘 자라는 모양'], ['윤슬', '햇빛이나 달빛에 비치어 반짝이는 잔물결'], ['마루', '하늘이나 산 따위의 꼭대기'], ['미리내', '은하수'], ['너울', '바다의 크고 사나운 물결'], ['아람', '탐스러운 가을 햇살을 받아 저절로 충분히 익은 열매']];
    const pick3 = [W[0], ...sample(W.slice(1), 2)]; q.cats = shuffle(pick3.map(w => w[1]));
    q.items = shuffle(pick3.map(w => [w[0], q.cats.indexOf(w[1])]));
    q.explain = pick3.map(w => `'${w[0]}'은(는) ${w[1]}`).join(', ') + '을(를) 뜻하는 고유어예요. 돌봄 로봇의 이름 \'도담\'도 \'도담도담\'에서 왔어요.';
  },
  c7q2(q) {
    const T = pick([['오늘의 미션은 안전 체크입니다', '미션', '임무', ['체크', '안전', '오늘']], ['리셋 스케줄을 확인하세요', '스케줄', '일정', ['리셋', '확인', '하세요']], ['고객 케어 센터로 문의하세요', '케어', '돌봄', ['고객', '센터', '문의']], ['새 매뉴얼을 꼭 읽으세요', '매뉴얼', '설명서', ['새', '꼭', '읽으세요']]]);
    q.ask = `넥서스 안내문: "${T[0]}" — 밑줄 친 외래어 '${T[1]}'을(를) 알맞은 우리말로 바꾼 것은?`;
    const others = ['임무', '일정', '돌봄', '설명서', '보고서', '연습'].filter(w => w !== T[2]);
    Object.assign(q, makeOptions(T[2], sample(others, 3)));
    q.explain = `'${T[1]}'은(는) '${T[2]}'(으)로 바꾸어 쓸 수 있어요. 우리말로 바꾸면 누구나 더 쉽게 알아들을 수 있어요.`;
  },
  c7q3(q) {
    const P = pick([
      { ask: '엘라의 시예요. 비유하는 표현(무엇을 다른 것에 빗대어 나타낸 말)이 쓰인 줄을 모두 눌러 고르세요.', segs: [['우리 아기 볼은 잘 익은 복숭아', true], ['작은 손이 내 손가락을 꼭 잡는다', false], ['너의 웃음은 아침 햇살 같아서', true], ['오늘도 창가에 앉아 너를 본다', false]], hint: '\'~같이\', \'~처럼\', \'~은(는) ~이다\'처럼 다른 것에 빗댄 줄을 찾아봐.', explain: '볼을 복숭아에, 웃음을 햇살에 빗대어 표현했어요. 비유하는 표현을 쓰면 대상의 모습이나 느낌을 더 생생하게 전할 수 있어요.' },
      { ask: '엘라의 시예요. 같은 말을 되풀이해 운율(말의 가락)을 느끼게 하는 줄을 모두 눌러 고르세요.', segs: [['자장자장 우리 아기', true], ['토닥토닥 잠이 든다', true], ['창밖에는 별이 떴다', false], ['내일은 바다에 가자', false]], hint: '흉내 내는 말이나 같은 말을 되풀이한 줄을 찾아봐.', explain: '\'자장자장\', \'토닥토닥\'처럼 같은 말을 되풀이하면 읽을 때 리듬, 곧 운율이 느껴져요.' },
      { ask: '엘라의 시예요. 비유하는 표현이 쓰인 줄을 모두 눌러 고르세요.', segs: [['도담이는 커다란 우산', true], ['비가 와도 아기를 지킨다', false], ['아기는 작은 새싹처럼 자라고', true], ['나는 그 옆에서 노래한다', false]], hint: '사람이나 사물을 다른 것에 빗댄 줄을 찾아봐.', explain: '도담을 우산에, 아기를 새싹에 빗대었어요. 지켜 주는 모습과 자라는 모습이 더 잘 떠올라요.' },
    ]);
    q.ask = P.ask; q.segs = shuffle(P.segs); q.hint = P.hint; q.explain = P.explain;
  },
  c7q4(q) {
    const T = pick([
      ['원래 이야기: 엄마가 아기를 맡기고 이웃을 구하러 들어간다. — 바꿔 쓴 이야기: 같은 일을 도담의 눈으로 다시 쓴다.', '시점', ['배경', '인물의 이름', '사건의 결말']],
      ['원래 이야기: 폭염이 이어지던 여름밤에 일이 일어났다. — 바꿔 쓴 이야기: 같은 일이 눈 내리는 겨울밤에 일어난다.', '배경', ['시점', '인물', '제목만']],
      ['원래 이야기: 불이 나서 모두 대피했다. — 바꿔 쓴 이야기: 미리 경고를 고쳐서 불이 나지 않았다.', '사건', ['배경', '시점', '인물의 생김새']],
      ['원래 이야기: 돌봄 로봇이 아기를 지켰다. — 바꿔 쓴 이야기: 옆집 소방관이 아기를 지켰다.', '인물', ['시점', '배경', '시간의 흐름']],
    ]);
    q.ask = `올리비아의 바꿔 쓰기 공책: ${T[0]} 무엇을 바꾸어 쓴 것일까?`;
    Object.assign(q, makeOptions(T[1], T[2]));
    q.explain = `이야기를 바꿔 쓸 때는 인물, 사건, 배경, 시점 가운데 하나를 바꿀 수 있어요. 이 공책에서는 '${T[1]}'을(를) 바꾸었어요.`;
  },
  c7q5(q) {
    q.svg = svgCone;
    q.parts = shuffle([{ id: 'apex', name: '원뿔의 꼭짓점' }, { id: 'slant', name: '모선' }, { id: 'height', name: '높이' }, { id: 'base', name: '밑면' }]).slice(0, 2);
  },
  c7q6(q) {
    const r = ri(2, 6), h = ri(5, 12), c = +(2 * r * 3.14).toFixed(2);
    const mode = pick(['what', 'len']);
    if (mode === 'what') {
      q.ask = `반지름 ${r} m, 높이 ${h} m인 원기둥 모양 탱크의 덮개 전개도를 그려요. 옆면(직사각형)의 가로는 무엇과 같을까?`;
      Object.assign(q, makeOptions('밑면의 둘레', ['원기둥의 높이', '밑면의 지름', '밑면의 반지름']));
      q.explain = `원기둥의 옆면을 말면 밑면을 한 바퀴 감싸므로, 옆면의 가로는 밑면의 둘레(${r} × 2 × 3.14 = ${c} m)와 같고, 세로는 높이(${h} m)와 같아요.`;
    } else {
      q.ask = `반지름 ${r} m, 높이 ${h} m인 원기둥 모양 탱크의 전개도에서 옆면의 가로는 몇 m일까? (원주율 3.14)`;
      Object.assign(q, makeOptions(`${c} m`, [`${+(r * 3.14).toFixed(2)} m`, `${h} m`, `${2 * r} m`]));
      q.explain = `옆면의 가로 = 밑면의 둘레 = 지름 × 원주율 = ${2 * r} × 3.14 = ${c} m예요.`;
    }
  },
  c7q7(q) {
    if (Math.random() < 0.5) { q.ask = '우리나라 무역의 특징으로 알맞은 것은?'; Object.assign(q, makeOptions(pick(['석유 같은 천연자원을 많이 수입한다', '반도체·자동차 같은 기술 제품을 많이 수출한다']), ['천연자원이 풍부해 석유를 많이 수출한다', '다른 나라와 거의 무역을 하지 않는다', '농산물만 수출하고 공업 제품은 수입만 한다'])); q.explain = '우리나라는 천연자원이 부족해 석유·철광석 등을 수입하고, 기술력으로 만든 반도체·자동차·선박 등을 많이 수출해요.'; }
    else { q.ask = '나라와 나라 사이에 무역을 하는 까닭으로 가장 알맞은 것은?'; Object.assign(q, makeOptions('나라마다 자연환경과 기술이 달라 잘 만드는 물건이 다르기 때문', ['모든 나라가 같은 물건만 만들기 때문', '무역을 하면 세금을 낼 필요가 없기 때문', '다른 나라 물건이 언제나 더 싸기 때문'])); q.explain = '나라마다 자연환경, 자원, 기술이 달라 더 잘 만들 수 있는 물건이 달라요. 그래서 서로 필요한 것을 사고팔아요.'; }
  },
  c7q8(q) {
    const r = Math.random();
    if (r < 0.4) { q.ask = '넥서스는 배터리를 수입할 때 내는 이 돈을 아끼려고 값싼 부품을 골랐어요. 다른 나라 물건을 들여올 때 매기는 세금을 무엇이라고 할까?'; Object.assign(q, makeOptions('관세', ['소득세', '재산세', '부가 가치세'])); q.hint = '나라의 경계(세관)를 지날 때 내는 세금이야.'; q.explain = '관세는 다른 나라에서 들여오는 물건에 매기는 세금이에요. 나라는 관세로 자기 나라 산업을 보호하기도 해요.'; }
    else if (r < 0.7) { q.ask = '나라들이 무역에서 서로 경쟁하는 모습으로 알맞은 것은?'; Object.assign(q, makeOptions('자기 나라 산업을 보호하려고 수입 물건에 관세를 높게 매긴다', ['모든 나라가 같은 값에 물건을 팔기로 한다', '다른 나라 물건은 무조건 사지 않는다', '무역 기록을 남기지 않는다'])); q.hint = '자기 나라 물건이 더 잘 팔리도록 하는 방법을 생각해 봐.'; q.explain = '나라들은 무역에서 이익을 얻으려고 경쟁해요. 자기 나라 산업을 보호하려고 관세를 높이거나 수입을 제한하기도 하고, 그래서 갈등이 생기기도 해요.'; }
    else { const k = ri(2, 4) * 10, v = ri(3, 9) * 100; q.ask = `배터리 한 상자의 값이 ${v}만 원이고 관세가 ${k} %라면, 관세는 얼마일까?`; Object.assign(q, makeOptions(`${v * k / 100}만 원`, [`${k}만 원`, `${v + k}만 원`, `${v * k / 10}만 원`])); q.hint = `${k} %는 ${k}/100이야.`; q.explain = `${v}만 원 × ${k}/100 = ${v * k / 100}만 원이에요. 관세가 붙으면 수입 물건의 값이 비싸져요.`; }
  },
  c7q9(q) {
    if (Math.random() < 0.55) { q.ask = '화재 조사관: "탄 물질을 넣은 병에 석회수를 부었더니 뿌옇게 흐려졌어요." 이것으로 알 수 있는 것은?'; Object.assign(q, makeOptions('연소 후 이산화 탄소가 생겼다', ['연소 후 물이 생겼다', '연소 후 산소가 늘었다', '연소 후 질소가 생겼다'])); q.hint = '석회수를 뿌옇게 만드는 기체를 떠올려 봐.'; q.explain = '이산화 탄소는 석회수를 뿌옇게 흐리게 해요. 그래서 물질이 연소하면 이산화 탄소가 생긴다는 것을 알 수 있어요.'; }
    else { q.ask = '화재 조사관: "탄 자리 위에 대어 둔 푸른색 염화 코발트 종이가 붉게 변했어요." 이것으로 알 수 있는 것은?'; Object.assign(q, makeOptions('연소 후 물이 생겼다', ['연소 후 이산화 탄소가 생겼다', '연소 후 산소가 생겼다', '불꽃이 파란색이었다'])); q.hint = '염화 코발트 종이는 무엇에 닿으면 붉게 변할까?'; q.explain = '푸른색 염화 코발트 종이는 물에 닿으면 붉게 변해요. 그래서 물질이 연소하면 물이 생긴다는 것을 알 수 있어요.'; }
  },
  c7q10(q) {
    const M = [['가스 밸브를 잠근다', 0], ['불이 옮겨붙지 않게 주변의 나무를 치운다', 0], ['촛불의 심지를 자른다', 0], ['모래를 덮는다', 1], ['소화 덮개를 씌운다', 1], ['알코올램프 뚜껑을 덮는다', 1], ['물을 뿌린다', 2], ['소화기로 차가운 분말을 뿌려 식힌다', 2]];
    q.items = shuffle([sample(M.filter(m => m[1] === 0), 1)[0], sample(M.filter(m => m[1] === 1), 1)[0], sample(M.filter(m => m[1] === 2), 1)[0], sample(M, 1)[0]].filter((v, i, a) => a.indexOf(v) === i));
  },  c8q1(q) {
    const T = pick([
      ['옛 주거구역 전력', '가: "낡은 동네는 전력을 줄이고 주민이 타워로 옮기는 것이 도시 전체에 이익이다." 나: "오래 살아온 주민의 삶터를 지키려면 전력을 공정하게 나눠야 한다."', '가는 도시 전체의 효율을, 나는 주민의 삶터와 공정함을 중요하게 본다', ['두 글 모두 주민 이주에 찬성한다', '가는 주민 편, 나는 회사 편이다', '두 글은 서로 다른 문제를 다룬다']],
      ['휴머노이드의 권리', '가: "감정처럼 보이는 것은 프로그램일 뿐이니 로봇은 도구로 대해야 한다." 나: "스스로 선택하고 약속을 지키는 존재라면 최소한의 권리를 생각해야 한다."', '가는 로봇을 도구로, 나는 권리를 생각해야 할 존재로 본다', ['두 글 모두 로봇에게 권리를 주자고 한다', '두 글 모두 로봇을 없애자고 한다', '가와 나는 같은 관점이다']],
      ['배터리 재활용', '가: "새 배터리를 쓰는 것이 안전하고 값도 싸다." 나: "배터리를 고쳐 다시 쓰면 자원을 아끼고 쓰레기를 줄일 수 있다."', '가는 안전과 비용을, 나는 자원 절약과 환경을 중요하게 본다', ['두 글 모두 재활용에 반대한다', '가는 환경을, 나는 비용을 중요하게 본다', '두 글은 관점이 같다']],
    ]);
    q.ask = `공청회 자료집 「${T[0]}」 — ${T[1]} 두 글의 관점을 바르게 비교한 것은?`;
    Object.assign(q, makeOptions(T[2], T[3]));
    q.explain = '같은 문제라도 글쓴이마다 중요하게 여기는 가치가 달라 관점이 달라요. 여러 관점의 글을 함께 읽으면 문제를 더 넓게 볼 수 있어요.';
  },
  c8q2(q) {
    const T = pick([
      ['옛 주거구역의 전기 문제', '옥상에 태양광 패널을 달아 주민이 함께 전기를 만들고, 남는 전기는 이웃과 나눈다', ['전기가 부족하니 옛 주거구역을 모두 비운다', '타워 지역의 전기를 모두 끊어 옛 동네에 준다', '전기를 쓰지 않는 날을 정해 모두 참는다']],
      ['로봇과 사람의 일자리', '로봇이 위험한 일을 맡고, 사람은 수리·돌봄·교육처럼 사람의 손이 필요한 일을 함께 배워 나눈다', ['로봇을 모두 없애고 옛날처럼 일한다', '사람은 일하지 않고 로봇만 일한다', '일자리 문제는 회사가 알아서 하게 둔다']],
    ]);
    q.ask = `아이디어 게시판의 주제: ${T[0]}. 여러 사람의 관점을 함께 반영한 창의적인 해결 방안은?`;
    Object.assign(q, makeOptions(T[1], T[2]));
    q.explain = '좋은 해결 방안은 한쪽만 생각하지 않고 여러 사람의 입장을 함께 살리면서, 실천할 수 있는 새로운 방법을 담아요.';
  },
  c8q3(q) {
    const SP = ['말하는 즉시 전달된다', '목소리의 크기와 억양으로 마음을 전할 수 있다', '말하고 나면 곧 사라진다', '듣는 사람의 반응을 보며 바로 고쳐 말할 수 있다'];
    const WR = ['기록으로 남아 다시 읽을 수 있다', '시간과 장소를 넘어 전할 수 있다', '숫자나 표를 정확하게 보여 주기 좋다', '쓰고 나서 다듬어 고칠 수 있다'];
    q.items = shuffle([...sample(SP, 2).map(t => [t, 0]), ...sample(WR, 2).map(t => [t, 1])]);
  },
  c8q4(q) {
    const T = pick([
      ['6학년 친구들이 읽는 학교 신문에 공청회 소식을 실어요.', '어린이도 낼 수 있는 목소리, 오늘 「뉴하람 미래 회의」', ['넥서스 에너지 배분 체계 개편안에 관한 시의회 공청회 개최', '공청회', '아무도 모르는 비밀 회의가 열린다!']],
      ['동네 어르신들이 읽는 소식지에 대피소 이야기를 실어요.', '폭풍 밤, 우리 동네를 지킨 이웃들 — 대피소 이야기', ['대피소 운영 현황 보고 제2026-11호', 'ㅋㅋ 대박 폭풍 썰', '대피소']],
    ]);
    q.ask = `${T[0]} 독자를 고려한 기사 제목으로 가장 알맞은 것은?`;
    Object.assign(q, makeOptions(T[1], T[2]));
    q.explain = '기사문의 제목은 읽는 사람이 누구인지 생각해, 내용을 잘 드러내면서 쉽고 관심을 끌 수 있게 정해요. 사실이 아닌 과장은 피해야 해요.';
  },
  c8q5(q) {
    const per = pick([0.3, 0.4, 0.5, 0.6, 0.8, 1.2]), n = ri(3, 9), tot = +(per * n).toFixed(1);
    q.ask = `매점 주인: "주스 ${tot} L를 ${per} L 병에 똑같이 나누어 담으면 몇 병이 될까요?"`;
    q.fields = [['병 수', n]]; q.unitLabel = '병';
    q.hint = `${tot} ÷ ${per}에서 두 수에 똑같이 10을 곱하면 ${Math.round(tot * 10)} ÷ ${Math.round(per * 10)}이야.`;
    q.explain = `${tot} ÷ ${per} = ${Math.round(tot * 10)} ÷ ${Math.round(per * 10)} = ${n}이므로 ${n}병이에요.`;
  },
  c8q6(q) {
    const per = pick([2, 3, 4]), n = ri(3, 8), rest = pick([0.5, 1.5, 0.3, 1.2, 0.8].filter(r => r < per)), tot = +(per * n + rest).toFixed(1);
    q.ask = `도시 농부: "퇴비 ${tot} kg을 한 봉지에 ${per} kg씩 담아요. 몇 봉지가 되고, 몇 kg이 남을까요?"`;
    q.fields = [['봉지 수', n], ['남는 양(kg)', rest]]; q.unitLabel = '';
    q.hint = `몫은 자연수까지만 구해. ${per} × □가 ${tot}을 넘지 않는 가장 큰 □는?`;
    q.explain = `${tot} ÷ ${per} → ${per} × ${n} = ${per * n}이고 ${tot} − ${per * n} = ${rest}이므로 ${n}봉지, ${rest} kg이 남아요.`;
  },
  c8q7(q) {
    if (Math.random() < 0.5) { q.ask = '환경 단체 부스: 지속가능한 미래의 뜻으로 알맞은 것은?'; Object.assign(q, makeOptions('미래 세대가 쓸 자원과 환경을 해치지 않으면서 지금 세대도 필요를 채우는 미래', ['지금 필요한 자원을 최대한 많이 써서 빠르게 발전하는 미래', '과학 기술이 모든 문제를 저절로 해결해 주는 미래', '다른 나라와 교류하지 않고 스스로 사는 미래'])); q.explain = '지속가능한 미래는 지금 세대의 필요를 채우면서도 미래 세대가 쓸 자원과 환경을 지키는 미래예요.'; }
    else { q.ask = '환경 단체 부스: 지속가능한 미래를 위해 개인이 할 수 있는 일로 알맞은 것은?'; Object.assign(q, makeOptions(pick(['물건을 고쳐 쓰고 다시 쓴다', '가까운 곳은 걷거나 대중교통을 이용한다', '쓰지 않는 전기 제품의 플러그를 뽑는다']), ['일회용품을 마음껏 쓴다', '고장 난 물건은 바로 새로 산다', '환경 문제는 정부만 해결하면 된다'])); q.explain = '물건을 고쳐 쓰고, 에너지를 아끼고, 대중교통을 이용하는 것처럼 개인의 작은 실천도 지속가능한 미래를 만드는 데 힘이 돼요.'; }
  },
  c8q8(q) {
    const IO = ['국제 연합(UN)', '유니세프(UNICEF)', '세계 보건 기구(WHO)', '유네스코(UNESCO)'];
    const NG = ['그린피스', '국경 없는 의사회', '세이브 더 칠드런', '국제 앰네스티'];
    q.items = shuffle([...sample(IO, 2).map(t => [t, 0]), ...sample(NG, 2).map(t => [t, 1])]);
  },
  c8q9(q) {
    const P = [['기후 변화와 폭염', '탄소를 적게 내는 태양광·풍력 발전'], ['쓰레기와 자원 부족', '폐배터리를 분해해 다시 쓰는 재활용 기술'], ['고령화로 돌봄이 필요한 사람 증가', '어르신을 돕는 돌봄 로봇과 원격 진료'], ['감염병 확산', '빠르게 진단하는 검사 키트와 백신 개발'], ['물 부족', '바닷물을 마실 물로 바꾸는 담수화 기술']];
    const pk = sample(P, 3); q.cats = shuffle(pk.map(p => p[1])); q.items = shuffle(pk.map(p => [p[0], q.cats.indexOf(p[1])]));
    q.explain = pk.map(p => `${p[0]} → ${p[1]}`).join(', ') + '. 과학 기술은 미래 사회의 문제를 푸는 데 큰 역할을 해요.';
  },
  c8q10(q) {
    const T = pick([
      ['기상 캐스터', '대기의 움직임과 기온·습도 자료를 분석하는 지식', ['노래를 잘 부르는 능력', '옷을 고르는 감각', '빠르게 달리는 체력']],
      ['요리사', '열을 가하면 재료의 성질이 바뀌는 원리', ['별자리 이름을 외우는 능력', '악기를 연주하는 능력', '외국어 단어를 외우는 능력']],
      ['로봇 수리공', '전기 회로와 전기의 흐름에 대한 지식', ['그림을 잘 그리는 능력', '역사 연도를 외우는 능력', '운동 경기 규칙']],
      ['소방관', '연소의 조건과 불을 끄는 원리', ['음식 맛을 구별하는 능력', '옷 디자인 감각', '노래 가사를 외우는 능력']],
    ]);
    q.ask = `견학 온 친구의 장래 희망은 '${T[0]}'예요. 이 직업에 들어 있는 과학적 요소로 가장 알맞은 것은?`;
    Object.assign(q, makeOptions(T[1], T[2]));
    q.explain = `${T[0]}는(은) ${T[1]}이(가) 필요해요. 많은 직업에 과학 지식과 기술이 쓰여요.`;
  },


};
export function prepareQuestion(base, id, ctx, isAlt = false) {
  const q = JSON.parse(JSON.stringify(base, (k, v) => typeof v === 'function' ? undefined : v));
  if (base.figure) q.figure = base.figure;
  if (isAlt) { base.gen?.(q, ctx); if (ctx && typeof ctx === 'object') ctx = ctx.npc ? { npc: ctx.npc } : null; }
  else GEN[id]?.(q, ctx);
  // 다른 캐릭터 동선에 맞춘 상황 설명 (같은 문항, 다른 장면) — { ask, passage, hint, npc }
  if (ctx && typeof ctx === 'object') {
    for (const k of ['ask', 'passage', 'hint', 'npc']) if (ctx[k]) q[k] = ctx[k];
    for (const [a, b] of ctx.swap || []) { if (q.ask) q.ask = q.ask.replace(a, b); if (q.hint) q.hint = q.hint.replace(a, b); }
    // 두 문제짜리(mc2)처럼 공통 질문이 없는 문항은 상황 설명만 위에 보여 줌 (undefined가 붙지 않게)
    if (ctx.pre) q.ask = q.ask ? ctx.pre + ' ' + q.ask : ctx.pre;
  }
  if (q.type === 'mc' && (isAlt || !GEN[id])) mixOptions(q);
  if (q.type === 'mc2') q.parts.forEach(mixOptions);
  if ((q.type === 'classify' || q.type === 'ox') && q.items) q.items = shuffle(q.items);
  if (q.type === 'order') { do q.start = shuffle(q.items.map((_, i) => i)); while (q.start.every((v, i) => v === i) || q.start.filter((v, i) => v === i).length > 1); }
  if (q.type === 'net' && !GEN[id]) { const idx = shuffle(q.nets.map((_, i) => i)); q.nets = idx.map(i => q.nets[i]); q.answer = idx.indexOf(q.answer); }
  return q;
}

// 선생님 화면 오답 노트용: 숫자가 고정된 문항이면 게임 속 해설을 돌려줌 (숫자가 바뀌는 문항은 빈칸)
export function staticExplain(charId, id, ALT, rec = null) {
  const alt = ALT?.[charId]?.[id];
  const src = alt || QUESTIONS[id];
  if (!src || src.gen || src.pool || (!alt && GEN[id])) return '';
  // 기록된 문제와 지금 문항이 같은 문제인지 확인 (단원·질문이 다르면 해설을 붙이지 않음 — 엉뚱한 해설보다 빈칸이 나음)
  if (rec) {
    const norm = t => String(t || '').replace(/<[^>]*>/g, '').replace(/[\s"'“”‘’.,!?…·:()\[\]]/g, '');
    if (norm(rec.unit) && norm(src.unit) && norm(rec.unit) !== norm(src.unit)) return '';
    const a = norm(src.ask), r = norm(rec.ask);
    if (a && r && !(r.includes(a.slice(0, 12)) || a.includes(r.slice(0, 12)))) return '';
  }
  return src.explain || '';
}
