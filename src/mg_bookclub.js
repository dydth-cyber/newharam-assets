import { setGate, applyGate } from './arcade.js';
// 리암 1장 주요 퀘스트 「도서관 독서 토의」 — 국어 6-1 독서(같은 주제의 책을 읽고 생각 나누기)
// 1단계 같은 주제 책 고르기: 토의 주제에 맞는 책 3권을 서가에서 고름 (제목에 낱말만 같은 '함정 책' 섞임)
// 2단계 끼어들 때: 친구들의 말이 끝나고 잠깐 조용해질 때 [말 걸기] — 말하는 중에 누르면 끼어들기(분위기 ↓)
// 3단계 생각 나누기: 책 내용을 근거로 말하기·의견 비교하고 조정하기·궁금한 점 묻기·내 삶과 잇기
//         (리암의 '로봇 같은 대답'을 고르면 친구들이 이상하게 봄 — 정체가 들킬 뻔함)
import { h, esc, sfx } from './ui.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 주제마다: 맞는 책 3권(갈래가 서로 다름) + 함정 책(낱말만 같거나 다른 주제)
const TOPICS = [
  { topic: '기후 위기, 우리는 무엇을 할 수 있을까?', key: '기후', link: '기온이 조금만 올라도 북극 얼음이 크게 줄어든다는 그래프가 동화 속 북극곰 이야기와 이어져서', example: '학교에서 바꾼 작은 습관이 모여 전기를 15 % 줄인 예', change: '등굣길에 교실 플러그 뽑기', doubt: '근데 솔직히 우리가 뭘 해 봤자 소용없지 않아? 어른들이 바꿔야지.', agree: '어른들의 정책이 중요하다는 건 나도 같은 생각이야.', 
    good: [['북극곰의 마지막 얼음', '동화 · 녹는 빙하 위에서 길을 찾는 북극곰 가족 이야기'], ['1.5도를 지켜라', '과학책 · 온실가스와 지구 평균 기온의 관계'], ['우리 동네 탄소 다이어트', '생활 안내서 · 가정과 학교에서 에너지를 아끼는 방법']],
    trap: [['기후별 세계 여행', '여행 안내서 · 열대·온대 나라의 맛집과 관광지'], ['날씨 요정 비비', '그림책 · 비를 부르는 요정의 모험'], ['로봇 축구 대회', '과학 동화 · 로봇 팀의 우승 도전기'], ['한국의 전통 놀이', '역사책 · 윷놀이와 제기차기'], ['우주 정거장의 하루', '과학책 · 우주인의 하루 생활']] },
  { topic: '쓰레기를 줄이는 순환하는 생활', key: '순환', link: '재활용과 새활용이 자원을 아끼는 원리가 동화 속 의자가 두 번째 삶을 얻는 장면과 이어져서', example: '한 교실이 일회용 컵을 없애 한 달 쓰레기를 절반으로 줄인 예', change: '급식 남기지 않기와 물병 들고 다니기', doubt: '근데 솔직히 우리 반이 쓰레기 좀 줄인다고 뭐가 달라져? 회사들이 포장을 줄여야지.', agree: '회사들이 포장을 줄여야 한다는 건 나도 같은 생각이야.', 
    good: [['두 번째 삶을 얻은 의자', '동화 · 버려진 의자가 고쳐져 다시 쓰이는 이야기'], ['자원 순환의 비밀', '과학책 · 재활용·새활용이 자원을 아끼는 원리'], ['제로 웨이스트 교실', '생활 안내서 · 학교에서 일회용품 줄이기']],
    trap: [['혈액 순환과 건강', '건강책 · 심장과 혈관이 하는 일'], ['계절의 순환 그림책', '그림책 · 봄·여름·가을·겨울 풍경'], ['보물섬', '모험 소설 · 숨겨진 보물을 찾는 해적들'], ['세계의 국기', '사전 · 나라별 국기의 모양과 뜻'], ['공룡 대백과', '과학책 · 공룡의 종류와 특징']] },
  { topic: '사람과 로봇이 함께 사는 미래', key: '로봇', link: '인공지능이 판단하는 원리와 한계가 동화 속 로봇 도도가 아이 마음을 몰라 헤매는 장면과 이어져서', example: '사람과 로봇이 일을 나눠 맡은 공장에서 다치는 사람이 줄어든 예', change: '기계가 알려 준 답도 한 번 더 확인해 보기', doubt: '근데 솔직히 로봇이 일자리를 다 가져가면 끝 아니야? 우리가 뭘 할 수 있어?', agree: '일자리 걱정이 크다는 건 나도 같은 생각이야.', 
    good: [['로봇 친구 도도', '동화 · 외로운 아이와 돌봄 로봇의 우정'], ['인공지능은 어떻게 배울까', '과학책 · 인공지능이 판단하는 원리와 한계'], ['일자리의 미래', '신문 칼럼 모음 · 로봇 도입을 둘러싼 여러 의견']],
    trap: [['로봇 조립 설명서 3호', '설명서 · 나사 번호와 조립 순서'], ['공룡 로봇 대백과', '그림 사전 · 장난감 로봇 모음'], ['맛있는 김치 만들기', '요리책 · 계절별 김치 담그기'], ['별자리 이야기', '과학책 · 계절마다 보이는 별자리'], ['바다의 생물', '도감 · 바닷속 동물과 식물']] },
];

