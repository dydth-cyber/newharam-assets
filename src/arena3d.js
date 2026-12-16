// 3D 맵 안에서 하는 액션 미니게임 공통 틀 — 본 화면(3D)은 그대로 그리고, 그 위에 투명한 HUD·패널만 덮음
import { THREE } from './engine.js';
import { stage, clamp, lerp, rrect } from './arcade.js';
import * as UI from './ui.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function arena(d, cls = '') {
  const E = d.E;
  UI.setExplore?.(false); UI.setObjective?.(''); d.hide?.();
  const S = stage('live3d ' + cls);
  const prev = { mode: E.mode, frozen: E.frozenPlayer };
  E.frozenPlayer = true; E.mode = 'free';
  const cam = E.camera, look = V3(0, 0, 0), _v = V3(0, 0, 0);
  let camInit = false;
  // 카메라: 부드럽게 따라가기
  S.cam = (pos, lk, k = 1) => { if (!camInit) { k = 1; camInit = true; } cam.position.lerp(pos, k); look.lerp(lk, k); cam.lookAt(look); };
  // 3D → 화면 좌표
  S.screen = p => { _v.copy(p).project(cam); return { x: (_v.x + 1) / 2 * S.W, y: (1 - _v.y) / 2 * S.H, z: _v.z }; };
  const rc = new THREE.Raycaster();
  S.ray = (x, y) => { rc.setFromCamera(new THREE.Vector2(x / S.W * 2 - 1, -(y / S.H) * 2 + 1), cam); return rc; };
  // 이동 입력: 키보드 + 화면 왼쪽 가상 조이스틱
  S.joy = null;
  // 기본 터치: 화면 왼쪽(오른쪽 버튼 자리 제외)을 누르면 그 자리에 조이스틱. 게임이 따로 정하면 그 처리로 바뀜
  S.onDown = p => { if (p.x < S.W * 0.62) S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
  S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
  S.onUp = () => { S.joy = null; };
  S.stick = () => {
    S._usesStick = true;
    let x = 0, y = 0;
    if (S.down('arrowleft', 'a')) x -= 1; if (S.down('arrowright', 'd')) x += 1; if (S.down('arrowup', 'w')) y += 1; if (S.down('arrowdown', 's')) y -= 1;
    if (S.joy) { const dx = S.joy.x - S.joy.x0, dy = S.joy.y - S.joy.y0, L = Math.hypot(dx, dy); if (L > 6) { const k = Math.min(1, L / 60); x = dx / L * k; y = -dy / L * k; } }
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } return { x, y };
  };
  // 모바일: 손을 대기 전에도 왼쪽 아래에 조이스틱 자리를 흐리게 보여 줌
  S.restJoy = () => ({ x: 96, y: S.H - 96 });
  S.drawStick = g => { if (!S.joy) { if (!S.mobile) return; const r = S.restJoy(), a = 0.55 + 0.25 * Math.sin(performance.now() / 420);
      g.fillStyle = 'rgba(8,14,22,.35)'; g.beginPath(); g.arc(r.x, r.y, 56, 0, 7); g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.45 * a})`; g.lineWidth = 3; g.beginPath(); g.arc(r.x, r.y, 56, 0, 7); g.stroke();
      g.fillStyle = `rgba(255,255,255,${0.5 * a})`; g.beginPath(); g.arc(r.x, r.y, 24, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `800 13px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('끌어서 이동', r.x, r.y - 72); g.textAlign = 'left'; return; } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(S.joy.x0, S.joy.y0, 56, 0, 7); g.stroke();
    const dx = S.joy.x - S.joy.x0, dy = S.joy.y - S.joy.y0, L = Math.hypot(dx, dy), k = L > 56 ? 56 / L : 1; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(S.joy.x0 + dx * k, S.joy.y0 + dy * k, 24, 0, 7); g.fill(); };
  // 화면 위 상단 띠 (제목 · 남은 시간 · 점수)
  S.hud = (g, title, right) => { const W = S.W; g.fillStyle = 'rgba(8,14,22,.62)'; rrect(g, 10, 10, Math.min(W - 130, 560), 44, 12); g.fill();
    g.fillStyle = '#ffd54f'; g.font = `900 17px "Noto Sans KR",sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 24, 32);
    g.fillStyle = '#fff'; g.font = `800 16px "Noto Sans KR",sans-serif`; g.textAlign = 'right'; g.fillText(right, Math.min(W - 130, 560) - 4, 32); g.textAlign = 'left'; };
  S.finish = () => { E.mode = 'shot'; E.frozenPlayer = prev.frozen; delete window.__ARC; S.close(); };
  S.E = E;
  return S;
}
// 시간 흐르는 HUD용 글자 (3D 위치 위에 떠오르는 점수)
export function pops() {
  const L = [];
  return { add(p, s, c = '#fff') { L.push({ p: p.clone(), s, c, t: 0 }); },
    draw(g, S, dt) { for (const o of L) { o.t += dt; o.p.y += dt * 0.8; const q = S.screen(o.p); if (q.z > 1) continue; g.globalAlpha = Math.max(0, 1 - o.t / 1.1); g.font = `900 22px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(o.s, q.x, q.y); g.fillStyle = o.c; g.fillText(o.s, q.x, q.y); }
      g.globalAlpha = 1; g.textAlign = 'left'; for (let i = L.length - 1; i >= 0; i--) if (L[i].t > 1.1) L.splice(i, 1); } };
}
export { clamp, lerp };
