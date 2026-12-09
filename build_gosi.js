// 천국고시 대비 페이지 생성기 — 단계마다 페이지 하나 (bjtest_gosi{ID}_{단계}/)
// 2026-11 (6차 천국고시 모의고사)부터. 10/31은 build_gosi1031.js(한 페이지에 4단계 + 자문회용).
// 단계별로 주소가 달라야 Cloudflare Web Analytics에서 단계별 이용량이 따로 잡힌다(쿼리 ?stage=는 합쳐짐).
// bjtest_mock 엔진을 그대로 쓰고, 데이터만 장별 원본(bjtest{N}/index.html)과 공식 장 제목(index.html)에서 만든다.
// 어떤 절이 출제될지 모르므로 범위 안의 모든 절을 성구·빈칸 양쪽으로 넣는다.
//
// 다음 천국고시: 아래 GOSI만 바꾸고 `node build_gosi.js` → 메인 index.html 카드 4개 추가
const fs = require('fs');

const GOSI = {
    id: '1128',                        // 폴더 bjtest_gosi1128_1 ~ _4
    date: '11/28(토)',
    name: '6차 천국고시 모의고사',
    stages: { 1: [4, 5], 2: [9, 10], 3: [13, 14, 15], 4: [19, 20, 21, 22] },
};
const TITLE_Q = { 3: '계 2~3장' }; // 3장 제목은 기출(3단계 2회차)에서 2~3장으로 출제됨

const root = fs.readFileSync('index.html', 'utf8');
const TITLES = {};
for (const m of root.matchAll(/\{ num: (\d+),[^}]*title: "([^"]*)"/g)) TITLES[+m[1]] = m[2];

function loadVerses(ch) {
    const h = fs.readFileSync(`bjtest${ch}/index.html`, 'utf8');
    const m = h.match(/const verses = (\[[\s\S]*?\]);/);
    if (!m) throw new Error(`bjtest${ch}: verses 없음`);
    return eval(m[1]).map(s => {
        const mm = s.match(/^\s*(\d+)\s+([\s\S]*)$/);
        if (!mm) throw new Error(`bjtest${ch}: 절 번호 없음 → ${s.slice(0, 30)}`);
        return { v: +mm[1], raw: mm[2].trim() };
    });
}
const range = chs => chs.length > 1 ? `계 ${chs[0]}~${chs[chs.length - 1]}장` : `계 ${chs[0]}장`;

