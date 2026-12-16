// 로그인(학생: 학급 코드 + 번호 + 비밀번호 / 선생님: 아이디 + 비밀번호, 가입 때 인증키) · 선생님 화면
import { saveStudent, saveClass } from './wrongcard.js';
import * as UI from './ui.js';

const B = window.NH_BRIDGE || null;
const esc = UI.esc;
const call = (fn, ...a) => B.call(fn, ...a);
// 로그인·가입: 접속이 몰려 통신이 실패하면 잠깐 기다렸다가 저절로 다시 시도 (같은 요청을 두 번 보내도 안전하게 만들어 둠)
const busyMsg = x => /BUSY|too many|simultaneous|invoked too many|timed out|Lock|NetworkError|Failed to fetch|^$/i.test(String(x && x.message || x || ''));
async function callRetry(fn, args, onWait, tries = 5) {
  for (let i = 1; ; i++) {
    try { return await B.call(fn, ...args); }
    catch (x) {
      if (i >= tries || (x && x.message && !busyMsg(x) && !/^Exception/.test(x.message) && !/서비스|Service|오류가 발생|error occurred/i.test(x.message))) throw x;
      onWait?.(i); await new Promise(r => setTimeout(r, 1200 * i + Math.random() * 1500));
    }
  }
}
const LS = { get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const fmt = t => { if (!t) return '-'; const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

/* ================= 로그인 패널 (시작 화면 안) ================= */
// 결과: { kind: 'student', code, no, pw, name, cls, save } | { kind: 'teacher', ... } | { kind: 'guest' }
export function loginPanel(host) {
  return new Promise(resolve => {
    if (!B) { host.innerHTML = `<button class="btn" id="guest">체험 모드로 시작</button><p class="tnote">체험 모드의 기록은 이 기기의 브라우저에만 저장돼요.</p>`; host.querySelector('#guest').onclick = () => { UI.sfx('ok'); resolve({ kind: 'guest' }); }; return; }
    if (B.v !== 2) { host.innerHTML = `<p class="lerr">구글 시트의 코드가 예전 것이에요. 설치 안내에 따라 Code.gs와 Index.html을 새로 붙여 넣고 [새 버전]으로 배포해 주세요.</p>`; return; }
    let tab = 'student', mode = 'login';
    const draw = (msg = '') => {
      const code = LS.get('nh-class');
      const f = tab === 'student'
        ? (mode === 'login'
          ? `<label>학급 코드 <input id="fCode" inputmode="numeric" maxlength="5" placeholder="선생님이 알려 준 5자리 숫자" value="${esc(code)}" required></label>
             <div class="lrow"><label>번호 <input id="fNo" inputmode="numeric" maxlength="2" required></label><label>비밀번호 <input id="fPw" type="password" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" required></label></div>
             <button class="btn" type="submit">들어가기</button><button class="tlink" type="button" id="toJoin">처음 왔어요 (가입하기)</button>`
          : `<label>학급 코드 <input id="fCode" inputmode="numeric" maxlength="5" placeholder="5자리 숫자" value="${esc(code)}" required></label>
             <div class="lrow"><label>번호 <input id="fNo" inputmode="numeric" maxlength="2" required></label><label>이름 <input id="fName" maxlength="10" required></label></div>
             <div class="lrow"><label>비밀번호 만들기 <input id="fPw" type="password" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" required></label><label>한 번 더 <input id="fPw2" type="password" inputmode="numeric" maxlength="4" required></label></div>
             <button class="btn" type="submit">가입하고 시작</button><button class="tlink" type="button" id="toLogin">이미 가입했어요</button>`)
        : (mode === 'login'
          ? `<label>선생님 아이디 <input id="tId" autocomplete="username" required></label><label>비밀번호 <input id="tPw" type="password" autocomplete="current-password" required></label>
             <button class="btn" type="submit">선생님 로그인</button><button class="tlink" type="button" id="toJoin">선생님 계정 만들기</button>`
          : `<label>선생님 인증키 <input id="tKey" type="password" inputmode="numeric" required></label><label>이름 (학생들에게 보이는 이름) <input id="tName" maxlength="12" required></label>
             <div class="lrow"><label>아이디 (영어·숫자) <input id="tId" required></label><label>비밀번호 (4자 이상) <input id="tPw" type="password" required></label></div>
             <button class="btn" type="submit">계정 만들기</button><button class="tlink" type="button" id="toLogin">이미 계정이 있어요</button>`);
      host.innerHTML = `<div class="ltabs"><button type="button" class="${tab === 'student' ? 'on' : ''}" data-t="student">학생</button><button type="button" class="${tab === 'teacher' ? 'on' : ''}" data-t="teacher">선생님</button></div>
        <form id="login" autocomplete="off">${f}<p class="lerr" id="lerr">${esc(msg)}</p></form>`;
      host.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; mode = 'login'; UI.sfx('tick'); draw(); });
      host.querySelector('#toJoin')?.addEventListener('click', () => { mode = 'join'; draw(); });
      host.querySelector('#toLogin')?.addEventListener('click', () => { mode = 'login'; draw(); });
      const v = id => host.querySelector('#' + id)?.value.trim() || '';
      host.querySelector('#login').onsubmit = async e => {
        e.preventDefault(); const err = host.querySelector('#lerr');
        const sub = e.target.querySelector('button[type="submit"], .btn:not(.ghost)'); if (sub?.disabled) return; if (sub) sub.disabled = true;
        err.textContent = '확인 중…';
        const wait = i => { err.textContent = `접속한 친구가 많아 잠시 기다리는 중… (${i + 1}번째 시도)`; };
        try {
          if (tab === 'student') {
            const code = v('fCode'), no = v('fNo'), pw = v('fPw');
            if (!/^\d{5}$/.test(code)) { err.textContent = '학급 코드는 숫자 5자리예요.'; return; }
            if (mode === 'join' && pw !== v('fPw2')) { err.textContent = '비밀번호 두 칸이 서로 달라요.'; return; }
            const r = mode === 'join' ? await callRetry('studentSignup', [code, no, v('fName'), pw], wait) : await callRetry('studentLogin', [code, no, pw], wait);
            if (!r.ok) { err.textContent = r.message; return; }
            LS.set('nh-class', code); UI.sfx('ok');
            resolve({ kind: 'student', code, no: Number(no), pw, name: r.name, cls: r.cls, save: r.save });
          } else {
            const r = mode === 'join' ? await callRetry('teacherSignup', [v('tKey'), v('tId'), v('tPw'), v('tName')], wait) : await callRetry('teacherLogin', [v('tId'), v('tPw')], wait);
            if (!r.ok) { err.textContent = r.message; return; }
            UI.sfx('ok'); resolve({ kind: 'teacher', id: v('tId'), pw: v('tPw'), name: r.name, classes: r.classes });
          }
        } catch (x) { err.textContent = (x && x.message && !/^Exception/.test(x.message) && !busyMsg(x) ? x.message.replace(/^Error: /, '') : '') || '접속이 몰려 연결하지 못했어요. 10초쯤 뒤에 다시 눌러 주세요.'; }
        finally { if (sub) sub.disabled = false; }
      };
    };
    draw();
  });
}

