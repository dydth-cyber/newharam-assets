import { setGate, applyGate } from './arcade.js';
// 리암 2장 주요 퀘스트 「저녁 식탁의 관용어」 — 국어 · 상황에 맞게 표현해요 (관용 표현)
// 정전된 밤, 토니 수리점의 저녁 식탁. 토니와 올리비아가 쓰는 관용 표현을 리암(로봇)이 글자 그대로 알아들으면 대화가 어긋나고 정체가 들킬 뻔함.
// 1단계 알아듣기: 상황 속 관용 표현의 뜻 고르기 (글자 그대로의 뜻 = '로봇 같은 대답')
// 2단계 말 이어 가기: 리암의 대답 빈칸에 상황에 맞는 관용 표현 넣기
// 3단계 마지막 한마디: 토니의 "눈엣가시" — 뜻을 알아들은 순간 리암에게 처음 보는 신호가 뜸
// 고르면 반응을 따로 보여 주고 [다음] (휴대폰에서 스크롤 없이 읽기), 틀리면 다시 고르기. 별 1개면 다시 하기.
import { h, esc, sfx } from './ui.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 1단계: [말하는 사람, 대사(**관용 표현**), 알맞은 뜻, 글자 그대로의 뜻(로봇 같은 해석), 그럴듯한 다른 뜻, 맞았을 때 반응, 로봇 해석 반응, 다른 뜻 반응]
const HEAR = [
  ['토니', '넥서스 로봇들 들어오고 나서는 공방에 **파리만 날려**.', '손님이 없어 장사가 잘 안된다', '공방 안에 파리가 많이 날아다닌다', '일이 많아 정신없이 바쁘다',
    '"…그래, 손님이 통 없어. 너 눈치 빠르구나."', '리암: "파리 퇴치기를 고쳐 드릴까요?" — 토니: "…농담하는 거지?" 올리비아가 급히 웃음을 터뜨린다.', '"바쁘면 내가 이러고 있겠냐." 토니가 한숨을 쉰다.'],
  ['토니', '해고되고 나서 한동안은 그냥 **손을 놓고** 지냈지.', '하던 일을 그만두고 아무것도 하지 않았다', '잡고 있던 물건을 손에서 떨어뜨렸다', '다른 사람에게 일을 맡기고 쉬었다',
    '"그래. 그러다 이 수리점이라도 차린 거야."', '리암: "무엇을 떨어뜨리셨습니까? 다치지 않으셨어요?" — 토니가 리암을 이상하다는 듯 본다.', '"맡길 사람이 있었으면 좋았게." 토니가 쓴웃음을 짓는다.'],
  ['올리비아', '옆집 할머니는 **발이 넓어서** 동네 소식은 다 알아.', '아는 사람이 많다', '발의 크기가 커서 신발이 크다', '여기저기 걸어 다니기를 좋아한다',
    '"응. 정전 시간도 할머니가 제일 먼저 알려 줘."', '리암: "신발 치수가 몇입니까?" — 올리비아: "…너 진짜 가끔 외계인 같아."', '"걷는 걸 좋아하시긴 하는데… 그 뜻은 아니야."'],
  ['토니', '정전될 때마다 **간이 콩알만 해져**. 냉장고에 약이 있거든.', '몹시 두렵고 겁이 난다', '몸속의 간이 작게 줄어든다', '몹시 화가 난다',
    '"그래서 건전지 랜턴이랑 아이스박스를 늘 챙겨 둬."', '리암: "간의 크기는 그렇게 빨리 줄어들지 않습니다." — 토니: "…너 의사 집 아들이냐?"', '"화도 나지. 근데 그보단 겁이 나." 토니가 냉장고 쪽을 본다.'],
  ['토니', '밤에 혼자 다니지 말라고 **귀에 못이 박히도록** 말했는데 말이야.', '같은 말을 여러 번 되풀이했다', '귀에 못이 박혀서 다쳤다', '아주 큰 소리로 한 번 말했다',
    '올리비아: "알았어, 알았다고. 삼촌 잔소리 백 번째야."', '리암: "귀에 못이요? 지금 치료가 필요합니다!" — 올리비아가 숟가락을 떨어뜨린다.', '"한 번이면 내가 이러겠냐. 백 번은 말했지."'],
  ['올리비아', '삼촌은 **손이 커서** 반찬을 늘 너무 많이 해.', '씀씀이가 넉넉하고 크다', '손바닥의 크기가 크다', '요리 솜씨가 좋다',
    '토니: "남으면 옆집 할머니 갖다 드리면 되지." — 식탁에 웃음이 돈다.', '리암: "손 크기는 반찬의 양과 관계가 없습니다." — 토니: "…야, 너 재미있는 애다?" (눈빛은 웃지 않는다)', '"솜씨도 좋긴 하지. 근데 그 말은 양이 많다는 거야."'],
  ['토니', '동네 사람들이 다음 주에 **머리를 맞대** 보기로 했어. 정전 대책 말이야.', '여럿이 모여 함께 의논한다', '서로 머리를 맞붙인다', '서로 크게 다툰다',
    '"그래, 같이 의논이라도 해 봐야지. 가만있으면 아무도 안 도와줘."', '리암: "머리를 붙이면 열이 더 날 텐데요." — 토니가 젓가락을 멈춘다. "…응?"', '"싸우긴 왜 싸워. 의논하자는 거지."'],
  ['올리비아', '삼촌 일 많을 땐 **눈코 뜰 새 없이** 바빴는데.', '정신을 차릴 수 없을 만큼 몹시 바빴다', '눈과 코를 뜰 시간이 없었다', '조금 피곤했다',
    '토니: "그땐 좋았지. 고칠 게 산더미였으니까."', '리암: "코는 뜨는 부위가 아닙니다." — 올리비아: "리암, 그냥 먹어." (발로 리암을 툭 찬다)', '"조금? 밥 먹을 시간도 없었어."'],
  ['토니', '에어컨 부품 하나 사는데 **바가지를 썼지** 뭐야.', '제값보다 훨씬 비싸게 샀다', '바가지를 머리에 뒤집어썼다', '물건을 공짜로 얻었다',
    '"요즘 부품값이 하늘 높은 줄 몰라. 다 타워 쪽 가게뿐이니."', '리암: "바가지는 모자로 쓰기에 적합하지 않습니다." — 토니: "…너 개그 연습하냐?"', '"공짜면 얼마나 좋게. 두 배는 줬다."'],
];

