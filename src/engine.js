// 뉴하람 시 — 3D 엔진 핵심: 화면, 품질, 인물·동작 불러오기, 이동, 카메라, 조사 지점
import * as THREE from 'three';
import { footstep } from './audio.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { clipFor } from './motion.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export { THREE };
export const ASSET_BASE = (window.NH_ASSET_BASE || './').replace(/\/?$/, '/');
export const IS_MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
// 조작 방식(조이스틱·터치 버튼)은 '터치가 되는 기기'면 켬. 펜 태블릿·PC 버전 사이트로 열린 태블릿·터치 노트북도 포함.
// 처음엔 꺼져 있던 기기라도 화면을 손가락으로 누르는 순간 켜짐.
const HAS_TOUCH = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window || matchMedia('(any-pointer:coarse)').matches;
export const TOUCH = { on: false };
export const isTouch = () => TOUCH.on;
const setTouch = v => { TOUCH.on = v; document.documentElement.classList.toggle('touch', v); };
setTouch(IS_MOBILE || HAS_TOUCH);
window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !TOUCH.on) setTouch(true); }, true);
window.addEventListener('touchstart', () => { if (!TOUCH.on) setTouch(true); }, { capture: true, passive: true });

// 품질: 휴대폰은 가볍게
const savedQ = (() => { try { return localStorage.getItem('nh-quality'); } catch { return null; } })();
export const QUALITY = {
  level: savedQ || (IS_MOBILE ? 'low' : 'mid'),
  get pixelRatio() { return { low: Math.min(devicePixelRatio, 1.25), mid: Math.min(devicePixelRatio, 1.75), high: Math.min(devicePixelRatio, 2) }[this.level]; },
  get shadows() { return this.level !== 'low'; },
  get shadowSize() { return this.level === 'high' ? 2048 : 1024; },
  charFolder: IS_MOBILE ? 'mobile' : 'pc',
};

export const MOTIONS = {
  idle: '01_idle', breathe: '02_breathing_idle', sad: '03_sad_idle', walk: '04_walking', sadwalk: '05_sad_walk',
  run: '06_running', talk: '07_talking', talk2: '07_talking_1', argue: '08_standing_arguing', argue2: '08_standing_arguing_1',
  point: '09_pointing', point2: '09_pointing_1', look: '10_look_around', look2: '10_looking_around', pickup: '11_picking_up',
  carry: '12_carrying', walkstop: '12_walk_to_stop', typing: '13_typing', sit: '14_sitting_idle', sit2: '14_sitting_idle_1',
  sitdown: '15-1_stand_to_sit', standup: '15_sit_to_stand', kneeldown: '16-1_kneeling_down', kneel: '16_kneeling',
  wave: '17_waving', wave2: '17-1_waving_1', yes: '18_head_nod_yes', no: '19_shaking_head_no', think: '20_thinking',
};
const PINGPONG = new Set(['idle', 'breathe', 'sad', 'talk', 'talk2', 'argue', 'argue2', 'look', 'look2', 'typing', 'sit', 'sit2', 'kneel', 'think']);
const LOOPING = new Set(['idle', 'breathe', 'sad', 'walk', 'sadwalk', 'run', 'talk', 'talk2', 'argue', 'argue2', 'look', 'look2', 'carry', 'typing', 'sit', 'sit2', 'kneel', 'think']);

/* ---------------- 불러오기 (진행률 표시용 바이트 집계) ---------------- */
export const progress = { loaded: 0, total: 0, onChange: null };
async function fetchBuf(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('불러오기 실패: ' + url);
  const len = +res.headers.get('content-length') || 0;
  progress.total += len;
  if (!res.body || !len) { const b = await res.arrayBuffer(); progress.loaded += b.byteLength; progress.onChange?.(); return b; }
  const reader = res.body.getReader(); const chunks = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; progress.loaded += value.length; progress.onChange?.(); }
  const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out.buffer;
}
const gltfLoader = new GLTFLoader();
gltfLoader.register(p => new VRMLoaderPlugin(p));
const motionCache = new Map();
export function loadMotion(key) {
  const file = MOTIONS[key] || key;
  if (!motionCache.has(file)) motionCache.set(file, fetchBuf(`${ASSET_BASE}motions/${file}.json`).then(b => {
    const data = JSON.parse(new TextDecoder().decode(b));
    // 엉덩이의 앞뒤·좌우 이동은 지워서 제자리 동작으로 (이동은 게임이 직접 함)
    for (const t of data.tracks) if (t.k === 'p') { const x0 = t.v[0], z0 = t.v[2]; for (let i = 0; i < t.v.length; i += 3) { t.v[i] = x0; t.v[i + 2] = z0; } }
    return data;
  }));
  return motionCache.get(file);
}
let charIndex = null;
export async function characterInfo() {
  if (!charIndex) charIndex = JSON.parse(new TextDecoder().decode(await fetchBuf(`${ASSET_BASE}characters/index.json`)));
  return charIndex;
}

