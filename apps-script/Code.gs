/**
 * 뉴하람 시 — 구글 시트 연결 코드 (선생님·학급·학생 로그인, 저장, 오답 기록)
 *
 * 처음 한 번: 배포 → 새 배포 → 웹 앱 (실행: 나, 액세스: 모든 사용자) → 나온 주소를 구글 사이트에 삽입
 * 코드를 바꾼 뒤: 배포 → 배포 관리 → 연필(수정) → 버전: 새 버전 → 배포 (주소는 그대로 유지돼요)
 * 시트 탭(선생님·학급·학생·저장·챕터 정리·오답 기록)은 처음 쓸 때 자동으로 만들어져요.
 */
const TEACHER_KEY = '1205';          // 선생님 계정을 만들 때 넣는 인증키
const ASSET = 'https://dydth-cyber.github.io/newharam-assets/';

const SH = {
  teachers: ['선생님', ['아이디', '이름', '비밀번호(암호화)', '가입일']],
  classes: ['학급', ['학급 코드', '학급 이름', '선생님 아이디', '만든 날']],
  students: ['학생', ['학급 코드', '번호', '이름', '비밀번호(암호화)', '가입일', '마지막 접속']],
  saves: ['저장', ['학급 코드', '번호', '이름', '마지막 저장', '진행 상황', '미니게임 별', '해결 문항', '처음에 맞힌 문항', '저장 데이터(건드리지 마세요)']],
  chapters: ['챕터 정리', ['학급 코드', '학급 이름', '번호', '이름', '이야기', '챕터', '상태', '해결 문항', '처음에 맞힌 문항', '틀린 횟수', '미니게임 별', '마지막 갱신']],
  wrongs: ['오답 기록', ['시각', '학급 코드', '학급 이름', '번호', '이름', '이야기', '챕터', '문항', '단원', '문제', '학생이 고른 답', '정답', '몇 번째 시도', '해설']],
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('뉴하람 시')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function appUrl() { return ScriptApp.getService().getUrl(); }

/* ---------- 시트 준비 ---------- */
const SHEET_MEMO = {};
function sheet_(key) {
  if (SHEET_MEMO[key]) return SHEET_MEMO[key];
  const ss = SpreadsheetApp.getActive(); const [name, head] = SH[key];
  let sh = ss.getSheetByName(name);
  if (sh && sh.getLastRow() >= 1 && sh.getRange(1, 1, 1, head.length).getValues()[0].map(String).join('|') === head.join('|')) return (SHEET_MEMO[key] = sh);
  return (SHEET_MEMO[key] = lock_(() => sheetPrep_(ss, key)));
}
function sheetPrep_(ss, key) {
  const [name, head] = SH[key];
  let sh = ss.getSheetByName(name);
  if (sh && sh.getLastRow() >= 1) {
    const cur = sh.getRange(1, 1, 1, head.length).getValues()[0].map(String);
    // 뒤에 칸만 새로 늘어난 경우(예: 오답 기록에 '해설' 칸 추가)는 기록을 그대로 두고 머리글만 채움
    const used = cur.filter(String).length;
    if (used < head.length && cur.slice(0, used).join('|') === head.slice(0, used).join('|')) sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#eef2f7');
    else if (cur.join('|') !== head.join('|')) { sh.setName(name + '(이전 ' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMdd-HHmm') + ')'); sh = null; }
  }
  if (sh && sh.getLastRow() === 0) { sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#eef2f7'); sh.setFrozenRows(1); }
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#eef2f7');
    sh.setFrozenRows(1);
    if (key === 'saves') sh.setColumnWidth(9, 120);
    if (key === 'wrongs') { sh.setColumnWidth(10, 360); sh.setColumnWidth(11, 200); sh.setColumnWidth(12, 200); }
  }
  return sh;
}
function setup() { Object.keys(SH).forEach(sheet_); }
function rows_(key) { const sh = sheet_(key); const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, SH[key][1].length).getValues(); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'nh::' + s, Utilities.Charset.UTF_8)); }
let LOCKED_ = false;
function lock_(fn) {
  if (LOCKED_) return fn(); // 이미 잠근 상태에서 또 부르는 경우
  const l = LockService.getScriptLock();
  if (!l.tryLock(25000)) throw new Error('BUSY: 지금 접속한 사람이 많아요. 잠시 뒤 다시 해 주세요.');
  LOCKED_ = true; try { return fn(); } finally { LOCKED_ = false; SpreadsheetApp.flush(); l.releaseLock(); }
}
// 많이 읽는 표에서 필요한 칸만 읽기
function cols_(key, n) { const sh = sheet_(key); const last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues(); }
const str = v => String(v == null ? '' : v).trim();

