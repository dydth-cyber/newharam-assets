import { setGate, applyGate } from './arcade.js';
// 주요 퀘스트 「마음을 여는 면담」 — 국어 6-2-2 궁금한 점을 해결해요(면담)
// 목적 정하기 → 질문 준비 → 예의 있게 묻기(마음 게이지) → 내용 정리
import { h, esc, sfx } from './ui.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PURPOSE = {
  right: '9년 전 하람 타워에서 있었던 일과, 그때 구조된 아이에 대해 알아보기',
  wrong: [['빵집에서 가장 잘 팔리는 빵 알아보기', '궁금한 점과 관계없는 목적이에요. 오드리가 알고 싶은 건 기억 속 아이예요.'],
    ['옛 주거구역에 대해 아무거나 물어보기', '목적이 너무 넓으면 질문도 흐려져요. 무엇을 알고 싶은지 좁혀 보세요.'],
    ['그날 불이 누구 잘못인지 아주머니에게 따지기', '면담은 따지는 자리가 아니라 궁금한 것을 듣는 자리예요.']],
};
// [질문, 알맞음, 까닭]
const QPOOL = [
  ['하람 타워는 어떤 곳이었나요?', 1], ['그날 아이들은 어떻게 대피했나요?', 1], ['그때 돌봄 로봇이 무엇을 했는지 보셨나요?', 1],
  ['구조된 아기는 지금 어디서 지내는지 아시나요?', 1], ['그 아기의 가족은 어떤 분들이었나요?', 1],
  ['아주머니는 나이가 어떻게 되세요?', 0, '면담 목적과 관계없고, 함부로 묻기 어려운 개인 정보예요.'],
  ['불이 난 게 아주머니 탓은 아니었죠?', 0, '상대를 탓하는 질문은 마음을 닫게 해요.'],
  ['빵 하나만 그냥 주시면 안 돼요?', 0, '면담 목적과 관계없는 부탁이에요.'],
  ['아주머니 집 통장에 돈은 많으세요?', 0, '목적과 관계없는 사생활 질문이에요.'],
  ['요즘 날씨 덥죠?', 0, '인사로는 괜찮지만 면담 질문 목록에 넣을 만큼 목적과 관계있지 않아요.'],
];
// 예절 장면: [상황, [보기, 점수(+/-), 반응]]
const MANNER = [
  { tag: '시작', say: '(빵집 문을 열자 아주머니가 반죽을 하다 고개를 든다.) "어서 와요. 빵 사러 왔어요?"', opts: [
    ['안녕하세요. 저는 오드리라고 합니다. 여쭤보고 싶은 것이 있어서 왔는데, 잠깐 시간 괜찮으실까요?', 15, '"…그래요. 손 좀 씻고 올게."'],
    ['9년 전 화재에 대해 말해 주세요.', -20, '"…다짜고짜요?" 아주머니의 손이 멈췄다.'],
    ['빵은 필요 없습니다. 질문만 하겠습니다.', -15, '"그럼 장사 방해하러 온 거네요."']] },
  { tag: '허락', say: '"그래요, 뭘 물어보려고요?"', opts: [
    ['나중에 정리하려고 하는데, 말씀하신 내용을 수첩에 적어도 될까요?', 15, '"적는 거야 괜찮아요. 대신 이상하게 쓰진 말고요."'],
    ['(허락 없이 녹음을 시작한다)', -25, '"그거, 지금 녹음하는 거예요?" 아주머니 얼굴이 굳었다.'],
    ['적는 건 제 마음이니까 신경 쓰지 마세요.', -20, '"…말을 참 정 없게 하네요."']] },
  { tag: '질문', say: null, opts: null }, // 준비한 질문을 차례로 (예의 있게 바꿔 묻기)
  { tag: '기다림', say: '(엘라 이야기가 나오자 아주머니가 앞치마로 눈가를 누르며 한참 말이 없다.)', opts: [
    ['(조용히 기다린다) …천천히 말씀하셔도 괜찮아요.', 20, '"…고마워요. 오랜만에 그 애 이름을 말해 봐서."'],
    ['그래서 그다음은요? 시간이 많지 않습니다.', -25, '"…오늘은 여기까지 해요."'],
    ['울지 마세요. 다음 질문으로 넘어가겠습니다.', -15, '"말 참 쉽게 하네요."']] },
  { tag: '마무리', say: '"이제 다 물어본 거예요?"', opts: [
    ['네. 힘든 이야기를 들려주셔서 정말 감사합니다. 정리한 내용은 잘 간직하겠습니다.', 15, '"…그래요. 그 아기, 지금은 저기 **토니네 수리점**에서 커요. 찾거든 잘 지내는지 나한테도 알려 줘요."'],
    ['네. (인사 없이 문을 나선다)', -15, '"…인사도 없이 가네."'],
    ['더 물어볼 게 생기면 내일 또 오겠습니다. 문 열어 두세요.', -10, '"내 가게는 내가 열고 닫아."']] },
];
// 질문별 아주머니 대답 (이야기 단서)
const ANSWER = {
  '하람 타워는 어떤 곳이었나요?': '"저 언덕 위 열두 층짜리 아파트였어요. 아래층엔 **넥서스 배터리 저장소**가 있었고요. 그해 여름은 유난히 더웠죠."',
  '그날 아이들은 어떻게 대피했나요?': '"연기가 계단까지 찼어요. 어른들이 아이들부터 업고 뛰었죠. **엘라는… 아기를 맡기고 다시 올라갔어요**. 옆집 할아버지가 안 나왔다고."',
  '그때 돌봄 로봇이 무엇을 했는지 보셨나요?': '"봤어요. **도담**이라고 불렀죠. 그 로봇이 **아기를 꼭 안고 계단을 내려왔어요**. 신문엔 로봇이 고장 나서 불이 났다고 났지만… 난 그 말 안 믿어요."',
  '구조된 아기는 지금 어디서 지내는지 아시나요?': '"엘라 오빠가 데려다 키운대요. 저기, 간판 걸린 수리점. **토니네요**."',
  '그 아기의 가족은 어떤 분들이었나요?': '"엘라는 동네 아이들 숙제 봐 주던 착한 동생이었어요. 오빠 **토니**는 무뚝뚝해도 뭐든 고쳐 주고요."',
};
const NOTES = [
  ['하람 타워 아래층에 넥서스 배터리 저장소가 있었다.', 0], ['돌봄 로봇 도담이 아기를 안고 계단을 내려왔다.', 0], ['엘라는 이웃을 구하러 다시 올라갔다.', 0], ['아기는 지금 토니 수리점에서 지낸다.', 0],
  ['도담은 고장 난 것이 아니었을지도 모른다.', 1], ['토니는 그 일을 아직도 잊지 못했을 것이다.', 1],
  ['빵집의 단팥빵은 2,000원이다.', 2], ['빵집 앞 화분이 시들었다.', 2],
];
const NCATS = ['들은 내용 (사실)', '내 생각 (짐작)', '면담과 관계없음'];

