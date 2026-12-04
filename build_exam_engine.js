// build_exam_engine.js — 인 맞음 확인 시험 페이지(빈칸 채우기 + 내용 시험)의 공통 CSS/JS를
// /exam-engine.css · /exam-engine.js 로 뽑아내고, 각 페이지에는 데이터만 남긴다. (2026-12-04, 기록용)
//
// 기준 페이지: bjtest17_exam22 (한글 입력 보호 guardCarry·blur 후 이동이 들어간 최신본)
// 대상: bjtest12_exam · 13_exam · 14_exam19 · 15_exam20 · 16_exam21 · 17_exam22 — 모두 같은 코드의 복사본이었다
//
// 사용: node build_exam_engine.js          (검사만, 파일은 쓰지 않음)
//       node build_exam_engine.js --write  (실제 적용)
// 이 스크립트는 "옛 복붙 페이지 → 엔진 페이지" 변환용이라 한 번 돌리고 나면 다시 돌릴 일이 없다.
// 이후 동작 수정은 exam-engine.js를, 새 시험은 최근 페이지를 복사해 EXAM·데이터만 바꾼다.
const fs = require('fs');

const WRITE = process.argv.includes('--write');
const V = '20261204';
const BASE = 'bjtest17_exam22/index.html';
const PAGES = ['bjtest12_exam', 'bjtest13_exam', 'bjtest14_exam19', 'bjtest15_exam20', 'bjtest16_exam21', 'bjtest17_exam22'];

const DATA_START = '    // 📖 빈칸 채우기 데이터';
const DATA_END = '    function getChosung';
const SUB_RE = /\n\s*<p style="color:var\(--hint-color\);font-size:\.88rem;margin:0 0 4px">(.*?)<\/p>/;

function between(s, a, b, from = 0) {
    const i = s.indexOf(a, from);
    if (i < 0) throw new Error('없음: ' + a);
    const j = s.indexOf(b, i + a.length);
    if (j < 0) throw new Error('없음: ' + b);
    return { text: s.slice(i + a.length, j), start: i, end: j + b.length };
}
function rep(s, a, b, n) {
    const c = s.split(a).length - 1;
    if (c !== n) throw new Error(`"${a}" ${c}개 (예상 ${n})`);
    return s.split(a).join(b);
}

// ── 1. 기준 페이지에서 공통 부분 뽑기 ──
const base = fs.readFileSync(BASE, 'utf8');
const css = between(base, '<style>\n', '    </style>').text;
const body = between(base, '<body>\n', '\n<script>').text;
const script = between(base, '\n<script>\n', '\n</script>').text;
const dataAt = script.indexOf(DATA_START), dataEnd = script.indexOf(DATA_END);
if (dataAt < 0 || dataEnd < 0) throw new Error('데이터 구간을 못 찾음');
const logicA = script.slice(0, dataAt);
let logicB = script.slice(dataEnd);

// 본문 틀: 장 번호·문항 수·시험 안내 줄만 페이지마다 다르다
let markup = body;
if (markup.includes('`') || markup.includes('${')) throw new Error('본문에 템플릿 문자가 있음');
markup = rep(markup, '계 17장', '계 ${EXAM.ch}장', 2);
markup = rep(markup, '1~8번', '1~${BLANK_N}번', 3);
markup = rep(markup, '9~10번', '${CONTENT_RANGE}', 3);
markup = rep(markup, '빈칸 채우기 8문제', '빈칸 채우기 ${BLANK_N}문제', 1);
markup = rep(markup, '내용 시험 2문제', '내용 시험 ${CONTENT_N}문제', 1);
const sub = markup.match(SUB_RE);
if (!sub) throw new Error('시험 안내 줄 없음');
markup = markup.replace(sub[0], '${SUB_HTML}');
const subTag = sub[0].trim().replace(sub[1], '${EXAM.sub}');
logicB = rep(logicB, '✏️ 내용 시험 (9~10번)', '✏️ 내용 시험 (${CONTENT_RANGE})', 1);