/* ---------------- 인물 ---------------- */
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Character {
  constructor(id, vrm, info) {
    this.id = id; this.vrm = vrm; this.info = info; this.name = info.name;
    this.root = new THREE.Group(); this.root.name = id;
    vrm.scene.scale.setScalar(info.scale || 1);
    // VRM 1.0 인물은 +Z를 바라봄 → 루트의 앞도 +Z로 통일
    this.root.add(vrm.scene);
    this.mixer = new THREE.AnimationMixer(vrm.scene);
    this.actions = {}; this.current = null; this.state = 'idle';
    this.expr = {}; this.exprTarget = {};
    this.blinkT = 2 + Math.random() * 3;
    this.lookTarget = null; this.headYaw = 0; this.headPitch = 0;
    this.eyeTarget = new THREE.Object3D();
    vrm.lookAt && (vrm.lookAt.target = this.eyeTarget);
    this.extraUpdate = null;
    // 머리카락·옷 물리 안정화: 공기 저항을 높이고 조금 더 단단하게
    vrm.springBoneManager?.joints.forEach(j => { const st = j.settings; st.dragForce = Math.max(st.dragForce, 0.45); st.stiffness = st.stiffness * 1.35 + 0.2; st.gravityPower = Math.min(st.gravityPower, 0.6); });
  }
  get position() { return this.root.position; }
  headPos(out = new THREE.Vector3()) { return this.vrm.humanoid.getNormalizedBoneNode('head').getWorldPosition(out); }
  async prepare(keys) { await Promise.all(keys.map(k => this.action(k))); }
  async action(key) {
    if (this.actions[key]) return this.actions[key];
    const data = await loadMotion(key);
    const a = this.mixer.clipAction(clipFor(data, this.vrm));
    if (!LOOPING.has(key)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    else if (PINGPONG.has(key)) a.setLoop(THREE.LoopPingPong);
    this.actions[key] = a; return a;
  }
  // 반복 동작(상태)으로 바꾸기
  async play(key, fade = 0.35, weight = 1, timeScale = 1) {
    if (!key) return;
    const a = await this.action(key);
    if (LOOPING.has(key)) this.state = key;
    if (a === this.current && a.isRunning()) { a.setEffectiveWeight(weight); a.setEffectiveTimeScale(timeScale); return; }
    const prev = this.current;
    a.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(weight).fadeIn(fade).play();
    if (prev && prev !== a) prev.fadeOut(fade);
    this.current = a;
    if (!LOOPING.has(key)) {
      // 한 번 하는 동작은 끝나면 원래 상태로
      const dur = a.getClip().duration;
      clearTimeout(this._back);
      this._back = setTimeout(() => { if (this.current === a) this.play(this.state === key ? 'idle' : this.state); }, Math.max(0, dur - fade) * 1000);
    }
  }
  setFace(map = {}, instant = false) {
    for (const k of ['happy', 'angry', 'sad', 'relaxed', 'surprised']) this.exprTarget[k] = map[k] || 0;
    if (instant) Object.assign(this.expr, this.exprTarget);
  }
  lookAt(target) { this.lookTarget = target; }
  resetPhysics() { this.root.updateMatrixWorld(true); this.vrm.springBoneManager?.reset(); this._rp = 3; } // 순간이동 뒤 머리카락이 튀지 않게 몇 프레임 더 되돌림
  faceTowards(p, instant = false) {
    const ang = Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z);
    if (instant) { this.root.rotation.y = ang; this.turnGoal = undefined; } else this.turnGoal = ang; // 바로 돌릴 때는 남아 있던 회전 목표를 지움 (안 지우면 다시 돌아가 뒤통수가 찍힘)
  }
  update(dt) {
    if (this.turnGoal !== undefined) {
      let d = this.turnGoal - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * Math.min(1, dt * 8); if (Math.abs(d) < 0.01) this.turnGoal = undefined;
    }
    // 애니메이션에 머리 트랙이 없을 때 고개 돌림이 누적되어 머리가 빙글 도는 것을 막기
    const headB = this.vrm.humanoid.getNormalizedBoneNode('head');
    if (this._headBase) headB.quaternion.copy(this._headBase);
    this.mixer.update(dt);
    // 표정 부드럽게 + 눈 깜빡임
    const em = this.vrm.expressionManager;
    if (em) {
      for (const k in this.exprTarget) { const c = this.expr[k] || 0; this.expr[k] = c + (this.exprTarget[k] - c) * Math.min(1, dt * 6); em.setValue(k, this.expr[k]); }
      this.blinkT -= dt;
      let blink = 0;
      if (this.blinkT < 0.15) blink = Math.sin(Math.max(0, this.blinkT) / 0.15 * Math.PI);
      if (this.blinkT < 0) this.blinkT = 2.5 + Math.random() * 3.5;
      if ((this.expr.happy || 0) > 0.5) blink = 0; // 웃을 때는 이미 눈을 감음
      em.setValue('blink', blink);
    }
    // 고개 돌리기 (말하는 사람 쪽으로)
    const head = this.vrm.humanoid.getNormalizedBoneNode('head');
    let yaw = 0, pitch = 0;
    if (this.lookTarget) {
      const tp = this.lookTarget.isVector3 ? this.lookTarget : (this.lookTarget.headPos ? this.lookTarget.headPos(_v) : this.lookTarget.getWorldPosition(_v));
      this.eyeTarget.position.copy(tp);
      const hp = this.headPos(new THREE.Vector3());
      const local = tp.clone().sub(hp);
      const ry = this.root.rotation.y;
      const fx = Math.sin(ry), fz = Math.cos(ry);
      const fwd = local.x * fx + local.z * fz, side = local.x * fz - local.z * fx;
      yaw = THREE.MathUtils.clamp(Math.atan2(side, Math.max(0.01, fwd)), -0.6, 0.6);
      pitch = THREE.MathUtils.clamp(-Math.atan2(local.y, Math.hypot(fwd, side)), -0.3, 0.3);
      if (fwd < 0.15) { yaw = 0; pitch = 0; }
    } else {
      this.eyeTarget.position.copy(this.headPos(_v)).add(new THREE.Vector3(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y)).multiplyScalar(2));
    }
    this.headYaw += (yaw - this.headYaw) * Math.min(1, dt * 5);
    this.headPitch += (pitch - this.headPitch) * Math.min(1, dt * 5);
    _q.setFromEuler(_e.set(this.headPitch, -this.headYaw, 0, 'YXZ'));
    (this._headBase ||= new THREE.Quaternion()).copy(head.quaternion);
    head.quaternion.multiply(_q);
    this.extraUpdate?.(dt);
    // 화면이 느려도 물리가 튀지 않게 1/60초 단위로 나눠 계산
    if (this._rp > 0) { this._rp--; this.vrm.humanoid?.update?.(); this.root.updateMatrixWorld(true); this.vrm.springBoneManager?.reset(); }
    const n = Math.min(4, Math.ceil(dt * 60 - 0.01) || 1);
    for (let i = 0; i < n; i++) this.vrm.update(dt / n);
  }
}

