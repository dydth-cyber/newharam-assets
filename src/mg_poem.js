import { setGate, applyGate } from './arcade.js';
// 리암 4장 주요 퀘스트 「엘라의 시와 9년 전 기사」 — 국어 깊이 있게 감상해요
// 1단계 시 읽기: 엘라(올리비아 엄마)가 남긴 시 「불빛 하나」에서 되풀이·표현에 담긴 작가의 의도 짐작하기
// 2단계 감상 쓰기: "엘라는 ( ) 마음으로 이 시를 썼을 것 같다. 왜냐하면 ( )" — 예시 답을 보고 내 말로 쓰기 (빈칸을 채워야 진행)
// 3단계 기사 간추리기: 9년 전 하람 타워 화재 기사를 발단·전개·절정·결말 순서로 놓기 → 간추린 문장 고르기
// 4단계 의문점: 간추리고 나서야 보이는 기사의 이상한 점
// 고르면 반응을 따로 보여 주고 [다음], 틀리면 다시 고르기. 별 1개면 다시 하기.
import { h, esc, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const POEM = ['골목 끝 창문에', '**불빛 하나 켜 둔다**', '', '늦게 오는 사람', '길 잃지 말라고', '', '불이 꺼진 밤에도', '**불빛 하나 켜 둔다**', '', '네가 돌아올 때까지', '**불빛 하나 켜 둔다**'];
const READ = [
  { q: '「불빛 하나 켜 둔다」를 세 번이나 되풀이한 까닭으로 가장 알맞은 것은?', opts: [['누군가를 기다리고 지키려는 마음을 강조하려고', 1, '같은 말을 되풀이하면 그 마음이 읽는 사람에게 깊이 남아. 엘라는 그 다짐을 몇 번이고 하고 싶었던 거야.'], ['줄마다 글자 수를 맞추려고', 0, '글자 수보다, 그 말을 왜 여러 번 하고 싶었는지 생각해 봐.'], ['불 켜는 방법을 자세히 알려 주려고', 0, '시는 설명서가 아니야. 불빛에 어떤 마음을 담았을까?']] },
  { q: '「불이 꺼진 밤」은 무엇을 나타낸다고 볼 수 있을까?', opts: [['힘들고 어려운 때', 1, '정전된 밤은 실제 밤이면서, 어려운 시간이기도 해. 그때도 불빛을 켜 두겠다는 거지.'], ['전기 회사가 전기를 끊은 날만', 0, '글자 그대로만 읽으면 시의 뜻이 좁아져. 다른 뜻도 함께 담겨 있어.'], ['잠잘 시간', 0, '잠잘 시간이라면 불빛을 켜 둘 까닭이 없지.']] },
  { q: '시 속 "늦게 오는 사람"을 기다리는 사람의 마음과 가장 가까운 것은?', opts: [['돌아올 때까지 포기하지 않고 기다리는 마음', 1, '"네가 돌아올 때까지"라는 말에 그 마음이 그대로 있어.'], ['늦게 와서 화가 난 마음', 0, '화가 났다면 불빛을 켜 둘까?'], ['아무 관심 없는 마음', 0, '관심이 없다면 시를 쓰지도 않았을 거야.']] },
];
const KEYS = ['불빛', '켜 둔다', '켜둔다', '돌아올', '길 잃지', '길잃지', '꺼진 밤', '늦게 오는', '창문'];
const EXAMPLE = ['누군가를 끝까지 기다리고 지켜 주고 싶은', '"네가 돌아올 때까지 불빛 하나 켜 둔다"라는 표현이 있기 때문이다'];

// 9년 전 기사 (발단·전개·절정·결말)
const NEWS = [
  ['발단', '폭염 경보 닷새째, 하람 타워 지하 배터리 저장소에서 경고음이 울렸다.'],
  ['전개', '경고는 며칠째 이어졌지만 점검은 미뤄졌다. 밤 9시, 저장소에서 연기가 솟았다.'],
  ['절정', '불길이 계단을 타고 오르는 사이, 돌봄 로봇 「도담(A-0)」이 아이 한 명을 안고 나왔다. 한 주민은 이웃을 구하러 다시 들어갔다.'],
  ['결말', '넥서스는 "돌봄 로봇의 오작동이 원인"이라고 발표했고, 도담은 폐기되었다.'],
];
const SUMMARY = { q: '기사를 한 문장으로 간추린 것으로 가장 알맞은 것은?', opts: [['폭염 속 배터리 저장소 경고가 미뤄진 뒤 불이 났고, 넥서스는 돌봄 로봇의 오작동을 원인으로 발표했다', 1, '발단부터 결말까지 중요한 사건만 담았어. 간추리기는 빼는 것보다 "중요한 것을 남기는 것"이야.'], ['돌봄 로봇이 아이를 안고 나왔다', 0, '절정의 한 장면뿐이야. 처음과 끝이 빠졌어.'], ['로봇은 위험하니까 없애야 한다', 0, '기사에 없는 의견이야. 간추릴 때는 내 생각을 넣지 않아.']] };
const DOUBT = { q: '기사를 간추리고 나서야 보이는 이상한 점은?', opts: [['경고가 며칠째 미뤄진 사실이 있는데, 원인을 로봇 탓으로만 발표했다', 1, '전개에 나온 "미뤄진 점검"이 결말에서는 사라졌어. 누가, 왜 그 부분을 빼고 발표했을까?'], ['불이 밤 9시에 났다', 0, '그건 기사가 밝힌 사실이야. 앞뒤가 맞지 않는 부분을 찾아봐.'], ['폭염 경보가 있었다', 0, '그것도 사실이야. 원인과 발표 사이를 견줘 봐.']] };

export function playPoem() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mgp'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg pbg"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">이해도</span><span class="btrust"><i id="bMood"></i></span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, mood = 40, done = 0, essay = ['', ''];
    const reads = shuffle(READ).slice(0, 2); const TOTAL = 6;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; const m = $('#bMood'); m.style.width = mood + '%'; m.className = mood < 35 ? 'low' : mood > 70 ? 'high' : ''; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const poemHtml = (small = false) => `<div class="ppoem ${small ? 'sm' : ''}"><b>불빛 하나</b><span class="pby">— 엘라</span>${POEM.map(l => l ? `<p>${esc(l).replace(/\*\*(.+?)\*\*/g, '<em>$1</em>')}</p>` : '<p class="gap"></p>').join('')}</div>`;

    const round = ({ stage, top, q, opts }) => new Promise(res => {
      hud(stage);
      const order = shuffle(opts.map(([t, v, re]) => ({ t, v, re })));
      const A = area(`<div class="gcard bcard prow">${top ? `<div class="pleft">${top}</div>` : ''}<div class="pright"><p class="gq2">${q}</p><div class="opts one">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div></div>`);
      let lock = false;
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const o = order[+b.dataset.i];
        if (o.v > 0) { sfx('good'); flash('good', '그렇지'); mood = clamp(mood + 10, 0, 100); } else { mistakes++; mood = clamp(mood - 8, 0, 100); sfx('bad'); flash('bad', '다시 읽어 봐요'); }
        hud(); A.querySelector('.opts').style.display = 'none'; A.querySelector('.gq2').style.display = 'none';
        $('#bReply').innerHTML = `<div class="brep ${o.v > 0 ? 'ok' : 'meh'}"><div class="bmsg me"><b>리암</b><span>${esc(o.t)}</span></div><p>${esc(o.re)}</p></div><div class="gbtns"><button class="btn" id="bNext">${o.v > 0 ? '다음' : '다시 골라 보기'}</button></div>`;
        $('#bNext').onclick = () => { sfx('tick'); if (o.v > 0) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; A.querySelector('.gq2').style.display = ''; b.disabled = true; b.classList.add('used'); lock = false; } };
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v > 0)}"]`).click(); } };
    });

    // 2단계: 감상 쓰기 (빈칸 두 개, 예시 답 보기)
    const write = () => new Promise(res => {
      hud('2단계 · 감상 쓰기');
      const A = area(`<div class="gcard bcard prow"><div class="pleft">${poemHtml(true)}</div><div class="pright">
        <p class="gq2">엘라는 어떤 마음으로 이 시를 썼을까? <small>시 속 표현을 근거로 써요.</small></p>
        <div class="pfill">엘라는 <input id="pA" maxlength="40" placeholder="어떤" autocomplete="off"> 마음으로 이 시를 썼을 것 같다.<br>왜냐하면 <input id="pB" maxlength="60" placeholder="시 속 표현" autocomplete="off"></div>
        <p class="ghint" id="pHint">두 칸을 모두 채워야 넘어갈 수 있어요.</p>
        <div class="gbtns"><button class="btn ghost" id="pEx">예시 답 보기</button><button class="btn" id="pOk">이렇게 쓰기</button></div><div id="pExBox"></div></div></div>`);
      const syl = t => (t.match(/[가-힣]/g) || []).length;
      const ratio = t => { const c = [...t.replace(/\s/g, '')]; return c.length ? c.filter(ch => /[가-힣"「」'.,]/.test(ch)).length / c.length : 0; };
      $('#pEx').onclick = () => { sfx('tick'); $('#pExBox').innerHTML = `<p class="pex"><b>예시 답</b> 엘라는 <u>${esc(EXAMPLE[0])}</u> 마음으로 이 시를 썼을 것 같다. 왜냐하면 <u>${esc(EXAMPLE[1])}</u>.</p><p class="tnote2">예시를 그대로 옮기지 말고 내 말로 바꿔 써 봐요.</p>`; };
      $('#pOk').onclick = () => {
        const a = $('#pA').value.trim(), b = $('#pB').value.trim(), hint = $('#pHint');
        const bad = (t) => syl(t) < 2 || ratio(t) < 0.75 || /([가-힣])\1\1/.test(t) || ['모름', '몰라', '아무거나', 'ㅋ', 'ㅎ'].some(w => t.includes(w));
        if (bad(a)) { hint.textContent = '첫째 칸에 엘라의 마음을 뜻이 있는 한글 낱말로 써 주세요. (예: 누군가를 기다리는)'; sfx('bad'); $('#pA').focus(); return; }
        if (bad(b)) { hint.textContent = '둘째 칸에 까닭을 한글 문장으로 써 주세요.'; sfx('bad'); $('#pB').focus(); return; }
        if (!KEYS.some(k => b.replace(/\s/g, '').includes(k.replace(/\s/g, '')))) { hint.textContent = '근거가 되는 시 속 표현을 그대로 옮겨 넣어 보세요. (예: "불빛 하나 켜 둔다", "네가 돌아올 때까지")'; sfx('bad'); return; }
        if (a.replace(/\s/g, '') === EXAMPLE[0].replace(/\s/g, '') && b.replace(/[\s"]/g, '').startsWith(EXAMPLE[1].replace(/[\s"]/g, '').slice(0, 12))) { hint.textContent = '예시를 그대로 옮기지 말고 내 말로 바꿔 써 보세요.'; sfx('bad'); return; }
        essay = [a, b]; sfx('good'); flash('good', '내 말로 썼어요'); mood = clamp(mood + 12, 0, 100); done++; hud(); setTimeout(res, 800);
      };
      window.__MGB = { solve: () => { $('#pA').value = '돌아올 사람을 끝까지 기다리는'; $('#pB').value = '"불빛 하나 켜 둔다"를 세 번이나 썼기 때문이다'; $('#pOk').click(); } };
    });

    // 3단계: 기사 문단을 발단·전개·절정·결말 자리에 놓기 (누른 순서대로 들어감, 자리를 누르면 빠짐)
    const arrange = () => new Promise(res => {
      hud('3단계 · 기사 간추리기 — 이야기 구조');
      const pool = shuffle(NEWS.map((n, k) => ({ tag: n[0], t: n[1], k })));
      const slots = [];
      const A = area(`<div class="gcard bcard"><p class="gq">9년 전 신문 기사 「하람 타워 화재」를 <b>발단 → 전개 → 절정 → 결말</b> 순서로 누르세요. 놓은 문단을 다시 누르면 빠져요.</p>
        <div class="cslots four" id="cSlots"></div><div class="cpool two" id="cPool"></div><div class="gbtns"><button class="btn" id="cOk" disabled>이 순서로 간추리기</button></div><p class="ghint" id="cHint">사건이 시작되고, 커지고, 가장 긴장되고, 마무리되는 흐름을 찾아요.</p></div>`);
      const names = ['발단', '전개', '절정', '결말'];
      const card = (c) => `<div class="ccard news"><b>${esc(c.t)}</b></div>`;
      const draw = () => {
        $('#cSlots').innerHTML = names.map((nm, i) => { const c = slots[i]; return c ? `<button class="cslot on" data-s="${i}"><i>${nm}</i>${card(c)}</button>` : `<div class="cslot"><i>${nm}</i></div>`; }).join('');
        $('#cPool').innerHTML = pool.map((c, i) => slots.includes(c) ? '' : `<button class="cpick" data-p="${i}">${card(c)}</button>`).join('');
        $('#cOk').disabled = slots.length !== 4;
        A.querySelectorAll('.cpick').forEach(b => b.onclick = () => { if (slots.length >= 4) return; slots.push(pool[+b.dataset.p]); sfx('tick'); draw(); });
        A.querySelectorAll('.cslot.on').forEach(b => b.onclick = () => { slots.splice(+b.dataset.s, 1); sfx('tick'); draw(); });
      };
      draw();
      $('#cOk').onclick = () => {
        if (slots.every((c, i) => c.k === i)) { sfx('good'); flash('good', '흐름을 찾았어요'); mood = clamp(mood + 12, 0, 100); done++; hud(); setTimeout(res, 900); return; }
        mistakes++; mood = clamp(mood - 8, 0, 100); hud(); sfx('bad'); flash('bad', '다시 보세요');
        const wrongAt = slots.findIndex((c, i) => c.k !== i);
        $('#cHint').innerHTML = `<b>${names[wrongAt]}</b> 자리를 다시 봐요. ${['발단은 사건이 시작되는 곳이에요.', '전개는 일이 점점 커지는 곳이에요.', '절정은 가장 긴장되는 순간이에요.', '결말은 사건이 마무리되는 곳이에요.'][wrongAt]}`;
      };
      window.__MGB = { solve: () => { slots.length = 0; NEWS.forEach((_, i) => slots.push(pool.find(c => c.k === i))); draw(); $('#cOk').click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 깊이 있게 감상해요</small><h1>엘라의 시와 9년 전 기사</h1>
        <p>올리비아가 엄마의 상자에서 꺼낸 것: 엄마가 쓴 시 한 편, 그리고 누렇게 바랜 9년 전 신문 기사. 서지안 박사가 이어폰으로 함께 읽어 줘요.</p>
        <ul class="rules"><li><b>1 시 읽기</b> — 되풀이와 표현에 담긴 작가의 마음</li><li><b>2 감상 쓰기</b> — 시 속 표현을 근거로 내 말로</li><li><b>3 기사 간추리기</b> — 발단·전개·절정·결말</li><li><b>4 의문점</b> — 간추리고 나서야 보이는 것</li></ul>
        <div class="mgbtns"><button class="btn" data-o="1">읽기 시작</button></div>`);
      hud();
      for (let k = 0; k < reads.length; k++) await round({ stage: `1단계 · 시 읽기 (${k + 1}/2)`, top: poemHtml(), q: reads[k].q, opts: reads[k].opts });
      await write();
      await arrange();
      await round({ stage: '3단계 · 기사 간추리기 — 한 문장으로', q: SUMMARY.q, opts: SUMMARY.opts });
      await round({ stage: '4단계 · 의문점', top: `<div class="ccard news big"><small>9년 전 기사 · 결말</small><b>${esc(NEWS[3][1])}</b></div><div class="ccard news big"><small>9년 전 기사 · 전개</small><b>${esc(NEWS[1][1])}</b></div>`, q: DOUBT.q, opts: DOUBT.opts });
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>읽기 끝</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        <p class="pex">리암의 감상: 엘라는 <u>${esc(essay[0])}</u> 마음으로 이 시를 썼을 것 같다. 왜냐하면 <u>${esc(essay[1])}</u>.</p>
        <p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playPoem()); return; }
      resolve({ stars, mistakes, essay });
    })();
  });
}
