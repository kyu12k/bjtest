// 천국고시 문답지형 페이지 생성기 — 받은 문답지(제목·성구·괄호 빈칸)를 그대로 단계별 페이지로 만든다.
// 2026-12 (신 43년 2차 본고사)부터. 범위의 "모든 절"을 넣는 건 build_gosi.js, 문답지를 받았을 땐 이것.
// bjtest_mock 엔진 + build_gosi.js의 공통 수정(applyCommon: 빈칸 너비·커서·결과 가독성·한글 입력 보호)을 그대로 쓴다.
//
// 사용: 문답지를 gosi_paper_{ID}.js로 옮겨 적고 아래 PAPER만 바꾼 뒤 `node build_gosi_paper.js`
//   → 폴더 bjtest_gosi{ID}_1 ~ _4, 메인 index.html 카드 4개는 직접 추가
// 문항 번호: 데이터에 nums가 있으면 문답지에 인쇄된 번호 그대로(빠짐·겹침 포함), 없으면 1번부터.
// 성구·빈칸 문장은 개역한글 원본(bjtest{N}/index.html)과 띄어쓰기·쉼표·괄호를 빼고 대조한다. 다르면 멈춘다
// (문답지 오타는 데이터 파일에서 원문대로 고치고 그 파일 머리에 적어 둔다).
const fs = require('fs');
const { applyCommon, TITLES, loadVerses } = require('./build_gosi.js');

const PAPER = {
    id: '4312',                         // 폴더 bjtest_gosi4312_1 ~ _4 (신 43년 12월)
    name: '2차 본고사 대비',
    data: require('./gosi_paper_4312.js'),
};

const flat = t => t.replace(/[\s,{}()⋅·]/g, '');
const canon = ref => {
    const [ch, v] = ref.split(':').map(Number);
    const x = loadVerses(ch).find(y => y.v === v);
    if (!x) throw new Error(`계 ${ref} 원본 없음`);
    return x.raw.replace(/[{}]/g, '');
};
const check = (ref, text) => {
    if (flat(canon(ref)) !== flat(text)) throw new Error(`계 ${ref} 문답지와 원본이 다름\n 문답지: ${text}\n 원본  : ${canon(ref)}`);
};
const chRange = chs => {
    const u = [...new Set(chs)].sort((a, b) => a - b);
    return u.length > 1 ? `계 ${u[0]}~${u[u.length - 1]}장` : `계 ${u[0]}장`;
};
const CIRCLE = ['①', '②', '③', '④'];

