// 액션 미니게임 공통 틀: 캔버스, 입력(키보드·터치), 시작 안내, 카운트다운, 결과 화면
import { h, sfx, esc } from './ui.js';
import { TOUCH } from './engine.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const ease = t => 1 - Math.pow(1 - t, 3);

export function stage(cls = '') {
  const wrap = h('div', 'mg mgg arc ' + cls); document.body.appendChild(wrap);
  wrap.innerHTML = `<canvas class="arcv"></canvas><div class="arcui"></div><div class="mgpanel" id="aPanel"></div>`;
  const cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), ui = wrap.querySelector('.arcui');
  const S = { wrap, cv, g, ui, W: 0, H: 0, dpr: 1, shake: 0, keys: new Set(), pressed: new Set(), touches: new Map(), dead: false };
  const resize = () => { S.dpr = Math.min(2, window.devicePixelRatio || 1); S.W = wrap.clientWidth; S.H = wrap.clientHeight; cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr); };
  resize(); const ro = new ResizeObserver(resize); ro.observe(wrap);
  const kd = e => { if (S.dead) return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (!S.keys.has(k)) S.pressed.add(k); S.keys.add(k); };
  const ku = e => S.keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // 조이스틱을 잡은 손가락이 아닌 다른 손가락의 움직임·떼기는 조이스틱에 영향 없게
  S._other = (e, fn) => { const j = S.joy; const other = j && j.id !== undefined && j.id !== e.pointerId; if (other) S.joy = null; fn(); if (other && S.joy === null) S.joy = j; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = pt(e); S.touches.set(e.pointerId, { x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), used: false }); const j0 = S.joy; S.onDown?.(p, e); if (S.joy && S.joy !== j0 && S.joy.id === undefined) S.joy.id = e.pointerId; });
  cv.addEventListener('pointermove', e => { const t = S.touches.get(e.pointerId); if (!t) return; const p = pt(e); t.x = p.x; t.y = p.y; S._other(e, () => S.onMove?.(t, e)); });
  const up = e => { const t = S.touches.get(e.pointerId); if (!t) return; S.touches.delete(e.pointerId); S._other(e, () => S.onUp?.(t, e)); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  S.hit = k => { const v = S.pressed.has(k); S.pressed.delete(k); return v; };
  S.any = (...ks) => ks.some(k => S.hit(k));
  S.down = (...ks) => ks.some(k => S.keys.has(k));
  S.close = () => { S.dead = true; ro.disconnect(); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); wrap.remove(); };
  S.panel = html => new Promise(res => { html = applyGate(html); const p = wrap.querySelector('#aPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
  S.loop = (update, draw) => new Promise(res => {
    let last = performance.now(), stop = false;
    S.end = v => { stop = true; res(v); };
    const f = now => { if (S.dead) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!stop) { try { update(dt); } catch (e) { console.error(e); } } g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      const sh = S.shake > 0 ? S.shake : 0; S.shake = Math.max(0, S.shake - dt * 30); g.save(); if (sh) g.translate(rnd(-sh, sh), rnd(-sh, sh)); try { draw(g, S.W, S.H); } catch (e) { console.error(e); } g.restore(); S.pressed.clear(); if (!stop) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  S.countdown = async drawBg => { for (const n of ['3', '2', '1', '시작!']) { sfx(n === '시작!' ? 'good' : 'tick'); const t0 = performance.now(); await new Promise(r => { const f = () => { if (S.dead) return r(); const k = (performance.now() - t0) / 650; g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); drawBg(g, S.W, S.H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, S.W, S.H); g.save(); g.translate(S.W / 2, S.H / 2); g.scale(1.6 - 0.6 * ease(Math.min(1, k * 2)), 1.6 - 0.6 * ease(Math.min(1, k * 2))); g.globalAlpha = 1 - Math.max(0, k - 0.7) / 0.3; g.fillStyle = '#fff'; g.font = `900 ${Math.min(120, S.W / 6)}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, 0); g.restore(); if (k < 1) requestAnimationFrame(f); else r(); }; f(); }); } };
  Object.defineProperty(S, 'mobile', { get: () => TOUCH.on, set() {} });
  return S;
}

// 시작 안내 + 결과 공통
export function introHtml({ tag, title, story, rules, kb, touch, mobile }) {
  return `<small>${esc(tag)}</small><h1>${esc(title)}</h1><p>${story}</p><ul class="rules">${rules.map(r => `<li>${r}</li>`).join('')}</ul>
    <p class="actl"><b>조작</b> ${mobile ? touch : kb}</p><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`;
}
// 별 2개 미만이면 '이야기로 돌아가기'를 빼고 '다시 하기'만 남김 (모든 미니게임 공통)
let pendingGate = null;
export function setGate(stars) { pendingGate = stars; }
export function applyGate(html) {
  if (pendingGate == null) return html;
  const st = pendingGate; pendingGate = null;
  if (st >= 2) return html;
  let h = html.replace(/<button class="btn" data-o="1">[\s\S]*?<\/button>/g, '').replace(/class="btn ghost" data-o="0">[^<]*</, 'class="btn" data-o="0">다시 도전하기<');
  if (!/data-o="0"/.test(h)) h += '<div class="mgbtns"><button class="btn" data-o="0">다시 도전하기</button></div>';
  return h.replace(/<div class="mgbtns">/, '<p class="gatemsg">★ 별 <b>2개 이상</b>이어야 이야기를 이어 갈 수 있어요. 한 번 더 도전해 봐요!</p><div class="mgbtns">');
}
export function resultHtml({ stars, lines, title = '결과' }) {
  return `<small>${esc(title)}</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>${lines.map(l => `<p>${l}</p>`).join('')}
    <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`;
}

// 떠오르는 글자·입자
export function fx() {
  const parts = [], texts = [];
  return {
    burst(x, y, color, n = 14, sp = 160) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = rnd(sp * 0.3, sp); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: rnd(0.4, 0.8), t: 0, r: rnd(2, 4.5), c: color }); } },
    text(x, y, s, color = '#fff', size = 22) { texts.push({ x, y, s, c: color, size, t: 0 }); },
    update(dt, grav = 420) { for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += grav * dt; } for (const t of texts) { t.t += dt; t.y -= 50 * dt; } for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1); for (let i = texts.length - 1; i >= 0; i--) if (texts[i].t > 0.9) texts.splice(i, 1); },
    draw(g) { for (const p of parts) { g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } g.globalAlpha = 1; g.textAlign = 'center'; for (const t of texts) { g.globalAlpha = 1 - t.t / 0.9; g.font = `900 ${t.size}px "Noto Sans KR",sans-serif`; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(t.s, t.x, t.y); g.fillStyle = t.c; g.fillText(t.s, t.x, t.y); } g.globalAlpha = 1; },
  };
}
export function rrect(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// 화면 위 HUD 막대
export function bar(g, x, y, w, hh, v, col, label) {
  rrect(g, x, y, w, hh, hh / 2); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill();
  if (v > 0) { rrect(g, x + 2, y + 2, Math.max(hh - 4, (w - 4) * clamp(v, 0, 1)), hh - 4, (hh - 4) / 2); g.fillStyle = col; g.fill(); }
  if (label) { g.font = `800 ${Math.round(hh * 0.62)}px "Noto Sans KR",sans-serif`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, x + 10, y + hh / 2 + 1); }
}