const charCache = new Map();
const BODY_TWEAK = { audrey: { bust: 0.72 } }; // 오드리: 가슴만 줄임 (어깨는 그대로)
const MAIN_CHARS = new Set(['audrey', 'tony', 'olivia', 'riam', 'vernon', 'seo_ji_an']);
// 이번 장면에 안 나오는 인물은 그래픽 메모리에서 내림
export async function releaseCharacters(keep) {
  for (const [id, pr] of [...charCache]) {
    if (keep.has(id)) continue;
    charCache.delete(id);
    try { const c = await pr; VRMUtils.deepDispose(c.vrm.scene); } catch (e) { /* 무시 */ }
  }
}
export function loadCharacter(id) {
  if (!charCache.has(id)) charCache.set(id, (async () => {
    const info = (await characterInfo())[id] || { name: id, scale: 1 };
    const folder = MAIN_CHARS.has(id) ? QUALITY.charFolder : 'mobile';
    const buf = await fetchBuf(`${ASSET_BASE}characters/${folder}/${id}.vrm`);
    const g = await gltfLoader.parseAsync(buf, '');
    const vrm = g.userData.vrm;
    VRMUtils.removeUnnecessaryVertices(g.scene);
    VRMUtils.combineSkeletons(g.scene);
    vrm.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    // 체형 다듬기 (오드리: 가슴 줄이고 어깨 넓히기)
    const tw = BODY_TWEAK[id];
    if (tw) {
      for (const n of ['J_Sec_L_Bust1', 'J_Sec_R_Bust1']) vrm.scene.getObjectByName(n)?.scale.set(tw.bust, tw.bust, tw.bust * 0.85);
      vrm.scene.updateMatrixWorld(true); vrm.springBoneManager?.setInitState();
    }
    const c = new Character(id, vrm, info);
    await c.play('idle', 0);
    return c;
  })());
  return charCache.get(id);
}

