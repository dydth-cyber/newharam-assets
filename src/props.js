// 배경 소품 (KayKit·Kenney·Quaternius 무료 꾸러미, 모두 CC0) 불러오기
import { THREE, ASSET_BASE } from './engine.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const PACKS = ['proto', 'space', 'city', 'furn', 'rest', 'cars', 'extra', 'deco', 'rescue', 'shelter'];
let loading = null;
export const PROPS = {};
export function loadProps() {
  if (!loading) loading = Promise.all(PACKS.map(async p => {
    const g = await new GLTFLoader().loadAsync(`${ASSET_BASE}models/props/${p}.glb`);
    for (const c of [...g.scene.children]) {
      c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.geometry.userData.keep = true; for (const m of [].concat(o.material || [])) { m.envMapIntensity = 0.8; m.userData.keep = true; if (m.map) m.map.userData.keep = true; } } });
      c.position.set(0, 0, 0); c.rotation.set(0, 0, 0);
      PROPS[c.name] = c;
    }
  }));
  return loading;
}
// 필요할 때만 받는 큰 꾸러미 (예: 드론 게임의 야경 건물)
const extra = {};
export function loadPack(p) {
  return extra[p] ||= new GLTFLoader().loadAsync(`${ASSET_BASE}models/props/${p}.glb`).then(g => {
    for (const c of [...g.scene.children]) { c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); PROPS[c.name] = c; }
  }).catch(() => {});
}
// 소품 하나 놓기: 바닥(y)에 맞추고, 크기(s) 또는 높이(hgt)로 맞춤
export function prop(group, name, x, z, { ry = 0, s = 1, y = 0, hgt = 0, collide = null, cast = true, tint = null } = {}) {
  const t = PROPS[name]; if (!t) { console.warn('소품 없음', name); return null; }
  const o = t.clone(true);
  if (tint) o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(tint)); } });
  o.rotation.y = ry;
  const b0 = new THREE.Box3().setFromObject(o);
  const sc = hgt ? hgt / (b0.max.y - b0.min.y) : s;
  o.scale.setScalar(sc);
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o);
  o.position.set(x, y - b.min.y, z);
  if (!cast) o.traverse(m => { if (m.isMesh) m.castShadow = false; });
  group.add(o);
  o.updateMatrixWorld(true);
  o.userData.box = new THREE.Box3().setFromObject(o);
  return o;
}
