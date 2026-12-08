// 5장 장소: 타워 광장(아침) / 넥서스 회수 센터 / 지하 배수로
import { THREE } from './engine.js';
import { loadProps } from './props.js';
import { Builder, M, TEX, canvasTex, textTexture } from './maps.js';
import { skyDome, skylineRing, pavingMaterial, barricade, nexusTruck } from './street.js';
import { stall, chalkboard, planter, stringLights } from './deco.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- 유리 타워 (창문 격자 텍스처 + 꼭대기 장식) ---------- */
function glassTex(base, lit) {
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const on = Math.random() < lit; g.fillStyle = on ? `rgba(255,236,190,${rnd(0.35, 0.8)})` : `rgba(255,255,255,${rnd(0.03, 0.12)})`; g.fillRect(x + 2, y + 3, 12, 10); }
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) { g.save(); g.translate(rnd(0, w), 0); g.rotate(0.3); g.fillRect(0, 0, rnd(10, 30), h * 1.4); g.restore(); }
  }, [2, 3]);
}
function tower(B, x, z, w, d, hgt, base, { lit = 0.15, crown = true } = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: glassTex(base, lit), metalness: 0.55, roughness: 0.18, envMapIntensity: 1.2 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), mat); m.position.set(x, hgt / 2, z); m.castShadow = true; B.group.add(m);
  const frame = M(0xdfe6ec, { metalness: 0.6, roughness: 0.3 });
  for (let y = 6; y < hgt; y += 6) { const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.25, d + 0.2), frame); band.position.set(x, y, z); B.group.add(band); }
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 4.2, d + 0.6), new THREE.MeshPhysicalMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2 })); lobby.position.set(x, 2.1, z); B.group.add(lobby);
  if (crown) { const c = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.18, w * 0.3, 4, 12), frame); c.position.set(x, hgt + 2, z); B.group.add(c); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff5252 })); tip.position.set(x, hgt + 4.4, z); B.group.add(tip); }
  B.colliders.push([x - w / 2 - 0.3, x + w / 2 + 0.3, z - d / 2 - 0.3, z + d / 2 + 0.3]);
}
function picket(B, x, z, ry, text, color = '#ffffff', fg = '#c62828') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6), M(0xb08a5a)); stick.position.y = 0.95; g.add(stick);
  const t = textTexture([{ t: text, size: 64, color: fg }], { w: 512, h: 256, bg: color, fg });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.03), [M(0xdddddd), M(0xdddddd), M(0xdddddd), M(0xdddddd), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })]);
  board.position.y = 1.8; board.rotation.z = rnd(-0.08, 0.08); board.castShadow = true; g.add(board);
  return g;
}
function tent(B, x, z, ry, { w = 3.2, d = 2.4, color = 0x1e88e5, label = '', sub = '', bg = '#1565c0' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
  const pole = M(0xeceff1, { metalness: 0.5, roughness: 0.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), pole); p.position.set(sx * w / 2, 1.2, sz * d / 2); p.castShadow = true; g.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, 0.9, 4, 1), new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide })); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); roof.position.y = 2.85; roof.castShadow = true; g.add(roof);
  const val = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.32), new THREE.MeshBasicMaterial({ map: textTexture([{ t: label, size: 58, color: '#fff' }], { w: 768, h: 96, bg }), toneMapped: false })); val.position.set(0, 2.24, d / 2 + 0.01); g.add(val);
  const desk = new THREE.Mesh(new RoundedBoxGeometry(w * 0.8, 0.8, 0.6, 2, 0.04), M(0xf5f5f5, { roughness: 0.5 })); desk.position.set(0, 0.4, d / 2 - 0.5); desk.castShadow = true; g.add(desk);
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, 0.7), new THREE.MeshBasicMaterial({ map: textTexture([{ t: sub || label, size: 44, color: '#fff' }], { w: 640, h: 160, bg }), toneMapped: false })); skirt.position.set(0, 0.42, d / 2 - 0.19); g.add(skirt);
  g.updateMatrixWorld(true); const c = [[-w / 2 * 0.8, d / 2 - 0.8], [w / 2 * 0.8, d / 2 - 0.2]].map(([a, b]) => V(a, 0, b).applyMatrix4(g.matrixWorld));
  B.colliders.push([Math.min(c[0].x, c[1].x), Math.max(c[0].x, c[1].x), Math.min(c[0].z, c[1].z), Math.max(c[0].z, c[1].z)]);
  return g;
}

