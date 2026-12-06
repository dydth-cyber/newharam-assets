// 앉아 있는 청중 (Kenney Mini Characters, CC0)
// 캐릭터마다 'sit' 동작의 한 장면을 고정된 모양(정적 메시)으로 바꿔 두고, 같은 모양은 인스턴스로 한 번에 그린다.
// → 사람 수십 명이어도 그리기 호출은 (캐릭터 종류 × 부품 수) 정도라 노트북·휴대폰에서도 가볍다.
import { THREE, ASSET_BASE, IS_MOBILE } from './engine.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// female_a는 손에 장난감 총 같은 물건을 들고 있어 쓰지 않음
const VARIANTS = ['male_a', 'female_b', 'male_b', 'female_c', 'male_c', 'female_d', 'male_d', 'female_e', 'male_e', 'female_f', 'male_f'];
// 학생처럼 보이는 캐릭터 (교실용)
export const YOUTH = ['female_b', 'male_a', 'female_e', 'male_f', 'female_f'];
const cache = new Map();

// 한 캐릭터를 앉은 모양으로 굳히기
function bake(gltf, clipName) {
  const root = gltf.scene;
  const clip = gltf.animations.find(a => a.name === clipName) || gltf.animations.find(a => a.name === 'idle');
  if (clip) { const mixer = new THREE.AnimationMixer(root); mixer.clipAction(clip).play(); mixer.update(Math.min(clip.duration * 0.5, 0.5)); }
  root.updateMatrixWorld(true);
  const parts = [], v = new THREE.Vector3(), box = new THREE.Box3();
  root.traverse(o => {
    if (!o.isMesh) return;
    const src = o.geometry, pos = src.attributes.position, out = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
      v.applyMatrix4(o.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; box.expandByPoint(v);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(out, 3));
    if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
    if (src.index) g.setIndex(src.index);
    g.computeVertexNormals();
    const m = o.material.clone(); m.roughness = 0.85; m.metalness = 0;
    parts.push({ g, m });
  });
  // 발바닥을 y=0, 몸 가운데를 x·z=0으로
  const c = box.getCenter(new THREE.Vector3());
  for (const p of parts) p.g.translate(-c.x, -box.min.y, -c.z);
  return { parts, h: box.max.y - box.min.y };
}

export function loadSeated(list) {
  list ||= IS_MOBILE ? VARIANTS.slice(0, 6) : VARIANTS;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  return Promise.all(list.map(n => {
    if (!cache.has(n)) cache.set(n, loader.loadAsync(`${ASSET_BASE}models/crowd/mini_${n}.glb`).then(g => bake(g, 'sit')).catch(e => { console.warn('청중 모델 실패', n, e?.message); return null; }));
    return cache.get(n);
  })).then(arr => arr.filter(Boolean));
}

// seats: [[x, z], ...] — 앉을 자리. opts.seatY = 방석 높이, opts.height = 앉은 키, opts.face = 바라보는 방향(라디안)
export async function addSeatedCrowd(group, seats, { seatY = 0.5, height = 1.25, face = Math.PI, sink = 0.03, fwd = 0.08, variants = null } = {}) {
  const types = await loadSeated(variants);
  if (!types.length || !seats.length) return null;
  const byType = types.map(() => []);
  seats.forEach((s, i) => byType[(i * 7 + (i >> 2)) % types.length].push(s));
  const meshes = [], mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const people = [];
  types.forEach((t, ti) => {
    const list = byType[ti]; if (!list.length) return;
    const k = height / t.h;
    const inst = t.parts.map(({ g, m }) => { const im = new THREE.InstancedMesh(g, m, list.length); im.castShadow = true; im.receiveShadow = true; group.add(im); meshes.push(im); return im; });
    list.forEach(([x, z0], j) => { let z = z0;
      const s = k * (0.94 + Math.random() * 0.1), ry = face + (Math.random() - 0.5) * 0.3;
      // 앉은 동작의 가장 낮은 곳(엉덩이)이 방석 위에 오게, 등받이에 묻히지 않게 조금 앞으로
      const y = seatY - height * sink; z += Math.cos(face) * -fwd * -1;
      people.push({ inst, j, x, z, y, s, ry, ph: Math.random() * 6 });
      p.set(x, y, z); q.setFromEuler(e.set(0, ry, 0)); sc.setScalar(s); mtx.compose(p, q, sc);
      inst.forEach(im => im.setMatrixAt(j, mtx));
    });
  });
  // 청중이 가끔 고개(몸)를 살짝 돌림 — 4프레임에 한 번만 갱신
  let tick = 0;
  const update = (dt, t) => {
    if ((tick++ & 3) !== 0) return;
    const dirty = new Set();
    for (const P of people) { const ry = P.ry + Math.sin(t * 0.5 + P.ph) * 0.08; p.set(P.x, P.y, P.z); q.setFromEuler(e.set(0, ry, 0)); sc.setScalar(P.s); mtx.compose(p, q, sc); P.inst.forEach(im => { im.setMatrixAt(P.j, mtx); dirty.add(im); }); }
    dirty.forEach(im => { im.instanceMatrix.needsUpdate = true; });
  };
  return { meshes, update, count: people.length };
}
