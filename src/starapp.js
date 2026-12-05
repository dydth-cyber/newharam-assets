// 「별지도 앱」 — 사진 속 밤하늘을 앱으로 맞춰 별자리 찾기 (외우기가 아니라 도구로 확인)
// 단서는 3단계: 윤곽선 → 가장 밝은 별 → 이름표
import { h, esc, sfx } from './ui.js';

export const CONS = {
  spring: { name: '사자자리', bright: '레굴루스', b: 5, s: [[18, 38], [22, 28], [31, 22], [41, 25], [40, 35], [33, 44], [60, 48], [82, 55], [64, 36]], l: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [4, 8], [8, 7], [7, 6], [6, 5]] },
  summer: { name: '백조자리', bright: '데네브', b: 0, s: [[50, 12], [50, 38], [50, 60], [50, 86], [24, 32], [76, 44]], l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
  autumn: { name: '페가수스자리', bright: '마르카브', b: 2, s: [[28, 30], [62, 28], [66, 62], [30, 64], [80, 74], [92, 70]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]] },
  winter: { name: '오리온자리', bright: '베텔게우스', b: 0, s: [[30, 18], [68, 22], [44, 48], [50, 50], [56, 52], [34, 82], [70, 78]], l: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
};
const SEASON_OF = m => (m >= 3 && m <= 5) ? 'spring' : (m >= 6 && m <= 8) ? 'summer' : (m >= 9 && m <= 11) ? 'autumn' : 'winter';
const SNAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const PHOTO_MONTH = { spring: 4, summer: 7, autumn: 10, winter: 1 };
export { SEASON_OF, SNAME };

function consSvg(c, { lines = true, w = 100 } = {}) {
  return `<svg viewBox="0 0 100 100" width="${w}">${lines ? c.l.map(([a, b]) => `<line x1="${c.s[a][0]}" y1="${c.s[a][1]}" x2="${c.s[b][0]}" y2="${c.s[b][1]}"/>`).join('') : ''}${c.s.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === c.b ? 3.4 : 2.4}"/>`).join('')}</svg>`;
}

// season: 사진을 찍은 계절. 결과: { hints, tries }
export function starApp(season, { who = '별을 보는 아이' } = {}) {
  return new Promise(resolve => {
    const T = CONS[season], month = PHOTO_MONTH[season];
    // 사진: 회전·크기·위치를 바꾸고 배경 별을 뿌림
    const rot = (Math.random() - 0.5) * 0.7, sc = 1.7, cx = 150 + (Math.random() - 0.5) * 40, cy = 110 + (Math.random() - 0.5) * 20;
    const tf = ([x, y]) => { const dx = (x - 50) * sc, dy = (y - 50) * sc; return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
    const P = T.s.map(tf);
    const bg = Array.from({ length: 70 }, () => [Math.random() * 300, Math.random() * 220, Math.random() * 1.1 + 0.4, Math.random() * 0.5 + 0.25]);
    let hints = 0, tries = 0, pickedMonth = 0;
    const photo = () => `<svg class="sasky" viewBox="0 0 300 220">${bg.map(([x, y, r, o]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" opacity="${o.toFixed(2)}"/>`).join('')}
      ${hints >= 1 ? T.l.map(([a, b]) => `<line class="hl" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join('') : ''}
      ${P.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === T.b ? 3.6 : 2.5}"/>`).join('')}
      ${hints >= 2 ? `<circle class="bs" cx="${P[T.b][0]}" cy="${P[T.b][1]}" r="9"/><text x="${P[T.b][0] + 12}" y="${P[T.b][1] + 4}" fill="#ffd54f" font-size="11">${T.bright}</text>` : ''}
      ${hints >= 3 ? `<text x="12" y="208" fill="#ffd54f" font-size="15" font-weight="800">${T.name}</text>` : ''}
      <text x="292" y="16" fill="#cfd8dc" font-size="10" text-anchor="end">${month}월 14일 밤 9시 · 남쪽 하늘</text></svg>`;
    const wrap = h('div', 'starapp'); document.body.appendChild(wrap);
    const render = (msg = '') => {
      const s = pickedMonth ? SEASON_OF(pickedMonth) : null;
      let tiles = '';
      if (s) {
        const others = Object.keys(CONS).filter(k => k !== s && k !== season);
        const other = others[(pickedMonth * 7) % others.length];
        const list = (pickedMonth % 2 ? [s, other] : [other, s]);
        tiles = `<div class="sacons">${list.map(k => `<button class="sacon" data-k="${k}">${consSvg(CONS[k])}<b>${CONS[k].name}</b><small>${k === s ? `${SNAME[s]} 저녁 남쪽 하늘 높이` : '지평선 가까이'}</small></button>`).join('')}</div>`;
      }
      wrap.innerHTML = `<div class="sabox">
        <div class="sapane"><h3>📷 ${esc(who)}의 사진</h3><small>사진을 찍은 날짜를 잘 보세요.</small>${photo()}</div>
        <div class="sapane saphone"><h3>별지도 앱</h3><small>① 사진을 찍은 달을 고르면, 그때 저녁 하늘의 별자리가 나와요.</small>
          <div class="samonths">${Array.from({ length: 12 }, (_, i) => `<button data-m="${i + 1}" class="${pickedMonth === i + 1 ? 'on' : ''}">${i + 1}월</button>`).join('')}</div>
          ${s ? `<small>② 사진 속 별들과 <b>모양이 같은</b> 별자리를 누르세요.</small>${tiles}` : ''}</div>
        <div class="sabar"><p id="saMsg">${msg || '사진 속 밝은 별들이 어떤 모양을 이루는지 먼저 살펴보세요.'}</p><button class="btn ghost" id="saHint" ${hints >= 3 ? 'disabled' : ''}>단서 보기 (${hints}/3)</button></div></div>`;
      wrap.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { pickedMonth = +b.dataset.m; sfx('tick'); render(); });
      wrap.querySelectorAll('.sacon').forEach(b => b.onclick = () => {
        tries++;
        if (b.dataset.k === season) { b.classList.add('found'); sfx('good'); wrap.querySelector('#saMsg').innerHTML = `<b>찾았다! ${T.name}</b> — ${month}월 저녁, 남쪽 하늘에서 보이는 별자리예요.`; setTimeout(() => { wrap.remove(); resolve({ hints, tries }); }, 1700); }
        else { b.classList.add('wrong'); sfx('bad'); wrap.querySelector('#saMsg').innerHTML = SEASON_OF(pickedMonth) !== season ? '사진 속 별 모양이 아니에요. <b>사진을 찍은 달</b>로 앱을 맞췄는지 확인해 보세요.' : '별의 개수와 모양을 다시 비교해 보세요.'; }
      });
      wrap.querySelector('#saHint').onclick = () => { hints = Math.min(3, hints + 1); sfx('tick'); render(['', '사진에 별을 잇는 선을 그려 줬어요.', `가장 밝은 별은 ${T.bright}이에요.`, `이름표: ${T.name}`][hints]); };
    };
    render();
    window.__STAR = { solve: () => { pickedMonth = month; render(); wrap.querySelector(`.sacon[data-k="${season}"]`).click(); } };
  });
}