/* ---------- 선생님 ---------- */
function teacher_(tid, tpw) {
  const r = rows_('teachers').find(r => str(r[0]) === str(tid));
  if (!r || str(r[2]) !== hash_(tpw)) throw new Error('선생님 아이디나 비밀번호가 맞지 않아요.');
  return { id: str(r[0]), name: str(r[1]) };
}
function teacherSignup(key, tid, tpw, name) {
  if (str(key) !== TEACHER_KEY) return { ok: false, message: '인증키가 맞지 않아요.' };
  tid = str(tid); if (!/^[A-Za-z0-9_]{3,20}$/.test(tid)) return { ok: false, message: '아이디는 영어·숫자 3~20자로 만들어 주세요.' };
  if (str(tpw).length < 4) return { ok: false, message: '비밀번호는 4자 이상으로 만들어 주세요.' };
  return lock_(() => {
    if (rows_('teachers').some(r => str(r[0]) === tid)) return { ok: false, message: '이미 있는 아이디예요.' };
    sheet_('teachers').appendRow([tid, str(name) || tid, hash_(tpw), new Date()]);
    return teacherLogin(tid, tpw);
  });
}
function teacherLogin(tid, tpw) {
  let t; try { t = teacher_(tid, tpw); } catch (e) { return { ok: false, message: e.message }; }
  return { ok: true, id: t.id, name: t.name, classes: classesOf_(t.id) };
}
function classesOf_(tid) {
  const st = rows_('students');
  return rows_('classes').filter(r => str(r[2]) === tid).map(r => ({ code: str(r[0]), name: str(r[1]), count: st.filter(s => str(s[0]) === str(r[0])).length }));
}
function createClass(tid, tpw, name) {
  const t = teacher_(tid, tpw); name = str(name) || '새 학급';
  return lock_(() => {
    const used = new Set(rows_('classes').map(r => str(r[0])));
    let code; do { code = String(10000 + Math.floor(Math.random() * 90000)); } while (used.has(code));
    sheet_('classes').appendRow([code, name, t.id, new Date()]);
    return { ok: true, code: code, name: name, classes: classesOf_(t.id) };
  });
}
function myClass_(tid, tpw, code) {
  const t = teacher_(tid, tpw);
  const c = rows_('classes').find(r => str(r[0]) === str(code) && str(r[2]) === t.id);
  if (!c) throw new Error('내 학급이 아니에요.');
  return { code: str(c[0]), name: str(c[1]) };
}
function classReport(tid, tpw, code) {
  const c = myClass_(tid, tpw, code);
  const students = rows_('students').filter(r => str(r[0]) === c.code).map(r => ({ no: Number(r[1]), name: str(r[2]), joined: r[4] ? new Date(r[4]).getTime() : 0, last: r[5] ? new Date(r[5]).getTime() : 0 }));
  const saves = {}; rows_('saves').filter(r => str(r[0]) === c.code).forEach(r => { saves[Number(r[1])] = { progress: str(r[4]), stars: str(r[5]), solved: r[6], first: r[7], at: r[3] ? new Date(r[3]).getTime() : 0 }; });
  const chapters = rows_('chapters').filter(r => str(r[0]) === c.code).map(r => ({ no: Number(r[2]), name: str(r[3]), char: str(r[4]), ch: str(r[5]), status: str(r[6]), solved: r[7], first: r[8], wrong: r[9], stars: str(r[10]) }));
  const wr = rows_('wrongs').filter(r => str(r[1]) === c.code);
  const wrongs = wr.slice(-3000).map(r => ({ at: r[0] ? new Date(r[0]).getTime() : 0, no: Number(r[3]), name: str(r[4]), char: str(r[5]), ch: str(r[6]), q: str(r[7]), unit: str(r[8]), ask: str(r[9]), ans: str(r[10]), right: str(r[11]), n: Number(r[12]), explain: str(r[13] || '') }));
  students.sort((a, b) => a.no - b.no);
  return { ok: true, cls: c, students: students, saves: saves, chapters: chapters, wrongs: wrongs };
}
function resetStudentPw(tid, tpw, code, no, newPw) {
  const c = myClass_(tid, tpw, code);
  if (!/^\d{4}$/.test(str(newPw))) return { ok: false, message: '새 비밀번호는 숫자 4자리로 해 주세요.' };
  return lock_(() => {
    const sh = sheet_('students'); const rs = rows_('students');
    const i = rs.findIndex(r => str(r[0]) === c.code && Number(r[1]) === Number(no));
    if (i < 0) return { ok: false, message: '그 번호의 학생이 없어요.' };
    sh.getRange(i + 2, 4).setValue(hash_(newPw));
    return { ok: true };
  });
}
function renameClass(tid, tpw, code, name) {
  const c = myClass_(tid, tpw, code);
  return lock_(() => { const rs = rows_('classes'); const i = rs.findIndex(r => str(r[0]) === c.code); sheet_('classes').getRange(i + 2, 2).setValue(str(name) || c.name); return { ok: true }; });
}

