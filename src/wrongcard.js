// 선생님 화면: 학생별 오답 노트를 그림(PNG)으로 만들기 — 한 학생 저장 / 반 전체 저장(ZIP)
// 한 장에 문항 6개씩, 넘치면 여러 장. 같은 문항을 여러 번 틀렸으면 마지막에 고른 답과 틀린 횟수로 한 칸.
import JSZip from 'jszip';
import { staticExplain } from './quiz.js';
import { ALT } from './quiz_alt.js';
const CID = { '오드리': 'audrey', '리암': 'riam', '토니': 'tony', '올리비아': 'olivia' };
const explainOf = w => strip(w.explain) || strip(staticExplain(CID[w.char] || w.char, w.q, ALT, w));

const W = 1240, PAD = 56, PER = 6;
const FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const strip = s => String(s ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const dstr = t => { const d = t ? new Date(t) : new Date(); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };

// 같은 문항은 하나로 (마지막 시도 기준)
export function groupWrongs(list) {
  const g = new Map();
  list.slice().sort((a, b) => a.at - b.at).forEach(w => { const k = (w.char || '') + '|' + w.q; const e = g.get(k) || { ...w, times: 0 }; Object.assign(e, w, { times: e.times + 1 }); g.set(k, e); });
  return [...g.values()].sort((a, b) => (a.q > b.q ? 1 : -1));
}
function wrapLines(g, text, maxW) {
  const out = []; let line = '';
  for (const word of strip(text).split(/(\s+)/)) {
    const tryLine = line + word;
    if (g.measureText(tryLine).width <= maxW) { line = tryLine; continue; }
    if (line.trim()) out.push(line.trim());
    line = '';
    // 한 낱말이 너무 길면 글자 단위로 자름
    let chunk = '';
    for (const ch of word.trimStart()) { if (g.measureText(chunk + ch).width > maxW) { out.push(chunk); chunk = ch; } else chunk += ch; }
    line = chunk;
  }
  if (line.trim()) out.push(line.trim());
  return out.length ? out : [''];
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// 세로로 두 칸: 왼쪽 = 문제·내가 고른 답·다시 풀기 칸 / 오른쪽 = 정답·해설
const CW = W - PAD * 2, LW = 640, RX = PAD + LW, RW = CW - LW;
function measureItem(g, w) {
  const li = LW - 48, ri = RW - 44;
  g.font = `700 24px ${FONT}`; const q = wrapLines(g, w.ask, li).slice(0, 7);
  g.font = `500 21px ${FONT}`; const a = wrapLines(g, strip(w.ans), li - 30).slice(0, 3);
  g.font = `700 22px ${FONT}`; const r = wrapLines(g, strip(w.right), ri - 30).slice(0, 5);
  g.font = `500 20px ${FONT}`; const ex = explainOf(w); const e = ex ? wrapLines(g, ex, ri).slice(0, 8) : [];
  const lh = 72 + q.length * 34 + 16 + 30 + a.length * 30 + 20 + 100;
  const rh = 72 + 30 + r.length * 32 + (e.length ? 22 + 30 + e.length * 30 : 0) + 24;
  return { q, a, r, e, h: Math.max(lh, rh) };
}

// 한 학생 → 캔버스 여러 장
export async function studentCards({ cls, student, wrongs }) {
  try { await document.fonts?.ready; } catch {}
  const items = groupWrongs(wrongs);
  const pages = []; for (let i = 0; i < Math.max(1, items.length); i += PER) pages.push(items.slice(i, i + PER));
  const meas = document.createElement('canvas').getContext('2d');
  return pages.map((page, pi) => {
    const ms = page.map(w => measureItem(meas, w));
    const TOP = 222;
    const H = TOP + ms.reduce((s, m) => s + m.h + 22, 0) + (page.length ? 0 : 120) + 80;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    // 바탕: 공책 종이
    g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,150,190,.18)'; g.lineWidth = 1; for (let y = 200; y < H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#e46a5a'; g.fillRect(PAD - 22, 0, 3, H);
    // 머리
    g.fillStyle = '#1d2b3a'; g.fillRect(0, 0, W, 150);
    g.fillStyle = '#ffd54f'; g.font = `900 22px ${FONT}`; g.fillText('뉴하람 시 · 복습 오답 노트', PAD, 50);
    g.fillStyle = '#ffffff'; g.font = `900 46px ${FONT}`; g.fillText(`${student.no}번 ${strip(student.name)}`, PAD, 108);
    g.font = `500 22px ${FONT}`; g.fillStyle = '#b7c7d8'; g.textAlign = 'right';
    g.fillText(`${strip(cls.name)} · ${dstr()} 기준`, W - PAD, 62);
    g.fillText(`틀린 문항 ${items.length}개${pages.length > 1 ? ` · ${pi + 1}/${pages.length}쪽` : ''}`, W - PAD, 104); g.textAlign = 'left';
    if (!page.length) { g.fillStyle = '#2e7d32'; g.font = `800 30px ${FONT}`; g.fillText('아직 틀린 문항이 없어요. 멋져요!', PAD, TOP + 40); return cv; }
    // 칸 제목 + 가운데 접는 선
    g.font = `900 22px ${FONT}`;
    g.fillStyle = '#1d2b3a'; g.fillText('문제', PAD + 6, 190);
    g.fillStyle = '#2e7d32'; g.fillText('정답 · 해설', RX + 24, 190);
    g.fillStyle = '#9a8f78'; g.font = `500 16px ${FONT}`; g.textAlign = 'right'; g.fillText('✂ 가운데 선을 접어 정답을 가리고 다시 풀어 봐요', W - PAD, 190); g.textAlign = 'left';
    let y = TOP;
    page.forEach((w, i) => {
      const m = ms[i], x = PAD;
      g.fillStyle = '#ffffff'; rr(g, x, y, CW, m.h, 16); g.fill();
      g.fillStyle = '#f1f8f1'; g.save(); rr(g, x, y, CW, m.h, 16); g.clip(); g.fillRect(RX, y, RW, m.h); g.restore();
      g.strokeStyle = '#d9cdb5'; g.lineWidth = 2; rr(g, x, y, CW, m.h, 16); g.stroke();
      // 번호 동그라미 + 단원 띠
      const n = pi * PER + i + 1;
      g.fillStyle = '#e46a5a'; g.beginPath(); g.arc(x + 34, y + 34, 20, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.fillText(String(n), x + 34, y + 42); g.textAlign = 'left';
      const tag = [w.char, w.ch, strip(w.unit)].filter(Boolean).join(' · ');
      g.font = `700 18px ${FONT}`; const tw = Math.min(LW - 90, g.measureText(tag).width + 28);
      g.fillStyle = '#e8f1fb'; rr(g, x + 66, y + 16, tw, 36, 18); g.fill(); g.fillStyle = '#2b5c8a'; g.fillText(tag, x + 80, y + 40, tw - 28);
      // 왼쪽: 문제
      let yy = y + 90;
      g.fillStyle = '#1d2b3a'; g.font = `700 24px ${FONT}`; m.q.forEach(l => { g.fillText(l, x + 24, yy); yy += 34; });
      yy += 16;
      g.fillStyle = '#c62828'; g.font = `800 19px ${FONT}`; g.fillText(`✗ 내가 고른 답${w.times > 1 ? `  (${w.times}번 틀림)` : ''}`, x + 24, yy); yy += 30;
      g.font = `500 21px ${FONT}`; m.a.forEach(l => { g.fillText(l, x + 54, yy); yy += 30; });
      // 비계: 다시 풀기 칸 (카드 아래쪽에 붙임)
      const sy = y + m.h - 92;
      g.fillStyle = '#8a7a5c'; g.font = `700 18px ${FONT}`; g.fillText('왜 틀렸을까? / 다시 풀어 보면', x + 24, sy + 18);
      g.strokeStyle = '#c9bb9c'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x + 290, sy + 22); g.lineTo(RX - 24, sy + 22); g.moveTo(x + 24, sy + 58); g.lineTo(RX - 24, sy + 58); g.stroke(); g.setLineDash([]);
      // 오른쪽: 정답·해설
      let ry = y + 40;
      g.fillStyle = '#2e7d32'; g.font = `900 20px ${FONT}`; g.fillText('✓ 정답', RX + 24, ry); ry += 34;
      g.font = `700 22px ${FONT}`; m.r.forEach(l => { g.fillText(l, RX + 30, ry); ry += 32; });
      if (m.e.length) {
        ry += 10; g.strokeStyle = '#cfe3cf'; g.lineWidth = 1; g.beginPath(); g.moveTo(RX + 24, ry - 4); g.lineTo(RX + RW - 24, ry - 4); g.stroke();
        ry += 24; g.fillStyle = '#5d6b4f'; g.font = `900 18px ${FONT}`; g.fillText('해설', RX + 24, ry); ry += 30;
        g.fillStyle = '#33402b'; g.font = `500 20px ${FONT}`; m.e.forEach(l => { g.fillText(l, RX + 24, ry); ry += 30; });
      }
      y += m.h + 22;
    });
    // 가운데 접는 선 (페이지 위아래로)
    g.strokeStyle = '#8a7a5c'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(RX, 166); g.lineTo(RX, H - 60); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#9a8f78'; g.font = `500 17px ${FONT}`; g.fillText('문항은 풀 때마다 숫자가 바뀌어요. 여기 적힌 것은 학생이 그때 받은 문제예요.', PAD, H - 30);
    return cv;
  });
}
const toBlob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
const safe = s => strip(s).replace(/[\\/:*?"<>|]/g, '').slice(0, 20);
function download(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
// 저장이 막히는 환경(구글 사이트 안 등)을 위해 미리보기도 함께 띄움
function preview(UI, cvs, title, note) {
  const imgs = cvs.map(cv => `<img src="${cv.toDataURL('image/png')}" style="width:100%;border-radius:8px;margin:6px 0;box-shadow:0 2px 10px rgba(0,0,0,.3)">`).join('');
  const s = UI.openModal(`<h2>${UI.esc(title)}</h2><p class="mhint">${note}</p><div style="max-height:62vh;overflow:auto">${imgs}</div><button class="btn" id="wcClose">닫기</button>`, 'summary');
  s.querySelector('#wcClose').onclick = UI.closeModal;
}
export async function saveStudent(UI, { cls, student, wrongs }) {
  const cvs = await studentCards({ cls, student, wrongs });
  const base = `오답노트_${student.no}번_${safe(student.name)}`;
  for (let i = 0; i < cvs.length; i++) download(await toBlob(cvs[i]), cvs.length > 1 ? `${base}_${i + 1}.png` : `${base}.png`);
  preview(UI, cvs, `${student.no}번 ${strip(student.name)} 오답 노트`, '파일로 내려받았어요. 내려받기가 안 되면 아래 그림을 오른쪽 클릭(태블릿은 길게 누르기) → <b>이미지 저장</b>을 눌러 주세요.');
}
export async function saveClass(UI, { cls, students, wrongs }, onProgress) {
  const zip = new JSZip(); let n = 0;
  for (const st of students) {
    const mine = wrongs.filter(w => w.no === st.no);
    const cvs = await studentCards({ cls, student: st, wrongs: mine });
    const base = `${String(st.no).padStart(2, '0')}번_${safe(st.name)}`;
    for (let i = 0; i < cvs.length; i++) zip.file(cvs.length > 1 ? `${base}_${i + 1}.png` : `${base}.png`, await toBlob(cvs[i]));
    onProgress?.(++n, students.length);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  download(blob, `오답노트_${safe(cls.name)}_${dstr().replace(/\./g, '')}.zip`);
  return blob;
}
