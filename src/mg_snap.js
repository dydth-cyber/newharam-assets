// 올리비아 1장 액션 「등굣길 사진 수첩」 — 옛 주거구역 아침 거리(3D, 1인칭 카메라)
// 올리비아는 날마다 등굣길 사진 6장을 찍는다. 화면을 끌어 카메라를 돌리고, 찍을 것이 네모 틀 안에 들어오면 셔터!
// 움직이는 것(수거 트럭·광고 드론·길고양이)은 때를 맞춰야 한다. 멀리 있는 건 줌으로 당겨 찍는다.
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const DUR = 75, FRAME = 0.32;
const EYE = V3(1.5, 1.45, 4.8);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function solarLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.6, 10), mat(0x78909c, { metalness: 0.6 })); pole.position.y = 2.8; g.add(pole);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.9), mat(0x1d3f7a, { metalness: 0.7, roughness: 0.2, emissive: 0x0a1a3a })); panel.position.set(0, 5.75, 0); panel.rotation.x = 0.45; g.add(panel);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.84), new THREE.MeshBasicMaterial({ color: 0x9fc6ff, wireframe: true, transparent: true, opacity: 0.35 })); grid.position.set(0, 5.79, 0); grid.rotation.x = -Math.PI / 2 + 0.45; g.add(grid);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.25), mat(0xeceff1)); lamp.position.set(0.3, 5.2, 0); g.add(lamp);
  return g;
}
function brokenLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.0, 10), mat(0x546e7a, { metalness: 0.5 })); pole.position.y = 2.5; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), mat(0x546e7a)); arm.position.set(-0.55, 4.95, 0); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), mat(0x37474f)); head.position.set(-1.1, 4.85, 0); g.add(head);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: 0x555555 })); bulb.position.set(-1.1, 4.75, 0); g.add(bulb);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.24), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); tape.position.set(0, 1.6, 0); g.add(tape);
  g.userData.bulb = bulb; return g;
}
function bins() {
  const g = new THREE.Group();
  [[0x1e88e5, '종이'], [0xfdd835, '플라스틱'], [0x43a047, '캔·병']].forEach(([c], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.6), mat(c)); b.position.set(i * 0.72 - 0.72, 0.5, 0); g.add(b);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.64), mat(0x263238)); lid.position.set(i * 0.72 - 0.72, 1.04, 0); g.add(lid);
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); mark.position.set(i * 0.72 - 0.72, 0.62, 0.305); g.add(mark);
  });
  return g;
}
function truck() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 2.1), mat(0x2e7d32)); body.position.set(-0.6, 1.55, 0); g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 2.0), mat(0xeceff1)); cab.position.set(2.2, 1.35, 0); g.add(cab);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 1.7), new THREE.MeshBasicMaterial({ color: 0x263238 })); win.position.set(2.96, 1.7, 0); g.add(win);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff })); sign.position.set(-0.6, 1.7, 1.06); g.add(sign);
  const recyc = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.3, 3), new THREE.MeshBasicMaterial({ color: 0x2e7d32 })); recyc.position.set(-1.8, 1.7, 1.07); g.add(recyc);
  for (const [x, z] of [[-1.8, 1.05], [1.0, 1.05], [2.2, 1.05], [-1.8, -1.05], [1.0, -1.05], [2.2, -1.05]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), mat(0x212121)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function drone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.8), mat(0xeceff1, { metalness: 0.4 })); g.add(body);
  const rotors = [];
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.85), mat(0x90a4ae)); arm.position.set(x / 2, 0, z / 2); arm.rotation.y = Math.atan2(x, z); g.add(arm); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 12), new THREE.MeshBasicMaterial({ color: 0x263238, transparent: true, opacity: 0.5 })); r.position.set(x, 0.14, z); g.add(r); rotors.push(r); }
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.55), new THREE.MeshBasicMaterial({ color: 0x29b6f6, side: THREE.DoubleSide })); scr.position.set(0, -0.55, 0); g.add(scr);
  const c = document.createElement('canvas'); c.width = 256; c.height = 88; const x = c.getContext('2d'); x.fillStyle = '#0d47a1'; x.fillRect(0, 0, 256, 88); x.fillStyle = '#fff'; x.font = '900 40px sans-serif'; x.textAlign = 'center'; x.fillText('NEXUS', 128, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scr.material.map = t; scr.material.color.set(0xffffff);
  g.userData.rotors = rotors; return g;
}
function cat() {
  const g = new THREE.Group(); const fur = mat(0xff9800, { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 10), fur); body.rotation.z = Math.PI / 2; body.position.y = 0.3; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), fur); head.position.set(0.36, 0.42, 0); g.add(head);
  for (const z of [-0.07, 0.07]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), fur); ear.position.set(0.38, 0.57, z); g.add(ear); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 6), fur); tail.position.set(-0.4, 0.48, 0); tail.rotation.z = -0.8; g.add(tail);
  for (const [x, z] of [[0.2, 0.08], [0.2, -0.08], [-0.2, 0.08], [-0.2, -0.08]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), fur); l.position.set(x, 0.11, z); g.add(l); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function playSnap(d, { runner = 'olivia' } = {}) {
  return new Promise(async resolve => {
    const S = arena(d, 'snap'); const P = pops(); const E = d.E, cam = E.camera;
    const root = new THREE.Group(); E.map.group.add(root);
    const hidden = Object.entries(d.cast).filter(([, a]) => a.root.visible); hidden.forEach(([, a]) => a.root.visible = false);
    const fov0 = cam.fov;
    const T = [
      { id: 'solar', name: '태양광 가로등', hint: '길 건너, 위쪽', obj: solarLamp(), at: V3(-7, 0, -5.4), lc: V3(0, 5.7, 0), r: 0.9 },
      { id: 'bins', name: '분리배출함', hint: '이쪽 인도, 왼쪽', obj: bins(), at: V3(-6.5, 0, 5.8), lc: V3(0, 0.7, 0), r: 1.0, ry: Math.PI },
      { id: 'lamp', name: '꺼진 가로등', hint: '이쪽 인도, 오른쪽 멀리', obj: brokenLamp(), at: V3(13, 0, 5.6), lc: V3(-0.8, 4.5, 0), r: 0.9 },
      { id: 'truck', name: '재활용 수거 트럭', hint: '찻길 · 지나갈 때', obj: truck(), at: V3(-60, 0, -1.6), lc: V3(0, 1.6, 0), r: 2.2, move: true },
      { id: 'drone', name: '넥서스 광고 드론', hint: '하늘 · 줌으로 당겨서', obj: drone(), at: V3(0, 9, -6), lc: V3(0, 0, 0), r: 0.9, move: true },
      { id: 'cat', name: '길고양이', hint: '길 건너 인도 · 숨었다 나타남', obj: cat(), at: V3(4, 0, -5.4), lc: V3(0, 0.35, 0), r: 0.5, move: true },
    ];
    T.forEach(t => { t.obj.position.copy(t.at); if (t.ry) t.obj.rotation.y = t.ry; root.add(t.obj); });
    const st = {};
    const reset = () => {
      Object.assign(st, { win: st.win, t: 0, yaw: Math.PI, pitch: 0.08, zoom: false, shots: 0, flash: 0, got: {}, last: '', lastT: 0 });
      cam.fov = fov0; cam.updateProjectionMatrix();
    };
    const W = () => S.W, H = () => S.H;
    const btn = () => { const r = Math.max(38, Math.min(W(), H()) * 0.075); return { shutter: { x: W() - r - 24, y: H() - r - 24, r }, zoom: { x: W() - r - 24, y: H() - 3 * r - 40, r: r * 0.72 } }; };
    let drag = null, shutterReq = false;
    S.onDown = p => {
      const b = btn();
      if (Math.hypot(p.x - b.shutter.x, p.y - b.shutter.y) < b.shutter.r + 10) { shutterReq = true; return; }
      if (Math.hypot(p.x - b.zoom.x, p.y - b.zoom.y) < b.zoom.r + 10) { st.zoom = !st.zoom; sfx('tick'); return; }
      drag = { x: p.x, y: p.y };
    };
    S.onMove = p => { if (!drag) return; const k = st.zoom ? 0.0022 : 0.0045; st.yaw -= (p.x - drag.x) * k; st.pitch = clamp(st.pitch + (p.y - drag.y) * k, -0.4, 0.95); drag = { x: p.x, y: p.y }; };
    S.onUp = () => { drag = null; };
    let spaceWas = false, zWas = false;
    const look = () => { const cp = Math.cos(st.pitch); return V3(EYE.x + Math.sin(st.yaw) * cp * 10, EYE.y + Math.sin(st.pitch) * 10, EYE.z + Math.cos(st.yaw) * cp * 10); };
    const shoot = () => {
      st.shots++; st.flash = 1; sfx('shutter');
      cam.updateMatrixWorld();
      let best = null, bd = 9;
      for (const t of T) {
        if (st.got[t.id] || (t.id === 'cat' && t.hide)) continue;
        t.obj.updateMatrixWorld(); const wp = t.obj.localToWorld(t.lc.clone());
        const q = wp.clone().project(cam); if (q.z > 1 || q.z < -1) continue;
        const dist = wp.distanceTo(cam.position);
        const rad = t.r / (dist * Math.tan((cam.fov * Math.PI / 180) / 2)); // 화면 높이 대비 반지름
        if (Math.abs(q.x) > FRAME + rad * 0.5 || Math.abs(q.y) > FRAME + rad * 0.5) continue;
        if (rad < 0.055) { st.last = `${t.name} — 너무 작아요! 줌으로 당겨 봐요`; st.lastT = 2; continue; }
        const dd = Math.hypot(q.x, q.y); if (dd < bd) { bd = dd; best = t; }
      }
      if (best) { st.got[best.id] = true; sfx('good'); st.last = `찰칵! ${best.name}`; st.lastT = 1.6; const n = Object.keys(st.got).length; if (n >= T.length) setTimeout(() => S.end('done'), 600); }
      else if (!st.lastT) { st.last = '틀 안에 찍을 것이 없어요'; st.lastT = 1.2; }
    };
    const update = dt => {
      st.t += dt; st.flash = Math.max(0, st.flash - dt * 3); st.lastT = Math.max(0, st.lastT - dt);
      if (st.win) { T.forEach(t => st.got[t.id] = true); S.end('done'); return; }
      const k = S.stick(); st.yaw -= k.x * dt * (st.zoom ? 0.7 : 1.4); st.pitch = clamp(st.pitch + k.y * dt * (st.zoom ? 0.5 : 1.0), -0.4, 0.95);
      const sp = S.down(' ', 'enter'); if (sp && !spaceWas) shutterReq = true; spaceWas = sp;
      const zz = S.down('z', 'shift'); if (zz && !zWas) st.zoom = !st.zoom; zWas = zz;
      cam.fov += ((st.zoom ? 24 : 58) - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix();
      cam.position.copy(EYE); cam.lookAt(look());
      // 움직이는 것들
      const tr = T[3].obj; const cyc = (st.t + 2) % 16; tr.position.set(-55 + cyc * 7, 0, -2.4); tr.rotation.y = 0;
      const dr = T[4].obj; const a = st.t * 0.45; dr.position.set(Math.cos(a) * 10, 9 + Math.sin(st.t * 1.3) * 0.6, -8 + Math.sin(a) * 6); dr.rotation.y = -a; dr.userData.rotors.forEach(r => r.rotation.y += dt * 40);
      const ct = T[5]; const c2 = st.t % 11; ct.hide = c2 > 7.5; ct.obj.visible = !ct.hide; const cx = c2 < 3.5 ? -2 + c2 * 2 : c2 < 7.5 ? 5 - (c2 - 3.5) * 2 : -2; ct.obj.position.set(cx, 0, -5.6); ct.obj.rotation.y = c2 < 3.5 ? 0 : Math.PI;
      const lb = T[2].obj.userData.bulb; lb.material.color.setHex(Math.random() < 0.03 ? 0xfff59d : 0x555555);
      if (shutterReq) { shutterReq = false; shoot(); }
      if (st.t >= DUR) S.end('time');
    };
    let lastT = performance.now();
    const draw = (g, Wd, Hd) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, Wd, Hd);
      // 뷰파인더 틀
      const fw = Wd * FRAME, fh = Hd * FRAME, cx = Wd / 2, cy = Hd / 2;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, Wd, cy - fh); g.fillRect(0, cy + fh, Wd, Hd - cy - fh); g.fillRect(0, cy - fh, cx - fw, fh * 2); g.fillRect(cx + fw, cy - fh, Wd - cx - fw, fh * 2);
      g.strokeStyle = '#fff'; g.lineWidth = 3; const L = 26;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * fw, y = cy + sy * fh; g.beginPath(); g.moveTo(x, y - sy * -L); g.lineTo(x, y); g.lineTo(x - sx * L, y); g.stroke(); }
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy); g.moveTo(cx, cy - 10); g.lineTo(cx, cy + 10); g.stroke();
      // 목록
      const n = Object.keys(st.got || {}).length;
      g.fillStyle = 'rgba(8,14,22,.6)'; const lw = Math.min(250, Wd * 0.3); g.fillRect(10, 62, lw, 22 + T.length * 24);
      g.font = '800 14px "Noto Sans KR",sans-serif'; g.textBaseline = 'middle';
      T.forEach((t, i) => { const ok = st.got?.[t.id]; g.fillStyle = ok ? '#b9f6ca' : '#fff'; g.fillText(`${ok ? '✔' : '□'} ${t.name}`, 20, 82 + i * 24); if (!ok && lw > 200) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 11px "Noto Sans KR",sans-serif'; g.fillText(t.hint, 140, 82 + i * 24); g.font = '800 14px "Noto Sans KR",sans-serif'; } });
      S.hud(g, '등굣길 사진 수첩', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · ${n} / ${T.length}장${st.zoom ? ' · 줌' : ''}`);
      // 버튼
      const b = btn();
      g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.arc(b.shutter.x, b.shutter.y, b.shutter.r, 0, 7); g.fill(); g.strokeStyle = '#ff7043'; g.lineWidth = 6; g.beginPath(); g.arc(b.shutter.x, b.shutter.y, b.shutter.r - 8, 0, 7); g.stroke();
      g.fillStyle = st.zoom ? '#ffd54f' : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(b.zoom.x, b.zoom.y, b.zoom.r, 0, 7); g.fill(); g.fillStyle = '#263238'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(st.zoom ? '줌 끄기' : '줌', b.zoom.x, b.zoom.y); g.textAlign = 'left';
      if (st.lastT > 0) { g.globalAlpha = Math.min(1, st.lastT * 2); g.fillStyle = 'rgba(8,14,22,.75)'; g.font = '800 18px "Noto Sans KR",sans-serif'; const tw = g.measureText(st.last).width; g.fillRect(cx - tw / 2 - 14, cy + fh + 12, tw + 28, 36); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(st.last, cx, cy + fh + 30); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (st.flash > 0) { g.fillStyle = `rgba(255,255,255,${st.flash * 0.7})`; g.fillRect(0, 0, Wd, Hd); }
      P.draw(g, S, dt);
    };
    reset(); cam.position.copy(EYE); cam.lookAt(look());
    window.__ARC = { win: () => { st.win = true; } };
    await S.panel(introHtml({ tag: '1장 · 액션', title: '등굣길 사진 수첩', mobile: S.mobile,
      story: '올리비아는 날마다 등굣길 사진 여섯 장을 찍는다. 오늘의 목록은 수첩에 적혀 있다. 학교 종이 울리기 전에!',
      rules: ['화면을 끌어 카메라를 돌리고, 찍을 것이 <b>가운데 네모 틀</b>에 들어오면 <b style="color:#ff7043">셔터</b>', '멀리 있거나 작은 것은 <b style="color:#ffd54f">줌</b>으로 당겨서 · 트럭·드론·고양이는 움직여요', '75초 · ★★: 4장 · ★★★: 6장 모두'],
      kb: '방향키로 카메라 돌리기 · 스페이스 셔터 · Z 줌', touch: '화면을 끌어 돌리기 · 오른쪽 아래 셔터 · 그 위 줌' }));
    for (;;) {
      reset();
      await S.countdown(draw);
      await S.loop(update, draw);
      const n = Object.keys(st.got).length;
      const stars = n >= 6 ? 3 : n >= 4 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: n >= 6 ? '오늘의 사진 여섯 장, 완성' : n >= 4 ? '사진 수첩이 거의 찼다' : '종이 울렸다… 다시!', lines: [`찍은 사진 <b>${n}</b> / ${T.length}장 · 셔터 ${st.shots}번`, '★★: 4장 · ★★★: 6장 모두'] }));
      if (again === 1) { cam.fov = fov0; cam.updateProjectionMatrix(); root.parent?.remove(root); hidden.forEach(([, a]) => a.root.visible = true); S.finish(); resolve({ stars, photos: Object.keys(st.got) }); return; }
    }
  });
}
