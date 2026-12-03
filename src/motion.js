import * as THREE from 'three';
// 변환된 동작(JSON)을 특정 VRM 인물에 맞는 AnimationClip으로 만든다.
export function clipFor(data, vrm) {
  const v = new THREE.Vector3();
  const hipsH = Math.abs(vrm.humanoid.getNormalizedBoneNode('hips').getWorldPosition(v).y - vrm.scene.getWorldPosition(v).y);
  const tracks = [];
  for (const t of data.tracks) {
    const node = vrm.humanoid.getNormalizedBoneNode(t.b);
    if (!node) continue;
    if (t.k === 'q') tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, t.t, t.v));
    else tracks.push(new THREE.VectorKeyframeTrack(`${node.name}.position`, t.t, t.v.map(x => x * hipsH)));
  }
  return new THREE.AnimationClip(data.name, data.duration, tracks);
}
