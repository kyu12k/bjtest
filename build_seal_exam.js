// 인 맞음 확인 시험(전개도·제목·성구·빈칸형) 페이지 생성기 — 신 44년 1차(2027-01-03)부터.
// 빈칸+내용형 시험은 exam-engine.js를 쓴다. 이쪽은 bjtest_mock 엔진 + applyCommon + diagram.js(전개도).
// 다음 시험: 아래 EXAM만 바꾸고 `node build_seal_exam.js` → 메인 index.html 카드 추가
const fs = require('fs');
const { applyCommon, loadVerses } = require('./build_gosi.js');
const DG_VER = '20261229';

const EXAM = {
    dir: 'bjtest1_exam4401',
    name: '신 44년(1차) 인 맞음 확인 시험', date: '1/3(일) · 대면',
    ch: 1,
    titles: [   // 안내문 문구 그대로
        ['계 1:1~8', '계시록 전장의 요약과 결론'],
        ['계 1:9~20', '계시록 사건의 시작과 일곱 별과 일곱 금 촛대의 비밀'],
    ],
    verses: [1, 2, 3, 20],
    blanks: [[4, 5], [7], [9], [13, 14], [18, 19]],   // 안내문이 묶은 대로. 빈칸은 장 페이지의 {…}
    diagram: {
        top: '배도', left: '이 일', right: '후(계 4:1)',
        cols: '.7fr 1fr 1fr 1.15fr', line: 3, rows: 4,
        items: [
            { r: 1, c: 1, span: 2, ref: '계 1:1~8', notes: ['요약', '결론'], any: true },
            { r: 2, c: 1, span: 2, ref: '계 1:9~20', notes: ['안수', '편지 지시'] },
            { r: 3, c: 2, ref: '계 2, 3장', notes: ['편지'] },
            { r: 3, c: 3, ref: '계 4, 5장', notes: ['영계'] },
            { r: 3, c: 4, ref: '계 10장', notes: ['계시 받음'] },
            { r: 4, c: 4, ref: '계 6:1~11', notes: ['1~5째 인'] },
        ],
    },
};

const src = loadVerses(EXAM.ch);
const raw = v => {
    const x = src.find(y => y.v === v);
    if (!x) throw new Error(`계 ${EXAM.ch}:${v} 없음`);
    return x.raw.replace(/\d+\)/g, '');   // 난외주 번호 "1)" 제거
};
let num = 1; // 1번은 전개도
const titleData = EXAM.titles.map(([r, a]) => ({ num: ++num, q: `${r}의 제목을 기록하시오.`, a }));
const verseData = EXAM.verses.map(v => ({ num: ++num, ref: `계 ${EXAM.ch}:${v}`, hint: '', full: raw(v).replace(/[{}]/g, '') }));
const blankData = EXAM.blanks.map(g => ({ num: ++num, ref: `계 ${EXAM.ch}:${g.join('~')}`, raw: g.map(raw).join('<br>') }));
blankData.forEach(b => { if (!b.raw.includes('{')) throw new Error(`${b.ref} 빈칸 없음`); });
const EXAMS = { '1-1': { label: '제목 · 핵심 성구 · 빈칸', total: num - 1, titleData, verseData, blankData } };

let html = fs.readFileSync('bjtest_mock/index.html', 'utf8');
const rep = (from, to) => {
    const n = html.split(from).length - 1;
    if (n !== 1) throw new Error(`치환 대상 ${n}개: ${from.slice(0, 60)}`);
    html = html.replace(from, () => to);
};
const s = html.indexOf('const EXAMS = {'), eA = "SPOT['2-1']=SPOT['1-1'];", e = html.indexOf(eA) + eA.length;
if (s < 0 || e < eA.length) throw new Error('EXAMS/SPOT 경계 못 찾음');
html = html.slice(0, s) + 'const EXAMS = ' + JSON.stringify(EXAMS, null, 1) + ';\nconst SPOT = {}; // 틀린 부분 찾기 없음 — 탭 숨김\n' + html.slice(e);
rep('<title>천국고시 모의고사 (계 1~11장)</title>', `<title>${EXAM.name} · 계 ${EXAM.ch}장</title>`);
rep('<h1>📝 천국고시 모의고사</h1>', `<h1>📝 계 ${EXAM.ch}장 시험 대비</h1>`);
rep('<p class="sub">계 1~11장 · 1~3단계 · 4단계</p>', `<p class="sub">${EXAM.name} · ${EXAM.date} · 전개도·제목·성구·빈칸</p>`);
const list = html.match(/(<div class="exam-btn-list">\n)([\s\S]*?)(\n    <\/div>)/);
if (!list || (list[2].match(/selectStage/g) || []).length !== 4) throw new Error('문제지 목록 못 찾음');
html = html.replace(list[0], () => list[1] + `      <button class="exam-btn" onclick="selectStage('1')">계 ${EXAM.ch}장</button>` + list[3]);
rep(`const s=new URLSearchParams(location.search).get('stage');\n  if(s) selectStage(s);`, `selectStage('1');\n  setMode('diagram');`);
rep("const HKEY='bj_history';", `const HKEY='bj_history_${EXAM.dir}';`);
html = applyCommon(html);