/* ================= 선생님 화면 ================= */
// 결과: 'play' (게임 해 보기) | 'logout'
export function teacherDash(t) {
  return new Promise(resolve => {
    const W = UI.h('div', 'tdash'); document.body.appendChild(W);
    let classes = t.classes || [], cur = classes[0]?.code || '', view = 'progress', data = null, pickNo = 0, openQ = '';
    const shell = () => {
      W.innerHTML = `<header><div><small>뉴하람 시 · 선생님 화면</small><h1>${esc(t.name)} 선생님</h1></div>
        <div class="tdbtns"><button class="btn ghost" id="dPlay">게임 해 보기 (기록 없음)</button><button class="btn ghost" id="dOut">로그아웃</button></div></header>
        <div class="tdbody"><aside><h3>내 학급</h3><div id="clist"></div>
          <form id="newCls"><input id="ncName" placeholder="예: 6학년 3반" maxlength="20" required><button class="btn" type="submit">학급 만들기</button></form>
          <p class="tdnote">학급을 만들면 5자리 학급 코드가 나와요. 학생들은 처음 들어올 때 [처음 왔어요]에서 코드·번호·이름과 비밀번호(숫자 4자리)를 직접 만들어요.</p></aside>
          <main id="cmain"></main></div>`;
      W.querySelector('#dPlay').onclick = () => { W.remove(); resolve('play'); };
      W.querySelector('#dOut').onclick = () => { W.remove(); resolve('logout'); };
      W.querySelector('#newCls').onsubmit = async e => {
        e.preventDefault(); const name = W.querySelector('#ncName').value.trim(); const b = e.submitter; if (b) b.disabled = true;
        try { const r = await call('createClass', t.id, t.pw, name); classes = r.classes; cur = r.code; data = null; showCode(r.code, r.name); list(); load(); }
        catch (x) { UI.toast('학급을 만들지 못했어요. 다시 해 주세요.', 'down'); } finally { if (b) b.disabled = false; }
      };
      list(); load();
    };
    const showCode = (code, name) => {
      const s = UI.openModal(`<h2>${esc(name)} 학급 코드</h2><p class="bigcode">${code.split('').map(c => `<span>${c}</span>`).join('')}</p><p>학생들에게 이 코드를 알려 주세요. 학급 목록에서 언제든 다시 볼 수 있어요.</p><div class="mbtns"><button class="btn" id="ok">확인</button></div>`, 'small');
      s.querySelector('#ok').onclick = UI.closeModal;
    };
    const list = () => {
      W.querySelector('#clist').innerHTML = classes.length ? classes.map(c => `<button class="citem ${c.code === cur ? 'on' : ''}" data-c="${c.code}"><b>${esc(c.name)}</b><span>코드 <em>${c.code}</em> · 학생 ${c.count}명</span></button>`).join('') : '<p class="tdnote">아직 만든 학급이 없어요.</p>';
      W.querySelectorAll('.citem').forEach(b => b.onclick = () => { cur = b.dataset.c; data = null; pickNo = 0; list(); load(); });
    };
    const load = async () => {
      const M = W.querySelector('#cmain');
      if (!cur) { M.innerHTML = '<div class="tdempty"><h2>학급을 먼저 만들어 주세요</h2><p>왼쪽에 학급 이름을 적고 [학급 만들기]를 누르면 학급 코드가 나와요.</p></div>'; return; }
      M.innerHTML = '<p class="tdnote">불러오는 중…</p>';
      try { data = await callRetry('classReport', [t.id, t.pw, cur], () => { M.innerHTML = '<p class="lerr">접속이 많아 다시 불러오는 중…</p>'; }); } catch (x) { M.innerHTML = `<p class="lerr">불러오지 못했어요. [새로고침]을 눌러 주세요.</p><button class="btn ghost" id="rl">새로고침</button>`; M.querySelector('#rl').onclick = load; return; }
      draw();
    };
    const CHS = ['오프닝·1장', '2장', '3장', '4장', '5장', '6장', '7장', '8장'];
    const draw = () => {
      const M = W.querySelector('#cmain'), c = data.cls;
      const tabs = [['progress', '진행 상황'], ['wrongq', '오답 모아 보기'], ['wrongs', '학생별 오답'], ['students', '학생 관리']];
      M.innerHTML = `<div class="tdhead"><div><h2>${esc(c.name)}</h2><span class="ccode">학급 코드 <b>${c.code}</b></span></div><button class="btn ghost" id="rl">새로고침</button></div>
        <nav class="tdtabs">${tabs.map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</nav><div class="tdview" id="tv"></div>
        <p class="tdnote">학생이 장면을 넘길 때마다 기록이 저장돼요. 같은 내용이 구글 시트의 '챕터 정리'·'오답 기록' 탭에도 쌓여요.</p>`;
      M.querySelector('#rl').onclick = load;
      M.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; draw(); });
      const V = M.querySelector('#tv');
      if (!data.students.length) { V.innerHTML = `<div class="tdempty"><p>아직 가입한 학생이 없어요. 학생들에게 학급 코드 <b>${c.code}</b>를 알려 주세요.</p></div>`; return; }
      if (view === 'progress') {
        const cell = (no, ch) => { const r = data.chapters.filter(x => x.no === no && x.ch === ch); if (!r.length) return '<td class="nil">-</td>'; const fin = r.every(x => x.status === '완료'); return `<td class="${fin ? 'fin' : 'ing'}">${r.map(x => `<div class="cc"><b>${x.char ? esc(x.char) + ' ' : ''}${x.status}</b><span>해결 ${x.solved} · 바로 ${x.first} · 오답 ${x.wrong}</span>${x.stars ? `<i>${esc(x.stars)}</i>` : ''}</div>`).join('')}</td>`; };
        V.innerHTML = `<div class="tscroll"><table class="ttab"><thead><tr><th>번호</th><th>이름</th><th>지금 위치</th><th>마지막 저장</th>${CHS.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
          ${data.students.map(s => { const sv = data.saves[s.no] || {}; return `<tr><td>${s.no}</td><td>${esc(s.name)}</td><td class="sm">${esc(sv.progress || '아직 시작 전')}</td><td class="sm">${fmt(sv.at)}</td>${CHS.map(ch => cell(s.no, ch)).join('')}</tr>`; }).join('')}</tbody></table></div>
          <p class="tdnote">해결 = 푼 문항 수, 바로 = 처음에 바로 맞힌 문항 수, 오답 = 틀린 횟수</p>`;
      } else if (view === 'wrongq') {
        const g = {};
        data.wrongs.forEach(w => { const k = w.q; const e = g[k] || (g[k] = { q: w.q, ch: w.ch, unit: w.unit, ask: w.ask, list: [], who: new Set() }); e.list.push(w); e.who.add(w.no); });
        const arr = Object.values(g).sort((a, b) => b.who.size - a.who.size || b.list.length - a.list.length);
        V.innerHTML = arr.length ? `<p class="tdnote">많은 학생이 틀린 문항부터 보여요. 문항은 풀 때마다 숫자가 바뀌어서 학생마다 문제가 조금씩 달라요. 눌러서 자세히 보세요.</p>
          <div class="wq">${arr.map(e => `<div class="wqi ${openQ === e.q ? 'open' : ''}"><button class="wqh" data-q="${e.q}"><span class="wn"><b>${e.who.size}</b>명</span><span class="wt"><small>${esc(e.ch)} · ${esc(e.unit)}</small>${esc(e.ask)}</span><span class="wc">틀린 횟수 ${e.list.length}</span></button>
            ${openQ === e.q ? `<table class="ttab sm"><thead><tr><th>번호</th><th>이름</th><th>그때 문제</th><th>학생이 고른 답</th><th>정답</th><th>시도</th></tr></thead><tbody>${e.list.slice().sort((a, b) => a.no - b.no || a.at - b.at).map(w => `<tr><td>${w.no}</td><td>${esc(w.name)}</td><td>${esc(w.ask)}</td><td class="bad">${esc(w.ans)}</td><td class="good">${esc(w.right)}</td><td>${w.n}번째</td></tr>`).join('')}</tbody></table>` : ''}</div>`).join('')}</div>` : '<div class="tdempty"><p>아직 오답 기록이 없어요.</p></div>';
        V.querySelectorAll('.wqh').forEach(b => b.onclick = () => { openQ = openQ === b.dataset.q ? '' : b.dataset.q; draw(); });
      } else if (view === 'wrongs') {
        pickNo = pickNo || data.students[0].no;
        const mine = data.wrongs.filter(w => w.no === pickNo).sort((a, b) => b.at - a.at);
        V.innerHTML = `<div class="spick">${data.students.map(s => { const n = data.wrongs.filter(w => w.no === s.no).length; return `<button class="${s.no === pickNo ? 'on' : ''}" data-n="${s.no}">${s.no} ${esc(s.name)}<em>${n}</em></button>`; }).join('')}</div>
          ${mine.length ? `<div class="tscroll"><table class="ttab sm"><thead><tr><th>시각</th><th>챕터</th><th>단원</th><th>문제</th><th>고른 답</th><th>정답</th><th>시도</th></tr></thead><tbody>${mine.map(w => `<tr><td>${fmt(w.at)}</td><td>${esc(w.ch)}</td><td>${esc(w.unit)}</td><td>${esc(w.ask)}</td><td class="bad">${esc(w.ans)}</td><td class="good">${esc(w.right)}</td><td>${w.n}번째</td></tr>`).join('')}</tbody></table></div>` : '<div class="tdempty"><p>이 학생은 아직 틀린 문항이 없어요.</p></div>'}`;
        V.insertAdjacentHTML('afterbegin', `<div class="wcbar"><button class="btn" id="wcOne">🖼 ${pickNo}번 오답 노트 그림으로 저장</button><button class="btn ghost" id="wcAll">🗂 반 전체 오답 노트 저장 (학생마다 한 장 · ZIP)</button><span class="wcmsg" id="wcMsg"></span></div>`);
        V.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { pickNo = +b.dataset.n; draw(); });
        V.querySelector('#wcOne').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await saveStudent(UI, { cls: c, student: data.students.find(s => s.no === pickNo), wrongs: data.wrongs.filter(w => w.no === pickNo) }); } catch (x) { console.error(x); UI.toast('그림을 만들지 못했어요.', 'down'); } b.disabled = false; };
        V.querySelector('#wcAll').onclick = async e => { const b = e.currentTarget, msg = V.querySelector('#wcMsg'); b.disabled = true;
          try { await saveClass(UI, { cls: c, students: data.students, wrongs: data.wrongs }, (n, all) => { msg.textContent = `만드는 중… ${n} / ${all}명`; }); msg.textContent = `${data.students.length}명 저장 완료 (ZIP 파일)`; }
          catch (x) { console.error(x); msg.textContent = ''; UI.toast('저장하지 못했어요.', 'down'); } b.disabled = false; };
      } else {
        V.innerHTML = `<div class="tscroll"><table class="ttab"><thead><tr><th>번호</th><th>이름</th><th>가입한 날</th><th>마지막 접속</th><th>비밀번호</th></tr></thead><tbody>
          ${data.students.map(s => `<tr><td>${s.no}</td><td>${esc(s.name)}</td><td class="sm">${fmt(s.joined)}</td><td class="sm">${fmt(s.last)}</td><td><button class="btn ghost sm" data-r="${s.no}">초기화</button></td></tr>`).join('')}</tbody></table></div>
          <p class="tdnote">학생이 비밀번호를 잊으면 [초기화]로 새 비밀번호(숫자 4자리)를 정해 알려 주세요. 기록은 그대로 남아요.</p>`;
        V.querySelectorAll('[data-r]').forEach(b => b.onclick = async () => {
          const no = +b.dataset.r; const np = prompt(`${no}번 학생의 새 비밀번호 (숫자 4자리)`, ''); if (np == null) return;
          try { const r = await call('resetStudentPw', t.id, t.pw, cur, no, np.trim()); UI.toast(r.ok ? `${no}번 비밀번호를 ${np.trim()}(으)로 바꿨어요.` : r.message, r.ok ? 'up' : 'down', 3500); } catch { UI.toast('바꾸지 못했어요.', 'down'); }
        });
      }
    };
    shell();
  });
}