const mock = fs.readFileSync('bjtest_mock/index.html', 'utf8');
for (const stage of ['1', '2', '3', '4']) {
    const papers = PAPER.data[stage];
    if (!papers) throw new Error(`${stage}단계 문답지 없음`);
    if (papers.length > 4) throw new Error(`${stage}단계: 문제지가 4개를 넘음 (엔진은 s-1~s-4만 봄)`);
    const EXAMS = {}, report = [], allChs = [];
    let stageTotal = 0;
    papers.forEach((p, i) => {
        let num = 0;
        const count = p.titles.length + p.verses.length + p.blanks.length;
        if (p.nums && p.nums.length !== count) throw new Error(`${stage}단계 문제지 ${i + 1}: nums ${p.nums.length}개 ≠ 문항 ${count}개`);
        const no = () => (p.nums ? p.nums[num++] : ++num);   // 문답지에 인쇄된 번호(빠지거나 겹쳐도 그대로)
        const titleData = p.titles.map(ch => {
            if (!TITLES[ch] || TITLES[ch].includes('<')) throw new Error(`${ch}장 제목 이상: ${TITLES[ch]}`);
            const ans = PAPER.data.TITLE_ANSWERS && PAPER.data.TITLE_ANSWERS[ch];
            if (ans && flat(ans) !== flat(TITLES[ch])) throw new Error(`${ch}장 제목: 문답지 "${ans}" ≠ 메인 "${TITLES[ch]}"`);
            return { num: no(), q: `계 ${ch}장의 제목을 기록하시오.`, a: TITLES[ch] };
        });
        const verseData = p.verses.map(([ref, hint, full]) => {
            check(ref, full);
            if (!full.startsWith(hint)) throw new Error(`계 ${ref} 힌트가 전문 앞부분이 아님`);
            return { num: no(), ref: `계 ${ref}`, hint, full };
        });
        const blankData = p.blanks.map(([ref, text]) => {
            check(ref, text);
            if (!/\([^)]+\)/.test(text)) throw new Error(`계 ${ref} 빈칸 없음`);
            return { num: no(), ref: `계 ${ref}`, raw: text.replace(/\(\s*([^)]+?)\s*\)/g, '{$1}') };
        });
        const chs = [...p.verses, ...p.blanks].map(([ref]) => +ref.split(':')[0]);
        allChs.push(...chs, ...p.titles);
        const R = chRange(chs);
        EXAMS[`${stage}-${i + 1}`] = { label: `${stage}단계 문제지 ${CIRCLE[i]} · ${R}`, total: count, titleData, verseData, blankData };
        stageTotal += count;
        report.push(`  ${CIRCLE[i]} ${R}: 제목${titleData.length} 성구${verseData.length} 빈칸${blankData.length} = ${count}문제${p.nums ? ` (번호 ${p.nums[0]}~${p.nums[count - 1]}, 문답지 그대로)` : ''}`);
    });

    let html = mock;
    const rep = (from, to) => {
        const n = html.split(from).length - 1;
        if (n !== 1) throw new Error(`치환 대상 ${n}개: ${String(from).slice(0, 50)}`);
        html = html.replace(from, () => to);
    };
    const s = html.indexOf('const EXAMS = {');
    const eAnchor = "SPOT['2-1']=SPOT['1-1'];";
    const e = html.indexOf(eAnchor) + eAnchor.length;
    if (s < 0 || e < eAnchor.length) throw new Error('EXAMS/SPOT 경계 못 찾음');
    html = html.slice(0, s)
        + 'const EXAMS = ' + JSON.stringify(EXAMS, null, 1) + ';\n'
        + 'const SPOT = {}; // 틀린 부분 찾기용 오답 데이터 없음 — 탭 숨김\n'
        + html.slice(e);

    const R = chRange(allChs);
    rep('<title>천국고시 모의고사 (계 1~11장)</title>', `<title>천국고시 ${stage}단계 · ${PAPER.name}</title>`);
    rep('<h1>📝 천국고시 모의고사</h1>', `<h1>📝 천국고시 ${stage}단계</h1>`);
    rep('<p class="sub">계 1~11장 · 1~3단계 · 4단계</p>', `<p class="sub">${PAPER.name} · ${R} · 문제지 ${papers.length}개 ${stageTotal}문항 (제목·성구·빈칸)</p>`);
    const list = html.match(/(<div class="exam-btn-list">\n)([\s\S]*?)(\n    <\/div>)/);
    if (!list || (list[2].match(/selectStage/g) || []).length !== 4) throw new Error('문제지 목록 못 찾음');
    html = html.replace(list[0], () => list[1] + `      <button class="exam-btn" onclick="selectStage('${stage}')">${stage}단계 · ${R} · ${stageTotal}문항</button>` + list[3]);
    rep(`const s=new URLSearchParams(location.search).get('stage');\n  if(s) selectStage(s);`, `selectStage('${stage}');`);
    rep("const HKEY='bj_history';", `const HKEY='bj_history_gosi${PAPER.id}_${stage}';`);

    html = applyCommon(html);
    const dir = `bjtest_gosi${PAPER.id}_${stage}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/index.html`, html);
    console.log(`${dir}  ${stage}단계 ${R} · ${stageTotal}문항\n` + report.join('\n'));
}