// ── 전개도 연결 ──
rep(`<button class="tab active" id="tabS"`, `<button class="tab" id="tabD" onclick="setMode('diagram')">🗺️ 전개도</button>\n      <button class="tab active" id="tabS"`);
rep('<div id="studyView" style="display:none">', '<div id="dgView" style="display:none"></div>\n\n<div id="studyView" style="display:none">');
rep(`  document.getElementById('studyView').style.display=mode==='study'?'block':'none';`,
    `  document.getElementById('dgView').style.display=mode==='diagram'?'block':'none';\n  document.getElementById('tabD').classList.toggle('active',mode==='diagram');\n  if(mode==='diagram') dgOpen();\n  document.getElementById('studyView').style.display=mode==='study'?'block':'none';`);
rep(`document.getElementById('e-body').innerHTML=html;`, `document.getElementById('e-body').innerHTML=dgExamCard()+html; dgExamReady();`);
rep(`document.getElementById('e-body').innerHTML=buildExamHtml(EXAMS[n],ti,vi,qi,'e');`, `document.getElementById('e-body').innerHTML=dgExamCard(n)+buildExamHtml(EXAMS[n],ti,vi,qi,'e'); dgExamReady();`);
rep(`  if(curExam!=='__retry__') saveHistItem(`, `  [score,total]=dgExamGrade(score,total,wrongs,false);\n  if(curExam!=='__retry__') saveHistItem(`);
rep(`  if(total===0){alert('아직 입력한 답이 없습니다.'); return;}\n  lastResultCtx='exam';`, `  [score,total]=dgExamGrade(score,total,wrongs,true);\n  if(total===0){alert('아직 입력한 답이 없습니다.'); return;}\n  lastResultCtx='exam';`);
rep(`t.closest('#e-body,#pool-body')`, `t.closest('#e-body,#pool-body,#dgView')`);
// 단계가 없는 시험 — 단계 표현 정리
rep('📚 장별', '📚 전체');
rep('placeholder="장 제목을 입력하세요"', 'placeholder="제목을 입력하세요"');
rep('최근 기록 (이 단계·유형)', '최근 기록');
rep(`    +'<th style="padding:4px 6px;font-weight:normal">단계</th>'\n`, '');
rep(`      <td style="padding:6px">\${r.stage?r.stage+'단계':'-'}</td>\n`, '');

// 휴대폰에서 nav.js의 신고 버튼이 '푼 문제만 채점' 버튼을 덮어 눌리지 않는다 → 한 줄 위로
rep('/* ── 틀린 부분 찾기 ── */', '@media(max-width:600px){#partialBtn,#poolPartialBtn{bottom:84px!important}}\n/* ── 틀린 부분 찾기 ── */');

const mainAt = html.indexOf('<script>\nwindow.onscroll');
if (mainAt < 0) throw new Error('본 스크립트 못 찾음');
html = html.slice(0, mainAt) + `<script>\nconst DIAGRAM = ${JSON.stringify(EXAM.diagram, null, 1)};\n</script>\n<script src="/diagram.js?v=${DG_VER}"></script>\n` + html.slice(mainAt);

fs.mkdirSync(EXAM.dir, { recursive: true });
fs.writeFileSync(`${EXAM.dir}/index.html`, html);
console.log(`${EXAM.dir}: 전개도 1 · 제목 ${titleData.length} · 성구 ${verseData.length} · 빈칸 ${blankData.length} = ${num}문항`);
