// 시작 전 세계관 소개 — 다섯 장면, 누르면 넘어가고 언제든 건너뛸 수 있음
import { h, sfx } from './ui.js';

// 장면마다 그리는 도시 그림 (SVG)
function towers(lit = 1) {
  let s = '';
  const xs = [620, 690, 760, 830, 900, 980];
  xs.forEach((x, i) => {
    const hgt = [300, 380, 260, 420, 330, 280][i], w = [56, 64, 50, 70, 58, 52][i];
    s += `<rect x="${x}" y="${470 - hgt}" width="${w}" height="${hgt}" fill="#1b2c44"/>`;
    for (let yy = 470 - hgt + 14; yy < 460; yy += 18) for (let xx = x + 8; xx < x + w - 8; xx += 12)
      if ((xx * 7 + yy * 3 + i) % 5 < 3 * lit) s += `<rect x="${xx}" y="${yy}" width="5" height="8" fill="#7fd6ff" opacity="${0.5 + ((xx + yy) % 3) * 0.15}"/>`;
    s += `<rect x="${x + w / 2 - 1}" y="${470 - hgt - 24}" width="2" height="24" fill="#7fd6ff"/>`;
  });
  return s;
}
function oldTown(lit = 1, dark = false) {
  let s = '';
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 64, hgt = 70 + (i * 37) % 60, w = 56;
    s += `<rect x="${x}" y="${470 - hgt}" width="${w}" height="${hgt}" fill="${dark ? '#1a1418' : '#2a2026'}"/><polygon points="${x - 4},${470 - hgt} ${x + w / 2},${470 - hgt - 26} ${x + w + 4},${470 - hgt}" fill="${dark ? '#140f12' : '#22191e'}"/>`;
    for (let k = 0; k < 2; k++) if ((i + k) % 3 !== 0 || lit > 1) s += `<rect x="${x + 10 + k * 22}" y="${470 - hgt + 18}" width="12" height="14" fill="${dark ? '#2d2a2c' : '#ffb36b'}" opacity="${dark ? 1 : 0.85}"/>`;
  }
  return s;
}
const ground = `<rect x="0" y="470" width="1100" height="130" fill="#0b1119"/>`;
const SCENES = [
  { sky: ['#0d1b2e', '#27466b'], art: () => oldTown() + towers() + ground,
    lines: ['2070년대, 뉴하람 시.', '하늘을 찌르는 타워 지역과, 오래된 주거구역이 나란히 서 있는 도시.'] },
  { sky: ['#2a1a12', '#7a3b1e'], art: () => {
      let s = oldTown(1, true) + towers(1.6) + ground;
      s += `<circle cx="960" cy="110" r="44" fill="none" stroke="#7fd6ff" stroke-width="3"/><circle cx="960" cy="110" r="14" fill="#7fd6ff"/><text x="960" y="186" fill="#7fd6ff" font-size="20" text-anchor="middle" font-weight="700">HELIOS</text>`;
      for (let i = 0; i < 5; i++) s += `<path d="M960 154 Q ${820 - i * 60} ${250 + i * 10} ${700 + i * 50} 300" stroke="#7fd6ff" stroke-width="1.5" fill="none" opacity=".5"/>`;
      return s; },
    lines: ['도시의 전기는 관리 AI ‘헬리오스’가 나눈다.', '폭염이 길어질수록, 불이 먼저 꺼지는 곳은 언제나 옛 주거구역이다.'] },
  { sky: ['#101c2a', '#20364d'], art: () => {
      let s = ground;
      for (let i = 0; i < 7; i++) { const x = 150 + i * 120; s += `<g opacity="${i === 3 ? 1 : 0.55}"><circle cx="${x}" cy="300" r="22" fill="#cfe6f7"/><rect x="${x - 24}" y="326" width="48" height="90" rx="14" fill="#cfe6f7"/><rect x="${x - 18}" y="416" width="14" height="54" fill="#cfe6f7"/><rect x="${x + 4}" y="416" width="14" height="54" fill="#cfe6f7"/><rect x="${x - 14}" y="296" width="28" height="5" rx="2" fill="#6fd3ff"/></g>`; }
      s += `<text x="550" y="120" fill="#6fd3ff" font-size="30" font-weight="900" text-anchor="middle" letter-spacing="6">NEXUS</text>`;
      return s; },
    lines: ['사람이 하던 일을 휴머노이드가 대신하기 시작했다.', '만드는 회사는 ‘넥서스’. 모든 휴머노이드는 다섯 가지 기본 원칙을 지킨다.'],
    extra: '① 인간을 해치지 않는다 · ② 정당한 명령에 따른다 · ③ 로봇임을 숨기지 않는다 · ④ 자원을 낭비하지 않는다 · ⑤ 자신을 보호한다' },
  { sky: ['#1a0f0c', '#4a2216'], art: () => {
      let s = oldTown(1, true) + ground;
      s += `<ellipse cx="300" cy="420" rx="260" ry="120" fill="#ff8a3d" opacity=".18"/><ellipse cx="300" cy="440" rx="150" ry="60" fill="#ffb36b" opacity=".18"/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${220 + i * 30}" cy="${330 - i * 34}" r="${30 + i * 8}" fill="#3a2a28" opacity="${0.35 - i * 0.04}"/>`;
      return s; },
    lines: ['9년 전 여름, 옛 주거구역의 낡은 배터리 저장소에서 큰불이 났다.', '사람들은 돌봄 로봇의 ‘오작동’ 때문이었다고 들었다.'] },
  { sky: ['#06090e', '#0e1621'], art: () => `<circle cx="550" cy="270" r="90" fill="none" stroke="#6fd3ff" stroke-width="2" opacity=".35"/><circle cx="550" cy="270" r="54" fill="none" stroke="#6fd3ff" stroke-width="3"/><circle cx="550" cy="270" r="20" fill="#6fd3ff"/><circle cx="550" cy="270" r="140" fill="none" stroke="#6fd3ff" stroke-width="1" opacity=".15"/>`,
    lines: ['그날 이후, 사람들은 휴머노이드를 믿지 않으면서도 점점 더 기대어 살아간다.', '그리고 오늘 — 새 휴머노이드 한 대가 눈을 뜬다.'] },
];

