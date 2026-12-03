/**
 * 뉴하람 시 — 구글 시트 연결 코드 (로그인·저장)
 * 처음 한 번: 위쪽 함수 목록에서 setup 을 골라 ▶실행 → 권한 허용
 * 그다음: 배포 → 새 배포 → 웹 앱 (실행: 나, 액세스: 모든 사용자) → 나온 주소를 구글 사이트에 삽입
 */
const ASSET = 'https://dydth-cyber.github.io/newharam-assets/';
const SHEET_STUDENTS = '학생';
const SHEET_SAVES = '저장';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('뉴하람 시')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function setup() {
  const ss = SpreadsheetApp.getActive();
  let st = ss.getSheetByName(SHEET_STUDENTS);
  if (!st) {
    st = ss.insertSheet(SHEET_STUDENTS);
    st.getRange(1, 1, 1, 3).setValues([['아이디', '비밀번호', '이름']]).setFontWeight('bold');
    st.getRange(2, 1, 2, 3).setValues([['test1', '1234', '시험 학생1'], ['test2', '1234', '시험 학생2']]);
    st.setFrozenRows(1);
  }
  let sv = ss.getSheetByName(SHEET_SAVES);
  if (!sv) {
    sv = ss.insertSheet(SHEET_SAVES);
    sv.getRange(1, 1, 1, 8).setValues([['아이디', '이름', '마지막 저장', '오드리 진행', '분류 라인 별', '해결 문항', '처음에 맞힌 문항', '저장 데이터(건드리지 마세요)']]).setFontWeight('bold');
    sv.setFrozenRows(1); sv.setColumnWidth(8, 120);
  }
}

function findStudent_(id, pw) {
  const rows = SpreadsheetApp.getActive().getSheetByName(SHEET_STUDENTS).getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === String(id).trim() && String(rows[i][1]).trim() === String(pw).trim()) return { id: String(rows[i][0]).trim(), name: String(rows[i][2] || rows[i][0]) };
  }
  return null;
}
function saveRow_(id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SAVES);
  const ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues();
  for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 1;
  return 0;
}

function login(id, pw) {
  const s = findStudent_(id, pw);
  if (!s) return { ok: false, message: '아이디나 비밀번호가 맞지 않아요.' };
  const row = saveRow_(s.id);
  const save = row ? SpreadsheetApp.getActive().getSheetByName(SHEET_SAVES).getRange(row, 8).getValue() : '';
  return { ok: true, id: s.id, name: s.name, save: save || '' };
}

const SCENES = { 'opening': '오프닝', 'ch1-start': '1장 시작', 'ch1-radio': '1장 라디오', 'ch1-line': '1장 분류 라인', 'ch1-explore': '1장 센터 둘러보기', 'ch1-evening': '1장 저녁', 'ch1-summary': '1장 결산', 'done': '1장 완료' };
function saveGame(id, pw, json) {
  const s = findStudent_(id, pw);
  if (!s) throw new Error('로그인 정보가 맞지 않아요.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SAVES);
    let row = saveRow_(s.id); if (!row) { row = sh.getLastRow() + 1; }
    let summary = ['', '', '', ''];
    try {
      const a = JSON.parse(json).chars.audrey;
      if (a) {
        const qs = Object.values(a.quiz || {});
        summary = [SCENES[a.scene] || a.scene, (a.mg && a.mg.sortline) ? a.mg.sortline.stars : '', qs.filter(q => q.done).length, qs.filter(q => q.correct).length];
      }
    } catch (e) {}
    sh.getRange(row, 1, 1, 8).setValues([[s.id, s.name, new Date(), summary[0], summary[1], summary[2], summary[3], json]]);
  } finally { lock.releaseLock(); }
  return true;
}