// 구형 로봇(비티 등) — 일반 glTF 모델
export class Robot {
  constructor(id, gltf, name) {
    this.id = id; this.name = name; this.root = new THREE.Group();
    const s = gltf.scene; s.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const box = new THREE.Box3().setFromObject(s); s.scale.setScalar(1.15 / (box.max.y - box.min.y));
    this.root.add(s); this.model = s;
    this.mixer = new THREE.AnimationMixer(s); this.actions = {};
    for (const c of gltf.animations) { const a = this.mixer.clipAction(c); this.actions[c.name] = a; if (!['Idle', 'Walking', 'Running', 'Dance'].includes(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    this.mats = []; s.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); this.mats.push(o.material); } });
    this.face = s.getObjectByName('Head_4'); this.exprTarget = {};
    this.current = null; this.play('idle', 0);
  }
  get position() { return this.root.position; }
  headPos(out = new THREE.Vector3()) { return this.root.localToWorld(out.set(0, 1.0, 0)); }
  play(key, fade = 0.3) {
    const map = { idle: 'Idle', walk: 'Walking', run: 'Running', wave: 'Wave', wave2: 'Wave', yes: 'Yes', no: 'No', talk: 'Idle', talk2: 'Idle', think: 'Idle', sad: 'Idle', point: 'ThumbsUp', thumbs: 'ThumbsUp', jump: 'Jump', sit: 'Sitting', dance: 'Dance', pickup: 'Idle', death: 'Death', sitdown: 'Sitting', standup: 'Standing' };
    const a = this.actions[map[key] || 'Idle']; if (!a || a === this.current) return;
    a.reset().fadeIn(fade).play(); this.current?.fadeOut(fade); this.current = a;
    if (a.loop === THREE.LoopOnce && !['death', 'sitdown'].includes(key)) { clearTimeout(this._b); this._b = setTimeout(() => this.current === a && this.play('idle'), a.getClip().duration * 1000 - 200); }
  }
  setFace(m = {}) { this.exprTarget = { Sad: m.sad || 0, Surprised: m.surprised || 0, Angry: m.angry || 0 }; }
  heat(v) { this.mats.forEach(m => { if (m.emissive) { m.emissive.setRGB(v, v * 0.15, 0); m.emissiveIntensity = 1; } }); }
  hold(key) { const map = { death: 'Death', sitdown: 'Sitting' }; const a = this.actions[map[key]]; if (!a) return; this.current?.stop(); a.reset().play(); a.time = a.getClip().duration; this.mixer.update(0); this.current = a; clearTimeout(this._b); }
  lookAt() {} faceTowards(p, instant) { const ang = Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z); if (instant) { this.root.rotation.y = ang; this.turnGoal = undefined; } else this.turnGoal = ang; }
  update(dt) {
    if (this.turnGoal !== undefined) { let d = this.turnGoal - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * Math.min(1, dt * 8); }
    this.mixer.update(dt);
    if (this.face) { const d = this.face.morphTargetDictionary; for (const k in this.exprTarget) { const i = d[k]; if (i !== undefined) this.face.morphTargetInfluences[i] += (this.exprTarget[k] - this.face.morphTargetInfluences[i]) * Math.min(1, dt * 5); } }
  }
}
const robotBuf = new Map();
export async function loadRobot(id, name, tint = null) {
  if (!robotBuf.has(id)) robotBuf.set(id, fetchBuf(`${ASSET_BASE}models/${id}.glb`));
  const g = await new GLTFLoader().parseAsync((await robotBuf.get(id)).slice(0), '');
  if (tint) g.scene.traverse(o => { if (o.isMesh && o.material?.color) { o.material = o.material.clone(); const c = o.material.color; const hsl = {}; c.getHSL(hsl); if (hsl.s > 0.3) c.setHSL(tint, hsl.s, hsl.l); } });
  return new Robot(id, g, name);
}