/* ================= 타워 광장 (아침) ================= */
export async function buildPlaza({ mode = 'day', truck = false, liam = false } = {}) {
  await loadProps();
  const B = new Builder();
  const storm = mode === 'storm';
  const L = storm ? B.light(0x6a7e94, 0x1a222a, 0.85, 0xa8bcd4, 0.5, V(-18, 30, 14), V(0, 0, 0), 34) : B.light(0xdfe9f5, 0x6d7a86, 1.0, 0xfff2dc, 2.0, V(-18, 30, 14), V(0, 0, 0), 34);
  const sky = skyDome(storm ? 'night' : 'day', { sunDir: V(-0.5, 0.42, 0.55) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  B.group.add(skylineRing(storm ? 'night' : 'day', { radius: 120, height: 60 }));
  if (storm && truck) nexusTruck(B, -9, 13.2, { ry: Math.PI / 2, label: '넥서스 이송 3호' });
  if (storm) {
    // 비줄기 (한 번에 그리는 선분 묶음) + 번개 번쩍임
    const N = 2600, pos = new Float32Array(N * 6), spd = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = rnd(-30, 30), y = rnd(0, 22), z = rnd(-18, 20); pos.set([x, y, z, x + 0.06, y - 0.7, z + 0.03], i * 6); spd[i] = rnd(16, 24); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4dd, transparent: true, opacity: 0.38, depthWrite: false })); rain.frustumCulled = false; B.group.add(rain);
    const flash = new THREE.PointLight(0xdfe9ff, 0, 120, 1.2); flash.position.set(-10, 40, -30); B.group.add(flash);
    let nextF = 4;
    B.updaters.push((dt, t) => {
      const a = g.attributes.position.array;
      for (let i = 0; i < N; i++) { const o = i * 6, dy = spd[i] * dt; a[o + 1] -= dy; a[o + 4] -= dy; if (a[o + 4] < 0) { a[o + 1] += 22; a[o + 4] += 22; } }
      g.attributes.position.needsUpdate = true;
      if (t > nextF) { nextF = t + rnd(5, 11); flash.intensity = 900; }
      flash.intensity *= Math.pow(0.02, dt);
      if (L?.hemi) L.hemi.intensity = 0.85 + flash.intensity / 900 * 1.2;
    });
    // 젖은 바닥 웅덩이
    const pud = new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(rnd(0.5, 1.6), 20), pud); m.rotation.x = -Math.PI / 2; m.scale.set(1, rnd(0.5, 1), 1); m.position.set(rnd(-20, 20), 0.015, rnd(-12, 14)); B.group.add(m); }
  }
  // 바닥: 큰 돌 포장 + 가운데 원형 무늬
  const PV = pavingMaterial({ widthM: 6, lengthM: 6, ppm: 64, tactileAt: -1 }); PV.map.repeat.set(80 / 6, 56 / 6); PV.bump.repeat.copy(PV.map.repeat);
  const pav = M(0xffffff, { map: PV.map, bumpMap: PV.bump, bumpScale: 1.0, roughness: 0.85 });
  B.plane(80, 56, pav, 0, 0, 0, 0, -Math.PI / 2);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.2, 64), M(0x9fa8b0, { roughness: 0.6 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; B.group.add(ring);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(7.6, 64), M(0xd9d2c5, { roughness: 0.8 })); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.01; B.group.add(inner);
  // 분수
  const stone = M(0xcfd4d8, { roughness: 0.55 });
  const basin = new THREE.Mesh(new THREE.LatheGeometry([0, 2.6, 2.9, 2.9, 2.7].map((r, i) => new THREE.Vector2(r, [0, 0, 0.1, 0.55, 0.6][i])), 48), stone); basin.castShadow = basin.receiveShadow = true; B.group.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.65, 48), new THREE.MeshPhysicalMaterial({ color: 0x5fb6d6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.45; B.group.add(water);
  const col = new THREE.Mesh(new THREE.LatheGeometry([0.6, 0.5, 0.35, 1.2, 1.25, 0.2].map((r, i) => new THREE.Vector2(r, [0, 0.5, 1.4, 1.5, 1.6, 1.7][i])), 32), stone); col.castShadow = true; B.group.add(col);
  const jets = []; const jetM = new THREE.MeshBasicMaterial({ color: 0xe1f5fe, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const j = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.4, 6, 1, true), jetM); j.position.set(Math.cos(a) * 1.9, 1.05, Math.sin(a) * 1.9); j.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); B.group.add(j); jets.push(j); }
  const topJet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.6, 8, 1, true), jetM); topJet.position.y = 2.5; B.group.add(topJet);
  B.updaters.push((dt, t) => { jets.forEach((j, i) => j.scale.y = 0.85 + Math.sin(t * 3 + i) * 0.15); topJet.scale.y = 0.9 + Math.sin(t * 2.2) * 0.12; });
  B.colliders.push([-3.0, 3.0, -3.0, 3.0]);
  // 타워들 (뒤쪽 북쪽 줄 + 양옆)
  tower(B, -22, -22, 10, 8, 46, ['#5b7fa0', '#2e4c68'], { lit: 0.08 });
  tower(B, -8, -24, 8, 8, 58, ['#6f9bbf', '#35587a'], { lit: 0.1 });
  tower(B, 22, -22, 10, 9, 40, ['#7a95a8', '#3d5466'], { lit: 0.12 });
  tower(B, -32, 6, 8, 10, 36, ['#6a8aa0', '#33516a'], { lit: 0.1, crown: false });
  tower(B, 32, 4, 8, 10, 44, ['#8ba6b9', '#4a6578'], { lit: 0.1 });
  // 넥서스 본사 + 대형 전광판
  tower(B, 8, -24, 11, 9, 70, ['#d9e3ea', '#8aa1b3'], { lit: 0.05 });
  const scrW = 14, scrH = 8;
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = 1024; scrCanvas.height = 585; const sg = scrCanvas.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
  const screenM = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), screenM); scr.position.set(8, 14, -19.3); B.group.add(scr);
  const bez = new THREE.Mesh(new THREE.BoxGeometry(scrW + 0.6, scrH + 0.6, 0.4), M(0x1b1f24, { metalness: 0.6 })); bez.position.set(8, 14, -19.55); B.group.add(bez);
  const drawScreen = (lines, { bg = '#0b1a2b', accent = '#6fd3ff', logo = true } = {}) => {
    const w = 1024, h = 585; sg.fillStyle = bg; sg.fillRect(0, 0, w, h);
    const gr = sg.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(111,211,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, w, h);
    if (logo) { sg.fillStyle = accent; sg.font = '900 44px "Noto Sans KR",sans-serif'; sg.textAlign = 'left'; sg.fillText('NEXUS', 40, 70); sg.fillStyle = 'rgba(255,255,255,.6)'; sg.font = '500 24px "Noto Sans KR",sans-serif'; sg.fillText('뉴하람 시민 안내 방송', 200, 68); }
    sg.textAlign = 'center'; lines.forEach((l, i) => { sg.fillStyle = l.c || '#fff'; sg.font = `${l.w || 800} ${l.s || 54}px "Noto Sans KR",sans-serif`; sg.fillText(l.t, w / 2, 200 + i * 88); });
    sg.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) sg.fillRect(0, y, w, 1);
    scrTex.needsUpdate = true;
  };
  drawScreen([{ t: '오늘 오전 9시', s: 48, c: '#9fdcff' }, { t: '시민 안전을 위한 발표', s: 70 }, { t: '넥서스 대표 빅터 강', s: 40, w: 500, c: '#cfd8dc' }]);
  // 광장 주변: 가로수 화단, 벤치, 가로등
  for (const [x, z] of [[-14, -8], [14, -8], [-14, 8], [14, 8], [-24, -6], [24, -6], [-24, 10], [24, 10]]) {
    const bed = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.5, 2.4, 2, 0.08), stone); bed.position.set(x, 0.25, z); bed.castShadow = bed.receiveShadow = true; B.group.add(bed);
    B.prop('bush', x, z, { hgt: 1.0, y: 0.5 }); B.prop('tree_oak', x, z, { hgt: 4.6, y: 0.5 }); B.colliders.push([x - 1.25, x + 1.25, z - 1.25, z + 1.25]);
  }
  for (const [x, z, ry] of [[-10, -11, 0], [10, -11, 0], [-10, 12, Math.PI], [10, 12, Math.PI], [-18, 0, Math.PI / 2], [18, 0, -Math.PI / 2]]) B.prop('bench', x, z, { hgt: 0.9, ry, collide: true });
  for (const [x, z] of [[-18, -12], [18, -12], [-18, 14], [18, 14], [0, 15], [0, -14]]) B.prop('streetlight', x, z, { hgt: 5.2 });
  // 구청장 선거 홍보관 (텐트 + 후보 공보 게시판)
  tent(B, -16, 3.4, Math.PI / 2, { label: '구청장 선거 홍보관', sub: '투표는 우리의 목소리', color: 0x00897b, bg: '#00695c' });
  const boardM = M(0x37474f);
  const poster = (x, z, ry, n, name, slogan, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
    for (const sx of [-0.55, 0.55]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.06), boardM); l.position.set(sx, 1.05, 0); g.add(l); }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshStandardMaterial({ map: textTexture([{ t: `기호 ${n}`, size: 52, color: '#fff' }, { t: name, size: 70, color: '#fff' }, { t: slogan, size: 34, weight: 500, color: '#fff' }], { w: 512, h: 650, bg: col }), roughness: 0.8 })); p.position.y = 1.35; p.position.z = 0.035; g.add(p); };
  poster(-19.6, 0.4, Math.PI / 2, 1, '한 가 람', '옛 주거구역 전력 지키기', '#1565c0'); poster(-19.6, 1.8, Math.PI / 2, 2, '서 도 윤', '타워 지역 일자리 1만 개', '#c62828'); poster(-19.6, 5.6, Math.PI / 2, 3, '이 하 늘', '모두를 위한 안전한 도시', '#6a1b9a');
  B.colliders.push([-20, -19.2, -0.4, 6.4]);
  // 시민 상담소 (시청 앞)
  tent(B, 16, 3.4, -Math.PI / 2, { label: '시청 앞 시민 상담소', sub: '무엇이든 물어보세요', color: 0x546e7a, bg: '#37474f' });
  // 토론 동아리 부스 (테이블 + 현수막)
  tent(B, -7, 11, Math.PI, { w: 3.6, label: '학생 토론 한마당', sub: '주장 · 반론 · 주장 다지기', color: 0xf9a825, bg: '#f57f17' });
  // 재래시장 노점 (광장 남쪽 가장자리)
  const veg = stall(B, 7, 12.2, Math.PI, { w: 2.2, a: '#2e7d32', b: '#f1f8e9' });
  for (const [dx, n] of [[-0.6, 'crate_tomatoes'], [0, 'crate_lettuce'], [0.6, 'crate_carrots']]) { const p = B.prop(n, 0, 0, { hgt: 0.32, y: veg.top }); if (p) { veg.g.add(p); p.position.x = dx; p.position.z = 0; p.position.y = veg.top; } }
  chalkboard(B, 9.2, 11.4, Math.PI - 0.3, ['오늘 장보기', '토마토 3,000', '상추 2,000', '현금·지역화폐']);
  // 시위대 피켓 (북쪽 무대 앞, 두 편으로 갈림)
  const pk = [['로봇 반대!', '#ffffff', '#c62828'], ['일자리를 돌려 달라', '#fff3e0', '#e65100'], ['사람이 먼저다', '#ffffff', '#b71c1c'], ['모두의 권리', '#e3f2fd', '#1565c0'], ['이주 명령 철회', '#e8f5e9', '#2e7d32'], ['기억도 생명이다', '#f3e5f5', '#6a1b9a']];
  pk.forEach(([t, c, f], i) => picket(B, -9 + i * 3.4 + (i > 2 ? 2 : 0), -12.6 + (i % 2) * 0.8, rnd(-0.2, 0.2), t, c, f));
  // 무대 (전광판 아래)
  const stage = new THREE.Mesh(new RoundedBoxGeometry(12, 0.8, 4, 2, 0.06), M(0x263238, { roughness: 0.6 })); stage.position.set(8, 0.4, -17); stage.castShadow = stage.receiveShadow = true; B.group.add(stage);
  B.colliders.push([2, 14, -19.2, -15]);
  for (const sx of [3, 13]) { const sp = new THREE.Mesh(new RoundedBoxGeometry(1.2, 2.2, 1.0, 2, 0.06), M(0x1b1b1b)); sp.position.set(sx, 1.9, -17.2); B.group.add(sp); }
  // 깃발
  for (let i = 0; i < 6; i++) { const x = -26 + i * 10.4; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 7, 8), M(0xeceff1, { metalness: 0.6 })); pole.position.set(x, 3.5, -19); B.group.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 8, 1), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1e88e5 : 0xeceff1, side: THREE.DoubleSide, roughness: 0.9 })); fl.position.set(x + 0.72, 6.4, -19); B.group.add(fl); B.updaters.push((dt, t) => { const p = fl.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const xx = p.getX(k); p.setZ(k, Math.sin(t * 4 + xx * 4 + i) * 0.08 * (xx + 0.7)); } p.needsUpdate = true; }); }
  // 경계: 바리케이드 + 차도 너머 배경
  barricade(B, 0, 18.6, { width: 30, label: '행사 구역 · 차량 통제' }); barricade(B, -30, 16, { ry: Math.PI / 2, width: 6, label: '행사 구역' }); barricade(B, 30, 16, { ry: Math.PI / 2, width: 6, label: '행사 구역' });
  // 리암 5장: 노동 상담소, 현수막 인쇄 천막, 간식 나눔 매대, 발전기 정비 자리, 산성비에 깎인 머릿돌, 토니의 호소문 책상
  if (liam) {
    tent(B, 22, -2, -Math.PI / 2, { label: '노동 상담소', sub: '일하는 사람의 권리', color: 0x6d4c41, bg: '#4e342e' });
    tent(B, -21, 13.6, Math.PI / 2, { label: '현수막 즉석 인쇄', sub: '피켓 · 현수막 · 전단', color: 0x8e24aa, bg: '#6a1b9a' });
    const snack = stall(B, -6, -7.6, 0, { w: 2.0, a: '#f9a825', b: '#fffde7' });
    for (const [dx, n] of [[-0.5, 'crate_buns'], [0.5, 'crate_buns']]) { const p = B.prop(n, 0, 0, { hgt: 0.3, y: snack.top }); if (p) { snack.g.add(p); p.position.set(dx, snack.top, 0); } }
    chalkboard(B, -4.4, -7.2, 0.3, ['따뜻한 보리차', '주먹밥 나눔', '함께 버텨요']);
    B.prop('generator', 20.5, -12.6, { hgt: 1.1, ry: Math.PI, collide: true });
    for (const dx of [-0.5, 0.5]) B.prop('Box_A', 19.2 + dx, -12.2, { hgt: 0.42 });
    B.prop('obelisk', -21, -10, { hgt: 3.0, collide: true, tint: 0x9e9e9e });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: textTexture([{ t: '시청 머릿돌', size: 54, color: '#3e2723' }, { t: '1972', size: 44, color: '#4e342e' }, { t: '(글자가 빗물에 깎여 흐릿함)', size: 28, weight: 500, color: '#6d4c41' }], { w: 512, h: 320, bg: '#bcaaa4' }), roughness: 0.95 }));
    plaque.position.set(-21, 0.9, -8.9); B.group.add(plaque);
    for (const sx of [-0.5, 0.5]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), M(0x5d4037)); leg.position.set(-21 + sx, 0.45, -8.94); B.group.add(leg); }
    B.prop('table_medium', 4.8, -8.8, { hgt: 0.76, collide: true });
    const draft = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: textTexture([{ t: '호소문 (초안)', size: 40, color: '#263238' }, { t: '우리 동네의 불을', size: 26, weight: 500, color: '#455a64' }, { t: '끄지 말아 주세요', size: 26, weight: 500, color: '#455a64' }], { w: 256, h: 340, bg: '#fafafa' }), roughness: 0.9 }));
    draft.rotation.x = -Math.PI / 2; draft.rotation.z = 0.2; draft.position.set(4.7, 0.775, -8.8); B.group.add(draft);
    Object.assign(B.points, { labor: V(20.2, 0, -2), printer: V(-19.4, 0, 13.6), snack: V(-6, 0, -6.6), mechanic: V(20.5, 0, -11.0), stoneWall: V(-21, 0, -8.2), stoneLook: V(-21, 1.0, -8.9), appeal: V(4.8, 0, -7.8), appealLook: V(4.7, 0.78, -8.8) });
  }
  Object.assign(B.points, { spawn: V(0, 0, 15.5), club: V(-7, 0, 9.3), judge: V(-4.6, 0, 9.0), picketMaker: V(-3.2, 0, -10.6), election: V(-14.2, 0, 3.4), voter: V(-17.6, 0, 7.4), civic: V(14.2, 0, 3.4), rep: V(-0.6, 0, -9.6), merchant: V(7, 0, 10.6), tony: V(3.4, 0, -10.2), olivia: V(10.6, 0, 6.4), screenLook: V(8, 14, -19), stageFront: V(8, 0, -13.6), center: V(0, 0, 6) });
  return B.finish({ ambience: storm ? 'storm' : 'crowd', music: storm ? 'stealth' : 'plaza', bounds: [-28, 28, -16.6, 17.6], background: new THREE.Color(storm ? 0x121820 : 0xa9c1d3), fog: storm ? new THREE.Fog(0x151c24, 14, 80) : new THREE.Fog(0xb8cad8, 60, 190), portraitBg: new THREE.Color(storm ? 0x1c2630 : 0x40566a), envIntensity: storm ? 0.25 : 0.6, exposure: storm ? 1.0 : 0.9, drawScreen });
}

