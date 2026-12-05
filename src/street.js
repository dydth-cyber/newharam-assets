// 거리 꾸밈: 하늘(그러데이션·구름·해·별), 도로·인도 질감, 자동차, 넥서스 수거 트럭
import { THREE, QUALITY } from './engine.js';
import { PROPS } from './props.js';

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, { color = true, repeat = [1, 1] } = {}) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const rnd = (a, b) => a + Math.random() * (b - a);

/* ================= 하늘 ================= */
const SKY = {
  day: { top: 0x4a78a6, mid: 0x86a9c6, horizon: 0xa9c1d3, sun: 0xfff1d6, sunI: 1.0, cloud: 0.5, cloudCol: 0xf4f1ec, stars: 0 },
  heat: { top: 0x7d9fbc, mid: 0xb9c3c4, horizon: 0xd9c7a8, sun: 0xfff0c8, sunI: 1.4, cloud: 0.25, cloudCol: 0xf2e6d2, stars: 0 },
  evening: { top: 0x34466e, mid: 0x9a7f8c, horizon: 0xd89a74, sun: 0xffb36b, sunI: 1.3, cloud: 0.45, cloudCol: 0xf0a982, stars: 0 },
  night: { top: 0x03060f, mid: 0x0a1426, horizon: 0x141f33, sun: 0x000000, sunI: 0, cloud: 0.2, cloudCol: 0x1c2534, stars: 1 },
};
export function skyDome(preset = 'day', { sunDir = new THREE.Vector3(-0.3, 0.55, 0.5) } = {}) {
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
    sunCol: { value: new THREE.Color() }, sunI: { value: 1 }, sunDir: { value: sunDir.clone().normalize() },
    cloud: { value: 0.5 }, cloudCol: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }`,
    fragmentShader: `
      uniform vec3 top, mid, horizon, sunCol, cloudCol, sunDir; uniform float sunI, cloud, stars, time; varying vec3 vDir;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*n2(p); p*=2.03; a*=0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        vec3 col = y < 0.0 ? horizon : (y < 0.22 ? mix(horizon, mid, smoothstep(0.0, 0.22, y)) : mix(mid, top, smoothstep(0.22, 0.8, y)));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunCol * sunI * (pow(s, 900.0) * 6.0 + pow(s, 40.0) * 0.35 + pow(s, 6.0) * 0.12);
        if (y > 0.0) {
          vec2 uv = d.xz / (y + 0.18) * 1.6 + vec2(time * 0.004, time * 0.0015);
          float n = fbm(uv) * 0.75 + fbm(uv * 3.1 + 7.0) * 0.25;
          float c = smoothstep(1.0 - cloud, 1.0 - cloud + 0.28, n) * smoothstep(0.02, 0.2, y);
          vec3 cc = cloudCol * (0.82 + 0.25 * smoothstep(0.4, 0.9, n)) + sunCol * sunI * pow(s, 8.0) * 0.25;
          col = mix(col, cc, c * 0.9);
          if (stars > 0.0) { vec2 g = d.xz / (y + 0.35) * 160.0; vec2 id = floor(g); float r = h21(id); float tw = 0.6 + 0.4 * sin(time * 2.0 + r * 40.0);
            float st = step(0.985, r) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * tw * smoothstep(0.05, 0.3, y) * (1.0 - c);
            col += vec3(0.9, 0.95, 1.0) * st * stars * 1.6; }
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  // 카메라를 따라다녀 하늘이 잘리지 않게
  m.onBeforeRender = (r, s, cam) => { m.matrixWorld.makeTranslation(cam.position.x, cam.position.y, cam.position.z); };
  const set = name => { const p = SKY[name] || SKY.day; u.top.value.set(p.top); u.mid.value.set(p.mid); u.horizon.value.set(p.horizon); u.sunCol.value.set(p.sun); u.sunI.value = p.sunI; u.cloud.value = p.cloud; u.cloudCol.value.set(p.cloudCol); u.stars.value = p.stars; m.userData.horizon = u.horizon.value; };
  set(preset);
  m.userData.set = set; m.userData.update = (dt, t) => { u.time.value = t; };
  return m;
}