/* ---------- 학생 ---------- */
function class_(code) { const c = rows_('classes').find(r => str(r[0]) === str(code)); return c ? { code: str(c[0]), name: str(c[1]) } : null; }
function studentSignup(code, no, name, pw) {
  const c = class_(code); if (!c) return { ok: false, message: '학급 코드가 맞지 않아요. 선생님께 다시 확인해 주세요.' };
  no = Number(no); if (!(no >= 1 && no <= 60)) return { ok: false, message: '번호를 확인해 주세요.' };
  if (!str(name)) return { ok: false, message: '이름을 적어 주세요.' };
  if (!/^\d{4}$/.test(str(pw))) return { ok: false, message: '비밀번호는 숫자 4자리로 만들어 주세요.' };
  return lock_(() => {
    const ex = rows_('students').find(r => str(r[0]) === c.code && Number(r[1]) === no);
    if (ex && str(ex[2]) === str(name) && str(ex[3]) === hash_(pw)) return { ok: true, name: str(name), cls: c.name, save: '' }; // 같은 가입을 두 번 보낸 경우
    if (ex) return { ok: false, message: no + '번은 이미 가입했어요. 비밀번호를 잊었다면 선생님께 초기화를 부탁하세요.' };
    sheet_('students').appendRow([c.code, no, str(name), hash_(pw), new Date(), new Date()]);
    return { ok: true, name: str(name), cls: c.name, save: '' };
  });
}
function student_(code, no, pw) {
  const rs = rows_('students'); const i = rs.findIndex(r => str(r[0]) === str(code) && Number(r[1]) === Number(no));
  if (i < 0 || str(rs[i][3]) !== hash_(pw)) return null;
  return { code: str(rs[i][0]), no: Number(rs[i][1]), name: str(rs[i][2]), row: i + 2 };
}
function saveRow_(code, no) { const rs = cols_('saves', 2); const i = rs.findIndex(r => str(r[0]) === str(code) && Number(r[1]) === Number(no)); return i < 0 ? 0 : i + 2; }
function studentLogin(code, no, pw) {
  const c = class_(code); if (!c) return { ok: false, message: '학급 코드가 맞지 않아요.' };
  const s = student_(code, no, pw); if (!s) return { ok: false, message: '번호나 비밀번호가 맞지 않아요. 처음이라면 [처음 왔어요]를 눌러 가입해 주세요.' };
  sheet_('students').getRange(s.row, 6).setValue(new Date());
  const row = saveRow_(s.code, s.no);
  const save = row ? sheet_('saves').getRange(row, 9, 1, 6).getValues()[0].map(String).join('') : '';
  return { ok: true, name: s.name, cls: c.name, save: save || '' };
}

