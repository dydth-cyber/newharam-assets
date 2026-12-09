import { setGate, applyGate } from './arcade.js';
// 토니 3장 주요 퀘스트 「진짜와 가짜 가려내기」 (사회 6-1 2-(3) 민주주의와 미디어 — 허위 조작 정보)
//  variant 'company' : 밤의 순환센터 — 넥서스 사내 공지·방송
//  variant 'hf'      : 휴먼 퍼스트 아지트 — 모임의 전단·영상
//  자료 4장마다 「만든 사람 · 날짜 · 출처 · 근거」 꼬리표를 눌러 확인하고 → 믿을 만함 / 허위·조작 판단 → 문제점 고르기
//  마지막 자료(믿을 만한 문서)에서 리셋 서버실 위치를 알아냄
import { h, esc, sfx } from './ui.js';

const DOCS = {
  company: [
    { kind: '사내 공지', title: '【긴급】리셋 계획은 사실무근입니다', body: '최근 퍼지는 "리셋" 이야기는 모두 헛소문입니다. 관계자에 따르면 그런 계획은 없습니다.', who: '(적혀 있지 않음)', date: '(적혀 있지 않음)', src: '"관계자에 따르면"', ground: '자료·문서 없음', ok: false, flaw: 1, flaws: ['글씨가 너무 작다', '누가 언제 썼는지 없고, 출처가 이름 없는 "관계자"뿐이다', '공지 제목이 길다'] },
    { kind: '안전팀 안내', title: '야간 분류 작업 안전 수칙', body: '배터리는 반드시 절연 장갑을 끼고 따로 분리합니다. 위반 시 작업을 멈춥니다.', who: '순환센터 안전팀 (담당 박○○)', date: '이번 달 1일', src: '산업 안전 기준 제12조', ground: '지난해 화재 점검 보고서', ok: true },
    { kind: '사내 방송', title: '넥서스 로봇 오작동률 0% 달성!', body: '"단 한 건의 오류도 없었습니다." — 홍보팀. 지난 9년간 넥서스 로봇은 완벽했습니다.', who: '넥서스 홍보팀', date: '오늘', src: '"자체 조사"', ground: '조사 방법·자료 공개 없음', ok: false, flaw: 0, flaws: ['자기 회사가 자기 제품을 조사했고, 조사 방법도 밝히지 않았다', '방송 시간이 너무 길다', '로봇 사진이 없다'] },
    { kind: '물류팀 문서', title: '리셋 대상 운송 일정표', body: '대상: L-14, AD-7 외 41기 · 운송 목적지: 본사 지하 3층 B-7 「리셋 서버실」', who: '넥서스 물류팀 (결재 도장)', date: '다음 주 월요일 운송', src: '사내 문서 번호 NX-0912', ground: '운송 차량 배차 기록', ok: true, last: true },
  ],
  hf: [
    { kind: '휴먼 퍼스트 전단', title: '로봇이 아이를 공격했다!', body: '(사진) 쓰러진 아이 옆에 선 로봇. "이게 넥서스의 실체다!"', who: '휴먼 퍼스트 홍보부', date: '(적혀 있지 않음)', src: '사진 출처 없음 — 다른 나라 3년 전 사고 사진을 잘라 붙임', ground: '사고 기록 없음', ok: false, flaw: 2, flaws: ['전단 색이 빨갛다', '글자 수가 너무 적다', '다른 때·다른 곳의 사진을 잘라 붙여 사실처럼 꾸몄다'] },
    { kind: '모임 자료', title: '넥서스 해고 노동자 1,200명', body: '최근 3년간 넥서스 협력 업체에서 일자리를 잃은 사람은 1,200명입니다.', who: '휴먼 퍼스트 조사팀', date: '지난달', src: '뉴하람 시 고용 통계 (시청 누리집)', ground: '통계표 첨부', ok: true },
    { kind: '모임 영상', title: '빅터 강 "사람은 필요 없다"', body: '영상 속 빅터 강: "…사람은 필요 없다." (앞뒤가 잘린 3초짜리 영상)', who: '익명 회원 제공', date: '(적혀 있지 않음)', src: '원본 영상: "위험한 일에는 사람은 필요 없다"', ground: '원래 발언의 앞뒤를 잘라 뜻을 바꿈', ok: false, flaw: 0, flaws: ['발언의 앞뒤를 잘라 원래 뜻과 다르게 만들었다', '영상이 짧아서 재미없다', '자막 색이 어둡다'] },
    { kind: '빼돌린 도면', title: '넥서스 본사 지하 설계도', body: '지하 3층 B-7: 「리셋 서버실」 · 출입: 화물 엘리베이터 · 경비 교대 새벽 4시', who: '넥서스 시설팀 (도장)', date: '설계 변경 올해 3월', src: '시설팀 문서 번호 F-307', ground: '건축 허가 기록과 일치', ok: true, last: true },
  ],
};
const TAGS = [['who', '만든 사람'], ['date', '날짜'], ['src', '출처'], ['ground', '근거']];