// 2단계: [상대, 상대의 말, 리암의 대답(___ 자리), 알맞은 표현, 어울리지 않는 표현 2, 맞았을 때 반응, 설명]
const SAY = [
  ['토니', '올리비아가 학교에서 친구 비밀 얘기도 하니?', '아니요. 올리비아는 ___ 친구 비밀은 절대 안 옮겨요.', '입이 무거워서', ['귀가 얇아서', '발이 넓어서'], '올리비아가 고개를 돌리지만, 귀가 살짝 빨개졌다.', '"입이 무겁다" = 말을 함부로 옮기지 않는다.'],
  ['토니', '너는 사진 찍는 거 따라다니면 재미있냐?', '네. 올리비아가 높은 담 위에서 찍을 땐 ___ 지켜봤어요.', '손에 땀을 쥐고', ['손을 놓고', '바가지를 쓰고'], '토니: "그 담? 내가 거기 올라가지 말랬지!" — 올리비아가 리암을 노려본다.', '"손에 땀을 쥐다" = 아슬아슬해 마음이 조마조마하다.'],
  ['토니', '그 지도 과제, 너희 둘이 다 하는 거야?', '반 친구들이랑 ___ 만들 거예요. 정전 구역도 표시하고요.', '머리를 맞대고', ['눈엣가시처럼', '발을 끊고'], '토니: "…정전 구역을 표시한다고? 그거 좋네."', '"머리를 맞대다" = 여럿이 모여 의논하다.'],
  ['올리비아', '삼촌 공방에 손님이 없어서 걱정이야.', '내 짝 도겸이는 ___ 동네 사람들한테 공방을 소개해 달라고 해 볼게.', '발이 넓으니까', ['입이 짧으니까', '간이 크니까'], '토니: "…허, 고맙다." 토니의 목소리가 처음으로 부드러워졌다.', '"발이 넓다" = 아는 사람이 많다.'],
  ['토니', '반찬을 너무 많이 했나?', '올리비아 말대로 아저씨는 ___ 분이네요. 그래도 다 맛있어요.', '손이 큰', ['손이 작은', '눈이 높은'], '토니: "맛있다니까 됐다. 더 먹어." (리암은 먹는 척에 집중한다)', '"손이 크다" = 씀씀이가 넉넉하다.'],
  ['올리비아', '정전 됐을 때 무섭지 않았어?', '응. 갑자기 깜깜해져서 ___ 했어.', '간이 콩알만 해지기도', ['귀가 따갑기도', '코가 납작해지기도'], '올리비아: "너도 무서운 게 있구나." 올리비아가 작게 웃는다.', '"간이 콩알만 해지다" = 몹시 두려워지다.'],
];