/* ---------- 저장 + 오답 ---------- */
const CHAR_NAMES = { audrey: '오드리', tony: '토니', olivia: '올리비아', riam: '리암' };
const MG_NAMES = { sortline: '분류 라인', graph: '그래프 조립', ratio: '부품 추적', interview: '마음을 여는 면담', heatrun: '폭염 수거 달리기', dodge: '흔들리는 온실', rhythm: '라디오 리듬 수리', power: '전력 분배기', firewall: '기억 방화벽' };
const MG_CH = { sortline: 1, graph: 2, heatrun: 2, ratio: 3, dodge: 3, interview: 4, rhythm: 4, power: 5, firewall: 5 };
const CH_LABEL = n => (n === 1 ? '오프닝·1장' : n + '장');
const qChapter_ = q => { const m = String(q).match(/^c(\d+)q/); return m ? Number(m[1]) : 1; };
function sceneLabel_(sc) {
  if (!sc || sc === 'opening') return '오프닝';
  if (sc === 'done') return '1장 완료';
  const m = String(sc).match(/^ch(\d+)-(.*)$/); if (!m) return sc;
  return m[2] === 'done' ? m[1] + '장 완료' : m[1] + '장 진행 중';
}
function sceneChapter_(sc) { if (!sc || sc === 'opening') return 0; if (sc === 'done') return 1.5; const m = String(sc).match(/^ch(\d+)-(.*)$/); if (!m) return 0; return Number(m[1]) + (m[2] === 'done' ? 0.5 : 0); }
function saveGame(code, no, pw, json, outbox) {
  const s = student_(code, no, pw); if (!s) throw new Error('로그인 정보가 맞지 않아요.');
  const c = class_(code) || { code: code, name: '' };
  {
    const now = new Date();
    let data = {}; try { data = JSON.parse(json) || {}; } catch (e) {}
    const chars = data.chars || {}; const prog = [], mg = [], q = [0, 0];
    Object.keys(chars).forEach(id => { const ch = chars[id];
      prog.push((CHAR_NAMES[id] || id) + ' ' + sceneLabel_(ch.scene));
      Object.keys(ch.mg || {}).forEach(k => mg.push((ch.mg[k].name || MG_NAMES[k] || k) + ' ★' + (ch.mg[k].stars || 0)));
      Object.keys(ch.quiz || {}).forEach(k => { if (ch.quiz[k].done) q[0]++; if (ch.quiz[k].correct) q[1]++; }); });
    const sv = sheet_('saves'); let row = saveRow_(s.code, s.no);
    if (!row) row = lock_(() => saveRow_(s.code, s.no) || (sv.appendRow([s.code, s.no, s.name, now]), sv.getLastRow()));
    // 칸 하나에 5만 자까지만 들어가므로 저장 데이터는 4만 5천 자씩 나눠 9~14번째 칸에 넣음
    const parts = []; for (let i = 0; i < 6; i++) parts.push(String(json).slice(i * 45000, (i + 1) * 45000));
    sv.getRange(row, 1, 1, 14).setValues([[s.code, s.no, s.name, now, prog.join(', '), mg.join(', '), q[0], q[1]].concat(parts)]);
    // 오답 기록 (장면 저장 때 함께 온 것)
    let list = []; try { list = JSON.parse(outbox || '[]') || []; } catch (e) {}
    if (list.length) {
      const out = list.slice(0, 200).map(w => [w.at ? new Date(w.at) : now, s.code, c.name, s.no, s.name, CHAR_NAMES[w.char] || w.char || '', CH_LABEL(qChapter_(w.q)), w.q || '', w.unit || '', String(w.ask || '').slice(0, 400), String(w.ans || '').slice(0, 300), String(w.right || '').slice(0, 300), w.n || 1, String(w.explain || '').slice(0, 400)]);
      const ws = sheet_('wrongs'); lock_(() => ws.getRange(ws.getLastRow() + 1, 1, out.length, out[0].length).setValues(out));
    }
    // 챕터 정리 (학생 × 이야기 × 챕터 한 줄씩)
    const cs = sheet_('chapters'); const crow = rows_('chapters');
    Object.keys(chars).forEach(id => { const ch = chars[id]; const at = sceneChapter_(ch.scene);
      const per = {};
      Object.keys(ch.quiz || {}).forEach(k => { const n = qChapter_(k); const p = per[n] || (per[n] = { solved: 0, first: 0, wrong: 0, stars: [] }); const e = ch.quiz[k]; if (e.done) p.solved++; if (e.correct) p.first++; p.wrong += e.wrong != null ? e.wrong : Math.max(0, (e.attempts || 0) - (e.correct ? 1 : 0) - (e.done && !e.correct ? 0 : 0)); });
      Object.keys(ch.mg || {}).forEach(k => { const n = ch.mg[k].ch || MG_CH[k] || 1; const p = per[n] || (per[n] = { solved: 0, first: 0, wrong: 0, stars: [] }); p.stars.push((ch.mg[k].name || MG_NAMES[k] || k) + ' ★' + (ch.mg[k].stars || 0)); });
      Object.keys(per).forEach(nk => { const n = Number(nk), p = per[n];
        const status = at >= n + 0.5 || (n === 1 && at >= 1.5) ? '완료' : '진행 중';
        const vals = [s.code, c.name, s.no, s.name, CHAR_NAMES[id] || id, CH_LABEL(n), status, p.solved, p.first, p.wrong, p.stars.join(', '), now];
        const i = crow.findIndex(r => str(r[0]) === s.code && Number(r[2]) === s.no && str(r[4]) === (CHAR_NAMES[id] || id) && str(r[5]) === CH_LABEL(n));
        if (i >= 0) { cs.getRange(i + 2, 1, 1, vals.length).setValues([vals]); crow[i] = vals; } else { cs.appendRow(vals); crow.push(vals); }
      });
    });
    return { ok: true, sent: list.length };
  }
}
