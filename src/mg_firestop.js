// 리암 7장 주요 퀘스트 「불길 차단」 (과학 6-2-2 물질의 연소) — 본사 지하 배터리 저장소(3D)에서
// 퍼지는 불길마다 연소의 세 조건(탈 물질 · 산소 · 발화점 이상의 온도) 가운데 알맞은 하나를 없애는 실시간 퍼즐. 연습 판 → 2단계 → 3단계
import { THREE } from './engine.js';
import { introHtml, resultHtml, setGate, rnd } from './arcade.js';
import { arena, pops, V3, clamp } from './arena3d.js';
import { sfx } from './ui.js';

const TOOLS = [['탈 물질 없애기', '치우기'], ['산소 막기', '덮기 · 끄기'], ['온도 낮추기', '식히기 · 물']];
const TYPES = {
  paper: { name: '타는 종이 상자', ok: [1, 2], rate: 7, why: { 0: '불이 붙은 물건을 맨손으로 옮기면 위험해요. 덮어서 산소를 막거나, 물로 식혀요.' }, good: { 1: '덮개로 덮어 산소를 막았어요!', 2: '물을 뿌려 발화점 아래로 식혔어요!' } },
  unburnt: { name: '불티가 날아드는 상자 더미', ok: [0], rate: 9, why: { 1: '아직 불이 붙지 않았어요. 불길이 닿기 전에 탈 물질을 치워야 해요.', 2: '아직 불이 붙지 않았어요. 불길이 닿기 전에 탈 물질을 치워야 해요.' }, good: { 0: '탈 물질을 치워 불길이 번질 곳을 없앴어요!' } },
  oil: { name: '냉각유 기름 불', ok: [1], rate: 9, why: { 2: '기름 불에 물을 뿌리면 기름이 튀어 불이 번져요! 덮어서 산소를 막아요.', 0: '타고 있는 기름은 옮길 수 없어요. 덮어서 산소를 막아요.' }, good: { 1: '질식 덮개로 덮어 산소를 막았어요!' } },
  hot: { name: '과열된 배터리 탱크', ok: [2], rate: 8, why: { 0: '탱크는 무거워 옮길 수 없어요. 아직 불꽃은 없으니 온도를 낮춰요.', 1: '아직 불꽃은 없어요. 뜨거워진 탱크를 식혀 발화점에 닿지 않게 해요.' }, good: { 2: '냉각수로 식혀 발화점 아래로 낮췄어요!' } },
  fan: { name: '불에 바람을 보내는 환풍기', ok: [1], rate: 8, why: { 0: '환풍기는 타는 물질이 아니에요. 환풍기가 불에 산소를 보내고 있어요.', 2: '환풍기를 식혀도 바람은 계속 불어요. 꺼서 산소를 막아요.' }, good: { 1: '환풍기를 꺼 불에 들어가는 산소를 줄였어요!' } },
};
let _ft; function flameTex() { if (_ft) return _ft; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 92, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,60,.95)'); gr.addColorStop(0.6, 'rgba(255,90,20,.6)'); gr.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); g.bezierCurveTo(70, 60, 60, 128, 32, 128); g.bezierCurveTo(4, 128, -6, 60, 32, 0); g.fill(); return _ft = new THREE.CanvasTexture(c); }
let _st; function smokeTex() { if (_st) return _st; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(70,70,70,.7)'); gr.addColorStop(1, 'rgba(40,40,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return _st = new THREE.CanvasTexture(c); }
const LEVELS = [
  { title: '연습 판', list: [['box', 'paper'], ['tankA', 'hot']], speed: 0.6 },
  { title: '2단계', list: [['oil', 'oil'], ['boxNext', 'unburnt'], ['fan', 'fan']], speed: 0.85 },
  { title: '3단계', list: [['boxFar', 'paper'], ['tankB', 'hot'], ['fan', 'fan'], ['box', 'unburnt']], speed: 1.0 },
];

export function playFireStop(d) {
  return new Promise(async resolve => {
    const S = arena(d, 'firestop'); const P = pops();
    const E = d.E, R = d.cast.riam, map = E.map, root = new THREE.Group(); map.group.add(root);
    if (map.overhead) map.overhead.visible = false;
    const st = {};
    const mkHazard = ([pk, type]) => {
      const pos = map.hazards[pk].clone(); const g = new THREE.Group(); g.position.copy(pos); root.add(g);
      const fl = [], sm = [];
      const isFire = type === 'paper' || type === 'oil';
      for (let i = 0; i < (isFire ? 6 : 0); i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(rnd(-0.4, 0.4), 0.5, rnd(-0.4, 0.4)); g.add(sp); fl.push(sp); }
      for (let i = 0; i < (type === 'fan' || type === 'unburnt' ? 0 : 4); i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false })); g.add(sp); sm.push({ sp, t: Math.random() * 3 }); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
      let tank = null; if (type === 'hot') tank = Object.values(map.tanks).find(t => t.g.position.distanceTo(pos) < 0.5);
      if (type === 'fan') map.fan.set(true);
      return { pk, type, T: TYPES[type], g, fl, sm, ring, tank, heat: type === 'unburnt' ? 10 : 30, done: false, flash: 0 };
    };
    const clearLevel = () => { (st.hz || []).forEach(h => root.remove(h.g)); Object.values(map.tanks).forEach(t => t.body.material.emissive?.setHex(0)); };
    const startLevel = i => { clearLevel(); st.lv = i; st.hz = LEVELS[i].list.map(mkHazard); st.msg = `${LEVELS[i].title} — 불길 ${st.hz.length}곳`; st.msgT = 2.5; R.root.position.copy(map.points?.spawn || V3(0, 0, 5.8)); };
    const reset = () => { Object.assign(st, { t: 0, safety: 100, wrong: 0, msg: '', msgT: 0, lv: 0 }); startLevel(0); R.play('idle'); };
    const near = () => { const p = R.root.position; let best = null, bd = 1.9; for (const h of st.hz) { if (h.done) continue; const dd = Math.hypot(h.g.position.x - p.x, h.g.position.z - p.z); if (dd < bd) { bd = dd; best = h; } } return best; };
    const use = k => {
      const h = near(); if (!h) { st.msg = '불길 가까이(주황 고리 안) 가서 써요'; st.msgT = 1.8; sfx('tick'); return; }
      R.faceTowards(h.g.position, true); R.play('point', 0.08); setTimeout(() => R.state === 'point' && R.play('idle', 0.2), 500);
      if (h.T.ok.includes(k)) {
        h.done = true; sfx('good'); h.fl.forEach(f => f.visible = false); h.ring.visible = false;
        if (h.type === 'fan') map.fan.set(false); if (h.tank) h.tank.body.material.emissive?.setHex(0);
        if (h.type === 'unburnt') h.g.visible = false;
        st.msg = h.T.good[k]; st.msgT = 2.6; P.add(h.g.position.clone().add(V3(0, 1.8, 0)), TOOLS[k][0], '#69f0ae');
      } else {
        st.wrong++; st.safety = Math.max(0, st.safety - 8); h.heat = Math.min(100, h.heat + 18); sfx('bad'); S.shake = 6;
        st.msg = h.T.why[k] || '다른 조건을 없애 봐요.'; st.msgT = 4.2; P.add(h.g.position.clone().add(V3(0, 1.8, 0)), '불길이 커졌다!', '#ff8a80');
      }
    };
    const btnRects = () => { const W = S.W, H = S.H, bw = Math.min(150, (W - 40) / 3 - 8), bh = S.mobile ? 62 : 58; return TOOLS.map((_, i) => ({ x: W - 20 - (3 - i) * (bw + 8), y: H - bh - 14, w: bw, h: bh })); };
    S.onDown = p => { const r = btnRects().findIndex(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); if (r >= 0) return use(r); S.joy = { x0: p.x, y0: p.y, x: p.x, y: p.y }; };
    S.onMove = t => { if (S.joy) { S.joy.x = t.x; S.joy.y = t.y; } };
    S.onUp = () => { S.joy = null; };
    const update = dt => {
      st.t += dt; st.msgT = Math.max(0, st.msgT - dt);
      if (S.any('1')) use(0); if (S.any('2')) use(1); if (S.any('3')) use(2);
      const k = S.stick(), p = R.root.position;
      if (Math.hypot(k.x, k.y) > 0.1) { p.x += k.x * 3.8 * dt; p.z -= k.y * 3.8 * dt; E.collide(p); R.turnGoal = Math.atan2(k.x, -k.y); R.play('run', 0.15, 1, 1.1); } else if (R.state === 'run') R.play('idle', 0.2);
      const sp = LEVELS[st.lv].speed;
      for (const h of st.hz) {
        h.ring.rotation.z += dt * 0.8;
        if (h.done) continue;
        h.heat += h.T.rate * sp * dt;
        if (h.heat >= 100) {
          if (h.type === 'unburnt') { h.type = 'paper'; h.T = TYPES.paper; for (let i = 0; i < 6; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(rnd(-0.4, 0.4), 0.5, rnd(-0.4, 0.4)); h.g.add(f); h.fl.push(f); } st.msg = '상자 더미에 불이 옮겨붙었어요! 이제는 덮거나 식혀야 해요.'; st.msgT = 3.4; }
          st.safety = Math.max(0, st.safety - 15); h.heat = 55; sfx('bad'); S.shake = 9; P.add(h.g.position.clone().add(V3(0, 2, 0)), '불길이 번졌다!', '#ff5252');
        }
        const s = 0.6 + h.heat / 100 * 1.1;
        h.fl.forEach((f, i) => { const fl = 0.85 + Math.sin(st.t * 14 + i * 2.1) * 0.15; f.scale.set(0.55 * s * fl, 1.0 * s * fl, 1); f.position.y = 0.45 * s; });
        h.sm.forEach(o => { o.t += dt; const a = (o.t % 3) / 3; o.sp.position.set(Math.sin(o.t) * 0.3, 0.8 + a * 2.6, Math.cos(o.t * 0.7) * 0.3); o.sp.scale.setScalar(0.6 + a * 1.6); o.sp.material.opacity = 0.7 * (1 - a); });
        if (h.tank) { const m = h.tank.body.material; if (m.emissive) { m.emissive.setRGB(0.6 * h.heat / 100 * (0.7 + 0.3 * Math.sin(st.t * 6)), 0.05, 0); } }
        h.ring.material.color.setHex(h.heat > 75 ? 0xff1744 : 0xff7043);
      }
      if (st.hz.every(h => h.done)) { if (st.lv < LEVELS.length - 1) { startLevel(st.lv + 1); sfx('up'); } else { S.end('win'); return; } }
      if (st.safety <= 0) { S.end('over'); return; }
      S.cam(V3(p.x, 10, Math.min(p.z + 3.4, 6.0)), V3(p.x, 0, p.z - 1.2), 1 - Math.pow(0.02, dt));
    };
    let lastT = performance.now();
    const draw = (g, W, H) => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      g.clearRect(0, 0, W, H);
      S.hud(g, `불길 차단 · ${LEVELS[st.lv || 0].title}`, `안전 ${Math.round(st.safety ?? 100)}% · 남은 불길 ${(st.hz || []).filter(h => !h.done).length}`);
      const bw = Math.min(W - 40, 280); g.fillStyle = 'rgba(8,14,22,.6)'; g.fillRect(20, 62, bw, 10); g.fillStyle = st.safety > 60 ? '#69f0ae' : st.safety > 30 ? '#ffd54f' : '#ff5252'; g.fillRect(20, 62, bw * (st.safety ?? 100) / 100, 10);
      // 불길 이름표 + 열기 막대
      for (const h of st.hz || []) { if (h.done) continue; const q = S.screen(h.g.position.clone().add(V3(0, 2.3, 0))); if (q.z > 1) continue;
        g.textAlign = 'center'; g.font = '800 13px "Noto Sans KR",sans-serif'; const tw = g.measureText(h.T.name).width + 16; g.fillStyle = 'rgba(8,14,22,.72)'; g.fillRect(q.x - tw / 2, q.y - 20, tw, 32); g.fillStyle = '#fff'; g.fillText(h.T.name, q.x, q.y - 6);
        g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(q.x - tw / 2 + 6, q.y + 3, tw - 12, 5); g.fillStyle = h.heat > 75 ? '#ff1744' : '#ff9100'; g.fillRect(q.x - tw / 2 + 6, q.y + 3, (tw - 12) * Math.min(1, h.heat / 100), 5); g.textAlign = 'left'; }
      // 안내 문장
      if (st.msgT > 0 && st.msg) { g.font = '800 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; const tw = Math.min(W - 40, g.measureText(st.msg).width + 28); g.fillStyle = 'rgba(8,14,22,.85)'; g.fillRect(W / 2 - tw / 2, 84, tw, 34); g.fillStyle = '#ffe082'; g.fillText(st.msg, W / 2, 106, W - 60); g.textAlign = 'left'; }
      // 도구 버튼
      const nh = near && st.hz ? near() : null;
      btnRects().forEach((b, i) => { g.fillStyle = nh ? 'rgba(13,71,161,.85)' : 'rgba(8,14,22,.6)'; g.fillRect(b.x, b.y, b.w, b.h); g.strokeStyle = '#90caf9'; g.lineWidth = 2; g.strokeRect(b.x, b.y, b.w, b.h);
        g.fillStyle = '#fff'; g.font = '900 15px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(`${'①②③'[i]} ${TOOLS[i][0]}`, b.x + b.w / 2, b.y + 25, b.w - 8); g.font = '600 12px "Noto Sans KR",sans-serif'; g.fillStyle = '#bbdefb'; g.fillText(TOOLS[i][1] + (S.mobile ? '' : `  (${i + 1})`), b.x + b.w / 2, b.y + 45, b.w - 8); g.textAlign = 'left'; });
      P.draw(g, S, dt); S.drawStick(g);
    };
    reset(); S.cam(V3(0, 10, 6.0), V3(0, 0, 4.6), 1);
    await S.panel(introHtml({ tag: '7장 · 주요 퀘스트 · 과학 6-2-2 물질의 연소', title: '불길 차단', mobile: S.mobile,
      story: '본사 지하 배터리 저장소에 불이 났어요. 9년 전과 같은 수입 배터리예요. 불이 타려면 <b>탈 물질 · 산소 · 발화점 이상의 온도</b>가 모두 있어야 해요. 불길마다 셋 중 알맞은 하나를 없애요!',
      rules: ['불길 가까이 가서 ① 탈 물질 없애기 ② 산소 막기 ③ 온도 낮추기 중 하나를 골라요', '틀린 방법을 쓰면 불길이 커지고 안전 게이지가 줄어요 (예: 기름 불에 물)', '연습 판 → 2단계 → 3단계 · 안전 게이지가 0이 되면 실패', '★★★: 안전 70% 이상 + 틀린 방법 1번 이하'],
      kb: '방향키·WASD 이동 · 숫자 1 · 2 · 3 도구', touch: '화면을 끌어 이동 · 오른쪽 아래 도구 버튼' }));
    for (;;) {
      reset(); window.__ARC = { win: () => { st.hz.forEach(h => h.done = true); st.lv = LEVELS.length - 1; } };
      await S.countdown(draw);
      const res = await S.loop(update, draw);
      R.play('idle', 0.2);
      const stars = res !== 'win' ? 1 : (st.safety >= 70 && st.wrong <= 1) ? 3 : st.safety >= 40 ? 2 : 1;
      setGate(stars);
      const again = await S.panel(resultHtml({ stars, title: res === 'win' ? '불길을 모두 막았다!' : '불길이 너무 커졌어요', lines: [`안전 게이지 <b>${Math.round(st.safety)}%</b> · 틀린 방법 <b>${st.wrong}</b>번`, '연소의 조건: 탈 물질 · 산소 · 발화점 이상의 온도 — 하나만 없애도 불은 꺼져요', '★★★: 안전 70% 이상 + 틀린 방법 1번 이하 · ★★: 안전 40% 이상'] }));
      if (again === 1) { clearLevel(); scene_restore(); S.finish(); resolve({ stars, safety: Math.round(st.safety), wrong: st.wrong }); return; }
    }
    function scene_restore() { if (map.overhead) map.overhead.visible = true; map.fan.set(false); }
  });
}