/* ---------------- 입력 ---------------- */
export const input = { keys: new Set(), joy: { x: 0, y: 0 }, camDrag: 0, interact: false, run: false };
addEventListener('keydown', e => { input.keys.add(e.code); if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') input.interact = true; });
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => input.keys.clear());

/* ---------------- 엔진 ---------------- */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = QUALITY.shadows; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
    this.faceCam = new THREE.PerspectiveCamera(20, 1, 0.05, 20); this.faceCam.layers.set(1);
    this.clock = new THREE.Clock();
    this.actors = new Set(); this.hooks = new Set();
    this.mode = 'follow'; // follow | shot | free
    this.player = null; this.map = null;
    this.camYaw = Math.PI; this.camPitch = 0.28; this.camDist = 3.4;
    this.shot = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
    this.lookCur = new THREE.Vector3();
    this.hotspots = []; this.nearHot = null; this.onNearChange = null;
    this.portrait = null; // { actor, rect:[x,y,w,h] (css px, 아래 기준) }
    this.paused = false; this.frozenPlayer = false;
    this.resize(); addEventListener('resize', () => this.resize());
    // 그래픽 메모리가 모자라 화면이 꺼지면(하얀 화면) 안내하고 다시 불러오기
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (document.getElementById('ctxLost')) return;
      const d = document.createElement('div'); d.id = 'ctxLost';
      d.innerHTML = '<div><b>화면을 다시 불러와야 해요</b><p>컴퓨터의 그래픽 메모리가 부족해 화면이 멈췄어요.<br>진행 상황은 저장되어 있으니, 아래 버튼을 누르면 이어서 할 수 있어요.</p><button>다시 불러오기</button></div>';
      d.querySelector('button').onclick = () => location.reload();
      document.body.appendChild(d);
    });
    this.renderer.setAnimationLoop(() => this.tick());
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    if (!this._lowered) this.renderer.setPixelRatio(QUALITY.pixelRatio); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w / h < 1.2 ? 62 : 50; this.camera.updateProjectionMatrix();
  }
  add(actor) { this.actors.add(actor); this.scene.add(actor.root); actor.root.traverse(o => o.layers.enable(1)); return actor; }
  remove(actor) { this.actors.delete(actor); this.scene.remove(actor.root); if (actor instanceof Robot) VRMUtils.deepDispose(actor.root); }
  clearActors() { for (const a of [...this.actors]) this.remove(a); }
  setMap(map) {
    if (this.map) { this.scene.remove(this.map.group); this.map.dispose?.(); }
    this.clearActors(); this.hotspots = []; this.nearHot = null;
    this.map = map; this.scene.add(map.group);
    this.scene.background = map.background || new THREE.Color(0x202a36);
    this.scene.fog = map.fog || null;
    if (!this.envTex) { const pm = new THREE.PMREMGenerator(this.renderer); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
    this.scene.environment = this.envTex; this.scene.environmentIntensity = map.envIntensity ?? 0.55;
    this.renderer.toneMappingExposure = map.exposure ?? 0.84;
  }
  // 프레임이 계속 느리면 해상도를 한 단계씩 낮춤
  autoQuality(dt) {
    const a = this._aq ||= { t: 0, n: 0, slow: 0 };
    a.t += dt; a.n++;
    if (a.t < 2) return;
    const fps = a.n / a.t; a.t = 0; a.n = 0;
    if (fps < 30) a.slow++; else a.slow = 0;
    if (a.slow >= 2) {
      a.slow = 0; const cur = this.renderer.getPixelRatio();
      if (cur > 1.01) { this.renderer.setPixelRatio(Math.max(1, cur - 0.25)); this.renderer.setSize(innerWidth, innerHeight, false); this._lowered = true; }
      else if (this.renderer.shadowMap.enabled && fps < 22) { this.renderer.shadowMap.enabled = false; this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
    }
  }
  // 카메라 컷
  cutTo(pos, look, instant = true) {
    this.mode = 'shot'; this.shot.pos.copy(pos); this.shot.look.copy(look);
    if (instant) { this.camera.position.copy(pos); this.lookCur.copy(look); }
  }
  follow(instant = false) {
    this.mode = 'follow';
    if (instant && this.player) { this.camYaw = this.player.root.rotation.y + Math.PI; this.updateFollow(1, true); }
  }
  addHotspot(h) { this.hotspots.push(h); return h; }
  removeHotspot(h) { this.hotspots = this.hotspots.filter(x => x !== h); }
  // 충돌: 원(인물) vs 상자들
  collide(p, r = 0.3) {
    const m = this.map; if (!m) return;
    for (const b of m.colliders) {
      const cx = THREE.MathUtils.clamp(p.x, b[0], b[1]), cz = THREE.MathUtils.clamp(p.z, b[2], b[3]);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2), push = r - d; p.x += dx / d * push; p.z += dz / d * push; }
        else { // 상자 안: 가장 가까운 변으로
          const opts = [[b[0] - r - p.x, 0], [b[1] + r - p.x, 0], [0, b[2] - r - p.z], [0, b[3] + r - p.z]];
          opts.sort((a, c) => Math.hypot(...a) - Math.hypot(...c)); p.x += opts[0][0]; p.z += opts[0][1];
        }
      }
    }
    const B = m.bounds; p.x = THREE.MathUtils.clamp(p.x, B[0] + r, B[1] - r); p.z = THREE.MathUtils.clamp(p.z, B[2] + r, B[3] - r);
  }
  updatePlayer(dt) {
    const pl = this.player; if (!pl || this.frozenPlayer) return;
    const k = input.keys;
    let mx = input.joy.x, mz = input.joy.y;
    if (k.has('KeyW') || k.has('ArrowUp')) mz += 1; if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1; if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (k.has('KeyQ')) this.camYaw += dt * 2; if (k.has('KeyR')) this.camYaw -= dt * 2;
    const len = Math.hypot(mx, mz);
    const running = (k.has('ShiftLeft') || k.has('ShiftRight') || len > 0.92 && TOUCH.on && input.joy.run);
    if (len > 0.08) {
      const n = Math.min(1, len); mx /= len; mz /= len;
      // 카메라 기준 방향
      const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
      const rx = -fz, rz = fx;
      const dx = fx * mz + rx * mx, dz = fz * mz + rz * mx;
      const speed = (running ? 5.2 : 2.6) * n;
      const p = pl.root.position; p.x += dx * speed * dt; p.z += dz * speed * dt;
      this._stepD = (this._stepD || 0) + speed * dt; if (this._stepD > (running ? 1.55 : 1.05)) { this._stepD = 0; footstep(this.map?.surface); }
      this.collide(p);
      pl.turnGoal = Math.atan2(dx, dz);
      pl.play(running ? 'run' : 'walk', 0.2, 1, running ? 1.25 : 1.45);
    } else if (pl.state === 'walk' || pl.state === 'run') pl.play('idle', 0.25);
    // 가까운 조사 지점
    let best = null, bd = 1e9;
    for (const h of this.hotspots) {
      if (h.enabled && !h.enabled()) continue;
      const d = Math.hypot(h.pos.x - pl.root.position.x, h.pos.z - pl.root.position.z);
      if (d < (h.radius || 1.4) && d < bd) { bd = d; best = h; }
    }
    if (best !== this.nearHot) { this.nearHot = best; this.onNearChange?.(best); }
    if (input.interact && best) { input.interact = false; best.onInteract(); }
    input.interact = false;
  }
  updateFollow(dt, instant = false) {
    const pl = this.player; if (!pl) return;
    this.camYaw += input.camDrag; input.camDrag = 0;
    const head = pl.headPos(_v).clone(); head.y -= 0.15;
    const d = this.camDist;
    const want = new THREE.Vector3(head.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * d, head.y + Math.sin(this.camPitch) * d, head.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * d);
    // 벽 뒤로 넘어가지 않게: 맵 경계 안쪽으로
    const B = this.map?.bounds; if (B) { want.x = THREE.MathUtils.clamp(want.x, B[0] + 0.2, B[1] - 0.2); want.z = THREE.MathUtils.clamp(want.z, B[2] + 0.2, B[3] - 0.2); }
    if (this.map?.ceiling) want.y = Math.min(want.y, this.map.ceiling - 0.3);
    // 벽·큰 물건에 막히면 인물 쪽으로 당기기
    if (this.map?.colliders) {
      const steps = 14, cs = this.map.colliders, pad = 0.18;
      let ok = 1;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, x = head.x + (want.x - head.x) * t, z = head.z + (want.z - head.z) * t;
        if (cs.some(b => x > b[0] - pad && x < b[1] + pad && z > b[2] - pad && z < b[3] + pad && !(head.x > b[0] - pad && head.x < b[1] + pad && head.z > b[2] - pad && head.z < b[3] + pad))) { ok = (i - 1) / steps; break; }
      }
      if (ok < 1) { const t = Math.max(0.22, ok); want.set(head.x + (want.x - head.x) * t, head.y + (want.y - head.y) * t + (1 - t) * 0.35, head.z + (want.z - head.z) * t); }
    }
    const k = instant ? 1 : 1 - Math.pow(0.0005, dt);
    this.camera.position.lerp(want, k); this.lookCur.lerp(head, instant ? 1 : 1 - Math.pow(0.0001, dt));
    this.camera.lookAt(this.lookCur);
  }
  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.paused) return;
    this.updatePlayer(dt);
    for (const a of this.actors) a.update?.(dt);
    for (const h of this.hooks) h(dt);
    this.map?.update?.(dt, this.clock.elapsedTime);
    if (this.map?.groundAt) for (const a of this.actors) { if (!a.noGround && a.root.visible) a.root.position.y = this.map.groundAt(a.root.position.x, a.root.position.z); } // 인도처럼 한 단 높은 바닥
    if (this.mode === 'follow') this.updateFollow(dt);
    else if (this.mode === 'shot') {
      const k = 1 - Math.pow(0.02, dt);
      this.camera.position.lerp(this.shot.pos, k); this.lookCur.lerp(this.shot.look, k); this.camera.lookAt(this.lookCur);
    }
    const r = this.renderer;
    if (document.querySelector('body > .mg:not(.live3d)')) return; // 미니게임 중에는 본 화면을 그리지 않음 (휴대폰 그래픽 메모리 절약)
    this.autoQuality(dt);
    r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
    r.render(this.scene, this.camera);
    // 대화창 얼굴 초상
    const P = this.portrait;
    if (P && P.actor && P.rect) {
      const [x, y, w, h] = P.rect;
      const hp = P.actor.headPos(_v);
      const ry = P.actor.root.rotation.y;
      this.faceCam.position.set(hp.x + Math.sin(ry) * 0.75, hp.y + 0.02, hp.z + Math.cos(ry) * 0.75);
      this.faceCam.lookAt(hp.x, hp.y - 0.03, hp.z);
      this.faceCam.aspect = w / h; this.faceCam.updateProjectionMatrix();
      r.setScissorTest(true); r.setScissor(x, y, w, h); r.setViewport(x, y, w, h);
      const bg = this.scene.background; this.scene.background = P.bg || (this._pbg ||= new THREE.Color(0x16202b));
      const fog = this.scene.fog; this.scene.fog = null;
      r.shadowMap.autoUpdate = false;
      r.render(this.scene, this.faceCam);
      r.shadowMap.autoUpdate = true;
      this.scene.background = bg; this.scene.fog = fog;
      r.setScissorTest(false);
    }
  }
}