/* ================= 도로·인도 질감 ================= */
// 도로 한 장 = 길이 16m × 폭 8m (가운데 노란 겹실선, 가장자리 흰 실선, 바퀴 자국, 금, 덧씌운 자국)
export function roadMaterials({ lanes = true, lengthM = 16, widthM = 8, ppm = 64 } = {}) {
  const W = lengthM * ppm, H = widthM * ppm;
  const bumpC = canvas(W, H, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); });
  const bg = bumpC.getContext('2d');
  const colC = canvas(W, H, (g) => {
    g.fillStyle = '#45484c'; g.fillRect(0, 0, W, H);
    // 큰 얼룩 (색 차이)
    for (let i = 0; i < 40; i++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(40, 220); const gr = g.createRadialGradient(x, y, 0, x, y, r); const l = Math.random() < 0.5; gr.addColorStop(0, l ? 'rgba(120,120,115,.10)' : 'rgba(20,20,22,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // 덧씌운 자국 (사각형으로 짙은 아스팔트)
    for (let i = 0; i < 3; i++) { const x = rnd(0, W - 200), y = rnd(20, H - 120), w = rnd(80, 260), h = rnd(50, 120); g.fillStyle = 'rgba(25,26,28,.55)'; g.fillRect(x, y, w, h); bg.strokeStyle = '#6a6a6a'; bg.lineWidth = 2; bg.strokeRect(x, y, w, h); }
    // 골재 알갱이
    for (let i = 0; i < W * H / 9; i++) { const v = Math.random(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${rnd(0.05, 0.25)})` : `rgba(200,200,195,${rnd(0.04, 0.16)})`; const s = Math.random() < 0.9 ? 1 : 2; g.fillRect(Math.random() * W, Math.random() * H, s, s); }
    if (lanes) {
      // 바퀴 자국: 차선 가운데 양옆이 밝게 닳고, 가운데는 기름 얼룩
      for (const lc of [H * 0.25, H * 0.75]) {
        for (const off of [-0.8, 0.8]) { const y = lc + off * ppm; const gr = g.createLinearGradient(0, y - 22, 0, y + 22); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(170,170,165,.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y - 22, W, 44); }
        for (let i = 0; i < 14; i++) { const x = rnd(0, W), r = rnd(10, 40); const gr = g.createRadialGradient(x, lc, 0, x, lc, r); gr.addColorStop(0, 'rgba(10,10,12,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, lc + rnd(-8, 8), r * 1.8, r, 0, 0, 7); g.fill(); }
      }
      // 차선 (닳은 칠)
      const paint = (y, h, col, dash = null) => {
        for (let x = 0; x < W; x += 4) {
          if (dash && (x % dash[0]) > dash[1]) continue;
          const wear = 0.55 + 0.45 * Math.random(); g.fillStyle = col.replace('A', (0.85 * wear).toFixed(2)); g.fillRect(x, y, 4, h);
        }
        for (let i = 0; i < W / 3; i++) { g.fillStyle = 'rgba(55,57,60,.7)'; g.fillRect(rnd(0, W), y + rnd(0, h), rnd(1, 4), rnd(1, 3)); }
        bg.fillStyle = '#9a9a9a'; bg.fillRect(0, y, W, h);
      };
      const lw = 0.15 * ppm;
      paint(H / 2 - lw - 6, lw, 'rgba(226,184,60,A)'); paint(H / 2 + 6, lw, 'rgba(226,184,60,A)');
      paint(0.25 * ppm, lw, 'rgba(235,235,230,A)'); paint(H - 0.25 * ppm - lw, lw, 'rgba(235,235,230,A)');
    }
    // 금 (가는 선이 갈라짐)
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      let x = rnd(0, W), y = rnd(0, H), a = rnd(0, 6.28); const n = rnd(8, 30) | 0;
      g.strokeStyle = 'rgba(15,15,17,.75)'; g.lineWidth = rnd(1, 2.2); g.beginPath(); g.moveTo(x, y); bg.strokeStyle = '#2a2a2a'; bg.lineWidth = 3; bg.beginPath(); bg.moveTo(x, y);
      for (let k = 0; k < n; k++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * rnd(4, 12); y += Math.sin(a) * rnd(4, 12); g.lineTo(x, y); bg.lineTo(x, y); if (Math.random() < 0.08) { g.moveTo(x, y); bg.moveTo(x, y); a += rnd(-1.4, 1.4); } }
      g.stroke(); bg.stroke();
    }
  });
  // 알갱이 요철
  for (let i = 0; i < W * H / 14; i++) { bg.fillStyle = Math.random() < 0.5 ? '#6e6e6e' : '#939393'; bg.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  const map = tex(colC), bump = tex(bumpC, { color: false });
  return { map, bump, lengthM, widthM };
}
// 보도블록 (사각 블록 엇갈려 깔기 + 노란 점자 블록)
export function pavingMaterial({ widthM = 3.4, tactileAt = 0.55, ppm = 96, lengthM = 4 } = {}) {
  const W = lengthM * ppm, H = widthM * ppm;
  const bumpC = canvas(W, H, g => { g.fillStyle = '#999'; g.fillRect(0, 0, W, H); }); const bg = bumpC.getContext('2d');
  const tones = ['#b7aaa0', '#c4b8ad', '#a99d94', '#bdb3aa', '#9e9590', '#c9beb2'];
  const c = canvas(W, H, g => {
    g.fillStyle = '#7d756f'; g.fillRect(0, 0, W, H);
    const bw = 0.2 * ppm, bh = 0.1 * ppm * 2;
    for (let row = 0, y = 0; y < H; row++, y += bh) for (let x = -(row % 2) * bw / 2; x < W; x += bw) {
      g.fillStyle = tones[Math.random() * tones.length | 0]; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(0,0,0,${rnd(0.03, 0.12)})`; g.fillRect(x + rnd(2, bw - 4), y + rnd(2, bh - 4), 2, 2); }
      bg.fillStyle = '#b0b0b0'; bg.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      if (Math.random() < 0.04) { g.fillStyle = 'rgba(40,30,25,.18)'; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3); }
    }
    // 점자 블록 (차도 쪽에서 tactileAt m)
    const ty = H - (tactileAt + 0.3) * ppm;
    g.fillStyle = '#e0b43a'; g.fillRect(0, ty, W, 0.3 * ppm); bg.fillStyle = '#999'; bg.fillRect(0, ty, W, 0.3 * ppm);
    for (let x = 6; x < W; x += 0.075 * ppm * 1.6) for (let y = ty + 6; y < ty + 0.3 * ppm - 4; y += 0.075 * ppm * 1.6) { g.fillStyle = '#c99a22'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); bg.fillStyle = '#e0e0e0'; bg.beginPath(); bg.arc(x, y, 3.2, 0, 7); bg.fill(); }
    for (let x = 0; x < W; x += 0.3 * ppm) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, ty, 2, 0.3 * ppm); }
    // 얼룩 몇 개
    for (let i = 0; i < 8; i++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(20, 60); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(50,40,30,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  return { map: tex(c), bump: tex(bumpC, { color: false }), lengthM, widthM };
}
// 맨홀·빗물받이·횡단보도
export function streetDetails(group, { manholes = [], drains = [], crosswalks = [] } = {}) {
  const mh = tex(canvas(256, 256, g => {
    g.fillStyle = '#3a3b3d'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.strokeStyle = '#575a5e'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
    g.lineWidth = 6; for (let r = 30; r < 104; r += 18) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 12; a++) { g.save(); g.translate(128, 128); g.rotate(a * Math.PI / 6); g.fillStyle = '#575a5e'; g.fillRect(-3, 20, 6, 86); g.restore(); }
    g.fillStyle = '#6b6e72'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('하수', 128, 138);
  }));
  const mhMat = new THREE.MeshStandardMaterial({ map: mh, metalness: 0.6, roughness: 0.45, transparent: true, alphaTest: 0.5 });
  for (const [x, z] of manholes) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), mhMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z); m.receiveShadow = true; group.add(m); }
  const gr = tex(canvas(128, 64, g => { g.fillStyle = '#2b2c2e'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#0c0c0d'; for (let x = 8; x < 124; x += 12) g.fillRect(x, 8, 6, 48); g.strokeStyle = '#4a4c50'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 60); }));
  const grMat = new THREE.MeshStandardMaterial({ map: gr, metalness: 0.5, roughness: 0.5 });
  for (const [x, z] of drains) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), grMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z); group.add(m); }
  const cw = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.8, transparent: true, opacity: 0.9 });
  for (const { x, z0, z1, w = 3 } of crosswalks) for (let z = z0; z < z1; z += 0.9) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.45), cw); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.005, z + 0.225); m.receiveShadow = true; group.add(m); }
}