// 2단계: 대화 대본 (말이 끝나면 잠깐 조용해짐 = 끼어들 때) — 뽑힌 주제의 책 제목으로 만듦
const makeChat = T => [
  ['하윤', `나는 『${T.good[0][0]}』에서 주인공이 마지막에 내린 선택이 제일 기억에 남았어`],
  ['도겸', `그건 동화잖아. 『${T.good[1][0]}』에는 진짜 자료랑 숫자가 나와`],
  ['서아', '둘 다 맞는 말 같은데, 그럼 우리는 뭘 할 수 있지'],
  ['도겸', '글쎄, 우리가 할 수 있는 건 별로 없을 것 같은데'],
];

// 3단계: 친구의 말 → 리암의 대답 (좋은 대답 1 + 아쉬운 대답 1 + 로봇 같은 대답 1)
const makeRounds = T => [
  { who: '하윤', say: '전학생, 너는 세 권 중에 어떤 책이 제일 기억에 남아?', skill: '책 내용을 근거로 말하기',
    opts: [[`나는 『${T.good[1][0]}』. ${T.link} 기억에 남았어.`, 1, '"오, 두 책을 이어서 읽었구나!"'],
      ['나는 그냥 다 좋았어.', 0, '"…그게 다야?" 근거가 없어서 대화가 이어지지 않아요.'],
      ['세 권의 총 쪽수는 612쪽이고, 그중 그림이 있는 쪽은 38 %입니다.', -1, '"…? 너 방금 계산기처럼 말했어." (서아가 고개를 갸웃한다)']] },
  { who: '도겸', say: T.doubt, skill: '의견을 비교하고 조정하기',
    opts: [[`${T.agree} 그런데 『${T.good[2][0]}』에는 ${T.example}가 있었어. 둘 다 같이 하면 어때?`, 1, '"…그건 인정. 둘 다 필요하긴 하네."'],
      ['네 말은 틀렸어. 우리도 할 수 있어.', 0, '"뭐야, 갑자기?" 도겸이 팔짱을 낀다. 상대 의견에서 같은 점부터 찾아야 해요.'],
      ['학생 개체 한 명의 영향력은 0.0001 % 미만으로 계산됩니다.', -1, '"개체…? 너 말투 진짜 특이하다." (하윤이 리암을 빤히 본다)']] },
  { who: '서아', say: `나는 『${T.good[0][0]}』 끝이 열려 있어서 좀 답답했어.`, skill: '궁금한 점을 묻고 생각 넓히기',
    opts: [['작가가 일부러 끝을 열어 둔 걸까? 그 뒤 이야기를 우리가 이어 간다면 주인공에게 무엇이 필요할지 같이 생각해 볼래?', 1, '"오, 그거 좋다. 우리가 결말을 써 보자!"'],
      ['답답하면 안 읽으면 되잖아.', 0, '"…" 서아의 표정이 어두워졌어요. 친구의 생각을 넓혀 주는 질문이 필요해요.'],
      ['감정 반응 \'답답함\'을 기록했습니다. 다음 책을 추천합니다.', -1, '"기록…? 너 혹시 AI 스피커 따라 하는 거야?" (모두 웃지만, 리암은 웃을 수 없다)']] },
  { who: '하윤', say: '마지막으로, 각자 이 책들을 읽고 내 생활에서 바꿀 수 있는 걸 하나씩 말해 보자.', skill: '내 삶과 관련지어 말하기',
    opts: [[`나는 ${T.change}부터 해 볼래. 책을 읽고 나니까, 작은 것부터 해야 큰 게 바뀐다는 생각이 들었어.`, 1, '"좋다! 다음 주에 서로 얼마나 했는지 이야기하자." (다들 웃는다. 리암도 처음으로 따라 웃는다)'],
      ['나는 바꿀 게 없어.', 0, '"에이, 하나쯤은 있겠지." 내 생활과 이어 말해야 토의가 끝맺어져요.'],
      ['제 전력 소비량은 하루 4.2 kWh이며 매일 밤 충전 캡슐에서—', -1, '"충전 캡슐?!" …리암이 급히 입을 다문다. 하마터면 들킬 뻔했다!']] },
];

