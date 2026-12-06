// 7장 장소: 하람 타워 화재 현장 폐허 (폭풍이 지난 아침) — 걷기만 하는 구간 + 조사 현장
// 기준 좌표: 입구(서쪽 x=-29) → 가운데 걷는 길(z≈0, 폭 3 m 이상 비움) → 탑 그루터기와 저장소 자리(x≈4) → 추모비(x≈14)
// 벽·잔해의 충돌 상자는 보이는 덩어리와 같은 크기로 둔다 (걷는 길은 막지 않음)
import { THREE } from './engine.js';
import { loadProps, loadPack } from './props.js';
import { Builder, M, canvasTex } from './maps.js';
import { skyDome, skylineRing } from './street.js';
import { planter } from './deco.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

// 그을린 콘크리트: 아래쪽이 검게 탄 자국, 빗물 줄, 갈라짐
function charredTex(seed = 0) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${60 + Math.random() * 60},${58 + Math.random() * 55},${55 + Math.random() * 50},${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4); }
    const soot = g.createLinearGradient(0, h, 0, h * 0.15); soot.addColorStop(0, 'rgba(20,18,16,.92)'); soot.addColorStop(0.45, 'rgba(30,26,22,.55)'); soot.addColorStop(1, 'rgba(30,26,22,0)'); g.fillStyle = soot; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 5; k++) { const x = (k * 97 + seed * 31) % w; const fl = g.createLinearGradient(0, h, 0, h * 0.05); fl.addColorStop(0, 'rgba(10,8,6,.85)'); fl.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = fl; g.beginPath(); g.moveTo(x - 50, h); g.quadraticCurveTo(x - 10, h * 0.4, x + 5, h * 0.08); g.quadraticCurveTo(x + 20, h * 0.45, x + 60, h); g.fill(); }
    g.strokeStyle = 'rgba(25,22,20,.6)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = Math.random() * w, y = Math.random() * h * 0.6; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += rnd(-18, 18); y += rnd(10, 26); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 14; i++) { const x = Math.random() * w; g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, 0, 3, h * rnd(0.3, 0.8)); }
  });
}
function groundTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5d5a52'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const c = 70 + Math.random() * 50; g.fillStyle = `rgba(${c},${c - 4},${c - 10},${Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    // 그을음 얼룩과 젖은 웅덩이 자국
    for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h, r = rnd(30, 120); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() < 0.5 ? '18,16,14' : '40,46,50'},.55)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // 갈라진 슬래브 줄눈
    g.strokeStyle = 'rgba(30,28,25,.55)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x + rnd(-6, 6), 0); g.lineTo(x + rnd(-6, 6), h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y + rnd(-6, 6)); g.lineTo(w, y + rnd(-6, 6)); g.stroke(); }
  }, [6, 4]);
}
function grassTex() {
  return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4f6b3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { g.fillStyle = `hsla(${80 + Math.random() * 30},${35 + Math.random() * 20}%,${22 + Math.random() * 22}%,.7)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3 + Math.random() * 4); } }, [10, 6]);
}

export async function buildRuins() {
  await loadProps(); await Promise.all([loadPack('ruins'), loadPack('skyline')]);
  const B = new Builder();
  // 폭풍이 지난 아침: 낮은 햇빛, 옅은 안개
  B.light(0xdfe8f0, 0x5b5d55, 1.0, 0xffe2b8, 2.2, V(-26, 18, 14), V(0, 0, 0), 34);
  const sky = skyDome('day', { sunDir: V(-0.75, 0.32, 0.45) }); B.group.add(sky); B.updaters.push(sky.userData.update);
  B.group.add(skylineRing('day', { radius: 110, height: 58 }));
  // 땅: 둘레 풀밭 + 가운데 그을린 콘크리트 슬래브
  B.plane(140, 100, M(0xffffff, { map: grassTex(), roughness: 1 }), 0, -0.02, 0, 0, -Math.PI / 2);
  B.plane(64, 34, M(0xffffff, { map: groundTex(), roughness: 0.92 }), 0, 0, 0, 0, -Math.PI / 2);
  // 웅덩이 (하늘을 비춤)
  const pud = new THREE.MeshStandardMaterial({ color: 0x55626c, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.75 });
  for (const [x, z, r] of [[-20, 1.2, 1.4], [-11, -1.6, 1.1], [-3, 1.8, 1.6], [6, -0.8, 1.2], [10, 2.6, 0.9], [-24, -4, 1.0]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), pud); m.rotation.x = -Math.PI / 2; m.scale.set(1, rnd(0.55, 0.9), 1); m.position.set(x, 0.012, z); B.group.add(m); }

  const conc = (seed) => M(0xffffff, { map: charredTex(seed), roughness: 0.95 });
  const C1 = conc(1), C2 = conc(2), C3 = conc(3);
  const rebarM = M(0x6d4c3d, { metalness: 0.4, roughness: 0.7 });
  // 부서진 벽 한 조각: 위쪽이 들쭉날쭉 (계단처럼 깨진 실루엣), 충돌은 몸통 상자 그대로
  const brokenWall = (x, z, len, hMax, ry, mat) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.group.add(g);
    const n = Math.max(3, Math.round(len / 1.1)), seg = len / n;
    for (let i = 0; i < n; i++) { const hh = Math.max(0.6, hMax * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + x))) * rnd(0.7, 1)); const m = new THREE.Mesh(new THREE.BoxGeometry(seg + 0.02, hh, 0.32), mat); m.position.set(-len / 2 + seg * (i + 0.5), hh / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m);
      if (Math.random() < 0.55) for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, rnd(0.4, 1.1), 5), rebarM); r.position.set(-len / 2 + seg * (i + rnd(0.2, 0.8)), hh + 0.3, rnd(-0.08, 0.08)); r.rotation.set(rnd(-0.5, 0.5), 0, rnd(-0.6, 0.6)); g.add(r); } }
    // 충돌: 회전된 벽의 바깥 상자
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hx = (len * c + 0.32 * s) / 2, hz = (len * s + 0.32 * c) / 2; B.colliders.push([x - hx, x + hx, z - hz, z + hz]);
    return g;
  };
  // 북쪽·남쪽 벽 줄 (걷는 길 z∈[-2.2, 2.2]은 비움)
  brokenWall(-18, -6.5, 9, 3.2, 0, C1); brokenWall(-7.5, -7.2, 7, 4.2, 0.06, C2); brokenWall(-21, 6.4, 6, 2.4, 0, C3); brokenWall(-9, 6.8, 5, 2.0, -0.1, C1);
  brokenWall(-26.5, -3.6, 4, 1.6, Math.PI / 2, C2); brokenWall(-26.5, 4.2, 3.5, 1.4, Math.PI / 2, C3);
  // 하람 타워 그루터기: 가운데 남은 기둥들과 무너진 층 (멀리서 보이는 계단식 실루엣)
  const tower = new THREE.Group(); tower.position.set(4, 0, -9.5); B.group.add(tower);
  const slab = (w, d, y, mat, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), mat); m.position.y = y; m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; tower.add(m); return m; };
  for (const [px, pz, hh] of [[-5, -2, 9.5], [-1.7, -2, 7.2], [1.7, -2, 11.5], [5, -2, 6], [-5, 1.6, 4.2], [5, 1.6, 3.4]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, hh, 0.7), C2); c.position.set(px, hh / 2, pz); c.castShadow = true; tower.add(c); for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5), rebarM); r.position.set(px + rnd(-0.25, 0.25), hh + 0.5, pz + rnd(-0.25, 0.25)); r.rotation.set(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)); tower.add(r); } }
  slab(11, 4.4, 3.4, C1); slab(7, 4.4, 6.6, C3, 0, 0.12).position.x = -1.4; slab(4.2, 4.4, 9.4, C2, 0.05, -0.18).position.x = 1.2;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 0.3), C3); backWall.position.set(0, 1.7, -2.3); backWall.castShadow = true; tower.add(backWall);
  // 창틀 구멍 (검은 사각) — 위층 창
  for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), M(0x15110e, { roughness: 1 })); w.position.set(-4 + i * 2, 5.2, -1.83); tower.add(w); }
  B.colliders.push([4 - 5.6, 4 + 5.6, -9.5 - 2.5, -9.5 + 2.0]);

  // 배터리 저장소 자리: 쓰러진 원기둥 탱크(그을림), 떨어진 원뿔 지붕 조각, 구 물탱크
  const tankM = M(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#7d8a90'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 3); } const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(15,12,10,0)'); s.addColorStop(0.45, 'rgba(15,12,10,.85)'); s.addColorStop(0.7, 'rgba(60,30,15,.6)'); s.addColorStop(1, 'rgba(15,12,10,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b923'; g.fillRect(40, 100, 120, 26); g.fillStyle = '#222'; g.font = 'bold 20px sans-serif'; g.fillText('NEXUS B-07', 46, 120); }), roughness: 0.6, metalness: 0.45 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.2, 32), tankM); tank.rotation.z = Math.PI / 2; tank.rotation.y = 0.35; tank.position.set(4.5, 1.25, -4.4); tank.castShadow = tank.receiveShadow = true; B.group.add(tank);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.12, 32), M(0x2c2826, { metalness: 0.5, roughness: 0.6 })); cap.rotation.copy(tank.rotation); cap.position.set(4.5 + Math.cos(0.35) * 2.1, 1.25, -4.4 - Math.sin(0.35) * 2.1); B.group.add(cap);
  B.colliders.push([2.4, 6.6, -5.7, -3.1]);
  const standTank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.2, 32), tankM); standTank.position.set(8.4, 1.6, -6.4); standTank.castShadow = true; B.group.add(standTank); B.colliders.push([7.2, 9.6, -7.6, -5.2]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.2, 32), M(0x5d4f47, { roughness: 0.8, metalness: 0.3 })); roof.position.set(0.8, 0.55, -5.0); roof.rotation.set(0.4, 0, 1.9); roof.castShadow = true; B.group.add(roof); B.colliders.push([-0.3, 1.9, -6.1, -3.9]);
  const sph = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 20), M(0x9aa5ab, { roughness: 0.45, metalness: 0.5 })); sph.position.set(11.5, 0.9, -6.8); sph.castShadow = true; B.group.add(sph); B.colliders.push([10.5, 12.5, -7.8, -5.8]);
  // 안전 띠 (노란 줄) 둘레
  const tapeM = new THREE.MeshBasicMaterial({ map: canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 20px sans-serif'; g.fillText('출입 금지 · 화재 조사 중', 6, 23); }, [6, 1]), side: THREE.DoubleSide });
  for (const [x0, z0, x1, z1] of [[-1, -3, 13, -3], [13, -3, 13, -8], [-1, -3, -1, -8]]) { const L = Math.hypot(x1 - x0, z1 - z0); const t = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.12), tapeM); t.position.set((x0 + x1) / 2, 0.95, (z0 + z1) / 2); t.rotation.y = -Math.atan2(z1 - z0, x1 - x0); B.group.add(t); for (const [px, pz] of [[x0, z0], [x1, z1]]) B.cyl(0.04, 0.04, 1.0, M(0xe65100), px, 0, pz, 8); }

  // 잔해: 그을린 콘크리트 덩어리 더미 (충돌은 더미 둘레 상자)
  const rubble = (x, z, rad, n, mats) => {
    for (let i = 0; i < n; i++) { const w = rnd(0.35, 1.1), hh = rnd(0.2, 0.6), dd = rnd(0.3, 0.9); const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, dd), mats[i % mats.length]); const a = rnd(0, Math.PI * 2), r = rnd(0, rad); m.position.set(x + Math.cos(a) * r, hh / 2 + (r < rad * 0.4 ? rnd(0, 0.35) : 0), z + Math.sin(a) * r); m.rotation.set(rnd(-0.4, 0.4), rnd(0, 3), rnd(-0.4, 0.4)); m.castShadow = m.receiveShadow = true; B.group.add(m);
      if (Math.random() < 0.3) { const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, rnd(0.6, 1.4), 5), rebarM); rb.position.set(m.position.x, 0.5, m.position.z); rb.rotation.set(rnd(-1, 1), 0, rnd(-1, 1)); B.group.add(rb); } }
    B.colliders.push([x - rad * 0.8, x + rad * 0.8, z - rad * 0.8, z + rad * 0.8]);
  };
  rubble(-14, -4.4, 1.6, 14, [C1, C2]); rubble(-2.6, 4.4, 1.3, 10, [C3, C1]); rubble(-15.6, 4.6, 1.2, 9, [C2]); rubble(-6, -4.4, 1.4, 12, [C1, C3]); rubble(16.5, -6.5, 1.5, 12, [C2, C3]); rubble(-23, -5.0, 1.2, 9, [C1]);
  for (const [n, x, z, s, ry] of [['rock_small', -12.5, 3.6, 0.6, 1], ['rock_small', 1.5, 3.4, 0.5, 2], ['stump', -17.5, 3.2, 0.6, 0]])
    B.prop(n, x, z, { hgt: s, ry, collide: true, tint: 0x6b6660 });
  // 다시 자라는 것들: 그을린 나무 옆 새 풀·꽃
  for (const [x, z] of [[-19, -9.5], [18, 9.5], [-28, 9]]) B.prop('tree_dark', x, z, { hgt: rnd(5, 6.5), ry: rnd(0, 6), collide: true, tint: 0x5f7356 });
  for (const [x, z] of [[-12, -9.8], [22, -10], [24, 8], [-30, -10], [26, -2]]) B.prop('tree_oak', x, z, { hgt: rnd(5.5, 7), ry: rnd(0, 6), tint: 0x8aa27a });
  for (const [x, z] of [[-20, 3.2], [-10.5, -3.4], [-1, 3.2], [7.5, 3.4], [-24, -2.8], [12, -2.4]]) B.prop('bush', x, z, { hgt: rnd(0.4, 0.7), ry: rnd(0, 6), tint: 0x7f9c6e });
  for (const [x, z] of [[-19.5, 2.8], [-9.8, -3.0], [-0.4, 2.8], [13.2, 3.4], [15.6, 3.2], [14.4, 4.2], [12.8, 1.0]]) B.prop('flower_red', x, z, { hgt: 0.35, ry: rnd(0, 6) });
  // 둘레 울타리
  for (let x = -30; x <= 30; x += 4) { B.prop('fence', x, -15.5, { hgt: 1.2 }); B.prop('fence', x, 15.5, { hgt: 1.2 }); }
  B.colliders.push([-40, 40, -17, -15.2], [-40, 40, 15.2, 17]);
  // 넥서스 안내문 (울타리에 세운 큰 안내판 — 7장 문항 c7q2 자리)
  {
    const tex = canvasTex(1024, 640, (g, w, h) => {
      g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0d2a4a'; g.fillRect(0, 0, w, 150);
      g.fillStyle = '#4fc3f7'; g.fillRect(0, 150, w, 10);
      g.fillStyle = '#fff'; g.font = '900 78px "Noto Sans KR",sans-serif'; g.textBaseline = 'middle'; g.fillText('NEXUS', 48, 78);
      g.font = '700 44px "Noto Sans KR",sans-serif'; g.fillStyle = '#b3e5fc'; g.fillText('안내문', 330, 82);
      const L = ['오늘의 미션은 안전 체크입니다', '리셋 스케줄을 확인하세요', '고객 케어 센터로 문의하세요', '세이프티 존 밖으로 나가지 마세요'];
      g.fillStyle = '#1d2a36'; g.font = '700 50px "Noto Sans KR",sans-serif';
      L.forEach((t, i) => { g.fillStyle = '#ff7043'; g.fillRect(48, 222 + i * 100, 14, 44); g.fillStyle = '#1d2a36'; g.fillText(t, 84, 246 + i * 100); });
      g.fillStyle = 'rgba(120,70,20,.18)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 2 + Math.random() * 8);
      g.fillStyle = '#c62828'; g.font = '800 34px "Noto Sans KR",sans-serif'; g.fillText('출입 통제 구역 · 넥서스 리스크 매니지먼트 팀', 48, 610);
    });
    const post = M(0x37474f, { metalness: 0.5, roughness: 0.5 });
    B.box(0.12, 2.6, 0.12, post, -7.3, 0, -15.1); B.box(0.12, 2.6, 0.12, post, -4.7, 0, -15.1);
    B.box(2.8, 1.8, 0.08, M(0x263238), -6, 0.75, -15.14);
    B.plane(2.68, 1.68, M(0xffffff, { map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }), -6, 1.65, -15.09);
  }

  // 추모 자리: 오벨리스크 + 꽃 + 사진·쪽지
  const mem = V(15.5, 0, 0.4);
  B.prop('obelisk', mem.x + 1.6, mem.z, { hgt: 2.6, collide: true });
  B.box(3.4, 0.25, 2.4, M(0x8d8a84, { roughness: 0.9 }), mem.x + 1.4, 0, mem.z);
  for (let i = 0; i < 9; i++) B.prop('flower_red', mem.x + 0.5 + rnd(-0.3, 0.6), mem.z + rnd(-0.9, 0.9), { hgt: 0.3, y: 0.25, ry: rnd(0, 6) });
  const note = canvasTex(256, 200, (g, w, h) => { g.fillStyle = '#fff8e1'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d4037'; g.font = 'bold 22px "Noto Sans KR",sans-serif'; g.fillText('9년 전 오늘을', 30, 60); g.fillText('잊지 않을게요', 30, 96); g.font = '18px "Noto Sans KR",sans-serif'; g.fillText('— 하람 타워 이웃들', 40, 150); });
  const card = B.plane(0.6, 0.47, M(0xffffff, { map: note }), mem.x + 0.55, 0.62, mem.z - 0.4, -Math.PI / 2); card.rotation.x = -0.6;
  const candleM = new THREE.MeshBasicMaterial({ color: 0xffc66b });
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8), M(0xfff3e0)); c.position.set(mem.x + 0.4 + i * 0.18, 0.31, mem.z + 0.55); B.group.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), candleM); f.position.set(c.position.x, 0.4, c.position.z); B.group.add(f); }

  // 조사 현장: 천막·탁자·도면, 소방차, 굴착기
  B.prop('tent', -4.5, 9.2, { hgt: 2.6, ry: Math.PI, collide: true, tint: 0xa8c4e0 });
  B.box(1.8, 0.78, 0.8, M(0x6d5b4b, { roughness: 0.8 }), -4.5, 0, 7.4, { collide: true });
  const bp = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#1d4e89'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 60); g.lineTo(80, 250); g.ellipse(150, 250, 70, 18, 0, Math.PI, 0, true); g.closePath(); g.stroke(); g.strokeRect(300, 120, 140, 130); g.beginPath(); g.ellipse(370, 120, 70, 16, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('배터리 저장소 B동 도면', 20, 30); g.font = '16px sans-serif'; g.fillText('원뿔 지붕', 100, 300); g.fillText('원기둥 탱크', 320, 300); });
  B.plane(1.5, 0.94, M(0xffffff, { map: bp, roughness: 0.8 }), -4.5, 0.795, 7.4, 0, -Math.PI / 2);
  B.prop('firetruck', -14, 10.6, { hgt: 2.8, ry: Math.PI / 2 + 0.2, collide: true });
  B.prop('digger', 21, -9.4, { hgt: 3.2, ry: -2.4, collide: true });
  // 둘레 이웃 건물 (멀리, 젖은 아침 빛)
  for (const [n, x, z, ry, s] of [['building_b', -34, -24, 0.2, 10], ['building_g', -14, -26, 0, 12], ['building_a', 12, -27, -0.1, 11], ['building_h', 30, -24, -0.3, 10], ['building_d', -32, 25, Math.PI, 10], ['building_f', 30, 26, Math.PI + 0.2, 12], ['building_c', 0, 27, Math.PI, 7]])
    B.prop(n, x, z, { hgt: s, ry });

  Object.assign(B.points, {
    spawn: V(-29, 0, 0), walk1: V(-18, 0, 0.2), walk2: V(-6, 0, -0.2), walk3: V(4, 0, 0.6),
    tankSite: V(4.4, 0, -2.4), tankLook: V(4.5, 1.2, -4.4), memorial: V(14.2, 0, 0.4), memLook: V(17.1, 1.4, 0.4),
    investigator: V(1.5, 0, 6.2), firefighter: V(-11.6, 0, 8.0), technician: V(8.4, 0, -3.6), researcher: V(11.6, 0, -1.8), blueprint: V(-4.5, 0, 6.4), tableLook: V(-4.5, 0.8, 7.4),
    tony: V(12.6, 0, 2.2), olivia: V(13.0, 0, -0.9), bitty: V(11.2, 0, 1.4), center: V(0, 0, 0),
  });
  return B.finish({ ambience: 'morning', music: 'ruins', bounds: [-30, 30, -15, 15], background: new THREE.Color(0xc9d6e0), fog: new THREE.Fog(0xc9d6e0, 30, 120), portraitBg: new THREE.Color(0x46525c), envIntensity: 0.6, exposure: 1.0 });
}
