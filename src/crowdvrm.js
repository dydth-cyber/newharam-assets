// 반 친구·청중을 주인공들과 같은 그림체(VRoid NPC 모델)로 — 앉은 자세를 한 번 굳혀(정적 메시) 여러 자리에 복사
// · 휴대폰용 작은 모델을 쓰고, 굳힐 때 메시를 단순하게 줄여(meshoptimizer) 수십 명이어도 가볍게
// · 같은 모양은 인스턴스로 한 번에 그림 → 그리기 호출은 (모델 수 × 재질 수) 정도
import { THREE, ASSET_BASE, IS_MOBILE, loadMotion } from './engine.js';
import { clipFor } from './motion.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));
const cache = new Map();
let gradient = null;
const toonGradient = () => {
  if (gradient) return gradient;
  const d = new Uint8Array([150, 215, 255]); gradient = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.needsUpdate = true; return gradient;
};

async function bake(id, motion, ratio) {
  await MeshoptSimplifier.ready;
  const buf = await (await fetch(`${ASSET_BASE}characters/mobile/${id}.vrm`)).arrayBuffer();
  const g = await loader.parseAsync(buf, '');
  const vrm = g.userData.vrm;
  VRMUtils.removeUnnecessaryVertices(g.scene);
  const data = await loadMotion(motion);
  const mixer = new THREE.AnimationMixer(vrm.scene); mixer.clipAction(clipFor(data, vrm)).play(); mixer.update(0.6);
  vrm.update(0); vrm.scene.updateMatrixWorld(true);
  const parts = [], v = new THREE.Vector3(), box = new THREE.Box3();
  vrm.scene.traverse(o => {
    if (!o.isMesh) return;
    if (!o.visible) return;
    const src = o.geometry, pos = src.attributes.position, uv = src.attributes.uv;
    const mats = [].concat(o.material);
    const P = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; box.expandByPoint(v); }
    const idx = src.index ? src.index.array : null; if (!idx) return;
    const groups = src.groups.length ? src.groups : [{ start: 0, count: idx.length, materialIndex: 0 }];
    for (const gr of groups) {
      const m = mats[gr.materialIndex] || mats[0];
      if (!m || m.isOutline || /outline/i.test(m.name || '') || m.userData?.vrmMaterialProperties?.isOutline) continue;
      let sub = Uint32Array.from(idx.subarray(gr.start, gr.start + gr.count));
      // 얼굴(눈·입)은 덜 줄이고, 몸·머리카락은 많이 줄임
      const face = /face|eye|mouth|brow|lash/i.test((m.name || '') + (o.name || ''));
      const target = Math.max(3, Math.floor(sub.length * (face ? Math.min(1, ratio * 2.2) : ratio) / 3) * 3);
      if (target < sub.length) { const [out] = MeshoptSimplifier.simplify(sub, P, 3, target, 0.02, ['LockBorder']); sub = out; }
      if (!sub.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (uv) geo.setAttribute('uv', uv);
      geo.setIndex(new THREE.BufferAttribute(sub, 1)); geo.computeVertexNormals();
      const map = m.map || m.uniforms?.map?.value || null;
      const col = (m.color || m.uniforms?.litFactor?.value || new THREE.Color(1, 1, 1)).clone?.() || new THREE.Color(1, 1, 1);
      const transparent = !!m.transparent, alphaTest = m.alphaTest || (m.uniforms?.alphaTest?.value) || 0;
      const nm = new THREE.MeshToonMaterial({ map, color: col, gradientMap: toonGradient(), transparent, alphaTest: transparent ? 0 : Math.max(alphaTest, 0.3), side: m.side ?? THREE.FrontSide, depthWrite: !transparent });
      parts.push({ g: geo, m: nm });
    }
  });
  // 발바닥 y=0 기준은 그대로(살아 있는 인물과 같은 기준), 몸 가운데만 x·z=0
  const c = box.getCenter(new THREE.Vector3());
  for (const p of parts) p.g.translate(-c.x, 0, -c.z);
  VRMUtils.deepDispose(vrm.scene);
  return { parts, h: box.max.y - box.min.y, front: c };
}

export function loadSeatedVRM(ids, { motion = 'sit', ratio = IS_MOBILE ? 0.16 : 0.24 } = {}) {
  return Promise.all(ids.map(id => {
    const key = id + motion + ratio;
    if (!cache.has(key)) cache.set(key, bake(id, motion, ratio).catch(e => { console.warn('반 친구 모델 실패', id, e?.message); return null; }));
    return cache.get(key);
  })).then(a => a.filter(Boolean));
}

// seats: [[x, z], ...] — 의자 가운데. face = 바라보는 방향(라디안). 살아 있는 인물이 앉을 때와 같은 기준(발바닥 y=0)
export async function addSeatedVRMCrowd(group, seats, ids, { face = 0, y = 0, motion = 'sit', fwd = 0 } = {}) {
  const types = await loadSeatedVRM(ids, { motion });
  if (!types.length || !seats.length) return null;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const people = [], meshes = [];
  types.forEach((t, ti) => {
    const list = seats.filter((_, i) => i % types.length === ti); if (!list.length) return;
    const inst = t.parts.map(({ g, m }) => { const im = new THREE.InstancedMesh(g, m, list.length); im.castShadow = true; im.frustumCulled = false; group.add(im); meshes.push(im); return im; });
    list.forEach(([x, z], j) => {
      const ry = face + (Math.random() - 0.5) * 0.25;
      const P = { inst, j, x: x + Math.sin(face) * fwd, z: z + Math.cos(face) * fwd, ry, ph: Math.random() * 6 };
      people.push(P); p.set(P.x, y, P.z); q.setFromEuler(e.set(0, ry, 0)); mtx.compose(p, q, one); inst.forEach(im => im.setMatrixAt(j, mtx));
    });
  });
  let tick = 0;
  const update = (dt, t) => {
    if ((tick++ & 3) !== 0) return; const dirty = new Set();
    for (const P of people) { const ry = P.ry + Math.sin(t * 0.45 + P.ph) * 0.06; p.set(P.x, y, P.z); q.setFromEuler(e.set(0, ry, 0)); mtx.compose(p, q, one); P.inst.forEach(im => { im.setMatrixAt(P.j, mtx); dirty.add(im); }); }
    dirty.forEach(im => { im.instanceMatrix.needsUpdate = true; });
  };
  return { meshes, update };
}