export function playIntro() {
  return new Promise(res => {
    const el = h('div', 'intro'); document.body.appendChild(el);
    el.innerHTML = `<svg class="iart" viewBox="0 0 1100 600" preserveAspectRatio="xMidYMax slice"></svg>
      <div class="itext"><p class="l1"></p><p class="l2"></p><p class="ix"></p></div>
      <div class="idots"></div><button class="iskip">건너뛰기 ▸▸</button><div class="itap">화면을 누르면 다음으로</div>`;
    const svg = el.querySelector('.iart'), dots = el.querySelector('.idots');
    dots.innerHTML = SCENES.map(() => '<i></i>').join('');
    let i = -1, timer = 0, done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(timer); el.classList.add('out'); setTimeout(() => { el.remove(); res(); }, 700); };
    const show = k => {
      i = k; if (i >= SCENES.length) return finish();
      const S = SCENES[i]; sfx('whoosh');
      el.classList.remove('in'); void el.offsetWidth;
      svg.innerHTML = `<defs><linearGradient id="isky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.sky[0]}"/><stop offset="1" stop-color="${S.sky[1]}"/></linearGradient></defs><rect width="1100" height="600" fill="url(#isky)"/>${S.art()}`;
      el.querySelector('.l1').textContent = S.lines[0]; el.querySelector('.l2').textContent = S.lines[1]; el.querySelector('.ix').textContent = S.extra || '';
      dots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j === i));
      el.classList.add('in');
      clearTimeout(timer); timer = setTimeout(() => show(i + 1), S.extra ? 9000 : 7000);
    };
    el.querySelector('.iskip').onclick = e => { e.stopPropagation(); finish(); };
    el.addEventListener('pointerdown', e => { if (!e.target.closest('.iskip')) show(i + 1); });
    const key = e => { if (['Space', 'Enter', 'KeyE'].includes(e.code)) show(i + 1); if (e.code === 'Escape') finish(); };
    addEventListener('keydown', key);
    show(0);
    el.addEventListener('transitionend', () => {}, { once: true });
    const cleanup = () => removeEventListener('keydown', key); setTimeout(() => {}, 0);
    const _r = res; res = (...a) => { cleanup(); _r(...a); };
  });
}