export function playFactcheck(variant = 'company') {
  return new Promise(resolve => {
    const docs = DOCS[variant];
    const wrap = h('div', 'mg mgg mgb mgc mga mgfc'); document.body.appendChild(wrap);
    wrap.innerHTML = `<div class="ggbg cbgH"></div>
      <div class="mghud"><div class="mgstage" id="bStage"></div><div class="mgscore"><span class="bmood">팩트 체크</span> 틀림 <b id="bMiss">0</b></div><div class="mgprog"><i id="bProg"></i></div></div>
      <div class="ggarea" id="bArea"></div><div class="mgflash" id="bFlash"></div><div class="mgpanel show" id="bPanel"></div>`;
    const $ = s => wrap.querySelector(s);
    let mistakes = 0, done = 0; const TOTAL = docs.length;
    const hud = s => { if (s) $('#bStage').textContent = s; $('#bMiss').textContent = mistakes; $('#bProg').style.width = (done / TOTAL * 100) + '%'; };
    const flash = (k, t) => { const f = $('#bFlash'); f.className = 'mgflash ' + k; f.textContent = t; void f.offsetWidth; f.classList.add('show'); };
    const panel = html => new Promise(res => { html = applyGate(html); const p = $('#bPanel'); p.innerHTML = `<div class="mgcard">${html}</div>`; p.classList.add('show'); p.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { p.classList.remove('show'); sfx('ok'); res(+b.dataset.o); }); });
    const area = html => { const A = $('#bArea'); A.innerHTML = html; A.scrollTop = 0; return A; };

    const judge = (doc, k) => new Promise(res => {
      hud(`자료 ${k + 1} / ${TOTAL} · ${doc.kind}`);
      const seen = new Set();
      const A = area(`<div class="gcard bcard fcwrap">
        <div class="fcdoc ${variant}"><small>${esc(doc.kind)}</small><h3>${esc(doc.title)}</h3><p>${esc(doc.body)}</p><div class="fcstamp" id="fcStamp"></div></div>
        <div class="fcside"><p class="gq">꼬리표 네 개를 눌러 확인한 뒤 판단해요.</p>
          <div class="fctags">${TAGS.map(([key, lab]) => `<button class="fctag" data-k="${key}"><b>${lab}</b><span>?</span></button>`).join('')}</div>
          <div class="gbtns" id="fcJudge"><button class="btn" data-j="1" disabled>믿을 만한 정보</button><button class="btn warn" data-j="0" disabled>허위·조작 정보</button></div>
          <div id="bReply"></div></div></div>`);
      A.querySelectorAll('.fctag').forEach(b => b.onclick = () => {
        const key = b.dataset.k; seen.add(key); b.classList.add('open'); b.querySelector('span').textContent = doc[key]; sfx('tick');
        if (seen.size === 4) A.querySelectorAll('[data-j]').forEach(x => x.disabled = false);
      });
      A.querySelectorAll('[data-j]').forEach(b => b.onclick = async () => {
        const said = b.dataset.j === '1';
        if (said !== doc.ok) {
          mistakes++; hud(); sfx('bad'); flash('bad', '다시 살펴봐요');
          $('#bReply').innerHTML = `<div class="brep meh"><p>${doc.ok ? '만든 곳·날짜·출처·근거가 모두 분명해요. 이런 정보는 믿을 만해요.' : '네 꼬리표 가운데 비어 있거나 이상한 곳이 있어요. 다시 보세요.'}</p></div>`;
          return;
        }
        sfx('good'); flash('good', said ? '믿을 만해요' : '가짜를 찾았어요');
        $('#fcStamp').textContent = said ? '확인됨' : '허위·조작'; $('#fcStamp').className = 'fcstamp ' + (said ? 'okk' : 'bad');
        A.querySelectorAll('[data-j]').forEach(x => x.disabled = true);
        setTimeout(() => $('#bReply')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
        if (!doc.ok) {
          const order = doc.flaws.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);
          $('#bReply').innerHTML = `<p class="gq2">무엇이 문제일까요?</p><div class="opts">${order.map((o, i) => `<button class="opt" data-f="${o.i}"><span class="k">${'①②③'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`;
          A.querySelectorAll('[data-f]').forEach(fb => fb.onclick = () => {
            if (+fb.dataset.f === doc.flaw) { sfx('good'); done++; hud(); $('#bReply').innerHTML = `<div class="brep ok"><p>맞아요. ${esc(doc.flaws[doc.flaw])} — 이렇게 사실처럼 꾸민 정보가 허위 조작 정보예요. 퍼뜨리기 전에 만든 사람·날짜·출처·근거를 확인해요.</p></div><div class="gbtns"><button class="btn" id="bNext">다음 자료</button></div>`; $('#bNext').onclick = () => res(); }
            else { mistakes++; hud(); sfx('bad'); fb.disabled = true; fb.classList.add('used'); flash('bad', '그건 내용과 관계없어요'); }
          });
        } else {
          done++; hud();
          $('#bReply').innerHTML = `<div class="brep ok"><p>${doc.last ? `<b>${esc(doc.body)}</b><br>믿을 만한 자료에서 진짜 정보를 찾았어요.` : '만든 곳·날짜·출처·근거가 분명하니 믿을 만한 정보예요.'}</p></div><div class="gbtns"><button class="btn" id="bNext">${doc.last ? '정리하기' : '다음 자료'}</button></div>`;
          $('#bNext').onclick = () => res();
        }
      });
      window.__MGB = { solve: () => {
        const n = A.querySelector('#bNext'); if (n) return n.click();
        const f = A.querySelector(`[data-f="${doc.flaw}"]`); if (f) return f.click();
        A.querySelectorAll('.fctag').forEach(b => b.click()); A.querySelector(`[data-j="${doc.ok ? 1 : 0}"]`).click();
      } };
    });

    (async () => {
      await panel(`<small>주요 퀘스트 · 사회 6-1 2-(3) 민주주의와 미디어</small><h1>진짜와 가짜 가려내기</h1><p>${variant === 'company' ? '넥서스 사내 게시판과 방송에는 오늘도 공지가 넘쳐난다. 어느 것이 진짜일까? 리셋 소문의 진실을 찾아야 한다.' : '휴먼 퍼스트의 전단과 영상은 분노로 뜨겁다. 그런데 이게 다 사실일까? 사람 편이라고 다 믿어도 될까?'}</p>
        <ul class="rules"><li>자료마다 <b>만든 사람 · 날짜 · 출처 · 근거</b>를 확인</li><li>믿을 만한 정보인지, 허위·조작 정보인지 판단</li><li>가짜라면 무엇이 문제인지 고르기</li><li>★★★: 틀림 1번 이하 · ★★: 3번 이하</li></ul><div class="mgbtns"><button class="btn" data-o="1">시작</button></div>`);
      hud();
      for (let k = 0; k < docs.length; k++) await judge(docs[k], k);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      setGate(stars);
      const again = await panel(`<small>진짜와 가짜 가려내기</small><h1 class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></h1><p class="gfound">찾아낸 사실: 「리셋 서버실 — 넥서스 본사 지하 3층 B-7」</p><p>틀린 횟수 <b>${mistakes}</b></p><p class="tnote2">★★★: 틀림 1번 이하 · ★★: 3번 이하</p>
        <div class="mgbtns"><button class="btn ghost" data-o="0">다시 하기</button><button class="btn" data-o="1">이야기로 돌아가기</button></div>`);
      wrap.remove(); delete window.__MGB;
      if (again === 0) { resolve(await playFactcheck(variant)); return; }
      resolve({ stars, mistakes });
    })();
  });
}
