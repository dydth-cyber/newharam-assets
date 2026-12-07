// 리암 3장 액션 미니게임 「스마트팜 지키기」 — 체험관(3D)의 수직농장으로 몰려드는 고장 난 수분 드론을 눌러서 멈추게 하는 디펜스
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd, pick } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { makeDrone } from './mg_drone.js';
import { sfx } from './ui.js';

const DUR = 45;
export function playPestGuard(d, { slots, stand, camPos, camLook, spawnBox }) {
  return new Promise(async resolve => {
    const S = arena(d, 'pestguard'); const P = pops();
    const E = d.E, R = d.cast.riam, scene = E.scene;
    const root = new THREE.Group(); scene.add(root);
    // 작물 칸 표시 (잎 위에 얇은 고리)
    const crops = slots.map(p => { const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 24), new THREE.MeshBasicMaterial({ color: 0x69f0ae, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })); ring.position.copy(p).add(V3(0.08, 0, 0)); ring.rotation.y = Math.PI / 2; root.add(ring); return { p, hp: 100, ring, under: 0 }; });
    const beamM = new THREE.LineBasicMaterial({ color: 0x80d8ff, transparent: true, opacity: 0.9 });
    const st = {};
    const reset = () => {
      (st.pests || []).forEach(x => root.remove(x.g)); (st.beams || []).forEach(b => root.remove(b.l));
      crops.forEach(c => { c.hp = 100; c.under = 0; });
      Object.assign(st, { t: 0, pests: [], beams: [], next: 0.8, stopped: 0, over: false });
      R.root.position.copy(stand); R.faceTowards(camLook, true); R.play('idle');
    };
    const spawn = (big = false) => {
      const D = makeDrone(); const s = big ? 0.42 : 0.26; D.g.scale.setScalar(s); D.g.traverse(o => { if (o.isSpotLight || (o.isMesh && o.geometry.type === 'ConeGeometry')) o.visible = false; });
      const p = V3(rnd(spawnBox[0], spawnBox[1]), rnd(2.2, 3.6), rnd(spawnBox[2], spawnBox[3])); D.g.position.copy(p); root.add(D.g);
      const tgt = pick(crops.filter(c => c.hp > 0)) || crops[0];
      st.pests.push({ g: D.g, props: D.props, p, tgt, hp: big ? 2 : 1, big, sp: rnd(1.6, 2.3) + st.t * 0.02, ph: Math.random() * 6, state: 'fly', fall: 0, r: big ? 0.6 : 0.42 });
    };
    const zap = (ps) => {
      ps.hp--; const from = R.root.position.clone().add(V3(0, 1.3, 0));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, ps.g.position.clone()]), beamM); root.add(l); st.beams.push({ l, t: 0 });
      R.faceTowards(ps.g.position, true); R.play('point', 0.08);
      if (ps.hp <= 0) { ps.state = 'down'; st.stopped++; sfx('good'); P.add(ps.g.position.clone().add(V3(0, 0.4, 0)), '멈춤!', '#80d8ff'); } else { sfx('ok'); P.add(ps.g.position.clone().add(V3(0, 0.4, 0)), '한 번 더!', '#ffd54f'); }
    };
    S.onDown = p => {
      // 화면에서 가장 가까운 드론 (손가락 크기 고려해 넉넉히)
      let best = null, bd = S.mobile ? 62 : 44;
      for (const ps of st.pests) { if (ps.state !== 'fly' && ps.state !== 'eat') continue; const q = S.screen(ps.g.position); if (q.z > 1) continue; const dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < bd) { bd = dd; best = ps; } }
      if (best) zap(best); else sfx('tick');
    };
    const health = () => crops.reduce((a, c) => a + Math.max(0, c.hp), 0) / crops.length;
    const update = dt => {
      st.t += dt;
      st.next -= dt; if (st.next <= 0) { spawn(st.t > 18 && Math.random() < 0.3); if (st.t > 28 && Math.random() < 0.35) spawn(); st.next = Math.max(0.75, 1.9 - st.t * 0.03) * rnd(0.8, 1.2); }
      crops.forEach(c => c.under = 0);
      for (const ps of st.pests) {
        ps.props.forEach(b => b.rotation.y += dt * 40);
        if (ps.state === 'fly') {
          if (ps.tgt.hp <= 0) ps.tgt = pick(crops.filter(c => c.hp > 0)) || ps.tgt;
          const to = ps.tgt.p.clone().add(V3(0.5, 0.15, 0)); const dv = to.sub(ps.g.position); const L = dv.length();
          if (L < 0.12) ps.state = 'eat'; else { dv.multiplyScalar(Math.min(1, ps.sp * dt / L)); ps.g.position.add(dv); ps.g.position.y += Math.sin(st.t * 5 + ps.ph) * dt * 0.6; ps.g.position.x += Math.cos(st.t * 3 + ps.ph) * dt * 0.5; }
          ps.g.lookAt(ps.tgt.p.x, ps.g.position.y, ps.tgt.p.z);
        } else if (ps.state === 'eat') { ps.tgt.hp -= dt * (ps.big ? 13 : 8); ps.tgt.under = 1; ps.g.position.y += Math.sin(st.t * 18 + ps.ph) * dt * 0.4; }
        else if (ps.state === 'down') { ps.fall += dt; ps.g.position.y = Math.max(0.12, ps.g.position.y - dt * 1.6); ps.g.rotation.z = Math.min(0.5, ps.fall); ps.props.forEach(b => b.rotation.y -= dt * 40 * Math.min(1, ps.fall)); }
      }
      for (let i = st.pests.length - 1; i >= 0; i--) if (st.pests[i].fall > 2.2) { root.remove(st.pests[i].g); st.pests.splice(i, 1); }
      for (let i = st.beams.length - 1; i >= 0; i--) { const b = st.beams[i]; b.t += dt; if (b.t > 0.14) { root.remove(b.l); st.beams.splice(i, 1); } }
      crops.forEach(c => { c.ring.material.opacity = c.under ? 0.55 + Math.sin(st.t * 14) * 0.3 : c.hp <= 0 ? 0 : 0.18; c.ring.material.color.setHex(c.under ? 0xff5252 : 0x69f0ae); });
      if (R.state === 'point' && st.beams.length === 0 && Math.random() < 0.04) R.play('idle', 0.3);
      S.cam(camPos, camLook, 1);
      if (health() <= 0) S.end('over'); else if (st.t >= DUR) S.end('win');
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, '스마트팜 지키기', `남은 ${Math.max(0, Math.ceil(DUR - (st.t || 0)))}초 · 멈춤 ${st.stopped || 0}`);
      const hv = health(); const bw = Math.min(W - 40, 300); g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(20, 64, bw, 14); g.fillStyle = hv > 60 ? '#69f0ae' : hv > 30 ? '#ffd54f' : '#ff5252'; g.fillRect(20, 64, bw * hv / 100, 14);
      g.fillStyle = '#fff'; g.font = '800 12px "Noto Sans KR",sans-serif'; g.fillText(`작물 건강 ${Math.round(hv)}%`, 24, 92);
      // 드론 위 표적 원
      for (const ps of st.pests || []) if (ps.state === 'fly' || ps.state === 'eat') { const q = S.screen(ps.g.position); if (q.z > 1) continue; g.strokeStyle = ps.state === 'eat' ? '#ff5252' : 'rgba(255,213,79,.9)'; g.lineWidth = ps.big ? 3.5 : 2.5; g.beginPath(); g.arc(q.x, q.y, ps.big ? 26 : 19, 0, 7); g.stroke(); if (ps.big && ps.hp > 1) { g.fillStyle = '#ffd54f'; g.font = '900 12px sans-serif'; g.fillText('×2', q.x + 22, q.y - 16); } }
      P.draw(g, S, dt);
    };
    reset(); S.cam(camPos, camLook, 1);
    await S.panel(introHtml({ tag: '3장 · 액션', title: '스마트팜 지키기', mobile: S.mobile,
      story: '이웃 농장의 수분(꽃가루받이) 드론들이 고장 나서 수직농장 작물을 쪼아 대요! 리암의 전원 펄스로 드론을 하나씩 멈춰 주세요. 부수지 말고, 멈추기만!',
      rules: ['드론을 누르면(클릭) 멈춰서 바닥에 내려앉아요', '빨간 원 = 작물을 쪼는 중! 먼저 멈추기', '큰 드론은 두 번 눌러야 해요', '45초 동안 작물 건강 60% 이상 지키기 · ★★★: 85% 이상'],
      kb: '마우스로 드론 클릭', touch: '드론을 손가락으로 톡' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.t = DUR; crops.forEach(c => c.hp = 100); } };
      await S.countdown(draw);
      await S.loop(update, draw);
      const hv = health(); const stars = hv >= 85 ? 3 : hv >= 60 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: stars >= 2 ? '작물을 지켰다!' : '작물이 많이 상했어요', lines: [`작물 건강 <b>${Math.round(hv)}%</b> · 멈춘 드론 <b>${st.stopped}</b>대`, '★★: 60% 이상 · ★★★: 85% 이상'] }));
      if (again === 1) { scene.remove(root); R.play('idle'); S.finish(); resolve({ stars, health: Math.round(hv), stopped: st.stopped }); return; }
    }
  });
}