/* ================= 자동차 (Quaternius Realistic Car Pack, CC0) ================= */
const BODY = new Set(['Blue', 'LightBlue', 'White', 'Orange', 'DarkOrange', 'Yellow', 'Material.007']);
export function car(B, name, x, z, { ry = 0, color = null, len = 4.4, collide = true } = {}) {
  const t = PROPS[name]; if (!t) { console.warn('차 없음', name); return null; }
  let o = t.clone(true);
  o.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = QUALITY.shadows; m.receiveShadow = true;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(mt => {
      const n = mt.name; const c = mt.clone();
      if (n === 'Windows') { c.color.set(0x2a3c4c); c.metalness = 0.85; c.roughness = 0.12; c.envMapIntensity = 1.2; }
      else if (BODY.has(n)) { if (color != null) { c.color.set(color); c.map = null; } c.metalness = 0.35; c.roughness = 0.32; c.envMapIntensity = 1.0; }
      else if (n === 'Grey') { c.metalness = 0.7; c.roughness = 0.35; }
      else if (n === 'Black') { c.roughness = 0.85; }
      else if (n === 'Headlights') { c.color.set(0xfff4dc); c.emissive = new THREE.Color(0x8a7a5a); c.emissiveIntensity = 0.4; }
      else if (n === 'TailLights') { c.emissive = new THREE.Color(0x5a0806); c.emissiveIntensity = 0.6; }
      return c;
    });
    m.material = Array.isArray(m.material) ? mats : mats[0];
  });
  // 원래 모델의 회전(눕힘 보정)은 그대로 두고, 바깥 묶음을 돌려서 세로로 꽂히지 않게
  const inner = o; const wrap = new THREE.Group(); wrap.add(inner);
  { inner.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(inner), sz = bb.getSize(new THREE.Vector3());
    if (sz.y > Math.max(sz.x, sz.z)) inner.rotation.x += -Math.PI / 2; // 혹시 서 있으면 눕히기
    inner.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(inner), s2 = b2.getSize(new THREE.Vector3());
    if (s2.x > s2.z) inner.rotation.y += Math.PI / 2;
    inner.updateMatrixWorld(true); const b3 = new THREE.Box3().setFromObject(inner), s3 = b3.getSize(new THREE.Vector3()), c3 = b3.getCenter(new THREE.Vector3());
    const k = len / s3.z; inner.position.sub(new THREE.Vector3(c3.x, b3.min.y, c3.z)); const sc = new THREE.Group(); sc.add(inner); sc.scale.setScalar(k); wrap.add(sc); }
  o = wrap; o.rotation.y = ry; o.position.set(x, 0, z);
  B.group.add(o); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o); o.userData.box = b;
  if (collide) B.colliders.push([b.min.x + 0.1, b.max.x - 0.1, b.min.z + 0.1, b.max.z - 0.1]);
  // 차 아래 그림자 얼룩 (그림자가 꺼진 휴대폰에서도 땅에 붙어 보이게)
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), SHADOW_MAT); sh.rotation.x = -Math.PI / 2; sh.rotation.z = -ry; sh.scale.set(len * 0.5, len * 1.05, 1); sh.position.set(x, 0.004, z); B.group.add(sh);
  return o;
}
const SHADOW_MAT = new THREE.MeshBasicMaterial({ userData: { keep: true }, transparent: true, depthWrite: false, map: tex(canvas(64, 128, g => { const gr = g.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.scale(1, 2); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.restore(); g.fillStyle = 'rgba(0,0,0,0)'; })) });