export function playInterview() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgi'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg"></div>
      <div class="mghud"><div class="mgstage" id="iStage"></div><div class="mgscore"><span class="iheart">마음 열림</span><span class="itrust"><i id="iTrust"></i></span></div><div class="mgprog"><i id="iProg"></i></div></div>
      <div class="ggarea" id="iArea"></div><div class="mgflash" id="iFlash"></div><div class="mgpanel show" id="iPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, trust = 50, steps = 0, closes = 0; const TOTAL = 4; let chosenQs = [];
    const flash = (k, t) => { const f = $('#iFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const hud = s => { if (s) $('#iStage').textContent = s; $('#iProg').style.width = (steps / TOTAL * 100) + '%'; const t = $('#iTrust'); t.style.width = trust + '%'; t.className = trust < 30 ? 'low' : trust > 70 ? 'high' : ''; };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#iPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); res(+b.dataset.o); }); });
    const card = (html) => { const A = $('#iArea'); A.innerHTML = `<div class="gcard inote">${html}</div>`; A.scrollTop = 0; return A; };
    const wait = ms => new Promise(r => setTimeout(r, ms));

    /* 1단계: 목적 */
    const purpose = () => new Promise(res => {
      const opts = shuffle([[PURPOSE.right, null], ...PURPOSE.wrong]);
      const A = card(`<p class="itag">면담 수첩 · 1</p><p class="gq">면담하기 전에 <b>무엇을 알고 싶은지(목적)</b>부터 정해요. 오드리의 면담 목적으로 가장 알맞은 것은?</p>
        <div class="opts">${opts.map(([t], i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③④'[i]}</span><span>${esc(t)}</span></button>`).join('')}</div><p class="ghint" id="iHint">목적이 분명해야 알맞은 질문을 고를 수 있어요.</p>`);
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => { const o = opts[+b.dataset.i]; if (!o[1]) { sfx('good'); flash('good', '목적 확정'); b.classList.add('sel'); setTimeout(res, 800); } else { mistakes++; sfx('bad'); flash('bad', '다시 보세요'); b.classList.add('wrong'); $('#iHint').textContent = o[1]; } });
      window.__MGI = { solve: () => A.querySelector(`.opt[data-i="${opts.findIndex(o => !o[1])}"]`).click() };
    });

    /* 2단계: 질문 준비 */
    const prepare = () => new Promise(res => {
      const good = shuffle(QPOOL.filter(q => q[1])).slice(0, 4), bad = shuffle(QPOOL.filter(q => !q[1])).slice(0, 4);
      const pool = shuffle([...good, ...bad]); const sel = new Set();
      const A = card(`<p class="itag">면담 수첩 · 2</p><p class="gq"><b>목적에 맞는 질문</b> 4개를 골라 수첩에 적으세요. 개인 정보를 캐거나, 상대를 탓하거나, 목적과 관계없는 질문은 빼요.</p>
        <div class="tapw">${pool.map(([t], i) => `<button class="tseg" data-i="${i}">${esc(t)}</button>`).join('')}</div><p class="tnote2">고른 질문: <b id="iCnt">0</b> / 4</p>
        <div class="gbtns"><button class="btn" id="iOk" disabled>수첩에 적기</button></div><p class="ghint" id="iHint"></p>`);
      A.querySelectorAll('.tseg').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (sel.has(i)) sel.delete(i); else { if (sel.size >= 4) return; sel.add(i); } b.classList.toggle('sel', sel.has(i)); b.classList.remove('wrong'); sfx('tick'); $('#iCnt').textContent = sel.size; $('#iOk').disabled = sel.size !== 4; });
      $('#iOk').onclick = () => {
        const wrong = [...sel].filter(i => !pool[i][1]);
        if (!wrong.length) { chosenQs = [...sel].map(i => pool[i][0]); sfx('good'); flash('good', '질문 준비 완료'); setTimeout(res, 800); return; }
        mistakes++; sfx('bad'); flash('bad', '다시 보세요');
        wrong.forEach(i => A.querySelector(`.tseg[data-i="${i}"]`).classList.add('wrong'));
        $('#iHint').innerHTML = `<b>빼야 할 질문이 있어요.</b> ${esc(pool[wrong[0]][2])}`;
      };
      window.__MGI = { solve: () => { A.querySelectorAll('.tseg.sel').forEach(b => b.click()); pool.forEach((q, i) => { if (q[1]) A.querySelector(`.tseg[data-i="${i}"]`).click(); }); $('#iOk').click(); } };
    });

    /* 3단계: 예의 있게 묻기 (마음 게이지) */
    const bubble = (who, t, cls = '') => `<div class="ibub ${who} ${cls}"><b>${who === 'gm' ? '빵집 아주머니' : '오드리'}</b><span>${esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</span></div>`;
    const askRound = (say, opts) => new Promise(res => {
      const o = shuffle(opts.map((x, i) => ({ t: x[0], v: x[1], r: x[2], i })));
      const A = card(`<p class="itag">면담 · 예절</p>${say ? bubble('gm', say) : ''}<p class="gq2">오드리는 어떻게 말할까?</p>
        <div class="opts">${o.map((x, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(x.t)}</span></button>`).join('')}</div><div id="iReply"></div>`);
      let lock = false;
      const optsEl = A.querySelector('.opts'), q2 = A.querySelector('.gq2');
      // 고른 뒤에는 보기를 숨기고 대답만 크게 보여 줌 → [다음]을 눌러야 넘어감 (모바일에서 스크롤 없이 읽기)
      const showReply = (x, ok) => new Promise(r => {
        optsEl.style.display = 'none'; q2.style.display = 'none';
        $('#iReply').innerHTML = `<div class="irep">${bubble('au', x.t)}${bubble('gm', x.r, ok ? 'ans' : '')}</div>
          <div class="gbtns"><button class="btn" id="iNext">${ok ? '다음' : '다시 골라 보기'}</button></div>`;
        A.scrollTop = 0; $('#iReply').scrollIntoView({ block: 'nearest' });
        $('#iNext').onclick = () => { sfx('tick'); r(); };
      });
      A.querySelectorAll('.opt').forEach(b => b.onclick = async () => {
        if (lock) return; lock = true; const x = o[+b.dataset.i];
        trust = Math.max(0, Math.min(100, trust + x.v)); hud();
        if (x.v > 0) { sfx('good'); flash('good', '마음이 열려요'); b.classList.add('sel'); await showReply(x, true); res(true); }
        else {
          mistakes++; sfx('bad'); flash('bad', '마음이 닫혀요'); b.classList.add('wrong');
          if (trust <= 0) { await showReply(x, false); return res('closed'); }
          await showReply(x, false);
          $('#iReply').innerHTML = ''; optsEl.style.display = ''; q2.style.display = ''; b.disabled = true; b.classList.add('used');
          lock = false; A.querySelectorAll('.opt').forEach(z => z.classList.remove('wrong'));
        }
      });
      window.__MGI = { solve: () => { const n = A.querySelector('#iNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${o.findIndex(x => x.v > 0)}"]`).click(); } };
    });
    const questionRound = (q) => {
      const core = q.replace(/\?$/, '');
      const POL = [`혹시 괜찮으시다면 여쭤봐도 될까요? ${q}`, `${q} 기억나시는 만큼만 말씀해 주셔도 괜찮습니다.`, `실례지만 한 가지 여쭙겠습니다. ${q}`];
      const RUDE = [[`${core}? 빨리 대답해 주세요.`, -20, '"재촉하면 생각이 더 안 나요."'], [`${core}? 그것도 모르세요?`, -25, '"…내가 시험 보는 학생이에요?"'],
        [`제가 바쁘니까 짧게 대답해 주세요. ${q}`, -20, '"바쁘면 다음에 와요."'], [`${q} 대답 안 하시면 다른 분께 물어보겠습니다.`, -20, '"그럼 그렇게 해요."']];
      return askRound(null, [[pick(POL), 10, ANSWER[q] || '"…그건 잘 모르겠네요."'], ...shuffle(RUDE).slice(0, 2)]);
    };
    const manners = async () => {
      for (const m of MANNER) {
        if (m.tag === '질문') {
          let waited = false; const qs = chosenQs.slice().sort((a, b) => (a.includes('어디서') ? 1 : 0) - (b.includes('어디서') ? 1 : 0));
          for (let k = 0; k < qs.length; k++) {
            hud(`3단계 · 예의 있게 묻기 (질문 ${k + 1}/${qs.length})`);
            const r = await questionRound(qs[k]); if (r === 'closed') return 'closed';
            if (!waited && (ANSWER[qs[k]] || '').includes('엘라')) { waited = true; const w = await askRound(MANNER[3].say, MANNER[3].opts); if (w === 'closed') return 'closed'; }
          }
          continue;
        }
        if (m.tag === '기다림') continue;
        hud(`3단계 · 예의 있게 묻기 (${m.tag})`);
        const r = await askRound(m.say, m.opts); if (r === 'closed') return 'closed';
      }
      return true;
    };

    /* 4단계: 내용 정리 */
    const organize = () => new Promise(res => {
      const items = shuffle([...shuffle(NOTES.filter(n => n[1] === 0)).slice(0, 3), ...shuffle(NOTES.filter(n => n[1] === 1)).slice(0, 2), ...shuffle(NOTES.filter(n => n[1] === 2)).slice(0, 1)]);
      const pk = {};
      const A = card(`<p class="itag">면담 보고서</p><p class="gq">수첩의 메모를 보고서에 옮겨요. 아주머니에게 <b>들은 내용</b>과 오드리의 <b>짐작</b>을 섞지 말고, <b>관계없는 메모</b>는 빼요.</p>
        <table class="gtab irep"><tr><th>면담 목적</th><td>${esc(PURPOSE.right)}</td></tr><tr><th>면담 대상</th><td>옛 주거구역 빵집 아주머니 (하람 타워 옛 주민)</td></tr></table>
        <div class="cls">${items.map(([t], i) => `<div class="crow"><span class="ct">${esc(t)}</span><span class="cb">${NCATS.map((c, k) => `<button class="cbtn" data-i="${i}" data-k="${k}">${esc(c)}</button>`).join('')}</span></div>`).join('')}</div>
        <div class="gbtns"><button class="btn" id="iOk" disabled>보고서 완성</button></div><p class="ghint" id="iHint">"~였다/~했다"처럼 아주머니가 직접 말한 것은 사실, "~일지도 모른다/~것이다"는 짐작이에요.</p>`);
      A.querySelectorAll('.cbtn').forEach(b => b.onclick = () => { const i = +b.dataset.i; pk[i] = +b.dataset.k; A.querySelectorAll(`.cbtn[data-i="${i}"]`).forEach(x => x.classList.toggle('sel', x === b)); sfx('tick'); $('#iOk').disabled = Object.keys(pk).length !== items.length; });
      $('#iOk').onclick = () => {
        const good = items.every(([, c], i) => pk[i] === c);
        A.querySelectorAll('.crow').forEach((r, i) => r.classList.toggle('wrong', pk[i] !== items[i][1]));
        if (good) { sfx('good'); flash('good', '보고서 완성'); setTimeout(res, 900); } else { mistakes++; sfx('bad'); flash('bad', '다시 보세요'); }
      };
      window.__MGI = { solve: () => { items.forEach(([, c], i) => A.querySelector(`.cbtn[data-i="${i}"][data-k="${c}"]`).click()); $('#iOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 궁금한 점을 해결해요(면담)</small><h1>마음을 여는 면담</h1><p>기억 속 아이를 찾으려면, 9년 전을 기억하는 주민의 이야기를 들어야 한다.</p>
        <ul class="rules"><li><b>1 목적 정하기</b> — 무엇을 알고 싶은지 정해요.</li><li><b>2 질문 준비</b> — 목적에 맞는 질문만 골라요.</li><li><b>3 예의 있게 묻기</b> — 말투에 따라 <b>마음 열림</b> 게이지가 오르내려요. 0이 되면 아주머니가 마음을 닫아요.</li><li><b>4 내용 정리</b> — 들은 사실과 내 짐작을 나눠 보고서를 써요.</li></ul>
        <div class="mgbtns"><button class="btn" data-o="1">면담 시작</button></div>`);
      hud('1단계 · 목적 정하기'); await purpose(); steps++;
      hud('2단계 · 질문 준비'); await prepare(); steps++;
      for (;;) {
        trust = 50; hud('3단계 · 예의 있게 묻기');
        const r = await manners(); if (r === true) break;
        closes++;
        await panel(`<h2>아주머니가 마음을 닫았어요</h2><p>"오늘은 장사해야 해서요. 미안해요."</p><p>면담에서는 <b>인사와 자기소개</b>, <b>기록 허락 구하기</b>, <b>상대의 마음을 기다려 주기</b>, <b>감사 인사</b>가 중요해요.</p><div class="mgbtns"><button class="btn" data-o="1">다시 찾아가기</button></div>`);
      }
      steps++;
      hud('4단계 · 내용 정리'); await organize(); steps++; hud();
      const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>결과</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b> · 마음 열림 <b>${trust}</b>${closes ? ` · 다시 찾아간 횟수 <b>${closes}</b>` : ''}</p><p class="gfound">알아낸 것: <b>도담이 구한 아기는 지금 토니 수리점에서 지낸다</b></p><div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove();
      if (again === 0) resolve(playInterview()); else resolve({ stars, mistakes, trust });
    })();
  });
}
