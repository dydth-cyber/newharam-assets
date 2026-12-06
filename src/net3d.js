// 각기둥·각뿔 전개도가 접히는 3D 미리보기 (문항과 미니게임에서 함께 씀)
import { THREE } from './engine.js';

const SIDE_H = 1.2, EDGE = 0.8;
function polyShape(n, r) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / n; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); return s;
}
const mat = c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.7 });
const edgeMat = new THREE.LineBasicMaterial({ color: 0x1b2a38 });
function withEdges(mesh) { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat)); return mesh; }

// n각기둥: 옆면 띠 + 위·아래 밑면. fold(t): 0 펼침 → 1 접힘
export function makePrism(n, colors = [0x7fc8f8, 0xffd166]) {
  const root = new THREE.Group();
  const ext = Math.PI * 2 / n; // 외각
  const r = EDGE / (2 * Math.sin(Math.PI / n)); // 밑면 외접원 반지름
  const apothem = r * Math.cos(Math.PI / n);
  const hinges = [];
  let parent = root;
  for (let i = 0; i < n; i++) {
    const hinge = new THREE.Group(); parent.add(hinge);
    if (i > 0) hinge.position.x = EDGE;
    const face = withEdges(new THREE.Mesh(new THREE.PlaneGeometry(EDGE, SIDE_H), mat(colors[0])));
    face.position.set(EDGE / 2, SIDE_H / 2, 0); hinge.add(face);
    if (i > 0) hinges.push(hinge);
    // 밑면: 첫 번째 옆면 위쪽, 아래쪽
    if (i === 0) {
      for (const top of [true, false]) {
        const hb = new THREE.Group(); hb.position.set(EDGE / 2, top ? SIDE_H : 0, 0); hinge.add(hb);
        const base = withEdges(new THREE.Mesh(new THREE.ShapeGeometry(polyShape(n, r)), mat(colors[1])));
        // 밑면의 한 변이 경첩에 오도록: 다각형 중심을 apothem만큼 떨어뜨리고 회전
        // 한 변의 가운데가 경첩에 닿도록 돌리고, 중심을 변심거리만큼 떨어뜨림
        base.rotation.z = top ? -Math.PI - Math.PI / n : -Math.PI / n;
        base.position.y = top ? apothem : -apothem;
        hb.add(base); hb.userData.top = top; hinges.push(hb);
      }
    }
    parent = hinge;
  }
  root.userData.fold = t => {
    for (const hg of hinges) {
      if (hg.userData.top === undefined) hg.rotation.y = -ext * t;
      else hg.rotation.x = (hg.userData.top ? 1 : -1) * Math.PI / 2 * t;
    }
  };
  root.userData.center = new THREE.Vector3(EDGE * n / 4, SIDE_H / 2, 0);
  return root;
}

// n각뿔: 밑면 + 둘레의 삼각형
export function makePyramid(n, colors = [0xf28482, 0xffd166]) {
  const root = new THREE.Group();
  const r = EDGE / (2 * Math.sin(Math.PI / n)), apothem = r * Math.cos(Math.PI / n);
  const slant = 1.1;
  const base = withEdges(new THREE.Mesh(new THREE.ShapeGeometry(polyShape(n, r)), mat(colors[1])));
  base.rotation.x = -Math.PI / 2; root.add(base);
  const hinges = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n + Math.PI / n + Math.PI / 2;
    const hg = new THREE.Group(); hg.position.set(Math.cos(a) * apothem, 0, -Math.sin(a) * apothem); hg.rotation.y = a + Math.PI / 2; root.add(hg);
    const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-EDGE / 2, 0, 0), new THREE.Vector3(EDGE / 2, 0, 0), new THREE.Vector3(0, 0, slant)]);
    tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
    const tm = withEdges(new THREE.Mesh(tri, mat(colors[0]))); hg.add(tm); hinges.push(hg);
  }
  const lean = Math.acos(Math.min(1, apothem / slant));
  root.userData.fold = t => { for (const hg of hinges) hg.children[0].rotation.x = -(Math.PI - lean) * t; };
  root.userData.center = new THREE.Vector3(0, 0.3, 0);
  return root;
}

// 작은 3D 미리보기 창
// 휴대폰은 그래픽 창(WebGL)을 몇 개만 동시에 가질 수 있어서, 미리보기마다 새 창을 만들면 본 게임 화면이 꺼진다.
// → 미리보기 전용 그래픽 창 하나만 만들어 두고, 그린 결과를 각 칸의 그림판(2D 캔버스)에 복사한다.
let SHARED = null;
function sharedRenderer() {
  if (SHARED && !SHARED.getContext().isContextLost()) return SHARED;
  SHARED = new THREE.WebGLRenderer({ antialias: !MOBILE, alpha: true });
  return SHARED;
}
const MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const disposeObj = root => root.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); });
export function foldViewer(container, solid, { auto = true } = {}) {
  const w = container.clientWidth || 260, hgt = container.clientHeight || 200;
  const pr = Math.min(devicePixelRatio, MOBILE ? 1.5 : 2);
  const cv = document.createElement('canvas'); cv.width = Math.round(w * pr); cv.height = Math.round(hgt * pr);
  cv.style.width = w + 'px'; cv.style.height = hgt + 'px'; cv.style.display = 'block'; container.appendChild(cv);
  const g2 = cv.getContext('2d');
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(2, 4, 3); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(35, w / hgt, 0.1, 50); cam.position.set(2.2, 2.4, 4.2);
  const holder = new THREE.Group(); sc.add(holder); holder.add(solid);
  solid.position.sub(solid.userData.center);
  cam.lookAt(0, 0, 0);
  let t = 0, dir = 0, alive = true, spin = 0, last = 0;
  const api = { fold() { dir = 1; }, unfold() { dir = -1; }, set(v) { t = v; solid.userData.fold(t); }, dispose() { if (!alive) return; alive = false; disposeObj(sc); cv.remove(); } };
  solid.userData.fold(0);
  const loop = now => {
    if (!alive) return;
    if (!cv.isConnected) { api.dispose(); return; }
    requestAnimationFrame(loop);
    if (MOBILE && now - last < 32) return; last = now; // 휴대폰은 초당 30번만 그림
    t = Math.min(1, Math.max(0, t + dir * (MOBILE ? 0.024 : 0.012))); solid.userData.fold(t); spin += MOBILE ? 0.012 : 0.006; holder.rotation.y = spin;
    const r = sharedRenderer(); r.setPixelRatio(pr); r.setSize(w, hgt, false); r.setClearColor(0x000000, 0); r.render(sc, cam);
    g2.clearRect(0, 0, cv.width, cv.height); g2.drawImage(r.domElement, 0, 0, cv.width, cv.height);
  };
  requestAnimationFrame(loop); if (auto) setTimeout(() => api.fold(), 500);
  return api;
}