/* ================= 넥서스 수거 트럭 (직접 모델링) ================= */
// 길이 방향 = z (앞이 +z), 길이 약 6.4m, 폭 2.3m
export function nexusTruck(B, x, z, { ry = 0, collide = true, label = '넥서스 자원 수거' } = {}) {
  const T = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.35, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x262b31, roughness: 0.6, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f1c28, roughness: 0.06, metalness: 0.9, envMapIntensity: 1.3 });
  const teal = new THREE.MeshStandardMaterial({ color: 0x2bb3c0, emissive: 0x1aa6b5, emissiveIntensity: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, metalness: 0.9, roughness: 0.25 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9 });
  const add = (geo, mat, px, py, pz, rx = 0, rY = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, rY, rz); m.castShadow = QUALITY.shadows; m.receiveShadow = true; T.add(m); return m; };
  // 차대
  add(new THREE.BoxGeometry(1.9, 0.32, 6.1), dark, 0, 0.62, 0);
  // 운전석: 옆모습 윤곽을 밀어내기
  const sh = new THREE.Shape();
  sh.moveTo(1.95, 0.72); sh.lineTo(3.2, 0.72); sh.lineTo(3.22, 1.42); sh.quadraticCurveTo(3.2, 1.6, 3.05, 1.64); sh.lineTo(2.78, 2.58); sh.quadraticCurveTo(2.72, 2.68, 2.55, 2.68); sh.lineTo(1.95, 2.68); sh.lineTo(1.95, 0.72);
  const cabG = new THREE.ExtrudeGeometry(sh, { depth: 2.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 8 });
  cabG.rotateY(-Math.PI / 2); cabG.translate(1.08, 0, 0);
  add(cabG, white, 0, 0, 0);
  // 앞유리·옆유리
  const ws = add(new THREE.PlaneGeometry(2.0, 0.98), glass, 0, 2.11, 2.94, -Math.atan2(0.27, 0.94)); ws.position.z += 0.05;
  for (const s of [-1, 1]) { add(new THREE.PlaneGeometry(0.62, 0.66), glass, s * 1.15, 2.18, 2.42, 0, s * Math.PI / 2); add(new THREE.BoxGeometry(0.05, 0.05, 0.3), dark, s * 1.2, 2.0, 2.95); add(new THREE.BoxGeometry(0.06, 0.3, 0.18), dark, s * 1.33, 2.05, 3.05); }
  // 앞 범퍼·조명줄·전조등
  add(new THREE.BoxGeometry(2.3, 0.3, 0.25), dark, 0, 0.78, 3.28);
  add(new THREE.BoxGeometry(1.9, 0.05, 0.03), teal, 0, 1.36, 3.29);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.42, 0.14, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3da, emissiveIntensity: 0.8 }), s * 0.82, 1.18, 3.27);
  // 지붕 경광등
  add(new THREE.BoxGeometry(0.9, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: 0xffb300, emissive: 0xff8f00, emissiveIntensity: 0.6 }), 0, 2.79, 2.3);
  // 짐칸: 옆면에 로고 무늬
  const side = tex(canvas(1024, 384, g => {
    g.fillStyle = '#eef1f3'; g.fillRect(0, 0, 1024, 384);
    for (let x = 0; x < 1024; x += 64) { g.fillStyle = 'rgba(80,95,110,.10)'; g.fillRect(x, 0, 4, 384); }
    g.fillStyle = '#1aa6b5'; g.fillRect(0, 300, 1024, 26); g.fillStyle = '#20303d'; g.fillRect(0, 326, 1024, 10);
    g.fillStyle = '#20303d'; g.font = '800 78px "Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.fillText('NEXUS', 70, 150);
    g.fillStyle = '#1aa6b5'; g.beginPath(); g.arc(40, 125, 18, 0, 7); g.fill();
    g.fillStyle = '#4a5866'; g.font = '600 42px "Noto Sans KR",sans-serif'; g.fillText(label, 72, 220);
    g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 360, 1024, 24);
  }));
  const rear = tex(canvas(512, 384, g => {
    g.fillStyle = '#e4e8eb'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#9aa5ae'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 368); g.beginPath(); g.moveTo(256, 8); g.lineTo(256, 376); g.stroke();
    g.fillStyle = '#7b8791'; for (const x of [236, 266]) g.fillRect(x, 120, 10, 150); for (const y of [40, 330]) { g.fillRect(14, y, 30, 14); g.fillRect(468, y, 30, 14); }
    g.fillStyle = '#1aa6b5'; g.fillRect(8, 300, 496, 18);
  }));
  const boxMats = [new THREE.MeshStandardMaterial({ map: side, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: side, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.5 }), dark, new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: rear, roughness: 0.4 })];
  side.repeat.set(1, 1);
  const box = add(new THREE.BoxGeometry(2.36, 2.25, 4.95), boxMats, 0, 1.93, -0.72);
  add(new THREE.BoxGeometry(2.4, 0.08, 5.0), dark, 0, 0.8, -0.72);
  // 뒤 범퍼·미등·줄무늬
  add(new THREE.BoxGeometry(2.3, 0.22, 0.2), dark, 0, 0.6, -3.28);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.3, 0.16, 0.04), new THREE.MeshStandardMaterial({ color: 0xc62828, emissive: 0x7a0b0b, emissiveIntensity: 0.8 }), s * 0.95, 0.95, -3.21);
  // 바퀴 (앞 1축, 뒤 겹바퀴 1축) + 흙받이
  const tireG = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 28); tireG.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(0.29, 0.29, 0.36, 20); rimG.rotateZ(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.09, 0.09, 0.38, 10); hubG.rotateZ(Math.PI / 2);
  for (const wz of [2.55, -1.85]) for (const s of [-1, 1]) {
    for (const dx of wz < 0 ? [0, -0.36] : [0]) { const xx = s * (1.0 - (dx ? 0.36 : 0)); add(tireG, rubber, xx, 0.48, wz); add(rimG, chrome, xx + s * 0.005, 0.48, wz); add(hubG, dark, xx + s * 0.01, 0.48, wz); }
    add(new THREE.BoxGeometry(0.42, 0.06, 1.15), dark, s * 1.02, 1.02, wz);
  }
  // 옆 발판
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.22, 0.06, 0.6), chrome, s * 1.18, 0.82, 2.35);
  T.rotation.y = ry; T.position.set(x, 0, z); B.group.add(T); T.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(T); T.userData.box = b;
  if (collide) B.colliders.push([b.min.x + 0.15, b.max.x - 0.15, b.min.z + 0.15, b.max.z - 0.15]);
  return T;
}

