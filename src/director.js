// 연출가: 인물 배치, 카메라 컷, 대사, 선택, 유대, 저장
import { THREE, loadCharacter, loadRobot, progress, releaseCharacters } from './engine.js';
import * as UI from './ui.js';
import { playMusic , playAmbience } from './audio.js';
import { runQuiz } from './quiz.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class Director {
  constructor(engine, state, save) {
    this.E = engine; this.state = state; this.saveFn = save;
    this.cast = {}; this.markers = []; this.names = {};
  }
  get P() { return this.E.map.points; }
  pt(p) { return p?.isVector3 ? p : (typeof p === 'string' ? this.P[p] : V(...p)); }

  /* ----- 장소·인물 ----- */
  async setMap(builder, cast) {
    UI.loading(true, '장소를 준비하는 중'); progress.loaded = 0; progress.total = 0;
    progress.onChange = () => UI.loadingProgress(progress.loaded, progress.total);
    // 이전 장소와 이번에 안 나오는 인물은 먼저 메모리에서 내림
    if (this.E.map) { this.E.scene.remove(this.E.map.group); this.E.map.dispose?.(); this.E.map = null; }
    this.E.clearActors();
    const keep = new Set(Object.entries(cast).filter(([, sp]) => !sp.robot).map(([id, sp]) => sp.model || id)); keep.add(this.mainId || 'audrey');
    await releaseCharacters(keep);
    const map = await builder();
    if (map.music !== undefined) playMusic(map.music); playAmbience(map.ambience || null); this.E.setMap(map); this.cast = {}; this.markers = [];
    for (const [id, spec] of Object.entries(cast)) {
      const actor = spec.robot ? await loadRobot(spec.robot, spec.name, spec.tint) : await loadCharacter(spec.model || id);
      actor.displayName = spec.name || actor.name; actor.root.visible = true; actor.root.position.y = 0;
      if (spec.at) this.place(actor, spec.at, spec.face);
      if (spec.y) actor.root.position.y = spec.y;
      this.E.add(actor); this.cast[id] = actor;
      if (spec.motions && actor.prepare) await actor.prepare(spec.motions);
      if (spec.anim) actor.play(spec.anim, 0);
    }
    progress.onChange = null; UI.loading(false);
    return map;
  }
  a(id) { return typeof id === 'string' ? this.cast[id] : id; }
  place(actor, at, face) {
    actor = this.a(actor); const p = this.pt(at); actor.root.position.set(p.x, 0, p.z);
    if (face !== undefined) { if (typeof face === 'number') actor.root.rotation.y = face; else actor.faceTowards(this.pt(face) || this.a(face).root.position, true); }
    actor.resetPhysics?.();
  }
  show(id, on = true) { this.a(id).root.visible = on; }
  face(id, target, instant = false) { const t = this.a(target)?.root?.position || this.pt(target); this.a(id).faceTowards(t, instant); }
  faceEach(a, b) { this.face(a, b); this.face(b, a); this.look(a, b); this.look(b, a); }
  look(id, target) { const A = this.a(id); A.lookAt?.(target ? (this.cast[target] || this.pt(target)) : null); }
  // 걷기
  async walk(id, to, { speed = 1.9, anim = 'walk', faceAfter } = {}) {
    const A = this.a(id), T = this.pt(to); A.play(anim, 0.25, 1, anim === 'walk' ? speed / 1.5 : 1);
    const start = A.root.position.clone(), dist = start.distanceTo(T); if (dist < 0.05) return;
    A.faceTowards(T);
    await new Promise(res => {
      let t = 0; const hook = dt => { t += dt * speed / dist; A.root.position.lerpVectors(start, T, Math.min(1, t)); if (t >= 1) { this.E.hooks.delete(hook); res(); } };
      this.E.hooks.add(hook);
    });
    A.play('idle', 0.3);
    if (faceAfter) this.face(id, faceAfter);
  }

  /* ----- 카메라 ----- */
  cam(spec, instant = true) {
    if (!spec) return;
    const E = this.E;
    if (spec === 'follow') { E.follow(true); return; }
    if (typeof spec === 'object' && spec.pos) { E.cutTo(this.pt(spec.pos), this.pt(spec.look), instant); return; }
    const [kind, x, y] = spec.split(':');
    const A = x && this.cast[x], B = y && this.cast[y];
    const head = act => act.headPos(new THREE.Vector3());
    const fwd = act => new THREE.Vector3(Math.sin(act.root.rotation.y), 0, Math.cos(act.root.rotation.y));
    if (kind === 'close' && A) { const hp = head(A), f = fwd(A), r = new THREE.Vector3(f.z, 0, -f.x); E.cutTo(hp.clone().addScaledVector(f, 1.05).addScaledVector(r, 0.22).add(V(0, 0.03, 0)), hp.clone().add(V(0, -0.04, 0)), instant); }
    else if (kind === 'xclose' && A) { const hp = head(A), f = fwd(A); E.cutTo(hp.clone().addScaledVector(f, 0.62).add(V(0, 0.02, 0)), hp, instant); }
    else if (kind === 'low' && A) { const hp = head(A), f = fwd(A), r = new THREE.Vector3(f.z, 0, -f.x); E.cutTo(new THREE.Vector3().copy(A.root.position).addScaledVector(f, 1.9).addScaledVector(r, -0.4).add(V(0, 0.55, 0)), hp.clone().add(V(0, -0.1, 0)), instant); }
    else if (kind === 'ots' && A && B) { // A의 어깨 너머로 B
      const ha = head(A), hb = head(B), back = ha.clone().sub(hb).setY(0).normalize(), r = new THREE.Vector3(back.z, 0, -back.x);
      E.cutTo(ha.clone().addScaledVector(back, 1.05).addScaledVector(r, 0.6).add(V(0, 0.12, 0)), hb.clone().addScaledVector(r, -0.12).add(V(0, -0.06, 0)), instant);
    }
    else if (kind === 'two' && A && B) { // 두 사람 옆에서
      const ha = head(A), hb = head(B), mid = ha.clone().add(hb).multiplyScalar(0.5), d = hb.clone().sub(ha).setY(0), n = new THREE.Vector3(-d.z, 0, d.x).normalize();
      const dist = Math.max(2.6, d.length() * 1.6); const side = y === undefined ? 1 : 1;
      E.cutTo(mid.clone().addScaledVector(n, dist * side).add(V(0, 0.15, 0)), mid.clone().add(V(0, -0.15, 0)), instant);
    }
    else if (kind === 'wide') { const s = this.E.map.shots?.[x]; if (s) E.cutTo(s[0], s[1], instant); }
    else if (kind === 'at') { const p = this.pt(x); E.cutTo(p.clone().add(V(1.1, 0.9, 1.3)), p, instant); }
  }

  /* ----- 대사 ----- */
  async line(id, text, o = {}) {
    const A = id && this.cast[id];
    // 함께 다니는 인물(예: 리암 이야기의 올리비아)이 멀리 떨어져 있으면 말하기 전에 곁으로 데려옴
    if (A && this.companions?.has(id) && A.root.visible && this.E.player && this.E.player !== A) {
      const P = this.E.player.root.position;
      if (P.distanceTo(A.root.position) > 6) { const f = this.E.player.root.rotation.y; A.root.position.set(P.x + Math.cos(f) * 1.1 - Math.sin(f) * 0.5, A.root.position.y, P.z - Math.sin(f) * 1.1 - Math.cos(f) * 0.5); A.faceTowards?.(P, true); }
    }
    // 그 자리에 없는 인물이 말하는지 점검 (테스트 기록용)
    if (id && !o.remote) { const P = this.E.player; if (!A) console.warn('ABSENT_SPEAKER not-in-cast', id, String(text).slice(0, 40)); else if (!A.root.visible) console.warn('ABSENT_SPEAKER hidden', id, String(text).slice(0, 40)); else if (P && P !== A && P.root.position.distanceTo(A.root.position) > 14) console.warn('ABSENT_SPEAKER far', id, P.root.position.distanceTo(A.root.position).toFixed(1), String(text).slice(0, 40)); }
    if (o.face && A) A.setFace(o.face);
    if (o.anim && A) A.play(o.anim);
    if (o.look && A) this.look(id, o.look);
    if (o.cam) this.cam(o.cam, o.smooth !== true);
    const name = o.name || A?.displayName || id || '';
    await UI.say(name, text, { actor: o.portrait === false ? null : (A?.vrm ? A : null), emph: !!o.emph });
  }
  async narr(text, o = {}) { if (o.cam) this.cam(o.cam); await UI.say('', text, { emph: !!o.emph }); }
  hide() { UI.hideDialog(); }

  /* ----- 선택 ----- */
  async choice(id, q, options, o = {}) {
    const r = await UI.choose(q, options.map(x => x.label), { timer: 0 }); // 이야기 선택지는 제한 시간 없음 (천천히 읽고 고르기)
    const opt = options[r.index];
    this.state.path[id] = r.index;
    if (opt.flag) this.state.flags[opt.flag] = true;
    this.save();
    return { ...r, opt };
  }
  bond(who, delta) {
    if (!delta) return;
    const b = this.state.bonds; b[who] = Math.max(0, Math.min(100, (b[who] ?? 30) + delta));
    UI.bondToast(this.names[who] || who, delta); this.save();
  }
  flag(k, v = true) { this.state.flags[k] = v; }
  has(k) { return !!this.state.flags[k]; }

  /* ----- 문항 ----- */
  async quiz(qid, npcName, ctx) {
    this.hide();
    const r = await runQuiz(qid, { npcName, ctx });
    const prev = this.state.quiz[qid];
    this.state.quiz[qid] = { correct: prev?.correct || r.correct, attempts: (prev?.attempts || 0) + r.attempts, wrong: (prev?.wrong || 0) + (r.wrongs?.length || 0), done: true };
    if (r.wrongs?.length && this.onWrong) r.wrongs.forEach(w => this.onWrong({ q: qid, at: Date.now(), ans: w.ans, n: w.n, ...r.info }));
    if (r.answerText) this.state.answers[qid] = r.answerText;
    this.save();
    return r;
  }

  /* ----- 표시 ----- */
  marker(at, color = 0xffd54f, big = false) {
    const p = this.pt(at);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.22 : 0.16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    m.scale.y = 1.6; m.position.set(p.x, (p.y || 0) + 2.25, p.z); this.E.scene.add(m);
    const hook = (dt) => { m.rotation.y += dt * 2; m.position.y = (p.y || 0) + 2.25 + Math.sin(performance.now() / 300) * 0.08; };
    this.E.hooks.add(hook);
    const rec = { m, remove: () => { this.E.scene.remove(m); this.E.hooks.delete(hook); } }; this.markers.push(rec); return rec;
  }
  // 탐험: 목표 지점까지 걸어가서 조사하면 끝남
  explore(objective, hotspots, { count } = {}) {
    UI.setObjective(objective, count || ''); UI.setExplore(true);
    this.E.follow(true);
    return new Promise(res => {
      const live = [];
      for (const hs of hotspots) {
        const mk = hs.marker !== false ? this.marker(hs.at, hs.color, hs.main) : null;
        const H = this.E.addHotspot({ pos: this.pt(hs.at), radius: hs.radius || 1.6, label: hs.label, enabled: hs.enabled, onInteract: async () => {
          if (hs.once !== false) { this.E.removeHotspot(H); mk?.remove(); }
          UI.setExplore(false);
          const out = await hs.run?.();
          if (out === 'end' || hs.end) { live.forEach(x => { this.E.removeHotspot(x.H); x.mk?.remove(); }); res(hs.id); return; }
          UI.setExplore(true); this.E.follow(); hs.after?.();
        } });
        live.push({ H, mk });
      }
      this.endExplore = (v) => { live.forEach(x => { this.E.removeHotspot(x.H); x.mk?.remove(); }); UI.setExplore(false); res(v); };
    });
  }
  save(scene) { if (scene) this.state.scene = scene; this.saveFn?.(this.state); }
}

// 「저장하고 나가기」로 이야기를 빠져나온 뒤에는 그 이야기의 남은 진행이 화면을 건드리지 않도록 멈춰 둠
{
  const never = () => new Promise(() => {});
  for (const k of ['setMap', 'walk', 'line', 'narr', 'choice', 'quiz', 'explore']) {
    const f = Director.prototype[k];
    Director.prototype[k] = function (...a) { return this.dead ? never() : f.apply(this, a); };
  }
  for (const k of ['place', 'show', 'face', 'faceEach', 'look', 'cam', 'hide', 'bond', 'save', 'marker']) {
    const f = Director.prototype[k];
    Director.prototype[k] = function (...a) { return this.dead ? undefined : f.apply(this, a); };
  }
}