/* ================= 넥서스 회수 센터 ================= */
function robotDummy(mat, glow) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.6, 4, 10), mat); body.position.y = 1.0; g.add(body);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.3, 0.3, 2, 0.08), mat); head.position.y = 1.62; g.add(head);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.02), glow); eye.position.set(0, 1.64, 0.155); g.add(eye);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 3, 6), mat); leg.position.set(s * 0.11, 0.38, 0); g.add(leg); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 3, 6), mat); arm.position.set(s * 0.32, 1.0, 0); arm.rotation.z = s * 0.08; g.add(arm); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export async function buildRecallCenter({ liam = false, hq = false } = {}) {
  await loadProps();
  const B = new Builder();
  B.light(0xdde8f2, 0x3a424c, 0.75, 0xffffff, 0.9, V(6, 20, 8), V(0, 0, 0), 22);
  const floor = M(0xffffff, { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9ea4a8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,40,45' : '230,230,235'},${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [8, 6]), roughness: 0.6, metalness: 0.1 });
  B.plane(44, 32, floor, 0, 0, 0, 0, -Math.PI / 2);
  // 바닥 줄 (노란 대기선)
  for (const z of [-2.2, 2.2]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.14), M(0xfbc02d)); l.rotation.x = -Math.PI / 2; l.position.set(-2, 0.01, z); B.group.add(l); }
  const wall = M(0xffffff, { map: TEX.corrugated('#9aa7b2'), roughness: 0.7, metalness: 0.2 });
  const H = 9;
  B.batchStart();
  B.box(44, H, 0.3, wall, 0, 0, -16, { collide: true }); B.box(44, H, 0.3, wall, 0, 0, 16, { collide: true }); B.box(0.3, H, 32, wall, -22, 0, 0, { collide: true }); B.box(0.3, H, 32, wall, 22, 0, 0, { collide: true });
  for (let x = -20; x <= 20; x += 5) { B.box(0.3, 0.5, 32, M(0x4e5a64, { metalness: 0.6 }), x, H - 0.6, 0, { cast: false }); }
  B.batchEnd();
  B.box(44, 0.2, 32, M(0x2e353c), 0, H, 0, { cast: false });
  // 천장 등
  const lampM = new THREE.MeshBasicMaterial({ color: 0xf5fbff });
  for (let x = -16; x <= 16; x += 8) for (const z of [-8, 0, 8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.3), lampM); l.position.set(x, H - 0.9, z); B.group.add(l); }
  for (const [x, z] of [[-10, 0], [6, 0]]) { const p = new THREE.PointLight(0xe8f4ff, 16, 22, 1.6); p.position.set(x, H - 1.4, z); B.group.add(p); }
  // 줄 선 로봇들 (줄 기둥 + 띠)
  const post = M(0x37474f, { metalness: 0.6 }); const belt = M(0xd32f2f);
  for (let x = -14; x <= 10; x += 3) for (const z of [-2.2, 2.2]) { B.cyl(0.05, 0.08, 1.0, post, x, 0, z, 10); if (x < 10) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.06, 0.02), belt); b.position.set(x + 1.5, 0.92, z); B.group.add(b); } }
  B.colliders.push([-14.2, 10.2, -2.35, -2.05], [-14.2, 10.2, 2.05, 2.35]);
  const glow = new THREE.MeshBasicMaterial({ color: 0x4fc3f7 }), glowR = new THREE.MeshBasicMaterial({ color: 0xff5252 });
  const mats = [0xe0e0e0, 0xb0bec5, 0xd7ccc8, 0x90a4ae, 0xffe0b2].map(c => M(c, { metalness: 0.4, roughness: 0.4 }));
  const queue = [];
  for (let i = 0; i < 14; i++) { const r = robotDummy(mats[i % mats.length], i % 5 === 3 ? glowR : glow); r.position.set(-13 + i * 1.65, 0, rnd(-0.6, 0.6)); r.rotation.y = Math.PI / 2 + rnd(-0.2, 0.2); r.scale.setScalar(rnd(0.9, 1.08)); B.group.add(r); queue.push(r); }
  for (let i = 0; i < 6; i++) { const r = robotDummy(mats[(i + 2) % mats.length], glow); r.position.set(-18 + (i % 3) * 1.4, 0, 8 + Math.floor(i / 3) * 1.6); r.rotation.y = rnd(-1, 1); B.group.add(r); }
  B.updaters.push((dt, t) => queue.forEach((r, i) => { r.position.y = Math.abs(Math.sin(t * 0.8 + i)) * 0.01; r.rotation.y = Math.PI / 2 + Math.sin(t * 0.3 + i * 1.7) * 0.25; }));
  B.colliders.push([-14, 10, -1.2, 1.2]);
  // 검사 게이트 (아치 스캐너)
  const arch = new THREE.Group(); arch.position.set(12.5, 0, 0); B.group.add(arch);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.5, 3.0, 0.8, 2, 0.08), M(0xeceff1, { metalness: 0.3 })); p.position.set(0, 1.5, s * 1.6); arch.add(p); }
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.5, 3.8, 2, 0.08), M(0xeceff1)); top.position.y = 3.2; arch.add(top);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); scan.rotation.y = Math.PI / 2; scan.position.y = 1.5; arch.add(scan);
  B.updaters.push((dt, t) => { scan.material.opacity = 0.12 + Math.sin(t * 6) * 0.06; });
  B.colliders.push([12.1, 12.9, -2.1, -1.1], [12.1, 12.9, 1.1, 2.1]);
  // 리셋 대상 명단 전광판
  const listTex = textTexture([{ t: '리셋 대기 명단 · 1차', size: 50, color: '#ff8a80' }, { t: 'AD-3  AD-5  AD-7  AD-9', size: 40, weight: 500 }, { t: 'B-1  B-3  B-6  C-11', size: 40, weight: 500 }, { t: 'L-11  L-12  L-14  L-15', size: 40, weight: 500, color: '#ffd54f' }, { t: '감정 패턴 검출 기체 · 즉시 초기화', size: 30, weight: 400, color: '#b0bec5' }], { w: 1024, h: 600, bg: '#10161d' });
  B.box(6.8, 4.2, 0.2, M(0x1b2228), 2, 3.2, -15.7); B.plane(6.4, 3.8, new THREE.MeshBasicMaterial({ map: listTex, toneMapped: false }), 2, 5.3, -15.55);
  // 에너지 팩 배분 단말 + 충전 팩 상자
  B.box(1.4, 1.1, 0.7, M(0x263238, { metalness: 0.5 }), -6, 0, -12.6, { collide: true }); B.sign([{ t: '에너지 팩 배분', size: 46, color: '#4fc3f7' }, { t: '구역별 비 입력', size: 30, weight: 500 }], 1.2, 0.6, -6, 1.5, -12.24, 0, { w: 512, h: 256, bg: '#0b1621' });
  for (let i = 0; i < 6; i++) B.prop(i % 2 ? 'cargo_A_packed' : 'cargo_B_packed', -12 + i * 1.6, -14.2, { hgt: 1.1, collide: true });
  for (const [x, z] of [[16, -12], [17.6, -12], [16.8, -10.6]]) B.prop('Barrel_A', x, z, { hgt: 1.0, collide: true });
  // 정비 로봇 작업대 · 노동조합 게시판(사람 직원) · 표지판 인쇄기 · 부식된 벽
  B.box(2.4, 0.9, 1.0, M(0x455a64, { metalness: 0.5 }), 15, 0, 9, { collide: true });
  B.sign([{ t: '넥서스 직원 노동조합', size: 46, color: '#fff' }, { t: '임금 교섭 결과 안내 · 대의원 선거', size: 28, weight: 500 }], 2.6, 1.4, -20.8, 2.2, 6, Math.PI / 2, { w: 768, h: 420, bg: '#4e342e' });
  B.box(1.6, 1.3, 1.0, M(0xcfd8dc), -16, 0, -9, { collide: true }); B.sign([{ t: '표지판 인쇄', size: 40, color: '#263238' }], 1.2, 0.36, -16, 1.6, -8.48, 0, { w: 512, h: 150, bg: '#eceff1', fg: '#263238' });
  const rust = M(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9aa7b2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + Math.random() * 60},${70 + Math.random() * 30},30,${Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * w, h * 0.4 + Math.random() * h * 0.6, rnd(3, 18), 0, 7); g.fill(); } for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(120,60,20,.45)'; g.lineWidth = 2; g.beginPath(); const x = Math.random() * w; g.moveTo(x, h * 0.3); g.lineTo(x + rnd(-6, 6), h); g.stroke(); } }), roughness: 0.9 });
  B.plane(4, 3.2, rust, 21.8, 1.6, -4, -Math.PI / 2);
  // 출구: 이송차가 기다리는 하역장
  B.box(8, 6, 0.4, M(0x37474f), 0, 0, 15.8); const door = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 5.4), M(0x90a4ae, { map: TEX.corrugated('#90a4ae'), metalness: 0.4 })); door.position.set(0, 2.7, 15.55); door.rotation.y = Math.PI; B.group.add(door);
  // 리암 6장: 검사 게이트 둘레의 원형 순찰 경로(지름 8 m) + 순찰 드론
  if (liam) {
    const ringPts = []; for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2; if (i % 2) continue; const a1 = (i + 1) / 64 * Math.PI * 2; for (const a of [a0, a1]) ringPts.push(new THREE.Vector3(12.5 + Math.cos(a) * 4, 0.02, Math.sin(a) * 4)); }
    const dash = new THREE.Mesh(new THREE.RingGeometry(3.93, 4.07, 96), new THREE.MeshBasicMaterial({ color: 0xffca28, transparent: true, opacity: 0.85 })); dash.rotation.x = -Math.PI / 2; dash.position.set(12.5, 0.015, 0); B.group.add(dash);
    B.sign([{ t: '순찰 경로', size: 46, color: '#ffca28' }, { t: '원형 · 지름 8 m', size: 34, weight: 500 }], 1.4, 0.6, 17.6, 1.9, -3.2, -Math.PI / 2 - 0.5, { w: 512, h: 220, bg: '#263238' });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 8), M(0x37474f, { metalness: 0.6 })); pole.position.set(17.6, 0.8, -3.2); B.group.add(pole);
    const fly = new THREE.Group(); B.group.add(fly); const fp = B.prop('robot_flyer', 0, 0, { hgt: 0.42 }); if (fp) { B.group.remove(fp); fly.add(fp); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5252 })); lamp.position.y = -0.05; fly.add(lamp);
    B.updaters.push((dt, t) => { const a = t * 0.785; fly.position.set(12.5 + Math.cos(a) * 4, 2.6, Math.sin(a) * 4); fly.rotation.y = -a; lamp.visible = Math.sin(t * 8) > 0; });
    B.points.gateRing = V(8.2, 0, 2.6); B.points.gateLook = V(12.5, 1.2, 0); B.points.b3 = V(16.8, 0, 2.4);
  }
  // 리암 7장: 넥서스 본사 지하 2층 리셋 대기열 — 외래어 안내문, 저장소 도면
  if (hq) {
    B.sign([{ t: '본사 지하 2층', size: 44, color: '#ff8a80' }, { t: '리셋 대기열', size: 70 }], 4.2, 1.2, 0, 6.4, -15.2, 0, { w: 1024, h: 300, bg: '#1a0d0d' });
    B.sign([{ t: '넥서스 케어 스케줄 안내', size: 44, color: '#4fc3f7' }, { t: '미션 완료 기체는 매뉴얼에 따라', size: 34, weight: 500 }, { t: '리셋 프로세스를 진행합니다', size: 34, weight: 500 }], 3.0, 1.5, 9.0, 2.3, -15.2, 0, { w: 900, h: 450, bg: '#0e1621' });
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(512, 352, (g, w, h) => { g.fillStyle = '#0d3b66'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bbdefb'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#e3f2fd'; g.font = '700 28px "Noto Sans KR",sans-serif'; g.fillText('지하 3층 배터리 저장소 도면', 30, 54);
      g.beginPath(); g.moveTo(150, 110); g.lineTo(90, 290); g.lineTo(210, 290); g.closePath(); g.stroke(); g.beginPath(); g.ellipse(150, 290, 60, 14, 0, 0, Math.PI * 2); g.stroke(); g.strokeRect(300, 120, 120, 170); g.beginPath(); g.ellipse(360, 120, 60, 14, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(360, 290, 60, 14, 0, 0, Math.PI * 2); g.stroke(); }), toneMapped: false }));
    bp.rotation.x = -Math.PI / 2; bp.position.set(-16, 1.32, -9); B.group.add(bp);
    const red = new THREE.PointLight(0xff3d00, 10, 20, 1.6); red.position.set(0, 6, -8); B.group.add(red);
    Object.assign(B.points, { notice: V(9, 0, -13.4), noticeLook: V(9, 2.2, -15.2), blueprint: V(-16, 0, -7.6), blueprintLook: V(-16, 1.3, -9) });
  }
  Object.assign(B.points, { spawn: V(-17, 0, 0), queueEnd: V(-14.6, 0, 0), terminal: V(-6, 0, -11.6), board: V(2, 0, -12.6), printer: V(-16, 0, -7.6), union: V(-19.4, 0, 6), mech: V(15, 0, 7.6), wallRust: V(20.2, 0, -4), scanner: V(10.4, 0, 0), dock: V(0, 0, 13.6), packs: V(-9, 0, -12.8), center: V(0, 0, 6) });
  return B.finish({ ambience: 'hall', music: 'recall', bounds: [-21.4, 21.4, -15.4, 15.4], ceiling: 8.6, background: new THREE.Color(0x20262c), portraitBg: new THREE.Color(0x2a323a), envIntensity: 0.5, exposure: 0.95, setDoor: open => { door.position.y = open ? 6.6 : 2.7; } });
}