/* ================= 먼 도시 풍경 (그림 띠) — 갈 수 없는 곳의 배경 ================= */
const SKYLINE = {
  day: { far: '#9fb4c6', mid: '#7f95a8', near: '#62788b', win: null, haze: 'rgba(200,215,228,0.55)' },
  heat: { far: '#c9b9a0', mid: '#a99a84', near: '#8a7d6c', win: null, haze: 'rgba(225,205,175,0.55)' },
  evening: { far: '#8c7f93', mid: '#6b5f73', near: '#4e4458', win: '#ffd59a', haze: 'rgba(230,160,120,0.35)' },
  night: { far: '#1a2438', mid: '#131b2b', near: '#0c121e', win: '#ffd27a', haze: 'rgba(40,60,90,0.3)' },
};
export function skylineRing(preset = 'day', { radius = 95, height = 34, x = 0, z = 0, towers = true } = {}) {
  const P = SKYLINE[preset] || SKYLINE.day; const W = 4096, H = 512;
  const c = canvas(W, H, g => {
    g.clearRect(0, 0, W, H);
    const layer = (col, minH, maxH, wMin, wMax, win, seed) => {
      let x = -20; let r = seed;
      const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
      while (x < W) {
        const w = wMin + rand() * (wMax - wMin), h = minH + rand() * (maxH - minH);
        g.fillStyle = col; g.fillRect(x, H - h, w, h);
        if (towers && rand() < 0.12) { g.fillRect(x + w * 0.4, H - h - 40, w * 0.2, 40); g.fillRect(x + w * 0.48, H - h - 70, 3, 30); }
        if (rand() < 0.2) { g.beginPath(); g.moveTo(x, H - h); g.lineTo(x + w / 2, H - h - 18); g.lineTo(x + w, H - h); g.fill(); }
        if (win) { g.fillStyle = win; for (let yy = H - h + 10; yy < H - 8; yy += 14) for (let xx = x + 5; xx < x + w - 6; xx += 10) if (rand() < 0.35) g.fillRect(xx, yy, 4, 6); }
        x += w + rand() * 8;
      }
    };
    layer(P.far, 150, 330, 50, 130, P.win && 'rgba(255,214,140,.5)', 7);
    g.fillStyle = P.haze; g.fillRect(0, 0, W, H);
    layer(P.mid, 90, 230, 60, 150, P.win, 13);
    layer(P.near, 40, 130, 80, 200, P.win, 29);
    const gr = g.createLinearGradient(0, H - 60, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, P.near); g.fillStyle = gr; g.fillRect(0, H - 60, W, 60);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  m.position.set(x, height / 2 - 3, z); m.renderOrder = -5; m.castShadow = m.receiveShadow = false;
  return m;
}
// 공사·통제 바리케이드 (넘어갈 수 없는 길 끝)
export function barricade(B, x, z, { ry = 0, width = 8, label = '공사 중 · 통행 금지' } = {}) {
  const G = new THREE.Group();
  const stripe = new THREE.CanvasTexture(canvas(256, 64, g => { for (let i = -2; i < 12; i++) { g.fillStyle = i % 2 ? '#f4f4f0' : '#e64a19'; g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 32, 64); g.lineTo(i * 32 + 64, 0); g.lineTo(i * 32 + 32, 0); g.fill(); } }));
  stripe.colorSpace = THREE.SRGBColorSpace; stripe.wrapS = THREE.RepeatWrapping;
  const n = Math.max(1, Math.round(width / 2.2));
  for (let i = 0; i < n; i++) {
    const cx = -width / 2 + (i + 0.5) * (width / n), bw = width / n - 0.2;
    const tx = stripe.clone(); tx.repeat.set(bw / 1.2, 1); tx.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 });
    for (const y of [0.55, 0.95]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.22, 0.05), mat); b.position.set(cx, y, 0); b.castShadow = true; G.add(b); }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.5), new THREE.MeshStandardMaterial({ color: 0x9e9e9e })); leg.position.set(cx + s * (bw / 2 - 0.1), 0.55, 0); G.add(leg); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb300 })); lamp.position.set(cx, 1.14, 0); G.add(lamp);
  }
  const coneM = new THREE.MeshStandardMaterial({ color: 0xff6d00, roughness: 0.5 }), band = new THREE.MeshStandardMaterial({ color: 0xffffff });
  for (let i = 0; i < n + 1; i++) { const cx = -width / 2 + i * (width / n); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 14), coneM); cone.position.set(cx, 0.31, 0.7); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 14), band); b.position.set(cx, 0.38, 0.7); G.add(cone, b); }
  const sign = new THREE.CanvasTexture(canvas(512, 160, g => { g.fillStyle = '#ffd600'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#212121'; g.fillRect(8, 8, 496, 144); g.fillStyle = '#ffd600'; g.font = '800 56px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(label, 256, 100); })); sign.colorSpace = THREE.SRGBColorSpace;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 })); sg.position.set(0, 1.65, 0.03); G.add(sg);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), new THREE.MeshStandardMaterial({ color: 0x777777 })); sp.position.set(0, 0.9, -0.03); G.add(sp);
  G.position.set(x, 0, z); G.rotation.y = ry; B.group.add(G);
  return G;
}
