// 올리비아 7장 주요 퀘스트 「도담의 기억 복원」 (국어 6-2-4 소중한 우리말 · 6-2-6 시와 이야기로 표현해요)
//  ① 지워진 고유어 채우기 ② 넥서스 외래어를 우리말로 ③ 엄마가 남긴 시의 표현(은유·반복) ④ 같은 사건을 도담의 시점으로 바꿔 쓰기 → 음성 기록 재생
import { setGate, applyGate } from './arcade.js';
import { h, sfx } from './ui.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function playMemory() {
  return new Promise(resolve => {
    const wrap = h('div', 'mg mgg mgb mgc mga mgcs mgpp mgmq mgsh csarc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">도담의 기억 복원</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = 4;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = `<div class="gcard bcard cswrap">${html}</div>`; A.scrollTop = 0; return A; };
    const nextBtn = (res, label = '다음') => { $('#bReply').insertAdjacentHTML('beforeend', `<div class="gbtns"><button class="btn" id="bNext">${label}</button></div>`); $('#bNext').onclick = () => res(); setTimeout(() => $('#bNext')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); };
    const miss = (t, tip) => { mistakes++; hud(); sfx('bad'); flash('bad', t); if (tip) $('#bReply').innerHTML = `<div class="brep meh"><p>${tip}</p></div>`; };
    const nope = b => { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 450); };
    const choose = (el, list, onAll) => {
      let left = list.length;
      el.querySelectorAll('.ppcard').forEach(card => card.querySelectorAll('.ppo').forEach(b => b.onclick = () => {
        if (card.classList.contains('done')) return; const q = list[+card.dataset.i];
        if (b.dataset.v === q.ans) { sfx('good'); card.classList.add('done'); b.classList.add('hit'); if (--left === 0) onAll(); }
        else { nope(b); miss(q.bad || '다시 살펴봐요', q.tip); }
      }));
      return () => el.querySelectorAll('.ppcard:not(.done)').forEach(card => [...card.querySelectorAll('.ppo')].find(b => b.dataset.v === list[+card.dataset.i].ans).click());
    };
    const cardsHtml = list => `<div class="ppcards">${list.map((q, i) => `<div class="ppcard" data-i="${i}">${q.fig || ''}<p>${q.ask}</p><div class="ppopts">${q.opts.map(o => `<button class="ppo" data-v="${o}">${o}</button>`).join('')}</div></div>`).join('')}</div>`;
    const cardStage = (title, intro, list, okMsg, res, last) => {
      hud(title);
      const A = area(`<p class="gq">${intro}</p>${cardsHtml(list)}<div id="bReply"></div>`);
      const solve = choose(A, list, () => { done++; hud(); if (last) flash('good', '기록 복원 완료'); $('#bReply').innerHTML = `<div class="brep ok"><p>${okMsg}</p></div>`; nextBtn(res, last ? '마치기' : '다음'); });
      window.__MGB = { solve: () => { const n = A.querySelector('#bNext'); if (n) return n.click(); solve(); } };
    };


    const q = (ask, ans, others, tip, bad) => ({ ask, ans, opts: shuffle([ans, ...others]), tip, bad: bad || '다시 살펴봐요' });
    const stage1 = () => new Promise(res => cardStage('1단계 · 지워진 낱말', '9년 된 기록 곳곳이 지워져 있다. 엄마가 쓴 <b>고유어</b>로 빈칸을 채워요.', [
      q('「우리 아기 ____ 자라라. 그래서 이름도 도담이야.」', '도담도담', ['헬시하게', '건강 상태 양호'], '로봇 이름 「도담」이 어디서 왔는지 떠올려 봐요.'),
      q('「밤이면 강물 위 ____ 을 보며 너를 재웠지.」', '윤슬', ['라이트', '반사광'], '햇빛·달빛에 반짝이는 잔물결을 뜻하는 고유어예요.'),
      q('「여름밤 하늘을 가로지르는 ____ 위로 백조가 날아.」', '미리내', ['갤럭시', '은하계'], '은하수를 이르는 고유어예요.'),
    ], '도담도담 · 윤슬 · 미리내. 엄마는 우리말을 아꼈다. 지워진 칸이 하나씩 채워졌다.', res));
    const stage2 = () => new Promise(res => cardStage('2단계 · 넥서스의 말을 우리말로', '같은 기록을 넥서스는 외래어로 덮어 썼다. 알맞은 <b>우리말</b>로 바꿔요.', [
      q('「케어 유닛 A-0」', '돌봄 로봇 A-0', ['케어 로봇 A-0', '유닛 A-0 돌봄'], '「케어」는 돌봄, 「유닛」은 여기서 로봇을 가리켜요.'),
      q('「미션: 베이비 시팅」', '맡은 일: 아기 돌보기', ['미션: 아기 돌보기', '맡은 일: 베이비 시팅'], '외래어를 모두 우리말로 바꿔야 해요.'),
      q('「리셋 프로세스 스케줄」', '초기화 과정 일정', ['리셋 과정 일정', '초기화 프로세스 스케줄'], '리셋 → 초기화, 프로세스 → 과정, 스케줄 → 일정.'),
    ], '외래어를 걷어 내자 기록이 다시 사람의 말이 되었다. 「돌봄 로봇 A-0. 맡은 일: 아기 돌보기.」', res));
    const stage3 = () => new Promise(res => cardStage('3단계 · 엄마가 남긴 시', '기록 맨 끝에 엄마가 붙여 둔 짧은 시.<br><span style="display:block;margin:8px 0 2px;padding:8px 14px;border-left:4px solid #8d6e63;background:#fff8e1;font-weight:700;line-height:1.7">도담아 도담아<br>네 손은 작은 등대<br>깜깜한 밤에도<br>아기가 길을 찾게</span>', [
      q('「네 손은 작은 등대」에 쓰인 표현 방법은?', '「~같이」 없이 손을 등대라고 바로 빗댄 은유법', ['「~같이」를 써서 빗댄 직유법', '같은 말을 되풀이한 반복법'], '「같이」, 「처럼」이 있는지 살펴봐요.'),
      q('「도담아 도담아」처럼 같은 말을 되풀이하면?', '리듬(운율)이 생기고 부르는 마음이 강조된다', ['시의 내용이 사실인지 알 수 있다', '시가 길어져서 읽기 어려워진다'], '소리 내어 읽어 보면 느낄 수 있어요.'),
    ], '엄마는 도담을 「등대」라고 불렀다. 길을 잃은 아기가 길을 찾도록.', res));
    const stage4 = () => new Promise(res => cardStage('4단계 · 누구의 눈으로 볼까', '넥서스 발표문: 「돌봄 로봇 A-0의 <b>오작동</b>으로 화재가 났다.」 같은 사건을 <b>도담의 기록</b>으로 바꿔 쓴다.', [
      q('도담의 눈(1인칭 시점)으로 바꿔 쓴 글로 알맞은 것은?', '「나는 명령을 받지 않았다. 부탁을 들었다. 아기를 안고 계단을 내려갔다.」', ['「A-0은 오작동했다. 회사는 책임이 없다.」', '「그날은 폭염이었고 배터리가 낡았다고 한다.」'], '「나는」으로 시작하고, 도담이 보고 겪은 일을 말해야 해요.'),
      q('시점을 바꾸어 쓰면 무엇이 달라질까?', '같은 사건이라도 그 인물의 생각과 마음을 가까이 보여 줄 수 있다', ['사건이 일어난 날짜가 바뀐다', '등장인물이 모두 사라진다'], '누구의 눈으로 보느냐가 달라져요.'),
    ], '마지막 줄이 복원되었다. 「재생 가능: 음성 기록 1개 — 9년 전 8월 4일 밤.」', res, true));

    (async () => {
      await panel(`<small>주요 퀘스트 · 국어 6-2-4 소중한 우리말 · 6-2-6 시와 이야기로 표현해요</small><h1>도담의 기억 복원</h1><p>점검 책상 옆 단말에 「A-0 도담 · 기억 백업」 파일이 남아 있다. 9년 동안 지워지고 덮어 쓰인 기록. 엄마의 녹음기를 연결하면, 복원한 만큼 들을 수 있다.</p>
        <ul class="rules"><li>지워진 칸에 엄마가 쓴 고유어를 채우고, 넥서스가 덮어 쓴 외래어를 우리말로 바꿔요</li><li>엄마의 시에 쓰인 표현을 찾고, 같은 사건을 도담의 눈으로 바꿔 써요</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      await stage1(); await stage2(); await stage3(); await stage4();
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>도담의 기억 복원</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playMemory()); return; }
      resolve({ stars, mistakes });
    })();
  });
}