// 3단계: 토니의 마지막 한마디 — 리암의 첫 '불쾌' 신호
const LAST = ['토니', '넥서스 깡통들, 아주 **눈엣가시**야. 사람 일자리 뺏고, 사람 흉내나 내고.', '몹시 밉고 보기 싫은 것', '눈에 진짜 가시가 들어간 것', '아주 소중하게 아끼는 것'];

const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b class="iexp">$1</b>');

export function playIdiom() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgi'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg ibg"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">식탁 분위기</span><span class="btrust"><i id="bMood"></i></span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, mood = 60, slips = 0, done = 0;
    const hearSet = shuffle(HEAR).slice(0, 5), saySet = shuffle(SAY).slice(0, 3), TOTAL = hearSet.length + saySet.length + 1;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; const m = $('#bMood'); m.style.width = mood + '%'; m.className = mood < 35 ? 'low' : mood > 70 ? 'high' : ''; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const table = (hl = '') => `<div class="bfriends itable">${['토니', '올리비아', '리암'].map(n => `<div class="bf ${n === hl ? 'on' : ''} ${n === '리암' ? 'me' : ''}"><i></i><span>${n}</span></div>`).join('')}</div>`;

    // 한 문제: 고르기 → 반응 따로 보기 → [다음] / [다시 골라 보기]
    const round = ({ stage, who, sayHtml, q, opts, onPick }) => new Promise(res => {
      hud(stage);
      const order = shuffle(opts.map((o, i) => ({ ...o, i })));
      const A = area(`<div class="gcard bcard">${table(who)}<div class="bmsg big"><b>${esc(who)}</b><span>${sayHtml}</span></div>
        <p class="gq2">${q}</p><div class="opts">${order.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
      let lock = false;
      A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const o = order[+b.dataset.i];
        if (o.v > 0) { sfx('good'); flash('good', pick(['대화가 이어져요', '딱 맞아요', '자연스러워요'])); mood = clamp(mood + 7, 0, 100); }
        else { mistakes++; mood = clamp(mood - (o.v < 0 ? 12 : 7), 0, 100); sfx('bad'); flash('bad', o.v < 0 ? '들킬 뻔!' : '어긋났어요'); if (o.v < 0) slips++; }
        hud(); onPick?.(o);
        A.querySelector('.opts').style.display = 'none'; A.querySelector('.gq2').style.display = 'none';
        $('#bReply').innerHTML = `<div class="brep ${o.v > 0 ? 'ok' : o.v < 0 ? 'slip' : 'meh'}">${o.me ? `<div class="bmsg me"><b>리암</b><span>${esc(o.me)}</span></div>` : ''}<p>${esc(o.re)}</p>${o.v > 0 && o.ex ? `<p class="iex">${esc(o.ex)}</p>` : ''}</div>
          <div class="gbtns"><button class="btn" id="bNext">${o.v > 0 ? '다음' : '다시 골라 보기'}</button></div>`;
        $('#bNext').onclick = () => { sfx('tick'); if (o.v > 0) { done++; hud(); res(); } else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; A.querySelector('.gq2').style.display = ''; b.disabled = true; b.classList.add('used'); lock = false; } };
      });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${order.findIndex(o => o.v > 0)}"]`).click(); } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 · 상황에 맞게 표현해요</small><h1>저녁 식탁의 관용어</h1>
        <p>정전된 토요일 밤, 올리비아의 삼촌 토니와 랜턴 하나를 켜 놓고 저녁을 먹어요. 토니는 <b>관용 표현</b>을 자주 써요.</p>
        <ul class="rules"><li><b>1 알아듣기</b> — 관용 표현이 그 상황에서 무슨 뜻인지 고르기</li><li><b>2 말 이어 가기</b> — 리암의 대답 빈칸에 알맞은 관용 표현 넣기</li><li><b>3 마지막 한마디</b> — 토니의 말을 끝까지 알아듣기</li></ul>
        <p class="tnote2">관용 표현은 낱말 뜻을 그대로 더한 뜻이 아니에요. 글자 그대로 알아들으면… 로봇인 게 들킬지도 몰라요.</p>
        <div class="mgbtns"><button class="btn" data-o="1">식탁에 앉기</button></div>`);
      hud();
      // 1단계
      for (let k = 0; k < hearSet.length; k++) {
        const [who, line, good, literal, other, reGood, reLit, reOther] = hearSet[k];
        const idiom = line.match(/\*\*(.+?)\*\*/)[1];
        await round({ stage: `1단계 · 알아듣기 (${k + 1}/${hearSet.length})`, who, sayHtml: fmt(line), q: `여기서 <b>「${esc(idiom)}」</b>의 뜻으로 알맞은 것은?`,
          opts: [{ t: good, v: 1, re: reGood }, { t: literal, v: -1, re: reLit }, { t: other, v: 0, re: reOther }] });
      }
      // 2단계
      for (let k = 0; k < saySet.length; k++) {
        const [who, line, reply, good, bad, reGood, ex] = saySet[k];
        await round({ stage: `2단계 · 말 이어 가기 (${k + 1}/${saySet.length})`, who, sayHtml: esc(line), q: `리암의 대답 — <span class="iblank">${esc(reply).replace('___', '<u>　　　　</u>')}</span><br><small>빈칸에 어울리는 관용 표현은?</small>`,
          opts: [{ t: good, v: 1, me: reply.replace('___', good), re: reGood, ex }, ...bad.map(b => ({ t: b, v: 0, me: reply.replace('___', b), re: `토니와 올리비아가 고개를 갸웃한다. "${b}"는 이 상황과 뜻이 맞지 않아요.` }))] });
      }
      // 3단계: 눈엣가시 — 알아들은 순간 처음 보는 신호
      const [who, line, good, literal, other] = LAST;
      await round({ stage: '3단계 · 마지막 한마디', who, sayHtml: fmt(line), q: '여기서 <b>「눈엣가시」</b>의 뜻으로 알맞은 것은?',
        opts: [{ t: good, v: 1, re: '…리암은 그 뜻을 정확히 알아들었다. 그래서 숟가락을 든 손이 멈췄다.' },
          { t: literal, v: -1, re: '리암: "눈에 가시가 들어가셨습니까?" — 토니: "…비유야, 비유. 너 진짜 특이하다."' },
          { t: other, v: 0, re: '토니의 표정을 봐요. 아끼는 걸 말하는 얼굴이 아니에요.' }],
        onPick: o => { if (o.v > 0) { const g = h('div', 'iglitch'); g.innerHTML = '<b>[감정 모듈] 처음 보는 신호</b><span>불쾌 · 67 %</span>'; wrap.appendChild(g); sfx('bad'); setTimeout(() => g.remove(), 2600); } } });
      const stars = mistakes <= 2 ? 3 : mistakes <= 4 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>저녁 식사 끝</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        <p>틀린 횟수 <b>${mistakes}</b> · 식탁 분위기 <b>${Math.round(mood)} %</b>${slips ? ` · 들킬 뻔한 순간 <b>${slips}</b>번` : ''}</p>
        <p class="gfound">오늘 알아들은 관용 표현: ${[...hearSet.map(x => x[1].match(/\*\*(.+?)\*\*/)[1]), ...saySet.map(x => x[3]), '눈엣가시'].map(t => `<b>${esc(t)}</b>`).join(' · ')}</p>
        <p class="tnote2">★★★: 틀림 2번 이하 · ★★: 4번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playIdiom()); return; }
      resolve({ stars, mistakes, mood: Math.round(mood), slips });
    })();
  });
}