// bjtest_mock 원본에 10/30~31에 고친 것들(빈칸 너비·커서·결과 가독성·한글 입력 보호)을 입힌다
function applyCommon(html) {
const rep = (from, to) => {
    const n = html.split(from).length - 1;
    if (n !== 1) throw new Error(`치환 대상 ${n}개: ${String(from).slice(0, 50)}`);
    html = html.replace(from, () => to);
};
// 빈칸 너비: 처음 너비(정답 길이 기준)는 유지하고 입력이 칸보다 길어질 때만 늘린다 (2026-10-30)
// 원래 코드는 글자마다 4글자 폭으로 줄였다 다시 늘려서, 타이핑할 때마다 줄이 출렁였다.
rep(`  const minW=parseFloat(getComputedStyle(inp).fontSize)*4;
  inp.style.width=minW+'px';
  inp.style.width=Math.max(inp.scrollWidth+2, minW)+'px';`,
`  if(!inp.dataset.w0) inp.dataset.w0=parseFloat(getComputedStyle(inp).width);
  const w0=+inp.dataset.w0;
  inp.style.width=w0+'px';
  if(inp.scrollWidth>inp.clientWidth) inp.style.width=(inp.scrollWidth+2)+'px';`);

// 칸을 마우스·터치로 누르면 누른 자리에 커서를 둔다 (2026-10-30)
// 원래는 포커스될 때마다 커서를 끝으로 옮겨서, 중간을 눌러도 끝으로 끌려갔다.
// 끝으로 보내는 건 엔터로 넘어왔을 때와, 성구 칸에 미리 채워진 앞부분만 있을 때(value===defaultValue)만.
rep(`document.addEventListener('focusin', e=>{
  const t=e.target;`,
`let lastPtr=null, lastPtrAt=0;
document.addEventListener('pointerdown', e=>{ lastPtr=e.target; lastPtrAt=Date.now(); }, true);
document.addEventListener('focusin', e=>{
  const t=e.target;`);
rep(`    setTimeout(()=>{ const l=t.value.length; try{t.setSelectionRange(l,l);}catch(_){} }, 0);
  }
});`,
`    const byPointer = lastPtr===t && Date.now()-lastPtrAt<1500;
    if(!byPointer || t.value===t.defaultValue)
      setTimeout(()=>{ const l=t.value.length; try{t.setSelectionRange(l,l);}catch(_){} }, 0);
  }
});`);

// ── 채점 결과 가독성 (2026-10-30) ──
// 내 답의 띄어쓰기를 정답 기준으로 되살리고, 틀린/빠뜨린 글자는 이어진 덩어리째 한 번에 칠한다.
// 정답·내 답을 같은 글씨 크기의 두 줄로 나란히 둔다. 사용자 입력은 이스케이프(원래 엔진엔 없었음).
{
    const s0 = html.indexOf('function diffHtml(u, c){');
    const e0 = html.indexOf("}).join('');\n}", s0) + "}).join('');\n}".length;
    if (s0 < 0 || e0 < s0) throw new Error('diffHtml 경계 못 찾음');
    html = html.slice(0, s0) + `function escH(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
// 글자 단위 LCS 정렬. 채점과 같은 norm 기준으로 비교하고, 화면엔 정답의 띄어쓰기를 되살려 보여준다.
function diffHtml(u, c){
  const nu=[...norm(u)];
  if(!nu.length) return '<span class="diff-wrong">(미입력)</span>';
  const nc=[], sp=[]; let pend=false;
  for(const ch of (c||'').normalize('NFC')){
    if(norm(ch)===''){ if(/\\s/.test(ch)) pend=true; continue; }
    nc.push(ch); sp.push(pend); pend=false;
  }
  const m=nu.length, n=nc.length;
  const dp=Array.from({length:m+1},()=>new Int32Array(n+1));
  for(let i=1;i<=m;i++) for(let j=1;j<=n;j++)
    dp[i][j]=nu[i-1]===nc[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);
  const al=[]; let i=m,j=n;
  while(i>0||j>0){
    if(i>0&&j>0&&nu[i-1]===nc[j-1]){al.push(['ok',nu[i-1],sp[j-1]]);i--;j--;}
    else if(j>0&&(i===0||dp[i][j-1]>=dp[i-1][j])){al.push(['miss',nc[j-1],sp[j-1]]);j--;}
    else{al.push(['wrong',nu[i-1],false]);i--;}
  }
  al.reverse();
  // 같은 종류가 이어지면 한 덩어리로 (띄어쓰기도 덩어리 안에 포함)
  let out='', cur=null, buf='';
  const flush=()=>{ if(!buf) return; out+= cur==='ok'?escH(buf):'<span class="diff-'+(cur==='miss'?'missing':'wrong')+'">'+escH(buf)+'</span>'; buf=''; };
  for(const [t,ch,space] of al){
    if(t!==cur){ flush(); if(space){ out+=' '; } cur=t; buf=ch; }
    else buf+=(space?' ':'')+ch;
  }
  flush();
  return out.trim();
}` + html.slice(e0);
}
rep(`        inner=\`<div class="wlabel">\${skip?'⬜':'❌'} \${w.label}</div>
          <div style="font-size:.88em">내 답: \${skip?'<em style="color:#aaa">(미응답)</em>':diffHtml(w.user,w.correct)}</div>
          <div>정답: <span class="corr">\${w.correct}</span></div>\`;`,
`        inner=\`<div class="wlabel">\${skip?'⬜':'❌'} \${w.label}</div>
          <div class="drow ans"><span class="dlbl">정답</span><span class="dtxt">\${w.correct}</span></div>
          <div class="drow"><span class="dlbl">내 답</span><span class="dtxt">\${skip?'<em style="color:#aaa">(미응답)</em>':diffHtml(w.user,w.correct)}</span></div>\`;`);
rep(`        inner=\`<div class="wlabel">\${skip?'⬜':'❌'} \${w.label}</div>
          <div style="margin-bottom:4px;font-size:.88em;line-height:1.7">내 답: \${skip?'<em style="color:#aaa">(미응답)</em>':diffHtml(w.user,w.correct)}</div>
          <div class="ans-box">\${w.correct}</div>\`;`,
`        inner=\`<div class="wlabel">\${skip?'⬜':'❌'} \${w.label}</div>
          <div class="drow ans"><span class="dlbl">정답</span><span class="dtxt">\${w.correct}</span></div>
          <div class="drow"><span class="dlbl">내 답</span><span class="dtxt">\${skip?'<em style="color:#aaa">(미응답)</em>':diffHtml(w.user,w.correct)}</span></div>\`;`);
// 오답 목록 맨 위에 색 설명 한 줄
rep(`    wrongs.forEach(w=>{
      let inner='';`,
`    wl.innerHTML='<div class="diff-legend"><span class="diff-wrong">잘못 쓴 글자</span> · <span class="diff-missing">빠뜨린 글자</span> · 띄어쓰기·쉼표는 채점에서 제외</div>';
    wrongs.forEach(w=>{
      let inner='';`);
rep('.ans-box{', `.drow{display:flex;gap:8px;align-items:flex-start;margin-top:5px;line-height:1.8}
.dlbl{flex:0 0 3em;font-size:.78rem;font-weight:bold;color:var(--sub);padding-top:3px;text-align:right}
.dtxt{flex:1;font-size:.93rem;word-break:keep-all;overflow-wrap:anywhere}
.drow.ans .dtxt{color:var(--ans-c);background:var(--ans-bg);border-radius:6px;padding:3px 8px}
.drow:not(.ans) .dtxt{padding:3px 8px}
.diff-legend{font-size:.8rem;color:var(--sub);margin:4px 2px 10px}
.ans-box{`);

// 긴 빈칸(예: 계 20:5 문장 전체)이 휴대폰에서 카드를 뚫고 나가지 않게 카드 폭에서 멈춘다 (2026-11-28)
// 학습 빈칸은 넘치면 줄바꿈, 모의고사 칸은 칸 안에서 글자가 밀린다. 짧은 빈칸은 그대로.
rep('text-align:center;user-select:none;touch-action:manipulation;white-space:nowrap}',
    'text-align:center;user-select:none;touch-action:manipulation;white-space:nowrap;max-width:100%;box-sizing:border-box}');
// 줄바꿈 허용은 인라인 스타일로 — 초성/정답/전체 보기 버튼이 className을 통째로 갈아 끼워서 클래스로 두면 사라진다
// min-width가 max-width를 이기므로 min-width 자체도 카드 폭에서 막는다
rep('const body=d.raw.replace(/\\{([^}]+)\\}/g,(_,w)=>`<span class="blank" style="min-width:${Math.max(3,w.length*.75)}em"',
    'const body=d.raw.replace(/\\{([^}]+)\\}/g,(_,w)=>`<span class="blank" style="min-width:min(${Math.max(3,w.length*.75)}em,100%)${w.length>12?\';white-space:normal;word-break:keep-all\':\'\'}"');

// 모아 학습 (2026-11-28): 학습 탭에서도 모아 풀기처럼 이 단계 모든 장의 제목만/성구만/빈칸만 모아 본다
rep('<div id="studyView" style="display:none">\n  <div id="s-body"></div>',
`<div id="studyView" style="display:none">
  <div class="mode-tabs" id="studyGather" style="justify-content:center;margin-bottom:18px">
    <button class="tab active" data-t="chapter" onclick="studyGather('chapter')">📚 장별</button>
    <button class="tab" data-t="title" onclick="studyGather('title')">📌 제목만</button>
    <button class="tab" data-t="verse" onclick="studyGather('verse')">📖 성구만</button>
    <button class="tab" data-t="blank" onclick="studyGather('blank')">📝 빈칸만</button>
  </div>
  <div id="s-body"></div>`);
rep('  body.print-study .card-ctrl { display: none !important; }',
    '  body.print-study .card-ctrl { display: none !important; }\n  body.print-study #studyGather { display: none !important; }');
rep(`function renderStudyMulti(keys){
  const gi={v:0};`,
`function studyGather(type){
  const keys=curKeys||(curExam?[curExam]:[]);
  allOn=false; document.getElementById('globalBtn').textContent='👁️ 전체 보기';
  if(type==='chapter') renderStudyMulti(keys);
  else {
    const ex=buildPoolExam(type,keys); let n=0;
    ['titleData','verseData','blankData'].forEach(f=>{ ex[f]=ex[f].map(d=>({...d,num:++n})); }); // 장마다 1번부터라 겹치는 번호를 이어 붙인다
    document.getElementById('s-body').innerHTML=buildStudyHtml(ex,{v:0});
    markGather(type);
  }
  scrollTo({top:0,behavior:'smooth'});
}
function markGather(type){ document.querySelectorAll('#studyGather .tab').forEach(b=>b.classList.toggle('active',b.dataset.t===type)); }
function renderStudyMulti(keys){
  markGather('chapter');
  const gi={v:0};`);
rep('.binp{display:inline-block;', '.binp{display:inline-block;max-width:100%;box-sizing:border-box;');

// 빈칸 너비엔 애니메이션을 걸지 않는다 — 애니메이션 중 너비를 재면 2px씩 쌓여 칸이 계속 늘어났다(포커스 색 변화만 유지)
rep('outline:none;padding:1px 4px;margin:1px;vertical-align:middle;transition:.2s}',
    'outline:none;padding:1px 4px;margin:1px;vertical-align:middle;transition:border-color .2s,background-color .2s}');

// 한글 입력 보호 (engine.js와 같은 처리, 2026-10-30)
// 조합 중 즉시 포커스를 옮기면 안드로이드 키보드가 마지막 글자를 잃거나 앞 칸 글자를 다음 칸에 다시 넣는다.
const IME_ATTR = ' autocorrect="off" autocapitalize="off" spellcheck="false"'; // 제목·빈칸 칸은 원래 autocomplete="off"가 있음
rep('<input type="text" class="line-inp"', '<input type="text" class="line-inp"' + IME_ATTR);
rep('<input type="text" class="binp"', '<input type="text" class="binp"' + IME_ATTR);
rep('<textarea class="vtarea"', '<textarea class="vtarea" autocomplete="off"' + IME_ATTR);
rep(`document.addEventListener('keydown', e=>{
  if(e.key!=='Enter') return;
  const t=e.target;`,
`// 아이패드 외장 키보드: 앞 칸에서 조합 중이던 마지막 글자가 다음 칸 첫 타건에 다시 붙어 나온다 (예: 노래→다음 칸 "래깅")
// 빈 칸의 첫 타건은 자모 하나뿐이므로, 첫 입력이 앞 칸 끝 글자로 시작하는 완성 음절이면 끌려온 것 → 지우고 다시 포커스
function guardCarry(from,to){
  const tail=from.value.slice(-1), before=to.value;
  if(!/[가-힣]/.test(tail)) return;
  const T=tail.charCodeAt(0)-0xAC00;
  const off=()=>{ to.removeEventListener('input',h); to.removeEventListener('blur',off); };
  const h=()=>{
    off();
    if(!to.value.startsWith(before)) return;
    const c=to.value.charCodeAt(before.length)-0xAC00;
    if(!(c>=0&&c<11172)) return;
    if(!(c===T||(T%28===0&&c-c%28===T))) return;
    to.blur(); to.value=before;
    setTimeout(()=>{ to.value=before; to.focus(); try{to.setSelectionRange(before.length,before.length);}catch(_){} },60);
  };
  to.addEventListener('input',h); to.addEventListener('blur',off);
}
document.addEventListener('keydown', e=>{
  if(e.key!=='Enter') return;
  if(e.isComposing||e.keyCode===229) return; // 한글 조합 중엔 개입하지 않음
  const t=e.target;`);
rep(`    const nx=all[i+1]; nx.focus();
    const l=nx.value.length; try{nx.setSelectionRange(l,l);}catch(_){}`,
`    // 앞 칸을 blur해 키보드 조합을 확정·초기화한 뒤 한 박자 늦게 다음 칸으로
    const nx=all[i+1];
    setTimeout(()=>{
      if(document.activeElement===t) t.blur();
      guardCarry(t,nx);
      nx.focus();
      const l=nx.value.length; try{nx.setSelectionRange(l,l);}catch(_){}
    },0);`);

// 틀린 부분 찾기 탭 제거 (오답 데이터가 없음)
// (버튼을 지우면 setMode가 #tabP를 참조하다 죽으므로 숨기기만 한다)
const spotBtn = html.match(/<button([^>]*onclick="setMode\('spot'\)")/);
if (!spotBtn) throw new Error('spot 탭 버튼 없음');
html = html.replace(spotBtn[0], '<button hidden' + spotBtn[1]);
return html;
}