/* ================= 지하 배수로 ================= */
export async function buildDrain() {
  await loadProps();
  const B = new Builder();
  B.light(0x6f8794, 0x101416, 0.45, 0xbfd6e0, 0.25, V(0, 10, 4), V(0, 0, 0), 20);
  const conc = M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#6d7275'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,22,24' : '170,175,178'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(40,60,50,.35)'; g.lineWidth = rnd(1, 4); g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.lineTo(x + rnd(-10, 10), rnd(h * 0.4, h)); g.stroke(); } g.fillStyle = 'rgba(60,90,60,.25)'; g.fillRect(0, h * 0.75, w, h * 0.25); for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, h); } }, [6, 1]), roughness: 0.95 });
  const L = 48;
  // 걷는 턱 두 줄 + 가운데 물길
  B.box(L, 0.6, 2.4, conc, 0, -0.6, -2.6, { cast: false }); B.box(L, 0.6, 2.4, conc, 0, -0.6, 2.6, { cast: false });
  B.box(L, 0.2, 2.8, M(0x3a3f42, { roughness: 1 }), 0, -1.9, 0, { cast: false });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.8, 64, 4), new THREE.MeshPhysicalMaterial({ color: 0x2f4a45, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.95; B.group.add(water);
  // 아치 천장 (반원통) + 벽
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, L, 36, 1, true), new THREE.MeshStandardMaterial({ map: conc.map, roughness: 0.95, side: THREE.BackSide }));
  vault.rotation.z = Math.PI / 2; vault.position.y = 0.2; vault.receiveShadow = true; B.group.add(vault);
  B.colliders.push([-L / 2, L / 2, -5, -3.75], [-L / 2, L / 2, 3.75, 5], [-L / 2, L / 2, -1.35, 1.35]);
  // 다리 (물길 건너기) 두 곳
  for (const x of [-9, 11]) { B.box(1.6, 0.15, 2.9, M(0x5d6468, { metalness: 0.5 }), x, -0.12, 0); for (const z of [-1.4, 1.4]) B.box(1.6, 0.06, 0.06, M(0xc9a227), x, 0.8, z); }
  // 물길 충돌을 다리 자리만 비우게 다시 짬
  B.colliders = B.colliders.filter(c => !(c[2] === -1.35 && c[3] === 1.35));
  B.colliders.push([-L / 2, -9.8, -1.35, 1.35], [-8.2, 10.2, -1.35, 1.35], [11.8, L / 2, -1.35, 1.35]);
  // 배관 · 사다리 · 비상등
  const pipeM = M(0x7b8a8f, { metalness: 0.6, roughness: 0.45 }), rustP = M(0x8a5a3c, { metalness: 0.4, roughness: 0.7 });
  for (const [z, y, r, m] of [[-3.55, 2.0, 0.22, pipeM], [-3.45, 2.6, 0.12, rustP], [3.55, 2.2, 0.26, pipeM], [3.45, 1.6, 0.1, rustP]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12), m); p.rotation.z = Math.PI / 2; p.position.set(0, y, z); p.castShadow = true; B.group.add(p); for (let x = -22; x <= 22; x += 6) { const c = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.03, 6, 14), m); c.rotation.y = Math.PI / 2; c.position.set(x, y, z); B.group.add(c); } }
  const lad = (x, z) => { for (const s of [-0.22, 0.22]) B.box(0.05, 4, 0.05, pipeM, x + s, 0, z); for (let k = 0; k < 10; k++) B.box(0.44, 0.04, 0.04, pipeM, x, 0.3 + k * 0.38, z); };
  lad(-21, -3.6); lad(20, 3.6);
  const emer = new THREE.MeshBasicMaterial({ color: 0xffb300 }); const emLights = [];
  for (let x = -20; x <= 20; x += 8) for (const z of [-3.7, 3.7]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.1), emer); b.position.set(x, 2.9, z); B.group.add(b); }
  for (const x of [-16, 0, 16]) { const l = new THREE.PointLight(0xffb74d, 9, 14, 1.8); l.position.set(x, 2.6, 0); B.group.add(l); emLights.push(l); }
  B.updaters.push((dt, t) => emLights.forEach((l, i) => l.intensity = 8 + Math.sin(t * 2 + i * 2) * 1.5));
  // 수문 두 개 (비에 맞춰 여는 곳)
  const gate = (x, label) => { const g = new THREE.Group(); g.position.set(x, 0, 0); B.group.add(g);
    for (const z of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), M(0x455a64, { metalness: 0.6 })); p.position.set(0, 0.6, z); g.add(p); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 3.4), M(0x455a64, { metalness: 0.6 })); top.position.set(0, 2.4, 0); g.add(top);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 2.8), M(0x8d6e63, { metalness: 0.5, roughness: 0.6 })); plate.position.set(0, -0.2, 0); g.add(plate);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 8, 20), M(0xd32f2f, { metalness: 0.4 })); wheel.position.set(0, 2.85, 0); wheel.rotation.y = Math.PI / 2; g.add(wheel);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: textTexture([{ t: label, size: 60, color: '#ffeb3b' }], { w: 512, h: 180, bg: '#212121' }), toneMapped: false })); sign.position.set(-0.22, 1.9, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
    return { g, plate, wheel }; };
  const gA = gate(-2, '수문 A'), gB = gate(4, '수문 B');
  // 헬리오스 단말 (벽)
  B.box(1.2, 1.6, 0.25, M(0x263238, { metalness: 0.5 }), 6.5, 0.2, 3.55); B.sign([{ t: 'HELIOS', size: 56, color: '#4fc3f7' }, { t: '전력 배분 관리 단말', size: 30, weight: 500 }], 0.9, 0.6, 6.5, 1.3, 3.4, Math.PI, { w: 512, h: 300, bg: '#06121c' });
  // 벽 표지 · 낙서 · 수위 표시판 · 노동조합 포스터 · 녹슨 펌프 · 깎인 콘크리트
  B.sign([{ t: '수위 표시', size: 40, color: '#fff' }, { t: '경고 3 : 위험 5', size: 34, weight: 500, color: '#ffeb3b' }], 0.8, 1.0, -12, 1.3, -3.72, 0, { w: 400, h: 500, bg: '#0d47a1' });
  B.sign([{ t: '"우리가 멈추면 도시도 멈춘다"', size: 40, color: '#fff' }, { t: '— 하수도 노동조합 (2051)', size: 28, weight: 500, color: '#ffccbc' }], 2.4, 1.0, -4, 1.6, 3.72, Math.PI, { w: 900, h: 380, bg: '#5d4037' });
  B.sign([{ t: '작업 일지', size: 40, color: '#212121' }, { t: '2061.07.14 펌프 점검', size: 26, weight: 500, color: '#424242' }, { t: '출처: 시설관리팀 기록', size: 22, weight: 400, color: '#616161' }], 0.9, 0.9, 15, 1.4, -3.72, 0, { w: 420, h: 420, bg: '#fff8e1', fg: '#212121' });
  B.box(1.2, 1.0, 1.0, rustP, 17.5, -0.05, -3.1, { collide: true });
  B.plane(2.6, 1.8, M(0xffffff, { map: canvasTex(256, 180, (g, w, h) => { g.fillStyle = '#6d7275'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,30,30,${rnd(0.2, 0.6)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(h * 0.4, h), rnd(6, 26), rnd(3, 10), 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(200,220,210,.3)'; g.fillRect(0, h * 0.85, w, h * 0.15); }), roughness: 1 }), -17, 1.0, 3.74, Math.PI);
  // 비상 식량 상자 · 끝은 막힌 쇠창살 (갈 수 없는 곳)
  B.prop('Box_A', -14, 3.0, { hgt: 0.5, collide: true }); B.prop('Box_B', -13.3, 3.2, { hgt: 0.4, collide: true });
  for (const x of [-L / 2 + 0.3, L / 2 - 0.3]) for (let z = -3.6; z <= 3.6; z += 0.35) B.box(0.05, 4.2, 0.05, pipeM, x, -1.8, z);
  // 물 차오름: 0~1
  let level = 0; const setLevel = k => { level = k; };
  B.updaters.push((dt, t) => { water.position.y = -0.95 + level * 0.7 + Math.sin(t * 1.3) * 0.02; const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.8 + t * 2) * 0.03); p.needsUpdate = true; });
  Object.assign(B.points, { spawn: V(-20, 0, -2.6), bitty: V(-19, 0, -1.9), level: V(-12, 0, -2.4), unionPoster: V(-4, 0, 2.6), log: V(15, 0, -2.4), pump: V(17.5, 0, -2.0), eroded: V(-17, 0, 2.4), food: V(-13.6, 0, 2.0), gateA: V(-2, 0, -2.4), gateB: V(4, 0, -2.4), helios: V(6.5, 0, 2.6), exit: V(20, 0, 2.6), center: V(0, 0, -2.6) });
  return B.finish({ ambience: 'drip', music: 'drain', bounds: [-23.4, 23.4, -3.4, 3.4], ceiling: 3.6, background: new THREE.Color(0x0b0f10), fog: new THREE.Fog(0x0e1416, 6, 34), portraitBg: new THREE.Color(0x1a2224), envIntensity: 0.25, exposure: 1.05, setLevel, gateA: gA, gateB: gB, surface: 'c' });
}
