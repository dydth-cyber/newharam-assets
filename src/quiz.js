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
});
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
    if (q.figure) { const f = document.createElement('div'); f.className = 'figwrap'; f.innerHTML = q.figure(); body.appendChild(f); }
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
      const draw = () => { body.innerHTML = `<ol class="order">${state.order.map((it, i) => `<li data-i="${i}" class="${sel === i ? 'sel' : ''}"><span class="n">${i + 1}</span>${esc(q.items[it])}</li>`).join('')}</ol>`; body.querySelectorAll('li').forEach(li => li.onclick = () => { const i = +li.dataset.i; if (sel < 0) sel = i; else { [state.order[sel], state.order[i]] = [state.order[i], state.order[sel]]; sel = -1; sfx('tick'); } draw(); }); };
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
        if (!good) { attempts++; if (attempts >= 3 && k === parts.length - 1) return showExplain(false); sfx('bad'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake'); hint.className = 'qhint show'; hint.innerHTML = `<b>${esc(npc)}</b> ${esc(p.hint)}`; return; }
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
  if (!OTHERS.some(w => b.includes(w))) return { i: 1, msg: '장기려처럼 ‘누구를(누구의 마음을)’ 먼저 생각할지 써 보세요. (예: 짝의 기분을)' };
  return null;
}