// build_gosi_paper.js(문답지형)가 applyCommon 등을 빌려 쓴다 — require로 불릴 땐 페이지를 만들지 않는다
module.exports = { applyCommon, TITLES, loadVerses };
if (require.main === module) {
const mock = fs.readFileSync('bjtest_mock/index.html', 'utf8');
for (const [stage, chs] of Object.entries(GOSI.stages)) {
    if (chs.length > 4) throw new Error(`${stage}단계: 장이 4개를 넘음 (엔진은 s-1~s-4만 봄)`);
    const EXAMS = {}, report = [];
    chs.forEach((ch, i) => {
        const title = TITLES[ch];
        if (!title || title.includes('<')) throw new Error(`${ch}장 제목 이상: ${title}`);
        const vs = loadVerses(ch);
        let num = 0;
        const titleData = [{ num: ++num, q: `${TITLE_Q[ch] || `계 ${ch}장`}의 제목을 기록하시오.`, a: title }];
        const verseData = vs.map(x => ({ num: ++num, ref: `계 ${ch}:${x.v}`, hint: '', full: x.raw.replace(/[{}]/g, '') }));
        const blankData = vs.filter(x => /\{[^}]+\}/.test(x.raw)).map(x => ({ num: ++num, ref: `계 ${ch}:${x.v}`, raw: x.raw }));
        EXAMS[`${stage}-${i + 1}`] = { label: `${stage}단계(${i + 1}) · 계 ${ch}장`, total: num, titleData, verseData, blankData };
        report.push(`  계${ch}장: 제목1 성구${verseData.length} 빈칸${blankData.length} = ${num}문제`);
    });

    let html = mock;
    const rep = (from, to) => {
        const n = html.split(from).length - 1;
        if (n !== 1) throw new Error(`치환 대상 ${n}개: ${String(from).slice(0, 50)}`);
        html = html.replace(from, () => to);
    };
    // 데이터 교체 (EXAMS ~ SPOT 별칭까지 통째로)
    const s = html.indexOf('const EXAMS = {');
    const eAnchor = "SPOT['2-1']=SPOT['1-1'];";
    const e = html.indexOf(eAnchor) + eAnchor.length;
    if (s < 0 || e < eAnchor.length) throw new Error('EXAMS/SPOT 경계 못 찾음');
    html = html.slice(0, s)
        + 'const EXAMS = ' + JSON.stringify(EXAMS, null, 1) + ';\n'
        + 'const SPOT = {}; // 틀린 부분 찾기용 오답 데이터 없음 — 탭 숨김\n'
        + html.slice(e);

    const R = range(chs);
    rep('<title>천국고시 모의고사 (계 1~11장)</title>', `<title>천국고시 ${stage}단계 대비 (${GOSI.date.replace(/\(.*/, '')})</title>`);
    rep('<h1>📝 천국고시 모의고사</h1>', `<h1>📝 천국고시 ${stage}단계 대비</h1>`);
    rep('<p class="sub">계 1~11장 · 1~3단계 · 4단계</p>', `<p class="sub">${GOSI.date} ${GOSI.name} · ${R} · 모든 절 수록 (제목·성구·빈칸)</p>`);
    // 문제지 선택 창엔 이 단계 하나만
    const list = html.match(/(<div class="exam-btn-list">\n)([\s\S]*?)(\n    <\/div>)/);
    if (!list || (list[2].match(/selectStage/g) || []).length !== 4) throw new Error('문제지 목록 못 찾음');
    html = html.replace(list[0], () => list[1] + `      <button class="exam-btn" onclick="selectStage('${stage}')">${stage}단계 · ${R}</button>` + list[3]);
    // 열자마자 이 단계로
    rep(`const s=new URLSearchParams(location.search).get('stage');\n  if(s) selectStage(s);`, `selectStage('${stage}');`);
    rep("const HKEY='bj_history';", `const HKEY='bj_history_gosi${GOSI.id}_${stage}';`); // 같은 도메인 다른 시험 기록과 분리

    html = applyCommon(html);
    const dir = `bjtest_gosi${GOSI.id}_${stage}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/index.html`, html);
    console.log(`${dir}  ${stage}단계 ${R}\n` + report.join('\n'));
}
}