const engineJs = `// exam-engine.js — 인 맞음 확인 시험 페이지 공통 엔진 (빈칸 채우기 자동 채점 + 내용 시험 자가 채점)
// 각 페이지는 EXAM · blankQuestions · contentQuestions 만 정의하고 이 파일을 불러온다. 화면 틀도 여기서 만든다.
//   const EXAM = { ch: 17, sub: "12/6(일) 신 43년(22차) 인 맞음 확인 시험 · 대면" };  // sub 없으면 안내 줄 생략
// ⚠️ 이 파일이나 exam-engine.css를 고치면 시험 페이지들의 ?v= 값을 함께 올릴 것 (안 그러면 브라우저가 옛 파일을 씀)
// build_exam_engine.js로 bjtest17_exam22에서 뽑아냄 (2026-12-04)

    // 문항 수·번호 — 내용 시험 번호는 label("9.")에서 읽는다 (안내문에 번호가 빠진 시험이 있어서)
    const BLANK_N = blankQuestions.length;
    const CONTENT_N = contentQuestions.length;
    const CONTENT_RANGE = (() => {
        const nums = contentQuestions.map(q => parseInt(q.label, 10)).filter(n => !isNaN(n));
        const a = nums.length ? nums[0] : BLANK_N + 1, b = nums.length ? nums[nums.length - 1] : BLANK_N + CONTENT_N;
        return a === b ? \`\${a}번\` : \`\${a}~\${b}번\`;
    })();
    const SUB_HTML = EXAM.sub ? \`\\n        ${subTag.replace(/`/g, '\\`')}\` : '';

    document.body.insertAdjacentHTML('afterbegin', \`${markup}\`);

${logicA}${logicB}
`;

const engineCss = `/* exam-engine.css — 인 맞음 확인 시험 페이지 공통 스타일. exam-engine.js와 짝 (build_exam_engine.js로 뽑아냄) */
${css.replace(/^        /gm, '')}`;

// ── 2. 각 페이지를 데이터만 남긴 형태로 ──
const out = {};
for (const d of PAGES) {
    const f = d + '/index.html';
    const h = fs.readFileSync(f, 'utf8');
    const title = h.match(/<title>(.*?)<\/title>/)[1];
    const ch = +(title.match(/계 (\d+)장/) || [])[1];
    if (!ch) throw new Error(f + ': 장 번호 없음');
    const s = h.match(SUB_RE);
    const sc = between(h, '\n<script>\n', '\n</script>').text;
    const a = sc.indexOf('    // 📖 빈칸 채우기 데이터'), b = sc.indexOf(DATA_END);
    if (a < 0 || b < 0) throw new Error(f + ': 데이터 구간 없음');
    const data = sc.slice(a, b).replace(/\s+$/, '');
    if (!/const blankQuestions = /.test(data) || !/const contentQuestions = /.test(data)) throw new Error(f + ': 데이터 불완전');
    if (!h.includes('<script src="/nav.js"></script>')) throw new Error(f + ': nav.js 없음');
    const examLine = s
        ? `    const EXAM = { ch: ${ch}, sub: ${JSON.stringify(s[1])} };`
        : `    const EXAM = { ch: ${ch}, sub: null };`;
    out[f] = `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="stylesheet" href="/exam-engine.css?v=${V}">
</head>
<body>

<script>
    // 인 맞음 확인 시험 — 이 페이지에만 해당하는 것. 학습·모의고사·채점 동작은 /exam-engine.js
${examLine}

${data}
</script>
<script src="/exam-engine.js?v=${V}"></script>

<script src="/nav.js"></script>
</body>
</html>
`;
    console.log(`${d}: 계 ${ch}장 · ${s ? s[1] : '(안내 줄 없음)'} · ${(h.length / 1024).toFixed(1)}KB → ${(out[f].length / 1024).toFixed(1)}KB`);
}
console.log(`exam-engine.js ${(engineJs.length / 1024).toFixed(1)}KB · exam-engine.css ${(engineCss.length / 1024).toFixed(1)}KB`);

if (WRITE) {
    fs.writeFileSync('exam-engine.js', engineJs);
    fs.writeFileSync('exam-engine.css', engineCss);
    for (const [f, h] of Object.entries(out)) fs.writeFileSync(f, h);
    console.log('적용 완료');
} else console.log('(검사만 — 적용하려면 --write)');