export function playBookclub() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg bbg"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">분위기</span><span class="btrust"><i id="bMood"></i></span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, steps = 0, mood = 60, slips = 0; const T = pick(TOPICS); const CHAT = makeChat(T), ROUNDS = makeRounds(T); let chosen = [];
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (steps / 3 * 100) + '%'; const m = $('#bMood'); m.style.width = mood + '%'; m.className = mood < 35 ? 'low' : mood > 70 ? 'high' : ''; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };
    const friends = (hl = '') => `<div class="bfriends">${['하윤', '도겸', '서아', '리암'].map(n => `<div class="bf ${n === hl ? 'on' : ''} ${n === '리암' ? 'me' : ''}"><i></i><span>${n}</span></div>`).join('')}</div>`;

    /* 1단계: 같은 주제 책 고르기 */
    function stage1() {
      return new Promise(res => {
        hud('1단계 · 같은 주제의 책 고르기');
        const books = shuffle([...T.good.map(b => [...b, 1]), ...shuffle(T.trap).slice(0, 5).map(b => [...b, 0])]);
        const sel = new Set(); let miss = 0;
        const A = area(`<div class="gcard bcard"><p class="itag">독서 토의 주제</p><p class="btopic">「${esc(T.topic)}」</p>
          <p class="gq">이 주제로 함께 읽을 책 <b>3권</b>을 서가에서 고르세요. 같은 주제를 <b>서로 다른 갈래</b>(동화·과학책·생활 안내서 등)로 다룬 책이면 더 풍부하게 토의할 수 있어요.</p>
          <div class="bshelf">${books.map(([t, d], i) => `<button class="bbook c${i % 6}" data-i="${i}"><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join('')}</div>
          <p class="tnote2">고른 책 <b id="bCnt">0</b> / 3</p><div class="gbtns"><button class="btn" id="bOk" disabled>이 책들로 토의하기</button></div><p class="ghint" id="bHint">제목에 같은 낱말이 있어도 내용이 다른 주제일 수 있어요. 소개 글을 꼭 읽어요.</p></div>`);
        A.querySelectorAll('.bbook').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (sel.has(i)) sel.delete(i); else { if (sel.size >= 3) return; sel.add(i); } b.classList.toggle('sel', sel.has(i)); b.classList.remove('wrong'); sfx('tick'); $('#bCnt').textContent = sel.size; $('#bOk').disabled = sel.size !== 3; });
        $('#bOk').onclick = () => {
          const wrong = [...sel].filter(i => !books[i][2]);
          if (!wrong.length) { chosen = [...sel].map(i => books[i][0]); sfx('good'); flash('good', '좋은 책 묶음!'); steps++; hud(); setTimeout(res, 900); return; }
          mistakes++; miss++; mood = clamp(mood - 4, 0, 100); hud(); sfx('bad'); flash('bad', '다시 보세요');
          wrong.forEach(i => A.querySelector(`.bbook[data-i="${i}"]`).classList.add('wrong'));
          const w = books[wrong[0]];
          $('#bHint').innerHTML = miss === 1 ? `<b>『${esc(w[0])}』</b>의 소개 글을 다시 읽어 봐요. 토의 주제와 같은 이야기인가요?` : `<b>『${esc(w[0])}』</b>은(는) "${esc(w[1])}" — 주제 「${esc(T.topic)}」와 다른 내용이에요.`;
        };
        window.__MGB = { solve: () => { A.querySelectorAll('.bbook.sel').forEach(b => b.click()); books.forEach((b, i) => { if (b[2]) A.querySelector(`.bbook[data-i="${i}"]`).click(); }); $('#bOk').click(); } };
      });
    }

    /* 2단계: 끼어들 때 — 말이 끝나고 잠깐 조용할 때만 */
    function stage2() {
      return new Promise(async res => {
        hud('2단계 · 대화에 끼어들 때');
        await panel(`<small>2단계</small><h1>대화에 끼어들 때</h1><p>친구들이 벌써 토의를 하고 있어요. 남이 말하는 중에 끼어들면 실례예요.</p>
          <p>말이 끝나고 <b>"(잠깐 조용해졌다)"</b>가 나올 때 <b>[말 걸기]</b>를 누르세요. <b>세 번</b> 알맞게 끼어들면 성공!</p><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
        let good = 0, phase = 'talk', idx = 0, alive = true; const need = 3;
        const A = area(`<div class="gcard bcard">${friends()}<div class="bchat" id="bChat"></div><p class="bwait" id="bWait"></p>
          <div class="gbtns"><button class="btn bjoin" id="bJoin">말 걸기</button></div><p class="tnote2">알맞게 끼어든 횟수 <b id="bGood">0</b> / ${need}</p></div>`);
        const chat = $('#bChat'), wt = $('#bWait');
        const line = (who, text) => { chat.insertAdjacentHTML('beforeend', `<div class="bmsg"><b>${esc(who)}</b><span></span></div>`); chat.scrollTop = chat.scrollHeight; return chat.lastElementChild.querySelector('span'); };
        const press = () => {
          if (!alive) return;
          if (phase === 'pause') { good++; phase = 'joined'; sfx('good'); flash('good', '좋은 타이밍!'); mood = clamp(mood + 6, 0, 100); $('#bGood').textContent = good;
            chat.insertAdjacentHTML('beforeend', `<div class="bmsg me"><b>리암</b><span>${esc(pick(['나도 한마디 해도 될까?', '그 얘기 듣고 생각난 게 있어.', '잠깐, 나도 그 책 읽었어!']))}</span></div>`); chat.scrollTop = chat.scrollHeight; }
          else if (phase === 'talk') { mistakes++; mood = clamp(mood - 10, 0, 100); sfx('bad'); flash('bad', '말하는 중이야!'); A.querySelector('.gcard').classList.add('shake'); setTimeout(() => A.querySelector('.gcard')?.classList.remove('shake'), 400); }
          hud();
        };
        $('#bJoin').onclick = press;
        const key = e => { if (e.code === 'Space') { e.preventDefault(); press(); } }; addEventListener('keydown', key);
        window.__MGB = { solve: () => { if (phase === 'pause') press(); }, auto: true };
        while (good < need) {
          const [who, text] = CHAT[idx % CHAT.length]; idx++;
          wrap.querySelectorAll('.bf').forEach(f => f.classList.toggle('on', f.querySelector('span').textContent === who));
          phase = 'talk'; wt.textContent = ''; const sp = line(who, text);
          for (let k = 1; k <= text.length; k++) { sp.textContent = text.slice(0, k); if (k % 3 === 0) sfx('tick'); await wait(45); }
          sp.textContent = text + (idx % CHAT.length === 3 ? '?' : '.');
          phase = 'pause'; wt.textContent = '(잠깐 조용해졌다)'; wrap.querySelectorAll('.bf').forEach(f => f.classList.remove('on'));
          const t0 = performance.now(); while (phase === 'pause' && performance.now() - t0 < 1800) await wait(50);
          if (phase === 'pause') { wt.textContent = '(놓쳤다… 다음 기회를 기다리자)'; await wait(500); }
          else await wait(700);
        }
        alive = false; removeEventListener('keydown', key); wt.textContent = ''; steps++; hud(); await wait(600); res();
      });
    }

    /* 3단계: 생각 나누기 — 고르면 친구 반응을 따로 보여 주고 [다음] */
    async function stage3() {
      for (let r = 0; r < ROUNDS.length; r++) {
        const R = ROUNDS[r];
        hud(`3단계 · 생각 나누기 (${r + 1}/${ROUNDS.length}) · ${R.skill}`);
        await new Promise(res => {
          const opts = shuffle(R.opts.map((o, i) => ({ t: o[0], v: o[1], re: o[2], i })));
          const A = area(`<div class="gcard bcard">${friends(R.who)}<div class="bmsg big"><b>${esc(R.who)}</b><span>${esc(R.say)}</span></div>
            <p class="gq2">리암은 어떻게 말할까? <small>(${esc(R.skill)})</small></p>
            <div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div><div id="bReply"></div></div>`);
          let lock = false;
          A.querySelectorAll('.opt').forEach(b => b.onclick = () => {
            if (lock) return; lock = true; const o = opts[+b.dataset.i];
            if (o.v > 0) { sfx('good'); flash('good', '대화가 살아나요'); mood = clamp(mood + 8, 0, 100); }
            else { mistakes++; mood = clamp(mood - (o.v < 0 ? 12 : 8), 0, 100); sfx('bad'); flash('bad', o.v < 0 ? '들킬 뻔!' : '아쉬워요'); if (o.v < 0) slips++; }
            hud();
            A.querySelector('.opts').style.display = 'none'; A.querySelector('.gq2').style.display = 'none';
            $('#bReply').innerHTML = `<div class="brep ${o.v > 0 ? 'ok' : o.v < 0 ? 'slip' : 'meh'}"><div class="bmsg me"><b>리암</b><span>${esc(o.t)}</span></div><p>${esc(o.re)}</p></div>
              <div class="gbtns"><button class="btn" id="bNext">${o.v > 0 ? '다음' : '다시 골라 보기'}</button></div>`;
            $('#bNext').onclick = () => { sfx('tick'); if (o.v > 0) res(); else { $('#bReply').innerHTML = ''; A.querySelector('.opts').style.display = ''; A.querySelector('.gq2').style.display = ''; b.disabled = true; b.classList.add('used'); lock = false; } };
          });
          window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); A.querySelector(`.opt[data-i="${opts.findIndex(o => o.v > 0)}"]`).click(); } };
        });
      }
      steps++; hud();
    }

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-1 독서</small><h1>도서관 독서 토의</h1>
        <p>임무 「친구 1명 사귀기」. 서지안 박사의 메시지: <i>"도서관 독서 토의 코너에 가 봐. 같은 책을 읽은 사람끼리는 금방 친해지거든."</i></p>
        <ul class="rules"><li><b>1 책 고르기</b> — 토의 주제와 같은 주제를 다룬 책 3권</li><li><b>2 끼어들 때</b> — 친구의 말이 끝나고 조용해질 때만 [말 걸기]</li><li><b>3 생각 나누기</b> — 책을 근거로, 다른 의견과 비교하며, 내 삶과 이어서</li></ul>
        <p class="tnote2">로봇처럼 숫자만 늘어놓으면… 친구들이 이상하게 볼지도 몰라요.</p>
        <div class="mgbtns"><button class="btn" data-o="1">토의 코너로</button></div>`);
      hud(); await stage1(); await stage2(); await stage3();
      const stars = mistakes <= 2 ? 3 : mistakes <= 5 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>독서 토의 끝</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1>
        <p>틀린 횟수 <b>${mistakes}</b> · 토의 분위기 <b>${Math.round(mood)} %</b>${slips ? ` · 들킬 뻔한 순간 <b>${slips}</b>번` : ''}</p>
        <p class="gfound">함께 읽은 책: <b>${chosen.map(t => '『' + esc(t) + '』').join(' ')}</b></p>
        <p class="tnote2">★★★: 틀림 2번 이하 · ★★: 5번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playBookclub()); return; }
      resolve({ stars, mistakes, mood: Math.round(mood), slips, books: chosen });
    })();
  });
}
